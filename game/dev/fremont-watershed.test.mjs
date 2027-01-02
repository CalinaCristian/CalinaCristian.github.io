import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vector3, Raycaster } from '../vendor/three.module.min.js';
import { localAssets } from './spot-test-assets.mjs';
import { loadSpot } from '../src/spots/index.js';
import { inPoly } from '../src/spots/kit.js';
import { reserveWatershedRoof } from '../src/spots/scenes/fremont-watershed.js';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/fremont-troll.json',import.meta.url)));
const equipment = 'w694937497', roof = 'w694937499';
const row = (data,id) => data.buildings.find(b => b.id===id);

test('a new roof tag, height, part ring or supporting outline disables the Watershed model', () => {
    const raw = read();
    for (const [id,patch] of [[equipment,{roof:'flat'}],[equipment,{minH:25.8}],
        [equipment,{poly:row(raw,equipment).poly.slice(1)}],[equipment,{c:'#887711'}],
        [roof,{h:25.8}],[roof,{poly:row(raw,roof).poly.slice(1)}],['w117861643',{hasParts:false}]]) {
        const data = {...raw,buildings:raw.buildings.map(b => b.id===id ? {...b,...patch} : b)};
        const skipBuildings = new Set();
        assert.equal(reserveWatershedRoof({data,skipBuildings}),undefined);
        assert.equal(skipBuildings.size,0);
    }
});

test('Watershed equipment replaces just the roof part, fits the original ring and leaves gaps open', async t => {
    localAssets(t);
    const data = read(), part = row(data,equipment), ring = structuredClone(part.poly);
    delete data.buildingGeometry; // exercise the uncached assembly of the supporting roof
    const visit = await loadSpot('fremont-troll',null,{data});
    try {
        const { ctx } = visit, B = ctx.extras.buildings;
        const base = B.sourceMembers.find(m => m.source===roof).top;
        assert.deepEqual(part.poly,ring);
        assert.ok(B.sourceGeometry.heroReplacements.includes(equipment));
        assert.ok(!B.sourceMembers.some(m => m.source===equipment));
        assert.ok(!B.colliders.some(c => c.sources.includes(equipment)));
        const colliders = ctx.colliders.filter(c => c.source===equipment);
        assert.equal(colliders[0].poly,part.poly);
        assert.equal(colliders[0].y0,base);
        assert.ok(colliders[0].y1-base<.11);
        const upper = base+part.h-part.minH;
        assert.ok(Math.abs(Math.max(...colliders.map(c => c.y1))-upper)<.001);
        const group = visit.scene.getObjectByName('watershed-equipment');
        assert.equal(group.userData.source,equipment);
        assert.equal(group.children.length,1);
        const geo = group.children[0].geometry;
        assert.ok(geo.index.count/3<1200);
        const p = geo.attributes.position;
        for (let i=0;i<p.count;i++) {
            const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
            assert.ok(y>=base-.001 && y<=upper+.001);
            assert.ok(inPoly(x,z,ring) || ring.some(([a,b])=>Math.hypot(x-a,z-b)<.001));
        }
        const above = new Raycaster(new Vector3(30,upper+1,124),new Vector3(0,-1,0));
        assert.ok(Math.abs(above.intersectObject(group)[0].point.y-base-.10)<.001);
        assert.equal(colliders.filter(c=>inPoly(30,124,c.poly)).length,1);
        // Sample the centre of each visible hub and the photographic
        // breaks between them in the equipment's own coordinate frame.
        const topAt=(u,v)=>{
            const L=Math.hypot(15,3.5), x=26.7+(15*u-3.5*v)/L, z=120.7+(3.5*u+15*v)/L;
            const ray=new Raycaster(new Vector3(x,upper+1,z),new Vector3(0,-1,0));
            return ray.intersectObject(group)[0].point.y-base;
        };
        for (const [u,centres,gap] of [[.92,[9.76,10.74,12.98,14.20],11.86],[2.46,[9.91,11.23,12.92,14.22],12.075],
            [4,[9.79,11.32,13.48,14.48],12.4],[5.54,[10.52,11.52,12.52,13.52,14.52],9.52]]) {
            for (const v of centres) assert.ok(Math.abs(topAt(u,v)-3.13)<.001);
            assert.ok(topAt(u,gap)<3.125);
        }
    } finally { visit.dispose(); }
});

test('the south elevation follows the cached shell with four glazed entries and a recessed eastern screen',async t=>{
    localAssets(t);
    const data=read(), host=row(data,roof), ring=structuredClone(host.poly);
    const visit=await loadSpot('fremont-troll',null,{data});
    try {
        const {ctx}=visit, face=visit.scene.getObjectByName('watershed-front');
        const m=ctx.extras.buildings.sourceMembers.find(m=>m.source===roof);
        assert.deepEqual(host.poly,ring);
        assert.deepEqual(m.footprint,ring);
        assert.equal(face.userData.source,roof);
        assert.equal(face.children.length,2);
        const cost=face.children.reduce((n,m)=>n+m.geometry.index.count/3,0);
        assert.ok(cost<3000);
        t.diagnostic(cost+' triangles for the Watershed entrance and upper glazing');
        const cast=(a,b,f,dy)=>{
            const dx=b[0]-a[0],dz=b[1]-a[1], L=Math.hypot(dx,dz);
            const start=new Vector3(a[0]+f*dx-4*dz/L,m.top+dy,a[1]+f*dz+4*dx/L);
            return new Raycaster(start,new Vector3(dz/L,0,-dx/L)).intersectObject(face)[0];
        };
        for (const f of [.09,.34,.59,.84]) assert.equal(cast(ring[1],ring[0],f,-24.53).object.name,'watershed-front:glass');
        assert.equal(cast(ring[10],ring[9],.45,-23).object.name,'watershed-front:paint');
        assert.ok(cast(ring[1],ring[0],.29,-.14).distance<2.7);
    } finally {visit.dispose();}
});
