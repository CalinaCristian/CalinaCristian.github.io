import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { GeoBatch, inPoly } from '../src/spots/kit.js';
import { shopPane, shopPaneMaterial, shopSlot, visitShopBays, lipscaniLayout } from '../src/spots/shop-pane.js';
import { patchWindowLights } from '../src/spots/facade-finish.js';
import { facadeStyle } from '../src/spots/osm.js';
import { addShopInteriors } from '../src/shop-interiors.js';
import { KOMO_KIOSK } from '../src/shop-furniture.js';
import { oldTownGlazing } from '../src/spots/scenes/freddo-look.js';
import { shopDoor } from '../src/spots/scenes/pike-place-facades.js';

test('the KOMO Plaza order screens belong to the mapped restaurant only', () => {
    const data = JSON.parse(readFileSync(new URL('../data/spots/seattle-center.json', import.meta.url), 'utf8'));
    const p = data.pois.find(p => p.id === 'n5067615423');
    assert.ok(inPoly(p.x,p.z,data.buildings.find(b => b.id === 'w417682780').poly));
    assert.equal(shopSlot([p],44.15,96.75),KOMO_KIOSK);
    assert.equal(shopSlot([{...p,id:'another'}],44.15,96.75),6);
    assert.equal(shopSlot([p],p.x+9,p.z),9);
    assert.equal(shopSlot([{...p,level:'1'}],p.x,p.z),9);
});

test('Pike ground-floor display type follows the local shop within its own footprint', () => {
    const data = JSON.parse(readFileSync(new URL('../data/spots/pike-place.json', import.meta.url), 'utf8'));
    for (const [id, name, expected] of [
        ['w367894553', 'Starbucks', 0], ['w367894552', 'Le Panier', 1], ['w206858888', 'Lamplight Books', 5],
    ]) {
        const poly = data.buildings.find(b => b.id === id).poly;
        const tenants = data.pois.filter(p => (p.shop || p.amenity) && (!p.level || Number(p.level) === 0) && inPoly(p.x, p.z, poly));
        const p = tenants.find(o => o.name === name);
        assert.equal(shopSlot(tenants, p.x, p.z), expected);
        assert.equal(shopSlot(tenants, p.x + 80, p.z), 9);
    }
});

const close = (x, expected) => assert.ok(Math.abs(x - expected) < .00001, x + ' vs ' + expected);

test('Pike registers one physical room per display, with outward winding and its own frame', () => {
    const b = new GeoBatch(), material = shopPaneMaterial();
    const ctx = { scene:new THREE.Scene(), extras:{}, data:{} };
    for (let i = 0; i < 4; i++) {
        const yaw = i * Math.PI / 2;
        shopPane(ctx, b, 0, .5, 0, yaw, 3, 2, i);
    }
    const group = b.build('test', { matOverrides: { 'pp-shop': material } });
    ctx.scene.add(group);
    assert.equal(group.children.length, 1);
    assert.equal(group.children[0].material, material);
    assert.equal(material.transparent, false);
    assert.ok(material.userData.nightGlow > material.userData.dayGlow && material.userData.dayGlow > 0);
    assert.equal(b.tris, 8);
    const { normal } = group.children[0].geometry.attributes;
    const bays = visitShopBays(ctx);
    assert.equal(bays.length, 4);
    for (let i = 0; i < 4; i++) {
        const yaw = i * Math.PI / 2, n = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
        assert.ok(new THREE.Vector3().fromBufferAttribute(normal, i * 4).dot(n) > .999);
        assert.equal(bays[i].framed, true);
        assert.equal(bays[i].yaw, yaw);
        assert.equal(bays[i].slot, i);
        assert.equal(bays[i].width, 3);
        assert.equal(bays[i].height, 2);
        assert.equal(bays[i].y, .5);
    }
    const rooms = addShopInteriors(ctx.scene, bays);
    const camera = new THREE.PerspectiveCamera(60, 1, .1, 200);
    camera.position.set(0, 1.5, 6); camera.updateMatrixWorld();
    ctx.scene.updateMatrixWorld();
    ctx.scene.onBeforeRender(null, ctx.scene, camera);
    const [front] = rooms.children;
    assert.equal(front.count, 1);
    assert.ok(rooms.children.slice(1).every(o => o.count === 0));
    const m = new THREE.Matrix4();
    front.getMatrixAt(0, m);
    close(m.elements[13], .5);
    const box = new THREE.Box3().setFromBufferAttribute(front.geometry.attributes.position).applyMatrix4(m);
    assert.ok(box.min.z < -1, 'physical fixtures extend behind the opening');
});

test('Pike door geometry leaves a clear sightline to the same display', () => {
    const b = new GeoBatch();
    shopDoor((...args) => b.box(...args), .75, 0, '#222222');
    const door = b.build('door');
    const blocked = (x, y) => new THREE.Raycaster(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1))
        .intersectObject(door).length > 0;
    for (const x of [.45, .75, 1.05]) for (const y of [.91, 1.4, 1.89]) assert.equal(blocked(x,y), false);
    for (const [x, y] of [[.35,1.4],[1.15,1.4],[.75,.5],[.75,2]]) assert.equal(blocked(x,y), true);
});

