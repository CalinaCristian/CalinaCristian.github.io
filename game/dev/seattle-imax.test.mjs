import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { buildImax } from '../src/spots/scenes/seattle-center-imax.js';
import { spotWallColour } from '../src/spots/wall-review.js';
import { localAssets } from './spot-test-assets.mjs';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/seattle-center.json', import.meta.url)));
const ids = ['w394955903','w394955876','w394955877','w394955878'];

test('Boeing IMAX defers to changed OSM geometry', () => {
    for (const id of ids) {
        const data = read();
        data.buildings.find(b => b.id === id).poly[1][0] += .1;
        // No render state is provided. A changed member must exit before
        // any mesh, collision or planting work.
        buildImax({ data, skipBuildings: new Set() });
    }
});

test('IMAX has a curved white drum on a grey base with no windows or roof fragments', async t => {
    localAssets(t);
    const data = read(), cache = structuredClone(data.buildingGeometry);
    const visit = await loadSpot('space-needle', null, { data });
    try {
        const { ctx } = visit, native = ctx.extras.buildings;
        const group = visit.scene.getObjectByName('boeing-imax');
        assert.deepEqual(group.userData.sources, ids);
        assert.equal(native.sourceGeometry.cacheHit, true);
        assert.deepEqual(native.geometryCache, cache);
        for (const id of ids) {
            const member = native.sourceMembers.find(v => v.source === id);
            assert.deepEqual(member.footprint, data.buildings.find(b => b.id === id).poly);
            assert.ok(ctx.colliders.some(c => c.sources?.includes(id) && c.y1 === member.top));
        }
        const orb = data.buildings.find(b => b.id === ids[3]);
        assert.equal(spotWallColour(orb),'#f1f1f0');
        const top = native.sourceMembers.find(v => v.source === orb.id).top;
        const equator = top-orb.roofH;
        group.updateMatrixWorld(true);
        native.group.updateMatrixWorld(true);
        const hit = (p,d) => new Raycaster(new Vector3(...p), new Vector3(...d))
            .intersectObjects([group,native.group])[0];
        const east = (angle,y) => {
            const x = Math.cos(angle), z = Math.sin(angle);
            return hit([-92.1+29*x,y,80.4+29*z],[-x,0,-z]);
        };
        for (let i = -9; i <= 9; i++) {
            const a = .1*i;
            assert.equal(east(a,3.5).object.name, 'boeing-imax:concrete');
            const waist = east(a,equator);
            for (const y of [equator-1.6, equator, equator+4]) {
                const face = east(a,y);
                assert.equal(face.object.name,'boeing-imax:paint');
                if (y !== equator) assert.ok(face.distance > waist.distance);
            }
            // The museum's parent slab used to extend through this air gap.
            const ledge = hit([-92.1+19.7*Math.cos(a),25,80.4+19.7*Math.sin(a)],[0,-1,0]);
            assert.equal(ledge.object.name,'boeing-imax:concrete');
        }
        assert.ok(Math.abs(hit([-92,25,80.45],[0,-1,0]).point.y-top)<.02);
        assert.ok(group.children.reduce((n,m) => n+m.geometry.index.count/3,0)<9000);
    } finally {
        visit.dispose();
    }
});
