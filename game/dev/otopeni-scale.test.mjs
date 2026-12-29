import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { OTP_REVIEW } from '../src/building-review-otopeni.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { emitOtopeniChecks, emitOtopeniFrame } from '../src/otopeni-frame.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';

const key = 'bucharest-otopeni';
const data = readDistrictData(new URL('../data/bucharest-otopeni.bin.gz', import.meta.url));
const rows = OTP_REVIEW[key];
function record(sourceId) {
    const i = data.buildingIds.indexOf(sourceId);
    assert.ok(i >= 0, sourceId);
    const b = data.buildings[i], roofProfile = data.buildingRoofProfiles[i];
    return { i, sourceId, ring: data.buildingFootprints[i], holes: data.buildingHoleFootprints[i] || [],
        h: roofProfile.totalM, roofProfile, heightSourceCode: data.buildingInfo[i * 5 + 4],
        levels: b[6], flags: b[5], style: data.styles[b[0]] };
}

test('DN1 open frame has no wall or invisible roof across the raised decks', () => {
    const b = record('w413830324');
    applyBuildingReview({key, bRecs:[b]});
    b.c = [0,1].map(i=>b.ring.reduce((s,p)=>s+p[i]/b.ring.length,0));
    const solid = new MeshBuilder(), colliders = [];
    const poly = box => {
        const c=Math.cos(box.angle),s=Math.sin(box.angle);
        return [[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,d])=>[box.x+a*box.hw*c+d*box.hd*s,box.z+d*box.hd*c-a*box.hw*s]);
    };
    assert.ok(emitOtopeniFrame(b,solid,colliders,poly));
    assert.equal(colliders.length,19);
    assert.equal(solid.ic/3,12*colliders.length);
    assert.deepEqual(colliders.filter(c=>c.hd>3).map(c=>c.y1),[1,4.15,7.3]);
    assert.equal(colliders.filter(c=>c.y1===9).length,2);
    for(const c of colliders) for (const [x,z] of c.poly) {
        assert.ok(x>=-590.84 && x<=-557.05 && z>=983.78 && z<=994.22);
    }
    for (const change of [{reviewedHeight:false},{h:12},{minH:1},{assembly:{}},{passages:[{}]}]) {
        assert.equal(emitOtopeniFrame({...b,...change},solid,colliders,poly),false);
    }
    assert.equal(colliders.length,19);
});

test('DN1 height estimates preserve footprints and produce closed roof profiles at the reviewed heights', () => {
    const records = Object.keys(rows).map(record);
    const audit = applyBuildingReview({ key, bRecs: records });
    assert.equal(audit.applied.length, records.length);
    for (const b of records) {
        const id = b.sourceId, row = rows[id], p = b.roofProfile;
        assert.equal(b.ring, data.buildingFootprints[b.i], id);
        assert.equal(b.style, row.style, id);
        assert.ok(validRoofProfile(p, b.h), id);
        if (!row.h) {
            assert.equal(p, data.buildingRoofProfiles[b.i], id);
            continue;
        }
        assert.equal(b.h, row.h, id);
        assert.equal(b.levels, row.levels, id);
        assert.equal(p.heightSource, 'street-level review estimate', id);
        const mesh = roofMesh(b.ring, b.holes, p, triangulate);
        const heights = mesh.faces.flat().map(v => v[1]);
        assert.ok(Math.abs(Math.max(...heights) - b.h) < .001, id);
        assert.ok(Math.abs(Math.min(...heights) - p.eavesM) < .001, id);
    }
});

test('the timber shed and airport utility building each have one wall tier on their own footprints', () => {
    const [shed, hut] = ['w546176715','w703958634'].map(record);
    applyBuildingReview({ key, bRecs:[shed,hut] });
    for (const b of [shed,hut]) {
        assert.equal(b.ring, data.buildingFootprints[b.i]);
        assert.deepEqual([b.levels, b.style, b.flags & 1], [1,'plain',0]);
    }
    assert.deepEqual([shed.h, shed.roofProfile.shape, shed.roofProfile.eavesM], [4,'gabled',2.8]);
    assert.deepEqual([hut.h, hut.roofProfile.shape, hut.roofProfile.eavesM], [3.6,'flat',3.6]);
});

