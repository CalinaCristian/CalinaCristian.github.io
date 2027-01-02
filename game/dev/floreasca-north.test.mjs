import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { floreascaNorthWall } from '../src/floreasca-north.js';

const key='bucharest-floreasca', data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
function packed(sourceId){
    const i=data.buildingIds.indexOf(sourceId), r=data.buildings[i], p=data.buildingRoofProfiles[i];
    return {sourceId,ring:data.buildingFootprints[i],minH:r[2]/10,levels:r[6],flags:r[5],
        roofProfile:p,h:p.totalM,heightSourceCode:data.buildingInfo[i*5+4]};
}

for(const [id,h,eaves,levels,edges] of [
    ['w545983791',13.2,13.2,4,[0,2,3]],['w545983806',12.95,12.95,4,[0,1,2,3]],
    ['w545983794',7.85,7.85,2,[3]],['w545983799',5.35,4.15,1,[3]]
]){
    const col=rgb(WALL_TONES[id]);
    const draw=(mb,b,k=3)=>floreascaNorthWall(mb,b,k,col,.18,b.roofProfile.eavesM);
    test(id+' leaves measured heights and newer footprints alone',()=>{
        for(const keyName of ['height','roof:shape','building:levels']){
            const b=packed(id), original=structuredClone(b);
            const report=applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[id]:{[keyName]:'1'}}});
            assert.ok(report.osmKept.includes(id));
            assert.deepEqual(b,original);
        }
        const b=packed(id),mb=new MeshBuilder();
        applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
        const moved=structuredClone(b.ring);
        moved[1][0]+=.05;
        for(const edits of [{ring:moved},{sourceColour:'#ddd'},{assembly:{}},{passages:[{}]},
            {overlapCut:true},{minH:2},{reviewedHeight:false},{roofProfile:{eavesM:eaves+1}}])
            assert.equal(draw(mb,{...b,...edits}),false);
        assert.equal(mb.ic,0);
    });
    test(id+' spans the full mapped face, with closed reveals and intact roof',t=>{
        const b=packed(id);
        applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
        assert.deepEqual([b.h,b.roofProfile.eavesM,b.levels],[h,eaves,levels]);
        assert.ok(validRoofProfile(b.roofProfile,h));
        const mb=new MeshBuilder();
        for(const k of [0,1,2,3])assert.equal(draw(mb,b,k),edges.includes(k));
        assert.ok(mb.ic/3<500);
        for(let i=0;i<mb.vc*3;i+=3){
            assert.ok(Math.abs(Math.hypot(...mb.n.subarray(i,i+3))-1)<.0001);
            assert.ok(mb.p[i+1]>=.1799 && mb.p[i+1]<=eaves+.0001);
        }
        const mesh=new Mesh(mb.build(),new MeshBasicMaterial());
        t.after(()=>{mesh.geometry.dispose();mesh.material.dispose();});
        const [x,z]=b.ring[3],dx=b.ring[0][0]-x,dz=b.ring[0][1]-z,L=Math.hypot(dx,dz);
        const u=dx/L,v=dz/L;
        function depth(a,y){
            const ray=new Raycaster(new Vector3(x+u*a-v*2,y,z+v*a+u*2),new Vector3(v,0,-u));
            const hit=ray.intersectObject(mesh)[0];
            assert.ok(hit,'Missing face at '+a+' / '+y);
            return 2-hit.distance;
        }
        for(let a=.044;a<L;a+=.232)for(let y=.218;y<eaves;y+=.271)depth(a,y);
        if(id==='w545983791'){
            assert.ok(depth(1.31,1.21)<-.25);
            assert.ok(depth(4.12,11.31)<-.92);
            assert.ok(depth(5.61,3.21)>.5);
        }else if(id==='w545983806'){
            assert.ok(depth(2.3,4.77)>.43 && depth(.214,4.77)<.11);
            assert.ok(depth(6.2,10.41)>.47 && depth(6.2,1.68)<-.18);
        }else if(id==='w545983799'){
            assert.ok(depth(1.08,2.43)<-.14);
            assert.ok(depth(4.062,3.012)>.14);
        }else{
            assert.ok(depth(1.06,1.49)<-.37 && depth(4.15,5.38)<-.17);
        }
    });
}
