import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { SEATAC_SECTIONS } from '../src/building-review-seatac-sections.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { buildBuildingsLandmarks } from '../src/world-buildings.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { PALETTES, ROOF_COL } from '../src/world-shared.js';
import { applyBowLake } from '../src/seatac-bow-lake.js';
import { fitSeatacService, emitSeatacService } from '../src/seatac-service-buildings.js';
import { pointInPolygon } from '../src/util.js';
import { collideOne } from '../src/world-collide.js';
import { emitConcourseBStairs } from '../src/seatac-concourse-b.js';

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
    const front = (u,depth) => c.poly[1].map((v,j)=>v+
        (c.poly[2][j]-v)*u/12.71+(c.poly[0][j]-v)*depth/15.56);
    near(c.roofHeightAt(...front(6.65,.2)),3.79,.025);
    near(c.roofHeightAt(...front(8.5,1.4)),4.2,.09);
    for (let u=3.74;u<12.6;u+=.15) {
        for (const d of [.03,.48,.76,.79,1.1]) {
            const height=c.roofHeightAt(...front(u,d));
            assert.ok(height>=3.05-1e-5 && height<=4.2);
        }
    }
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

test('Concourse B keeps the apron clear under the suspended stair landing and between flights',()=>{
    const id='w1166103696', b=at(id);
    const {collision,solid,roof,detail}=lakeHomes(false,[id]);
    assert.equal(roof.ic,0);
    for(const m of [solid,detail]){
        assert.ok(m.ic>0);
        for(let i=0;i<m.vc*3;i+=3){
            const [x,y,z]=m.p.subarray(i,i+3);
            assert.ok(y>=0 && y<=b.h+.001 && pointInPolygon(x,z,b.ring),[x,y,z].join());
        }
    }
    const blocked=(x,z,y=0,height=1.8)=>collision.some(c=>collideOne(c,x,z,.2,y,height));
    assert.ok(!blocked(-1393,892.5));
    assert.ok(blocked(-1393,892.5,3.99,.1));
    assert.ok(!blocked(-1393,892.5,4.26));
    assert.ok(blocked(-1395.28,892.5,4.26));
    assert.ok(!blocked(-1391.1,892.5,0,7));
    for(const z of [885.4,899.8]){
        assert.ok(!blocked(-1391,z));
        assert.ok(blocked(-1391,z,1.95,.1));
    }
    const steps=collision.filter(c=>c.minHeightAt && c.hw>.5);
    assert.equal(steps.length,4);
    for(const c of steps){
        const direction=c.roofHeightAt(c.x,c.z+c.hd)>c.roofHeightAt(c.x,c.z-c.hd)?1:-1;
        const [start,n]=c.y1<3?[0,13]:[2.18,12];
        const dz=2*c.hd/n*direction;
        for(let i=0;i<n;i++){
            const z=c.z-direction*c.hd+(i+.5)*dz, y=start+(c.y1-start)*(i+1)/n;
            near(c.roofHeightAt(c.x,z),y);
            assert.ok(collideOne(c,c.x,z,.01,y-.01,.02));
            assert.equal(collideOne(c,c.x,z,.01,y+.01,.02),null);
            assert.equal(collideOne(c,c.x,z,.01,y-.55,.08),null);
        }
    }
});

test('Concourse B reverts to the standard extrusion if the assessed outline or source data changes',()=>{
    const b=at('w1166103696');
    const cell={solid:new MeshBuilder(true),detail:new MeshBuilder()};
    const trial=(change,tags)=>emitConcourseBStairs({...b,...change},cell,[],tags);
    assert.ok(!trial({sourceId:'w1167169467'}));
    assert.ok(!trial({ring:b.ring.map(([x,z])=>[x+.1,z])}));
    assert.ok(!trial({minH:1}));
    assert.ok(!trial({sourceColour:'#dfdfdf'}));
    assert.ok(!trial({passages:[{}]}));
    assert.ok(!trial({},{building:'roof'}));
    assert.ok(!trial({},{height:'6.8'}));
    assert.ok(!trial({roofProfile:{...b.roofProfile,originalOSM:{'roof:shape':'hipped'}}}));
    assert.equal(cell.solid.ic+cell.detail.ic,0);
    assert.ok(trial({},{building:'yes'}));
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
        if (id==='w1166103696'){
            // This profile records the frame's upper envelope. The stairs
            // have many short colliders and no single solid box or roof.
            const parts=collision.filter(c=>c.sourceId===id);
            near(Math.max(...parts.map(c=>c.y1)),b.h);
            for(const part of parts){
                assert.ok(part.y0>=0 && part.y1>part.y0 && part.y1<=b.h);
                assert.ok(part.poly.every(([x,z])=>pointInPolygon(x,z,b.ring)));
            }
            continue;
        }
        assert.equal(c.y1,b.h,id);
        const mesh = roofMesh(b.ring,b.holes,p,triangulate);
        assert.ok(mesh.faces.length,id);
        const points = mesh.faces.flat();
        for (const [x,y,z] of points) {
            assert.ok(Number.isFinite(x+y+z) && y>=p.eavesM-1e-5 && y<=b.h+1e-5,id);
        }
        const [x,y,z] = points.reduce((best,v)=>v[1]>best[1]?v:best);
        near(y,b.h);
        // The western 2 m of Windsor is a separate porch, shifting the
        // centre of the gable 1 m east within the same overall roof ring.
        near(c.roofHeightAt(id==='w647568722' ? x+1 : x,z),y);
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
    near(height(shed.c[0]+1,shed.c[1]),3.2);
    near(height(...shed.c),3.2-.6/(shed.c[0]-shed.ring[1][0]-1));
});

