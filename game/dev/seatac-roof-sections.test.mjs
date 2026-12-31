import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { SEATAC_SECTIONS } from '../src/building-review-seatac-sections.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { MeshBuilder } from '../src/geobuild.js';
import { buildBuildingsLandmarks } from '../src/world-buildings.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { PALETTES, ROOF_COL } from '../src/world-shared.js';
import { applyBowLake } from '../src/seatac-bow-lake.js';
import { fitSeatacService } from '../src/seatac-service-buildings.js';
import { pointInPolygon } from '../src/util.js';
import { collideOne } from '../src/world-collide.js';

const key = 'seattle-seatac', rows = SEATAC_SECTIONS[key];
const data = readDistrictData(new URL('../data/seattle-seatac.bin.gz', import.meta.url));
// Use the real building and collision paths with level roads and no street furniture.
const ctx = {
    city:{ id:'seattle' }, distId:'seatac', US:true, data, str:i=>data.strings[i] || '',
    nodeArr:[], trams:[], tramGrades:{ support:{ at() {} } }, ribbons:[], boundarySupport:{ report:{} }, walls:[],
    coveredRoadModels:{ useNativeRibbons() {}, passages:new Map() },
    polyOnRibbon:()=>false, polyDist:()=>0, ribGrid:{ each() {} }, nearestEdge:()=>null,
    edgesInBox() {}, inDistrictLL:()=>false, distCfg:{ landmarks:[] },
};
const built = await buildBuildingsLandmarks(ctx);
test('both Gateway footprints survive the overlap pass with the low building below the sloping roof', () => {
    const pair = ['w865527423','w865527424'].map(id => {
        const [b, ...other] = built.bRecs.filter(b=>b.sourceId===id);
        assert.ok(b && !b.skip && !b.overlapCut && !other.length);
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.equal(b.roofProfile.heightSource,'LiDAR estimate');
        return b;
    });
    const [canopy, building] = pair;
    assert.deepEqual([building.h,building.roofProfile.shape,building.minH],[4.5,'flat',0]);
    assert.ok(canopy.canopy && !building.canopy && canopy.minH > building.h);
    assert.deepEqual([canopy.h,canopy.roofProfile.shape],[8.1,'skillion']);
});
const visible = built.bRecs.filter(b => rows[b.sourceId]);
const collision = [], solid = new MeshBuilder(true), roof = new MeshBuilder();
buildExtrusion({ ...ctx, ...built, bRecs:visible, collision, wallTris:0, propColl:[],
    cellOf:()=>({ solid, roof, detail:new MeshBuilder(), fine:new MeshBuilder() }),
    palette:PALETTES.US, roofCols:ROOF_COL.US, streetFacing:b=>b.ring.map(()=>true),
    addDetail() {}, addNearDetail() {}, addFacadeSign() {}, clipBuildingDetails() {},
    prefetchedRoof:()=>null, roofSignatureMatch:()=>()=>false,
    lazyRoofMesh:b=>()=>roofMesh(b.ring,b.holes,b.roofProfile,triangulate) });

const collider = b => collision.find(c => c.sourceId === b.sourceId);
const at = id => built.bRecs[data.buildingIds.indexOf(id)];
const near = (a,b,eps=.001) => assert.ok(Math.abs(a-b) < eps, a+' differs from '+b);

function lakeHomes(blocked = false, ids = ['w647215120','w647215676','w647217422']) {
    const bRecs = ids.map(at);
    const collision = [], propColl = [], solid = new MeshBuilder(true), roof = new MeshBuilder();
    const detail = new MeshBuilder();
    buildExtrusion({...ctx, ...built, bRecs, collision, propColl, wallTris:0, polyOnRibbon:()=>blocked,
        cellOf:()=>({solid,roof,detail,fine:new MeshBuilder()}), palette:PALETTES.US, roofCols:ROOF_COL.US,
        streetFacing:b=>b.ring.map(()=>true), addDetail(){},addNearDetail(){},addFacadeSign(){},clipBuildingDetails(){},
        prefetchedRoof:()=>null,roofSignatureMatch:()=>()=>false,
        lazyRoofMesh:b=>()=>roofMesh(b.ring,b.holes,b.roofProfile,triangulate)});
    return { bRecs,collision,propColl,solid,roof,detail };
}

