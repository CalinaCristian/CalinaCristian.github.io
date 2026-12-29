import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parkFurniture, parkPathLook } from '../src/spots/scenes/cismigiu-furniture.js';
import { Painter } from '../src/spots/ground.js';
import { distPolyline } from '../src/spots/kit.js';
import { planGuideRoute } from '../src/spots/guide-route.js';
import { parkGuideGround } from '../src/spots/park-guide.js';
import { pathLength } from '../src/spots/tour.js';

const data = JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json', import.meta.url)));
const park = data.areas.find(a => a.id === 'w16291869').poly;
const { ways } = parkFurniture(data, park);
const painter = new Painter(data.ways);
for (const way of ways) {
    const { W, c, m, border } = parkPathLook(way);
    painter.line(way.pts, W, c, m, { path: true, border });
}
const ctx = { data, painter };
const flat = { heightAt: () => 0, groundAt: () => 0 };

function route(a, b, opts = {}, ground = flat, walls = [], slice = Infinity) {
    const plan = planGuideRoute(ground, walls, { x: a[0], z: a[1] }, { x: b[0], z: b[1] }, { ctx, ...opts });
    let n = 0;
    while (!plan.run(slice)) assert.ok(++n < 1500);
    return plan.path;
}
function offPath(path) {
    let off = 0;
    for (let i = 1; i < path.length; i++) {
        const [x, z] = path[i - 1], [u, v] = path[i], d = Math.hypot(u - x, v - z), n = Math.ceil(d / .2);
        for (let j = 0; j < n; j++) {
            if (!painter.ops.some(p => distPolyline(x + (u - x) * j / n, z + (v - z) * j / n, p.pts).d <= p.w / 2 + 1e-4)) off += d / n;
        }
    }
    return off;
}

// Isolate the shortcut pass. With flat ground and no props every chord is legal.
for (const id of ['w39300570', 'w39300595', 'w180685595', 'w180685606']) {
    test('Cișmigiu guide keeps shortcuts inside the painted widths on ' + id, () => {
        const points = ways.find(w => w.id === id).pts, a = points[0], b = points.at(-1);
        const chord = route(a, b, { ctx: { painter, data: { id: 'another-visit' } } });
        assert.deepEqual(chord, [a, b]);
        assert.ok(offPath(chord) > .5 * pathLength(chord));
        const path = route(a, b);
        assert.equal(offPath(path), 0);
        assert.ok(pathLength(path) < 1.25 * pathLength(chord));
        assert.deepEqual(route(a, b, {}, flat, [], 0), path);
    });
}

test('An arrival off the paths can join the network without cutting the rest of the walk', () => {
    const destination = ways.find(w => w.id === 'w39300570').pts.at(-1);
    const path = route([0, 0], destination);
    assert.deepEqual(path[0], [0, 0]);
    assert.ok(offPath(path) < 7);
    assert.equal(offPath(path.slice(1)), 0);
});

test('A blocked alley or a distance cap allows a clear lawn crossing without bypassing physical barriers', () => {
    const points = ways.find(w => w.id === 'w39300570').pts, a = points[0], b = points.at(-1);
    const blocked = [{ x: -31, z: 43, r: 6, hw: 4, hd: 4, angle: 0 }];
    const bounded = { ...flat, walkInside: (x, z) => x >= -62 && x <= 8 && z > 22 && z < 92 };
    for (const slice of [0, Infinity]) {
        assert.deepEqual(route(a, b, {}, bounded, blocked, slice), [a, b]);
        assert.deepEqual(route(a, b, { maxLength: 85 }, flat, [], slice), [a, b]);
        const cut = { ...flat, walkInside: (x, z) => bounded.walkInside(x, z) && Math.abs(x + 20) > 2 };
        assert.equal(route(a, b, {}, cut, blocked, slice), null);
    }
});

test('3D deck width joins the OSM footway, without opening the water alongside it', () => {
    const way = data.ways.find(w => w.id === 'w80943960');
    const bridge = { way: way.id, W: 2.6 };
    const view = parkGuideGround(flat, { data, painter: { ops: painter.ops }, extras: { bridges: [bridge] } }, ...way.pts.flat());
    const mid = way.pts[0].map((p, i) => (p + way.pts[1][i]) / 2);
    assert.equal(view.walkInside(...mid), true);
    assert.equal(view.walkInside(mid[0], mid[1] + 2), false);
});
