import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { PEDESTRIAN_BRIDGES, emitPedestrianBridges } from '../src/pedestrian-bridges.js';
import { cascadeCover } from '../src/seatac-cascade-walk.js';
import { collideOne } from '../src/world-collide.js';
import { pointInPolygon } from '../src/util.js';

const key='seattle-seatac', way=PEDESTRIAN_BRIDGES[key][0];
const data=readDistrictData(new URL('../data/seattle-seatac.bin.gz',import.meta.url));
const hosts=['w1035290129','w479818870'].map(id=>data.buildingFootprints[data.buildingIds.indexOf(id)]);
const proj=(lat,lon)=>[(lon+122.285)*75278.29609227311,(47.45-lat)*111132];
const edge=[[-634.917,628.774],[-606.723,629.018]];
function environment() {
    const solid=new MeshBuilder(true);
    return { dataset:key, proj, rgb, cellOf:()=>({solid}), propColl:[], groundAt:()=>0,
        onRibbon:(x,z,r)=>x+r>-625 && x-r<-616,
        inBuilding:(x,z)=>hosts.some(h=>pointInPolygon(x,z,h)) };
}

test('Cascade keeps the original two OSM nodes and clears the parking lane at ground level',()=>{
    const env=environment(), source=structuredClone(way);
    const {bridges:[walk],extended}=emitPedestrianBridges(env);
    assert.deepEqual(way,source);
    assert.equal(walk.cls,'covered-walk');
    assert.equal(walk.sourceClass,'enclosed');
    assert.equal(walk.sourceTags.level,'2');
    assert.deepEqual(extended.map(e=>e.m),[1.3,1.3]);
    assert.equal(walk.posts,8);
    const roof=env.propColl.at(-1), posts=env.propColl.slice(0,-1);
    assert.equal(roof.sourceId,way.id);
    assert.equal(roof.y0,3.95);
    assert.equal(roof.y1,4.88);
    assert.equal(posts.length,walk.posts);
    const m=env.cellOf().solid;
    assert.ok(m.ic>0 && m.ic/3<250 && m.p.subarray(0,m.vc*3).every(Number.isFinite));
    const supportVertices=[];
    for(let i=0;i<m.vc*3;i+=3) {
        assert.ok(m.p[i+1]<=4.881);
        if(m.p[i+1]<.5) supportVertices.push([m.p[i],m.p[i+2]]);
    }
    for(const p of posts) {
        assert.ok(supportVertices.some(([x,z])=>Math.hypot(x-p.x,z-p.z)<.103));
        assert.ok(!env.onRibbon(p.x,p.z,.2) && !env.inBuilding(p.x,p.z));
        const hit=collideOne(p,p.x,p.z,.24,.18,1.77);
        assert.ok(hit && Number.isFinite(hit.nx+hit.nz+hit.pen));
    }
    for(const [x,z] of supportVertices)assert.ok(posts.some(p=>Math.hypot(x-p.x,z-p.z)<.103));
    for(let z=624;z<634;z+=.14) for (const x of [-623,-620,-617])
        for(const c of env.propColl) assert.equal(collideOne(c,x,z,1.1,.24,3.46),null);
    assert.equal(collideOne(roof,-620,629,.35,.24,3.8),null);
    assert.ok(collideOne(roof,-620,631,.35,.24,3.8));
    assert.ok(collideOne(roof,-620,629,.35,.24,4.54));
    assert.equal(collideOne(roof,-620,629,.35,4.91,.25),null);
    for(let x=-633;x<-608;x+=.16)
        for(const c of env.propColl) assert.equal(collideOne(c,x,629,.42,.18,1.85),null);
});

test('the cover requires the audited tags, anchors and adjacent buildings',()=>{
    for(const change of [{id:'w1035290100'},{outline:'w1035290132'},{widthM:6},{cls:'arched'},
        {tags:{...way.tags,level:'1'}},{tags:{...way.tags,height:'8.4'}},
        {nodes:way.nodes.map(([lat,lon])=>[lat+.0001,lon])}]) {
        const env=environment();
        assert.equal(cascadeCover(env,{...way,...change},edge,0),undefined);
        assert.equal(env.propColl.length,0);
        assert.equal(env.cellOf().solid.ic,0);
    }
    const missing={...environment(),inBuilding:()=>false};
    assert.equal(emitPedestrianBridges(missing).bridges[0].cls,'enclosed');
    assert.equal(missing.propColl.length,0);
    const blocked={...environment(),onRibbon:()=>true};
    const [walk]=emitPedestrianBridges(blocked).bridges;
    assert.equal(walk.posts,0);
    assert.equal(blocked.propColl.length,1);
});
