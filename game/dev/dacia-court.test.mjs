import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh, MeshBasicMaterial, Raycaster, Vector3} from '../vendor/three.module.min.js';
import {readDistrictData} from '../../tools/osm/district-data.mjs';
import {applyBuildingReview} from '../src/building-review.js';
import {validRoofProfile} from '../src/building-roofs.js';
import {WALL_TONES} from '../src/building-wall-tones.js';
import {MeshBuilder,rgb} from '../src/geobuild.js';
import {daciaCourtWall} from '../src/dacia-court.js';
import {daciaWall} from '../src/dacia.js';

const key='bucharest-romana',dacia='w1476650480',iorga='w1476649893';
const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
function record(sourceId){
    const i=data.buildingIds.indexOf(sourceId),r=data.buildings[i],roof=data.buildingRoofProfiles[i];
    return {sourceId,ring:data.buildingFootprints[i],minH:r[2]/10,flags:r[5],levels:r[6],
        roofProfile:roof,h:roof.totalM,heightSourceCode:data.buildingInfo[i*5+4]};
}

for(const id of [dacia,iorga])test('Romană rear buildings · '+id+' retains the original ring and defers to new measurements',()=>{
    const b=record(id),ring=structuredClone(b.ring);
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
    assert.deepEqual([b.h,b.roofProfile.eavesM,b.levels,b.roofProfile.shape],
        id===dacia?[6.6,6.6,2,'flat']:[8,6,2,'hipped']);
    assert.ok(validRoofProfile(b.roofProfile,b.h));
    assert.equal(b.roofProfile.heightSource,id===dacia?'street-level review estimate':'ARCEN inventory estimate');
    assert.deepEqual(b.ring,ring);
    if(id===iorga)assert.equal(b.reviewedColour,undefined);
    for(const tag of ['height','building:levels','min_height','roof:shape','roof:height']){
        const newer=record(id),base=structuredClone(newer);
        const audit=applyBuildingReview({key,bRecs:[newer],buildingSourceTags:{[id]:{[tag]:'1'}}});
        assert.ok(audit.osmKept.includes(id));
        assert.deepEqual(newer,base);
    }
});

test('Dacia 23 preserves the mapped south entrance and seals only the west shop wall',()=>{
    const id='w206361373',b=record(id),mb=new MeshBuilder(),tone=rgb(WALL_TONES[id]);
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
    assert.deepEqual(b.shopFaceAt,[44.4468362,26.0951465]);
    assert.ok(b.flags&1);
    assert.equal(daciaWall(b,2,mb,tone,.18,false),false);
    b.shopFaces=b.ring.map((_,k)=>k===3);
    for(const edit of [{sourceColour:true},{assembly:true},{h:14},{ring:b.ring.slice().reverse()},
        {shopFaces:b.ring.map(()=>true)},{shopFaces:b.ring.map(()=>false)}])
        assert.equal(daciaWall({...b,...edit},2,mb,tone,.18,false),false);
    assert.equal(mb.ic,0);
    assert.ok(daciaWall(b,2,mb,tone,.18,false));
    assert.ok(mb.ic/3>0 && mb.ic/3<450);
    assert.ok(daciaWall(b,3,mb,tone,4.38,true));
    assert.equal(daciaWall(b,3,mb,tone,.18,false),false);
});

test('Dacia 23 only draws at its reviewed height on the rear footprint',()=>{
    const b=record(dacia),mb=new MeshBuilder();
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
    const moved=structuredClone(b.ring);
    moved[2][0]+=.03;
    for(const edit of [{ring:moved},{assembly:{}},{passages:[1]},{holes:[1]},{overlapCut:true},
        {minH:.3},{sourceId:'w206361373'},{sourceColour:'#bec5c6'},{roofProfile:{shape:'hipped'}},{reviewedHeight:false}])
        assert.equal(daciaCourtWall(mb,{...b,...edit},3,[50,50,50],.18,6.6),false);
    assert.equal(daciaCourtWall(mb,b,3,[50,50,50],.18,7.1),false);
    assert.equal(mb.ic,0);
});

test('Dacia rear wall stays closed and the courtyard retains a real recess',t=>{
    const b=record(dacia),mb=new MeshBuilder();
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
    const ring=structuredClone(b.ring);
    assert.equal(WALL_TONES[dacia],'#8f9490');
    for(let i=0;i<6;i++)assert.ok(daciaCourtWall(mb,b,i,rgb(WALL_TONES[dacia]),.18,b.h));
    assert.deepEqual(b.ring,ring);
    assert.ok(mb.ic/3>0&&mb.ic/3<850);
    for(let j=0;j<mb.vc*3;j+=3){
        assert.ok(Math.abs(Math.hypot(...mb.n.subarray(j,j+3))-1)<.0001);
        assert.ok(mb.p[j+1]>=.1799&&mb.p[j+1]<=6.6001);
    }
    const mesh=new Mesh(mb.build(),new MeshBasicMaterial());
    t.after(()=>{mesh.geometry.dispose();mesh.material.dispose();});
    for(let k=0;k<6;k++){
        const [x,z]=ring[k],[u,v]=ring[(k+1)%6],dx=u-x,dz=v-z;
        const len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
        function depth(a,y){
            const ray=new Raycaster(new Vector3(x+ux*a-uz*.4,y,z+uz*a+ux*.4),new Vector3(uz,0,-ux));
            const hit=ray.intersectObject(mesh)[0];
            assert.ok(hit,'gap on edge '+k+' / '+a+' / '+y);
            return .4-hit.distance;
        }
        for(let a=.029;a<len;a+=.187)for(let y=.211;y<b.h;y+=.221){
            const d=depth(a,y);
            assert.ok(d>=-2.5501&&d<.17);
            if(k===3)assert.ok(d>=-.0001);
        }
        if(k===4){
            assert.ok(depth(len-3,1.7)<-2);
            assert.ok(depth(len-3.3,4.65)<-.14);
        }
    }
});
