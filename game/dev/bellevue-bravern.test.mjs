import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { fitBravern, emitBravern } from '../src/bellevue-bravern.js';
import { geometrySurface, ringArea, insideRing } from '../src/building-parts.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { passageSolids } from '../src/building-passages.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';

const data = readDistrictData(new URL('../data/seattle-bellevue.bin.gz',import.meta.url));

function records() {
    const index = data.buildingIds.indexOf('w57883221');
    const spec = data.buildingAssemblies[index];
    const pair = ['w1474780176','w1474780185','w1474780177','w1474780193'].map(sourceId=>{
        const i = data.buildingIds.indexOf(sourceId), p = data.buildings[i], ring = data.buildingFootprints[i];
        const passages = (data.buildingPassages?.[i] || []).map(q=>({...q,ceilingM:3.34}));
        return {i,sourceId,ring,levels:p[6],h:p[1]/10,minH:p[2]/10,flags:p[5],roof:data.roofs[p[3]],holes:[],
            passages,passageSolids:passages.length ? passageSolids(ring,[],0,p[1]/10,passages) : null,
            roofProfile:data.buildingRoofProfiles[i],
            assemblySurface:geometrySurface(spec.geometry.surfaces[spec.parts.indexOf(i)],data.buildingGeometryPoints)};
    });
    for (const b of pair) b.assembly = pair;
    return [{i:index,sourceId:data.buildingIds[index],skip:true},...pair];
}

function podiumRecords() {
    const all = records();
    for (const id of ['w57883221','w99884990']) {
        const index = data.buildingIds.indexOf(id), spec = data.buildingAssemblies[index];
        // Residential outline is replaced. Retail outline stays as the deck
        // and takes the first slot in its baked wall and roof surfaces.
        const deck = id==='w99884990', group = deck ? [] : all[1].assembly;
        if (deck) {
            const base = {i:index,sourceId:id,h:data.buildings[index][1]/10,assembly:group};
            all.push(base);
            group.push(base);
        }
        for (const i of spec.parts) {
            const sourceId = data.buildingIds[i];
            if (!['w1474780180','w1474780181','w1474780187','w1474780188'].includes(sourceId)) continue;
            const p = data.buildings[i], ordinal = spec.parts.indexOf(i)+Number(deck);
            const b = {i,sourceId,assembly:group,ring:structuredClone(data.buildingFootprints[i]),
                h:p[1]/10,levels:p[6],flags:p[5],roof:data.roofs[p[3]],holes:[],
                roofProfile:structuredClone(data.buildingRoofProfiles[i]),
                assemblySurface:geometrySurface(spec.geometry.surfaces[ordinal],data.buildingGeometryPoints)};
            group.push(b);
            if (deck) all.push(b);
        }
        if (!deck) all.push(...group.slice(4));
    }
    return all;
}

test('Bravern keeps the party walls open and steps the two roof screens above their own deck',()=>{
    const group = podiumRecords(), mesh = new MeshBuilder(true);
    fitBravern(group,data);
    for (const [sourceId,height] of Object.entries({
        w1474780180:13.8,w1474780181:17,w1474780187:14.5,w1474780188:11.3,
    })) {
        const b = group.find(o=>o.sourceId===sourceId);
        assert.equal(b.bravern.id,sourceId);
        assert.equal(b.h,height);
        assert.ok(validRoofProfile(b.roofProfile,height));
        const first = mesh.vc;
        const roof = emitBravern(b,mesh);
        const area = roof.faces.reduce((s,f)=>s+Math.abs(ringArea(f.map(([x,,z])=>[x,z]))),0);
        assert.ok(Math.abs(area-Math.abs(ringArea(b.ring)))<.01);
        assert.ok(roof.faces.flat().every(([,y])=>y===height));
        assert.equal(roof.heightAt(...b.ring[0]),height);
        const verts = mesh.p.subarray(first*3,mesh.vc*3);
        assert.ok(verts.length && verts.every(Number.isFinite));
        if (b.bravern.top) {
            assert.equal(b.roofProfile.heightSource,'LiDAR estimate');
            assert.ok(b.assemblySurface.walls.flat().every(w=>w.y0===7.4 && w.y1===height));
            assert.ok(verts.every((v,k)=>k%3!==1 || v>=7.399 && v<=height+.001));
            assert.equal(roof.faces.length,roof.colours.length);
        }
        if (sourceId==='w1474780180') assert.ok(b.assemblySurface.walls.slice(0,4).every(w=>!w.length));
        if (sourceId==='w1474780181') assert.ok(b.assemblySurface.walls.slice(2,6).every(w=>w[0].y0===13.8));
    }
    assert.ok(mesh.ic/3<650);
});

