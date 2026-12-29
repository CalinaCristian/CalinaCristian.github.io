import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSpot } from '../src/spots/index.js';
import { distPolyline, inPoly, polyArea } from '../src/spots/kit.js';
import { promenadeCanopy } from '../src/spots/scenes/seattle-center-promenade.js';
import { galleryPlan } from '../src/spots/scenes/chihuly-gallery.js';
import { sourceRecord } from '../src/spots/source-buildings.js';
import { localAssets } from './spot-test-assets.mjs';

const file = new URL('../data/spots/seattle-center.json', import.meta.url);
const id = 'w394260008';

test('Chihuly promenade has one glazed cover, an open south edge and no posts in the garden crossing', async t => {
    localAssets(t);
    const data = JSON.parse(readFileSync(file));
    const roof = data.buildings.find(b => b.id === id), original = structuredClone(roof.poly);
    const visit = await loadSpot('space-needle', null, { data });
    try {
        const { ctx } = visit;
        const { buildings, sourceContext } = ctx.extras;
        assert.deepEqual(roof.poly, original);
        assert.ok(ctx.skipBuildings.has(id));
        assert.ok(!buildings.sourceMembers.some(m => m.source === id));
        assert.ok(!sourceContext.renderedSourceIds.includes(id));
        assert.equal(promenadeCanopy(ctx, []), null, 'cannot install a second time');
        const groups = ctx.scene.getObjectsByProperty('name', 'glass-canopy-' + id);
        assert.equal(groups.length, 1);
        const [group] = groups;
        assert.equal(group.children.length, 2);
        const glass = group.children.find(m => m.material.transparent);
        const { index, attributes: { position: p } } = glass.geometry;
        const { datum } = sourceRecord(roof, 0, ctx.ground);
        let area = 0;
        for (let i = 0; i < index.count; i += 3) {
            area += Math.abs(polyArea([0, 1, 2].map(k => {
                const j = index.getX(i + k);
                assert.ok(Math.abs(p.getY(j) - datum - 4.3) < 1e-4);
                return [p.getX(j), p.getZ(j)];
            })));
        }
        assert.ok(Math.abs(area - Math.abs(polyArea(original))) < .001);
        const north = [original[0], ...original.slice(9).reverse()];
        const posts = ctx.colliders.filter(c => c.source === id || c.sources?.includes(id));
        assert.equal(posts.length, 11);
        for (const { x, z, r, h, post } of posts) {
            assert.ok(post && h > 2.35 && inPoly(x, z, original));
            assert.ok(distPolyline(x, z, north).d < .2);
            for (const way of ['w511180797', 'w329416209', 'w22767841']) {
                const path = data.ways.find(w => w.id === way);
                assert.ok(distPolyline(x, z, path.pts).d - r > 1.85, way);
            }
        }
        checkGallery(ctx);
    } finally {
        visit.dispose();
    }
});

function checkGallery(ctx) {
    const plan = galleryPlan(ctx.data);
    const { source, hall, ceiling, topAt } = plan;
    assert.ok(ctx.skipBuildings.has(source));
    assert.ok(!ctx.extras.buildings.sourceMembers.some(m => m.source === source));
    assert.ok(!ctx.extras.sourceContext.renderedSourceIds.includes(source));
    assert.equal(ctx.scene.getObjectsByProperty('name', 'chihuly-galleries').length, 1);
    assert.ok(ctx.scene.getObjectByName('chihuly-walkway-glass'));
    const bodies = ctx.colliders.filter(c => c.source === source && c.poly);
    const area = Math.abs(polyArea(hall.poly));
    assert.ok(Math.abs(bodies.reduce((n,c) => n + Math.abs(polyArea(c.poly)), 0) - area) < .0001);
    const sectionAt = (x,z) => {
        const parts = bodies.filter(c => inPoly(x,z,c.poly));
        assert.equal(parts.length, 1);
        return parts[0];
    };
    assert.equal(sectionAt(-60,-29).y1, ceiling);
    assert.equal(sectionAt(-85,-10).y1, topAt(-8));
    assert.equal(sectionAt(-85,35).y1, topAt(35));
    assert.ok(Math.abs(ceiling - plan.floor - 4.9) < .001);
    const posts = ctx.colliders.filter(c => c.source === source && c.post);
    assert.equal(posts.length, 2);
    for (const way of ['w511180797', 'w1479310931']) {
        const path = ctx.data.ways.find(w => w.id === way);
        for (const { x, z, r } of posts) assert.ok(distPolyline(x,z,path.pts).d - r >= 1.5);
    }
    const surface = (x,z) => ctx.painter.ops.findLast(op => op.t === 'poly' && inPoly(x,z,op.poly))?.mask;
    assert.equal(surface(-65,34), 'slab', 'paving in front of the entrance');
    assert.equal(surface(-90,43), 'slab', 'promenade between the two pedestrian area outlines');
    assert.equal(surface(-90,39), 'grass', 'planted strip retained along the glazing');
    // Check the actual roof triangles close the same plan area, with sky
    // above the connector and the east-west crown at the measured level.
    const roof = ctx.scene.getObjectByName('chihuly-galleries:roofs').geometry;
    const p = roof.attributes.position;
    let total = 0, high = -Infinity, low = Infinity;
    for (let i = 0; i < roof.index.count; i += 3) {
        const tri = [0, 1, 2].map(k => {
            const j = roof.index.getX(i + k), y = p.getY(j);
            high = Math.max(high, y); low = Math.min(low, y);
            return [p.getX(j),p.getZ(j)];
        });
        total += Math.abs(polyArea(tri));
    }
    assert.ok(Math.abs(total - area) < .001);
    assert.ok(Math.abs(high - topAt(-8)) < .001 && Math.abs(low - ceiling) < .001);
}

test('gallery elevation fit retains source precedence and requires the shared Glasshouse edge', () => {
    const data = JSON.parse(readFileSync(file)), { hall } = galleryPlan(data);
    for (const change of [{ h: 8 }, { lv: 1 }, { roof: 'flat' }, { k: 'commercial' }, { poly: hall.poly.toReversed() }]) {
        const buildings = data.buildings.map(b => b === hall ? { ...b, ...change } : b);
        assert.equal(galleryPlan({ ...data, buildings }), null);
    }
    data.buildings = data.buildings.filter(b => b.id !== 'w329416207');
    assert.equal(galleryPlan(data), null);
});

test('promenade model yields to new source descriptions or a changed ring', () => {
    const roof = JSON.parse(readFileSync(file)).buildings.find(b => b.id === id);
    for (const change of [{ id: 'w394260006' }, { mat: 'concrete' }, { h: 6 }, { k: 'yes' },
        { part: true }, { poly: roof.poly.toReversed() }, { poly: roof.poly.slice(1) }]) {
        const ctx = { data: { buildings: [{ ...roof, ...change }] }, skipBuildings: new Set() };
        assert.equal(promenadeCanopy(ctx, []), null);
        assert.equal(ctx.skipBuildings.size, 0);
    }
});
