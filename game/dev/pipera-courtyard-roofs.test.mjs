import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { emitPetricaniWall } from '../src/pipera-east.js';
import { PIPERA_COURTYARD_ROOFS } from '../src/pipera-courtyard-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';

const key='bucharest-pipera';
const data=readDistrictData(new URL('../data/bucharest-pipera.bin.gz',import.meta.url));
const observations=JSON.parse(readFileSync(new URL('../research/wall-survey-pipera-courtyard-roofs.json',import.meta.url),'utf8'));
const expected={
    w1481306884:[7.8,2,'hipped',0],
    w1481331134:[3.55,1,'flat',0],
    w1481306885:[5.05,1,'flat',0],
    w1481331133:[7.45,2,'gabled',4],
    w1481333816:[7.65,2,'hipped',-1],
    w176792050:[5,1,'flat',2],
    w547396765:[11.6,0,'hipped',-1],
};
function record(sourceId){
    const i=data.buildingIds.indexOf(sourceId), p=data.buildings[i], roofProfile=data.buildingRoofProfiles[i];
    return {sourceId,i,ring:data.buildingFootprints[i],holes:data.buildingHoleFootprints[i] || [],
        style:data.styles[p[0]],flags:p[5],levels:p[6],h:roofProfile.totalM,minH:p[2]/10,roofProfile,
        roof:data.roofs[p[3]],heightSourceCode:data.buildingInfo[5*i+4]};
}

test('Petricani foreground and back row keep their own colours, original rings and closed roof profiles',()=>{
    assert.deepEqual(Object.keys(observations).sort(),Object.keys(expected).sort());
    const bRecs=Object.keys(expected).map(record);
    applyBuildingReview({key,bRecs,buildingSourceTags:data.buildingSourceTags});
    for(const b of bRecs){
        const id=b.sourceId, obs=observations[id];
        assert.equal(WALL_TONES[id],obs.colour,id);
        assert.match(obs.source,/^https:\/\/(?:www\.mapillary\.com\/app\/\?pKey=|wayback\.maptiles\.arcgis\.com\/arcgis\/)/);
        assert.equal(b.ring,data.buildingFootprints[b.i],id);
        assert.deepEqual([b.h,b.levels,b.roofProfile.shape],expected[id].slice(0,3),id);
        assert.ok(validRoofProfile(b.roofProfile,b.h),id);
        const mesh=roofMesh(b.ring,b.holes,b.roofProfile,triangulate);
        const area=mesh.faces.reduce((n,f)=>n+Math.abs(signedArea(f.map(([x,,z])=>[x,z]))),0);
        assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.001,id);
        for(const [x,z] of b.ring)assert.ok(Number.isFinite(mesh.heightAt(x,z,.001)),id);
    }
    assert.equal(new Set(Object.values(observations).map(o=>o.source)).size,bRecs.length);
});

test('mapped dimensions supersede every unmeasured courtyard estimate',()=>{
    for(const id of Object.keys(PIPERA_COURTYARD_ROOFS))for(const tag of ['height','building:levels','roof:shape','roof:height','roof:direction']){
        const b=record(id);
        applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[id]:{[tag]:'3'}}});
        assert.deepEqual(b,record(id),id+' '+tag);
    }
});

test('custom windows, hood, balcony and service doors stay on the surveyed edges in either winding',()=>{
    for(const [id,[,,,index]] of Object.entries(expected)){
        const b=record(id);
        applyBuildingReview({key,bRecs:[b]});
        for(const ring of [b.ring,[...b.ring].reverse()]){
            const sign=Math.sign(signedArea(ring));
            for(const [i,[ax,az]] of ring.entries()){
                const [bx,bz]=ring[(i+1)%ring.length],L=Math.hypot(bx-ax,bz-az);
                const nx=sign*(bz-az)/L,nz=sign*(ax-bx)/L,h=b.roofProfile.eavesM;
                const edge={ax,az,bx,bz,L,nx,nz,y0:.18,h};
                const solid=new MeshBuilder(true),detail=new MeshBuilder();
                const fit=patch=>emitPetricaniWall(solid,detail,id,{...edge,...patch},rgb(WALL_TONES[id]));
                for(const patch of [{ax:ax+.2},{bz:bz-.2},{L:L+.2},{y0:2},{h:h+.2}])assert.equal(fit(patch),false,id);
                assert.equal(solid.ic+detail.ic,0);
                const edgeIndex=ring===b.ring?i:(2*ring.length-i-2)%ring.length;
                assert.equal(fit({}),edgeIndex===index,id+' '+i);
                if(edgeIndex!==index)continue;
                assert.ok(solid.ic>6 && detail.ic>0 && (solid.ic+detail.ic)/3<290,id);
                for(const mesh of [solid,detail])for(let j=0;j<mesh.vc*3;j+=3){
                    const [x,y,z]=mesh.p.subarray(j,j+3);
                    const d=(x-ax)*nx+(z-az)*nz,u=Math.abs((x-ax)*nz-(z-az)*nx);
                    assert.ok(y>=.179 && y<h+.001 && d>-.001 && d<.9 && u<L+.001,id);
                }
            }
        }
    }
});
