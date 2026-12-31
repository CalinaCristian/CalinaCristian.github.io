import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { countTris, disposeTree } from '../src/spots/kit.js';
import { streetWall } from '../src/spots/street-wall.js';
import { spotHeightData, spotWallColour } from '../src/spots/wall-review.js';
import { addSlanicGate } from '../src/spots/scenes/old-town-slanic-gate.js';

const read = name => JSON.parse(readFileSync(new URL(name,import.meta.url)));
const source = read('../data/spots/buc-old-town.json');
const survey = read('../research/wall-survey-old-east.json');
const ids = ['w452227438','w174965587'];

function setup() {
    const data = {id:source.id,
        buildings:structuredClone(source.buildings.filter(b=>ids.includes(b.id))),
        ways:structuredClone(source.ways.filter(w => ['w452227694','w1171521053'].includes(w.id)))};
    const volumes = structuredClone(source.buildingGeometry.volumes.filter(v=>ids.includes(v.source)));
    return {
        data:spotHeightData(data), skipBuildings:new Set(),
        extras:{buildings:{geometryCache:{volumes}}}, ground:{heightAt:()=>-.2},
        painter:{poly(points,colour,mask){this.mask=mask;}}, add(mesh){this.mesh=mesh;}
    };
}

test('Colțea has two distinct, source-mounted Slănic elevations and an open drive',()=>{
    const ctx = setup(), before = structuredClone(ctx.data);
    addSlanicGate(ctx);
    assert.deepEqual(ctx.data,before);
    assert.equal(ctx.skipBuildings.size,0);
    assert.equal(ctx.painter.mask,'asphalt');
    const mesh = ctx.mesh;
    assert.equal(mesh.name,'coltea-slanic-gate');
    assert.equal(mesh.children.length,1);
    assert.ok(countTris(mesh)<1000);
    const [booth,service] = ids.map((id,i) => {
        const b = ctx.data.buildings.find(b=>b.id===id);
        assert.equal(spotWallColour(b),survey[id].colour);
        const v = ctx.extras.buildings.geometryCache.volumes.find(v=>v.source===id);
        return streetWall(null,b.poly[i],b.poly[i ? 0 : 5],v.datum);
    });
    // Probe physical depths. An inverted face would put its trim inside the building.
    function depth(f,x,y) {
        const [X,Z] = f.point(x,1), [U,V] = f.point(x,0);
        const ray = new Raycaster(new Vector3(X,y+f.base,Z),new Vector3(U-X,0,V-Z));
        return 1-ray.intersectObject(mesh)[0].distance;
    }
    assert.ok(Math.abs(depth(booth,4.05,1)-.14)<.001);
    for (const x of [2.45,7.27]) assert.ok(Math.abs(depth(service,x,.25)-.167)<.001);
    const [x,z] = booth.point(5,.7);
    const up = new Raycaster(new Vector3(x,0,z),new Vector3(0,1,0));
    assert.ok(Math.abs(up.intersectObject(mesh)[0].point.y-(booth.base+2.89))<.001);
    const [a,b] = ctx.data.ways.find(w=>w.k==='service').pts.slice(1,3);
    const lane = streetWall(null,a,b,0);
    const v = new Vector3(b[0]-a[0],0,b[1]-a[1]).normalize();
    for(const offset of [-2,0,2]) {
        const [x,z]=lane.point(0,offset);
        const ray=new Raycaster(new Vector3(x,1.3,z),v,0,lane.span+3);
        assert.equal(ray.intersectObject(mesh).length,0);
    }
    disposeTree(mesh);
});

test('Slănic fit yields to a new survey, cache mismatch, changed entrance or other scene',()=>{
    const declined = edit => {
        const ctx=setup();
        edit(ctx);
        addSlanicGate(ctx);
        assert.equal(ctx.mesh,undefined);
    };
    declined(c=>c.data.id='other');
    declined(c=>c.skipBuildings.add(ids[0]));
    declined(c=>c.data.buildings[0].poly[3][0]+=.1);
    declined(c=>c.data.buildings[1].lv=2);
    declined(c=>c.data.buildings[0].roof='gabled');
    declined(c=>c.extras.buildings.geometryCache.volumes[0].roofTop+=.5);
    declined(c=>c.data.ways.find(w=>w.k==='service').pts[2][1]-=1);
});
