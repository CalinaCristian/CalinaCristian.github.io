import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { MeshBuilder,rgb } from '../src/geobuild.js';
import { andreescuHouse } from '../src/andreescu.js';

const key='bucharest-floreasca';
const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
function gameRecord(sourceId,tags={}) {
    const i=data.buildingIds.indexOf(sourceId), r=data.buildings[i], roofProfile=data.buildingRoofProfiles[i];
    const b={i,sourceId,ring:data.buildingFootprints[i],h:roofProfile.totalM,roofProfile,flags:r[5],
        levels:r[6],heightSourceCode:data.buildingInfo[i*5+4],style:data.styles[r[0]]};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:tags}});
    return b;
}
const addresses=[
    ['w547626913',10.35,2,'hipped','#b3a690'],
    ['w1068718910',7.78,2,'gabled','#bd8e69'],
    ['w547626908',16.95,5,'flat','#925f4f'],
    ['w1068718911',8.7,0,'flat','#e0e2de'],
    ['w373440256',11.7,3,'flat','#c98f6c']
];
for (const [id,h,levels,shape,tone] of addresses) test(id+' retains the mapped ring and matches the surveyed street face',()=>{
    const b=gameRecord(id),mb=new MeshBuilder(),col=rgb(tone);
    assert.deepEqual([b.h,b.levels,b.roofProfile.shape,WALL_TONES[id]],[h,levels,shape,tone]);
    const emit=rec=>andreescuHouse(mb,rec,col,.18);
    for (const change of [{sourceId:'w1068718935'},{sourceColour:'#fafffa'},{sourceRoofColour:'#775533'},
        {heightSourceCode:0},{ring:b.ring.slice().reverse()},{holes:[b.ring]},{passages:[{}]},
        {minH:1},{assembly:true},{overlapCut:true},{h:h+.2}])
        assert.equal(emit({...b,...change}),null);
    if(id!=='w1068718911' && id!=='w373440256') assert.equal(emit(gameRecord(id,{'roof:height':2})),null);
    assert.equal(mb.ic,0);
    const roof=emit(b);
    assert.ok(roof && mb.ic>0 && mb.ic/3<1600,mb.ic/3+' triangles');
    let observed=0;
    for(let i=0;i<mb.vc*3;i+=3) {
        const p=mb.p.subarray(i,i+3);
        assert.ok(p.every(Number.isFinite));
        assert.ok(p[1]<=h+.01 && p[1]>=0);
        assert.ok(Math.abs(Math.hypot(...mb.n.subarray(i,i+3))-1)<.001);
        if(col.every((v,k)=>mb.c[i+k]===v)) {
            if(id==='w547626908')assert.ok(p[1]>3.2 && p[1]<9.37);
            observed++;
        }
    }
    assert.ok(observed>=4);
    const area=Math.abs(b.ring.reduce((s,[x,z],i)=>{
        const [u,v]=b.ring[(i+1)%b.ring.length];return s+x*v-z*u;
    },0))/2;
    let projected=0;
    for(const [a,q,c]of roof.faces) {
        projected+=Math.abs((q[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(q[2]-a[2]))/2;
        const [x,y,z]=a.map((v,i)=>(v+q[i]+c[i])/3);
        assert.ok(Math.abs(roof.heightAt(x,z)-y)<.001);
    }
    assert.ok(Math.abs(projected-area)<.002,[area,projected].join(' vs '));
    if(id==='w547626908')assert.deepEqual([...new Set(roof.faces.flat().map(v=>v[1]))],[9.36,12.42,h]);
});
