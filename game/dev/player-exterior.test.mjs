import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { PLAYER_CAR } from '../src/vehicle-models.js';
import { bodyMat, fleetMaterial, parkedMaterial, partsMat } from '../src/vehicle-materials.js';
import { makeVehicle, setVehicleSnow } from '../src/vehicles.js';

const exterior = city => {
    // game-foot.js keeps the player's car in the main fleet after exiting.
    const car = makeVehicle(PLAYER_CAR.kind, PLAYER_CAR.paint, { instanced: true, city });
    car.userData.parked = true;
    return car.userData._model;
};
const frontFaces = new THREE.MeshBasicMaterial({ side: THREE.FrontSide });
const rays = geometry => {
    const mesh = new THREE.Mesh(geometry, frontFaces);
    return (x, y, end = 1) => new THREE.Raycaster(new THREE.Vector3(x, y, 3 * end),
        new THREE.Vector3(0, 0, -end)).intersectObject(mesh, false);
};
const painted = (g, hit) => g.attributes.aMat.getW(hit.face.a) % 2 === 1;

test('parking for an office before getting out keeps the Tucson for the walk and changes plates across cities', async t => {
    globalThis.location = { hostname: '', search: '' };
    t.after(() => { delete globalThis.location; delete globalThis.document; });
    const { StoryMethods } = await import('../src/game-story.js');
    const { FootMethods } = await import('../src/game-foot.js');
    const { Office } = await import('../src/office.js');
    const noop = () => {}, el = { classList: { add: noop, remove: noop } };
    globalThis.document = { body: el, querySelector: () => el, getElementById: () => el };
    const game = Object.assign(new StoryMethods(), {
        player: { x: 3, z: 8, surfY: .36, heading: 0, fx: 0, fz: -1, resetLook: noop, camHolder: new THREE.Group() },
        camera: new THREE.PerspectiveCamera(), scene: new THREE.Scene(), r3d: {}, setDriveRigShown: noop,
        audio: { stopEngine: noop, blip: noop }, hud: { toast: noop, setLimit: noop, setSpeed: noop, prompt: noop },
        foot: { enter: noop }, flags: {}, nav: {}, world: {}, traffic: {}, talkData: noop, input: { flush: noop }
    });
    // Observe the exterior in the office, then exercise the actual street
    // restore path by simulating a room whose renderer is unavailable.
    const noRenderer = new Error('headless office');
    let parked, box;
    t.mock.method(Office.prototype, 'build', () => { parked = game.carBody; box = game.carBox; throw noRenderer; });
    t.mock.method(console, 'warn', (_, error) => assert.equal(error, noRenderer));
    for (const id of ['bucharest','seattle']) {
        const last = game.carBody;
        game.state = 'drive'; game.city = { id };
        game.enterOffice({ id: 'test' });
        assert.equal(game.state, 'drive');
        assert.notEqual(parked, last);
        assert.equal(parked.parent, null);
        assert.equal(parked.userData.kind, 'tucson');
        assert.equal(parked.userData.city, id);
        assert.equal(parked.userData._paint.getHexString(), PLAYER_CAR.paint.slice(1));
        assert.ok(parked.userData.parked && parked.userData.instanced);
        assert.deepEqual([box.length, box.width], [PLAYER_CAR.L, PLAYER_CAR.W]);
        assert.equal(FootMethods.prototype.exitCar.call(game), true);
        assert.equal(game.carBody, parked);
        assert.deepEqual(game.carBox, box);
        assert.equal(parked.parent, game.scene);
        assert.deepEqual(parked.position.toArray(), [3,.36,8]);
        parked.removeFromParent();
        game.carBox = null;
    }
});

test('player exterior has a front-facing body under the plate, lamps and bumpers at every detail level', () => {
    const m = exterior('bucharest');
    for (const g of new Set([m.geo, m.hi, m.parked, m.far])) {
        const cast = rays(g);
        for (const end of [-1, 1]) for (const x of [-.71, -.49, -.29, -.13, .02, .22, .39, .56, .72]) {
            for (const y of [.395, .465, .545, .605, .675, .755, .805, .865, .915]) {
                const hit = cast(x, y, end).find(h => painted(g, h));
                const limit = g === m.far && end < 0 ? 1.8 : 2.05;
                assert.ok(hit && end * hit.point.z > limit && end * hit.normal.z > .4, `open end ${end} at ${x}, ${y}`);
            }
        }
    }
});

test('the full light bar, both pairs of tail lamps and each city plate clear the curved hatch', () => {
    for (const city of ['bucharest', 'seattle']) {
        const g = exterior(city).geo, cast = rays(g);
        const tail = (x, y) => {
            const hits = cast(x, y), first = hits[0], body = hits.find(h => painted(g, h));
            assert.ok(g.attributes.aMat.getX(first.face.a) > 10 && first.point.z > body.point.z, `tail lamp ${x}, ${y}`);
        };
        for (let i = -14; i <= 14; i++) tail(i * .05, 1.01);
        for (const x of [-.6, -.5, .5, .6]) for (const y of [.84, .91, .98]) tail(x, y);
        for (const x of [-.12, .01, .12]) {
            assert.equal(painted(g, cast(x, .72)[0]), false);
            assert.ok(g.attributes.color.getX(cast(x, .585, -1)[0].face.a) > .65, 'white plate clears intake');
        }
        for (const x of [-.7, -.61, .61, .7]) {
            assert.ok(g.attributes.aMat.getX(cast(x, .7, -1)[0].face.a) > 0, 'headlights clear pods');
        }
    }
});

test('snow uses the body paint bit on the main fleet and parked lots, keeping panes and lights clear', () => {
    const m = exterior('bucharest');
    for (const g of [m.geo, m.far, m.parked]) {
        const cast = rays(g);
        for (const end of [-1, 1]) {
            const glass = cast(.25, 1.3, end)[0];
            if (g !== m.far) assert.ok(glass.normal.y > .45, 'inclined glass would collect snow from slope alone');
            assert.equal(painted(g, glass), false);
        }
        const a = g.attributes.aMat;
        for (let i = 0; i < a.count; i++) if (a.getX(i) > 0) assert.equal(a.getW(i) % 2, 0);
    }
    const shader = material => {
        const source = { ...THREE.ShaderLib.standard, uniforms: {} };
        material.onBeforeCompile(source);
        return source;
    };
    setVehicleSnow(1);
    try {
        for (const [material, amount] of [[fleetMaterial(), .55], [parkedMaterial(), 1]]) {
            const sh = shader(material);
            assert.equal(sh.uniforms.uSnow.value, amount);
            assert.match(sh.vertexShader, /vMat = vec4\(aMat.xyz, mod\(aMat.w, 2.0\)\)/);
            assert.match(sh.fragmentShader, /snK = uSnow \* vMat.w \* smoothstep/);
        }
        assert.match(shader(bodyMat(PLAYER_CAR.paint)).fragmentShader, /snK = uSnow \* smoothstep/);
        assert.equal(shader(partsMat(1, 0)).uniforms.uSnow, undefined);
    } finally { setVehicleSnow(0); }
});
