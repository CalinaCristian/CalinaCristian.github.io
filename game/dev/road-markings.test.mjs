import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CITIES } from '../src/cities.js';
import { loadDistrictGraph } from '../src/world-district-graph.js';
import { buildRoadGraphAids } from '../src/world-road-graph.js';
import { approachMarkingForks, bridgeForkLimits, bridgeMarkingForks, buildMarkingStations, deckPaintRim, laneDividers, markingDashIntervals, markingJoinNormal, markingPoint } from '../src/road-markings.js';

test('dash phase across real driveway, way split and lane-gain nodes on both maps', async t => {
    t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(new URL(url))));
    for (const [city, district, id, street] of [
        ['bucharest', 'grozavesti', 440, 'Bulevardul Doina Cornea'],
        ['bucharest', 'romana', 785, 'Bulevardul Dacia'],
        ['bucharest', 'floreasca', 267, 'Calea Floreasca'],
        ['seattle', 'seatac', 2, 'Arrivals Drive'],
        ['seattle', 'bellevue', 157, 'Northeast 8th Street'],
    ]) {
        const g = await loadDistrictGraph({ city: { ...CITIES[city] }, opts: { district } });
        buildRoadGraphAids(g);
        const node = g.nodeArr[id], through = node.edges.filter(e => e.name === street);
        assert.equal(through.length, 2, street);
        if (node.edges.length > 2) { node.pad = true; node.drivewayPass = { through }; }
        const source = e => g.data.roadSourceGeometry[e.road].sourceId;
        const stations = buildMarkingStations(node.edges, source);
        const [p, q] = through.map(e => {
            const { offset, direction } = stations.get(e);
            return offset + direction * (e.a === node ? 0 : e.len);
        });
        assert.ok(Math.abs(p - q) < 1e-7, street);
        for (const e of node.edges.filter(e => !through.includes(e))) assert.equal(stations.get(e).offset % e.len, 0);
        node.zebra = true;
        const split = buildMarkingStations(node.edges, source);
        for (const e of through) assert.equal(split.get(e).offset % e.len, 0);
    }
});

test('short legs preserve dash fragments and matching mitres meet at a bend', () => {
    assert.deepEqual(markingDashIntervals(0, 0.25, 3, 5, { offset: 3, direction: 1 }), [[0, 0.25]]);
    const node = { x: 10, z: 0 };
    const a = { a: { x: 0, z: 0 }, b: node, nx: 0, nz: 1, dirx: 1, dirz: 0, len: 10 };
    const b = { a: node, nx: -0.6, nz: 0.8, dirx: 0.8, dirz: 0.6, len: 10 };
    node.edges = [a, b];
    const normal = e => markingJoinNormal(e, node, [9, 3], [11, -3], () => 3);
    for (const off of [-2.92, -1.5, 0, 1.5, 2.92]) {
        assert.deepEqual(markingPoint(a, 10, off, null, normal(a)), markingPoint(b, 0, off, normal(b), null));
    }
});

test('a bus divider replaces one dash and extra width does not add a lane', () => {
    const out = [];
    laneDividers({ oneway: true, lanesF: 3, lanesB: 0, laneW: 3, wL: 6, wR: 6, median: -12 },
        () => 0, true, (offset, bus) => out.push([offset, bus]));
    assert.deepEqual(out, [[-2, false], [2, true]]);
});

test('both two-lane Basarab decks hold one dash phase past all eight forks and the layer change', async t => {
    t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(new URL(url))));
    const g = await loadDistrictGraph({ city: { ...CITIES.bucharest }, opts: { district: 'grozavesti' } });
    buildRoadGraphAids(g);
    // Use the real directed pack, including profile subdivisions. Stub just the elevation and junction flags.
    const deck = g.edges.filter(e => e.name === 'Pasajul Basarab' && e.bridge);
    for (const e of deck) for (const n of [e.a, e.b]) {
        n.pad = n.edges.length >= 3;
        n.y = 8;
    }
    const through = bridgeMarkingForks(g.nodeArr);
    const stations = buildMarkingStations(g.edges, e => g.data.roadSourceGeometry[e.road]?.sourceId, through);
    for (const [from, to, branches] of [[286, 1493, [482, 1152, 1052, 1115]], [1014, 446, [1032, 1055, 681, 310]]]) {
        const encountered = [];
        let e = deck.find(f => f.a.id === from), distance = 0;
        const origin = stations.get(e);
        while (e) {
            const st = stations.get(e);
            assert.equal(st.direction, origin.direction);
            assert.ok(Math.abs(st.offset - origin.offset - distance * st.direction) < 1e-7, `edge ${e.id}`);
            distance += e.len;
            if (e.b.id === to) break;
            if (e.b.pad) {
                encountered.push(e.b.id);
                const pair = through.get(e.b);
                assert.equal(pair[0], e);
                e = pair[1];
            } else e = e.b.edges.find(f => f !== e && f.a === e.b);
            assert.ok(distance < 1800 && e, 'no loop or early end');
        }
        assert.deepEqual(encountered, branches);
        assert.ok(distance > 1700);
    }
    const n = g.nodeArr[1115];
    n.hasLight = true;
    assert.equal(bridgeMarkingForks([n]).size, 0);
    n.hasLight = false;
    n.y = 0;
    assert.equal(bridgeMarkingForks([n]).size, 0);
});

