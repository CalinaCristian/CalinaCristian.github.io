import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { buildExtrusion } from '../src/world-extrusion.js';
import { collideBuildings } from '../src/world-collide.js';
import { MeshBuilder } from '../src/geobuild.js';
import { signedArea, centroid } from '../src/world-shared.js';
import { pointInPolygon } from '../src/util.js';
import { symetraPlates, emitSymetra } from '../src/bellevue-symetra.js';

const data = readDistrictData(new URL('../data/seattle-bellevue.bin.gz',import.meta.url));
const id = 'w210294281';
function source(way) {
    const i = data.buildingIds.indexOf(way), p = data.buildings[i];
    const ring = structuredClone(data.buildingFootprints[i]);
    const x = ring.map(v=>v[0]), z = ring.map(v=>v[1]);
    return {i,sourceId:way,ring,c:centroid(ring),area:Math.abs(signedArea(ring)),
        x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z),
        holes:data.buildingHoleFootprints?.[i] || [], roofProfile:structuredClone(data.buildingRoofProfiles[i]),
        style:data.styles[p[0]], h:p[1]/10, minH:p[2]/10, roof:data.roofs[p[3]],
        name:data.strings[p[4]],flags:p[5],levels:p[6],heightSourceCode:data.buildingInfo[5*i+4],
        skip:way!==id,overlapCutBy:way===id ? undefined : [data.buildingIds.indexOf(id)]};
}
const buildings = [source(id),...Array.from({length:8},(_,k)=>source('w'+(418863771+k)))];

test('Symetra preserves the office and fits all eight way heights to the survey', () => {
    const [b,...members] = structuredClone(buildings);
    const plates = symetraPlates(b,[...members,b].reverse());
    const csv = readFileSync(new URL('../research/evidence/seattle-bellevue/building-heights.csv',import.meta.url),'utf8');
    const [header,...rows] = csv.split(/\r?\n/);
    for (const p of members) {
        const row = rows[p.i].split(',');
        assert.equal(row[1],p.sourceId);
        const median = Number(row[header.split(',').indexOf('p50')]);
        assert.ok(Math.abs(plates.find(q=>q.way===p.sourceId).h-median)<.1);
    }
    const solid = new MeshBuilder(true), roof = new MeshBuilder(), detail = new MeshBuilder(true), collision = [];
    const signs = [], labels = [];
    const {wallTris} = buildExtrusion({data,bRecs:[b,...members],cellOf:()=>({solid,roof,detail}),collision,
        city:{id:'seattle'},distId:'bellevue',wallTris:0,carParkOutlines:[],palette:{glass:['#ffffff']},
        roofCols:{flat:['#999999'],pitched:['#999999']},str:j=>data.strings[j] || '',
        addDetail(){},addNearDetail(){},clipBuildingDetails(){},edgesInBox(){},addFacadeSign:(record,h,shop)=>signs.push([record.sourceId,h,!!shop]),
        signs:{get:text=>text},addSignQuad:(c,x,z,angle,side,w,h,y,label)=>labels.push([label,y]),
        lazyRoofMesh:()=>()=>assert.fail('used generic roof')});
    assert.deepEqual(labels,[['Symetra',93.1]]);
    assert.deepEqual(signs,[[id,99,false]]);
    assert.deepEqual([b,...members].map(p=>[p.ring,p.h,p.flags,p.skip]),buildings.map(p=>[p.ring,p.h,p.flags,p.skip]));
    assert.equal(collision.length,1);
    assert.equal(collision[0].poly,b.ring);
    assert.equal(collision[0].h,99);
    assert.ok(wallTris===solid.ic/3 && wallTris+roof.ic/3 < 4000);
    for (const mesh of [solid,roof]) {
        assert.ok(mesh.ic>0);
        assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
        assert.ok(mesh.n.subarray(0,mesh.vc*3).every(Number.isFinite));
    }
    const at = collision[0].roofHeightAt;
    assert.equal(at(-180,-260),null);
    for (const [x,z,y] of [[-135,-275,99],[-137,-270,97],[-153,-285,95.3],[-159,-302,5.4],[-115,-265,9.05]]) {
        assert.ok(Math.abs(at(x,z)-y)<1e-5);
        assert.ok(collideBuildings(collision,x,z,.1,y-.2,1.8));
        assert.equal(collideBuildings(collision,x,z,.1,y+.2,1.8),null);
    }
    let area = 0;
    for (let j=0;j<roof.ic;j+=3) {
        const face = Array.from(roof.i.subarray(j,j+3),k=>[roof.p[k*3],roof.p[k*3+2]]);
        area += Math.abs(signedArea(face));
    }
    assert.ok(Math.abs(area-b.area)<.005);
});

test('Every terrace has walls up to the roof, including the 82.2 m setback', () => {
    const [b] = buildings, solid = new MeshBuilder(true);
    const plates = symetraPlates(b,buildings);
    emitSymetra(b,buildings,solid,[15,28,40]);
    // Compare the area of the emitted triangles to the sum of all exposed
    // edges, counting the full-height street wall and the rises between roofs.
    let expected = 0;
    for (const {ring,h,minH=0} of plates) {
        const sign = Math.sign(signedArea(ring));
        for (let k=0;k<ring.length;k++) {
            const [x,z] = ring[k], [u,v] = ring[(k+1)%ring.length];
            const l = Math.hypot(u-x,v-z);
            const q = [(x+u)/2+sign*(v-z)*.01/l,(z+v)/2-sign*(u-x)*.01/l];
            const adjacent = plates.filter(p=>pointInPolygon(...q,p.ring));
            expected += l*Math.max(0,h-Math.max(minH,...adjacent.map(p=>p.h)));
        }
    }
    let actual = 0;
    for (let j=0;j<solid.ic;j+=3) {
        const [a,c,d] = Array.from(solid.i.subarray(j,j+3),k=>k*3);
        const height = Math.max(...[c,d].map(k=>Math.abs(solid.p[k+1]-solid.p[a+1])));
        const width = Math.max(...[c,d].map(k=>Math.hypot(solid.p[k]-solid.p[a],solid.p[k+2]-solid.p[a+2])));
        actual += height*width/2;
    }
    assert.ok(Math.abs(actual-expected)<.02,[actual,expected].join(' vs '));
});

test('A changed part, new shop or mapped height keeps the normal extrusion', () => {
    for (const change of [
        a=>a.pop(),a=>a[1].skip=false,a=>a[2].overlapCutBy.push(9),a=>a[3].levels=23,
        a=>a[4].roofProfile.heightSource='OSM height',a=>a[5].ring[0][1]++,
        a=>a[6].minH=3,a=>a[7].passages=[{}],a=>a[8].flags=1,a=>a[0].flags|=1,
    ]) {
        const a = structuredClone(buildings);
        change(a);
        const solid = new MeshBuilder(true);
        assert.equal(emitSymetra(a[0],a,solid,[15,28,40]),null);
        assert.equal(solid.ic,0);
    }
});