test('the 2023 Bow Lake replacement has a raised gable beside the flat yellow home',()=>{
    const { bRecs,collision,propColl,solid,roof,detail }=lakeHomes();
    assert.deepEqual(bRecs.map(b=>[b.h,b.roofProfile.shape]),[[4.3,'gabled'],[3.5,'flat'],[4.2,'gabled']]);
    assert.equal(bRecs[0].roofProfile.heightSource,'street-level review estimate');
    for (const b of bRecs) {
        assert.ok(b.bowLake && validRoofProfile(b.roofProfile,b.h,0));
        const c=collision.find(r=>r.sourceId===b.sourceId);
        assert.equal(c.poly,data.buildingFootprints[b.i]);
        assert.equal(c.y1,b.h);
    }
    assert.equal(propColl.filter(p=>p.kind==='canopy-support').length,3);
    const porches=propColl.filter(p=>p.kind==='side-porch');
    assert.equal(porches.length,1);
    assert.equal(porches[0].sourceId,'w647215120');
    const cover=collision.find(c=>c.canopy);
    assert.ok(cover.y0>2.5 && cover.y1<3);
    assert.ok(propColl.every(p=>pointInPolygon(p.x,p.z,cover.poly)));
    assert.equal(collideOne(cover,cover.x,cover.z,.8,.2,2),null);
    assert.ok(collideOne(cover,cover.x,cover.z,.8,.2,2.6));
    for (const p of propColl) assert.ok(collideOne(p,p.x,p.z,.2,.2,1.8));
    assert.ok(!lakeHomes(true).collision.some(c=>c.canopy));
    assert.equal(lakeHomes(true).propColl.length,0);
    // A vehicle and a pedestrian can still reach the far end beside the landing.
    const [a,b,,d]=cover.poly;
    for(let u=.06;u<1;u+=.05){
        const [x,z]=a.map((v,i)=>v+(b[i]-v)*u+(d[i]-v)*.64);
        for(const obstacle of propColl)assert.equal(collideOne(obstacle,x,z,.86,.19,1.86),null);
    }
    for(const m of [solid,roof,detail]) assert.ok(m.ic>0 && m.p.subarray(0,m.vc*3).every(Number.isFinite));
});

test('18109 carport leaves its lane open under the low roof and preserves the high ridge',()=>{
    const c=lakeHomes().collision.find(r=>r.sourceId==='w647217422');
    const [low,high]=c.passageSolids;
    assert.equal(low.y1,2.47);
    assert.equal(high.y0,low.y1);
    assert.equal(low.polys.length,5);
    assert.equal(high.polys[0],c.poly);
    const section=u=>[0,1].map(j=>((1-u)*(c.poly[0][j]+c.poly[1][j])+u*(c.poly[3][j]+c.poly[2][j]))/2);
    const bay=section(.145), home=section(.645);
    assert.ok(!low.polys.some(p=>pointInPolygon(...bay,p)));
    assert.ok(pointInPolygon(...home,low.polys[0]));
    near(c.roofHeightAt(...bay),2.85,.03);
    near(c.roofHeightAt(...home),4.2,.03);
    assert.equal(collideOne(c,...bay,.9,.2,2),null);
    assert.ok(collideOne(c,...bay,.9,.2,2.5));
    assert.ok(collideOne(c,...home,.25,.2,1.8));
});

test('Bow Lake source dimensions and revised outlines supersede the photographed fit',()=>{
    const current=at('w647215676');
    const trial=(change,tags={},supplement={})=>{
        const b={...current,bowLake:undefined,...change};
        applyBowLake(key,[b],{[b.sourceId]:tags},{[b.sourceId]:supplement});
        return !!b.bowLake;
    };
    assert.ok(trial({}));
    assert.ok(!trial({},{height:'3.5'}));
    assert.ok(!trial({}, {}, {'roof:shape':'gabled'}));
    assert.ok(!trial({minH:1}));
    assert.ok(!trial({passages:[{}]}));
    assert.ok(!trial({ring:current.ring.map(([x,z])=>[x,z+.1])}));
});