test('the checkerboard and doors fill the two observed walls once in the existing solid batch', () => {
    const b = record('w703958634'), red = rgb('#b23e3c'), white = rgb('#eceae1');
    applyBuildingReview({ key, bRecs:[b] });
    const mb = new MeshBuilder(true), sign = Math.sign(signedArea(b.ring)), y0 = .18;
    let doors = 0, checked = 0;
    for (let i = 0; i < b.ring.length; i++) {
        const [ax,az] = b.ring[i], [bx,bz] = b.ring[(i+1)%b.ring.length];
        const L = Math.hypot(bx-ax,bz-az), nx = sign*(bz-az)/L, nz = sign*(ax-bx)/L;
        const start = mb.vc, edge = {ax,az,bx,bz,L,nx,nz,y0,h:b.h};
        assert.ok(emitOtopeniChecks(mb,b,edge,red));
        const colour = j => Array.from(mb.c.slice(j*3,j*3+3));
        if (nx < -.99 || nz > .99) {
            checked++;
            assert.deepEqual(colour(start), nx < -.99 ? white : red);
            assert.deepEqual(colour(start+4), nx < -.99 ? red : white);
        } else assert.equal(mb.vc-start,4);
        let area = 0;
        for (let j = start; j < mb.vc; j+=4) {
            const p = j*3, width = Math.hypot(mb.p[p+3]-mb.p[p],mb.p[p+5]-mb.p[p+2]);
            const height = mb.p[p+7]-mb.p[p+1];
            assert.ok(mb.p[p+1] >= y0-1e-6 && mb.p[p+7] <= b.h+1e-6);
            assert.ok(mb.n[p]*nx+mb.n[p+2]*nz > .999);
            if (height > 2 && height < 2.2) {
                assert.ok(nz>.99 && width>.95 && width<1.1);
                doors++;
            }
            area += width*height;
        }
        assert.ok(Math.abs(area-L*(b.h-y0))<.001);
    }
    assert.deepEqual([checked,doors],[2,2]);
    assert.ok(mb.t.subarray(0,mb.vc).every(tile=>tile===-1),'no window tiles over the checks');
    const before = mb.ic;
    for (const change of [{sourceId:'w546176715'},{reviewedHeight:false},{sourceColour:'#ffffff'},{passages:[{}]},{h:5}])
        assert.equal(emitOtopeniChecks(mb,{...b,...change},{},red),false);
    assert.equal(mb.ic,before);
});

test('single-storey sheds stay low and separate from the unfinished frame and the fuel station', () => {
    const [west, tyre, yard, frame, shop, canopy] = [
        'w546176720', 'w1097438892', 'w545777375', 'w413830324', 'w918040927', 'w918040928',
    ].map(record);
    const station = structuredClone([shop, canopy]);
    applyBuildingReview({ key, bRecs: [west, tyre, yard, frame, shop, canopy] });
    for (const b of [west, tyre, yard]) {
        assert.equal(b.levels, 1);
        assert.ok(b.h < 5);
    }
    assert.deepEqual([west, tyre, yard].map(b => b.roofProfile.shape), ['gabled', 'flat', 'hipped']);
    assert.deepEqual([frame.h, frame.levels, frame.flags & 1], [9, 2, 0]);
    assert.deepEqual([shop, canopy], station);
    assert.equal(shop.h, 3);
    assert.equal(data.buildingCanopies[canopy.i].clearanceM, 3);
});

test('a future explicit height and roof shape take priority over Otopeni estimates', () => {
    const b = record('w259171725');
    const mapped = { ...b.roofProfile, heightSource: 'OSM height',
        originalOSM: { height: String(b.h), 'roof:shape': 'hipped' } };
    Object.assign(b, { roofProfile: mapped, levels: 4, heightSourceCode: 0 });
    assert.deepEqual(applyBuildingReview({ key, bRecs: [b] }).osmKept, [b.sourceId]);
    assert.equal(b.roofProfile, mapped);
    assert.equal(b.h, mapped.totalM);
    assert.equal(b.levels, 4);
});
