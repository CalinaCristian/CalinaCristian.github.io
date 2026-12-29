import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { apertureSource } from '../src/spots/scenes/seattle-center-aperture.js';
import { localAssets } from './spot-test-assets.mjs';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/seattle-center.json', import.meta.url)));
const id = 'w436966882';

test('Aperture on Fifth leaves other sites, changed sources and new tenants alone', () => {
    const data = read(), b = data.buildings.find(b => b.id === id);
    const volume = data.buildingGeometry.volumes.find(v => v.source === id);
    const member = {source:id, footprint:b.poly, top:volume.roofTop, minHeight:volume.minH};
    const site = (building={}, source={}, change={}) => apertureSource({
        data: { id:data.id, buildings:[{...b,...building}], pois:data.pois, ...change },
        extras: { buildings:{sourceMembers:[{...member,...source}]} },
    });
    assert.ok(Math.abs(site().base-volume.datum) < 1e-6);
    for (const variant of [{id:'w2'}, {k:'hotel'}, {lv:7}, {h:22}, {addr:''}, {hasParts:true},
        {roof:'gabled'}, {holes:[b.poly]}, {poly:b.poly.map(([x,z]) => [x+.1,z])}]) {
        assert.equal(site(variant),undefined);
    }
    for (const invalid of [{source:'w2'}, {residual:true}, {footprint:b.poly.slice(1)}, {minHeight:2}]) {
        assert.equal(site({},invalid),undefined);
    }
    assert.equal(site({},{},{id:'pike-place'}),undefined);
    assert.equal(site({},{},{pois:[{shop:'books',x:155,z:62}]}),undefined);
});

test('Aperture on Fifth preserves its source, wraps the corner and lights the lobby', async t => {
    localAssets(t);
    const data = read(), b = data.buildings.find(b => b.id === id);
    const before = structuredClone(b.poly);
    const visit = await loadSpot('space-needle', null, { data });
    try {
        const {ctx} = visit, buildings = ctx.extras.buildings, {base} = apertureSource(ctx);
        assert.equal(buildings.sourceGeometry.cacheHit,true);
        assert.equal(buildings.geometryCache,data.buildingGeometry);
        assert.deepEqual(b.poly,before);
        const colliders = buildings.colliders.filter(c => c.sources?.includes(id));
        assert.equal(colliders.length,1);
        assert.deepEqual(colliders[0].poly,before);
        assert.equal(colliders[0].y1,base+20.8);

        const group = ctx.scene.getObjectByName('aperture-on-fifth');
        let triangles=0;
        for (const m of group.children) {
            const g = m.geometry;
            triangles += g.index.count/3;
            g.computeBoundingBox();
            assert.ok(g.boundingBox.max.y <= base+20.801,'details respect the roofline');
        }
        t.diagnostic(`${triangles} static triangles in ${group.children.length} meshes`);
        assert.ok(triangles<10000 && group.children.length<=6);
        const mesh = key => group.getObjectByName('aperture-on-fifth:'+key);
        assert.ok(mesh('evening').material.userData.nightGlow>0);
        assert.equal(mesh('pp-shop').geometry.index.count,36);
        const sample = (i,u,y) => {
            const [x,z] = before[i], [b,d] = before[(i+1)%4];
            const tangent = new Vector3(b-x,0,d-z).normalize();
            const normal = new Vector3(-tangent.z,0,tangent.x);
            const eye = new Vector3(x,base+y,z).addScaledVector(tangent,u).addScaledVector(normal,3);
            const ray = new Raycaster(eye,normal.negate(),0,3);
            const hit = ray.intersectObject(group)[0];
            assert.ok(hit,`uncovered wall at edge ${i}, ${u} m, y=${y}`);
            return {depth:3-hit.distance, key:hit.object.name.split(':')[1]};
        };
        // From roof to base, the three red-banded glazed corridors
        // protrude beyond the dark ends framing the inset silver panels.
        for (let row=0; row<5; row++) {
            const y = 6.84+2.775*row;
            for (const [edge,x] of [[0,25.64],[2,9.95],[3,22.37]]) {
                const glass = sample(edge,x,y);
                assert.equal(glass.key,'glass');
                assert.ok(Math.abs(glass.depth-.738)<.001);
            }
            assert.ok(sample(3,2.15,y).depth>.4);
            assert.ok(sample(3,14.37,y).depth<.25);
            assert.ok(sample(3,19.02,y).depth>.19,'three-light beside the John Street corridor');
        }
        // Two live/work rooms, two community bays, and the corner lobby.
        for (const [i,x] of [[2,2.9],[2,14.81],[3,14.9],[3,19.2],[2,32.11],[3,3.71]]) {
            assert.equal(sample(i,x,1.31).key,'pp-shop');
        }
        assert.ok(sample(3,16.69,2.47).depth>1.7);
    } finally {
        visit.dispose();
    }
});
