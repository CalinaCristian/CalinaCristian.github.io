import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { buildExtrusion } from '../src/world-extrusion.js';
import { fitKeyCenter } from '../src/bellevue-key-center.js';
import { geometrySurface } from '../src/building-parts.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { signedArea, centroid } from '../src/world-shared.js';
import { MeshBuilder } from '../src/geobuild.js';
import { collideBuildings } from '../src/world-collide.js';

const data = readDistrictData(new URL('../data/seattle-bellevue.bin.gz',import.meta.url));

function records() {
    const buildings = ['w33725918','w418863769','w418863770'].map(sourceId=>{
        const i = data.buildingIds.indexOf(sourceId), p = data.buildings[i];
        const ring = structuredClone(data.buildingFootprints[i]), x = ring.map(q=>q[0]), z = ring.map(q=>q[1]);
        return {i,sourceId,ring,holes:[],c:centroid(ring),area:Math.abs(signedArea(ring)),
            x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z),
            h:p[1]/10,minH:p[2]/10,roof:data.roofs[p[3]],style:data.styles[p[0]],name:data.strings[p[4]],flags:p[5],
            levels:p[6],roofProfile:structuredClone(data.buildingRoofProfiles[i])};
    });
    const [base,top,mid] = buildings;
    const spec = data.buildingAssemblies[base.i];
    const assembly = [base,top];
    for (const [k,b] of assembly.entries()) {
        b.assembly = assembly;
        b.assemblySurface = geometrySurface(spec.geometry.surfaces[k],data.buildingGeometryPoints);
    }
    base.assemblyParts = spec.parts;
    mid.skip = true;
    mid.overlapCutBy = [base.i,top.i];
    return buildings;
}

test('Key Center reuses the middle arc and retains the original crown and street polygons',()=>{
    const bRecs = records(), [base,top,mid] = bRecs;
    const solid = new MeshBuilder(true), detail = new MeshBuilder(true), roof = new MeshBuilder(), collision = [];
    const {wallTris} = buildExtrusion({data,bRecs,collision,cellOf:()=>({solid,roof,detail}),
        city:{id:'seattle'},distId:'bellevue',wallTris:0,carParkOutlines:[],palette:{glass:['#ffffff']},
        roofCols:{flat:['#999999'],pitched:['#999999']},str:i=>data.strings[i] || '',
        addDetail(){},addNearDetail(){},clipBuildingDetails(){},edgesInBox(){},
        lazyRoofMesh:()=>()=>assert.fail('used old roof')});
    assert.equal(collision.length,2);
    assert.equal(collision[0].poly,base.ring);
    assert.equal(collision[1].poly,top.ring);
    assert.equal(collision[0].passageSolids[1].polys[0],mid.ring);
    assert.equal(base.h,85.2);
    assert.equal(top.h,92.5);
    assert.equal(top.levels,22);
    for (const b of [base,top]) {
        assert.ok(validRoofProfile(b.roofProfile,b.h));
        assert.equal(b.roofProfile.heightSource,'LiDAR estimate');
        assert.deepEqual(b.roofProfile.originalOSM,data.buildingRoofProfiles[b.i].originalOSM);
    }
    for (const [x,z,y] of [[-115,-170,10.9],[-121,-165,85.2],[-138,-165,92.5],[-151,-179,85.2]]) {
        assert.ok(collideBuildings(collision,x,z,.1,y-.2));
        assert.equal(collideBuildings(collision,x,z,.1,y+.2),null);
    }
    let area = 0;
    for (let j=0;j<roof.ic;j+=3) {
        const face = Array.from(roof.i.subarray(j,j+3),k=>[roof.p[k*3],roof.p[k*3+2]]);
        area += Math.abs(signedArea(face));
    }
    assert.ok(Math.abs(area-base.area)<.005);
    assert.equal(wallTris,solid.ic/3);
    assert.ok(wallTris+roof.ic/3<2400);
    for (const mesh of [roof,solid]) assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
});

test('A changed Key Center part keeps all three records unmodified',()=>{
    for (const change of [
        a=>a[1].levels=23,a=>a[0].flags|=1,a=>a[2].overlapCutBy.pop(),a=>a[2].skip=false,
        a=>a[2].ring.reverse(),a=>a[2].roofProfile.raw.height=86,
    ]) {
        const a = records();
        change(a);
        fitKeyCenter(a,data);
        assert.deepEqual(a.map(b=>b.h),[57.6,79.2,57.6]);
        assert.ok(a.every(b=>!b.keyCenter));
    }
});
