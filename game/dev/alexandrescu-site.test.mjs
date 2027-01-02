import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { pointInPolygon } from '../src/util.js';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { alexandrescuSite, drawAlexandrescuSite } from '../src/alexandrescu-site.js';
import { emitAlexandrescuCourt } from '../src/alexandrescu-east.js';

const area=p=>Math.abs(p.reduce((s,[x,z],j)=>{
    const [u,v]=p[(j+1)%p.length];return s+x*v-z*u;
},0)/2);
const pair=['w231445031','w559463174'],target=['w1449310924','w1449310925','w1449310926'];
function checkMesh(m){
    for(let i=0;i<m.vc;i++){
        assert.ok(m.p.subarray(3*i,3*i+3).every(Number.isFinite));
        assert.ok(Math.abs(Math.hypot(...m.n.subarray(i*3,i*3+3))-1)<.001);
    }
}
for(const scene of ['romana','floreasca']){
    const key='bucharest-'+scene;
    const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    const records=data.buildingIds.map((sourceId,i)=>({
        sourceId,i,ring:data.buildingFootprints[i],h:data.buildings[i][1]/10,
        type:[...pair,'w472067728'].includes(sourceId)?'hospital':'',
        heightSourceCode:data.buildingInfo[i*5+4],levels:data.buildings[i][6],flags:data.buildings[i][5],
        roofProfile:data.buildingRoofProfiles[i],minH:data.buildings[i][2]/10,
        holes:data.buildingHoleFootprints[i]||[]
    }));
    const row=id=>records.find(b=>b.sourceId===id);
    const site=alexandrescuSite(records,data,scene,()=>false);
    test(scene+' replaces only two former pavilions and preserves the packed access graph',()=>{
        assert.deepEqual([...site.replaced].map(b=>b.sourceId),pair);
        assert.deepEqual(pair.map(id=>row(id).levels),[1,6]);
        assert.equal(site.drive,scene==='romana');
        const mb=new MeshBuilder(),collision=[];
        const count=drawAlexandrescuSite(mb,site,collision);
        assert.ok(count>0&&count<12500);
        checkMesh(mb);
        assert.ok(Math.abs(collision.slice(0,-2).reduce((s,c)=>s+area(c.poly),0)-2400)<18);
        const mesh=new Mesh(mb.build(),new MeshBasicMaterial());
        const drive=Object.values(data.roadSourceGeometry).find(r=>r.sourceId==='w813353249');
        if(drive){
            const [[x,z],[u,v]]=drive.projected;
            const len=Math.hypot(u-x,v-z),nx=(z-v)/len,nz=(u-x)/len;
            for(let i=0;i<=20;i++)for(const s of [-1.5,0,1.5]){
                const a=x+(u-x)*i/20+nx*s,b=z+(v-z)*i/20+nz*s;
                for(const c of collision)if(pointInPolygon(a,b,c.poly))assert.ok(c.minH>=4.4);
            }
            for(const s of [-1.5,0,1.5])for(const y of [.35,2.1,4.37]){
                const ray=new Raycaster(new Vector3(x+nx*s,y,z+nz*s),new Vector3(nz,0,-nx),0,len);
                assert.equal(ray.intersectObject(mesh).length,0);
            }
        }else{
            const [x,z]=site.pt(1,22);
            assert.ok(collision.some(c=>!c.minH&&pointInPolygon(x,z,c.poly)));
        }
    });
    test(scene+' does not override changed source geometry, updated survey tags, neighbouring construction or roads',()=>{
        const reject=(rows,source=data,ribbon=()=>false)=>assert.equal(alexandrescuSite(rows,source,scene,ribbon),null);
        for(const id of [...pair,'w472067728']){
            const b=row(id),ring=structuredClone(b.ring);ring[2][0]+=.15;
            for(const patch of [{ring},{skip:true},{h:b.h+1},{sourceColour:'#222222'},{minH:2}]){
                reject(records.map(r=>r===b?{...b,...patch}:r));
            }
            reject(records,{...data,buildingSourceTags:{[id]:{height:'15'}}});
        }
        reject([...records,{ring:site.colliders[0].poly}]);
        reject(records,data,()=>true);
    });
    test(scene+' keeps the surveyed height on the stepped east building and isolates the small grey bay',()=>{
        const houses=target.map(id=>structuredClone(row(id)));
        applyBuildingReview({key,bRecs:houses});
        assert.deepEqual(houses.map(b=>[b.h,b.levels,b.roofProfile.shape]),[[6.5,2,'flat'],[13,4,'flat'],[8.1,2,'hipped']]);
        for(const b of houses){
            const solid=new MeshBuilder(),roof=new MeshBuilder(),collision=[];
            const tone=WALL_TONES[b.sourceId];
            assert.ok(emitAlexandrescuCourt(b,{solid,roof},collision,tone)>0);
            checkMesh(solid);checkMesh(roof);
            assert.ok(Math.abs(collision.reduce((s,c)=>s+area(c.poly),0)-area(b.ring))<.001);
            for(let i=0;i<roof.ic;i+=3){
                const p=[...roof.i.subarray(i,i+3)].map(j=>roof.p.subarray(3*j,3*j+3));
                const [x,y,z]=[0,1,2].map(k=>p.reduce((s,q)=>s+q[k]/3,0));
                const c=collision.filter(o=>pointInPolygon(x,z,o.poly));
                assert.equal(c.length,1);
                assert.ok(Math.abs(c[0].roofHeightAt(x,z)-y)<.001);
            }
            if(b.sourceId===target[0]){
                assert.equal(tone,'#8e9691');
                const m=new Mesh(solid.build(),new MeshBasicMaterial());
                for(const [i,c] of collision.entries()){
                    const [a,d]=c.poly,[dx,dz]=[d[0]-a[0],d[1]-a[1]],len=Math.hypot(dx,dz);
                    const ray=new Raycaster(new Vector3(a[0]+(.59*dx-2*dz)/len,2,a[1]+(.59*dz+2*dx)/len),
                        new Vector3(dz/len,0,-dx/len));
                    const hit=ray.intersectObject(m)[0];assert.ok(hit);
                    const j=hit.face.a*3;
                    assert.deepEqual([...solid.c.subarray(j,j+3)],rgb(i===0?'#baa992':tone));
                }
            }
            assert.equal(emitAlexandrescuCourt({...b,sourceColour:'#cccccc'},{},[],tone),0);
            assert.equal(emitAlexandrescuCourt(b,{},[],tone,{'roof:shape':'flat'}),0);
            const ring=structuredClone(b.ring);ring[0][0]+=.2;
            assert.equal(emitAlexandrescuCourt({...b,ring},{},[],tone),0);
        }
    });
}
