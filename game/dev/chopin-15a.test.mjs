import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { MeshBuilder,rgb } from '../src/geobuild.js';
import { chopinHouse,pinulAlbPlot } from '../src/chopin-15a.js';

const key='bucharest-floreasca';
const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
function gameRecord(sourceId,tags={}) {
    const i=data.buildingIds.indexOf(sourceId), r=data.buildings[i], roofProfile=data.buildingRoofProfiles[i];
    const b={i,sourceId,ring:data.buildingFootprints[i],h:roofProfile.totalM,roofProfile,flags:r[5],
        levels:r[6],heightSourceCode:data.buildingInfo[i*5+4],style:data.styles[r[0]]};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:tags}});
    return b;
}

const sites=[
    ['w1499433869',3,9.65,0,4,810],
    ['w159308369',4,13.2,1.25,3,1230],
    ['w39348955',2,7.95,2,2,180]
];
for(const [id,n,h,rise,k,limit] of sites)test(id+' uses its own elevation and real plan',()=>{
    const b=gameRecord(id),tone=WALL_TONES[id],mb=new MeshBuilder();
    assert.deepEqual([b.levels,b.h,b.roofProfile.shape,b.roofProfile.riseM],[n,h,rise?'hipped':'flat',rise]);
    assert.ok(tone);
    const emit=(value,tags)=>chopinHouse(mb,value,tone,.18,tags);
    for(const change of [{levels:n+1},{sourceId:'w39348953'},{ring:b.ring.slice().reverse()},{h:h+.01},
        {holes:[b.ring]},{material:'glass'},{sourceColour:'#ffccff'},{sourceRoofColour:'#aaaaaa'},
        {assembly:true},{overlapCut:true},{passages:[{}]},{minH:1.2},{heightSourceCode:0},
        {roofProfile:{...b.roofProfile,heightSource:'OSM height'}}])
        assert.equal(emit({...b,...change}),null);
    for(const tag of ['height','building:levels','roof:shape','building:colour','roof:colour']){
        assert.equal(emit(b,{[tag]:'override'}),null);
        if(tag!=='building:colour'&&tag!=='roof:colour')
            assert.ok(!gameRecord(id,{[tag]:'7'}).reviewedHeight);
    }
    assert.equal(mb.ic,0);
    const roof=emit(b);
    assert.ok(roof?.faces.length && mb.ic>0 && mb.ic/3<limit);
    const [x,z]=b.ring[k],[u,v]=b.ring[(k+1)%b.ring.length],length=Math.hypot(u-x,v-z);
    let matches=0;
    for(let i=0;i<mb.vc*3;i+=3){
        const p=mb.p.subarray(i,i+3);
        assert.ok(p.every(Number.isFinite)&&p[1]>=.179&&p[1]<=h-rise+.001);
        assert.ok(Math.abs(Math.hypot(...mb.n.subarray(i,i+3))-1)<.001);
        if(rgb(tone).every((c,j)=>mb.c[i+j]===c)){
            matches++;
            const d=Math.abs((p[0]-x)*(v-z)-(p[2]-z)*(u-x))/length;
            if(id==='w39348955')assert.ok(d<.025&&p[1]>3.17);
            if(id==='w1499433869')assert.ok(d<1.45);
        }
    }
    assert.ok(matches>=4);
    const area=Math.abs(b.ring.reduce((s,[x,z],i)=>{
        const [u,v]=b.ring[(i+1)%b.ring.length];return s+x*v-z*u;
    },0))/2;
    let projected=0;
    for(const [a,q,c]of roof.faces) {
        projected+=Math.abs((q[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(q[2]-a[2]))/2;
        const [x,y,z]=a.map((v,i)=>(v+q[i]+c[i])/3);
        assert.ok(Math.abs(roof.heightAt(x,z)-y)<.001);
    }
    assert.ok(Math.abs(projected-area)<.002);
});
test('Chopin 30 loses the gable without guessing a new total height',()=>{
    const id='w39348953',b=gameRecord(id);
    assert.equal(b.roofProfile.shape,'flat');
    assert.equal(b.h,data.buildingRoofProfiles[b.i].totalM);
    assert.equal(gameRecord(id,{'roof:shape':'gabled'}).roofProfile.shape,'gabled');
});
test('Only the unmeasured Pinul Alb envelope is cleared, below path height',()=>{
    const b=gameRecord('w39348475'),mb=new MeshBuilder();
    assert.ok(!WALL_TONES[b.sourceId]);
    for(const change of [{ring:b.ring.slice().reverse()},{minH:1},{material:'stone'},{sourceColour:'#123456'},
        {levels:1},{h:12.6},{type:'garage'},{name:'Villa'},{flags:17},{assembly:true},{skip:true}])
        assert.equal(pinulAlbPlot(mb,{...b,...change}),false);
    assert.equal(pinulAlbPlot(mb,b,{'building:levels':'4'}),false);
    assert.equal(mb.ic,0);
    const before=structuredClone(b);
    assert.equal(pinulAlbPlot(mb,b),true);
    assert.deepEqual(b,before);
    assert.ok(mb.ic&&mb.ic/3<=320);
    for(let i=0;i<mb.vc*3;i+=3)assert.ok(mb.p[i+1]<.08 && mb.n[i+1]===1);
});
