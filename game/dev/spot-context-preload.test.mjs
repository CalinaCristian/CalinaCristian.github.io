import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { primeSourceContext, preloadSourceContext } from '../src/spots/source-context.js';
import { preloadSpot, cancelSpotPreload } from '../src/spots/index.js';
import { sourcePlanSignature } from '../src/spots/source-buildings.js';
import { encodeContextContainer } from '../src/spots/context-array-codec.js';
import { assetBytes, prepareReader } from '../src/spots/context-bytes.js';

const src = 'seattle-context.json.gz', render = 'seattle-context-render.bin.gz';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const source = JSON.stringify({
    schemaVersion:1, nodes:[], buildings:[], trees:[], ways:[], areas:[], coastlines:[],
    frame:{ origin:{ lat:0, lon:0, elev:0 }, projection:{ mLat:1, mLon:1 } },
    terrain:{ nx:2, nz:2, lonStep:1, latStep:1, heights:Buffer.alloc(16).toString('base64'), format:'float32-le-base64' },
});
const geometry = encodeContextContainer({
    schemaVersion:1, renderPolicy:'native-source-context-v1', sourceConsumerHashes:{ 'game/src/spots/kit.js':sha('consumer') },
    sourceDataSHA256:sha(source), profileSignatureSHA256:sha(sourcePlanSignature([])), unresolvedVerticalSourceIds:[], batches:[],
});
const filename = url => new URL(url).pathname.split('/').at(-1);

test('the Seattle reader waits for entry, cancels cleanly and reuses the Blob after a worker error', async t => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'Worker');
    let sent = 0, released = 0;
    t.after(() => {
        if (original) Object.defineProperty(globalThis, 'Worker', original);
        else delete globalThis.Worker;
    });
    globalThis.Worker = class {
        terminate() { released++; }
        postMessage(blob) {
            sent++;
            if (sent === 1) assetBytes(blob).then(data => this.onmessage({data}));
            else this.onmessageerror();
        }
    };
    const abort = new AbortController();
    prepareReader(abort.signal);
    abort.abort();
    assert.equal(released, 1);
    assert.equal(sent, 0);
    for (const content of [gzipSync(geometry), geometry]) {
        const read = prepareReader(new AbortController().signal);
        const packet = await read(new Blob([content]));
        assert.deepEqual(packet.bytes, geometry);
        assert.equal(packet.digest, sha(geometry));
    }
    assert.equal(sent, 2);
    assert.equal(released, 3);
});

test('a direct Seattle arrival expands one cache in the worker, and failed downloads release it', async t => {
    const { preloadSourceContext } = await import('../src/spots/source-context.js?direct');
    const original = Object.getOwnPropertyDescriptor(globalThis,'Worker');
    let reads = 0, released = 0;
    t.after(() => {
        if (original) Object.defineProperty(globalThis,'Worker',original);
        else delete globalThis.Worker;
    });
    globalThis.Worker = class {
        terminate() { released++; }
        postMessage(blob) {
            reads++;
            assetBytes(blob).then(data => this.onmessage({data}));
        }
    };
    t.mock.method(globalThis,'fetch', async url => {
        if (filename(url) === src) return new Response(source);
        if (filename(url) === render)
            return released ? new Response(gzipSync(geometry)) : new Response('', { status:503 });
        return new Response('consumer');
    });
    await assert.rejects(preloadSourceContext(), /503/);
    assert.equal(released,1);
    const first = preloadSourceContext();
    assert.equal(preloadSourceContext(), first);
    assert.equal((await first).renderSHA256,sha(geometry));
    assert.deepEqual([reads,released],[1,2]);
});

test('only explicit selection primes the Seattle surround, shared by the two visits and dropped on a different choice', async t => {
    const assets = [];
    t.after(() => cancelSpotPreload());
    t.mock.method(globalThis, 'fetch', async (url, opts) => {
        const name = filename(url);
        if (name === src || name === render) {
            assets.push({ name, ...opts });
            return new Response(name === src ? gzipSync(source) : gzipSync(geometry));
        }
        return Response.json({});
    });
    assert.equal(await preloadSpot('pike-place'), true);
    assert.equal(assets.length, 0);
    await preloadSpot('pike-place', { selected:true });
    await preloadSpot('space-needle', { selected:true });
    assert.deepEqual(assets.map(a => a.name), [src, render]);
    assert.ok(assets.every(a => a.priority === 'low' && !a.signal.aborted));
    await preloadSpot('fremont-troll', { selected:true });
    assert.ok(assets.every(a => a.signal.aborted));
    await preloadSpot('pike-place', { selected:true });
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(assets.map(a => a.name), [src, render, src, render]);
    cancelSpotPreload();
    assert.ok(assets.every(a => a.signal.aborted));
});

test('speculation stops before source parsing and render expansion; cancellation discards completed bytes', async t => {
    const calls = [];
    let expansions = 0;
    class Render extends Blob {
        slice(...args) { expansions++; return super.slice(...args); }
    }
    t.mock.method(globalThis, 'fetch', async url => {
        calls.push(filename(url));
        if (filename(url) === src) return new Response(gzipSync('{invalid JSON'));
        // Its committed decode must not start consumer requests after the
        // source parse has already rejected this intentionally broken visit.
        return { ok:true, blob:async () => new Render([gzipSync('invalid render')]) };
    });
    const controller = new AbortController();
    const first = primeSourceContext(controller.signal);
    assert.equal(primeSourceContext(controller.signal), first);
    assert.equal(await first, true);
    assert.deepEqual(calls, [src, render]);
    assert.equal(expansions, 0);
    controller.abort();
    assert.equal(await primeSourceContext(new AbortController().signal), true);
    assert.deepEqual(calls, [src, render, src, render]);
    await assert.rejects(preloadSourceContext(), SyntaxError);
});

test('on entry the pending files are claimed once, a failed download retries, and invalid consumers still fail', async t => {
    const { primeSourceContext, preloadSourceContext } = await import('../src/spots/source-context.js?retry');
    const calls = [];
    let rejectConsumer = true;
    t.mock.method(globalThis, 'fetch', async (url, opts) => {
        const name = filename(url);
        calls.push(name);
        if (name === src) return new Response(source); // Content-Encoding already removed
        if (name === render) return opts?.signal ? new Response('', { status:503 }) : new Response(gzipSync(geometry));
        return new Response(rejectConsumer ? 'stale' : 'consumer');
    });
    const prime = primeSourceContext(new AbortController().signal);
    const visit = preloadSourceContext();
    assert.equal(preloadSourceContext(), visit);
    assert.equal(await prime, false);
    await assert.rejects(visit, /native geometry consumer changed/);
    assert.deepEqual(calls.splice(0), [src, render, render, 'kit.js']);
    rejectConsumer = false;
    const packet = await preloadSourceContext();
    assert.deepEqual(calls, [src, render, 'kit.js']);
    assert.equal(packet.sourceSHA256, sha(source));
    assert.equal(packet.renderSHA256, sha(geometry));
});