test('Windsor porch has a level low roof, paired slopes and clearance between three posts',()=>{
    const id='w647568722';
    const {bRecs:[shed],collision:[c],solid,roof}=lakeHomes(false,[id]);
    assert.equal(shed.seatacService,shed.ring);
    assert.equal(c.poly,shed.ring);
    const [[east,north],[west],[,south]]=shed.ring, ridge=(east+west+2)/2;
    const [base,upper]=c.passageSolids;
    assert.equal(base.polys.length,4);
    assert.equal(upper.polys[0],shed.ring);
    near(base.y1,upper.y0);
    for(let z=north+.08;z<south;z+=.32){
        for (const offset of [.6,1,1.4]) {
            near(c.roofHeightAt(west+offset,z),2.6);
            assert.equal(collideOne(c,west+offset,z,.21,.18,1.82),null);
            assert.ok(collideOne(c,west+offset,z,.21,.18,2.36));
        }
        assert.ok(collideOne(c,west+2.35,z,.21,.18,1.82));
        near(c.roofHeightAt(ridge,z),3.2);
        near(c.roofHeightAt(ridge-1,z),c.roofHeightAt(ridge+1,z));
    }
    for(const z of [north+.19,(north+south)/2,south-.19])
        assert.ok(collideOne(c,west+.16,z,.12,.18,1.65));
    for (const m of [solid,roof]) {
        assert.ok(m.ic>0 && m.ic/3<950);
        assert.ok(m.p.subarray(0,m.vc*3).every(Number.isFinite));
    }
    for(let i=0;i<roof.vc*3;i+=3) {
        const [x,y,z]=roof.p.subarray(i,i+3);
        near(c.roofHeightAt(x,z,.001),y);
    }
});

test('the new SeaTac swatches stay on the photographed west surfaces and defer to source tags',()=>{
    const vertices=(mesh,colour)=>{
        const hits=[];
        for(let i=0;i<mesh.vc*3;i+=3) if(rgb(colour).every((v,j)=>mesh.c[i+j]===v)) hits.push(i);
        return hits;
    };
    for (const [id,colour,count] of [['w647568722','#f2d4aa',68],['w1035290129','#e7e0d0',4]]) {
        const {bRecs:[b],solid,roof}=lakeHomes(false,[id]);
        const hits=vertices(solid,colour);
        assert.equal(hits.length,count);
        assert.equal(vertices(roof,colour).length,0);
        for(const i of hits) {
            assert.ok(solid.n[i]<-.99);
            const [x,y]=solid.p.subarray(i,i+2);
            if (id==='w647568722') near(x,b.ring[1][0]+2);
            else assert.ok(y>=2.75 && y<2.961);
        }
        const mesh=new MeshBuilder(true), tag='#164013';
        emitSeatacService({...b,sourceColour:tag},mesh,rgb(tag),[]);
        assert.equal(vertices(mesh,colour).length,0);
        assert.ok(vertices(mesh,tag).length>=count);
        for (const change of [{ring:b.ring.map(([x,z])=>[x+.1,z])},{h:9},{assembly:true},
            {passages:[{}]},{overlapCut:true},{roofProfile:{...b.roofProfile,raw:{height:'4'}}}]) {
            const other={...b,seatacService:undefined,...change};
            fitSeatacService(key,[other]);
            assert.equal(other.seatacService,undefined);
        }
    }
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
    assert.equal(propColl.filter(p=>p.kind==='canopy-support').length,3);
    assert.equal(propColl.filter(p=>p.kind==='side-porch' && p.sourceId===b.sourceId).length,1);
    assert.ok(propColl.every(p=>pointInPolygon(p.x,p.z,cover.poly)));
    const porch=propColl.find(p=>p.kind==='side-porch');
    assert.ok(collideOne(porch,porch.x,porch.z,.2,.2,1.8));
    const [a,c,,d] = cover.poly;
    for (let i=0; i<20; i++) {
        const lane=a.map((n,k)=>n+(c[k]-n)*i/20+(d[k]-n)*.64);
        for(const obs of propColl) assert.equal(collideOne(obs,...lane,.85,.2,1.8),null);
    }
    assert.equal(collideOne(cover,cover.x,cover.z,.8,.24,2),null);
    assert.ok(collideOne(cover,cover.x,cover.z,.8,.24,2.3));
    assert.ok(!lakeHomes(true,ids).collision.some(c=>c.canopy));
    assert.equal(lakeHomes(true,ids).propColl.length,0);
});

