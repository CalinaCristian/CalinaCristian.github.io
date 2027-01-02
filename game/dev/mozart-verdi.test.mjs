import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { barbuWall, mozartStrip } from '../src/mozart-verdi.js';

const key='bucharest-floreasca';
const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
function packed(sourceId,tags={}) {
    const i=data.buildingIds.indexOf(sourceId),row=data.buildings[i],roofProfile=data.buildingRoofProfiles[i];
    const b={i,sourceId,ring:data.buildingFootprints[i],levels:row[6],minH:row[2]/10,flags:row[5],
        heightSourceCode:data.buildingInfo[5*i+4],roofProfile,h:roofProfile.totalM,holes:data.buildingHoleFootprints[i]||[]};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:tags}});
    assert.equal(b.h,roofProfile.totalM,'retain the original overall height');
    assert.ok(WALL_TONES[sourceId]);
    return b;
}

test('Mozart and Chopin, a narrow band cut into one south edge with continuous UVs',()=>{
    for(const [id,k,from,depth] of [['w39348395',0,.24,1.04],['w39348394',3,.6,.9]]) {
        const b=packed(id),mb=new MeshBuilder(),h=b.roofProfile.eavesM;
        const base=rgb('#a2a09a'),tone=WALL_TONES[id];
        const run=(o,j=k)=>mozartStrip(mb,o,j,base,tone,.18,h,7,11,1.5,3);
        for(const edit of [{sourceColour:'#000000'},{passages:[{}]},{ring:b.ring.slice().reverse()},{overlapCut:true}])
            assert.equal(run({...b,...edit}),false);
        b.ring.forEach((_,j)=>{if(j!==k)assert.equal(run(b,j),false)});
        assert.equal(mb.ic,0);
        assert.ok(run(b));
        assert.equal(mb.vc,17);
        assert.equal(mb.ic/3,12);
        const [x,z]=b.ring[k], [u,v]=b.ring[(k+1)%4];
        for(let j=0;j<mb.vc;j++){
            const [X,y,Z]=mb.p.subarray(3*j,3*j+3);
            const t=(X-x)/(u-x);
            assert.ok(Math.abs(z+t*(v-z)-Z)<.0001);
            assert.ok(Math.abs(mb.u[2*j]-7-t*4)<.0001);
            assert.ok(Math.abs(mb.u[2*j+1]-1.5*(y-.18)/(h-.18))<.0001);
            if(j>=8)assert.ok(t>=from-.001 && y>=h-depth-.001);
            const sample=j>=8 && t>from+.001 && y>h-depth+.001;
            assert.deepEqual(Array.from(mb.c.subarray(3*j,3*j+3)),sample?rgb(tone):base);
        }
    }
});

test('Verdi gable and courtyard roofs keep OSM measurements and existing total heights',()=>{
    for(const [id,shape] of [['w39349661','gabled'],['w245495539','hipped'],['w545174772','gabled'],
                           ['w39349662','gabled'],['w39349668','gabled']]) {
        const b=packed(id);
        assert.equal(b.roofProfile.shape,shape);
        if(id==='w39349661')assert.deepEqual([b.levels,b.roofProfile.riseM],[2,2.6]);
        if(id==='w545174772')assert.equal(b.levels,3);
        const tagged=packed(id,{'roof:height':1.8});
        if(['w245495539','w545174772','w39349662'].includes(id))
            assert.equal(tagged.roofProfile.shape,data.buildingRoofProfiles[tagged.i].shape);
    }
});

test('Only three scenery buildings receive relief on the reviewed edges, with bounded projections',()=>{
    for (const [id,edges] of [['w39349661',[0,1,2]],['w545174772',[1]],['w245495539',[1]]]){
        const b=packed(id),h=b.roofProfile.eavesM,wall=rgb(WALL_TONES[id]);
        const draw=(mb,o,k)=>barbuWall(mb,o,k,wall,.18,h);
        let triangles=0;
        for(const k of b.ring.keys()){
            const mb=new MeshBuilder();
            for (const change of [{minH:.1},{overlapCut:true},{ring:b.ring.slice().reverse()},{holes:[[]]},{passages:[{}]}])
                assert.equal(draw(mb,{...b,...change},k),false);
            assert.equal(mb.ic,0);
            assert.equal(draw(mb,b,k),edges.includes(k));
            if(!mb.ic)continue;
            const [x,z]=b.ring[k+1], [u,v]=b.ring[k],L=Math.hypot(u-x,v-z),a=(u-x)/L,c=(v-z)/L;
            for(let j=0;j<mb.vc;j++){
                const [X,y,Z]=mb.p.subarray(3*j,3*j+3),t=(X-x)*a+(Z-z)*c,d=(Z-z)*a-(X-x)*c;
                assert.ok(t>=-.03 && t<L+.03 && d>=-.03 && d<1.25 && y>.179 && y<=b.h+.001,[id,k,t,y,d].join(' '));
                assert.ok(Math.abs(Math.hypot(...mb.n.subarray(3*j,3*j+3))-1)<.001);
            }
            triangles+=mb.ic/3;
        }
        assert.ok(triangles>70&&triangles<1550,id+' '+triangles);
    }
});
