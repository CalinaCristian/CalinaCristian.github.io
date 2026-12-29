import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { emitColumbelor } from '../src/columbelor-west.js';
import { emitPopaSoare, popaSoareRoof } from '../src/popa-soare.js';
import { emitJoinedCorner, joinedCorners } from '../src/joined-corners.js';
import { emitMantuleasa } from '../src/mantuleasa.js';
import { districtShopfronts, districtTenants } from '../src/district-shopfront.js';
import { signedArea, TILE } from '../src/world-shared.js';
import { MeshBuilder } from '../src/geobuild.js';
import { footprintCells } from '../src/building-parts.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';

function source(d,sourceId) {
    const i = d.buildingIds.indexOf(sourceId);
    const r = d.buildings[i], roofProfile = d.buildingRoofProfiles[i];
    return { i,sourceId,roofProfile,ring:d.buildingFootprints[i],holes:d.buildingHoleFootprints[i] || [],
        minH:r[2]/10,flags:r[5],levels:r[6],heightSourceCode:d.buildingInfo[i*5+4],h:roofProfile.totalM };
}

function coverage(ring,mesh) {
    const triangles = mesh.faces.map(f=>f.map(([x,,z])=>[x,z]));
    const cells = footprintCells(ring,triangles);
    assert.ok(cells.length && cells.every(c=>c.covered.length===1));
    for (const face of mesh.faces) {
        const [x,y,z] = [0,1,2].map(i=>(face[0][i]+face[1][i]+face[2][i])/3);
        assert.ok(Math.abs(mesh.heightAt(x,z)-y)<.001,'roof sample agrees with collision height');
    }
}

test('Popa Soare 10 has one continuous hip and no overlapping surfaces between the two recorded ways',()=>{
    const key = 'bucharest-unirii';
    const d = readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    const rows=['w187032283','w187032281'].map(id=>source(d,id));
    const original=structuredClone(rows.map(b=>b.ring));
    applyBuildingReview({key,bRecs:rows});
    const plan=popaSoareRoof(rows), solid=new MeshBuilder(), detail=new MeshBuilder();
    assert.equal(plan?.size,2);
    for (const [b,mesh] of plan) {
        assert.ok(validRoofProfile(b.roofProfile,6));
        coverage(b.ring,mesh);
        let area=0;
        for (const f of mesh.faces) area+=Math.abs(signedArea(f.map(([x,,z])=>[x,z])));
        assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.001);
        emitPopaSoare(b,solid,detail,[192,196,176]);
        assert.equal(popaSoareRoof([b]),null);
        for (const change of [{sourceColour:'#654321'},{assembly:true},{reviewedHeight:false},{flags:1},
            {sourceSurface:{}},{overlapCut:true},{ring:b.ring.map(([x,z])=>[x+.2,z])}]) {
            assert.equal(popaSoareRoof(rows.map(a=>a===b?{...a,...change}:a)),null);
        }
    }
    const [x,z]=rows[0].ring[0].map((v,i)=>(v+rows[0].ring[1][i])/2);
    const seam=plan.get(rows[0]).heightAt(x,z);
    assert.ok(seam>4.35);
    assert.equal(plan.get(rows[1]).heightAt(x,z),seam);
    assert.deepEqual(rows.map(b=>b.ring),original);
    for(const mesh of [solid,detail]){
        assert.ok(mesh.p.subarray(0,3*mesh.vc).every(Number.isFinite));
        assert.ok(mesh.ic>0 && mesh.ic/3<1500);
    }
});

