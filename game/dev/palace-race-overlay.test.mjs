import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { compileRaceCourse } from '../src/spots/race-course.js';
import { runnersRace } from '../src/spots/runners-race.js';

// Exercise the actual race engine and graphics group with a headless activity panel.
function setup() {
    let opts;
    const ui = { button: {}, progress: {}, status: {} };
    const panel = {
        begin(s, options) { opts = options; return true; },
        cancel() { opts.cancel(); opts = null; },
        complete() { opts.complete(); opts = null; },
    };
    const s = { t: 0, spot: { colliders: [] }, ui: { toast() {} }, ctl: {}, position: { x: 157.7, z: 8.8, y: 0 } };
    const ctx = new THREE.Group(), updates = [];
    ctx.ground = { heightAt: () => 0, groundAt: () => 0 };
    ctx.extras = { participation: panel };
    ctx.onUpdate = fn => updates.push(fn);
    const race = runnersRace(ctx, compileRaceCourse([[138, -10], [58, -10]], { open: true }), {
        floor: 0, spot: 'palace-parliament', activity: 'palace-sprint', routeName: 'virtual-palace-race-course',
    });
    const overlay = ctx.getObjectByName('virtual-palace-race-course');
    const marker = overlay.getObjectByName('virtual-race-checkpoint');
    const frame = () => {
        s.t += .1;
        opts?.update(.1, s, ui);
        for (const update of updates) update(.1, s);
    };
    const start = () => opts.actioned(s, ui);
    const dispose = () => ctx.extras.sceneCleanups.forEach(fn => fn());
    return { race, overlay, marker, frame, panel, start, dispose, s };
}

test('Palace spawn, approaching the runners and opening instructions leave the square unmarked', () => {
    const { race, overlay, marker, frame, panel, start, dispose, s } = setup();
    assert.equal(overlay.visible, false);
    frame(); // spawn by the clock, within the former 45 m activation radius
    assert.equal(overlay.visible, false);
    s.position = { x: 138, z: -10, y: 0 };
    frame();
    assert.equal(overlay.visible, false);
    assert.equal(race.opponents.count, 2);
    race.begin(s);
    frame();
    assert.equal(race.race.state, 'ready');
    assert.equal(overlay.visible, false);
    s.position.x += 4;
    start();
    assert.equal(overlay.visible, false, 'an out-of-range attempt cannot activate the course');
    s.position.x -= 4;
    start();
    assert.equal(race.race.state, 'countdown');
    assert.equal(overlay.visible, true);
    frame();
    assert.equal(marker.visible, true);
    panel.cancel();
    assert.equal(marker.visible, false);
    assert.equal(overlay.visible, false);
    race.begin(s);
    frame();
    assert.equal(overlay.visible, false, 'reopening instructions after cancelling');
    start();
    assert.equal(overlay.visible, true);
    dispose();
    assert.equal(overlay.visible, false);
    assert.equal(race.race, null);
});

test('the tape and lane disappear immediately on a win or loss and stay hidden as the runners return', () => {
    const prior = globalThis.window;
    globalThis.window = { game: { emit() {} } };
    try {
        for (const win of [true, false]) {
            const { race, overlay, marker, frame, start, dispose, s } = setup();
            s.position = { x: 138, z: -10, y: 0 };
            race.begin(s);
            start();
            for (let i = 0; i < 400 && race.race; i++) {
                assert.equal(overlay.visible, true);
                if (win && race.race.state === 'running') s.position.x -= .45;
                frame();
            }
            assert.equal(race.race, null);
            assert.equal(!!s._bucDone?.has('palace-parliament:palace-sprint'), win);
            assert.equal(overlay.visible, false);
            assert.equal(marker.visible, false);
            s.position.x = 138;
            for (let i = 0; i < 350; i++) frame();
            assert.equal(race.returning, false);
            assert.equal(overlay.visible, false);
            dispose();
        }
    } finally {
        if (prior === undefined) delete globalThis.window;
        else globalThis.window = prior;
    }
});
