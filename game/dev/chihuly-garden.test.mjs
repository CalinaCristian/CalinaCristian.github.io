import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3 } from '../vendor/three.module.min.js';
import { buildChihuly } from '../src/spots/scenes/seattle-center-chihuly.js';
import { distPolyline, inPoly } from '../src/spots/kit.js';

const data = JSON.parse(readFileSync(new URL('../data/spots/seattle-center.json', import.meta.url)));
const garden = data.areas.find(a => a.id === 'w329416202').poly;
const plaza = data.ways.find(w => w.id === 'w329416215').pts;
const ring = data.ways.find(w => w.id === 'w329416212').pts;
const paths = data.ways.filter(w => w.k === 'footway');
const objects = new Map(), circles = [], trees = [], beds = [];
const context = {
    data, trees, extras: {}, skipBuildings: new Set(), lampPoints: [],
    ground: { heightAt: () => 0, flatten() {} },
    circle: (...args) => circles.push(args), add: m => objects.set(m.name, m),
    onNight() {}, onUpdate() {}, collider() {},
};
const model = buildChihuly(context);
model.paint({ line() {}, poly() {}, circle: (...args) => beds.push(args) });

test('Pacific Sun, its collision shape and the dark bed sit inside the mapped walk', () => {
    const { x, z } = model.sunC;
    assert.ok(inPoly(x, z, garden) && inPoly(x, z, ring));
    assert.equal(objects.get('chihuly-sun').count, 260);
    assert.equal(circles.length, 1);
    assert.equal(beds.length, 2);
    for (const [u, v, radius] of [...circles, ...beds]) {
        assert.deepEqual([u, v], [x, z]);
        assert.ok(radius > 1 && radius + 1.1 < distPolyline(u, v, ring).d);
    }
    assert.equal(distPolyline(...model.watch, ring).d, 0);
});

test('garden glass and plantings clear the Galleries, the other buildings, footways and seats', () => {
    function check(x, z) {
        assert.ok(inPoly(x, z, garden) && !inPoly(x, z, ring), [x, z].join(', '));
        assert.ok(!data.buildings.some(b => inPoly(x, z, b.poly)));
        assert.ok(paths.every(w => distPolyline(x, z, w.pts).d > 1.9));
        assert.ok(data.furniture.bench.every(([u, v]) => Math.hypot(x - u, z - v) > 2));
    }
    assert.ok(trees.length > 30);
    for (const { x, z } of trees) check(x, z);
    for (const [name, n] of [['chihuly-floats', 70], ['chihuly-reeds', 160]]) {
        const im = objects.get(name);
        assert.equal(im.count, n);
        const a = im.instanceMatrix.array;
        for (let i = 0; i < im.count; i++) check(a[16 * i + 12], a[16 * i + 14]);
    }
});

test('each Art Plaza sign and its reading position face open paving', () => {
    assert.equal(model.plaques.length, 3);
    for (const { x, z, yaw } of model.plaques) {
        for (const d of [0, .8, 1.6]) {
            const u = x + d * Math.sin(yaw), v = z + d * Math.cos(yaw);
            assert.ok(inPoly(u, v, plaza));
            assert.ok(!data.buildings.some(b => inPoly(u, v, b.poly)));
        }
    }
});

test('the covered walkway replaces only the shared Galleries wall and keeps the signs accessible', () => {
    const [opening] = model.wallOpenings;
    assert.equal(opening.source, 'w329416198');
    const gallery = data.buildings.find(b => b.id === opening.source);
    for (const point of [opening.a, opening.b]) {
        assert.ok(plaza.some(([x, z]) => x === point[0] && z === point[1]));
        assert.ok(gallery.poly.includes(point));
    }
    model.buildWalkway();
    assert.ok(!objects.has('chihuly-walkway'), 'no duplicate when the wall was retained');
    context.extras.buildings = { sourceMembers: [{ source: gallery.id, top: 8, minHeight: -.6 }] };
    opening.replacedTriangles = 2;
    const start = circles.length;
    model.buildWalkway();
    const lights = objects.get('chihuly-walkway-glass'), posts = circles.slice(start);
    assert.equal(lights.count, 7 * 24);
    assert.ok(new Box3().setFromObject(lights).min.y > 2.2);
    assert.equal(posts.length, 8);
    for (const [x, z] of posts) {
        assert.ok(inPoly(x, z, plaza));
        assert.ok(model.plaques.every(p => Math.hypot(p.x + .8 - x, p.z - z) > 1));
    }
    assert.ok(context.extras.interiors.some(s => s.name === 'chihuly-walkway'));
});