test('Columbelor court has two split roofs, solid height queries and unchanged OSM edges',()=>{
    const key = 'bucharest-unirii';
    const d = readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    for (const [id,lo,hi,levels] of [['w221865774',4.6,9.6,2],['w162494335',10.7,16.8,5]]) {
        const b = source(d,id), ring = structuredClone(b.ring);
        applyBuildingReview({key,bRecs:[b]});
        const wall = new MeshBuilder(), trim = new MeshBuilder();
        const emit = row=>emitColumbelor(row,wall,trim,[179,156,140]);
        const mesh = emit(b);
        assert.ok(mesh);
        assert.equal(b.levels,levels);
        assert.equal(b.reviewedNoShopfront,true);
        coverage(ring,mesh);
        const heights = mesh.faces.flat().map(([,y])=>y);
        assert.ok(Math.abs(Math.min(...heights)-lo)<.001);
        assert.ok(Math.abs(Math.max(...heights)-hi)<.001);
        assert.equal(mesh.heightAt(0,0),null);
        assert.deepEqual(b.ring,ring);
        for (const mb of [wall,trim]) {
            assert.ok(mb.vc>0 && mb.p.subarray(0,mb.vc*3).every(Number.isFinite));
            assert.ok(mb.ic/3<2000,'single static detail batch');
        }
        for (const change of [{minH:1},{passages:[{}]},{flags:1},{reviewedHeight:false},{holes:[ring]},
            {ring:[...ring].reverse()},{roofProfile:{...b.roofProfile,shape:'gabled'}}]) {
            assert.equal(emit({...b,...change}),null);
        }
        const tagged = {...source(d,id),h:12,levels:4,heightSourceCode:0};
        applyBuildingReview({key,bRecs:[tagged]});
        assert.equal(tagged.h,12);
        assert.equal(emit(tagged),null);
    }
});

test('adjoining profiles meet along a single seam with no double-covered roofs',()=>{
    const key='bucharest-unirii', d=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    for (const [id,plan] of Object.entries(joinedCorners)) {
        const b=source(d,id), solid=new MeshBuilder(), trim=new MeshBuilder();
        applyBuildingReview({key,bRecs:[b]});
        const draw=change=>emitJoinedCorner({...b,...change},solid,trim,[192,172,151]);
        const roof=draw({});
        assert.ok(roof,id);
        assert.equal(roof.faces.length,roof.colours.length);
        coverage(b.ring,roof);
        for (const {h} of plan.sides) assert.ok(roof.faces.flat().some(p=>Math.abs(p[1]-h)<.001),id+' '+h);
        assert.equal(roof.heightAt(0,0),null);
        assert.equal(draw({ring:b.ring.slice(1)}),null);
        assert.equal(draw({reviewedHeight:false}),null);
        assert.equal(draw({sourceColour:'#ffffff'}),null);
    }
});

test('a single Mântuleasa salon bay belongs to the mapped hairdresser',()=>{
    const key='bucharest-unirii', d=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    const b=source(d,'w187078745'), solid=new MeshBuilder(), trim=new MeshBuilder(), shops=districtShopfronts();
    const tenants=districtTenants(d,i=>d.strings[i]).get(b.i);
    applyBuildingReview({key,bRecs:[b]});
    const s=Math.sign(signedArea(b.ring));
    let count=0;
    for (const [k,[ax,az]] of b.ring.entries()) {
        const [bx,bz]=b.ring[(k+1)%b.ring.length], L=Math.hypot(bx-ax,bz-az);
        const nx=s*(bz-az)/L,nz=s*(ax-bx)/L,y0=.18;
        if (emitMantuleasa(solid,trim,{ax,az,bx,bz,L,nx,nz,y0,h:b.roofProfile.eavesM},[210,195,175],(left,right,top,sign)=>{
            assert.ok(sign.nx<-.99 && sign.z< -375);
            shops.wall(b,k,nx,nz,y0,top-y0,-left,TILE.shop,left,right,tenants);
            return TILE.shop;
        })) count++;
    }
    assert.equal(count,3);
    assert.equal(shops.bays.length,1);
    assert.equal(shops.bays[0].slot,10);
});

test('The two rear properties on the Romană drives use individual inventory heights',()=>{
    const key = 'bucharest-romana';
    const d = readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    for (const [id,h,levels] of [['w245083643',7,2],['w245083696',5,1]]) {
        const b = source(d,id);
        applyBuildingReview({key,bRecs:[b]});
        assert.deepEqual([b.h,b.levels,b.reviewedNoShopfront],[h,levels,true]);
        assert.ok(validRoofProfile(b.roofProfile,b.h));
        coverage(b.ring,roofMesh(b.ring,b.holes,b.roofProfile,triangulate));
    }
});
