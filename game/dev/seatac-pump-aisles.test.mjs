import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CITIES } from '../src/cities.js';
import { loadDistrictGraph } from '../src/world-district-graph.js';
import { buildRoadGraphAids } from '../src/world-road-graph.js';
import { SharedLaneGate } from '../src/shared-lanes.js';
import { emitFuelForecourt } from '../src/fuel-forecourt.js';
import { seatacPumpAisles, westPumpCentre } from '../src/seatac-pump-aisles.js';
import { applySeatacCanopies } from '../src/seatac-canopies.js';
import { collideBuildings } from '../src/world-collide.js';
import { pointInPolygon } from '../src/util.js';

async function district(t) {
    t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(new URL(url))));
    const g = await loadDistrictGraph({city:{...CITIES.seattle},opts:{district:'seatac'}});
    buildRoadGraphAids(g);
    return g;
}
const roof = (data,sourceId) => {
    const i = data.buildingIds.indexOf(sourceId), [h,minH] = data.buildingDimensions[i];
    const b = {i, sourceId, h, minH, ring:data.buildingFootprints[i], holes:[],
        heightSourceCode:data.buildingInfo[5*i+4], levels:data.buildings[i][6],
        roofProfile:data.buildingRoofProfiles[i], canopy:data.buildingCanopies[i]};
    applySeatacCanopies('seattle-seatac',[b],data.buildingSourceTags);
    return b;
};
function distance(x,z,e) {
    const t = Math.min(e.len,Math.max(0,(x-e.a.x)*e.dirx+(z-e.a.z)*e.dirz));
    return Math.hypot(x-e.a.x-t*e.dirx,z-e.a.z-t*e.dirz);
}

test('Shell pairs retain two-way access, shared approach joins and a clear 13-foot vehicle path past the pumps', async t => {
    const { data, edges } = await district(t);
    const source = e=>data.roadSourceGeometry[e.road]?.sourceId;
    const shared = edges.filter(e=>e.sharedLaneSource?.pumpAisle);
    assert.equal(new Set(shared.map(source)).size,12);
    assert.equal(shared.length,14);
    assert.ok(!edges.find(e=>source(e)==='w926139372').sharedLane);
    const gate = new SharedLaneGate(edges);
    for (const e of shared) {
        assert.ok(e.drivable && !e.oneway && e.publicDrive && e.throughAccess);
        assert.equal(e.lanesF,1);
        assert.equal(e.lanesB,1);
        assert.equal(e.wR,1.5);
        assert.equal(e.wL,1.5);
        assert.ok(gate.byEdge.has(e));
        assert.equal(data.sharedLanes?.[e.road],undefined);
        if (data.roadSourceGeometry[e.road].tags.covered) {
            for (const n of [e.a,e.b]) {
                const join = n.edges.filter(other=>other!==e && !other.virtual);
                assert.equal(join.length,1);
                assert.ok(join[0].sharedLane && join[0].halfW===e.halfW);
            }
        }
    }
    for (const [id,wayIds,width] of [['w647566814',['w926139378','w926139380'],.7],['w647569414',['w926139374','w926139376'],1.1]]) {
        const b = roof(data,id);
        const lanes = shared.filter(e=>wayIds.includes(source(e)));
        assert.equal(lanes.length,2);
        const st = {name:'Shell',review:{id},colours:['white','red','yellow'],ring:b.ring,pumpAisles:lanes.map(source),
            lanes:lanes.map(e=>[[e.a.x,e.a.z],[e.b.x,e.b.z]]),laneDir:[lanes[0].dirx,lanes[0].dirz]};
        const boxes = [], pumps = [], posts = b.canopy.posts.map(([x,z])=>({x,z,r:.25*Math.SQRT1_2,h:b.minH,prop:true}));
        const env = {rgb:x=>x,cellOf:()=>({solid:{box:(...a)=>boxes.push(a)}}),baseY:()=>.14,
            blocked:(x,z,r)=>shared.some(e=>distance(x,z,e)<e.halfW+.25+r),
            addCollider:(x,z,r)=>pumps.push({x,z,r,h:3,prop:true})};
        const result = emitFuelForecourt(env,st);
        assert.equal(result.islands,1,id);
        assert.equal(boxes[0][3],width);
        assert.equal(posts.length,2);
        assert.equal(pumps.length,2);
        assert.ok(b.minH > 13*.3048+.24);
        for (const q of posts.concat(pumps)) {
            assert.ok(pointInPolygon(q.x,q.z,b.ring));
            for (const e of shared) assert.ok(distance(q.x,q.z,e)>e.halfW+q.r,source(e));
        }
        for (const e of lanes) {
            for (let s=0;s<e.len;s+=.25) {
                const x=e.a.x+s*e.dirx, z=e.a.z+s*e.dirz;
                assert.equal(collideBuildings([...posts,...pumps],x,z,1,.24,13*.3048),null);
            }
        }
        assert.equal(emitFuelForecourt({...env,blocked:()=>true},st).islands,0);
        assert.equal(westPumpCentre({...st,lanes:st.lanes.slice(1)}),undefined);
        assert.equal(westPumpCentre({...st,pumpAisles:[]}),undefined);
    }
});

test('a width, lane count, direction or plan change cancels the paired estimate without altering the pack', async t => {
    const {data,nodeArr} = await district(t);
    const i = data.roads.findIndex((_,j)=>data.roadSourceGeometry[j]?.sourceId==='w926139380');
    const src = data.roadSourceGeometry[i];
    for (const alteration of [
        {district:{id:'bellevue'}}, {buildingCanopies:[]},
        {roadWidths:{[i]:{widthM:4}}},{sharedLanes:{[i]:{widthM:2.9}}},
    ]) assert.equal(seatacPumpAisles({...data,...alteration},nodeArr),undefined);
    for (const update of [
        {tags:{...src.tags,width:'4'}},{tags:{...src.tags,lanes:'2'}},{tags:{...src.tags,oneway:'yes'}},
        {sourceId:'w42'},{projected:[src.projected[0],[0,0]]},
    ]) {
        const roadSourceGeometry = {...data.roadSourceGeometry,[i]:{...src,...update}};
        assert.equal(seatacPumpAisles({...data,roadSourceGeometry},nodeArr),undefined);
    }
    const nodes = nodeArr.slice();
    nodes[data.roads[i][10]]={x:0,z:0};
    assert.equal(seatacPumpAisles(data,nodes),undefined);
    assert.equal(seatacPumpAisles(data,nodeArr).size,12);
});
