import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { footprintCells } from '../src/building-parts.js';
import { applyBuildingReview } from '../src/building-review.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { signedArea } from '../src/world-shared.js';
import { emitAviatieiFront } from '../src/pipera-aviatiei.js';

const d=readDistrictData(new URL('../data/bucharest-pipera.bin.gz',import.meta.url));
const church='w542333646',clinic='w1284446116';

function source(sourceId) {
    const i=d.buildingIds.indexOf(sourceId), r=d.buildings[i], roofProfile=d.buildingRoofProfiles[i];
    return {i,sourceId,roofProfile,ring:d.buildingFootprints[i],holes:d.buildingHoleFootprints[i] || [],
        minH:r[2]/10,flags:r[5],levels:r[6],h:roofProfile.totalM,heightSourceCode:d.buildingInfo[i*5+4]};
}

test('Aviației clinic and church cover each mapped plate once and retain the exact OSM top',()=>{
    for (const [id,h] of [[clinic,3],[church,10]]) {
        const b=source(id), before=structuredClone(b), signs=[];
        const mb=new MeshBuilder(), trim=new MeshBuilder();
        const roof=emitAviatieiFront(b,mb,trim,rgb(WALL_TONES[id]),(...args)=>signs.push(args));
        assert.deepEqual(b,before);
        assert.ok(roof,id);
        const tris=roof.faces.map(f=>f.map(([x,,z])=>[x,z]));
        assert.ok(Math.abs(tris.reduce((sum,t)=>sum+Math.abs(signedArea(t)),0)-Math.abs(signedArea(b.ring)))<.001);
        assert.ok(footprintCells(b.ring,tris).every(c=>c.covered.length===1));
        assert.ok(Math.abs(Math.max(...roof.faces.flat().map(v=>v[1]))-h)<1e-5);
        for (const f of roof.faces) {
            const [x,y,z]=[0,1,2].map(i=>(f[0][i]+f[1][i]+f[2][i])/3);
            assert.ok(Math.abs(roof.heightAt(x,z)-y)<.001);
        }
        assert.equal(roof.heightAt(0,0),null);
        assert.ok(mb.ic+trim.ic<3*1000);
        for (const m of [mb,trim]) {
            assert.ok(m.vc>0 && m.p.subarray(0,m.vc*3).every(Number.isFinite));
            const ys=Array.from(m.p.subarray(0,m.vc*3)).filter((_,i)=>i%3===1);
            assert.ok(Math.max(...ys)<=h && Math.min(...ys)>=0);
        }
        assert.deepEqual(signs.map(a=>a[0]),id===clinic?['CLINICA VETERINARĂ AVIAȚIEI','PET-SHOP']:[]);
        if (id===clinic) {
            assert.ok(roof.heightAt(...b.ring[0])-roof.heightAt(...b.ring[1])>.2);
            for (const [,x,z,yaw,w,y,rise] of signs) {
                assert.ok(x < -1067 && x > -1081 && z<102 && Math.cos(yaw)<-.95);
                assert.ok(w>1 && y+rise/2<h);
            }
        } else {
            const [a,c]=b.ring.slice(5,7);
            const mid=roof.heightAt((a[0]+c[0])/2,(a[1]+c[1])/2);
            assert.ok(mid>9.95 && mid-roof.heightAt(...a)>1 && mid-roof.heightAt(...c)>1);
        }
    }
});

test('a changed footprint, source roof, clipped surface or unmapped neighbour falls through untouched',()=>{
    const mb=new MeshBuilder(),trim=new MeshBuilder();
    for (const id of [clinic,church]) {
        const b=source(id);
        for (const change of [
            {h:b.h+1},{sourceColour:'#aaaaaa'},{overlapCut:true},{assembly:{}},{passages:[{}]},
            {sourceSurface:{}},{sourceId:'w1284446117'},{sourceId:'w1284446124'},
            {roofProfile:{...b.roofProfile,raw:{'roof:shape':'flat'}}},
            {ring:b.ring.map(([x,z])=>[x+1,z])},
        ]) assert.equal(emitAviatieiFront({...b,...change},mb,trim,[1,2,3]),null);
    }
    assert.equal(mb.ic+trim.ic,0);
});

test('the Aviației courtyard loses the tower and residential balconies without asserting an extra wall observation',()=>{
    const b=source('w176791387'), low=source('w176792050');
    const rings=[structuredClone(b.ring),structuredClone(low.ring)];
    assert.deepEqual([b.h,low.h],[36,11.6]);
    applyBuildingReview({key:'bucharest-pipera',bRecs:[b,low]});
    assert.deepEqual([b.ring,low.ring],rings);
    assert.deepEqual([b.h,low.h,b.style,low.style],[16.5,5,'plain','plain']);
    assert.equal(b.roofProfile.shape,'hipped');
    assert.equal(low.roofProfile.shape,'flat');
    assert.ok(!low.reviewedColour);
    const walls=new MeshBuilder(), trim=new MeshBuilder();
    const mesh=emitAviatieiFront(b,walls,trim,rgb(WALL_TONES[b.sourceId]));
    assert.ok(mesh);
    assert.ok(walls.ic>0 && trim.ic>0 && walls.ic+trim.ic < 3000);
    const projected=mesh.faces.map(f=>f.map(([x,,z])=>[x,z]));
    assert.ok(Math.abs(projected.reduce((sum,t)=>sum+Math.abs(signedArea(t)),0)-Math.abs(signedArea(b.ring)))<.001);
    assert.ok(footprintCells(b.ring,projected).every(c=>c.covered.length===1));
    for (const p of b.ring) assert.ok(Math.abs(mesh.heightAt(...p)-b.roofProfile.eavesM)<.001);
    assert.equal(mesh.heightAt(0,0,.3),null);
    for (const f of mesh.faces) {
        const [x,y,z]=[0,1,2].map(i=>(f[0][i]+f[1][i]+f[2][i])/3);
        assert.ok(y<=b.h && y>=b.roofProfile.eavesM && Math.abs(mesh.heightAt(x,z)-y)<.001);
    }
    for (const sourceId of [b.sourceId,low.sourceId]) {
        const mapped=source(sourceId);
        mapped.roofProfile={...mapped.roofProfile,raw:{height:String(mapped.h)}};
        const before=structuredClone(mapped);
        applyBuildingReview({key:'bucharest-pipera',bRecs:[mapped]});
        assert.deepEqual(mapped,before);
    }
});
