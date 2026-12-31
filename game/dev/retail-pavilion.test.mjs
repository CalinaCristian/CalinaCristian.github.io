import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { applyBuildingReview } from '../src/building-review.js';
import { emitPavilion, pavilionPlaza } from '../src/retail-pavilion.js';
import { undelta, signedArea } from '../src/world-shared.js';

const key = 'seattle-bellevue', sourceId = 'w1214423753';
const data = readDistrictData(new URL('../data/seattle-bellevue.bin.gz', import.meta.url));
const i = data.buildingIds.indexOf(sourceId);
function record() {
    return {sourceId, ring:data.buildingFootprints[i], flags:data.buildings[i][5],
        h:data.buildings[i][1]/10, levels:data.buildings[i][6], roofProfile:data.buildingRoofProfiles[i]};
}

test('555 Tower pavilion uses the entire mapped outline with six mitred eaves and a continuous collision slope',()=>{
    const b = record(), wall = new MeshBuilder(true), detail = new MeshBuilder(), bays=[];
    const ring = structuredClone(b.ring);
    assert.equal(b.h,4.2);
    applyBuildingReview({key,bRecs:[b]});
    assert.equal(b.h,12);
    assert.equal(b.levels,2);
    const render=source=>emitPavilion(source,wall,detail,bays,rgb('#36434b'));
    for (const changes of [{h:10},{sourceColour:'#fff'},{sourceId:'w1214424283'},
        {ring:b.ring.slice(1)},{holes:[ring]},{passages:[{}]},{overlapCut:true}]) {
        assert.equal(render({...b,...changes}),null);
    }
    assert.equal(wall.ic+detail.ic+bays.length,0);
    const roof = render(b);
    assert.deepEqual(b.ring,ring);
    assert.equal(roof.faces.length,4);
    assert.equal(roof.walls.length,0);
    assert.ok(Math.abs(roof.heightAt(...ring[0])-6.51)<.001);
    assert.ok(Math.abs(roof.heightAt(...ring[2])-12)<.001);
    for(const face of roof.faces) for(const [x,y,z] of face) {
        assert.ok(Math.abs(roof.heightAt(x,z)-y)<.001);
    }
    assert.equal(new Set(bays.map(b=>b.yaw)).size,6);
    assert.ok(bays.every(b=>b.framed && b.width>3 && b.height>2.5));
    assert.ok((detail.ic+wall.ic)/3<3000);
});

test('pavilion paving leaves the scrub bed and traffic lanes clear',()=>{
    const sourceId='w1556489736', row=data.areas[data.areaSourceIds.indexOf(sourceId)];
    const outer=undelta(row[2],0);
    const ground=new MeshBuilder(true);
    assert.equal(pavilionPlaza(ground,data,()=>true),false);
    assert.equal(pavilionPlaza(ground,{},()=>null),false);
    assert.equal(ground.ic,0);
    let surface;
    assert.ok(pavilionPlaza(ground,data,ring=>{surface=Math.abs(signedArea(ring));return null;}));
    let area=0;
    for(let k=0;k<ground.ic;k+=3){
        const pts=Array.from(ground.i.subarray(k,k+3), i=>[ground.p[3*i],ground.p[3*i+2]]);
        area+=Math.abs(signedArea(pts));
    }
    assert.ok(Math.abs(area-(surface-Math.abs(signedArea(outer))))<.01);
});

test('the pavilion estimate yields to mapped heights and roof components',()=>{
    for(const tag of ['height','min_height','roof:height','building:levels','roof:shape']) {
        const b=record(), copy=structuredClone(b);
        const audit=applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{[tag]:'5'}}});
        assert.ok(audit.osmKept.includes(sourceId));
        assert.deepEqual(b,copy);
    }
});
