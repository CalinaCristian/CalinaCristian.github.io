import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { applySeatacCanopies, reviewedCanopy } from '../src/seatac-canopies.js';
import { centroid } from '../src/world-shared.js';
import { MeshBuilder } from '../src/geobuild.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { collideBuildings } from '../src/world-collide.js';
import { pointInPolygon } from '../src/util.js';

const data = readDistrictData(new URL('../data/seattle-bellevue.bin.gz',import.meta.url));
const key = 'seattle-bellevue', sourceId = 'w838537614', i = data.buildingIds.indexOf(sourceId);
function source() {
    const ring = structuredClone(data.buildingFootprints[i]), p = data.buildings[i];
    const x = ring.map(v=>v[0]), z = ring.map(v=>v[1]);
    return { i, sourceId, ring, c:centroid(ring), x0:Math.min(...x), x1:Math.max(...x), z0:Math.min(...z), z1:Math.max(...z),
        holes:data.buildingHoleFootprints?.[i] || [], flags:p[5], levels:p[6], heightSourceCode:data.buildingInfo[5*i+4],
        h:data.buildingDimensions?.[i]?.[0] ?? p[1]/10, minH:data.buildingDimensions?.[i]?.[1] ?? p[2]/10,
        roofProfile:structuredClone(data.buildingRoofProfiles[i]) };
}
function build(polyOnRibbon=()=>false) {
    const b = source(), bRecs = [b], buildingSourceTags = data.buildingSourceTags;
    applyBuildingReview({ key, bRecs, buildingSourceTags });
    applySeatacCanopies(key,bRecs,buildingSourceTags);
    assert.ok(b.canopy?.pergola);
    const solid = new MeshBuilder(true), roof = new MeshBuilder(), collision = [], propColl = [];
    const obbPoly = ({x,z,angle,hw,hd}) => {
        const c = Math.cos(angle), s = Math.sin(angle);
        return [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([u,v])=>[x+u*c+v*s,z-u*s+v*c]);
    };
    const { wallTris } = buildExtrusion({ data, bRecs, wallTris:0, cellOf:()=>({solid,roof}), collision, propColl,
        obbPoly, polyOnRibbon, bGrid:{each(){}}, city:{id:'seattle'}, distId:'bellevue', str:j=>data.strings[j] || '' });
    return { b, solid, roof, collision, propColl, wallTris };
}

test('Bellevue gazebo preserves the source outline and open entry with only supported posts and a bench below head height', () => {
    const { b, solid, roof, collision, propColl, wallTris } = build();
    assert.deepEqual(b.ring,data.buildingFootprints[i]);
    assert.ok(b.reviewedNoShopfront && !(b.flags&1));
    assert.equal(b.h,2.7);
    assert.equal(b.roofProfile.shape,'flat');
    assert.equal(roof.ic,0);
    assert.equal(wallTris,solid.ic/3);
    assert.equal(collision.length,1);
    assert.equal(collision[0].sourceId,sourceId);
    assert.equal(collision[0].poly,b.ring);
    assert.equal(collision[0].minH,b.minH);
    assert.equal(b.canopySupports,6);
    assert.equal(propColl.length,7);
    assert.equal(propColl.filter(p=>p.kind==='bench').length,1);
    const bodies = collision.concat(propColl);
    for (const p of propColl) {
        assert.equal(p.sourceId,sourceId);
        assert.ok(collideBuildings(bodies,p.x,p.z,.22,.20,1.8));
    }
    let high = 0;
    for (let j=0;j<solid.vc;j++) {
        const [x,y,z] = solid.p.subarray(j*3,j*3+3);
        assert.ok(pointInPolygon(x,z,b.ring) && y>0 && y<b.h+.001);
        if (y>b.h-.01) high++;
    }
    assert.ok(high>0);
    const entrance = b.ring[1];
    for (let j=0;j<=10;j++) {
        const [x,z] = entrance.map((v,k)=>v+(b.c[k]-v)*j/10);
        assert.equal(collideBuildings(bodies,x,z,.22,.20,1.8),null);
    }
    assert.ok(collideBuildings(bodies,...b.c,.22,.20,2.4));
    const blocked = build(()=>true);
    assert.equal(blocked.propColl.length,0);
    assert.equal(blocked.solid.ic,27*36); // ten rim segments and seventeen rafters
});

test('Bellevue pergola gives way to changed geometry, mapped dimensions, tags and existing canopies', () => {
    const b = source();
    assert.equal(reviewedCanopy('seattle-seatac',b),undefined);
    for (const patch of [{sourceId:'w838537615'},{canopy:{}},{assembly:{}},{skip:true},{minH:.4},{levels:1},
        {holes:[b.ring]},{reviewedHeight:true},{heightSourceCode:1},{ring:b.ring.slice(1)},{ring:b.ring.toReversed()}]) {
        assert.equal(reviewedCanopy(key,{...b,...patch}),undefined);
    }
    for (const tags of [{building:'house'},{height:'5'},{'roof:shape':'gabled'},{amenity:'cafe'},{bench:'no'},{'building:levels':'1'}]) {
        assert.equal(reviewedCanopy(key,b,{[sourceId]:tags}),undefined);
        assert.equal(reviewedCanopy(key,{...b,roofProfile:{...b.roofProfile,raw:tags}}),undefined);
    }
    b.ring[0][0]+=.1;
    assert.equal(reviewedCanopy(key,b),undefined);
});
