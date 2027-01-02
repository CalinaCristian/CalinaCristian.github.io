import test from 'node:test';
import assert from 'node:assert/strict';
import {readDistrictData} from '../../tools/osm/district-data.mjs';
import {applyBuildingReview} from '../src/building-review.js';
import {footprintCells} from '../src/building-parts.js';
import {MeshBuilder, rgb} from '../src/geobuild.js';
import {signedArea} from '../src/world-shared.js';
import {baratiaParts, church, emitUniriiEast, linkCovrigi} from '../src/unirii-east.js';

const key='bucharest-unirii';
const d=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
const bakery='w1078908531', adjacent='w1078908530';
const heights={[church]:13.8, [bakery]:3.9, w658582890:9.6, w658582889:4, w658582886:4};

function block() {
    const buildings=[...Object.keys(heights),...baratiaParts,adjacent].map(sourceId=>{
        const i=d.buildingIds.indexOf(sourceId), r=d.buildings[i], roofProfile=structuredClone(d.buildingRoofProfiles[i]);
        const poiSign=d.pois.findIndex(p=>p[6]===i);
        return {i,sourceId,roofProfile,ring:structuredClone(d.buildingFootprints[i]),holes:d.buildingHoleFootprints[i]||[],
            minH:r[2]/10,flags:r[5],levels:r[6],heightSourceCode:d.buildingInfo[i*5+4],h:roofProfile.totalM,
            poiSign,name:poiSign<0?'':d.strings[d.pois[poiSign][3]]};
    });
    applyBuildingReview({key,bRecs:buildings});
    for(const b of buildings)if(baratiaParts.includes(b.sourceId)){
        b.skip=true;
        b.overlapCutBy=[buildings[0].i];
    }
    return buildings;
}

test('Bărăția and Baia de Fier use the packed outlines and the rendered roofs for contact',()=>{
    const all=block();
    for(const [id,h] of Object.entries(heights)){
        const b=all.find(q=>q.sourceId===id), wall=new MeshBuilder(), trim=new MeshBuilder();
        const mesh=emitUniriiEast(b,wall,trim,all,rgb('#dcd1c5'));
        assert.ok(mesh,id);
        assert.equal(b.h,h,id);
        assert.deepEqual(b.ring,d.buildingFootprints[b.i]);
        const triangles=mesh.faces.map(t=>t.map(([x,,z])=>[x,z]));
        const cells=footprintCells(b.ring,triangles);
        assert.ok(cells.length && cells.every(c=>c.covered.length===1),id);
        const area=triangles.reduce((a,t)=>a+Math.abs(signedArea(t)),0);
        assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.001,id);
        for(const t of mesh.faces){
            const [x,y,z]=[0,1,2].map(i=>(t[0][i]+t[1][i]+t[2][i])/3);
            assert.ok(Math.abs(mesh.heightAt(x,z)-y)<.001,id);
        }
        assert.equal(mesh.heightAt(0,0),null);
        if(id===church) {
            assert.equal(mesh.pieces.length,7);
            assert.deepEqual(mesh.pieces.map(p=>+Math.max(...p.faces.flat().map(v=>v[1])).toFixed(2)),
                [5.8,13.8,8,6.45,5.8,13.2,6.45]);
        }
        if(id===bakery)assert.ok(mesh.plaque?.x < -403 && mesh.plaque.z > -238);
        for(const m of [wall,trim]){
            assert.ok(m.vc>0 && m.p.subarray(0,m.vc*3).every(Number.isFinite));
            assert.ok(m.ic/3<2800,id);
        }
    }
});

test('Changed source geometry and independent church parts stay on the normal path',()=>{
    for(const update of [q=>q.ring[0][0]+=1,q=>q.skip=false,q=>q.overlapCutBy.push(3),
        q=>q.roofProfile.raw={'roof:shape':'flat'},q=>q.sourceColour='#aaaaaa']){
        const all=block(), wall=new MeshBuilder();
        update(all.find(q=>q.sourceId===baratiaParts[1]));
        assert.equal(emitUniriiEast(all[0],wall,wall,all),undefined);
        assert.equal(wall.vc,0);
    }
});

test('Covrigi fascia follows only the mapped bakery and preserves the source point',()=>{
    const all=block(), host=all.find(q=>q.sourceId===adjacent), unit=all.find(q=>q.sourceId===bakery);
    const str=i=>d.strings[i], row=[...d.pois[host.poiSign]];
    linkCovrigi(all,d,str);
    assert.equal(host.covrigiUnit,unit);
    assert.deepEqual(d.pois[host.poiSign],row);
    for(const update of [(b,u)=>u.ring[0][0]++, (b,u)=>u.skip=true, b=>b.name='Other', (b,u)=>u.flags|=1]){
        const fresh=block(), b=fresh.find(q=>q.sourceId===adjacent);
        update(b,fresh.find(q=>q.sourceId===bakery));
        linkCovrigi(fresh,d,str);
        assert.equal(b.covrigiUnit,undefined);
    }
});
