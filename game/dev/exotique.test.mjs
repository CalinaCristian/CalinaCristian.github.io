import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, ROOM_FILL, ROOM_LAMP } from '../src/geobuild.js';
import { emitExotique } from '../src/exotique.js';
import { addRouteKiosks } from '../src/route-kiosks.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { signedArea } from '../src/world-shared.js';

const data=readDistrictData(new URL('../data/bucharest-unirii.bin.gz',import.meta.url));
const id='w787816882', i=data.buildingIds.indexOf(id);
const poiSign=data.pois.findIndex(p=>p[6]===i && data.strings[p[3]]==='Exotique Lounge');
function lounge(){
    const r=data.buildings[i], roofProfile=data.buildingRoofProfiles[i];
    return {i,sourceId:id,name:data.strings[data.pois[poiSign][3]],poiSign,roofProfile,ring:data.buildingFootprints[i],
        holes:data.buildingHoleFootprints[i] || [],levels:r[6],minH:r[2]/10,h:roofProfile.totalM};
}
test('Exotique uses one floor and roof all the way through the seven surveyed corners',()=>{
    const b=lounge(), mb=new MeshBuilder(true), detail=new MeshBuilder(true);
    const copy=structuredClone(b);
    const roof=emitExotique(b,mb,detail,WALL_TONES[id]);
    assert.deepEqual(b,copy);
    assert.equal(roof.faces.length,b.ring.length-2);
    for(const [x,z] of b.ring)assert.equal(roof.heightAt(x,z),b.h);
    assert.equal(roof.heightAt(-332.8,356.3),null);
    assert.equal(roof.plaque.lettering,'Exotique Lounge');
    assert.ok(roof.plaque.nz < -.99);
    let area=0;
    for(let j=0;j<mb.ic;j+=3){
        const idx=Array.from(mb.i.subarray(j,j+3));
        if(idx.some(k=>Math.abs(mb.p[3*k+1]-.24)>1e-5 || mb.t[k]!==ROOM_FILL || mb.n[3*k+1]<.99))continue;
        area+=Math.abs(signedArea(idx.map(k=>[mb.p[3*k],mb.p[3*k+2]])));
    }
    assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.005,area);
    assert.ok(detail.t.subarray(0,detail.vc).includes(ROOM_LAMP));
    assert.ok((mb.ic+detail.ic)/3<24000);
    for(const builder of [mb,detail])assert.ok(builder.p.subarray(0,builder.vc*3).every(Number.isFinite));
});
test('Updated tenants, colour, height, footprint, passages and holes replace the fitted room',()=>{
    const b=lounge(), mb=new MeshBuilder(true);
    for(const diff of [{sourceId:'w693861074'},{name:'Next tenant'},{poiSign:null},{h:5},
        {sourceColour:'#abcded'},{ring:b.ring.slice().reverse()},{passages:[{}]},{holes:[[]]},
        {roofProfile:{...b.roofProfile,heightSource:'OSM height'}}]){
        assert.equal(emitExotique({...b,...diff},mb,mb,WALL_TONES[id]),null);
    }
    assert.equal(emitExotique(b,mb,mb,null),null);
    assert.equal(mb.vc,0);
});
test('Fornetti belongs behind the stop, independent of Exotique and any future sign anchor',()=>{
    const solid=new MeshBuilder(true), props=[], quads=[];
    const s={data,str:n=>data.strings[n],facadeBoards:[],fasciaLayoutAudit:[],signedSpots:[],
        cellOf:()=>({solid}),addSignQuad:(...a)=>quads.push(a),addPropColl:(...a)=>props.push(a),
        signs:{get:()=>({aspect:3})},buildingAt:()=>false,raisedTop:()=>null,onRibbon:()=>false,
        nearestEdge:(x,z)=>({cx:x+1,cz:z-12,d:12.04})};
    const j=addRouteKiosks(s), [placed]=s.fasciaLayoutAudit;
    assert.ok(j>=0 && j!==poiSign);
    assert.equal(data.pois[j][6],-1);
    assert.equal(placed.text,'Fornetti');
    assert.equal(placed.building,-1);
    assert.ok(placed.standalone && placed.nz<-.99);
    assert.equal(quads.length,1);
    assert.equal(props.length,3);
    assert.deepEqual(props[1].slice(0,2),[-332.8,356.3]);
    assert.ok(props.every(([x,z,r])=>Math.hypot(x+335,z-351.1)-r>4));
    for(const change of [{buildingAt:()=>true},{onRibbon:()=>true},{nearestEdge:()=>null}]){
        assert.equal(addRouteKiosks({...s,...change}),j);
    }
    const pois=data.pois.slice();
    pois[j]=[...pois[j]];
    pois[j][6]=i;
    assert.equal(addRouteKiosks({...s,data:{...data,pois}}),-1);
    assert.equal(addRouteKiosks({...s,data:{...data,poiSignAnchors:{[j]:[-3328,3563]}}}),-1);
    assert.equal(s.fasciaLayoutAudit.length,1);
    assert.equal(props.length,3);
});
