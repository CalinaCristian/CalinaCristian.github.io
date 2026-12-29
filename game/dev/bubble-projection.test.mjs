import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { HUD } from '../src/hud.js';
import { BubbleLayer } from '../src/spots/ui.js';

function scene(t) {
    const element = () => ({ dataset: {}, style: { setProperty() {} }, offsetWidth: 100, offsetHeight: 32, classList: { toggle() {} }, appendChild() {}, remove() { this.removed = true; this.isConnected = false; } });
    const oldWindow = globalThis.window, oldDocument = globalThis.document;
    globalThis.window = { innerWidth: 1000, innerHeight: 600 };
    globalThis.document = { body: { classList: { contains: () => false } }, querySelector: element, querySelectorAll: () => [], createElement: element };
    t.after(() => { globalThis.window = oldWindow; globalThis.document = oldDocument; });
    const rig = new THREE.Group(), camera = new THREE.PerspectiveCamera(70, 5 / 3, 0.1, 1000);
    rig.add(camera); rig.updateMatrixWorld(true);
    const hud = new HUD();
    function say(x, z) {
        hud.say({ x, z, bubbleY: 0 }, 'Line', 'Translation', 'angry');
        return hud.bubbles.at(-1);
    }
    return { rig, camera, hud, say };
}
function tail(b) {
    const [, x, y] = b.el.style.transform.match(/^translate3d\(([^,]+)px,([^,]+)px,0\)/);
    return [+x, +y + 8 * b.s];
}

test('first and later speakers use the same current view after rig turns and collision shake', t => {
    const { rig, camera, hud, say } = scene(t);
    const first = say(-4, -18), second = say(4, -18);
    assert.equal(first.el.style.visibility, 'hidden');
    for (const angle of [0.17, -0.12, 0.09, -0.05, 0]) {
        rig.rotation.set(angle * 0.2, angle, -angle * 0.1);
        rig.position.y = angle;
        hud.update(1 / 60, camera);
        rig.updateMatrixWorld(true); // camera as used by the renderer
        for (const b of [first, second]) {
            const v = new THREE.Vector3(b.v.x, 0, b.v.z).project(camera);
            const [x, y] = tail(b);
            assert.ok(Math.abs(x - (v.x + 1) * 500) < 1e-7);
            assert.ok(Math.abs(y - (1 - v.y) * 300) < 1e-7);
            assert.equal(b.el.style.visibility, '');
        }
    }
});

test('nearest speaker stays on target, other bubbles clear it continuously and hidden ones expire', t => {
    const { camera, hud, say } = scene(t);
    const far = say(0, -16), near = say(0, -10);
    hud.update(1 / 60, camera);
    const y = tail(far)[1];
    assert.equal(tail(near)[1], 300);
    assert.equal(y, 300 - (near.h + 8) * near.s - 4);
    near.v.bubbleY = 0.01;
    hud.update(1 / 60, camera);
    assert.ok(tail(far)[1] < y && tail(far)[1] > y - 1);
    hud.update(1 / 60, camera, '', { bubbleFilter: b => b === far });
    assert.equal(near.el.style.visibility, 'hidden');
    assert.equal(tail(far)[1], 300);
    far.v.z = 5;
    hud.update(1 / 60, camera);
    assert.equal(far.el.style.visibility, 'hidden');
    assert.equal(near.el.style.visibility, '');
    near.until = -1;
    hud.update(1 / 60, camera);
    assert.equal(near.el.removed, true);
});

test('a visit keeps the guide pinned off camera and limits ordinary speakers to three', t => {
    const { camera } = scene(t);
    const { innerWidth, innerHeight } = globalThis;
    Object.assign(globalThis, { innerWidth: 1000, innerHeight: 600 });
    t.after(() => Object.assign(globalThis, { innerWidth, innerHeight }));
    const layer = new BubbleLayer(document.createElement('div'));
    const behind = { x: 1, y: 0, z: 10 };
    const guide = layer.say(behind, 'Guide');
    guide.dataset.prio = '1';
    const crowd = [-7, -3, 3, 7].map(x => layer.say({ x, y: 0, z: -10 }, 'Walk'));
    layer.update(camera);
    assert.equal(guide.style.visibility, '');
    assert.equal(tail({ el: guide, s: 0.9 })[1], 592);
    assert.equal(crowd.filter(el => el.style.visibility === '').length, 3);
    delete guide.dataset.prio;
    layer.update(camera);
    assert.equal(guide.style.visibility, 'hidden');
});

test('replacing the guide line keeps its anchor and leaves the rest of the speaker queue intact', t => {
    const { camera } = scene(t);
    const { innerWidth, innerHeight } = globalThis;
    Object.assign(globalThis, { innerWidth: 1000, innerHeight: 600 });
    t.after(() => Object.assign(globalThis, { innerWidth, innerHeight }));
    const layer = new BubbleLayer(document.createElement('div'));
    const target = { x: 0, y: 0, z: -10 };
    const first = layer.say(target, 'First'); first.dataset.prio = '1';
    layer.update(camera);
    first.remove();
    const next = layer.say(target, 'Next'); next.dataset.prio = '1';
    layer.update(camera);
    assert.equal(layer.list.length, 1);
    assert.equal(next.style.transform, first.style.transform);
    assert.equal(next.style.visibility, '');
    const crowd = [-7, -3, 3, 7].map(x => layer.say({ x, y: 0, z: -10 }, 'Walk'));
    crowd[2].remove();
    layer.say(target, 'Another');
    assert.ok(layer.list.some(b => b.el === next));
    assert.ok(!layer.list.some(b => b.el === crowd[2]));
});
