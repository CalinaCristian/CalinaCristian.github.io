import test from 'node:test';
import assert from 'node:assert/strict';
import {readDistrictData} from '../../tools/osm/district-data.mjs';
import {applyBuildingReview} from '../src/building-review.js';
import {WALL_TONES} from '../src/building-wall-tones.js';
import {validRoofProfile} from '../src/building-roofs.js';
import {piperaHallRoof} from '../src/pipera-halls.js';
import {LACULET} from '../src/pipera-laculet.js';
import {emitPetricaniWall} from '../src/pipera-east.js';
import {MeshBuilder,rgb} from '../src/geobuild.js';
import {signedArea} from '../src/world-shared.js';

const key='bucharest-pipera';
const data=readDistrictData(new URL('../data/bucharest-pipera.bin.gz',import.meta.url));
const faces={
    w547396733:[0,3],w547396760:[1,2],w547396700:[0,1,2,7],
    w543786196:[2,3],w547396706:[],w547396717:[],
};
function read(sourceId) {
    const i=data.buildingIds.indexOf(sourceId),p=data.buildings[i],roofProfile=data.buildingRoofProfiles[i];
    return {sourceId,i,ring:data.buildingFootprints[i],holes:data.buildingHoleFootprints[i]||[],
        flags:p[5],levels:p[6],h:roofProfile.totalM,minH:p[2]/10,roofProfile,
        roof:data.roofs[p[3]],style:data.styles[p[0]],heightSourceCode:data.buildingInfo[5*i+4]};
}
function review(id) {
    const b=read(id);
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
    return b;
}

test('Lăculeț keeps six distinct outlines and does not pass upper wall colours to the two low bays',()=>{
    assert.equal(WALL_TONES.w547396733,'#e7d8cc');
    assert.equal(WALL_TONES.w547396760,'#e8e3dc');
    for (const [upper,lower] of [['w547396733','w547396717'],['w547396760','w547396706']]) {
        assert.notEqual(WALL_TONES[upper],WALL_TONES[lower]);
        assert.ok(review(upper).h-review(lower).h>3);
    }
    for(const id of Object.keys(LACULET)){
        const b=review(id);
        assert.equal(b.ring,data.buildingFootprints[b.i],id);
        assert.equal(b.h,LACULET[id].h,id);
        assert.ok(validRoofProfile(b.roofProfile,b.h),id);
        for(const tag of ['height','building:levels','roof:shape','roof:height','roof:direction']){
            const source=read(id);
            applyBuildingReview({key,bRecs:[source],buildingSourceTags:{[id]:{[tag]:'3'}}});
            assert.deepEqual(source,read(id),id+' '+tag);
        }
    }
});

test('Lăculeț facade replacements fit only their surveyed edges and tolerate reverse winding',()=>{
    let triangles=0;
    for(const [id,indices] of Object.entries(faces)){
        const b=review(id);
        for(const ring of [b.ring,b.ring.slice().reverse()]){
            const sign=Math.sign(signedArea(ring));
            for(const [i,[ax,az]] of ring.entries()){
                const [bx,bz]=ring[(i+1)%ring.length],L=Math.hypot(bx-ax,bz-az);
                const nx=sign*(bz-az)/L,nz=sign*(ax-bx)/L;
                const h=b.roofProfile.eavesM,edge={ax,az,bx,bz,L,nx,nz,h,y0:.18};
                const solid=new MeshBuilder(true),detail=new MeshBuilder();
                const fit=patch=>emitPetricaniWall(solid,detail,id,{...edge,...patch},rgb(WALL_TONES[id]||'#dddddd'));
                for(const patch of [{h:h+.5},{y0:1},{ax:ax-.2},{bz:bz+.2},{L:L+.1}])assert.equal(fit(patch),false,id);
                assert.equal(solid.ic+detail.ic,0);
                const ix=ring===b.ring?i:(2*ring.length-i-2)%ring.length;
                const expected=indices.includes(ix);
                assert.equal(fit({}),expected,id+' edge '+ix);
                if(!expected)continue;
                if(ring===b.ring)triangles+=(solid.ic+detail.ic)/3;
                let deepest=0;
                for(const mb of [detail,solid])for(let j=0;j<mb.vc*3;j+=3){
                    const [x,y,z]=mb.p.subarray(j,j+3),u=Math.abs((x-ax)*nz-(z-az)*nx);
                    const offset=(x-ax)*nx+(z-az)*nz;
                    deepest=Math.min(deepest,offset);
                    assert.ok(y>.179 && y<=b.h+.001 && u<L+.002 && offset<.581 && offset>-1.19,
                        id+' edge '+ix+' outside '+[u,y,offset]);
                }
                if(id==='w547396700'&&ix===2)assert.ok(deepest<-1.17,'counter retains actual depth');
            }
        }
    }
    assert.ok(triangles<2350,'individual trim budget '+triangles);
});

test('corner counter gable meets the high rear wall without a roof overlap or a collision hole',()=>{
    const b=review('w547396700'), roof=piperaHallRoof(b);
    const area=roof.faces.reduce((n,f)=>n+Math.abs(signedArea(f.map(([x,,z])=>[x,z]))),0);
    assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.001);
    assert.ok(roof.heightAt(-1410,111)>4.3);
    assert.ok(roof.heightAt(-1416,111)<3.5);
    assert.equal(roof.heightAt(-1400,121),4.9);
    assert.ok(roof.walls.filter(w=>w.every(([,y,z])=>Math.abs(z-b.ring[4][1])<1e-5 && y>=3.2)).length===2);
    for(const [x,z] of b.ring)assert.ok(Number.isFinite(roof.heightAt(x,z,.001)));
    for(const change of [{assembly:{}},{sourceColour:'#124355'},{minH:1},{reviewedHeight:false},
        {ring:b.ring.map(([x,z])=>[x+.2,z])}])assert.equal(piperaHallRoof({...b,...change}),null);
});
