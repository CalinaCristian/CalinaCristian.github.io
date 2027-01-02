import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { roofMesh } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { mozartStrip } from '../src/mozart-verdi.js';
import { pucciniHouse, pucciniEnd, pucciniRoof, pucciniFour, rahmaninovDormers } from '../src/puccini.js';

const key='bucharest-floreasca';
const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
function pack(sourceId,tags={}) {
    const i=data.buildingIds.indexOf(sourceId), r=data.buildings[i], roofProfile=data.buildingRoofProfiles[i];
    const b={i,sourceId,ring:data.buildingFootprints[i],h:roofProfile.totalM,roofProfile,flags:r[5],
        levels:r[6],heightSourceCode:data.buildingInfo[i*5+4],style:data.styles[r[0]]};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:tags}});
    assert.equal(b.h,roofProfile.totalM);
    return b;
}

for(const id of ['w422575442','w39348926'])test(id+' roof covers the packed outline once and agrees with collision',()=>{
    const b=pack(id),mb=new MeshBuilder();
    const draw=o=>id==='w422575442'?pucciniHouse(mb,o,rgb(WALL_TONES[id]),.18):pucciniRoof(o,mb);
    for (const change of [{ring:b.ring.slice().reverse()},{sourceColour:'#998877'},{sourceRoofColour:'#913326'},
        {passages:[{}]},{assembly:true},{minH:.6},{overlapCut:true},{h:30}])
        assert.equal(draw({...b,...change}),null);
    assert.equal(draw(pack(id,{'roof:height':1})),null);
    assert.equal(mb.ic,0);
    const roof=draw(b);
    assert.ok(roof);
    const plan=Math.abs(b.ring.reduce((s,[x,z],i)=>{
        const [u,v]=b.ring[(i+1)%4];
        return s+x*v-z*u;
    },0))/2;
    let sum=0;
    for(const [a,b,c] of roof.faces) {
        sum+=Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))/2;
        const [x,y,z]=a.map((u,i)=>(u+b[i]+c[i])/3);
        assert.ok(Math.abs(roof.heightAt(x,z)-y)<.001);
    }
    assert.ok(Math.abs(sum-plan)<.003,[sum,plan].join(' vs '));
    assert.equal(roof.faces.length,roof.colours.length);
    assert.equal(new Set(roof.colours.map(c=>c.join())).size,2);
    assert.ok(mb.ic>0 && mb.ic/3<900);
    for(let i=0;i<mb.vc*3;i+=3){
        assert.ok(mb.p.subarray(i,i+3).every(Number.isFinite));
        assert.ok(Math.abs(Math.hypot(...mb.n.subarray(i,i+3))-1)<.001);
    }
});

test('The Puccini 2 south strip and Puccini 7–9 north wall stay on separate mapped edges',()=>{
    const two=pack('w39349690'), seven=pack('w39348926'), base=rgb('#ccddee');
    const south=new MeshBuilder(),north=new MeshBuilder();
    const draw=(b,k)=>mozartStrip(south,b,k,base,WALL_TONES[b.sourceId],.18,9.6,0,2,1,5);
    const end=(b,k)=>pucciniEnd(north,b,k,base,WALL_TONES[b.sourceId],.18,6.4);
    for(const k of [0,1,2])assert.deepEqual([draw(two,k),end(seven,k)],[false,false]);
    assert.equal(draw({...two,sourceColour:'#ffeedd'},3),false);
    assert.equal(end({...seven,sourceColour:'#ffeedd'},3),false);
    assert.ok(draw(two,3) && end(seven,3));
    assert.equal(south.ic/3,20);
    assert.equal(north.ic/3,4);
    const [x]=two.ring[3], dx=two.ring[0][0]-x;
    let hits=0;
    for(let j=0;j<south.vc;j++) {
        const t=(south.p[3*j]-x)/dx;
        if(south.c[3*j]!==base[0]){
            assert.ok(t>.22 && t<.56 && south.p[3*j+1]>8.65);
            hits++;
        }
    }
    assert.equal(hits,4);
    assert.deepEqual(Array.from(north.c.subarray(18,21)),rgb('#91847e'));
});

test('Puccini 4 has three occupied levels and the balcony faces west',()=>{
    const b=pack('w39349691'),mb=new MeshBuilder();
    assert.equal(b.levels,3);
    const draw=(o,k)=>pucciniFour(mb,o,k,rgb('#cab38a'),.18,o.roofProfile.eavesM);
    assert.equal(draw(b,0),false);
    assert.equal(draw({...b,levels:4},3),false);
    assert.ok(draw(b,3));
    assert.ok(mb.ic/3<1200);
    const [x,z]=b.ring[0], dx=b.ring[3][0]-x, dz=b.ring[3][1]-z,l=Math.hypot(dx,dz);
    const projecting=[];
    for(let i=0;i<mb.vc*3;i+=3){
        const d=((mb.p[i+2]-z)*dx-(mb.p[i]-x)*dz)/l;
        if(d>.89)projecting.push(mb.p[i+1]);
    }
    assert.ok(projecting.length>24&&projecting.every(h=>h>8&&h<9.2));
});

test('Roof-only changes keep the hidden walls unresolved and the two eyebrows on the slope',()=>{
    const b=pack('w39349693'),mb=new MeshBuilder();
    assert.equal(pack('w533350856').roofProfile.shape,'hipped');
    assert.equal(WALL_TONES[b.sourceId],undefined);
    const roof=roofMesh(b.ring,[],b.roofProfile,triangulate);
    assert.equal(rahmaninovDormers(mb,{...b,sourceRoofColour:'#fafafa'},roof),false);
    assert.ok(rahmaninovDormers(mb,b,roof));
    assert.equal(mb.ic/3,96);
    for(let i=0;i<mb.vc*3;i+=3){
        const [x,y,z]=mb.p.subarray(i,i+3);
        const delta=y-roof.heightAt(x,z);
        assert.ok(delta>-.03 && delta<.84);
    }
});
