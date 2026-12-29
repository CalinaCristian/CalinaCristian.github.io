import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { preloadDistrict, cancelDistrictPreload } from '../src/world.js';
import { CITIES } from '../src/cities.js';
import { loadDistrictGraph } from '../src/world-district-graph.js';
import { buildRoadGraphAids } from '../src/world-road-graph.js';
import { releaseBuildPool } from '../src/build-pool.js';

// Exercise the real pool, worker handler and district bytes in Node. The
// transport is in-process so we can pause a fetch or run exactly one idle task.
test('menu preparation is cancellable, single-use and produces the same district graph as a cold build', async t => {
    let idleId = 0, aborts = 0, fail = false, blocked = false, unblock;
    const requests = [], idle = new Map(), pending = new Map();
    const original = { Worker: globalThis.Worker, self: globalThis.self, requestIdleCallback: globalThis.requestIdleCallback, cancelIdleCallback: globalThis.cancelIdleCallback };
    t.after(() => {
        cancelDistrictPreload();
        releaseBuildPool({ terminate: true });
        for (const [key,value] of Object.entries(original)) {
            if (value === undefined) delete globalThis[key];
            else globalThis[key] = value;
        }
    });
    globalThis.requestIdleCallback = fn => { idle.set(++idleId,fn); return idleId; };
    globalThis.cancelIdleCallback = id => idle.delete(id);
    globalThis.self = { postMessage(data) {
        const worker = pending.get(data.id);
        pending.delete(data.id);
        worker.onmessage({ data });
    } };
    await import('../src/build-worker.js');
    globalThis.Worker = class {
        postMessage(data) {
            if (data.type === 'pack') pending.set(data.id,this);
            self.onmessage({ data });
        }
        terminate() {}
    };
    t.mock.method(globalThis, 'fetch', async (url, { signal } = {}) => {
        requests.push(url);
        if (fail) throw new Error('offline');
        if (blocked) await new Promise((resolve,reject) => {
            unblock = resolve;
            signal.addEventListener('abort', () => { aborts++; reject(new Error('aborted')); });
        });
        return new Response(readFileSync(new URL(url)));
    });
    const city = { ...CITIES.bucharest }, firstProjection = city.proj;
    const load = district => loadDistrictGraph({ city, opts: { district } });
    const flushOne = () => {
        const [id,fn] = idle.entries().next().value;
        idle.delete(id);
        let n = 1;
        fn({ timeRemaining: () => n-- > 0 ? 40 : 0 });
    };
    blocked = true;
    const abandoned = preloadDistrict(city,'floreasca');
    assert.equal(preloadDistrict(city,'floreasca'), abandoned);
    blocked = false;
    const next = preloadDistrict(city,'grozavesti');
    assert.equal(await abandoned, false);
    assert.equal(aborts, 1);
    assert.equal(await next, true);
    for (let i = 0; i < 80 && idle.size; i++) flushOne();
    assert.equal(idle.size, 0);
    assert.equal(city.proj, firstProjection, 'idle preparation must not update live projection');
    const warm = await load('grozavesti');
    assert.equal(requests.length, 2);
    assert.ok(warm.preparedRoadAids);
    const cold = await load('grozavesti');
    assert.equal(requests.length, 3);
    assert.notEqual(warm.nodeArr[1], cold.nodeArr[1]);
    assert.deepEqual(Object.keys(warm.data), Object.keys(cold.data));
    assert.deepEqual(warm.data, cold.data);
    const fresh = buildRoadGraphAids(cold);
    assert.deepEqual(warm.preparedRoadAids.sccInfo, fresh.sccInfo);
    const topology = g => g.edges.map(e => [e.id,e.road,e.a.id,e.b.id,e.len,e.wL,e.wR,e.drivable]);
    assert.deepEqual(topology(warm), topology(cold));

    // Click before the pack or all idle stages finish.
    blocked = true;
    const decoding = preloadDistrict(city,'otopeni');
    const join = load('otopeni');
    unblock();
    assert.equal(await decoding, true);
    assert.equal((await join).data.district.id, 'otopeni');
    assert.equal(requests.length, 4);
    blocked = false;
    await preloadDistrict(city,'floreasca');
    flushOne();
    assert.equal((await load('floreasca')).data.district.id, 'floreasca');
    assert.equal(requests.length, 5);
    assert.equal(idle.size, 0);

    fail = true;
    assert.equal(await preloadDistrict(city,'otopeni'), false);
    fail = false;
    assert.equal((await load('otopeni')).data.district.id, 'otopeni');
    assert.equal(requests.length, 7);
    await preloadDistrict(city,'pipera');
    cancelDistrictPreload();
    assert.equal(idle.size, 0);
    assert.equal((await load('pipera')).data.district.id, 'pipera');
    assert.equal(requests.length, 9);
    assert.equal(await preloadDistrict(city,'nonexistent'), false);
    assert.equal(requests.length, 9);
});
