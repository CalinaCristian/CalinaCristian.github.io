import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { MOPOP_LOBES } from '../src/spots/scenes/seattle-center-mopop.js';
import { ILIAD, iliadSteel } from '../src/spots/scenes/seattle-center-heroes.js';
import { collideBuildings } from '../src/world-collide.js';
import { localAssets } from './spot-test-assets.mjs';

test('Seattle Center boundaries match the playable scene', async t => {
    let visit;
    t.after(() => visit?.dispose());
    localAssets(t);
    const data = JSON.parse(readFileSync(new URL('../data/spots/seattle-center.json', import.meta.url)));
    const original = structuredClone(data.ways);
    visit = await loadSpot('space-needle', null, { data });
    const { ctx, ground, colliders, scene } = visit;
    await t.test('Sixth Avenue stays east of the fountain and the source extract is unchanged', () => {
        assert.deepEqual(data.ways, original);
        const { x, z } = ctx.ll(47.6176014, -122.3437382);
        for (const id of ['w239827009','w1147253715']) {
            const way = ctx.data.ways.find(w => w.id === id);
            assert.ok(way.pts.some(([u,v]) => u === x && v === z));
            assert.ok(way.pts.every(([u]) => u > 350));
            assert.ok(ctx.painter.ways.includes(way));
        }
        assert.deepEqual(ctx.data.ways.find(w => w.id === 'w12903131'), original.find(w => w.id === 'w12903131'));
    });
    await t.test('each curved MoPOP lobe uses its visible wall column at walking height', () => {
        for (const id of MOPOP_LOBES) {
            const b = colliders.find(c => c.source === id && c.poly);
            const pos = scene.getObjectByName('mopop-lobe:' + id).geometry.attributes.position;
            const stride = b.poly.length + 1;
            assert.equal((pos.count - 1) / stride, 10);
            // Check the actual ruled segments, independent of vertex winding and roof closure.
            const start = new THREE.Vector3(), end = new THREE.Vector3(), p = new THREE.Vector3();
            for (let i = 0; i < b.poly.length; i++) {
                const [x,z] = b.poly[i];
                let best = Infinity;
                for (let row = 0; row < 9; row++) {
                    start.fromBufferAttribute(pos, i + row*stride);
                    end.fromBufferAttribute(pos, i + (row+1)*stride);
                    const y = Math.max(start.y, Math.min(end.y, ground.walkTop(x,z)+.9));
                    p.lerpVectors(start, end, (y-start.y)/(end.y-start.y));
                    best = Math.min(best, Math.hypot(x-p.x,z-p.z));
                }
                assert.ok(best < .15, id + ' ' + best);
            }
        }
    });
    await t.test('station posts end at the soffit, gates cover both tracks and the concourse is open', () => {
        for (const id of ['w333355314', 'w333355315', 'w333355317']) {
            const deck = ground.surfaces.find(s => s.name === 'monorail-platform-' + id);
            const supports = colliders.filter(c => c.source === id && c.prop);
            assert.ok(supports.length > 0);
            for (const c of supports) {
                assert.ok(Math.abs(c.y + c.h - deck.bottom) < .001);
                assert.equal(collideBuildings([c], c.x, c.z, .3, deck.top()), null);
                assert.ok(collideBuildings([c], c.x, c.z, .3, c.y));
            }
            const gates = colliders.filter(c => c.source === id && c.wall);
            assert.equal(gates.length, id === 'w333355314' ? 2 : 1);
            for (const c of gates) {
                assert.equal(collideBuildings([c], c.x, c.z, .3, deck.bottom), null);
                const r = collideBuildings([c], c.x, c.z, .3, deck.top());
                assert.ok(deck.contains(c.x + r.px, c.z + r.pz));
            }
            const x = Math.min(...deck.poly.map(q => q[0])) + .8;
            const z = deck.poly.filter(q => q[0] < x).map(q => q[1]);
            assert.equal(collideBuildings(colliders, x, (Math.min(...z)+Math.max(...z))/2, .3, deck.top()+.2), null);
        }
    });
    await t.test('Seattle Center station has two roof lights, a solid booth and an open aisle to all platforms', () => {
        const canopy=scene.getObjectByName('monorail-station-canopy');
        const station=scene.getObjectByName('monorail-station');
        assert.ok(scene.getObjectByName('sign:INFORMATION'));
        assert.ok(ctx.skipBuildings.has('w161609433'));
        assert.equal(station.children.length,3);
        assert.ok(station.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<6700);
        const deck=ground.surfaces.find(s=>s.name==='monorail-platform-w333355314').top();
        const hit=(x,z)=>collideBuildings(colliders,x,z,.33,deck);
        assert.ok(hit(-55.45,-79.9));
        assert.ok(hit(-51,-74.3));
        for(let z=-68;z>=-90;z-=.25)assert.equal(hit(-52,z),null,'south approach '+z);
        for(const z of [-72.5,-81.5,-90]){
            for(let x=-52;x<=-46.1;x+=.25)assert.equal(hit(x,z),null,'access '+x+', '+z);
        }
        const roof=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,deck,z),new THREE.Vector3(0,1,0))
            .intersectObject(canopy)[0]?.distance;
        for(const [x,n,s] of [[-43,-86.5,-76.7],[-8,-87.3,-80.3],[1,-87.5,-81.1]]){
            assert.ok(roof(x,n)>4.5 && roof(x,s)>4.5);
            assert.equal(roof(x,(n+s)/2),undefined);
        }
    });
    await t.test('the station shop ends at the soffit and the passengers wait on the island', () => {
        const wall = colliders.find(c => c.source === 'w161609433' && c.poly);
        const south = ground.surfaces.find(s => s.name === 'monorail-platform-w333355315');
        const island = ground.surfaces.find(s => s.name === 'monorail-platform-w333355314');
        assert.equal(wall.y1,south.bottom);
        assert.ok(collideBuildings([wall],-13,-75.18,.29,.2));
        assert.equal(collideBuildings([wall],-13,-75.18,.29,south.top()),null);
        const ray = new THREE.Raycaster(new THREE.Vector3(-13,.2,-76),new THREE.Vector3(0,0,1),0,1);
        const face = ray.intersectObject(scene.getObjectByName('monorail-platforms'))[0];
        assert.ok(face && Math.abs(face.point.z+75.33)<.06);
        const riders = visit.crowd.peds.filter(p => p.group?.line && p.group.y === island.top());
        assert.equal(riders.length,6);
        for (const p of riders) {
            assert.ok(island.contains(p.x,p.z));
            assert.equal(p.y,island.top());
        }
        for (const way of ctx.data.ways.filter(w => /^w(33335531[457]|516254425|637649471)$/.test(w.id))) {
            assert.ok(!ctx.crowdCfg.paths.includes(way.pts));
        }
    });
    await t.test('all five Olympic Iliad feet meet the drawn lawn and retain their upper joints', () => {
        const mesh = scene.getObjectByName('olympic-iliad'), pos = mesh.geometry.attributes.position;
        mesh.updateWorldMatrix(true, false);
        const nominal = iliadSteel(), reference = nominal.attributes.position;
        const steps = reference.count / ILIAD.n / 8;
        const legs = colliders.filter(c => c.source === 'n3211770187' && c.h > 2);
        assert.equal(legs.length, 5);
        assert.equal(pos.count, reference.count);
        const point = new THREE.Vector3(), centre = new THREE.Vector3();
        let feet = 0;
        for (let start = 0; start < pos.count; start += 8 * steps) {
            if (Math.abs(reference.getY(start)) > .001) continue;
            feet++;
            centre.set(0,0,0);
            for (let j = 0; j < steps; j++) {
                point.fromBufferAttribute(pos, start + j).applyMatrix4(mesh.matrixWorld);
                const cover = ground.drawnHeightAt(point.x, point.z) - point.y;
                assert.ok(cover >= 0 && cover < .13, 'base seats just under the sloping lawn');
                centre.add(point);
                const upper = start + steps + j;
                assert.ok(point.fromBufferAttribute(pos, upper).equals(new THREE.Vector3().fromBufferAttribute(reference, upper)));
            }
            centre.divideScalar(steps);
            const leg = legs.find(c => Math.hypot(c.x-centre.x,c.z-centre.z) < .001);
            assert.ok(leg && Math.abs(leg.y-centre.y) < .001, 'solid support starts on the fitted rim');
            assert.ok(collideBuildings([leg],leg.x,leg.z,.3,ground.drawnHeightAt(leg.x,leg.z)+.2));
        }
        assert.equal(feet, 5);
        nominal.dispose();
    });
    await t.test('all five Needle plaques show their printed side head-on from the pavilion walk', () => {
        const titles = new Set(data.spots['space-needle'].plaques.map(p => p.title));
        const signs = ctx.interactables.filter(i => i.kind === 'plaque' && titles.has(i.plaque.title));
        assert.equal(signs.length, 5);
        for (const {plaque, x, z} of signs) {
            // The reader stands 80 cm in from the 26 m plaque circle.
            const dx = .3-plaque.x, dz = .7-plaque.z;
            assert.ok(Math.hypot(x-plaque.x-.8*dx/26, z-plaque.z-.8*dz/26) < .001);
            const floor = ground.drawnHeightAt(x,z);
            assert.equal(collideBuildings(colliders,x,z,.3,floor+.2), null);
            plaque.mesh.updateWorldMatrix(true,true);
            const board = plaque.mesh.children.find(c => Array.isArray(c.material));
            const eye = new THREE.Vector3(x,floor+1.6,z);
            const view = board.getWorldPosition(new THREE.Vector3()).sub(eye).normalize();
            const hit = new THREE.Raycaster(eye,view).intersectObject(plaque.mesh,true)[0];
            assert.ok(hit.object.material[hit.face.materialIndex].map, 'the text is visible');
            const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
            assert.ok(normal.dot(view) < -.96, 'the bronze board faces the reader');
        }
    });
    await t.test('the glazed SpaceBase entrance still allows standing at the elevator prompt', () => {
        const lift = ctx.interactables.find(i => i.tourActivityIds?.includes('up-the-needle') && i.y < 10);
        assert.equal(collideBuildings(colliders, lift.x, lift.z, .3, lift.y+.2), null);
        scene.updateMatrixWorld(true);
        const ray = new THREE.Raycaster(new THREE.Vector3(lift.x, lift.y+1, lift.z), new THREE.Vector3(0,0,-1), 0, 1.5);
        const hits = ray.intersectObject(scene.getObjectByName('needle-gallery:gallery-glass'));
        assert.ok(hits.length && hits[0].object.material.transparent);
    });
});
