import assert from 'node:assert/strict';
import test from 'node:test';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { emitGaribaldi, garibaldiHouse } from '../src/garibaldi-houses.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { BufferGeometry, BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from '../vendor/three.module.min.js';

const key='bucharest-floreasca';
const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
const sites=['w39348377','w39348378','w39348381','w39348382','w39348383'];
function source(sourceId) {
    const i=data.buildingIds.indexOf(sourceId), row=data.buildings[i], roofProfile=data.buildingRoofProfiles[i];
    return {sourceId,i,ring:data.buildingFootprints[i],roofProfile,h:roofProfile.totalM,
        type:'apartments',flags:row[5],levels:row[6],heightSourceCode:data.buildingInfo[i*5+4]};
}

test('Garibaldi 24 gains the documented upper floor. The other four silhouettes keep their total heights',()=>{
    const blocks=sites.map(source);
    const audit=applyBuildingReview({key,bRecs:blocks});
    assert.deepEqual(new Set(audit.applied),new Set(sites));
    for(const b of blocks){
        const {roofProfile:p,sourceId:id}=b;
        assert.equal(b.levels,3);
        assert.ok(validRoofProfile(p,b.h));
        assert.ok(Math.abs(p.eavesM-9.6)<.001);
        assert.equal(p.shape,id==='w39348378'?'hipped':'gabled');
        assert.equal(p.originalOSM,data.buildingRoofProfiles[b.i].originalOSM);
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.ok(Math.abs(p.riseM-data.buildingRoofProfiles[b.i].riseM)<.005);
        const expected=id==='w39348381'?11.87:id==='w39348383'?11.9:data.buildingRoofProfiles[b.i].totalM;
        assert.equal(b.h,expected);
        if(id==='w39348378')assert.equal(p.originalOSM['building:levels'],'3');
        assert.ok(garibaldiHouse(b));
        for(const change of [{levels:4},{flags:17},{type:'office'},{minH:2},{assembly:{}},
            {passages:[{}]},{holes:[[]]},{sourceColour:'red'},{overlapCut:true},{ring:b.ring.slice(1)},
            {ring:[[0,0],...b.ring.slice(1)]},{roofProfile:{shape:p.shape,eavesM:9.8}}])
            assert.equal(garibaldiHouse({...b,...change}),null);
    }
});

test('a measured roof or change to the storey count takes priority over the Garibaldi estimate',()=>{
    for(const id of sites.slice(1)){
        for(const tag of ['roof:height','roof:levels','roof:orientation','roof:angle','roof:shape','height']){
            for(const origin of ['raw','originalOSM','buildingSourceTags']){
                const b=source(id), tags={[tag]:tag==='roof:shape'?'flat':'2'};
                const external=origin==='buildingSourceTags';
                if(!external)b.roofProfile={...b.roofProfile,[origin]:tags};
                const before=b.roofProfile;
                const audit=applyBuildingReview({key,bRecs:[b],buildingSourceTags:external?{[id]:tags}:undefined});
                assert.deepEqual(audit.osmKept,[id]);
                assert.equal(b.roofProfile,before);
                assert.equal(b.h,before.totalM);
            }
        }
    }
    const b=source('w39348381');
    const p=b.roofProfile;
    b.levels=4;
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[b.sourceId]:{'building:levels':'4'}}});
    assert.equal(b.roofProfile,p);
    assert.equal(b.levels,4);
});

test('school fronts include two recessed entrances per block, continuous walls and lit glazing in the district batch',()=>{
    const blocks=sites.map(source);
    applyBuildingReview({key,bRecs:blocks});
    let tris=0;
    for(const b of blocks){
        const site=garibaldiHouse(b),mb=new MeshBuilder(true),detail=new MeshBuilder(),wall=rgb(WALL_TONES[b.sourceId]);
        const end=b.ring.length-3;
        for(let k=0;k<b.ring.length;k++){
            const [ax,az]=b.ring[k],[bx,bz]=b.ring[(k+1)%b.ring.length],L=Math.hypot(bx-ax,bz-az);
            const face={ax,az,bx,bz,nx:(bz-az)/L,nz:(ax-bx)/L,L,h:b.roofProfile.eavesM,y0:.18};
            const prev=mb.ic;
            assert.equal(emitGaribaldi(mb,detail,b,site,k,face,wall),k!==end+1);
            if(k===end+1)assert.equal(mb.ic,prev,'retain the ordinary courtyard wall');
        }
        tris+=(mb.ic+detail.ic)/3;
        for(const m of [mb,detail]){
            assert.ok(m.p.subarray(0,m.vc*3).every(Number.isFinite));
            for(let i=0;i<m.vc;i++)assert.ok(m.p[i*3+1]>.17 && m.p[i*3+1]<=9.61);
        }
        assert.ok(mb.t.subarray(0,mb.vc).includes(11));
        const geo=new BufferGeometry();
        geo.setAttribute('position',new BufferAttribute(mb.p.slice(0,mb.vc*3),3));
        geo.setIndex(new BufferAttribute(mb.i.slice(0,mb.ic),1));
        const mesh=new Mesh(geo,new MeshBasicMaterial());
        const [x,z]=b.ring[end],[a,c]=b.ring[0],L=Math.hypot(a-x,c-z);
        const ux=(a-x)/L,uz=(c-z)/L;
        const hit=(u,y)=>{
            const eye=new Vector3(x+u*ux-uz*2,y,z+u*uz+ux*2);
            return new Raycaster(eye,new Vector3(uz,0,-ux)).intersectObject(mesh,false)[0]?.distance;
        };
        for(const frac of [.25,.75]){
            const entry=frac*L+.08;
            assert.ok(hit(entry,1.53)>2.4 && hit(entry,1.53)<2.45);
            assert.ok(hit(entry+4.21,4.6)<2);
        }
        for(const y of [.43,1.22,2.67,3.96,6.84,9.51])
            for(let u=.07;u<L;u+=.127)assert.ok(hit(u,y)<2.45,b.sourceId+' gap at '+u+', '+y);
        geo.dispose(); mesh.material.dispose();
    }
    assert.ok(tris<12000,'combined triangle budget exceeded ('+tris+')');
});
