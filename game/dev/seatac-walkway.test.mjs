import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applySeatacCanopies } from '../src/seatac-canopies.js';
import { applyBoardingRamp } from '../src/seatac-walkway.js';
import { roofSignature, validRoofProfile } from '../src/building-roofs.js';
import { signatureMatcher } from '../src/district-pack.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { distPointSeg, pointInPolygon } from '../src/util.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { centroid, polysCross, signedArea, TILE } from '../src/world-shared.js';

const data = readDistrictData(new URL('../data/seattle-seatac.bin.gz', import.meta.url));
const key = 'seattle-seatac', sourceId = 'w1166065553';
const rampId = 'w1166065552';
const i = data.buildingIds.indexOf(sourceId), ring = data.buildingFootprints[i];
function record(id=sourceId) {
    const i = data.buildingIds.indexOf(id), ring = data.buildingFootprints[i];
    const xs = ring.map(p=>p[0]), zs = ring.map(p=>p[1]);
    const row = data.buildings[i];
    return { i, sourceId:id, ring, c: centroid(ring), holes: data.buildingHoleFootprints?.[i] || [],
        x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs),
        h: data.buildingDimensions[i]?.[0] ?? row[1]/10, minH: data.buildingDimensions[i]?.[1] ?? row[2]/10,
        flags: row[5], levels: row[6], heightSourceCode: data.buildingInfo[i*5+4],
        roofProfile: data.buildingRoofProfiles[i], roofColour: data.strings[row[8]] };
}

test('the C2 walkway review yields to source dimensions and only matches the reviewed apron outline', () => {
    for (const change of [{ levels: 1 }, { minH: 1 }, { heightSourceCode: 0 }, { sourceId: 'w1166065552' },
        { ring: [...ring].reverse() }, { ring: ring.slice(1) }, { roofProfile: { ...record().roofProfile, heightSource: 'OSM height' } }]) {
        const b = { ...record(), ...change };
        applySeatacCanopies(key,[b]);
        assert.equal(b.canopy, undefined);
    }
    const b = record();
    applySeatacCanopies('seattle-bellevue',[b]);
    applySeatacCanopies(key,[b], { [sourceId]: { 'building:levels': '2' } });
    assert.equal(b.canopy, undefined);
});

test('C2 keeps the complete round-ended roof with clear floor space, physical side rails and framed gates', () => {
    const b = record(), oldProfile = b.roofProfile;
    applySeatacCanopies(key,[b],data.buildingSourceTags);
    assert.equal(b.canopy?.boardingWalkway,true);
    assert.equal(b.ring,ring);
    assert.equal(oldProfile.totalM,8.7);
    assert.equal(b.h,4);
    assert.ok(validRoofProfile(b.roofProfile,b.h,b.minH));
    const cell = { roof: new MeshBuilder(), solid: new MeshBuilder(true) }, collision = [], propColl = [];
    const roofProfileAudit = { surfacesRejected: [] }, bRecs = Array(i).fill({skip:true}).concat(b);
    const obbPoly = ({ x,z,hw,hd,angle }) => {
        const c = Math.cos(angle), s = Math.sin(angle);
        return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) => [x+u*hw*c+v*hd*s,z-u*hw*s+v*hd*c]);
    };
    buildExtrusion({ data, city: { id: 'seattle' }, distId: 'seatac', bRecs, wallTris: 0, collision, propColl,
        roofSignatureMatch: source => signatureMatcher(roofSignature(source)),
        roofProfileAudit, obbPoly, str: i => data.strings[i] || '', cellOf: () => cell });
    assert.equal(roofProfileAudit.canopies.native[0].sourceId,sourceId);
    assert.equal(collision.length,1);
    assert.equal(collision[0].poly,ring);
    assert.equal(collision[0].minH,3.74);
    assert.equal(collision[0].h,4);
    assert.equal(propColl.filter(p=>p.kind==='boarding-gate').length,3);
    assert.equal(propColl.filter(p=>p.kind==='boarding-rail').length,6);
    assert.ok(propColl.filter(p=>p.kind==='canopy-support').length>=30);
    for (const p of propColl) {
        assert.equal(p.sourceId,sourceId);
        assert.ok(p.poly.every(([x,z])=>pointInPolygon(x,z,ring)),p.kind);
        assert.ok(!pointInPolygon(...b.c,p.poly));
        if (p.kind === 'canopy-support') {
            const ys = [];
            for (let j=0; j<cell.solid.vc*3; j+=3) {
                if (Math.hypot(cell.solid.p[j]-p.x,cell.solid.p[j+2]-p.z)<.12) ys.push(cell.solid.p[j+1]);
            }
            assert.equal(Math.min(...ys),0);
            assert.ok(Math.abs(Math.max(...ys)-b.minH)<.001);
        }
    }
    for (const [x,z] of ring) {
        assert.ok(Array.from({ length: cell.roof.vc }, (_,i)=>3*i).some(k=>
            Math.hypot(x-cell.roof.p[k],4-cell.roof.p[k+1],z-cell.roof.p[k+2])<.001));
    }
    assert.ok(cell.solid.ic+cell.roof.ic<3*1400);
});

