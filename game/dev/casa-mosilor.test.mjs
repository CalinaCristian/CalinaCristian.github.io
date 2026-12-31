import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { emitCasaMosilor } from '../src/casa-mosilor.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea, TILE } from '../src/world-shared.js';

const key='bucharest-unirii', sourceId='w1078908511';
const data=readDistrictData(new URL('../data/bucharest-unirii.bin.gz', import.meta.url));
const i=data.buildingIds.indexOf(sourceId), row=data.buildings[i], roofProfile=data.buildingRoofProfiles[i];
const building={
    i, sourceId, ring:data.buildingFootprints[i], holes:data.buildingHoleFootprints[i] || [],
    h:roofProfile.totalM, roofProfile, heightSourceCode:data.buildingInfo[i*5+4],
    levels:row[6], flags:row[5], style:data.styles[row[0]],
};
applyBuildingReview({key,bRecs:[building],buildingSourceTags:data.buildingSourceTags});

// Storefront edges observed in the live drive. The original OSM ring has
// four street chords between the two longer shopfronts.
function side(ring,index){
    const sign=Math.sign(signedArea(ring)), [ax,az]=ring[index], [bx,bz]=ring[(index+1)%ring.length];
    const L=Math.hypot(bx-ax,bz-az), nx=sign*(bz-az)/L, nz=sign*(ax-bx)/L;
    const original=ring===building.ring?index:(2*ring.length-2-index)%ring.length;
    return {ax,az,bx,bz,nx,nz,L,h:building.h,y0:[1,6,9].includes(original)?4.38:.18,original};
}

function draw(b,wall){
    const solid=new MeshBuilder(true), detail=new MeshBuilder();
    const fitted=emitCasaMosilor(solid,detail,b,wall,rgb('#507e88'));
    return {fitted,solid,detail};
}

test('Casa Moșilor replaces only the six photographed edges, preserving live shop space',()=>{
    assert.equal(building.h,27.8);
    assert.equal(building.levels,8);
    assert.ok(building.reviewedHeight);
    for(const ring of [building.ring,[...building.ring].reverse()]){
        let triangles=0;
        for(let k=0;k<ring.length;k++){
            const wall=side(ring,k), {original,ax,az,nx,nz,h,y0}=wall;
            const {fitted,solid,detail}=draw({...building,ring},wall);
            assert.equal(fitted,original>=1 && original<=6,'edge '+original);
            if(!fitted){
                assert.equal(solid.vc+detail.vc,0);
                continue;
            }
            triangles+=(solid.ic+detail.ic)/3;
            const curved=original>=2 && original<=5;
            const ribbons=new Set();
            let maxDepth=0;
            for(const mesh of [solid,detail]){
                assert.ok(mesh.i.subarray(0,mesh.ic).every(v=>v<mesh.vc));
                for(let v=0;v<mesh.vc;v++){
                    const [x,y,z]=mesh.p.subarray(3*v,3*v+3);
                    const d=(x-ax)*nx+(z-az)*nz;
                    assert.ok(d>=-.001 && d<.82);
                    assert.ok(y>=y0-.001 && y<=h+.001);
                    maxDepth=Math.max(maxDepth,d);
                    if(d>.66 && mesh.t?.[v]===TILE.glass+14*16) ribbons.add(y.toFixed(2));
                }
            }
            assert.equal(maxDepth>.8,curved);
            assert.equal(ribbons.size,curved?6:0);
        }
        assert.ok(triangles>0 && triangles<1000,triangles+' triangles');
    }
});

test('projected glazing, soffit and sills meet across the three street turns',()=>{
    let previous=[];
    for(let k=2;k<=5;k++){
        const wall=side(building.ring,k), {solid,detail}=draw(building,wall);
        const {ax,az,nx,nz}=wall, projected=[];
        for(const mesh of [solid,detail]) for(let j=0;j<mesh.vc*3;j+=3){
            const [x,y,z]=mesh.p.subarray(j,j+3);
            if((x-ax)*nx+(z-az)*nz>.66)projected.push([x,y,z]);
        }
        if(k>2){
            const shared=projected.filter(([x,y,z])=>previous.some(([a,b,c])=>Math.hypot(x-a,y-b,z-c)<.001));
            assert.ok(new Set(shared.map(p=>p[1])).size>=24);
        }
        previous=projected;
    }
});

test('future source or profile changes leave the default extrusion intact',()=>{
    const wall=side(building.ring,3);
    const moved=structuredClone(building.ring);
    moved[5][0]+=.1;
    for(const [change,adjust] of [
        [{ring:moved}],
        [{reviewedHeight:false}], [{sourceId:'w1078908512'}], [{levels:9}], [{h:30},{h:30}],
        [{sourceColour:true}], [{minH:1}], [{assembly:{}}], [{overlapCut:true}], [{passages:[{}]}],
        [{roofProfile:{shape:'hipped'}}], [{},{ax:wall.ax+.25}], [{},{nx:-wall.nx,nz:-wall.nz}],
    ]){
        const {fitted,solid,detail}=draw({...building,...change},{...wall,...adjust});
        assert.equal(fitted,false);
        assert.equal(solid.vc+detail.vc,0);
    }
});
