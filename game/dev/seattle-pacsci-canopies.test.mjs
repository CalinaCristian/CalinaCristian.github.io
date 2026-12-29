import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Color, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { inPoly } from '../src/spots/kit.js';
import { insideInterior } from '../src/spots/precip-shelter.js';
import { spotWallColour } from '../src/spots/wall-review.js';
import { localAssets } from './spot-test-assets.mjs';

test('Pacific Science Center keeps its original halls, open shelters and solid Denny Way terraces', async t => {
    localAssets(t);
    const data = JSON.parse(readFileSync(new URL('../data/spots/seattle-center.json', import.meta.url)));
    const cases = [
        ['w231764935', 'pacsci-picnic-shelter', 4, -143.7, 156.6],
        ['w394955909', 'pacsci-denny-canopy', 12, -165.45, 190.68],
    ];
    const originals = cases.map(([id]) => structuredClone(data.buildings.find(b => b.id === id).poly));
    const visit = await loadSpot('space-needle', null, { data });
    try {
        const { ctx } = visit, { buildings, sourceContext, interiors } = ctx.extras;
        for (const [i, [id, name, count, x, z]] of cases.entries()) {
            const ring = ctx.data.buildings.find(b => b.id === id).poly;
            assert.deepEqual(ring, originals[i]);
            const cover = visit.scene.getObjectByName(name);
            assert.equal(cover.userData.sourceId, id);
            cover.updateMatrixWorld(true);
            assert.ok(!buildings.sourceMembers.some(m => m.source === id));
            assert.ok(!sourceContext.renderedSourceIds.includes(id));
            assert.ok(sourceContext.modelOmitIds.has(id) && sourceContext.visualOmitIds.has(id));
            const posts = ctx.colliders.filter(c => c.source === id || c.sources?.includes(id));
            assert.equal(posts.length, count);
            const y = ctx.ground.heightAt(x, z);
            assert.ok(insideInterior(interiors, x, y + 1.65, z));
            for (const post of posts) {
                assert.ok(post.post && inPoly(post.x, post.z, ring));
                const foot = ctx.ground.heightAt(post.x, post.z);
                const ray = new Raycaster(new Vector3(post.x, foot - .3, post.z), new Vector3(0, 1, 0));
                const base = ray.intersectObject(cover)[0].point.y;
                assert.ok(base <= foot && base >= foot - .15);
            }
            const up = new Raycaster(new Vector3(x, y, z), new Vector3(0, 1, 0));
            const down = new Raycaster(new Vector3(x, y + 8, z), new Vector3(0, -1, 0));
            const soffit = up.intersectObject(cover)[0].point.y;
            const top = down.intersectObject(cover)[0].point.y;
            assert.ok(soffit - y > 2.5 && top >= soffit);
            const across = new Raycaster(new Vector3(x, y + 1.65, z), new Vector3(1, 0, 0));
            assert.equal(across.intersectObject(cover).length, 0);
        }
        const terraces = visit.scene.getObjectByName('pacsci-terraces');
        terraces.updateMatrixWorld(true);
        for (const [id, x] of [['w394955910', -122.9], ['w394955911', -184]]) {
            const source = data.buildings.find(b => b.id === id);
            const collider = ctx.colliders.find(c => c.source === id);
            assert.deepEqual(collider.poly, source.poly);
            assert.ok(collider.solid && !buildings.sourceMembers.some(m => m.source === id));
            assert.ok(sourceContext.modelOmitIds.has(id) && !sourceContext.renderedSourceIds.includes(id));
            const south = new Raycaster(new Vector3(x, 2.1, 194), new Vector3(0, 0, -1));
            const wall = south.intersectObject(terraces)[0];
            assert.equal(wall.object.material.name, 'pacsci-exposed-aggregate');
            assert.equal(new Color().fromBufferAttribute(wall.object.geometry.attributes.color, wall.face.a).getHexString(), spotWallColour(source).slice(1));
            const down = new Raycaster(new Vector3(x, 15, 185), new Vector3(0, -1, 0));
            const roof = down.intersectObject(terraces)[0];
            assert.equal(roof.object.material.name, 'roofs');
            assert.ok(Math.abs(roof.point.y - collider.y1) < .001);
            assert.equal(ctx.ground.groundAt(x, 185, 15), collider.y1);
        }
        // The two OSM paths south of the museum must remain above the
        // native park fill without introducing a second terrain seam.
        const {terrainBox} = ctx.extras;
        assert.deepEqual(terrainBox,sourceContext.nativeInner);
        assert.ok(terrainBox.x0 <= -251 && terrainBox.z1 >= 222);
        for (const [id,mask] of [['w965995386','slab'],['w239699002','asphalt']]) {
            const way = sourceContext.localData.ways.find(w => w.id === id);
            const last = ctx.painter.ops.findLastIndex(op => op.pts === way.pts && op.mask === mask);
            const grass = ctx.painter.ops.findLastIndex(op => op.mask === 'grass' && op.poly && inPoly(-159,197.3,op.poly));
            assert.ok(last > grass && grass >= 0,id);
        }
        // The courtyard paving stops at the pool.
        const paving = sourceContext.surfaceOps.find(o => o.mask === 'slab' && o.poly &&
            inPoly(-192, 147, o.poly) && inPoly(-145, 162, o.poly));
        assert.ok(ctx.painter.ops.includes(paving));
        assert.ok(!inPoly(-190, 130, paving.poly));

        const panels = visit.scene.getObjectByName('pacsci-panels');
        panels.updateMatrixWorld(true);
        buildings.group.updateMatrixWorld(true);
        const shell = buildings.group.getObjectByName('pacsci-concrete');
        assert.ok(shell && !shell.material.userData.nightWindows);
        assert.equal(panels.children.length, 2);
        const first = (x, y, z, dx, dz) => new Raycaster(new Vector3(x, y, z), new Vector3(dx, 0, dz))
            .intersectObjects([buildings.group, panels])[0].object.name;
        for (const id of ['w394955882', 'w394955883', 'w394955887', 'w394955890', 'w394955898', 'w394955899']) {
            const source = data.buildings.find(b => b.id === id);
            const member = buildings.sourceMembers.find(m => m.source === id);
            const volume = buildings.geometryCache.volumes.find(v => v.source === id);
            assert.deepEqual(member.footprint, source.poly);
            assert.equal(member.top, volume.datum + source.h);
            assert.ok(ctx.colliders.some(c => c.sources?.includes(id) && c.y1 === member.top));
        }
        assert.equal(ctx.data.buildings.find(b => b.id === 'w394955903').k, 'yes');
        assert.equal(ctx.data.buildings.find(b => b.id === 'w394955878').roof, 'dome');
        // Laser Dome, including the exposed lower parent surface and the
        // upper band from the part. No apartment bays or retail fronts.
        assert.equal(first(-194, 8, 140, 0, 1), shell.name);
        assert.equal(first(-185, 16, 197, 0, -1), shell.name);
        assert.equal(first(-180, 14, 140, 0, 1), 'pacsci-panels:concrete');
        assert.equal(first(-134, 10, 197, 0, -1), 'pacsci-panels:concrete');
        // Both sides of the small bend in the north screen. A straight
        // chord would bury the middle of this curtain wall in concrete.
        for (const x of [-168, -165, -152]) assert.equal(first(x, 9, 143, 0, 1), 'pacsci-panels:darkglass');
        for (const y of [3, 10]) assert.equal(first(-157, y, 197, 0, -1), 'pacsci-panels:darkglass');
        assert.equal(first(-138.58, 9, 197, 0, -1), 'pacsci-panels:darkglass');
    } finally {
        visit.dispose();
    }
});
