import test from 'node:test';
import assert from 'node:assert/strict';
import { districtFrameTime, districtStep, lodStride } from '../src/traffic-shared.js';

test('a 50 ms hitch does not put the entire distant district on the next frame', () => {
    const tick = districtFrameTime(1 / 60, .05);
    assert.equal(lodStride(0, tick), 1);
    assert.equal(lodStride(1, tick), 2);
    assert.equal(lodStride(2, tick), 4);
    let count = 0;
    for (let i = 0; i < 640; i++) {
        if (districtStep({}, 100, i, lodStride(2, tick), .05)) count++;
    }
    assert.equal(count, 160);
});

test('each cohort integrates actual elapsed time across a stall, recovery and tier changes', () => {
    for (let id = 0; id < 8; id++) {
        const actor = {};
        let tick, elapsed = 0, advanced = 0;
        for (let frame = 1; frame <= 110; frame++) {
            const dt = frame === 29 ? .05 : frame > 50 && frame < 75 ? 1 / 30 : 1 / 60;
            tick = districtFrameTime(tick, dt);
            const stride = lodStride(frame > 100 ? 0 : frame < 10 ? 1 : 2, tick);
            const step = districtStep(actor, frame, id, stride, dt);
            assert.ok(step >= 0 && step <= .08);
            elapsed += dt;
            advanced += step;
            assert.ok(Math.abs(elapsed - advanced - actor._lodElapsed) < 1e-8);
        }
        assert.ok(Math.abs(elapsed - advanced) < 1e-8);
    }
});

test('sustained low FPS returns distant actors to shorter strides', () => {
    let tick = 1 / 60;
    for (let i = 0; i < 50; i++) tick = districtFrameTime(tick, 1 / 30);
    assert.equal(lodStride(2, tick), 2);
    for (let i = 0; i < 50; i++) tick = districtFrameTime(tick, .05);
    assert.equal(lodStride(2, tick), 1.5);
    assert.equal(lodStride(0, tick), 1);
});

test('at 20 Hz two staggered steps per three frames conserve elapsed time', () => {
    const actors = Array.from({ length: 600 }, () => ({ time: 0 }));
    for (let frame = 1; frame <= 60; frame++) {
        let count = 0;
        for (const [id, actor] of actors.entries()) {
            const step = districtStep(actor, frame, id, lodStride(2, .05), .05);
            actor.time += step;
            if (step > 0) count++;
            assert.ok(step <= .08 && actor._lodElapsed <= .05);
            assert.ok(Math.abs(actor.time + actor._lodElapsed - frame * .05) < 1e-8);
        }
        assert.equal(count, 400);
    }
});
