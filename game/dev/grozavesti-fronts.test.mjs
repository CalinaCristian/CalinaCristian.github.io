import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { campusRoofLights, emitGrozavestiDecks, emitGrozavestiWall } from '../src/grozavesti-fronts.js';
import { buildingBlocksRoad, collideOne } from '../src/world-collide.js';
import { signedArea } from '../src/world-shared.js';
import { pointInPolygon } from '../src/util.js';

const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
function building(sourceId,measured=false) {
    const i=data.buildingIds.indexOf(sourceId),a=data.buildings[i],p=data.buildingRoofProfiles[i];
    const b={sourceId,i,levels:a[6],flags:a[5],minH:a[2]/10,h:p.totalM,roofProfile:p,
        heightSourceCode:data.buildingInfo[i*5+4],ring:data.buildingFootprints[i],holes:data.buildingHoleFootprints[i]||[]};
    const tags=measured ? {[sourceId]:{height:'12.8'}} : data.buildingSourceTags;
    applyBuildingReview({key:'bucharest-grozavesti',bRecs:[b],buildingSourceTags:tags});
    assert.ok(validRoofProfile(b.roofProfile,b.h),sourceId);
    return b;
}
const wall=rgb('#e1e0db');
function decks(b) {
    const mb=new MeshBuilder(true),detail=new MeshBuilder();
    const mesh=emitGrozavestiDecks(b,mb,detail,wall);
    if (!mesh) assert.equal(mb.ic+detail.ic,0);
    return mesh;
}
for(const [id,upper,lower] of [['w1217713450',13.2,7.6],['w529355527',17.8,14.42]]) {
    test(id+' has two visible and walkable decks over the exact source outline',()=>{
        const b=building(id),mesh=decks(b);
        assert.ok(mesh);
        const heights=new Set();
        let area=0;
        for(const t of mesh.faces){
            const [[x,y,z],[u,,v],[p,,q]]=t;
            area+=Math.abs((u-x)*(q-z)-(v-z)*(p-x))/2;
            const h=mesh.heightAt((x+u+p)/3,(z+v+q)/3);
            assert.ok(Math.abs(y-h)<1e-5);
            heights.add(y);
        }
        assert.deepEqual(heights,new Set([upper,lower]));
        assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<1e-4);
        assert.equal(mesh.heightAt(0,0),null);
        for(const change of [{holes:[b.ring]}, {minH:3}, {ring:b.ring.slice().reverse()},
            {reviewedHeight:false}, {passages:[{}]}, {sourceColour:'#ff00ff'}, {sourceRoofColour:'#ff00ff'}]) {
            assert.equal(decks({...b,...change}),null);
        }
        assert.equal(decks(building(id,true)),null);
    });
}
test('the actual portico is open between its supports and solid behind the steps',()=>{
    const b=building('w529355527'),mesh=decks(b);
    const c={poly:b.ring,passageSolids:mesh.bands,roofHeightAt:mesh.heightAt};
    const [[a,z],[x,y],[p,q]]=b.ring;
    function hit(s,d,eye=0.2){
        return collideOne(c,x+(a-x)*d+(p-x)*s,y+(z-y)*d+(q-y)*s,.17,eye,1.7);
    }
    assert.equal(hit(.28,.04),null);
    assert.ok(hit(.045,.04));
    assert.ok(hit(.534,.04));
    assert.ok(hit(.28,.18));
    assert.ok(hit(.28,.34));
    assert.ok(hit(.28,.04,3.2));
    assert.equal(hit(.28,.04,15),null);
    // Vehicle body samples at the lip, pier, stairs and suspended slab.
    function blocked(s,d,h=2){
        return buildingBlocksRoad(c,x+(a-x)*d+(p-x)*s,y+(z-y)*d+(q-y)*s,0,h);
    }
    assert.equal(blocked(.28,.04),false);
    assert.equal(blocked(.045,.04),true);
    assert.equal(blocked(.28,.18),true);
    assert.equal(blocked(.28,.04,4.4),true);
});
test('the university light wells are wholly on their own flat roofs',()=>{
    for(const [id,n] of [['w1217774934',14],['w191047731',12]]){
        const b=building(id),roof=new MeshBuilder();
        assert.equal(campusRoofLights(b,roof),n);
        for(let i=0;i<roof.vc*3;i+=3) assert.ok(pointInPolygon(roof.p[i],roof.p[i+2],b.ring));
        assert.equal(campusRoofLights({...b,holes:[b.ring]},roof),0);
        assert.equal(campusRoofLights(building(id,true),roof),0);
    }
});
test('Plevnei elevations and campus halls use their own whole edges and finite geometry',()=>{
    for(const id of ['w458458369','w529355520','w539570307','w784590439','w529355536','w529355522',
        'w399596702','w1217774934','w191047731','w191047730','w1217774935','w28240564']) {
        const b=building(id),mb=new MeshBuilder(true),detail=new MeshBuilder();
        const sign=signedArea(b.ring)>0?1:-1;
        assert.ok(WALL_TONES[id],id);
        b.ring.forEach(([ax,az],k)=>{
            const [bx,bz]=b.ring[(k+1)%b.ring.length],L=Math.hypot(bx-ax,bz-az);
            const face={ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,y0:.18,h:b.roofProfile.eavesM};
            const render=v=>emitGrozavestiWall(v,k,mb,detail,face,wall);
            assert.equal(render({...b,assembly:true}),false);
            assert.equal(render(b),true,id+' wall '+k);
        });
        for(const mesh of [mb,detail])assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
        if(id==='w458458369')assert.equal(b.roofProfile,data.buildingRoofProfiles[b.i]);
        else assert.equal(building(id,true).reviewedHeight,undefined);
    }
});
