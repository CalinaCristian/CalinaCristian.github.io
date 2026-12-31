import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { fitBravern, emitBravern } from '../src/bellevue-bravern.js';
import { geometrySurface, ringArea, insideRing } from '../src/building-parts.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { passageSolids } from '../src/building-passages.js';
import { MeshBuilder } from '../src/geobuild.js';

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