test('18109 and 18113 keep separate measured siding tones and street details',()=>{
    for (const [id,colour,detailHeight] of [['w647217422','#6e7e8c',3.87],['w647216805','#718796',3.04]]) {
        const {solid,detail,roof}=lakeHomes(false,[id]);
        const swatch=rgb(colour);
        let walls=0,trim=false;
        for (const m of [solid,detail,roof]) {
            assert.ok(m.ic && m.p.subarray(0,m.vc*3).every(Number.isFinite));
            for(let k=0;k<m.vc*3;k+=3) {
                if (m===solid && swatch.every((n,i)=>m.c[k+i]===n)) walls++;
                if (m!==roof && Math.abs(m.p[k+1]-detailHeight)<.001) trim=true;
            }
        }
        assert.ok(walls>=8 && trim,id);
        assert.ok((solid.ic+roof.ic+detail.ic)/3<1650,id);
    }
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

test('Washington Memorial yard separates the two stacks from the roof and retains the flat service roof',()=>{
    const ids=['w647566885','w1299559359'];
    const {bRecs:[west,east],propColl,collision,solid,roof}=lakeHomes(false,ids);
    for (const b of [west,east]){
        assert.equal(b.style,'plain',b.sourceId);
        assert.equal(b.seatacService,b.ring);
        assert.equal(b.reviewedColour,undefined);
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.ok(validRoofProfile(b.roofProfile,b.h,b.minH));
        const c=collision.find(c=>c.sourceId===b.sourceId);
        assert.equal(c.poly,b.ring);
        near(c.roofHeightAt(...b.c),b.h);
        near(c.roofHeightAt(...b.ring[0]),b.roofProfile.eavesM,.02);
        for(const change of [{sourceRoofColour:'#ccc'},{ring:b.ring.map(([x,z])=>[x-.1,z])},{}]){
            const probe={...b,style:'house',seatacService:undefined,...change,
                roofProfile:b===west?{...b.roofProfile,riseM:.7,eavesM:3.7}:b.roofProfile};
            const tags=Object.keys(change).length?{}:{[b.sourceId]:{'roof:height':'1.3'}};
            fitSeatacService(key,[probe],{},tags);
            assert.equal(probe.seatacService,undefined);
            assert.equal(probe.style,'house');
        }
    }
    assert.equal(east.roofColour,'#b7b2ac');
    assert.equal(east.roofProfile.shape,'flat');
    assert.equal(west.roofProfile.riseM,1.3);
    assert.deepEqual(propColl.map(c=>c.y1),[6.3,6.1]);
    for(const stack of propColl){
        assert.equal(stack.kind,'roof-stack');
        assert.equal(stack.sourceId,ids[0]);
        assert.equal(collideOne(stack,stack.x,stack.z,.1,.1,1.8),null);
        assert.ok(collideOne(stack,stack.x,stack.z,.1,stack.y1-.05,.2));
        assert.equal(collideOne(stack,stack.x,stack.z,.1,stack.y1+.05,.2),null);
        for (let i=0;i<16;i++){
            const u=stack.x+Math.cos(i*Math.PI/8)*stack.r,v=stack.z+Math.sin(i*Math.PI/8)*stack.r;
            assert.ok(pointInPolygon(u,v,west.ring));
        }
    }
    for(const m of [solid,roof]) assert.ok(m.ic && m.p.subarray(0,m.vc*3).every(Number.isFinite));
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
