import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { MeshBuilder } from '../src/geobuild.js';
import { undelta } from '../src/world-shared.js';
import { pointInPolygon } from '../src/util.js';
import { collideBuildings } from '../src/world-collide.js';
import { coverPiperaCourts, emitPiperaClub, pitchCrown, pitchPosts, tennisNet, dressPitchRoof } from '../src/pipera-sports.js';

const data = readDistrictData(new URL('../data/bucharest-pipera.bin.gz',import.meta.url));
function record(sourceId,change={}) {
    const i=data.buildingIds.indexOf(sourceId), row=data.buildings[i];
    const b={i,sourceId,type:data.strings[data.buildingInfo[i*5]]||'',ring:data.buildingFootprints[i],
        h:row[1]/10,minH:data.buildingDimensions?.[i]?.[1]??row[2]/10,levels:row[6],flags:row[5],
        canopy:data.buildingCanopies[i],roofProfile:data.buildingRoofProfiles[i],heightSourceCode:data.buildingInfo[i*5+4],...change};
    applyBuildingReview({key:'bucharest-pipera',bRecs:[b],buildingSourceTags:data.buildingSourceTags});
    return b;
}
function corners({x,z,hw,hd,angle}) {
    const c=Math.cos(angle),s=Math.sin(angle);
    return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*hw*c+v*hd*s,z+v*hd*c-u*hw*s]);
}
const cell = () => ({solid:new MeshBuilder(),detail:new MeshBuilder(),roof:new MeshBuilder()});
const mid=(a,b)=>a.map((x,i)=>(x+b[i])/2);
const finite = m => assert.ok(m.p.subarray(0,m.vc*3).every(Number.isFinite));

test('Pipera club uses the surveyed plans only, with an open centre under the bleachers',()=>{
    for (const id of ['w1284446101','w1284446104','w1284446110','w885503364']) {
        const b=record(id), c=cell(), collision=[], copy=structuredClone(b.ring);
        assert.equal(emitPiperaClub(b,c,collision,corners),true,id);
        assert.deepEqual(copy,b.ring);
        assert.ok(c.solid.ic>0 && c.solid.ic/3<1850 && (c.solid.ic+c.detail.ic)/3<12100);
        finite(c.solid); finite(c.detail);
        assert.ok(collision.every(o=>o.sourceId===id && o.h<=b.h && o.poly.length===4));
        const [x,z]=mid(copy[0],copy[2]);
        if (id==='w1284446104') {
            const across=mid(copy[1],copy[2]), west=mid(copy[0],copy[3]);
            for(let j=0;j<=10;j++) {
                const [a,d]=west.map((v,k)=>v+(across[k]-v)*j/10);
                assert.equal(collideBuildings(collision,a,d,.35,.16,1.8),null);
            }
            assert.ok(collideBuildings(collision,x,z+5,.35,.16,1.8));
        }
        if (id==='w1284446110') assert.equal(collision.length,0);
        if (id==='w885503364') {
            assert.equal(collision[0].poly,b.ring);
            assert.ok(collision[0].roofHeightAt(x,z)>10.76);
            assert.ok(collision[0].roofHeightAt(...copy[0])<3.11);
        }
        assert.equal(emitPiperaClub(record(id,{heightSourceCode:0})),false);
        for (const diff of [{ring:copy.slice().reverse()},{sourceColour:'#000000'},{levels:1},
            {passages:[{}]},{holes:[[]]},{sourceSurface:{}},{roofProfile:{...b.roofProfile,raw:{'roof:shape':'flat'}}}])
            assert.equal(emitPiperaClub({...b,...diff}),false);
    }
});

test('Both OSM football roofs retain their clearance, supports and an array on the south slope',()=>{
    for (const id of ['w885503358','w885503359']) {
        const b=record(id), c=cell();
        assert.equal(b.minH,4.15);
        assert.equal(b.roofProfile.shape,'gabled');
        assert.equal(b.roofProfile.eavesM,5.3);
        assert.equal(pitchPosts(b).length,18);
        assert.ok(pitchPosts(b).every(([x,z])=>pointInPolygon(x,z,b.ring)));
        assert.equal(pitchPosts({...b,minH:3.7}),undefined);
        dressPitchRoof(b,c,()=>6);
        assert.equal(c.roof.ic/6,136);
        finite(c.roof);
    }
    assert.ok(pitchCrown(-1005.9,305.4,37));
    assert.ok(!pitchCrown(-1005.9,305.4,5));
    assert.ok(!pitchCrown(-1005.8,305.4,37));
});

test('Each removable cover needs its complete group of adjacent clay courts and free ground',()=>{
    const areas=data.areas.map((row,i)=>({sourceId:data.areaSourceIds[i],
        kind:data.areaKinds[row[0]],outer:undelta(row[2],0)})).filter(a=>/^w885503(36[6-9]|370)$/.test(a.sourceId));
    const c=cell(), original=structuredClone(areas);
    function plan(changes={}) {
        const sportsColl=[],lmGrounds=[];
        coverPiperaCourts({areas,cellOf:()=>c,sportsColl,lmGrounds,buildingAt:()=>null,onRibbon:()=>null,...changes});
        assert.equal(lmGrounds.length,sportsColl.length);
        return sportsColl;
    }
    const roofs=plan();
    assert.equal(roofs.length,2);
    assert.deepEqual(areas,original);
    for(const roof of roofs) {
        assert.ok(roof.roofHeightAt(roof.x,roof.z) > 13.4);
        assert.ok(roof.roofHeightAt(...roof.poly[1]) < 3.11);
        assert.ok(roof.poly.every(pt=>areas.some(a=>a.outer.includes(pt))));
    }
    assert.equal(plan({areas:areas.slice(1)}).length,1);
    assert.equal(plan({buildingAt:()=>({})}).length,0);
    assert.equal(plan({onRibbon:()=>true}).length,0);
    finite(c.solid);finite(c.detail);
    const net=new MeshBuilder();
    tennisNet(net,1,1,13,1,.1,[0,0,0],[1,1,1]);
    assert.ok(net.ic/3<260 && net.ic>30);
    finite(net);
});
