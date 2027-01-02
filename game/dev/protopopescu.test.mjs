import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { MeshBuilder,rgb } from '../src/geobuild.js';
import { protopopescuHouse,protopopescuSite } from '../src/protopopescu.js';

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
    ['w39349710',14.5,'#e3e3df',3],
    ['w533350832',11.2538,'#d7dbd1',2],
    ['w533350847',14.5,'#6482a6',3]
];
for (const [id,h,tone,k] of sites)test(id+' keeps the source height and uses the matched exterior',()=>{
    const b=gameRecord(id),mb=new MeshBuilder(),colour=rgb(tone);
    assert.equal(WALL_TONES[id],tone);
    assert.equal(b.roofProfile.shape,'flat');
    assert.equal(protopopescuSite(id),true);
    assert.equal(protopopescuSite('w39349711'),false);
    const emit=(rec,base=.18)=>protopopescuHouse(mb,rec,tone,base);
    for(const change of [{sourceId:'w39349711'},{ring:b.ring.slice().reverse()},{h:h+.01},{holes:[b.ring]},
        {material:'glass'},{sourceColour:'#ffccff'},{sourceRoofColour:'#aaaaaa'},{assembly:true},{overlapCut:true},
        {passages:[{}]},{minH:1.2},{roofProfile:{...b.roofProfile,heightSource:'OSM height'}}])
        assert.equal(emit({...b,...change}),null);
    if(id==='w533350847'){
        assert.equal(b.levels,5);
        assert.equal(b.heightSourceCode,0);
        assert.equal(emit({...b,levels:6}),null);
    } else {
        assert.equal(emit({...b,heightSourceCode:0}),null);
    }
    if(id==='w533350832')assert.equal(emit(gameRecord(id,{'roof:shape':'hipped'})),null);
    assert.equal(emit(b,.45),null);
    assert.equal(mb.ic,0);

    // Exercise the rounded record passed by the live game, and the unrounded
    // value produced by the reader. The latter differs by 22 micrometres.
    assert.equal(+b.h.toFixed(4),h);
    assert.ok(protopopescuHouse(new MeshBuilder(),b,tone,.18));
    const roof=emit({...b,h});
    assert.ok(roof && mb.ic>0 && mb.ic/3<900);
    let matches=0;
    const [x,z]=b.ring[k],[u,v]=b.ring[(k+1)%b.ring.length],L=Math.hypot(u-x,v-z);
    for(let i=0;i<mb.vc*3;i+=3) {
        const p=mb.p.subarray(i,i+3);
        assert.ok(p.every(Number.isFinite) && p[1]>=.178 && p[1]<=h+.003);
        assert.ok(Math.abs(Math.hypot(...mb.n.subarray(i,i+3))-1)<.001);
        if(colour.every((c,j)=>mb.c[i+j]===c)){
            matches++;
            const d=Math.abs((p[0]-x)*(v-z)-(p[2]-z)*(u-x))/L;
            if(id==='w39349710')assert.ok(d<1.19 && p[1]<14.501);
            else assert.ok(d<.002 && p[1]>(id==='w533350832'?7.76:3.12));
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
    if(id==='w39349710') {
        assert.equal(roof.heightAt(-310,103),14.5);
        assert.equal(roof.heightAt(-310,110),11.63);
    }
});
