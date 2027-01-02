import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { Mesh, Raycaster, Vector3, MeshBasicMaterial } from '../vendor/three.module.min.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { emitPatrichiVillas } from '../src/patrichi-villas.js';

const key='bucharest-romana',sourceId='w437256701',tone=WALL_TONES[sourceId];
const data=readDistrictData('game/data/'+key+'.bin.gz'),index=data.buildingIds.indexOf(sourceId);
const source={
    sourceId, ring:data.buildingFootprints[index], minH:0, heightSourceCode:2,
    roofProfile:data.buildingRoofProfiles[index], flags:data.buildings[index][5]
};
const area=p=>p.reduce((s,[x,z],j)=>{
    const [u,v]=p[(j+1)%p.length];
    return s+x*v-z*u;
},0)/2;
const review=(b,buildingSourceTags=data.buildingSourceTags)=>applyBuildingReview({key,bRecs:[b],buildingSourceTags});
const b=structuredClone(source);
assert.deepEqual(review(b).applied,[sourceId]);
const solid=new MeshBuilder(),roof=new MeshBuilder(),collision=[];
const count=emitPatrichiVillas(b,{solid,roof},collision,tone,data.buildingSourceTags?.[sourceId]);
const mesh=new Mesh(solid.build(),new MeshBasicMaterial());
const roofMesh=new Mesh(roof.build(),mesh.material);

function sample(k,a,y) {
    const [x,z]=b.ring[k],[u,v]=b.ring[(k+1)%b.ring.length],L=Math.hypot(u-x,v-z);
    const dx=(u-x)/L,dz=(v-z)/L;
    const ray=new Raycaster(new Vector3(x+dx*a-dz*3,y,z+dz*a+dx*3),new Vector3(dz,0,-dx),0,5);
    const hit=ray.intersectObject(mesh)[0];
    assert.ok(hit,'Missing surface on edge '+k+' at '+a+', '+y);
    return {colour:[...solid.c.subarray(3*hit.face.a,3*hit.face.a+3)],depth:hit.distance-3};
}

test('Gina Patrichi 9 and 11 show different coloured plaster on actual street-facing surfaces',()=>{
    assert.equal(tone,'#c8cccc');
    assert.equal(count,solid.ic/3);
    assert.ok(count>0 && count<9000);
    for(const k of [7,10,12,13]){
        const [x,z]=b.ring[k],[u,v]=b.ring[(k+1)%14],w=Math.hypot(u-x,v-z);
        for(const y of [2,5.5]){
            // The upper side lights at no. 9 have raised surrounds from 0.127 m.
            const hit=sample(k,.081,y);
            assert.ok(Math.abs(hit.depth)<.001);
            assert.deepEqual(hit.colour,rgb(k<12?'#c8cccc':'#d4be98'));
        }
        // The doorway and loggia are cut out of the front, with real reveals and glazing.
        if(k===7)assert.ok(sample(k,w/2,2).depth>.48);
        if(k===13)assert.ok(sample(k,w/2,5.3).depth>.9);
        for(let a=.31;a<w;a+=1.73)for(const y of [.42,2.9,3.65,5.95,6.76,7.46])sample(k,a,y);
    }
});

test('11 m and 10 m crests, footprints and collision use the registered OSM boundary',()=>{
    assert.deepEqual(b.ring,source.ring);
    assert.deepEqual(collision.map(c=>[c.sourceId,c.h,c.y1]),[[sourceId,11,11],[sourceId,10,10]]);
    assert.ok(Math.abs(collision.reduce((s,c)=>s+area(c.poly),0)-area(b.ring))<1e-6);
    for(const point of b.ring)assert.ok(collision.some(c=>c.poly.includes(point)));
    let coverage=0;
    for(let i=0;i<roof.ic;i+=3){
        const pts=[...roof.i.subarray(i,i+3)].map(j=>[roof.p[3*j],roof.p[3*j+2]]);
        coverage+=Math.abs(area(pts));
        const x=pts.reduce((s,p)=>s+p[0]/3,0),z=pts.reduce((s,p)=>s+p[1]/3,0);
        const heights=collision.map(c=>c.roofHeightAt(x,z)).filter(y=>y!=null);
        assert.equal(heights.length,1);
        const ray=new Raycaster(new Vector3(x,15,z),new Vector3(0,-1,0));
        const hit=ray.intersectObjects([roofMesh,mesh])[0];
        assert.ok(Math.abs(15-hit.distance-heights[0])<.001);
    }
    assert.ok(Math.abs(coverage-Math.abs(area(b.ring)))<.001);
    for(const m of [solid,roof])for(let i=0;i<m.vc;i++){
        assert.ok(m.p.subarray(i*3,i*3+3).every(Number.isFinite));
        assert.ok(Math.abs(Math.hypot(...m.n.subarray(i*3,i*3+3))-1)<.001);
    }
});

test('changed OSM geometry or source data cancels the paired interpretation before and after review',()=>{
    const moved=structuredClone(source.ring);
    moved[2][0]+=.05;
    const c={solid:new MeshBuilder(),roof:new MeshBuilder()},colliders=[];
    for(const [patch,tags] of [
        [{ring:moved}],[{heightSourceCode:0}],[{minH:.2}],[{flags:source.flags|1}],
        [{sourceColour:'#ccbbaa'}],[{sourceRoofColour:'#abcabc'}],[{holes:[moved]}],
        [{roofProfile:{...source.roofProfile,originalOSM:{'roof:height':'1.2'}}}],
        [{},{'building:levels':'3'}],[{},{'building:colour':'red'}],[{},{'roof:shape':'flat'}]
    ]){
        const row={...structuredClone(source),...patch};
        assert.deepEqual(review(row,{[sourceId]:tags}).osmKept,[sourceId]);
        assert.equal(emitPatrichiVillas({...b,...patch},c,colliders,tone,tags),0);
    }
    assert.equal(emitPatrichiVillas(b,c,colliders,null),0);
    assert.equal(emitPatrichiVillas({...b,h:17.6},c,colliders,tone),0);
    assert.deepEqual([c.solid.ic,c.roof.ic,colliders.length],[0,0,0]);
});
