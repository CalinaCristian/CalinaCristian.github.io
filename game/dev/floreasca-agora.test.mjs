import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { passageSolids } from '../src/building-passages.js';
import { roofMesh } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { MeshBuilder } from '../src/geobuild.js';
import { PALETTES, ROOF_COL, TILE, Y } from '../src/world-shared.js';
import { buildExtrusion } from '../src/world-extrusion.js';

const data = readDistrictData(new URL('../data/bucharest-floreasca.bin.gz', import.meta.url));
const sourceId = 'w34832556', i = data.buildingIds.indexOf(sourceId), ring = data.buildingFootprints[i];
const str = i => data.strings[i] || '';
function build(extra = {}) {
    const roofProfile = data.buildingRoofProfiles[i];
    const b = { sourceId, i, ring, holes: [], roofProfile, minH: 0, h: roofProfile.totalM, c: [-271.6,439.6],
        x0: -308.12, x1: -235.03, z0: 381.76, z1: 497.38, flags: data.buildings[i][5],
        heightSourceCode: data.buildingInfo[i * 5 + 4], roof: 'flat', name: str(data.buildings[i][4]) };
    applyBuildingReview({ key: 'bucharest-floreasca', bRecs: [b] });
    b.passages = data.buildingPassages[i].map(p => ({ ...p, ceilingM: Y.road + p.clearanceM }));
    b.passageSolids = passageSolids(ring, [], 0, b.h, b.passages);
    Object.assign(b, extra);
    const solid = new MeshBuilder(true), roof = new MeshBuilder(), detail = new MeshBuilder(), collision = [];
    const { shops } = buildExtrusion({ bRecs: [b], wallTris: 0, cellOf: () => ({ solid, roof, detail }), collision,
        carParkOutlines: [], city: { id: 'bucharest' }, distId: 'floreasca', data, str, palette: PALETTES.RO,
        roofCols: ROOF_COL.RO, streetFacing: () => ring.map(() => true), prefetchedRoof: () => null,
        lazyRoofMesh: () => () => roofMesh(ring, [], b.roofProfile, triangulate) });
    return { solid, detail, roof, b, shops, collision };
}

function face(k) {
    const [ax, az] = ring[k], [bx, bz] = ring[(k + 1) % ring.length], L = Math.hypot(bx - ax, bz - az);
    return { k, ax, az, bx, bz, L, nx: (bz - az) / L, nz: (ax - bx) / L };
}

test('Agora preserves the reviewed shell, both through-road mouths and mapped tenant displays', () => {
    const { b, solid, detail, roof, shops, collision } = build();
    const fallback = build({ sourceColour: '#c5cacc' });
    assert.equal(b.h, 9);
    assert.equal(collision[0].poly, ring);
    assert.deepEqual(collision[0].passageSolids, fallback.collision[0].passageSolids);
    assert.deepEqual(roof.p.subarray(0, roof.vc * 3), fallback.roof.p.subarray(0, fallback.roof.vc * 3));
    assert.equal(fallback.detail.vc, 0);
    assert.ok(solid.ic / 3 < 1800 && detail.ic / 3 < 5000);
    assert.ok(detail.vc > 0);
    const display = new MeshBuilder(true), east = face(2);
    shops.sign(display, b, east, 43, 5.3, 3.24, .14, 2);
    assert.equal(shops.bays.length, 1);
    assert.equal(shops.bays[0].slot, 1);
    const meshes = [solid, detail].map(m => new THREE.Mesh(m.build(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
    const ray = new THREE.Raycaster();
    ray.far = 3.05;
    function probe({ ax, az, nx, nz }, distance, y) {
        ray.set(new THREE.Vector3(ax + 3*nx - distance*nz, y, az + 3*nz + distance*nx), new THREE.Vector3(-nx, 0, -nz));
        return ray.intersectObjects(meshes, false)[0];
    }
    for (const k of [0,1,3,4]) {
        const end = face(k);
        for (const t of [.32, 1.25, 2.8]) for (const y of [.42, 1.73, 3])
            assert.ok(!probe(end, k % 3 ? t : end.L - t, y), 'the 6 m car passage must stay open');
        assert.ok(probe(end, k % 3 ? 3.3 : end.L - 3.3, 2), 'the return wall remains intact');
    }
    for (const t of [40.85, 42, 43, 44.1, 45.15]) for (const y of [.55, 1.8, 2.64, 3.65]) {
        const hit = probe(east, t, y);
        assert.ok(hit && 3 - hit.distance <= .07, 'trim must stay behind both glass and signs');
    }
    for (let j = 0; j < 76; j++) {
        const pane = probe(east, (j + .5) * east.L / 76, 6.37);
        assert.ok(pane && pane.object.geometry.getAttribute('tile')?.getX(pane.face.a) === TILE.glass);
    }
    assert.ok(3 - probe(east, 25, 4.4).distance > .9, 'projecting terrace');
    assert.ok(3 - probe(east, east.L / 10, 5.1).distance > .7, 'planted trough');
    assert.ok([...meshes[0].geometry.attributes.position.array].some((v, i) => i % 3 === 1 && v > b.h + 1.4), 'roof letters');
});
