import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { emitChileHomes } from '../src/chile-six.js';

const six='w1100942488',eight='w1100942487';
for(const scene of ['romana','floreasca']){
    const key='bucharest-'+scene;
    const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    for(const id of [six,eight])test(scene+' Chile '+(id===six?'6 screen and raised roof':'8 low west wall')+' on the surveyed outline',()=>{
        const i=data.buildingIds.indexOf(id),row=data.buildings[i],p=data.buildingRoofProfiles[i];
        const b={i,sourceId:id,ring:data.buildingFootprints[i],levels:row[6],minH:row[2]/10,flags:row[5],
            heightSourceCode:data.buildingInfo[5*i+4],roofProfile:p,h:p.totalM,holes:data.buildingHoleFootprints[i]||[]};
        const tone=WALL_TONES[id],cell={solid:new MeshBuilder(),roof:new MeshBuilder()},collision=[];
        applyBuildingReview({key,bRecs:[b]});
        assert.deepEqual([b.h,b.levels,tone],id===six?[8.1,2,'#e5e1df']:[4.45,1,'#a48477']);
        const count=emitChileHomes(b,cell,collision,tone,data.buildingSourceTags?.[id]);
        assert.ok(count>0&&count<(id===six?3000:750),count);
        assert.equal(collision.length,1);
        assert.deepEqual(collision[0].poly,b.ring);
        for(const m of Object.values(cell))for(let j=0;j<m.vc;j++){
            assert.ok(m.p.subarray(3*j,3*j+3).every(Number.isFinite));
            assert.ok(Math.abs(Math.hypot(...m.n.subarray(j*3,j*3+3))-1)<.001);
        }
        const roof=cell.roof;
        let area=0;
        for(let j=0;j<roof.vc;j+=3){
            const v=[0,1,2].map(k=>Array.from(roof.p.subarray((j+k)*3,(j+k+1)*3)));
            const [x,y,z]=[0,1,2].map(k=>v.reduce((s,q)=>s+q[k]/3,0));
            assert.ok(Math.abs(collision[0].roofHeightAt(x,z)-y)<.001);
            const [a,b,c]=v;area+=Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))/2;
        }
        const total=Math.abs(b.ring.reduce((s,[x,z],j)=>{
            const [u,v]=b.ring[(j+1)%b.ring.length];return s+x*v-z*u;
        },0)/2);
        assert.ok(Math.abs(area-total)<.004);
        const m=cell.solid,mesh=new Mesh(m.build(),new MeshBasicMaterial());
        function ray(k,d,y){
            const [x,z]=b.ring[k],[u,v]=b.ring[(k+1)%b.ring.length];
            const w=Math.hypot(u-x,v-z),ux=(u-x)/w,uz=(v-z)/w;
            const cast=new Raycaster(new Vector3(x+ux*d-uz*2,y,z+uz*d+ux*2),new Vector3(uz,0,-ux));
            const hit=cast.intersectObject(mesh)[0];
            assert.ok(hit,'hole at '+k+', '+d+', '+y);
            return {depth:2-hit.distance,colour:[...m.c.subarray(hit.face.a*3,hit.face.a*3+3)]};
        }
        if(id===six){
            for(let d=.075;d<10.39;d+=.241)for(let y=.18;y<5.54;y+=.26)ray(3,d,y);
            assert.ok(ray(3,7.68,5.16).depth<-.72);
            assert.ok(ray(3,6.33,1.92).depth<-.09);
            assert.ok(ray(2,4,2).depth<-.09);
            assert.ok(ray(3,.92,1.22).depth>.092);
            const strip=Array.from({length:60},(_,i)=>ray(3,1.42+i*.022,2.383).depth);
            assert.ok(Math.min(...strip)<-.11&&Math.max(...strip)>.105);
        }else{
            assert.deepEqual(ray(0,5,2.67).colour,rgb(tone));
            assert.notDeepEqual(ray(0,5,1.83).colour,rgb(tone));
            assert.notDeepEqual(ray(5,1,2.67).colour,rgb(tone));
        }
        mesh.geometry.dispose();mesh.material.dispose();
        for(const change of [{sourceColour:'#555555'},{sourceRoofColour:'#111111'},{heightSourceCode:0},
            {assembly:true},{levels:9},{passages:[{}]},{h:15},{ring:b.ring.slice().reverse()}])
            assert.equal(emitChileHomes({...b,...change},{},[],tone),0);
        assert.equal(emitChileHomes(b,{},[],tone,{'building:levels':'4'}),0);
        assert.equal(emitChileHomes(b,{},[],tone,{'roof:shape':'flat'}),0);
    });
}
