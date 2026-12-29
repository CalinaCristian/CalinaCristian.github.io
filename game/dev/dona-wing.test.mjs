import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3, Raycaster } from '../vendor/three.module.min.js';
import { Ground, Painter } from '../src/spots/ground.js';
import { inPoly, distPolyline, disposeTree } from '../src/spots/kit.js';
import { prepareDonaWing } from '../src/spots/scenes/dona-wing.js';
import { spotHeightData } from '../src/spots/wall-review.js';

const data=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const old=data.buildings.find(b=>b.id==='w678184262');
const key='bucuresti-2026:dona-4';
function context(change={},extra=[]) {
    const buildings=data.buildings.map(b=>b===old ? {...b,...change}:b).concat(extra);
    return {
        data:spotHeightData({...data,buildings}), extras:{}, exclude:[], skipBuildings:new Set(),
        painter:new Painter(), ground:new Ground(data.terrain), solids:[],
        poly(poly,o) { this.solids.push({...o,poly}); },
        add(g) { this.g=g; g.updateMatrixWorld(true); },
    };
}

test('Dona keeps the OSM trace in the source and replaces the former volume and map footprint together',()=>{
    const ctx=context(), saved=structuredClone(old);
    ctx.extras.mapBuildings=ctx.data.buildings.filter(b=>b.id!=='w699948450');
    const finish=prepareDonaWing(ctx);
    assert.deepEqual(ctx.retiredSourceIds,new Set([old.id]));
    assert.equal(ctx.skipBuildings.size,0);
    assert.equal(ctx.g,undefined);
    const buildings=ctx.extras.mapBuildings, wing=buildings.find(b=>b.id===key);
    assert.ok(wing && !buildings.some(b=>[old.id,'w699948450'].includes(b.id)));
    assert.equal(wing.c,undefined);
    finish();
    assert.deepEqual(ctx.data.buildings.find(b=>b.id===old.id),saved);
    assert.deepEqual(ctx.g.userData.originalRing,saved.poly);
    assert.equal(ctx.g.userData.floors,4);
    assert.equal(ctx.g.userData.sourceId,key);
    assert.ok(ctx.painter.ops.some(o=>o.poly===wing.poly));
    assert.ok(!ctx.painter.ops.some(o=>o.poly===old.poly));
    const street=data.ways.find(w=>w.id==='w23632949');
    assert.equal(ctx.solids.length,5);
    for(const s of ctx.solids) {
        assert.equal(s.source,key);
        assert.ok(s.poly.every(p=>distPolyline(...p,street.pts).d>4));
    }
    assert.equal(ctx.g.children.length,3);
    assert.ok(ctx.g.children.reduce((a,m)=>a+m.geometry.index.count/3,0)<8200);
    for(const m of ctx.g.children) for(const attr of Object.values(m.geometry.attributes))
        assert.ok(attr.array.every(Number.isFinite));
    disposeTree(ctx.g);
});

test('Open entrance court with a real sky opening, steel soffit and glazed returns',()=>{
    const ctx=context(); prepareDonaWing(ctx)();
    const {datum,roof,oculus:[x,z]}=ctx.g.userData;
    assert.ok(inPoly(x,z,old.poly));
    assert.ok(!ctx.solids.some(s=>inPoly(x,z,s.poly)));
    const down=new Vector3(0,-1,0);
    function fromSky(dx) {
        return new Raycaster(new Vector3(x+dx,datum+20,z),down).intersectObject(ctx.g);
    }
    assert.equal(fromSky(0).length,0);
    assert.ok(Math.abs(fromSky(2)[0].point.y-datum-roof)<.001);
    for(const dir of [new Vector3(22.6,0,10),new Vector3(-10,0,22.6)]) {
        const ray=new Raycaster(new Vector3(x,datum+5.9,z),dir.normalize());
        const [first]=ray.intersectObject(ctx.g);
        assert.ok(first.distance>2 && first.distance<6);
        assert.equal(first.object.material.name,'spot-glass');
    }
    disposeTree(ctx.g);
});

test('Changed site data or new geometry in the yard disables the whole substitution',()=>{
    const overlapping={id:'w1',k:'yes',poly:[[-264,-509],[-263,-509],[-263,-508],[-264,-508]]};
    for(const ctx of [context({},[overlapping]), ...[{h:7},{c:'white'},{mat:'glass'},{part:true},
        {roof:'flat'},{lv:1},{estimatedHeight:9},{poly:old.poly.slice().reverse()}].map(c=>context(c))]) {
        assert.equal(prepareDonaWing(ctx),undefined);
        assert.equal(ctx.retiredSourceIds,undefined);
        assert.equal(ctx.extras.mapBuildings,undefined);
        assert.equal(ctx.exclude.length,0);
    }
});
