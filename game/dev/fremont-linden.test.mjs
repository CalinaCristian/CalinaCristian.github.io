import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { reserveLinden } from '../src/spots/scenes/fremont-linden.js';
import { sourceRecord } from '../src/spots/source-buildings.js';
import { localAssets } from './spot-test-assets.mjs';

const read=()=>JSON.parse(readFileSync(new URL('../data/spots/fremont-troll.json',import.meta.url)));
const pad='w234930578', pair=['w1267615580','w1267615581'];
const terrace=Array.from({length:10},(_,i)=>'w'+(1267615576+i));
const blocks=['w234930317','w234930764'];
const ids=[pad,...terrace,...blocks,'w1359776604'];

test('Linden reviews defer to explicit tags, incomplete terraces and changed rings',()=>{
    const all=read().buildings;
    function reserve(buildings,id='fremont-troll') {
        const skipBuildings=new Set();
        reserveLinden({data:{buildings,id},skipBuildings});
        return [...skipBuildings];
    }
    const lane=pair.map(id=>all.find(b=>b.id===id));
    assert.deepEqual(reserve(lane),pair);
    assert.deepEqual(reserve(lane.slice(1)),[]);
    assert.deepEqual(reserve(lane,'pike-place'),[]);
    for (const id of [pad,...blocks,'w1359776604',pair[0]]) {
        const b=all.find(row=>row.id===id), rest=id===pair[0]?[lane[1]]:[];
        for (const change of [{h:3},{lv:2},{shop:'bakery'},{amenity:'cafe'},{k:'garage'},
            {minH:0},{roof:'flat'},{roofTags:{'roof:colour':'red'}},{part:true},{hasParts:true},
            {estimatedHeight:7},{mat:'brick'},{c:'#fff'},{poly:b.poly.slice(1)}]) {
            assert.deepEqual(reserve([{...b,...change},...rest]),[],id+' '+JSON.stringify(change));
        }
    }
});

test('one solid per Linden source, no shop meshes, paired rooflines and a low uphill pad',async t=>{
    localAssets(t);
    const data=read(), before=structuredClone(data.buildings);
    delete data.buildingGeometry;
    const spot=await loadSpot('fremont-troll',null,{data});
    try {
        const {ctx}=spot, B=ctx.extras.buildings;
        const group=spot.scene.getObjectByName('fremont-linden');
        const apartments=spot.scene.getObjectByName('fremont-linden-apartments');
        assert.equal(group.children.length,1);
        assert.ok(group.children[0].geometry.index.count/3 < 9000);
        assert.ok(apartments.children.some(m=>m.name.endsWith(':f-apartment')));
        assert.ok(!apartments.children.some(m=>m.name.includes('shop')));
        const solids={};
        for(const id of ids) {
            const b=data.buildings.find(row=>row.id===id);
            const {_bb,...tags}=b; // visit-wide bounds cache
            assert.deepEqual(tags,before.find(row=>row.id===id));
            assert.ok(B.sourceGeometry.heroReplacements.includes(id),id);
            assert.ok(!B.sourceMembers.some(m=>m.source===id));
            assert.ok(ctx.painter.ops.some(o=>o.poly===b.poly));
            const contacts=ctx.colliders.filter(c=>c.sources?.includes(id));
            assert.equal(contacts.length,1,id);
            solids[id]=contacts[0];
            assert.deepEqual(contacts[0].poly,b.poly);
            if(blocks.includes(id)) assert.equal(contacts[0].y1,sourceRecord(b,0,ctx.ground).datum+8);
        }
        const datum=sourceRecord(data.buildings.find(row=>row.id===pad),0,ctx.ground).datum;
        assert.equal(solids[pad].y1,datum+.10);
        const cast=(x,y,z,dx,dy,dz)=>new Raycaster(new Vector3(x,y,z),new Vector3(dx,dy,dz))
            .intersectObject(group)[0]?.point;
        for(const x of [-144,-140]) assert.ok(Math.abs(cast(x,30,-126,0,-1,0).y-solids[pad].y1)<.001);
        assert.equal(solids[pair[0]].y1,solids[pair[1]].y1);
        assert.equal(solids.w1267615583.y1,solids.w1267615585.y1);
        // Real projecting door hood on Fremont Lane and upper balcony on Linden.
        const hood=cast(-152,solids[pair[0]].y1-9.55+2.68,-166.8,1,0,0);
        assert.ok(hood.x < -146.8 && hood.x > -147);
        const balcony=cast(-110,solids.w1267615583.y1-9.55+3.37,-151.38,-1,0,0);
        assert.ok(balcony.x > -115.4 && balcony.x < -115.2);
    } finally { spot.dispose(); }
});