test('Bravern slatted cover has a through gap and narrow supports above the equipment',()=>{
    const group = podiumRecords(), mesh = new MeshBuilder(true);
    fitBravern(group,data);
    const b = group.find(o=>o.sourceId==='w1474780187');
    const roof = emitBravern(b,mesh);
    const levels = new Set(), supports = new Set();
    for (let k=0;k<mesh.ic;k+=3) {
        const tri = Array.from(mesh.i.subarray(k,k+3),i=>Array.from(mesh.p.subarray(i*3,i*3+3)));
        const heights = tri.map(p=>p[1]);
        heights.forEach(y=>levels.add(Math.round(y*10)));
        if (Math.min(...heights)>=13.7 || Math.max(...heights)<=13.7) continue;
        const a = tri[0];
        for (const [x,,z] of tri) {
            assert.ok(insideRing([x,z],b.ring));
            assert.ok(Math.hypot(x-a[0],z-a[2])<.20,'the upper opening must remain clear between uprights');
            supports.add([x,z].join());
        }
    }
    for (const dm of [113,130,143,145]) assert.ok(levels.has(dm));
    assert.equal(supports.size,14*4);
    assert.ok(roof.faces.length<=150 && roof.faces.every(f=>f.every(([,y])=>y===14.5)));
    assert.ok(Math.abs(roof.heightAt(143,-248)-14.5)<1e-6);
    assert.equal(roof.heightAt(100,-200),null);
});

test('Bravern uses the office photograph only on the east screen panel above its shadow band',()=>{
    const group = podiumRecords(), mesh = new MeshBuilder(true);
    fitBravern(group,data);
    const b = group.find(o=>o.sourceId==='w1474780188');
    const roof = emitBravern(b,mesh);
    const target = rgb('#7f8595'), colours = new Set();
    const matches = c=>target.every((v,i)=>v===c[i]);
    for (let k=0;k<mesh.vc;k++) {
        if (!matches(mesh.c.subarray(3*k,3*k+3))) continue;
        assert.ok(mesh.n[3*k]>.99);
        colours.add(Math.round(10*mesh.p[3*k+1]));
    }
    assert.deepEqual([...colours].sort((a,b)=>a-b),[86,111]);
    assert.ok(!roof.colours.some(matches));
});

test('Bravern balcony follows the corner step and confines the pale panel to the east end',()=>{
    const group = podiumRecords(), mesh = new MeshBuilder(true);
    fitBravern(group,data);
    const b = group.find(o=>o.sourceId==='w1474780180');
    const roof = emitBravern(b,mesh), panel = rgb('#e7f4f9');
    const ends = [], heights = new Set();
    for (let k=0;k<mesh.vc;k++) {
        const [x,y,z] = mesh.p.subarray(3*k,3*k+3);
        heights.add(Math.round(y*100));
        if (!panel.every((v,i)=>mesh.c[3*k+i]===v)) continue;
        assert.ok(mesh.n[3*k]>.99 && y>=13.799 && y<14.781);
        ends.push(z);
    }
    assert.equal(ends.length,4);
    assert.ok(Math.abs(Math.max(...ends)-Math.min(...ends)-1.23)<.02);
    assert.equal(roof.heightAt(...b.ring[5]),13.8);
    for (const h of [720,1050,1360,1380,1478,1484]) assert.ok(heights.has(h));
});

