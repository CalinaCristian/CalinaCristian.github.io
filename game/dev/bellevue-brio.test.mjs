import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { BUILDING_TAG_SUPPLEMENT } from '../src/building-tag-supplement.js';
import { applyBuildingReview } from '../src/building-review.js';
import { applyBrioHeights, emitBrio } from '../src/bellevue-brio.js';
import { roofMesh, roofSignature, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { MeshBuilder } from '../src/geobuild.js';
import { centroid, signedArea } from '../src/world-shared.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { collideBuildings } from '../src/world-collide.js';
import { pointInPolygon } from '../src/util.js';

const key = 'seattle-bellevue', id = 'r10335341';
const data = readDistrictData(new URL('../data/seattle-bellevue.bin.gz',import.meta.url));
const tags = data.buildingSourceTags, additions = BUILDING_TAG_SUPPLEMENT[key];
function source(i) {
    const p = data.buildings[i], ring = structuredClone(data.buildingFootprints[i]);
    const x = ring.map(v=>v[0]), z = ring.map(v=>v[1]);
    return {i, sourceId:data.buildingIds[i], ring, holes:data.buildingHoleFootprints?.[i] || [],
        c:centroid(ring), area:Math.abs(signedArea(ring)), x0:Math.min(...x), x1:Math.max(...x), z0:Math.min(...z), z1:Math.max(...z),
        style:data.styles[p[0]], h:data.buildingDimensions?.[i]?.[0] ?? p[1]/10, minH:data.buildingDimensions?.[i]?.[1] ?? p[2]/10,
        roof:data.roofs[p[3]], flags:p[5], levels:p[6], heightSourceCode:data.buildingInfo[5*i+4],
        roofProfile:structuredClone(data.buildingRoofProfiles[i])};
}

test('Brio takes each roof height from its own LiDAR row, independent of district order', () => {
    const ids = data.buildingIds.flatMap((v,i)=>v===id ? [i] : []);
    assert.deepEqual(ids,[11,12]);
    const bRecs = [source(12),source(11),source(13)];
    applyBuildingReview({key,bRecs,buildingSourceTags:tags});
    const other = structuredClone(bRecs[2]);
    applyBrioHeights(key,bRecs,tags,additions);
    assert.deepEqual(bRecs[2],other);
    const csv = readFileSync(new URL('../research/evidence/seattle-bellevue/building-heights.csv',import.meta.url),'utf8');
    const [header,...rows] = csv.split(/\r?\n/);
    const [west,east] = bRecs;
    assert.deepEqual([west.h,east.h],[23.6,73]);
    for (const b of [west,east]) {
        const row = rows[b.i].split(',');
        assert.equal(row[1],b.sourceId);
        assert.equal(row[2],'keep-duplicate');
        assert.equal(b.h,Math.round(Number(row[header.split(',').indexOf('p50')])*10)/10);
        assert.ok(b.reviewedHeight && validRoofProfile(b.roofProfile,b.h));
        assert.equal(b.roofProfile.heightSource,'LiDAR estimate');
        assert.equal(b.roofProfile.shape,'flat');
        assert.equal(b.levels,0);
        assert.notEqual(roofSignature(b),roofSignature(source(b.i)));
        assert.deepEqual(b.ring,data.buildingFootprints[b.i]);
    }
    const solid = new MeshBuilder(true), roof = new MeshBuilder(), detail = new MeshBuilder(true), collision = [];
    const {wallTris} = buildExtrusion({data, bRecs:[west,east], cellOf:()=>({solid,roof,detail}), collision, carParkOutlines:[],
        city:{id:'seattle'}, distId:'bellevue', wallTris:0, palette:{glass:['#ffffff']},
        roofCols:{flat:['#999999'],pitched:['#999999']}, str:j=>data.strings[j] || '',
        addDetail(){}, addNearDetail(){}, clipBuildingDetails(){}, edgesInBox(){},
        prefetchedRoof:()=>null, lazyRoofMesh:b=>()=>roofMesh(b.ring,b.holes,b.roofProfile,triangulate)});
    assert.equal(collision.length,2);
    assert.ok(solid.ic && roof.ic);
    assert.equal(wallTris,solid.ic/3);
    assert.ok(wallTris+roof.ic/3<=1550);
    assert.ok(solid.t.subarray(0,solid.vc).includes(14*16+4));
    for (const mesh of [solid,roof]) {
        assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
        assert.ok(mesh.n.subarray(0,mesh.vc*3).every(Number.isFinite));
    }
    for (const [i,b] of [west,east].entries()) {
        assert.equal(collision[i].sourceId,id);
        assert.equal(collision[i].poly,b.ring);
        assert.equal(collision[i].h,b.h);
        assert.ok(Math.abs(collision[i].roofHeightAt(...b.c)-b.h)<1e-6);
        assert.equal(collision[1-i].roofHeightAt(...b.c),null);
    }
    const tower = collision[1], [base,recess,upper] = tower.passageSolids;
    assert.equal(base.polys[0],east.ring);
    assert.equal(recess.polys.length,5);
    assert.equal(tower.roofHeightAt(270,-565),15);
    assert.equal(tower.roofHeightAt(266,-579),73);
    assert.ok(collideBuildings(collision,270,-565,.18,14,1.8));
    assert.equal(collideBuildings(collision,270,-565,.18,16,1.8),null);
    assert.equal(collideBuildings(collision,266,-579,.18,16,1.8),null);
    assert.ok(collideBuildings(collision,266,-579,.18,30,1.8));
    for (const post of recess.polys.slice(1)) {
        assert.ok(post.every(p=>pointInPolygon(...p,upper.polys[0]) && !pointInPolygon(...p,recess.polys[0])));
        assert.ok(collideBuildings(collision,...centroid(post),.2,16,1.8));
    }
    const paint = new MeshBuilder(true);
    for (const block of [west,east]) {
        const shell = new MeshBuilder(true);
        emitBrio(block,shell,[202,209,206]);
        // The two OSM members have opposite winding. Ground walls on both
        // must face the street, including the western slab's long back edge.
        let faces = 0;
        for (let j=0;j<shell.ic;j+=3) {
            const v = Array.from(shell.i.subarray(j,j+3),index=>index*3);
            if (!v.some(k=>shell.p[k+1]===0)) continue;
            const x = v.reduce((sum,k)=>sum+shell.p[k]/3,0), z = v.reduce((sum,k)=>sum+shell.p[k+2]/3,0);
            const nx = shell.n[v[0]], nz = shell.n[v[0]+2];
            assert.ok(!pointInPolygon(x+nx*.04,z+nz*.04,block.ring));
            assert.ok(pointInPolygon(x-nx*.04,z-nz*.04,block.ring));
            faces++;
        }
        assert.equal(faces,block.ring.length*2);
    }
    const model = emitBrio(east,paint,[202,209,206]);
    const area = (mesh,y) => mesh.faces.filter(f=>f[0][1]===y)
        .reduce((sum,f)=>sum+Math.abs(signedArea(f.map(([x,,z])=>[x,z]))),0);
    assert.ok(Math.abs(area(model,east.h)-Math.abs(signedArea(upper.polys[0])))<.001);
    assert.ok(Math.abs(area(model,15)+Math.abs(signedArea(recess.polys[0]))-east.area)<.001);
    const count = paint.ic;
    for (const change of [{ring:structuredClone(east.ring)},{passages:[{}]},{assembly:{}},{flags:1}]) {
        assert.equal(emitBrio({...east,...change},paint,[202,209,206]),null);
        assert.equal(paint.ic,count);
    }
});

test('Brio leaves both components alone on changed dimensions, plans or source tags', () => {
    function unchanged(records, district=key, original=tags, extra=additions) {
        const old = structuredClone(records);
        applyBrioHeights(district,records,original,extra);
        assert.deepEqual(records,old);
    }
    const pair = [source(11),source(12)];
    unchanged(pair,'seattle-seatac');
    unchanged(pair.slice(0,1));
    unchanged([...pair,source(11)]);
    for (const i of [0,1]) {
        for (const patch of [{sourceId:'r7367161'},{levels:1},{heightSourceCode:0},{minH:1},{skip:true},
            {canopy:{}},{assembly:{}},{holes:[pair[i].ring]},{h:80},{reviewedHeight:true}]) {
            const records = structuredClone(pair);
            Object.assign(records[i],patch);
            unchanged(records);
        }
        const moved = structuredClone(pair);
        moved[i].ring[0][1]+=.1;
        unchanged(moved);
        for (const tag of [{height:'34'},{'building:levels':'7'},{'roof:shape':'gabled'},{building:'office'}]) {
            unchanged(pair,key,{[id]:tag});
            unchanged(pair,key,tags,{[i?'w747439165':'w747439164']:tag});
            for (const field of ['originalOSM','raw']) {
                const records = structuredClone(pair);
                records[i].roofProfile[field] = tag;
                unchanged(records);
            }
        }
    }
});
