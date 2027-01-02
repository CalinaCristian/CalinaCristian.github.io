import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { GeoBatch, countTris, disposeTree } from '../src/spots/kit.js';
import { streetWall } from '../src/spots/street-wall.js';
import { colteaPlan } from '../src/spots/scenes/coltea.js';
import { addColteaRelief } from '../src/spots/scenes/coltea-relief.js';
import { addFrancezaRelief } from '../src/spots/scenes/franceza-relief.js';
import { stucco } from '../src/spots/scenes/doamnei.js';

const source=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const ids=['r2184619','w1474405994','w1474405995','w1474677977','w1474405989','w1474405991',
    'w1474384755','r2184614','w657430463','w657430464'];
function setup() {
    const buildings=structuredClone(source.buildings.filter(b=>ids.includes(b.id)));
    const volumes=structuredClone(source.buildingGeometry.volumes.filter(v=>ids.includes(v.source)));
    return {
        data:{id:source.id,buildings},skipBuildings:new Set(),
        extras:{buildings:{geometryCache:{volumes}}},
        part:id=>buildings.find(b=>b.id===id),volume:id=>volumes.find(v=>v.source===id),
        add(mesh){this.mesh=mesh;},
    };
}

function cast(mesh,f,x,y) {
    const [X,Z]=f.point(x,1), [u,v]=f.point(x,0);
    const ray=new Raycaster(new Vector3(X,f.base+y,Z),new Vector3(u-X,0,v-Z).normalize(),0,1);
    return ray.intersectObject(mesh)[0];
}

test('Seven shallow fields end at the blank Franceză return and share the Doamnei finish',()=>{
    const ctx=setup(), initial=structuredClone(ctx.data);
    addFrancezaRelief(ctx);
    assert.deepEqual(ctx.data,initial);
    assert.equal(ctx.skipBuildings.size,0);
    assert.equal(ctx.mesh.children.length,1);
    assert.equal(ctx.mesh.children[0].material,stucco(ctx));
    assert.ok(countTris(ctx.mesh)<330);
    const p=ctx.part('w657430463').poly, q=ctx.part('w657430464').poly;
    const y=ctx.volume('w657430463').datum;
    const front=streetWall(null,p[4],p[0],y), strip=streetWall(null,q[9],q[0],y);
    let fields=0, last=false;
    for(let x=.05;x<front.span;x+=.05){
        const hit=cast(ctx.mesh,front,x,5);
        assert.ok(hit);
        const raised=hit.distance<.92;
        if (raised && !last) fields++;
        last=raised;
    }
    assert.equal(fields,7);
    assert.ok(cast(ctx.mesh,strip,strip.span/2,5).distance>.95);
    assert.equal(cast(ctx.mesh,strip,strip.span/2,8.1),undefined);
    disposeTree(ctx.mesh);
});

test('A changed, clipped or retired wall suppresses the joined Franceză detail',()=>{
    for(const change of [
        ctx=>ctx.data.id='other',
        ctx=>ctx.part('r2184614').poly[20][1]+=.3,
        ctx=>ctx.part('w657430463').poly[0][0]+=.1,
        ctx=>ctx.part('w657430464').h=9,
        ctx=>ctx.skipBuildings.add('w657430463'),
        ctx=>ctx.volume('w657430464').surface.walls[9]=[],
        ctx=>ctx.volume('w657430463').surface.walls[4].shift(),
        ctx=>ctx.volume('r2184614').surface.walls[20][0][3]=4,
    ]) {
        const ctx=setup();
        change(ctx);
        addFrancezaRelief(ctx);
        assert.equal(ctx.mesh,undefined);
    }
});

function hospital(ctx,shell=colteaPlan(ctx.data).shell) {
    const B=new GeoBatch();
    addColteaRelief(ctx,B,shell,ctx.volume('r2184619'));
    return B;
}

test('Colțea arches, chamfer and high landing window stay on the registered shell',()=>{
    const ctx=setup(), initial=structuredClone(ctx.data);
    const B=hospital(ctx);
    assert.deepEqual([...B.parts.keys()].sort(),['glass','paint']);
    const mesh=B.build('court');
    assert.ok(countTris(mesh)<1000);
    for(const child of mesh.children) for (const attribute of Object.values(child.geometry.attributes))
        assert.ok(attribute.array.every(Number.isFinite));
    assert.deepEqual(ctx.data,initial);
    assert.equal(ctx.skipBuildings.size,0);
    const {shell}=colteaPlan(ctx.data);
    const face=i=>streetWall(null,shell.poly[i],shell.poly[i+1],ctx.volume(shell.id).datum);
    const light=(f,x,y)=>cast(mesh,f,x,y)?.object.name;
    const wing=face(77);
    for(let j=0;j<4;j++)for (const dx of [-.8,1.2]) {
        const x=wing.span*(j+.5)/4+dx;
        assert.equal(light(wing,x,3),'court:glass');
        assert.equal(light(wing,x,5.29),'court:paint');
    }
    for (const i of [80,81,82]) {
        const f=face(i);
        assert.equal(light(f,f.span/2+.18,3),i===81?'court:glass':'court:paint');
    }
    const landing=face(60), x=landing.span/2+.8;
    assert.equal(light(landing,x,10.94),'court:glass');
    assert.equal(light(landing,x,13.8),undefined);
    // A ray across the courtyard entrance at head height must miss all relief.
    for(const [[x,z],[u,v]] of [[[364,-407],[374,-409]],[[380,-315],[390,-317]]]) {
        const ray=new Raycaster(new Vector3(x,1.6,z),new Vector3(u-x,0,v-z).normalize(),0,Math.hypot(u-x,v-z));
        assert.equal(ray.intersectObject(mesh).length,0);
    }
    disposeTree(mesh);
});

test('Colțea rejects moved child edges, stale parent alignment and missing upper surfaces',()=>{
    const ctx=setup(), {shell}=colteaPlan(ctx.data);
    ctx.part('w1474405989').poly[1][0]+=.5;
    shell.poly[81][0]-=.4;
    for(const i of [59,60,61])ctx.volume(shell.id).surface.walls[i]=[];
    assert.equal(hospital(ctx,shell).parts.size,0);
    assert.equal(hospital(setup(),{...shell,id:'other'}).parts.size,0);
});