test('Bravern leaves changed levels, names, party walls and directly surveyed roofs intact',()=>{
    const group = podiumRecords();
    group.find(o=>o.sourceId==='w1474780180').assemblySurface.walls[6][0].y0 = 6;
    group.find(o=>o.sourceId==='w1474780181').levels++;
    group.find(o=>o.sourceId==='w1474780187').name = 'New tenant';
    group.find(o=>o.sourceId==='w1474780188').roofProfile.raw.height = '12';
    fitBravern(group,data);
    assert.ok(group.filter(b=>b.sourceId.startsWith('w147478018')&&b.levels<28).every(b=>!b.bravern));
});

test('Both residential plates follow their OSM rings and the south arcade stays open',()=>{
    const buildings = records(), [,south,north] = buildings;
    const before = structuredClone(buildings);
    fitBravern(buildings,data);
    assert.deepEqual(south.passageSolids[0],before[1].passageSolids[0]);
    assert.equal(south.passageSolids.at(-1).y1,116.9);
    assert.equal(south.passageSolids[0].y1,3.34);
    const mesh = new MeshBuilder(true);
    for (const b of [south,north]) {
        assert.equal(b.levels,28);
        assert.equal(b.h,116.9);
        assert.equal(b.roofProfile.eavesM,98.9);
        assert.ok(validRoofProfile(b.roofProfile,b.h));
        assert.ok(b.assemblySurface.walls.flat().every(w=>w.y1===98.9));
        const roof = emitBravern(b,mesh);
        const area = roof.faces.reduce((sum,f)=>sum+Math.abs(ringArea(f.map(([x,,z])=>[x,z]))),0);
        assert.ok(Math.abs(area-Math.abs(ringArea(b.ring)))<.01);
        assert.equal(roof.heightAt(0,0),null);
        const tiers = [b.ring,...b.bravern.plates];
        for (let i=0;i<tiers.length;i++) {
            const plate = tiers[i];
            if (i) assert.ok(plate.every(p=>insideRing(p,tiers[i-1])));
            assert.ok(Math.abs(roof.heightAt(...plate[0])-[98.9,105.7,109.9,114.4,116.9][i])<.001);
        }
    }
    assert.ok(mesh.ic/3<6500);
    assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
    assert.deepEqual(records(),before);
});

test('Bravern retains all covered party walls and keeps the two-storey corner shop under its original roof',()=>{
    const buildings = records();
    fitBravern(buildings,data);
    for (const b of buildings.slice(3)) {
        const mesh = new MeshBuilder(true);
        assert.ok(b.bravern.sides.every(k=>b.assemblySurface.walls[k].length===1));
        const roof = emitBravern(b,mesh);
        assert.ok(mesh.ic>0 && mesh.ic/3<700);
        assert.equal(b.h,7.4);
        for (const tri of roof.faces) for (const [,y] of tri) assert.equal(y,7.4);
        assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
    }
    const changed = records();
    changed[3].name = 'A newly surveyed tenant';
    changed[4].assemblySurface.walls[3][0].t0 = .1;
    fitBravern(changed,data);
    assert.equal(changed[3].bravern,undefined);
    assert.equal(changed[4].bravern,undefined);
});

test('Bravern gives way to a new part, tagged height or changed passage on either side',()=>{
    for (const edit of [
        ([,b])=>b.assemblySurface=null,([,,b])=>b.levels=29,([,,b])=>b.flags|=1,
        ([,b])=>b.roofProfile.originalOSM.height='112',([,b])=>b.passages[0].ceilingM=8,
        ([,,b])=>b.ring[2][0]++,([,b])=>b.sourceColour='#5588bb',
    ]) {
        const group = structuredClone(records());
        edit(group);
        const snapshot = structuredClone(group);
        fitBravern(group,data);
        assert.deepEqual(group,snapshot);
    }
});
