import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { buildExtrusion } from '../src/world-extrusion.js';
import { fitWashingtonSquare } from '../src/bellevue-washington-square.js';
import { geometrySurface } from '../src/building-parts.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { signedArea, centroid } from '../src/world-shared.js';
import { MeshBuilder } from '../src/geobuild.js';
import { collideBuildings } from '../src/world-collide.js';

const data = readDistrictData(new URL('../data/seattle-bellevue.bin.gz',import.meta.url));
const withoutAssembly = ({assembly,...record})=>record;

function records(id) {
    const index = data.buildingIds.indexOf(id);
    const spec = data.buildingAssemblies[index];
    const assembly = [index,...spec.parts].map((i,j)=>{
        const p = data.buildings[i], ring = data.buildingFootprints[i], x = ring.map(v=>v[0]), z = ring.map(v=>v[1]);
        const source = data.buildingUnions.surfaces.find(s=>s.i===i);
        return {i,ring,sourceId:data.buildingIds[i],name:data.strings[p[4]],holes:[],levels:p[6],
            minH:p[2]/10,h:p[1]/10,flags:p[5],style:data.styles[p[0]],roof:data.roofs[p[3]],
            area:Math.abs(signedArea(ring)),c:centroid(ring),x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z),
            roofProfile:data.buildingRoofProfiles[i],sourceSurface:geometrySurface(source.surface,data.buildingGeometryPoints),
            assemblySurface:geometrySurface(spec.geometry.surfaces[j],data.buildingGeometryPoints)};
    });
    for (const b of assembly) b.assembly = assembly;
    assembly[0].assemblyParts = spec.parts;
    return assembly;
}

test('Washington Square measures both bases from NE 9th Place and preserves OSM floor counts and tenants',()=>{
    const bRecs = [...records('w100354134'),...records('w100354135')];
    const snapshot = structuredClone(bRecs.map(withoutAssembly));
    const solid = new MeshBuilder(true), detail = new MeshBuilder(true), roof = new MeshBuilder(), collision = [], signs = [];
    const {wallTris} = buildExtrusion({data,bRecs,collision,cellOf:()=>({solid,roof,detail}),
        city:{id:'seattle'},distId:'bellevue',wallTris:0,carParkOutlines:[],palette:{glass:['#ffffff']},
        roofCols:{flat:['#999999'],pitched:['#999999']},str:i=>data.strings[i] || '',
        addDetail(){},addNearDetail(){},clipBuildingDetails(){},edgesInBox(){},addFacadeSign:b=>signs.push(b.name),
        lazyRoofMesh:()=>()=>assert.fail('used old cached roof')});
    assert.deepEqual(signs,['Top Pot Doughnuts']);
    assert.deepEqual(bRecs.map(r=>r.levels),[0,25,0,24]);
    assert.deepEqual(bRecs.map(r=>r.h),[14.7,76,11.2,72.4]);
    assert.deepEqual(bRecs.map(r=>r.roofProfile.eavesM),[14.7,71.9,11.2,68.3]);
    assert.deepEqual(bRecs.map(r=>r.squareFacade.rows),[4,21,3,21]);
    assert.equal(collision.length,4);
    for (const [i,b] of bRecs.entries()) {
        assert.equal(collision[i].poly,b.ring);
        assert.equal(collision[i].h,b.h);
        assert.ok(validRoofProfile(b.roofProfile,b.h));
        assert.deepEqual(b.roofProfile.originalOSM,snapshot[i].roofProfile.originalOSM);
        assert.equal(b.roofProfile.heightSource,'LiDAR estimate');
        for (const surface of [b.sourceSurface,b.assemblySurface]) for (const [face] of surface.walls) {
            assert.equal(face.y1,b.roofProfile.eavesM);
            assert.equal(face.y0,i%2 ? bRecs[i-1].h : .18);
        }
    }
    for (const [x,z,top] of [[-195,-506,14.7],[-196,-473,76],[-189,-465,71.9],[-267,-500,11.2],[-277,-470,72.4],[-276,-461,68.3]]) {
        assert.ok(collideBuildings(collision,x,z,.1,top-.5));
        assert.equal(collideBuildings(collision,x,z,.1,top+.5),null);
    }
    let area = 0;
    for (let j=0;j<roof.ic;j+=3) {
        const face = Array.from(roof.i.subarray(j,j+3),i=>[roof.p[i*3],roof.p[i*3+2]]);
        area += Math.abs(signedArea(face));
    }
    assert.ok(Math.abs(area-bRecs[0].area-bRecs[2].area)<.01);
    assert.equal(wallTris,solid.ic/3);
    assert.ok(wallTris+roof.ic/3<5000);
    for (const mesh of [roof,solid]) assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
    // The same pack is reused by district reloads.
    assert.deepEqual([...records('w100354134'),...records('w100354135')].map(withoutAssembly),snapshot);
});

test('A changed outline, new tenant opening or explicit height prevents a partial retrofit',()=>{
    for (const change of [
        ([b])=>b.flags|=1,([b])=>b.sourceSurface=null,([,p])=>p.levels=22,
        ([,p])=>p.roofProfile.originalOSM.height='74',([,p])=>p.skip=true,
        ([b])=>b.sourceSurface.walls[1][0].t0=.3,([b])=>b.assemblySurface=null,
    ]) {
        const pair = structuredClone(records('w100354134'));
        change(pair);
        const snapshot = structuredClone(pair.map(withoutAssembly));
        fitWashingtonSquare(pair,data);
        assert.deepEqual(pair.map(withoutAssembly),snapshot);
    }
});
