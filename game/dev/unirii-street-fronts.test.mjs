import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { footprintCells } from '../src/building-parts.js';
import { MeshBuilder } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { emitUniriiStreetFront } from '../src/unirii-street-fronts.js';
import { uniriiPlatform, furnishUniriiPlatform, mappedPlatformDecision, uniriiCanopyFascia } from '../src/unirii-platform.js';

const key = 'bucharest-unirii';
const d = readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
const expected = [['w772667104',26.4,9],['w295281366',10.7,3],['w772667111',6.5,1],
    ['w1464553528',11.9,2],['w1464553529',4.7,1],['w245117723',10.8,2],
    ['w1480407691',10.2,2],['w1480407692',6.6,1]];
function source(sourceId) {
    const i=d.buildingIds.indexOf(sourceId), r=d.buildings[i], roofProfile=d.buildingRoofProfiles[i];
    return {i,sourceId,roofProfile,ring:d.buildingFootprints[i],holes:d.buildingHoleFootprints[i] || [],
        minH:r[2]/10,flags:r[5],levels:r[6],heightSourceCode:d.buildingInfo[i*5+4],h:roofProfile.totalM};
}

test('Șerban Vodă and Călărașilor keep the mapped plates and use the drawn roof in contact queries',()=>{
    for (const [id,h,n] of expected) {
        const b=source(id), outline=structuredClone(b.ring);
        const bRecs=[b,source(id==='w1480407691'?'w1480407692':'w1480407691')];
        applyBuildingReview({key,bRecs});
        assert.equal(b.h,h);
        assert.equal(b.levels,n);
        const walls=new MeshBuilder(), trim=new MeshBuilder();
        const mesh=emitUniriiStreetFront(b,walls,trim,[180,174,172],bRecs);
        assert.ok(mesh,id);
        assert.deepEqual(b.ring,outline);
        const tris=mesh.faces.map(face=>face.map(([x,,z])=>[x,z]));
        const cells=footprintCells(b.ring,tris);
        assert.ok(cells.length && cells.every(c=>c.covered.length===1),id);
        const area=tris.reduce((t,f)=>t+Math.abs(signedArea(f)),0);
        assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.001);
        for (const f of mesh.faces) {
            const [x,y,z]=[0,1,2].map(i=>(f[0][i]+f[1][i]+f[2][i])/3);
            assert.ok(Math.abs(mesh.heightAt(x,z)-y)<.001);
        }
        if (id==='w772667104') {
            assert.ok(Math.abs(mesh.heightAt(-485,813)-26.4)<.001);
            assert.ok(Math.abs(mesh.heightAt(-461,810)-15.1)<.001);
        }
        if (id==='w1464553529') {
            const [west,east]=b.ring.slice(1,3);
            assert.ok(mesh.heightAt(...west)-mesh.heightAt(...east)>1.4);
        }
        if (id==='w1480407691') {
            assert.ok(mesh.heightAt(786,-379)<6.61);
            assert.ok(mesh.heightAt(782,-355)>8.59);
            assert.equal(emitUniriiStreetFront(b,walls,trim,[180,174,172],[b]),null);
        }
        assert.equal(mesh.heightAt(0,0),null);
        for (const m of [walls,trim]) {
            assert.ok(m.vc>0 && m.p.subarray(0,m.vc*3).every(Number.isFinite));
            assert.ok(m.ic/3<1600);
        }
    }
});

test('one mapped platform has four open bays and no fifth inferred shelter',()=>{
    const parts=Array.from({length:8},(_,i)=>source('w'+(1177070494+i)));
    const index=d.pois.findIndex(r=>d.poiKinds[r[0]]==='busstop' && r[1]===-3123 && r[2]===3234);
    const [,x,z]=d.pois[index];
    const bays=uniriiPlatform(x/10,z/10,parts);
    assert.equal(bays.length,4);
    assert.deepEqual(parts.map(uniriiCanopyFascia),[null,null,null,null,...Array(4).fill('#d5d8d6')]);
    assert.equal(uniriiCanopyFascia({...parts[4],h:4}),null);
    const result=mappedPlatformDecision(bays,index);
    assert.equal(result.emitInferred,false);
    assert.deepEqual(result.parts.sort(),parts.map(b=>b.sourceId));
    assert.equal(uniriiPlatform(-335,351.1,parts),null,'opposite stop is separate');
    assert.equal(uniriiPlatform(x/10,z/10,parts.slice(0,4)),null,'no retained caps');
    const solid=new MeshBuilder(), coll=[];
    furnishUniriiPlatform(bays,()=>({solid}),coll);
    assert.equal(coll.length,4);
    assert.ok(solid.vc && solid.p.subarray(0,solid.vc*3).every(Number.isFinite));
    for (const seat of coll) {
        assert.ok(seat.h<.7 && seat.kind==='busstop');
        const bay=bays.find(b=>b.wall===seat.sourceId);
        assert.ok(Math.abs((seat.z-bay.origin[1])*bay.ux-(seat.x-bay.origin[0])*bay.uz-.43)<.001);
    }
});

test('new mapped heights or altered footprints use the regular builder without stray details',()=>{
    for (const [id] of expected) {
        const b=source(id), walls=new MeshBuilder(), trim=new MeshBuilder();
        applyBuildingReview({key,bRecs:[b]});
        const draw=change=>emitUniriiStreetFront({...b,...change},walls,trim,[160,148,142]);
        for (const change of [{sourceColour:'#993233'},{flags:1},{assembly:true},{minH:1},{holes:[b.ring]},
            {passages:[{}]},{overlapCut:true},{ring:[...b.ring].reverse()},{roofProfile:{...b.roofProfile,shape:'gabled'}}]) {
            assert.equal(draw(change),null);
        }
        const mapped={...source(id),h:8.4,levels:2,heightSourceCode:0};
        applyBuildingReview({key,bRecs:[mapped]});
        assert.equal(mapped.h,8.4);
        assert.equal(emitUniriiStreetFront(mapped,walls,trim,[190,187,173]),null);
        assert.equal(walls.ic+trim.ic,0);
    }
});
