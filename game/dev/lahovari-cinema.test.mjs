import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { MeshBuilder,rgb } from '../src/geobuild.js';
import { cinemaCrown,cinemaDeck,lahovariWall,lahovariPlan,lahovariTone } from '../src/lahovari-cinema.js';

const key='bucharest-romana';
const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
function gameRecord(sourceId,tags={}) {
    const i=data.buildingIds.indexOf(sourceId), r=data.buildings[i], roofProfile=data.buildingRoofProfiles[i];
    const b={i,sourceId,ring:data.buildingFootprints[i],h:roofProfile.totalM,roofProfile,flags:r[5],
        levels:r[6],heightSourceCode:data.buildingInfo[i*5+4],style:data.styles[r[0]]};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:tags}});
    return b;
}

const sourceIds=['w283091500','w283091282','w283091382','w283091420','w781198789'];
const buildings=sourceIds.map(id=>gameRecord(id));

test('cinema requires all five original rings, open ground and road clearance',()=>{
    const plan=(b=buildings,t=WALL_TONES,tags=data.buildingSourceTags,road=()=>false)=>lahovariPlan(b,t,tags,road);
    assert.deepEqual(plan(),new Set(buildings));
    assert.ok(!plan(buildings.slice(0,-1)));
    assert.ok(!plan(buildings,{[sourceIds[0]]:'#ffffff'}));
    for(const b of buildings){
        for(const change of [{sourceColour:'#fff'},{sourceRoofColour:'#fcf'},{sourceSurface:{}},{material:'brick'},
            {minH:1},{h:b.h+.01},{levels:4},{heightSourceCode:1},{ring:b.ring.slice().reverse()},{skip:true},
            {assembly:true},{holes:[b.ring]},{passages:[{}]},{overlapCut:true}]){
            assert.ok(!plan(buildings.map(o=>o===b?{...o,...change}:o)));
        }
        for(const k of ['building:levels','roof:shape','building:colour','roof:colour','height'])
            assert.ok(!plan(buildings,WALL_TONES,{[b.sourceId]:{[k]:'new'}}));
    }
    assert.ok(!plan([...buildings,{sourceId:'new',ring:[[624,346],[625,346],[625,347],[624,347]]}]));
    assert.ok(!plan(buildings,WALL_TONES,{},(x,z,r)=>Math.hypot(x-624,z-345)<r));
});

test('only the documented rear walls replace stock openings',()=>{
    const edges=[[2],[5],[0,1,14],[11,12],[12]];
    let total=0;
    for(const [j,b] of buildings.entries()){
        const mask=lahovariTone(b.sourceId);
        assert.equal(mask,j<2);
        for(let k=0;k<b.ring.length;k++){
            const m=new MeshBuilder(),tone=WALL_TONES[b.sourceId];
            assert.equal(lahovariWall(m,b,k,.18,b.roofProfile.eavesM,tone),edges[j].includes(k));
            if(!edges[j].includes(k)){assert.equal(m.ic,0);continue}
            total+=m.ic/3;
            const [x,z]=b.ring[k],[u,v]=b.ring[(k+1)%b.ring.length],len=Math.hypot(u-x,v-z);
            let matches=0;
            for(let i=0;i<m.vc*3;i+=3){
                const p=m.p.subarray(i,i+3);
                assert.ok(p.every(Number.isFinite));
                assert.ok(Math.abs(Math.hypot(...m.n.subarray(i,i+3))-1)<.001);
                if(mask && rgb(tone).every((c,j)=>m.c[i+j]===c)){
                    matches++;
                    const d=Math.abs((p[0]-x)*(v-z)-(p[2]-z)*(u-x))/len;
                    assert.ok(d<.58);
                }
            }
            if(mask)assert.ok(matches>=4);
        }
    }
    assert.ok(total>0 && total<920,total+' courtyard triangles');
});

test('the merged installation fits beside the private alley with a collider per group',()=>{
    const props=[],treeClear=[],m=new MeshBuilder(),n=cinemaDeck(m,props,treeClear);
    assert.ok(n===m.ic/3 && n<4200,n+' deck triangles');
    for(let i=0;i<m.vc*3;i+=3){
        const [x,y,z]=m.p.subarray(i,i+3);
        assert.ok(x>617.95 && x<630.26 && z>=333.2 && z<350.33 && y>=.06 && y<=6.4);
        assert.ok(Math.abs(Math.hypot(...m.n.subarray(i,i+3))-1)<.001);
    }
    assert.equal(props.length,17);
    assert.equal(props.filter(p=>p.kind==='cinema-table').length,12);
    for(const p of props){
        assert.ok(p.prop && p.h>0 && p.r===Math.hypot(p.hw,p.hd));
        assert.ok(p.x-p.hw>=617.95 && p.x+p.hw<630.26 && p.z-p.hd>333.2 && p.z+p.hd<=350.33);
    }
    assert.ok(treeClear.every(p=>p.inferredOnly));
    const suppressed=[];
    for(let i=0;i<data.trees.length;i+=3){
        const [x,z,t]=data.trees.slice(i,i+3);
        const [taxon,circ,leaf]=data.treeInfo.slice(i,i+3);
        if(cinemaCrown(x/10,z/10,t,data.treeCrownRadii[i/3],taxon>=0,circ,leaf))suppressed.push([x,z]);
    }
    assert.deepEqual(suppressed,[[6236,3465]]);
    assert.equal(cinemaCrown(623.6,346.5,178,28,'Tilia',0,37),false);
    assert.equal(cinemaCrown(623.6,346.5,178,28,'',0,5),false);
});
