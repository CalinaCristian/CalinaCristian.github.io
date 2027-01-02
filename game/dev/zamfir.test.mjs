import test from 'node:test';
import assert from 'node:assert/strict';
import {readDistrictData} from '../../tools/osm/district-data.mjs';
import {applyBuildingReview} from '../src/building-review.js';
import {WALL_TONES} from '../src/building-wall-tones.js';
import {MeshBuilder,rgb} from '../src/geobuild.js';
import {validRoofProfile} from '../src/building-roofs.js';
import {Mesh,MeshBasicMaterial,Raycaster,Vector3} from '../vendor/three.module.min.js';
import {zamfir} from '../src/zamfir.js';

const key='bucharest-floreasca';
const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
const cases=[
    ['w547822239',65,'#beb792',2,12.12,6.6],
    ['w731853702',63,'#ac9c99',3,9.88,9.88],
    ['w1504303036',61,'#bcbec7',5,15.24,15.24],
];
for(const [sourceId,num,colour,levels,total,eave] of cases){
    const name='Puțul lui Zamfir '+num;
    function get(){
        const i=data.buildingIds.indexOf(sourceId),r=data.buildings[i],roof=data.buildingRoofProfiles[i];
        return {sourceId,ring:data.buildingFootprints[i],minH:r[2]/10,flags:r[5],levels:r[6],
            roofProfile:roof,h:roof.totalM,heightSourceCode:data.buildingInfo[i*5+4]};
    }
    test(name+' respects newer OSM and owner measurements',()=>{
        for(const tag of ['height','building:levels','min_height','roof:shape','roof:height']){
            const b=get(),base=structuredClone(b);
            const audit=applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{[tag]:'1'}}});
            assert.ok(audit.osmKept.includes(sourceId));
            assert.deepEqual(b,base);
        }
        const b=get(),mb=new MeshBuilder();
        applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
        const ring=structuredClone(b.ring);
        ring[0][0]+=.05;
        for(const change of [{ring},{sourceId:'w547822236'},{h:total-.2},{reviewedHeight:false},
            {sourceColour:'#aaaaba'},{sourceRoofColour:'#bbbaab'},{overlapCut:true},{assembly:{}},
            {holes:[{}]},{passages:[{}]},{minH:1},{levels:levels+1},{reviewedNoShopfront:false}])
            assert.equal(zamfir({...b,...change},mb,rgb(colour),.18),undefined);
        assert.equal(mb.ic,0);
    });

    test(name+' closes all elevations and agrees with its walkable roof surface',t=>{
        const b=get(),mb=new MeshBuilder(),original=structuredClone(b.ring);
        applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
        assert.equal(WALL_TONES[sourceId],colour);
        assert.equal(b.levels,levels);
        assert.equal(b.h,total);
        assert.equal(b.roofProfile.eavesM,eave);
        assert.ok(validRoofProfile(b.roofProfile,total));
        const roof=zamfir(b,mb,rgb(colour),.18);
        assert.deepEqual(b.ring,original);
        assert.ok(roof);
        assert.ok(mb.ic/3>100&&mb.ic/3<800);
        assert.equal(roof.faces.length,roof.colours.length);
        for(const [a,q,r] of roof.faces)
            assert.ok((q[2]-a[2])*(r[0]-a[0])-(q[0]-a[0])*(r[2]-a[2])>1e-6);
        const top=roof.faces.flat().sort((a,b)=>b[1]-a[1])[0];
        assert.equal(top[1],total);
        assert.ok(Math.abs(roof.heightAt(top[0],top[2])-total)<1e-6);
        for(const [x,z] of original)assert.ok(Math.abs(roof.heightAt(x,z)-eave)<1e-6);
        assert.equal(roof.heightAt(0,0),null);
        for(let j=0;j<mb.vc*3;j+=3){
            assert.ok(Math.abs(Math.hypot(...mb.n.subarray(j,j+3))-1)<.0001);
            assert.ok(mb.p[j+1]>=.1799&&mb.p[j+1]<=total+.0001);
        }
        const mesh=new Mesh(mb.build(),new MeshBasicMaterial());
        t.after(()=>{mesh.geometry.dispose();mesh.material.dispose();});
        for(let i=0;i<original.length;i++){
            const [x,z]=original[i],[u,v]=original[(i+1)%original.length];
            const dx=u-x,dz=v-z,sign=num===63?-1:1;
            const len=Math.hypot(dx,dz),nx=-dz*sign/len,nz=dx*sign/len;
            for(let a=.021;a<len;a+=.493){
                const X=x+dx*a/len,Z=z+dz*a/len;
                const height=roof.heightAt(X,Z);
                assert.ok(height>=eave-.001&&height<=total+.001);
                for(let y=.21;y<eave;y+=.377){
                    const ray=new Raycaster(new Vector3(X+nx,y,Z+nz),new Vector3(-nx,0,-nz));
                    const hit=ray.intersectObject(mesh)[0];
                    // The east return looks along the full 2.39 m balcony width.
                    const depth=num===61&&i===2&&a<1.32&&y>6&&y<12.1 ? 2.41 : 1.4;
                    assert.ok(hit&&hit.distance<1+depth,'missing wall at edge '+i+' / '+a+' / '+y);
                }
            }
        }
    });
}
