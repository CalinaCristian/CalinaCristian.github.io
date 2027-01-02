import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh, MeshBasicMaterial, Raycaster, Vector3} from '../vendor/three.module.min.js';
import {readDistrictData} from '../../tools/osm/district-data.mjs';
import {applyBuildingReview} from '../src/building-review.js';
import {validRoofProfile} from '../src/building-roofs.js';
import {WALL_TONES} from '../src/building-wall-tones.js';
import {MeshBuilder, rgb} from '../src/geobuild.js';
import {timusCorner} from '../src/timus-corner.js';

for(const key of ['bucharest-floreasca','bucharest-romana'])for(const sourceId of ['w1100942498','w373440298']){
    const office=sourceId==='w373440298',name=key+' · Timuș '+(office?'25':'31');
    const edges=office?[0,3]:[1,2],eaves=office?12.25:6.95;
    const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    const i=data.buildingIds.indexOf(sourceId),r=data.buildings[i],roof=data.buildingRoofProfiles[i];
    const packed=()=>({sourceId,ring:data.buildingFootprints[i],minH:r[2]/10,flags:r[5],levels:r[6],
        roofProfile:roof,h:roof.totalM,heightSourceCode:data.buildingInfo[i*5+4]});
    const draw=(mb,b,k)=>timusCorner(mb,b,k,rgb(WALL_TONES[sourceId]),.18,b.roofProfile.eavesM);
    test(name+' yields to newer evidence and edited contours',()=>{
        for(const tag of ['height','building:levels','roof:shape','roof:height']){
            const b=packed(),base=structuredClone(b);
            const audit=applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{[tag]:'1'}}});
            assert.ok(audit.osmKept.includes(sourceId));
            assert.deepEqual(b,base);
        }
        const b=packed(),mb=new MeshBuilder();
        applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
        const moved=structuredClone(b.ring);
        moved[1][0]+=.05;
        for(const edits of [{ring:moved},{sourceId:'w1100942497'},{sourceColour:'#afeefe'},{assembly:{}},
            {overlapCut:true},{holes:[{}]},{passages:[{}]},{minH:2},{reviewedHeight:false},{roofProfile:{eavesM:8}}])
            for(const k of edges)assert.equal(draw(mb,{...b,...edits},k),false);
        assert.equal(mb.ic,0);
    });

    test(name+' preserves the roof and closes both façades around their recesses',t=>{
        const b=packed(),ring=structuredClone(b.ring),mb=new MeshBuilder();
        applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
        assert.deepEqual([b.h,b.roofProfile.eavesM,b.levels],office?[13.7,12.25,4]:[8.35,6.95,2]);
        assert.equal(b.roofProfile.heightSource,office?'oblique image review estimate':'building listing floor count estimate');
        assert.ok(validRoofProfile(b.roofProfile,b.h));
        assert.equal(WALL_TONES[sourceId],office?'#bf9f55':'#b49789');
        for(const k of [0,1,2,3])assert.equal(draw(mb,b,k),edges.includes(k));
        assert.deepEqual(b.ring,ring);
        assert.ok(mb.ic>0 && mb.ic/3<(office?450:1000));
        for(let j=0;j<mb.vc*3;j+=3){
            assert.ok(Math.abs(Math.hypot(...mb.n.subarray(j,j+3))-1)<.0001);
            assert.ok(mb.p[j+1]>=.1799&&mb.p[j+1]<=eaves+.0001);
        }
        const mesh=new Mesh(mb.build(),new MeshBasicMaterial());
        t.after(()=>{mesh.geometry.dispose();mesh.material.dispose();});
        for(const k of edges){
            const [x,z]=ring[office?(k+1)%4:k], [u,v]=ring[office?k:k+1];
            const dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
            const ux=dx/len,uz=dz/len;
            function depth(a,y){
                const ray=new Raycaster(new Vector3(x+ux*a-uz*2,y,z+uz*a+ux*2),new Vector3(uz,0,-ux));
                const hit=ray.intersectObject(mesh)[0];
                assert.ok(hit,'Missing face at '+k+' / '+a+' / '+y);
                return 2-hit.distance;
            }
            for(let a=.034;a<len;a+=.239)for(let y=.211;y<eaves;y+=.247)depth(a,y);
            if(k===0){
                for(const y of [4.42,7.44,10.46])assert.ok(depth(7,y)<-.1);
                assert.ok(depth(7.12,9.6)>.3);
                assert.ok(depth(1.48,6.2)>.07);
            }else if(k===3){
                assert.ok(depth(1.74,7.73)<-.1);
                assert.ok(depth(4,10.42)<-.1);
                assert.ok(depth(4.46,6.78)>.3);
            }else if(k===1){
                assert.ok(depth(3.126,1.32)>-.08);
                assert.ok(depth(3.126,4.15)<-1.96);
                assert.ok(depth(5.74,5.61)<-.63);
            }else{
                assert.ok(depth(.133,2.64)>.095);
                assert.ok(depth(2.27,5.27)<-.1);
                assert.ok(depth(6.05,5.38)<-.1);
                assert.ok(depth(4.33,3.5)>0);
            }
        }
    });
}
