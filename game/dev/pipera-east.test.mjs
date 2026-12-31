import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { emitPetricaniWall } from '../src/pipera-east.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { validRoofProfile } from '../src/building-roofs.js';

const key='bucharest-pipera';
const data=readDistrictData(new URL('../data/bucharest-pipera.bin.gz',import.meta.url));
const fronts=[
    ['w1481696713',3.55,1,'flat',[0,1,2,3]],
    ['w1481582131',7.45,2,'gabled',[0,2,4]],
    ['w1481322923',9.6,3,'gabled',[0]],
    ['w1481322924',8.3,2,'gabled',[0]],
    ['w1481322925',4.65,1,'hipped',[4,6,7]],
    ['w1442281263',13.3,4,'flat',[0,6]],
];
function record(sourceId) {
    const i=data.buildingIds.indexOf(sourceId), b=data.buildings[i];
    return {sourceId, i, ring:data.buildingFootprints[i], roofProfile:data.buildingRoofProfiles[i],
        h:data.buildingDimensions?.[i]?.[0] ?? b[1]/10, roof:data.roofs[b[3]], flags:b[5], levels:b[6],
        style:data.styles[b[0]], heightSourceCode:data.buildingInfo[5*i+4]};
}
test('Petricani preserves source rings, including the narrow separate bay, and honours mapped dimensions',()=>{
    for (const [id,h,levels,shape] of fronts) {
        const b=record(id);
        applyBuildingReview({key,bRecs:[b]});
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.deepEqual([b.h,b.levels,b.roofProfile.shape],[h,levels,shape]);
        assert.ok(validRoofProfile(b.roofProfile,h));
        assert.match(WALL_TONES[id],/^#[a-f0-9]{6}$/i);
        for (const tag of ['height','building:levels','roof:height','roof:shape']) {
            const locked=record(id);
            applyBuildingReview({key,bRecs:[locked],buildingSourceTags:{[id]:{[tag]:'3'}}});
            assert.deepEqual(locked,record(id));
        }
    }
});
test('Petricani custom details fit only the selected faces and respect their original roof profiles',()=>{
    for (const [id,,,,indices] of fronts) {
        const b=record(id);
        applyBuildingReview({key,bRecs:[b]});
        const sign=Math.sign(b.ring.reduce((s,[x,z],i,r)=>{
            const [u,v]=r[(i+1)%r.length];
            return s+x*v-z*u;
        },0));
        const solid=new MeshBuilder(true),detail=new MeshBuilder(),drawn=[];
        for (const [i,[ax,az]] of b.ring.entries()) {
            const [bx,bz]=b.ring[(i+1)%b.ring.length], L=Math.hypot(bx-ax,bz-az);
            const edge={ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,y0:.18,h:b.roofProfile.eavesM};
            const col=rgb(WALL_TONES[id]);
            if (emitPetricaniWall(solid,detail,id,edge,col)) drawn.push(i);
            assert.equal(emitPetricaniWall(solid,detail,id,{...edge,h:18},col),false);
            assert.equal(emitPetricaniWall(solid,detail,id,{...edge,L:21},col),false);
        }
        assert.deepEqual(drawn,indices,id);
        assert.ok(solid.ic>0 && detail.ic>0 && (solid.ic+detail.ic)/3<750);
        for (const mesh of [solid,detail]) for (let j=0;j<mesh.vc;j++) {
            const y=mesh.p[j*3+1];
            assert.ok(y>=0 && y<=b.roofProfile.eavesM+.001,id);
        }
    }
});
