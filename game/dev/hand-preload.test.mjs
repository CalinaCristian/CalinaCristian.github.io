import assert from 'node:assert/strict';
import test from 'node:test';
import { buildHandSkin, handSkin, primeHandSkin } from '../src/hand-skin.js';

test('the idle build worker transfers an identical rest pose once without keeping vertex buffers', async t => {
    const prev = globalThis.self;
    t.after(() => { if (prev === undefined) delete globalThis.self; else globalThis.self = prev; });
    globalThis.self = {};
    await import('../src/build-worker.js');
    let jobs = 0, received, buffers;
    const pool = { size:2, idle:() => true, job:msg => new Promise(resolve => {
        jobs++;
        self.postMessage = (data, transfer) => {
            buffers = transfer;
            received = structuredClone(data, { transfer });
            resolve(received);
        };
        self.onmessage({ data:{ ...msg, id:73 } });
    }) };
    await primeHandSkin(null);
    await primeHandSkin({ ...pool, size:1 });
    await primeHandSkin({ ...pool, idle:() => false });
    assert.equal(jobs, 0);
    await Promise.all([primeHandSkin(pool), primeHandSkin(pool)]);
    await primeHandSkin(pool);
    assert.equal(jobs, 1);
    assert.equal(received.id, 73);
    assert.equal(received.error, undefined);
    assert.equal(buffers.length, 6);
    assert.ok(buffers.every(b => b.byteLength === 0));
    assert.equal(handSkin(), received.skin);
    assert.deepEqual(handSkin(), buildHandSkin());
});

test('failed and late work cannot block first use or overwrite its rest pose', async () => {
    const skin = await import('../src/hand-skin.js?late');
    const pool = { size:2, idle:() => true };
    await skin.primeHandSkin({ ...pool, job:async () => { throw Error('unavailable'); } });
    let release;
    const late = skin.primeHandSkin({ ...pool, job:() => new Promise(resolve => { release = resolve; }) });
    const cold = skin.handSkin();
    assert.ok(cold.pos.length > 0);
    release({ skin:{ unexpected:true } });
    await late;
    assert.equal(skin.handSkin(), cold);
});