function wall(style) {
    const m = new THREE.MeshStandardMaterial({ map: new THREE.Texture(), emissiveMap: new THREE.Texture() });
    m.name = 'facade-' + style; m.userData.style = facadeStyle(style);
    const b = new GeoBatch();
    for (let i = 0; i < 3; i++) {
        const v = i === 2 ? .25 : 0, z = -8 * i;
        b.quad([0,0,z], [8,0,z], [8,4.3,z], [0,4.3,z], '#ffffff', 'test', [0,v,.5,v,.5,v+.25,0,v+.25]);
    }
    const group = b.build('osm-buildings', { matOverrides: { test:m } });
    // Seattle shares wall attributes across chunks. The middle facade is
    // absent from the index, as are cut openings for authored interiors.
    group.children[0].geometry.setIndex([0,1,2,0,2,3,8,9,10,8,10,11]);
    return group;
}

test('Seattle and Bucharest use the indexed ground-floor glass, excluding upper storeys, offices and nearby unrelated tenants', () => {
    const data = { buildings:[{ poly:[[0,0],[8,0],[8,-4],[0,-4]] }], pois:[
        { x:2,z:-.5,shop:'books' }, { x:6,z:-.7,amenity:'pharmacy' },
        { x:2,z:.1,shop:'hairdresser' }, { x:2,z:-.1,level:'1',shop:'clothes' },
    ] };
    for (const style of ['shop', 'bucshop', 'office']) {
        const scene = wall(style), m = scene.children[0].material;
        assert.ok(patchWindowLights(m));
        const shader = { ...THREE.ShaderLib.standard, uniforms:{} };
        m.onBeforeCompile(shader);
        assert.equal(shader.uniforms.shopAtlas, undefined);
        assert.doesNotMatch(shader.fragmentShader, /shopRoom/);
        const bays = visitShopBays({ scene, extras:{}, data });
        if (style === 'office') { assert.equal(bays.length, 0); continue; }
        assert.deepEqual(bays.map(b => b.slot), [5, 8]);
        assert.deepEqual(bays.map(b => b.x), [2, 6]);
        for (const b of bays) {
            assert.equal(b.framed, false);
            close(b.z, 0); close(b.yaw, 0);
            close(b.width, (style === 'shop' ? .88 : .8) * 4);
            close(b.height, (style === 'shop' ? .67 * .75 : .68 * .78) * 4.3);
            close(b.y, (style === 'shop' ? .05 : .06) * 4.3);
        }
    }
});

test('cached Seattle context applies its local projection, elevation and translation to display placement', () => {
    const scene = new THREE.Scene(), chunk = wall('shop');
    chunk.position.set(100, -8, -250);
    chunk.scale.set(1.05, 1, .95);
    scene.add(chunk);
    const bays = visitShopBays({ scene, extras:{}, data:{} });
    assert.equal(bays.length, 2);
    close(bays[0].x, 102.1);
    close(bays[0].y, -8 + 4.3*.05);
    close(bays[0].z, -250);
    close(bays[0].width, .88 * 4 * 1.05);
});

test('Lipscani aligns real fixtures below the transom and keeps the doors and awnings clear', t => {
    const previous = globalThis.document;
    t.after(() => { if (previous) globalThis.document = previous; else delete globalThis.document; });
    const noop = () => {};
    const paint = { createLinearGradient: () => ({addColorStop:noop}), save: noop, restore: noop,
        arc: noop, strokeRect: noop, drawImage: noop, beginPath: noop, rect: noop, clip: noop,
        fillRect: noop, fill: noop, moveTo: noop, lineTo: noop, closePath: noop };
    globalThis.document = { createElement: () => ({ getContext: () => paint }) };
    const scene = wall('bucshop'), ctx = { scene, extras:{ buildings:{ group:scene } }, data:{} };
    oldTownGlazing(ctx, null);
    const mesh = scene.children[0], shader = { ...THREE.ShaderLib.standard, uniforms:{} };
    assert.equal(mesh.material.name, 'old-town-shopfront-atlas');
    mesh.material.onBeforeCompile(shader);
    assert.match(shader.fragmentShader, /otSeed/);
    // The ground-floor quad continues below the highest point of a sloped site.
    // Repeating it vertically used to draw a second glowing shop in the foundation.
    assert.doesNotMatch(shader.fragmentShader, /fract\(otU\.y\)/);
    assert.match(shader.fragmentShader, /clamp\(otU\.y,/);
    assert.match(shader.fragmentShader, /emissiveColor\.rgb \* \(1\.0 - otFoundation\)/);
    assert.doesNotMatch(shader.fragmentShader, /shopRoom/);
    assert.equal(shader.uniforms.shopAtlas, undefined);
    // White wall seed (63*15) selects cells 1 and 6.
    const bays = visitShopBays(ctx);
    assert.equal(bays.length, 3);
    assert.ok(bays.every(b => b.framed));
    close(bays[0].width, 4 * 220 / 256);
    close(bays[0].height, 4.3 * (256 - 96 - 27 - 36) / 256);
    assert.deepEqual(lipscaniLayout(6).wins, [[18,93], [163,238]]);
    for (const b of bays.slice(1)) {
        close(b.width, 4 * 75 / 256);
        close(b.height, 4.3 * (256 - 60 - 27 - 36) / 256);
        assert.ok(Math.abs(b.x - 6) > b.width / 2 + 4 * 29 / 256);
    }
});
