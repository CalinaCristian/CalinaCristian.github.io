import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodeDistrictPack } from '../src/district-pack.js';
import { applyBuildingReview } from '../src/building-review.js';
import { bulugeaFront, emitBulugeaFront } from '../src/floreasca-villa.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';

test('Floreasca 110 keeps both POIs, roof and perimeter while replacing the Bulugea showroom', () => {
    const pack = decodeDistrictPack(new Uint8Array(gunzipSync(fs.readFileSync(new URL('../data/bucharest-floreasca.bin.gz', import.meta.url)))));
    const sourceId = 'w245418765', i = pack.buildingIds.indexOf(sourceId);
    assert.ok(i >= 0);
    const businesses = pack.pois.filter(p => p[6] === i).map(p => pack.strings[p[3]]);
    assert.deepEqual(businesses.sort(), ['Bun și Tot', 'La Magie Beauty Salon']);
    const ring = pack.buildingFootprints[i], roof = pack.buildingRoofProfiles[i];
    const b = { i, sourceId, ring, holes: [], h: roof.totalM, roofProfile: roof, flags: 1, heightSourceCode: pack.buildingInfo[i * 5 + 4] };
    applyBuildingReview({ key: 'bucharest-floreasca', bRecs: [b] });
    assert.equal(b.flags & 1, 0);
    assert.equal(b.levels, 2);
    assert.equal(b.h, roof.totalM);
    assert.equal(b.roofProfile, roof);
    const edges = ring.map(([ax, az], k) => {
        const [bx, bz] = ring[(k + 1) % ring.length], L = Math.hypot(bx - ax, bz - az);
        return { ax, az, bx, bz, L, nx: (bz - az) / L, nz: (ax - bx) / L, y0: .18, h: roof.eavesM };
    });
    const fronts = edges.filter(e => bulugeaFront(b, e.L, e.nz));
    assert.equal(fronts.length, 1);
    const face = fronts[0];
    assert.ok(face.nz > .96);
    assert.ok(!bulugeaFront({ ...b, sourceId: 'w245418769' }, face.L, face.nz));
    assert.ok(!bulugeaFront({ ...b, overlapCut: true }, face.L, face.nz));
    const wall = new MeshBuilder(true), detail = new MeshBuilder(true);
    const plaque = emitBulugeaFront(wall, detail, face, rgb(b.colour));
    function inside(x, y, z) {
        assert.ok(y >= face.y0 - 1e-4 && y <= face.h + 1e-4);
        for (const { ax, az, nx, nz } of edges) {
            const outward = (x - ax) * nx + (z - az) * nz;
            assert.ok(outward <= .0001, 'facade outside source ring at ' + [x, y, z]);
        }
    }
    for (const mb of [wall, detail]) {
        assert.ok(mb.vc && mb.ic % 3 === 0);
        for (let j = 0; j < mb.vc * 3; j += 3) inside(mb.p[j], mb.p[j + 1], mb.p[j + 2]);
    }
    assert.ok((wall.ic + detail.ic) / 3 < 950);
    assert.equal([...wall.t.slice(0, wall.vc)].filter(t => t === 11).length, 5 * 4, 'two ground floor windows and three upper windows');
    assert.ok(plaque.width < 1);
    for (const s of [-.5, .5]) inside(plaque.x + s * plaque.width * plaque.nz, plaque.centreY, plaque.z - s * plaque.width * plaque.nx);
});
