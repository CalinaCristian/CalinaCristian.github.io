import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { spotHeightData, spotWallData } from '../src/spots/wall-review.js';
import { SEATTLE_VISIT_HEIGHTS } from '../src/spots/seattle-visit-heights.js';
import { FREMONT_PERMIT_HEIGHTS } from '../src/spots/fremont-permit-heights.js';
import { distPolyline } from '../src/spots/kit.js';
import { roadWidth } from '../src/spots/osm.js';
import { localAssets } from './spot-test-assets.mjs';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/fremont-troll.json', import.meta.url)));
const ledger = readFileSync(new URL('../research/evidence/seattle-visits/permit-heights.csv', import.meta.url), 'utf8')
    .trim().split(/\r?\n/).slice(1).map(s=>s.split(','));

test('Fremont replacement homes preserve the plan and defer to mapped changes', () => {
    const data=read(), reviewed=spotHeightData(data), rendered=spotWallData(reviewed);
    assert.equal(ledger.length,13);
    assert.equal(new Set(ledger.map(r=>r[0])).size,13);
    assert.equal(Object.keys(FREMONT_PERMIT_HEIGHTS).length,13);
    for (const [id,,floors,target,,shape,,date,permit,photo] of ledger) {
        assert.ok(!(id in SEATTLE_VISIT_HEIGHTS[data.id]));
        assert.ok(date>'2021-12-31');
        assert.match(permit,/^https:\/\/data\.seattle\.gov\/resource\/76t5-zqzr\.json\?permitnum=\d+-CN$/);
        assert.match(photo,/^https:\/\/blue\.kingcounty\.com\/Assessor\/eRealProperty\/MediaHandler.aspx\?Media=\d+$/);
        const i=data.buildings.findIndex(b=>b.id===id), b=data.buildings[i], m=reviewed.buildings[i];
        assert.equal(m.poly,b.poly);
        assert.deepEqual([+floors,shape],[3,'flat']);
        assert.deepEqual([m.reviewedFloors,m.estimatedRoof,m.estimatedHeight],[3,'flat',+target]);
        assert.equal(rendered.buildings[i].k,'residential');
        assert.equal(b.estimatedHeight,undefined);
        for (const patch of [{k:'retail'},{h:7},{lv:4},{minH:0},{minLv:0},{roofH:2},{roof:'gabled'},
            {shop:'cafe'},{amenity:'garage'},{part:true},{hasParts:true},{addr:'9 Main St'},
            {poly:b.poly.slice().reverse()},{poly:b.poly.map(([x,z],j)=>[x+(j===3?.1:0),z])}]) {
            const model={id:data.id,buildings:[{...b,...patch}]};
            assert.equal(spotHeightData(model),model,id);
        }
    }
});

test('Fremont replacement façades meet the signed native roofs and keep the N 35th walk clear',async t=>{
    localAssets(t);
    const data=read(),visit=await loadSpot(data.id,null,{data});
    try {
        const {ctx}=visit, B=ctx.extras.buildings;
        assert.equal(B.sourceGeometry.cacheHit,true);
        const group=visit.scene.getObjectByName('fremont-replacement-homes');
        assert.deepEqual(group.userData.fronts,ledger.map(r=>r[0]));
        assert.equal(group.children.length,1);
        const g=group.children[0].geometry;
        for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite));
        assert.ok(g.index.count/3<8000);
        group.updateMatrixWorld(true);
        const edges=[[1,0],[1,0],[1,0],[1,0],[2,1],[1,0],[1,0],[2,1],[0,3],[2,1],[3,2],[0,3],[1,0]];
        const elevations=[];
        for(const [i,[id,,,target,datum]] of ledger.entries()) {
            const m=B.sourceMembers.find(v=>v.source===id);
            assert.ok(Math.abs(m.top-(+target+ +datum-data.origin.elev))<.001,id);
            assert.ok(B.colliders.some(c=>c.sources?.includes(id)&&Math.abs(c.y1-m.top)<.001),id);
            elevations.push(m.top);
            const p=data.buildings.find(b=>b.id===id).poly;
            const [a,b]=edges[i], [x,z]=p[a], [px,pz]=p[b];
            const w=Math.hypot(px-x,pz-z), u=(px-x)/w,v=(pz-z)/w;
            const ray=new Raycaster(new Vector3((x+px)/2-v,(m.top-2),(z+pz)/2+u),new Vector3(v,0,-u));
            const [hit]=ray.intersectObject(group,true);
            assert.ok(hit && hit.distance<1 && hit.distance>.45,id);
        }
        assert.ok(Math.max(...elevations.slice(0,4))-Math.min(...elevations.slice(0,4))<.005);
        assert.ok(Math.abs(elevations[8]-elevations[9])<.001);
        const street=data.ways.find(w=>w.id==='w10425972');
        const walls=ctx.colliders.filter(c=>c.detail==='35th-terrace');
        assert.equal(walls.length,12);
        for(const c of walls) {
            assert.ok(c.y1>c.y0 && c.hw>0 && c.hd>0);
            assert.ok(distPolyline(c.x,c.z,street.pts).d-roadWidth(street)/2-c.r>2,c.source);
        }
    }finally{visit.dispose();}
});
