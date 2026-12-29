import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { seatacAprons } from '../src/seatac-aprons.js';
import { triangulate } from '../src/triangulate.js';
import { buildAreasWater } from '../src/world-areas-water.js';
import { AREA_Y, signedArea } from '../src/world-shared.js';
import { pointInPolygon } from '../src/util.js';

const data = readDistrictData(new URL('../data/seattle-seatac.bin.gz', import.meta.url));
const ctx = { US: true, city: { id: 'seattle' }, distId: 'seatac', distCfg: { landmarks: [] }, data,
    edges: [], nodes: [], env: { grass: '#98a464', ground: '#87816a' }, str: i => data.strings[i] || '', tramGrades: {} };

test('the nine FAA SeaTac apron records preserve holes and triangulate in the district projection', () => {
    assert.deepEqual(seatacAprons({ ...data.proj, lon0: -122.19 }), []);
    assert.deepEqual(seatacAprons({ ...data.proj, scale: .5 }), []);
    const extra = seatacAprons(data.proj);
    assert.equal(new Set(extra.map(a=>a.sourceId)).size,9);
    let total = 0;
    for (const a of extra) {
        const { pts, tris } = triangulate(a.outer,a.holes);
        const size = a.size - a.holes.reduce((s,h)=>s+Math.abs(signedArea(h)),0);
        const drawn = tris.reduce((s,f)=>s+Math.abs(signedArea(f.map(i=>pts[i]))),0);
        assert.ok(size>0 && Math.abs(size-drawn)<.001,a.sourceId);
        total += drawn;
    }
    assert.ok(Math.abs(total-522342.52)<.1);
});

test('the pavement mesh covers both sides of C2 and preserves the mapped aircraft stand and grass', async () => {
    const { areas, inArea, cells } = await buildAreasWater(ctx);
    const at = (x,z) => areas.filter(a=>inArea(a,x,z)).map(a=>a.sourceId);
    assert.deepEqual(at(-1470,614),['w1165971957']);
    assert.deepEqual(at(-1464.78,-364.98),['w53203262']);
    const paved = [];
    for (const { pave } of cells.values()) {
        for (let i=0; i<pave.ic; i+=3) {
            const face = [0,1,2].map(j=>3*pave.i[i+j]);
            if (face.every(k=>Math.abs(pave.p[k+1]-AREA_Y.apron)<.001)) paved.push(face.map(k=>[pave.p[k],pave.p[k+2]]));
        }
    }
    for (const [x,z] of [[-1450,625],[-1448,668],[-1459,666],[-1434,647],[-1388,670],[-1400,680]]) {
        if (x===-1450) assert.deepEqual(at(x,z),['w1165971957']);
        else assert.deepEqual(at(x,z),['FAA:SEA:AM_Apron:1520']);
        assert.ok(paved.some(p=>pointInPolygon(x,z,p)),[x,z].join(','));
    }
    const other = await buildAreasWater({ ...ctx, distId: 'bellevue' });
    assert.ok(!other.areas.some(a=>a.sourceId.startsWith('FAA:')));
});
