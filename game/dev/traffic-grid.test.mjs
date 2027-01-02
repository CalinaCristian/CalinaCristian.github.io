import test from 'node:test';
import assert from 'node:assert/strict';
import { Grid } from '../src/traffic-shared.js';

// The actor hash is built before movement. Candidates are visited in reverse
// insertion order within each cell and filtered by live coordinates at query time.
function reference(items, cell, bits, fixed) {
    const key = (x, z) => ((x * 92837111) ^ (z * 689287499)) & ((1 << bits) - 1);
    const coord = v => Math.floor(v / cell);
    const buckets = new Map();
    for (const item of items) {
        const x = coord(item.x), z = coord(item.z), k = key(x, z);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).unshift({ item, x, z });
    }
    return (x, z, r) => {
        const x0 = coord(x-r), x1 = coord(x+r), z0 = coord(z-r), z1 = coord(z+r);
        if ((x1-x0+1)*(z1-z0+1) > 400) return items.map(o => o.id);
        const out = [];
        for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
            for (const b of buckets.get(key(ix, iz)) || []) {
                if ((fixed ? b.x : coord(b.item.x)) === ix && (fixed ? b.z : coord(b.item.z)) === iz) out.push(b.item.id);
            }
        }
        return out;
    };
}

test('fixed and moving grids preserve hash order across moves, sparse outliers, empty rebuilds and large queries', () => {
    for (const fixed of [false, true]) for (const cell of [4, 8, 16, 3.1]) {
        const grid = new Grid(cell, 2, fixed);
        const ids = (x, z, r) => {
            const seen = [];
            grid.query(x, z, r, o => seen.push(o.id));
            return seen;
        };
        for (const n of [96, 0, 71, 7, 328]) {
            const items = Array.from({ length: n }, (_, id) => ({
                id, x: (id % 9 - 4) * cell - (id % 3 === 0 ? .001 : 0), z: (id % 5 - 2) * cell
            }));
            if (n === 71) items[0].z = 173000;
            grid.build(items);
            const expected = reference(items, cell, 2, fixed);
            const check = () => {
                for (const x of [-6*cell, -cell, -.001, 0, 1.3*cell, 5*cell]) {
                    for (const r of [0, .5*cell, cell, 3*cell, 12*cell]) {
                        assert.deepEqual(ids(x, -x/2, r), expected(x, -x/2, r));
                    }
                }
                assert.deepEqual(ids(-4*cell, 173000, cell), expected(-4*cell, 173000, cell));
            };
            check();
            for (const o of items) {
                if (o.id % 4 === 0) o.x += cell;
                if (o.id % 3 === 0) o.z -= 4 * cell;
            }
            check();
        }
    }
});

test('an earlier callback can move a later actor, while fixed props retain their built cells', () => {
    for (const fixed of [false, true]) {
        const grid = new Grid(8, 1, fixed);
        const a = { x: 0, z: 0 }, b = { x: 1, z: 0 };
        grid.build([a, b]);
        const seen = [];
        grid.query(0, 0, 0, o => { seen.push(o); a.x = 16; });
        assert.deepEqual(seen, fixed ? [b, a] : [b]);
        // The moved actor's new cell aliases its old one in the original hash.
        const alias = [];
        grid.query(16, 0, 0, o => alias.push(o));
        assert.deepEqual(alias, fixed ? [] : [a]);
    }
});
