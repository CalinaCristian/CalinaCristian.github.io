import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { barbuFront, emitBarbuFront } from '../src/barbu-fronts.js';
import { emitBizetRoof } from '../src/bizet-roofs.js';
import { roofMesh } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { BufferGeometry, BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from '../vendor/three.module.min.js';

const key='bucharest-floreasca';
const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
function source(sourceId) {
    const i=data.buildingIds.indexOf(sourceId), r=data.buildings[i], roofProfile=data.buildingRoofProfiles[i];
    const b={i,sourceId,ring:data.buildingFootprints[i],h:roofProfile.totalM,roofProfile,flags:r[5],
        levels:r[6],heightSourceCode:data.buildingInfo[i*5+4],style:data.styles[r[0]]};
    applyBuildingReview({key,bRecs:[b]});
    return b;
}

function mesh(raw) {
    assert.ok(raw.p.subarray(0,raw.vc*3).every(Number.isFinite));
    const geom=new BufferGeometry();
    geom.setAttribute('position',new BufferAttribute(raw.p.slice(0,raw.vc*3),3));
    geom.setIndex(new BufferAttribute(raw.i.slice(0,raw.ic),1));
    return new Mesh(geom,new MeshBasicMaterial());
}

test('Barbu Văcărescu spans the surveyed frontage exactly once, including the mapped door vertices',()=>{
    for (const [id,edges,entry] of [['w438983853',[1]],['w39349666',[0,3,4],9.2],['w39349665',[0,1],14.67]]) {
        const b=source(id), s=barbuFront(b);
        assert.ok(s,id);
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.equal(b.h,data.buildingRoofProfiles[b.i].totalM);
        const solid=new MeshBuilder(true),detail=new MeshBuilder(true);
        const replaced=b.ring.map((_,k)=>k).filter(k=>emitBarbuFront(solid,detail,b,s,k,rgb(WALL_TONES[id]),.18));
        assert.deepEqual(replaced,edges);
        assert.ok(detail.ic>0 && solid.ic>0 && (solid.ic+detail.ic)/3<1300);
        const wall=mesh(solid);
        const a=b.ring[s.start],z=b.ring[s.end];
        const along=new Vector3(z[0]-a[0],0,z[1]-a[1]),L=along.length();
        along.normalize();
        const normal=new Vector3(-along.z,0,along.x);
        const cast=(x,y)=>{
            const o=new Vector3(a[0],y,a[1]).addScaledVector(along,x).addScaledVector(normal,3);
            return new Raycaster(o,normal.clone().negate(),0,6).intersectObject(wall,false)[0]?.distance;
        };
        for (let x=.061;x<L;x+=.223) for(let y=.317;y<s.top;y+=.302)
            assert.ok(Number.isFinite(cast(x,y)),id+' gap at '+x+' '+y);
        if (entry) {
            assert.ok(cast(entry,1.65)>4,'the entrance is recessed');
            assert.ok(cast(entry,.29)>=2.999,'no steps in street');
        }
        for (const change of [{ring:b.ring.slice().reverse()},{minH:1},{flags:1},{sourceColour:'#882211'},
            {passages:[{}]},{assembly:true},{roofProfile:{...b.roofProfile,eavesM:s.top+1}}])
            assert.equal(barbuFront({...b,...change}),null);
    }
});

test('Bizet roof features follow the live slope and decline changed outlines or surveyed heights',()=>{
    for(const id of ['w39348384','w39348400']){
        const b=source(id), p=b.roofProfile, mb=new MeshBuilder();
        const roof=roofMesh(b.ring,[],p,triangulate);
        assert.equal(emitBizetRoof(mb,b,roof,rgb(b.roofColour)),true);
        const n=mb.ic;
        assert.ok(n>0 && n<800);
        for(let j=0;j<mb.vc*3;j+=3){
            const [x,y,z]=mb.p.subarray(j,j+3);
            const at=roof.heightAt(x,z);
            assert.ok(Number.isFinite(at) && y>=at-.61 && y<at+1.26);
        }
        for (const change of [{ring:b.ring.slice().reverse()},{minH:1},{roofProfile:{...p,raw:{'roof:height':2}}}])
            assert.equal(emitBizetRoof(mb,{...b,...change},roof,rgb(b.roofColour)),false);
        assert.equal(mb.ic,n);
    }
    assert.equal(source('w39349681').roofProfile.shape,'hipped');
    assert.equal(source('w39348395').roofProfile.shape,'hipped');
});
