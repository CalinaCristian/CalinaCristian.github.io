import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collideBuildings } from '../src/world-collide.js';

const outer = [[-5,-5], [5,-5], [5,5], [-5,5]];
const court = [[-2,-2], [2,-2], [2,2], [-2,2]];
const block = { x: 0, z: 0, r: 8, poly: outer, holes: [court] };

function expectPush(b, x, z, dx, dz, radius = .3) {
    const result = collideBuildings([b], x, z, radius, 0);
    assert.equal(result?.hit, b);
    assert.ok(Math.abs(result.px - dx) < 1e-7 && Math.abs(result.pz - dz) < 1e-7);
}

test('an exact edge contact pushes into open space, in either winding and at either body radius', () => {
    for (const poly of [outer, outer.toReversed()]) for (const hole of [court, court.toReversed()]) {
        const b = { ...block, poly, holes: [hole] };
        expectPush(b, 0, 5, 0, .3);
        expectPush(b, -5, 0, -1.2, 0, 1.2);
        expectPush(b, 2, 0, -.3, 0);
        expectPush(b, -2, 2, .3 * Math.SQRT1_2, -.3 * Math.SQRT1_2);
        expectPush(b, 5, -5, .3 * Math.SQRT1_2, -.3 * Math.SQRT1_2);
        // Interior, approach to an outside corner, a short distance either side of the wall.
        assert.equal(collideBuildings([b], 0, 0, 1.2, 0), null);
        assert.equal(collideBuildings([b], 5.23, -5.23, .3, 0), null);
        expectPush(b, 4.9, 0, .4, 0);
        expectPush(b, 5.1, 0, .2, 0);
    }
});

test('row-indexed outlines still honour overhead clearance, interiors, roofs and mapped passages', () => {
    const poly = outer.flatMap(([x,z], i) => {
        const [u,v] = outer[(i+1)%4];
        return Array.from({ length: 12 }, (_, j) => [x+(u-x)*j/12, z+(v-z)*j/12]);
    });
    const b = { ...block, poly, minH: 3, y1: 6 };
    for (const h of [0, 7]) assert.equal(collideBuildings([b], 5, 0, .3, h), null);
    assert.equal(collideBuildings([b], 0, 0, .3, 3), null);
    expectPush({ ...block, poly }, 5, 0, .3, 0);
    assert.equal(collideBuildings([{ ...block, passageSolids: [{ y0: 3, y1: 6, polys: [outer] }] }], 5, 0, .3, 0), null);
});

test('half-metre walking probes cannot step straight through Seattle Center façades', () => {
    const { buildings } = JSON.parse(readFileSync(new URL('../data/spots/seattle-center.json', import.meta.url)));
    for (const [id,x,z,dx,dz] of [['w373712573',14.2,-62.3,.3,0], ['w231714827',-29.8,180.7,0,-.3],
        ['w231764922',-22.8,-67.3,0,-.3]]) {
        const b = buildings.find(row => row.id === id);
        expectPush(b, x, z, dx, dz);
        assert.equal(collideBuildings([b], x+dx*2, z+dz*2, .3, 0), null);
    }
});
