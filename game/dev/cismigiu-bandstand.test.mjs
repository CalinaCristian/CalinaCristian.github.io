import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { centroid, inPoly } from '../src/spots/kit.js';
import { prepareBandstand } from '../src/spots/scenes/cismigiu-bandstand.js';
import { spotWallColour } from '../src/spots/wall-review.js';
import { wallSurveys } from '../../tools/osm/wall-survey.mjs';
import { localAssets } from './spot-test-assets.mjs';

const data=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const ids=['w951763876','w951763877','w951763878'];
const buildings=ids.map(id=>data.buildings.find(b=>b.id===id));

test('Cișmigiu pavilion and kiosk matches are independent and defer to changes in the source',()=>{
    const survey=wallSurveys('spot');
    for(const b of buildings){
        const prepare=(overrides={},id='cismigiu')=>{
            const ctx={data:{...data,id,buildings:[{...b,...overrides}]},skipBuildings:new Set(),exclude:[]};
            const result=prepareBandstand(ctx);
            assert.deepEqual([...ctx.skipBuildings],result?[b.id]:[]);
            assert.deepEqual(ctx.exclude,result?[b.poly]:[]);
            return result;
        };
        assert.equal(spotWallColour(b),survey.get(b.id).colour);
        assert.ok(prepare());
        assert.equal(prepare({},'old-town'),undefined);
        for(const change of [{k:'retail'},{h:8},{lv:1},{c:'#fff'},{minH:2},{mat:'timber'},
            {estimatedHeight:5},{reviewedFloors:2},{part:true},{hasParts:true},{holes:[[]]},
            {roof:'dome'},{roofH:1},{name:'Other'},{shop:'vacant'},{amenity:'cafe'},
            {poly:b.poly.slice(1)},{poly:[[0,0],...b.poly.slice(1)]}]){
            assert.equal(prepare(change),undefined);
        }
    }
});

test('Cișmigiu kiosk clearances remove only inferred trees and posts',()=>{
    const [x,z]=centroid(buildings[1].poly);
    const mapped={x,z},inferred={x:x+.1,z},outside={x:0,z:0},light={x,z:z+1,noPost:true};
    const ctx={data:{...data,trees:[[x,z]],furniture:{street_lamp:[[x,z]]}},
        skipBuildings:new Set(),exclude:[],trees:[mapped,inferred,outside],lampPoints:[mapped,inferred,light,outside]};
    const plan=prepareBandstand(ctx);
    plan.clearInferredProps();
    assert.deepEqual(ctx.trees,[mapped,outside]);
    assert.deepEqual(ctx.lampPoints,[mapped,light,outside]);
    assert.ok(plan.hasApron(-87,-38));
    assert.ok(!plan.hasApron(-95,-44));
});

test('Cișmigiu uses the baked plan, with open stages, solid counters and accessible stair treads',async t=>{
    localAssets(t);
    const before=structuredClone(buildings);
    const spot=await loadSpot('cismigiu',null,{data});
    try {
        const c=spot.ctx,group=spot.scene.getObjectByName('cismigiu-bandstand');
        const stats=c.extras.buildings.sourceGeometry;
        assert.ok(stats.cacheHit);
        assert.deepEqual(group.userData.ids,ids);
        assert.equal(group.children.length,2);
        const triangles=group.children.reduce((n,m)=>n+m.geometry.index.count/3,0);
        assert.ok(triangles<8000,triangles+' triangles');
        for(const m of group.children)for(const a of Object.values(m.geometry.attributes))
            assert.ok(a.array.every(Number.isFinite));
        const material=group.children.find(m=>m.material.name==='bandstand-joinery').material;
        assert.ok(material.alphaTest>0&&material.emissiveMap&&material.userData.nightGlow>0);
        for(const [i,b] of buildings.entries()){
            const {_bb,...record}=b;
            assert.deepEqual(record,before[i]);
            assert.ok(c.skipBuildings.has(b.id));
            assert.ok(!data.buildingGeometry.volumes.some(v=>v.source===b.id||v.sources?.includes(b.id)));
            assert.ok(![...c.trees,...c.lampPoints].some(p=>inPoly(p.x,p.z,b.poly)));
            const [x,z]=centroid(b.poly),deck=c.ground.terrainHeightAt(x,z);
            const hit=new Raycaster(new Vector3(x+.24,deck+1.75,z+.25),new Vector3(0,1,0))
                .intersectObject(group,true)[0];
            assert.ok(hit&&hit.distance>0&&hit.distance<1.5,b.id+' roof');
            const colliders=c.colliders.filter(q=>q.source===b.id);
            if(i>0){
                assert.equal(colliders.length,1);
                const {poly}=colliders[0];
                assert.ok(inPoly(x,z,poly));
                assert.ok(poly.every(([u,v])=>inPoly(u,v,b.poly)));
                assert.ok(!inPoly(x+2.52,z,poly)&&inPoly(x+2.52,z,b.poly));
                continue;
            }
            assert.equal(colliders.filter(q=>q.wall).length,9);
            assert.equal(colliders.filter(q=>q.prop).length,1);
            assert.ok(!colliders.some(q=>q.poly));
            // A player can climb from the approach along the bisector of the
            // northwest opening. None of the nine rail boxes crosses that line.
            const [a,d]=b.poly[14];
            let prev=null,rises=0;
            for(let step=0;step<=70;step++){
                const r=1.211-step*.01;
                const X=x+r*(a-x),Z=z+r*(d-z);
                const y=c.ground.terrainHeightAt(X,Z);
                for(const q of colliders.filter(v=>v.wall)){
                    const u=X-q.x,v=Z-q.z,cs=Math.cos(q.angle),sn=Math.sin(q.angle);
                    assert.ok(Math.abs(u*cs-v*sn)>q.hw+.25||Math.abs(u*sn+v*cs)>q.hd+.25);
                }
                if(prev!==null){
                    assert.ok(Math.abs(y-prev)<.19,'step '+(y-prev));
                    if(y-prev>.045)rises++;
                }
                prev=y;
            }
            assert.equal(rises,4);
            assert.equal(prev,deck);
        }
    }finally{spot.dispose();}
});
