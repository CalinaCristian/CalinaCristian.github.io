import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh, MeshBasicMaterial, Raycaster, Vector3} from '../vendor/three.module.min.js';
import {readDistrictData} from '../../tools/osm/district-data.mjs';
import {applyBuildingReview} from '../src/building-review.js';
import {validRoofProfile} from '../src/building-roofs.js';
import {WALL_TONES} from '../src/building-wall-tones.js';
import {MeshBuilder, rgb} from '../src/geobuild.js';
import {ammanWall, ammanRoof} from '../src/amman.js';

const sites=[
    ['w183889450',11.1,9.25,3,'#b59f7a',[1,2,3]],
    ['w183889453',15.45,12.56,4,'#c0baac',[1,2,3]],
    ['w183889443',11.68,9.6,3,'#9b8c6f',[3]],
    ['w1100942495',8.4,6.65,2,'#8e7d5b',[2]]
];

for(const key of ['bucharest-floreasca','bucharest-romana']){
    const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    for(const [sourceId,h,H,levels,colour,edges] of sites){
        const i=data.buildingIds.indexOf(sourceId),r=data.buildings[i],ring=data.buildingFootprints[i];
        const packed=()=>({sourceId,ring:structuredClone(ring),flags:r[5],minH:r[2]/10,
            roofProfile:data.buildingRoofProfiles[i],levels:r[6],heightSourceCode:data.buildingInfo[i*5+4]});
        const paint=rgb(colour);
        const draw=(mb,b,k)=>ammanWall(mb,b,k,paint,.18,H);
        test(key+' · '+sourceId+' rejects an edited ring or newer survey',()=>{
            for(const tag of ['height','building:levels','roof:shape','roof:height']){
                const b=packed(),orig=structuredClone(b);
                const audit=applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{[tag]:'1'}}});
                assert.ok(audit.osmKept.includes(sourceId));
                assert.deepEqual(b,orig);
            }
            const b=packed(),mb=new MeshBuilder(),moved=structuredClone(ring);
            applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
            moved[0][1]+=.05;
            for(const edit of [{ring:moved},{sourceId:'w183889444'},{overlapCut:true},{assembly:{}},
                {passages:[{}]},{holes:[{}]},{minH:1},{reviewedHeight:false},{h:h+1},{sourceColour:'#672434'}]){
                const other={...b,...edit};
                for(const k of edges)assert.equal(draw(mb,other,k),false);
                assert.equal(ammanRoof(other,mb,paint),null);
            }
            assert.equal(mb.ic,0);
        });
        test(key+' · '+sourceId+' closes every arch, reveal and curved bay',t=>{
            const b=packed(),mb=new MeshBuilder();
            applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
            assert.equal(WALL_TONES[sourceId],colour);
            assert.deepEqual([b.h,b.roofProfile.eavesM,b.levels],[h,H,levels]);
            assert.equal(b.roofProfile.heightSource,'oblique image review estimate');
            assert.ok(validRoofProfile(b.roofProfile,b.h));
            for(let k=0;k<ring.length;k++)assert.equal(draw(mb,b,k),edges.includes(k));
            assert.deepEqual(b.ring,ring);
            assert.ok(mb.ic/3<550);
            for(let j=0;j<mb.vc*3;j+=3){
                assert.ok(Math.abs(Math.hypot(...mb.n.subarray(j,j+3))-1)<.00001);
                assert.ok(mb.p[j+1]>=.1799&&mb.p[j+1]<=H+.0001);
            }
            const mesh=new Mesh(mb.build(),new MeshBasicMaterial());
            t.after(()=>{mesh.geometry.dispose();mesh.material.dispose();});
            for(const k of edges){
                const rev=ring.length===5;
                const [x,z]=ring[rev?k+1:k], [u,v]=ring[rev?k:(k+1)%ring.length];
                const len=Math.hypot(u-x,v-z),ux=(u-x)/len,uz=(v-z)/len;
                function depth(a,y){
                    const ray=new Raycaster(new Vector3(x+ux*a-uz*2,y,z+uz*a+ux*2),new Vector3(uz,0,-ux));
                    const hit=ray.intersectObject(mesh)[0];
                    assert.ok(hit,'open edge '+k+' at '+a+', '+y);
                    return 2-hit.distance;
                }
                for(let a=.034;a<len;a+=.227)for(let y=.233;y<H;y+=.216)depth(a,y);
                if(sourceId==='w183889450'&&k===1){
                    assert.ok(depth(4.8,4.61)<-1);
                    assert.ok(depth(1.35,5.33)>.06);
                }
                if(sourceId==='w183889453'&&k===3){
                    assert.ok(depth(len/2,5)>depth(.36,5)+.6);
                    assert.ok(depth(len/2,1.16)<-.75);
                    assert.ok(depth(3,11)<-.31);
                }
                if(sourceId==='w183889443')assert.ok(depth(2.76,8.7)>.06);
                if(sourceId==='w1100942495')assert.ok(depth(len-2.5,5)<-.19);
            }
        });
        if(ring.length===5)test(key+' · '+sourceId+' roof contact follows every visible pitch',()=>{
            const b=packed(),mb=new MeshBuilder();
            applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
            const roof=ammanRoof(b,mb,paint);
            const area=p=>Math.abs(p.reduce((sum,[x,z],i)=>{
                const [q,r]=p[(i+1)%p.length];return sum+x*r-q*z;
            },0))*.5;
            let total=0;
            for(const face of roof.faces){
                const a=area(face.map(([x,,z])=>[x,z]));
                assert.ok(a>.0001);
                total+=a;
                const [x,y,z]=face[0].map((v,k)=>(v+face[1][k]+face[2][k])/3);
                assert.ok(Math.abs(roof.heightAt(x,z)-y)<1e-6);
            }
            assert.ok(Math.abs(total-area(ring))<.00001);
            for(const [x,z] of ring)assert.ok(Math.abs(roof.heightAt(x,z)-H)<.0001||
                sourceId==='w183889453'&&Math.abs(roof.heightAt(x,z)-15.1)<.0001);
            assert.equal(Math.max(...roof.faces.flat().map(p=>p[1])),h);
            assert.equal(roof.heightAt(0,0,.2),null);
        });
    }
}
