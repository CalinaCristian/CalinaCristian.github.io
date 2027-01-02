import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { MeshBuilder,rgb } from '../src/geobuild.js';
import { antonacheHouse,antonacheLocalTone } from '../src/antonache.js';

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
    ['w1189550043',8.25,2,'gabled','#c79e6b',240],
    ['w1189550044',5.5,1,'hipped','#aa9986',340],
    ['w1068718909',7.65,2,'hipped','#cfae7e',440],
    ['w547626904',17.3,5,'gabled','#dcd3c6',800],
    ['w1068718939',15.7,5,'flat','#cfbf9a',2400],
    ['w245414382',17,5,'flat','#8296a3',4100]
];
for (const [id,h,levels,shape,tone,max] of addresses) test(id+' retains the mapped ring and matches the surveyed street face',()=>{
    const b=gameRecord(id),mb=new MeshBuilder(),col=rgb(tone);
    assert.deepEqual([b.h,b.levels,b.roofProfile.shape,WALL_TONES[id]],[h,levels,shape,tone]);
    const ground=id==='w245414382'?4.38:.18;
    const emit=rec=>antonacheHouse(mb,rec,rgb('#afa294'),tone,.18,ground>.18?ground:0);
    assert.equal(antonacheLocalTone(id),['w1068718909','w547626904','w245414382'].includes(id));
    for (const change of [{sourceId:'w1068718935'},{sourceColour:'#fafffa'},{sourceRoofColour:'#775533'},
        {heightSourceCode:0},{ring:b.ring.slice().reverse()},{holes:[b.ring]},{passages:[{}]},
        {minH:1},{material:'stone'},{reviewedHeight:false},{assembly:true},{overlapCut:true},{h:h+.2}])
        assert.equal(emit({...b,...change}),null);
    for(const tags of [{'roof:height':2},{'building:levels':'7'},{'height':23}])
        assert.equal(emit(gameRecord(id,tags)),null);
    assert.equal(mb.ic,0);
    const roof=emit(b);
    assert.ok(roof && mb.ic>0 && mb.ic/3<max,mb.ic/3+' triangles');
    let observed=0,buff=0;
    for(let i=0;i<mb.vc*3;i+=3) {
        const p=mb.p.subarray(i,i+3);
        assert.ok(p.every(Number.isFinite));
        assert.ok(p[1]<=h+.01 && p[1]>=ground-.001);
        assert.ok(Math.abs(Math.hypot(...mb.n.subarray(i,i+3))-1)<.001);
        if(rgb('#d6c3ab').every((v,k)=>mb.c[i+k]===v))buff++;
        if(col.every((v,k)=>mb.c[i+k]===v)) {
            // Paint only this elevation or part. Check in the actual packed frame.
            if(id==='w1068718909')assert.ok(p[0]<-336.77 && p[2]>584.35);
            if(id==='w547626904')assert.ok(p[0]>-345.19 && mb.n[i]>.98);
            if(id==='w245414382')assert.ok(p[0]>-297.93 && p[2]<531 && mb.n[i+2]<-.97);
            if(id==='w1189550043')assert.ok(p[1]<4.28);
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
    if(id==='w1189550043') {
        assert.ok(roof.heightAt(-329,546)<3.4);
        assert.ok(roof.heightAt(-341.4,546)>8.1);
    }
    if(id==='w547626904') {
        assert.ok(roof.wallColours.length>1);
        roof.wallColours.forEach((c,i)=>assert.equal(c===col,roof.wallNormals[i][0]>1));
    }
    if(id==='w245414382')assert.ok(buff>20,'warm residential wing remains distinct from the curtain wall');
});
