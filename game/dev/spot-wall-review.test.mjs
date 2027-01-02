import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { spotWallColour, spotWallData } from '../src/spots/wall-review.js';
import { buildFarContext } from '../src/spots/far-context.js';
import { SPOT_WALLS } from '../src/spots/survey-tones.js';
import { glassCanopy } from '../src/spots/scenes/seattle-center.js';
import { distPolyline } from '../src/spots/kit.js';
import { prepareWestSide } from '../src/spots/scenes/pike-place-westface.js';

test('Western Avenue dressing preserves surveyed and mapped colours', () => {
    const data = { buildings: [{ id: 'w231355696' }, { id: 'w231355701', c: '#402103' }] };
    const style = prepareWestSide({ data });
    assert.equal(style(data.buildings[0]), 'concrete');
    assert.equal(spotWallData(data).buildings[0].c, '#c9bbaa');
    assert.equal(spotWallData(data).buildings[1].c, '#402103');
});

test('Seattle canopy supports leave the mapped Space Needle approach open', () => {
    const data = JSON.parse(readFileSync(new URL('../data/spots/seattle-center.json', import.meta.url)));
    const path = data.ways.find(w => w.id === 'w1136496123').pts;
    const posts = [], collisions = [];
    const ctx = { data, ground: { heightAt: () => 0 }, skipBuildings: new Set(),
        circle(x, z) { collisions.push({ x, z }); }, add() {} };
    for (const id of ['w241876407', 'w394260006', 'w394260012']) assert.ok(glassCanopy(ctx, id, posts));
    assert.equal(posts.length,8, 'four kerb columns and four supports along the west walk');
    assert.deepEqual(collisions, posts);
    for (const [i, { x, z }] of posts.entries()) {
        assert.ok(distPolyline(x, z, path).d >= 1.2, 'post blocks the footway');
        assert.ok(posts.slice(0,i).every(p => Math.hypot(x - p.x, z - p.z) >= 1.2), 'duplicate supports');
    }
});

test('spot render colouring keeps source geometry and never assigns parent colours to parts', () => {
    const id = 'w367894555', poly = [[0, 0], [1, 0], [1, 1]];
    const parent = Object.freeze({ id, poly }), child = Object.freeze({ id: 'w0', parent:id, part:true });
    const data = Object.freeze({ buildings:Object.freeze([parent, child]) });
    const out = spotWallData(data);
    assert.equal(out.buildings[0].c, SPOT_WALLS[id].colour);
    assert.equal(out.buildings[0].poly, poly);
    assert.equal(out.buildings[1], child);
    assert.equal(spotWallColour({ id, c:'#abcdef' }), '#abcdef');
    assert.equal(spotWallColour({ id, c:'cream' }), '#efe6cc');
    assert.equal(spotWallColour({ id:'w604028609' }), '#708798');
    assert.equal(spotWallData(out), out);
});

for (const scene of ['buc-parliament', 'buc-old-town', 'cismigiu']) {
    test(scene + ' skyline has mapped footprints separated from near buildings', () => {
        const base = new URL('../data/spots/' + scene, import.meta.url);
        const ids = new Set(JSON.parse(readFileSync(new URL(base.href + '.json'))).buildings.map(b => b.id));
        const far = JSON.parse(gunzipSync(readFileSync(new URL(base.href + '-far.json.gz'))));
        const { x0, x1, z0, z1 } = far.near;
        assert.equal(far.scene, scene);
        assert.match(far.source.attribution, /OpenStreetMap/);
        assert.ok(far.buildings.length > 0);
        for (const { id, p } of far.buildings) {
            assert.match(id, /^[wr]\d+$/);
            assert.ok(!ids.has(id), id);
            assert.ok(p.length >= 3 && p.every(([x,z]) => x <= x0 || x >= x1 || z <= z0 || z >= z1), id);
        }
    });
}

test('both OSM ring windings give upward roof normals in a distant scene', async () => {
    const square = [[0,0], [1,0], [1,1], [0,1]];
    const buildings = [square, square.toReversed().map(([x,z]) => [x+5,z])].map((p,i) => ({ p, id:'w'+i, h:9 }));
    const data = { buildings, named:[], roads:[], rails:[], water:[], green:[] };
    const { group } = await buildFarContext({ add() {} }, { data, y:0 });
    const geo = group.children[0].geometry, { normal } = geo.attributes;
    assert.equal(Array.from({length:normal.count}, (_,i) => normal.getY(i)).filter(y => y > 0.99).length, 8);
    group.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
});