test('SeaTac sections agree with the survey and produce valid roofs and colliders', () => {
    const file = new URL('../research/evidence/seattle-seatac/roof-sections.csv', import.meta.url);
    const [header,...lines] = fs.readFileSync(file,'utf8').trim().split(/\r?\n/);
    const columns = header.split(',');
    const ledger = lines.map(line => {
        const values = line.split(',');
        assert.equal(values.length,columns.length);
        return Object.fromEntries(columns.map((name,i)=>[name,values[i]]));
    });
    assert.deepEqual(ledger.map(row=>row.osm).sort(),Object.keys(rows).sort());
    assert.equal(visible.length,ledger.length);
    assert.ok(solid.ic && roof.ic);
    for (const r of ledger) {
        const id = r.osm, b = at(id), p = b.roofProfile, c = collider(b);
        const before = data.buildingRoofProfiles[b.i];
        assert.equal(before.heightSource,'style estimate',id);
        near(before.totalM,+r.packedM);
        assert.ok(!b.skip && !b.dropped && b.reviewedHeight,id);
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.ok(+r.roofReturns >= 45 && +r.groundReturns >= 300,id);
        if (/p(50|75|95)$/.test(r.selection) && !r.selection.startsWith('city')) {
            near(+r.selectedM,+r['roofP'+r.selection.slice(-2)] - r.groundP50,.002);
        }
        if (r.selection.endsWith('low-grade')) {
            near(+r.selectedM,+r['roofP'+r.selection.slice(1,3)] - r.groundP10,.002);
        }
        near(+r.selectedM,b.h,.051);
        if (b.levels) assert.equal(b.levels,+r.cityFloors,id);
        assert.equal(p.heightSource,'LiDAR estimate',id);
        assert.equal(p.shape,rows[id].roofShape || 'flat',id);
        assert.deepEqual(p.raw,before.raw);
        assert.deepEqual(p.originalOSM,before.originalOSM);
        assert.ok(validRoofProfile(p,b.h,b.minH),id);
        assert.equal(c.y1,b.h,id);
        const mesh = roofMesh(b.ring,b.holes,p,triangulate);
        assert.ok(mesh.faces.length,id);
        const points = mesh.faces.flat();
        for (const [x,y,z] of points) {
            assert.ok(Number.isFinite(x+y+z) && y>=p.eavesM-1e-5 && y<=b.h+1e-5,id);
        }
        const [x,y,z] = points.reduce((best,v)=>v[1]>best[1]?v:best);
        near(y,b.h);
        near(c.roofHeightAt(x,z),y);
    }
    assert.equal(at('w433205177').year,2000);
    assert.equal(at('w1167133006').style,'glass');
});

test('the crosswise gables peak across the short side and the Windsor shed falls to both eaves', () => {
    for (const id of ['w647568623','w647569641']) {
        const b = at(id), p = b.roofProfile, [x,z] = b.c;
        const original = data.buildingRoofProfiles[b.i];
        const [u,v] = original.axis;
        near(u*p.axis[0]+v*p.axis[1],0);
        assert.ok(p.high-p.low > original.high-original.low);
        const height = collider(b).roofHeightAt;
        near(height(x+u,z+v),b.h);
        near(height(x-u,z-v),b.h);
        for (const sign of [-1,1]) {
            const offset = (p.high-p.low)*.4*sign;
            near(height(x+offset*p.axis[0],z+offset*p.axis[1]),b.h-p.riseM*.8);
        }
    }
    const shed = at('w647568722'), height = collider(shed).roofHeightAt;
    near(height(...shed.ring[0]),2.6);
    near(height(...shed.ring[1]),2.6);
    near(height(...shed.c),3.2);
});

test('18113 low gable and south cover keep both the original walls and an open bay',()=>{
    const ids=['w647216805'];
    const {bRecs:[b],collision,propColl} = lakeHomes(false,ids);
    assert.equal(b.bowLake,b.ring);
    assert.equal(b.roofProfile.shape,'gabled');
    near(b.roofProfile.eavesM,3.1);
    const cover=collision.find(c=>c.canopy);
    near(cover.y0,2.39);
    near(cover.y1,2.55);
    assert.equal(propColl.length,3);
    assert.ok(propColl.every(p=>pointInPolygon(p.x,p.z,cover.poly)));
    assert.equal(collideOne(cover,cover.x,cover.z,.8,.24,2),null);
    assert.ok(collideOne(cover,cover.x,cover.z,.8,.24,2.3));
    assert.ok(!lakeHomes(true,ids).collision.some(c=>c.canopy));
});