test('Basarab edge paint stays on the tapered asphalt at the retracted station approach', () => {
    const e = { a: { x: 0, z: 0 }, dirx: 1, dirz: 0, nx: 0, nz: 1 };
    const deck = [[4.97, 3.65], [13.7, 2.68], [13.75, -4.62], [4.97, -3.65]];
    const left = deckPaintRim(e, deck, -1), right = deckPaintRim(e, deck, 1);
    assert.equal(left(0), 3.65);
    assert.equal(left(4.97), 3.65);
    assert.equal(left(13.75), 4.62);
    assert.ok(Math.abs(right((4.97 + 13.7) / 2) - (3.65 + 2.68) / 2) < 1e-9);
    assert.equal(right(14), 2.68);
});

test('Basarab at-grade arms leave the shared pavement open at Titulescu and Doina Cornea', async t => {
    t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(new URL(url))));
    const g = await loadDistrictGraph({ city: { ...CITIES.bucharest }, opts: { district: 'grozavesti' } });
    buildRoadGraphAids(g);
    const node = id => g.nodeArr.find(n => +n.sourceId === id);
    const split = node(1397135737), merge = node(32934945), opposite = node(1397135743);
    const nodes = [split, merge, opposite];
    for (const n of nodes) { n.pad = true; n.y = 0; }
    const lanes = g.edges.map(e => [e.lanesF, e.lanesB, e.wL, e.wR]);
    const { forks, outside } = approachMarkingForks(nodes);
    const ids = n => forks.get(n).map(e => g.data.roadSourceGeometry[e.road].sourceId);
    assert.deepEqual(ids(split), ['w132515651','w227396976']);
    assert.deepEqual(ids(merge), ['w458458374','w80013062']);
    assert.deepEqual(ids(opposite), ['w668700424','w125909047']);
    assert.equal(outside.get(split).side, -1, 'carry the outside line beside the tram tracks');
    const p = (e,s,w) => [e.a.x + s*e.dirx + w*e.nx, e.a.z + s*e.dirz + w*e.nz];
    const asphalt = new Map(g.edges.map(e => [e,[p(e,0,e.wR),p(e,e.len,e.wR),p(e,e.len,-e.wL),p(e,0,-e.wL)]]));
    const limits = bridgeForkLimits(forks, asphalt, () => 0, () => 4);
    const [entry, ramp] = forks.get(split);
    const street = split.edges.find(e => e !== entry && e !== ramp);
    assert.equal(limits.priority(ramp, street), 1);
    assert.ok(limits.open(ramp, ...p(ramp,12,ramp.wR-.15)));
    assert.ok(limits.open(street, ...p(street,12,-street.wL+.15)));
    assert.ok(!limits.open(ramp, ...p(ramp,12,-ramp.wL+.15)));
    const side = merge.edges.find(e => !forks.get(merge).includes(e));
    assert.ok(limits.open(side, ...p(side,side.len-12,-side.wL+.15)));
    assert.deepEqual(g.edges.map(e => [e.lanesF, e.lanesB, e.wL, e.wR]), lanes);
    split.stop = true; merge.hasLight = true; opposite.zebra = true;
    assert.equal(approachMarkingForks(nodes).forks.size, 0);
});

test('a fork opens both inside edges through the overlap, keeping outside edges and stacked decks separate', () => {
    const n = { x: 0, z: 0 }, target = { x: 30, z: 0, edges: [] };
    const common = { a: n, b: target, len: 30, nx: 0, nz: 1, dirx: 1, dirz: 0 };
    const main = { ...common }, ramp = { ...common, dirz: .3, nz: .95, nx: -.3 };
    const incoming = { b: n };
    n.edges = [incoming, main, ramp];
    const through = new Map([[n, [incoming, main]]]);
    const asphalt = new Map([
        [main, [[3, -3], [30, -3], [30, 3], [3, 3]]],
        [ramp, [[3, -2], [30, 7], [30, 13], [3, 4]]],
    ]);
    const limits = bridgeForkLimits(through, asphalt, () => 8, () => 3);
    assert.equal(limits.priority(main, ramp), 1);
    assert.equal(limits.priority(ramp, main), -1);
    assert.ok(limits.open(main, 16, 2.85));
    assert.ok(limits.open(ramp, 10, .5));
    assert.ok(!limits.open(main, 16, -2.85));
    assert.ok(!limits.open(main, 19, 2.85));
    const stacked = bridgeForkLimits(through, asphalt, e => e === main ? 8 : 13, () => 3);
    assert.ok(!stacked.open(main, 16, 2.85));
    assert.equal(stacked.priority(main, ramp), 0);
    n.y = 0;
    const rise = bridgeForkLimits(through, asphalt, (e,x) => e === main ? .006*x*x : 0, () => 3);
    assert.ok(rise.open(main, 9.9, 2.85));
    assert.ok(!rise.open(main, 10.1, 2.85));
});