test('the enclosed C2 ramp yields to source dimensions and is never classified as an open canopy', () => {
    const { ring } = record(rampId);
    for (const update of [{ levels: 1 }, { minH: 1 }, { assembly:true }, { sourceId }, { ring:ring.slice(1) },
        { ring:[...ring].reverse() }, { heightSourceCode:1 }, { canopy:{} }, { holes:[ring] }]) {
        const b = { ...record(rampId), ...update };
        applyBoardingRamp(key,[b]);
        assert.equal(b.boardingRamp, undefined);
    }
    const b = record(rampId);
    applySeatacCanopies(key,[b]);
    applyBoardingRamp('seattle-bellevue',[b]);
    applyBoardingRamp(key,[b],{ [rampId]:{ height:'10' } });
    assert.equal(b.boardingRamp,undefined);
    assert.equal(b.canopy,undefined);
    assert.equal(b.h,8.7);
});

test('C2 glass hall and signed lift preserve the footprint, walkway seam and four roof elevations', () => {
    const b = record(rampId), old = b.roofProfile, { ring:plan } = b;
    applyBoardingRamp(key,[b],data.buildingSourceTags);
    assert.equal(b.boardingRamp,plan);
    assert.equal(old.totalM,8.7);
    assert.ok(validRoofProfile(b.roofProfile,b.h,b.minH));
    assert.deepEqual(plan.slice(6,9),[ring[19],ring[20],ring[0]]);
    const terminal = data.buildingFootprints[data.buildingIds.indexOf('w23772634')];
    assert.deepEqual(plan.slice(1,3),terminal.slice(283,285).reverse());
    const solid = new MeshBuilder(true), roof = new MeshBuilder(), collision = [], boards = [];
    buildExtrusion({ data, city:{ id:'seattle' }, distId:'seatac', bRecs:Array(b.i).fill({skip:true}).concat(b),
        wallTris:0, collision, str:i=>data.strings[i] || '', cellOf:()=>({ solid,roof }),
        signs:{ get:text=>text }, addSignQuad:(_,x,z,angle,side,w,h,y,text)=>boards.push({ x,z,y,h,angle,text }) });
    assert.equal(boards.length,1);
    const board = boards[0];
    assert.equal(board.text,'C2');
    assert.ok(Math.sin(board.angle)<0 && Math.cos(board.angle)>0);
    assert.ok(board.y-board.h/2>7.4 && board.y+board.h/2<9.9);
    assert.ok(distPointSeg(board.x,board.z,...plan[5],...plan[6]).d<.001);
    assert.equal(collision.length,1);
    const body = collision[0];
    assert.equal(body.poly,plan);
    assert.equal(body.h,9.9);
    assert.equal(body.minH,0);
    assert.equal(body.roofHeightAt(...plan[8]),4);
    assert.equal(body.roofHeightAt(...plan[7]),4);
    assert.equal(body.roofHeightAt(...plan[6]),3.4);
    assert.equal(body.roofHeightAt(...plan[6],.6),4);
    assert.equal(body.roofHeightAt(...plan[5]),9.9);
    assert.equal(body.roofHeightAt(...b.c),7.4);
    assert.equal(body.roofHeightAt(...ring[2]),null);
    let area = 0;
    for (let j=0; j<roof.ic; j+=3) {
        const tri = [0,1,2].map(k=>3*roof.i[j+k]);
        const pts = tri.map(k=>[roof.p[k],roof.p[k+2]]);
        const top = body.roofHeightAt(...centroid(pts));
        assert.ok(tri.every(k=>Math.abs(roof.p[k+1]-top)<.001));
        area += Math.abs(signedArea(pts));
    }
    assert.ok(Math.abs(area-Math.abs(signedArea(plan)))<.01);
    const glass = rgb('#8fa9a1');
    assert.ok(solid.t.subarray(0,solid.vc).some((tile,j)=>tile===TILE.glass && glass.every((v,k)=>solid.c[3*j+k]===v)));
    assert.ok(solid.t.subarray(0,solid.vc).every(tile=>tile===TILE.glass || tile===-1));
    const slopes = new Set();
    for (let j=0; j<solid.ic; j+=3) {
        for (let i=0; i<3; i++) {
            const a = solid.i[j+i]*3, d = solid.i[j+(i+1)%3]*3;
            const length = Math.hypot(solid.p[a]-solid.p[d],solid.p[a+2]-solid.p[d+2]);
            const rise = Math.abs(solid.p[a+1]-solid.p[d+1]);
            if (length>22 && Math.abs(rise/length-.05)<.0001) slopes.add(Math.min(solid.p[a+1],solid.p[d+1]));
        }
    }
    // The projecting edge and two visible rails all follow the Port's 1:20 slope.
    assert.equal(slopes.size,6);
    assert.ok(solid.ic+roof.ic<3*850);
});

for (const id of [sourceId,rampId]) test('C2 '+id+' clears packed SeaTac road lanes and sidewalks', () => {
    const { ring } = record(id);
    const nodes = data.roadNodePositions, node = n => [nodes[2*n],nodes[2*n+1]];
    let clearance = Infinity;
    for (const [index,row] of data.roads.entries()) {
        const dimensions = data.roadWidths?.[index];
        const half = Math.max(dimensions?.leftM || 0, dimensions?.rightM || 0,
            Math.max(row[2],row[3])*row[5]/10 + Math.max(0,row[4])/20);
        for (let j=11; j<row.length; j++) {
            const a = node(row[j-1]), d = node(row[j]);
            assert.ok(!polysCross([a,d],ring) && !pointInPolygon(...a,ring));
            for (const [k,p] of ring.entries()) {
                const q = ring[(k+1)%ring.length];
                const gap = Math.min(distPointSeg(...p,...a,...d).d,distPointSeg(...a,...p,...q).d,distPointSeg(...d,...p,...q).d);
                clearance = Math.min(clearance,gap-half-row[6]/10);
            }
        }
    }
    assert.ok(clearance>7 && Number.isFinite(clearance));
});
