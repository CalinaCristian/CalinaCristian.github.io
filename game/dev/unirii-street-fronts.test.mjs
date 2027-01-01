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

const mitrita=[
    ['w230093250',4,1],['w230093249',4,1],['w230092242',10.5,2],['w227681189',11.5,2],
    ['w227681187',5,1],['w322077724',10.3,2],['w1393368223',8,2],['w245117700',12,3],
];

test('Mitriță, Fetițelor and Georgescu preserve all OSM rings and use the visible pitches for contact',()=>{
    const bRecs=mitrita.map(([id])=>source(id));
    const rings=structuredClone(bRecs.map(b=>b.ring));
    applyBuildingReview({key,bRecs});
    assert.deepEqual(bRecs.map(b=>b.ring),rings);
    const models=bRecs.map((b,i)=>{
        const [id,h,levels]=mitrita[i];
        assert.deepEqual([b.h,b.levels],[h,levels],id);
        assert.equal(b.flags&1,0,id);
        const walls=new MeshBuilder(), trim=new MeshBuilder();
        const m=emitUniriiStreetFront(b,walls,trim,[142,133,131],bRecs);
        assert.ok(m,id);
        const tris=m.faces.map(face=>face.map(([x,,z])=>[x,z]));
        const cells=footprintCells(b.ring,tris);
        assert.ok(cells.length && cells.every(c=>c.covered.length===1),id);
        const area=tris.reduce((v,tri)=>v+Math.abs(signedArea(tri)),0);
        assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.001,id);
        for(const face of m.faces) {
            const [x,y,z]=[0,1,2].map(k=>face.reduce((n,v)=>n+v[k]/3,0));
            assert.ok(Math.abs(m.heightAt(x,z)-y)<.001,id);
        }
        for (const batch of [walls,trim]){
            assert.ok(batch.vc>0 && batch.p.subarray(0,batch.vc*3).every(Number.isFinite),id);
            assert.ok(batch.ic/3<1800,id+' '+batch.ic/3);
        }
        assert.equal(m.heightAt(0,0),null);
        return m;
    });
    // The centre of the shared edge is a ridge, not a second gutter.
    const [a,z]=rings[0], x=(a[0]+z[0])/2, y=(a[1]+z[1])/2;
    for(const roof of models.slice(0,2))assert.ok(Math.abs(roof.heightAt(x,y)-4)<.001);
    // A contact just across the party edge should snap to the same ridge.
    for (const [i,sign] of [1,-1].entries()) {
        const roof=models[i], outside=y+sign*.08;
        assert.equal(roof.heightAt(x,outside,.04),null);
        assert.ok(Math.abs(roof.heightAt(x,outside,.1)-4)<.001);
    }
    assert.ok(models[1].plaque.y<.933);
    assert.ok(!models[0].plaque);
});

test('A changed paired house leaves the shared roof to the generator, and source heights win',()=>{
    const [north,south]=mitrita.slice(0,2).map(([id])=>source(id));
    applyBuildingReview({key,bRecs:[north,south]});
    const draw=(b,other)=>emitUniriiStreetFront(b,new MeshBuilder(),new MeshBuilder(),[1,2,3],[b,other]);
    assert.equal(draw(north,{...south,skip:true}),null);
    assert.equal(draw(north,{...south,ring:[...south.ring].reverse()}),null);
    assert.equal(draw({...north,sourceColour:true},south),null);
    for(const [id] of mitrita){
        const b=source(id), h=b.h;
        applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[id]:{'roof:height':'1.2'}}});
        assert.equal(b.h,h);
        assert.equal(draw(b,south),null);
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