test('SeaTac service structures retain their source rings without fabricated tenants',()=>{
    const ids=['w647567754','w647567992','w1276579146','w1340862557'];
    const {bRecs,collision,solid,roof}=lakeHomes(false,ids);
    for (const b of bRecs) {
        assert.equal(b.seatacService,b.ring,b.sourceId);
        assert.equal(b.style,'plain');
        assert.equal(b.flags&1,0);
        assert.equal(b.reviewedColour,undefined);
        assert.equal(collision.find(c=>c.sourceId===b.sourceId).poly,b.ring);
    }
    for (const m of [solid,roof]) assert.ok(m.ic && m.p.subarray(0,m.vc*3).every(Number.isFinite));
    const link=bRecs.at(-1);
    assert.deepEqual(link.roofProfile.raw,{'building:levels':'1'});
    assert.equal(link.roofProfile.heightSource,'OSM building:levels estimate');
    assert.equal(link.roofProfile.riseM,0);
    assert.equal(link.h,3.2);
    const orig=data.buildingRoofProfiles[link.i];
    const probe={...link,seatacService:undefined,h:orig.totalM,roofProfile:orig};
    fitSeatacService(key,[probe],{[link.sourceId]:{'roof:shape':'gabled'}});
    assert.equal(probe.seatacService,undefined);
    assert.equal(probe.roofProfile,orig);
});

test('Hilton Cascade link slopes west above the two passage bands',()=>{
    const id='w1035290129';
    const {bRecs:[link],solid,collision:[c]}=lakeHomes(false,[id]);
    assert.equal(link.seatacService,link.ring);
    assert.equal(link.flags & 1,0);
    assert.equal(link.reviewedColour,undefined);
    assert.equal(c.poly,link.ring);
    near(c.roofHeightAt(...link.ring[1]),5.2);
    near(c.roofHeightAt(...link.ring[5]),5.5);
    const ys=new Set();
    for (let i=0;i<solid.vc;i++) ys.add(+solid.p[3*i+1].toFixed(2));
    for (const y of [.96,2.96,3.81,5.2,6.12]) assert.ok(ys.has(y),'missing surface at '+y);
    const changed={...link,seatacService:undefined,ring:link.ring.slice()};
    changed.ring[0]=[link.ring[0][0]+.1,link.ring[0][1]];
    fitSeatacService(key,[changed]);
    assert.equal(changed.seatacService,undefined);
});

test('the hotel and both drive-through passages retain their packed openings', () => {
    for (const id of ['w314940622','w433205177','w433205180']) {
        const b = at(id), [p] = b.passages, [source] = data.buildingPassages[b.i];
        for (const k of ['sourceRoadId','clearanceM','widthM']) assert.equal(p[k],source[k]);
        assert.ok(p.ceilingM < b.roofProfile.eavesM);
        const [lower,upper] = collider(b).passageSolids;
        assert.equal(lower.y1,p.ceilingM);
        assert.equal(upper.y0,p.ceilingM);
        assert.equal(upper.y1,b.h);
    }
});

test('a new OSM dimension supersedes the complete individual review', () => {
    for (const sourceId of Object.keys(rows)) {
        const i = data.buildingIds.indexOf(sourceId);
        for (const change of [{height:'8'}, {'building:levels':'2'}, {'roof:orientation':'along'},
            {'roof:angle':'12'}, {'roof:shape':'flat'}, {min_height:'2'}]) {
            const roofProfile = data.buildingRoofProfiles[i];
            const b = { sourceId, roofProfile, h:roofProfile.totalM, ring:data.buildingFootprints[i] };
            const audit = applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:change}});
            assert.deepEqual(audit.osmKept,[sourceId]);
            assert.equal(b.h,roofProfile.totalM);
            assert.equal(b.roofProfile,roofProfile);
            assert.equal(b.reviewedHeight,undefined);
        }
    }
});
