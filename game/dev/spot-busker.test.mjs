import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import * as THREE from '../vendor/three.module.min.js';
import { SpotSound } from '../src/spots/sound.js';

function setup(t) {
    const sources = [], requests = [];
    const param = () => ({ calls: 0, setTargetAtTime(x) { this.value = x; this.calls++; } });
    const node = () => ({
        context: ctx, connect(other) { this.target = other; }, disconnect() { this.disconnected = true; },
    });
    const ctx = {
        currentTime: 0, sampleRate: 100, decodes: 0,
        createBuffer: () => ({ getChannelData: () => new Float32Array(200) }),
        createGain: () => ({ ...node(), gain: param() }),
        createStereoPanner: () => ({ ...node(), pan: param() }),
        createBufferSource() {
            const src = { ...node(), start(time, offset) { this.offset = offset; }, stop() { this.stopped = true; } };
            sources.push(src); return src;
        },
        async decodeAudioData() { this.decodes++; return { duration: 28 }; },
    };
    t.mock.method(globalThis, 'fetch', async url => {
        requests.push(url); return { ok: true, arrayBuffer: async () => new ArrayBuffer(1) };
    });
    const remove = globalThis.removeEventListener;
    globalThis.removeEventListener = () => {};
    t.after(() => { if (remove) globalThis.removeEventListener = remove; else delete globalThis.removeEventListener; });
    const rig = new THREE.Group(), camera = new THREE.PerspectiveCamera();
    rig.add(camera); camera.position.set(0, 1, 0);
    const audio = { ctx, master: node() };
    const visit = (...peds) => new SpotSound({ audio, crowd: { peds } });
    // Deliberately keep the avatar far from the camera.
    const update = (s, paused = false) => s.update(1 / 60, 300, 300, camera, paused);
    return { ctx, audio, rig, sources, requests, visit, update };
}

test('no unrelated, hidden, muted or distant performer loads music, and a late decode cannot play after exit', async t => {
    const { audio, requests, sources, visit, update } = setup(t);
    const unrelated = visit({ persona: 'visitor', x: 1, z: 0 });
    update(unrelated); unrelated.dispose();
    const performer = { persona: 'busker', x: 2, y: 50, z: 0 };
    const sound = visit(performer);
    update(sound);
    performer.y = 0; performer.hidden = true; update(sound);
    performer.hidden = false; audio.muted = true; update(sound);
    audio.muted = false; update(sound, true);
    assert.equal(requests.length, 0);
    update(sound);
    assert.equal(requests.length, 1);
    assert.ok(requests[0].pathname.endsWith('/game/assets/busker.mp3'));
    sound.dispose(); await setImmediate(); update(sound);
    assert.equal(sources.length, 0);
});

test('buskers share one decode, follow actual performer and camera position, and pan through the host master', async t => {
    const { ctx, audio, rig, sources, requests, visit, update } = setup(t);
    const near = { persona: 'busker', x: 2, z: 0 }, other = { look: { prop: 'guitar' }, x: -6, z: 0 };
    const sound = visit(near, other);
    update(sound); await setImmediate(); update(sound);
    assert.equal(sources.length, 2);
    const [a, b] = sources, pan = a.target, gain = pan.target;
    assert.ok(a.loop && b.loop && a.buffer === b.buffer);
    assert.notEqual(a.offset, b.offset);
    assert.equal(gain.target, sound.out); assert.equal(sound.out.target, audio.master);
    assert.ok(pan.pan.value > 0.8 && b.target.pan.value < -0.8);
    const level = gain.gain.value;
    for (let i = 0; i < 60; i++) update(sound);
    assert.equal(gain.gain.calls, 1); assert.equal(pan.pan.calls, 1);
    rig.rotation.y = Math.PI; update(sound);
    assert.ok(pan.pan.value < -0.8);
    near.x = 12; update(sound);
    assert.ok(gain.gain.value < level * 0.5);
    rig.position.x = 11; update(sound);
    assert.ok(gain.gain.value > level);
    near.hidden = true; update(sound);
    assert.ok(a.stopped && a.disconnected && pan.disconnected && gain.disconnected);
    sound.dispose();
    assert.ok(b.stopped && b.disconnected);
    const again = visit(other);
    update(again); await setImmediate(); update(again);
    assert.equal(sources.length, 3);
    assert.equal(ctx.decodes, 1); assert.equal(requests.length, 1);
    again.dispose();
});

test('pause preserves loop phase, and both mute controls and walking out of range stop the source', async t => {
    const { ctx, audio, rig, sources, visit, update } = setup(t);
    const sound = visit({ act: 'perform', x: 0, z: 0 });
    update(sound); await setImmediate(); update(sound);
    ctx.currentTime = 33;
    sound.busker.pause(); // menu cancellation when no more frames arrive
    assert.ok(sources[0].stopped);
    ctx.currentTime = 64;
    update(sound, true); assert.equal(sources.length, 1);
    update(sound); assert.equal(sources[1].offset, 5);
    sound.setMuted(true); assert.ok(sources[1].stopped);
    sound.setMuted(false); update(sound);
    audio.muted = true; update(sound); assert.ok(sources[2].stopped);
    audio.muted = false; update(sound);
    rig.position.z = 35; update(sound); assert.ok(sources[3].stopped);
    sound.dispose();
});
