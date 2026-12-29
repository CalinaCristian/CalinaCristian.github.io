import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { MeshBuilder } from '../src/geobuild.js';
import { emitBasarabWash } from '../src/basarab-wash.js';
import { collideBuildings } from '../src/world-collide.js';

test('Basarab has two open entrances with a real lintel and a solid centre post',()=>{
    const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
    const sourceId='w803126217', i=data.buildingIds.indexOf(sourceId);
    const b={sourceId,i,ring:data.buildingFootprints[i],holes:data.buildingHoleFootprints[i],
        minH:data.buildings[i][2]/10,roofProfile:data.buildingRoofProfiles[i],heightSourceCode:data.buildingInfo[i*5+4]};
    applyBuildingReview({key:'bucharest-grozavesti',bRecs:[b]});
    const mb=new MeshBuilder(), boxes=[],clear=[];
    const rect=box=>{
        const c=Math.cos(box.angle),s=Math.sin(box.angle);
        return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
            [box.x+u*box.hw*c+v*box.hd*s,box.z+v*box.hd*c-u*box.hw*s]);
    };
    assert.equal(emitBasarabWash(b,mb,boxes,rect,clear),true);
    assert.ok(mb.ic>0 && mb.ic/3<1400);
    assert.ok(mb.p.subarray(0,mb.vc*3).every(Number.isFinite));
    assert.equal(clear.length,1);
    assert.equal(clear[0].inferredOnly,true);
    const [a,,,p]=b.ring,L=Math.hypot(p[0]-a[0],p[1]-a[1]);
    const ux=(p[0]-a[0])/L,uz=(p[1]-a[1])/L;
    // Include the trunk on the right side of the approach. The vehicle
    // needs to approach that bay a little closer to the centre column.
    const trees=data.trees, t=trees.findIndex((x,i)=>i%3===0 && x===7939 && trees[i+1]===-10826);
    assert.ok(t>=0);
    const yard=[...boxes,{x:trees[t]/10,z:trees[t+1]/10,prop:true,hw:.53,r:.53}];
    const hit=(u,v,height=1.85)=>collideBuildings(yard,
        a[0]+ux*(u+L/2)-uz*v,a[1]+uz*(u+L/2)+ux*v,1.05,.24,height);
    assert.ok(hit(-2.35,-3.74),'the mapped tree must remain an obstacle');
    for (const u of [-1.24,2.3]) {
        for(let v=-7.85;v<6.05;v+=.05) assert.equal(hit(u,v),null);
        assert.ok(hit(u,6.3),'back wall');
        assert.ok(hit(u,0,3.1),'overheight vehicle');
    }
    assert.ok(hit(0,0),'central post');
    assert.ok(hit(4.3,2),'side wall');
    const ix=mb.ic;
    for(const change of [{reviewedHeight:false},{minH:1},{holes:[[]]},{passages:[{}]},
        {sourceId:'w803126218'},{ring:b.ring.slice().reverse()},{h:4.6}]) {
        assert.equal(emitBasarabWash({...b,...change},mb,boxes,rect,clear),false);
    }
    assert.equal(mb.ic,ix);
    assert.equal(clear.length,1);
});
