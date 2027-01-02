import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { emitFluviului } from '../src/grozavesti-fluviului.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { roofMesh } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { signedArea } from '../src/world-shared.js';

const key='bucharest-grozavesti';
const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
function record(sourceId,tags={}) {
    const i=data.buildingIds.indexOf(sourceId), row=data.buildings[i], p=data.buildingRoofProfiles[i];
    const b={i,sourceId,roofProfile:p,h:p.totalM,minH:row[2]/10,flags:row[5],levels:row[6],
        heightSourceCode:data.buildingInfo[5*i+4],style:data.styles[row[0]],
        ring:data.buildingFootprints[i],holes:data.buildingHoleFootprints[i]||[],
        sourceSurface:data.buildingUnions.surfaces.find(s=>s.i===i)?.surface};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{...data.buildingSourceTags[sourceId],...tags}}});
    return b;
}
function draw(b,k) {
    const mb=new MeshBuilder(true), detail=new MeshBuilder(true);
    const [ax,az]=b.ring[k], [bx,bz]=b.ring[(k+1)%b.ring.length];
    const L=Math.hypot(bx-ax,bz-az), sign=Math.sign(signedArea(b.ring));
    const nx=sign*(bz-az)/L, nz=sign*(ax-bx)/L;
    const letters=[];
    const hit=emitFluviului(b,k,mb,detail,{ax,az,bx,bz,nx,nz,L,y0:.18,h:b.roofProfile.eavesM},
        rgb(WALL_TONES[b.sourceId]||'#f0f0f0'),(...args)=>letters.push(args));
    return {mb,detail,hit,letters};
}

const sides=[
    ['w458458368',1,'hipped',6.1,4.35,'#8f8b82'],
    ['w458458375',1,'gabled',6.84,4.54,'#e7e0ce'],
    ['w539570313',2,'hipped',6.4,5.26,'#dfdfca']
];

for (const [id,side,shape,top,eave,colour] of sides) {
    test(id+' keeps its OSM polygon and limits decoration to the observed elevation',()=>{
        const b=record(id), p=b.roofProfile, source=data.buildingRoofProfiles[b.i];
        assert.equal(WALL_TONES[id],colour);
        assert.deepEqual([b.h,p.totalM,p.eavesM,p.shape],[top,top,eave,shape]);
        assert.deepEqual(b.ring,data.buildingFootprints[b.i]);
        if (side===2) {
            assert.equal(p.totalM,source.totalM);
            assert.equal(p.heightSource,source.heightSource);
            assert.equal(b.levels,data.buildings[b.i][6]);
        } else {
            assert.ok(source.totalM>12);
            assert.equal(b.levels,1);
            assert.ok(b.reviewedHeight && b.reviewedNoShopfront);
        }

        const roof=roofMesh(b.ring,[],p,triangulate);
        assert.ok(Math.abs(Math.max(...roof.faces.flat().map(v=>v[1]))-top)<.001);
        let area=0;
        for (const face of roof.faces) {
            const [x,y,z]=[0,1,2].map(k=>face.reduce((sum,v)=>sum+v[k]/3,0));
            assert.ok(Math.abs(roof.heightAt(x,z)-y)<.001);
            area+=Math.abs(signedArea(face.map(([x,,z])=>[x,z])));
        }
        assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.001);
        assert.equal(roof.heightAt(0,0),null);

        for(let i=0;i<b.ring.length;i++) {
            const {mb,detail,hit,letters}=draw(b,i);
            assert.equal(hit,i===side);
            if (!hit) { assert.equal(mb.ic+detail.ic+letters.length,0); continue; }
            assert.deepEqual(letters.map(v=>v[0]),id==='w458458368'?['5']:[]);
            assert.ok(mb.ic>6 && mb.ic+detail.ic<5700);
            let above=0;
            for (const m of [mb,detail]) {
                assert.ok(m.i.subarray(0,m.ic).every(x=>x<m.vc));
                assert.ok(m.p.subarray(0,m.vc*3).every(Number.isFinite));
                for (let j=0;j<m.vc*3;j+=3) {
                    const [x,y,z]=m.p.subarray(j,j+3);
                    assert.ok(y>=.179 && y<=top);
                    if (y<=eave+.03) continue;
                    const clearance=y-roof.heightAt(x,z);
                    assert.ok(clearance>.024 && clearance<.053);
                    above++;
                }
            }
            assert.equal(above,id==='w458458375'?6*2*6:0);
            const [a,c]=b.ring.slice(i), L=Math.hypot(c[0]-a[0],c[1]-a[1]);
            const [u,v]=[(c[0]-a[0])/L,(c[1]-a[1])/L];
            let glass=0;
            for (let j=0;j<mb.vc;j++) {
                const x=mb.p[j*3]-a[0], z=mb.p[j*3+2]-a[1];
                if (Math.abs(z*u-x*v+.168)<.001) glass++;
            }
            assert.equal(glass,side===2?0:id==='w458458368'?16:8);
        }
    });
    test(id+' defers to changed geometry and source measurements',()=>{
        const b=record(id);
        const patches=[{flags:b.flags|1},{sourceColour:'#efefef'},{sourceRoofColour:'#927261'},
            {assembly:true},{holes:[{}]},{sourceSurface:{walls:[]}},{passages:[{}]},{minH:.3},{overlapCut:true},
            {ring:b.ring.map(([x,z],j)=>[j===1?x-.032:x,z])},
            {roofProfile:{...b.roofProfile,raw:{'roof:levels':1}}}];
        for (const patch of patches) {
            const {mb,detail,hit}=draw({...b,...patch},side);
            assert.equal(hit,false);
            assert.equal(mb.ic+detail.ic,0);
        }
        const tags=[{height:5.4},{'roof:shape':'gabled'},{'roof:height':1.4}];
        if (side!==2) tags.push({'building:levels':2});
        for (const t of tags) {
            const measured=record(id,t);
            assert.equal(measured.roofProfile,data.buildingRoofProfiles[b.i]);
            assert.equal(draw(measured,side).hit,false);
        }
    });
}
