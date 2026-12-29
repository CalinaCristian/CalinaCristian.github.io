import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder } from '../src/geobuild.js';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { signedArea } from '../src/world-shared.js';
import { emitUrseanuFront, urseanuGate } from '../src/urseanu.js';

const key = 'bucharest-romana';
const pack = readDistrictData(new URL('../data/bucharest-romana.bin.gz',import.meta.url));
const houses = [
    ['w324179825',9.7,2,4],
    ['w529124234',5.6,1,3],
    ['w583614939',5.1,1,2],
    ['w206361378',7,1,2],
];
function read(id) {
    const i=pack.buildingIds.indexOf(id), roofProfile=pack.buildingRoofProfiles[i];
    assert.equal(roofProfile.heightSource,'style estimate');
    const b={sourceId:id,ring:pack.buildingFootprints[i],h:roofProfile.totalM,roofProfile,
        flags:pack.buildings[i][5],heightSourceCode:pack.buildingInfo[i*5+4]};
    applyBuildingReview({key,bRecs:[b]});
    assert.ok(validRoofProfile(b.roofProfile,b.h));
    assert.equal(b.ring,pack.buildingFootprints[i]);
    return b;
}

test('Urseanu frontages use one street elevation, with the observed bays in either winding',()=>{
    for(const [id,h,levels,count] of houses) {
        const b=read(id);
        assert.deepEqual([b.h,b.levels],[h,levels]);
        for(const ring of [b.ring,[...b.ring].reverse()]) {
            const mb=new MeshBuilder(), detail=new MeshBuilder();
            let emitted=0;
            for(const [k,[ax,az]] of ring.entries()) {
                const [bx,bz]=ring[(k+1)%ring.length], L=Math.hypot(bx-ax,bz-az);
                const s=Math.sign(signedArea(ring));
                const edge={ax,az,bx,bz,L,nx:s*(bz-az)/L,nz:s*(ax-bx)/L,y0:.18,h:b.roofProfile.eavesM};
                if(emitUrseanuFront(mb,detail,b,edge,[160,130,105])) emitted++;
            }
            assert.equal(emitted,1,id);
            assert.equal(mb.ic/6,(count*2+3)*levels,id);
        }
    }
});

test('the driveway requires both reviewed street fronts and one blocking gate',()=>{
    const b=houses.map(([id])=>read(id));
    const solid=new MeshBuilder(),collisions=[];
    const emit=()=>urseanuGate(b,()=>({solid}),collisions,box=>[box.x,box.z]);
    emit();
    assert.equal(collisions.length,1);
    assert.ok(Math.abs(collisions[0].x-135.47)<.02 && Math.abs(collisions[0].z+1.58)<.02);
    assert.ok(collisions[0].hw>1.6 && collisions[0].hw<1.75);
    b[1].skip=true;
    emit();
    assert.equal(collisions.length,1);
});

test('the Căderea Bastiliei register match keeps the mapped coffee shop and eight above-ground floors',()=>{
    const b=read('w363436423');
    assert.deepEqual([b.h,b.levels,b.year,b.flags&1],[25.6,8,1938,1]);
    assert.equal(b.roofProfile.heightSource,'AMCCRS floor count estimate');
    const index=pack.buildingIds.indexOf(b.sourceId);
    assert.ok(pack.pois.some(row=>row[6]===index && pack.strings[row[3]]==="Ted's Coffee Co."));
});
