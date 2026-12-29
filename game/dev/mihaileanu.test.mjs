import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { emitMihaileanu } from '../src/joined-corners.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';

const key='bucharest-unirii', sourceId='w1072964814';
const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
const i=data.buildingIds.indexOf(sourceId), raw=data.buildings[i], roofProfile=data.buildingRoofProfiles[i];
const b={i,sourceId,roofProfile,h:roofProfile.totalM,ring:structuredClone(data.buildingFootprints[i]),
    holes:data.buildingHoleFootprints[i]||[],minH:raw[2]/10,flags:raw[5],levels:raw[6],
    heightSourceCode:data.buildingInfo[i*5+4]};
applyBuildingReview({key,bRecs:[b]});
const wall=rgb('#c7c0b7');

test('11A covers the street edge and gate return only, retaining the 9 m roof and OSM boundary',()=>{
    const solid=new MeshBuilder(true), detail=new MeshBuilder();
    assert.deepEqual(b.ring.map((_,k)=>emitMihaileanu(b,k,solid,detail,wall)),
        [false,true,true,false,false,false,false,false]);
    assert.deepEqual(b.ring,data.buildingFootprints[i]);
    assert.equal(b.roofProfile.totalM,9);
    assert.equal(b.levels,2);
    assert.ok((solid.ic+detail.ic)/3<2200);
    for (const m of [solid,detail]) {
        assert.ok(m.p.subarray(0,m.vc*3).every(Number.isFinite));
        for (let j=1;j<m.vc*3;j+=3) assert.ok(m.p[j]>=.17 && m.p[j]<=9.001);
    }
});

test('the concrete return closes above and below, clear of street-level movement',()=>{
    const solid=new MeshBuilder(), detail=new MeshBuilder();
    assert.ok(emitMihaileanu(b,1,solid,detail,wall));
    const [[x,z],[x1,z1]]=b.ring.slice(1,3), length=Math.hypot(x1-x,z1-z);
    const u=(x1-x)/length, v=(z1-z)/length;
    const top=new Set(), underside=new Set();
    for (const m of [solid,detail]) for (let j=0;j<m.vc*3;j+=3) {
        const dx=m.p[j]-x1, dz=m.p[j+2]-z1, y=m.p[j+1], side=dx*u+dz*v, depth=dz*u-dx*v;
        if (side>.24 || depth>.24) assert.ok(y>=4 && depth<1.31 && side<.65);
        if (m!==solid || side<.1 || Math.abs(m.n[j+1])<.99) continue;
        assert.ok(Math.abs(Math.hypot(side,depth-.64)-.64)<.002);
        (m.n[j+1]>0 ? top : underside).add(depth.toFixed(3));
    }
    assert.ok(top.size>=10);
    assert.deepEqual(underside,top);
});

test('11A refuses changed footprints, other source data and open passages',()=>{
    const m=new MeshBuilder();
    for (const change of [{sourceId:'w418249659'},{ring:b.ring.toReversed()},{h:7},{levels:3},
        {sourceColour:'#fff'},{reviewedHeight:false},{minH:2},{passages:[{}]},{overlapCut:true},
        {roofProfile:{...b.roofProfile,shape:'hipped'}}])
        assert.equal(emitMihaileanu({...b,...change},1,m,m,wall),false);
    assert.ok(m.empty);
});
