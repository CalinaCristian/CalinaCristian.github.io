import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { thompsonSource } from '../src/spots/scenes/pike-thompson.js';
import { streetWall } from '../src/spots/street-wall.js';
import { collide } from '../src/spots/walker.js';
import { localAssets } from './spot-test-assets.mjs';

const hotel = 'w206883222', nest = 'n5818837455';
const read = () => JSON.parse(readFileSync(new URL('../data/spots/pike-place.json', import.meta.url)));

test('Thompson requires the measured hotel, intact source member and known rooftop tenant', () => {
    const data = read(), b = data.buildings.find(b => b.id === hotel);
    const v = data.buildingGeometry.volumes.find(v => v.source === hotel);
    const member = { source:hotel, top:v.roofTop, minHeight:v.minH, footprint:b.poly };
    const ground = { heightAt:()=>v.minH+.6 };
    const plan = (change, pois=data.pois, source=member) => thompsonSource({
        data: { id:data.id, buildings:[{ ...b,...change }], pois },
        extras: { buildings:{sourceMembers:[source]} }, ground
    });
    assert.equal(plan().height + plan().base,v.roofTop);
    for (const change of [{h:39},{lv:12},{mat:'brick'},{roof:'flat'},{part:true},{addr:'100 Stewart Street'},
        {poly:b.poly.map(([x,z]) => [x+.1,z])}]) assert.equal(plan(change),undefined);
    const bar = data.pois.find(p => p.id===nest);
    assert.equal(plan({},data.pois.filter(p=>p.id!==nest)),undefined);
    assert.equal(plan({},[...data.pois,{ ...bar,id:'n1' }]),undefined);
    for (const change of [{footprint:b.poly.slice(1)},{residual:true},{top:NaN},{holes:[b.poly]}])
        assert.equal(plan({},data.pois,{ ...member,...change }),undefined);
});

test('Thompson fits the signed Pike Place core and leaves both sidewalk approaches clear', async t => {
    localAssets(t);
    const data = read(), b = data.buildings.find(b => b.id===hotel), p = structuredClone(b.poly);
    const visit = await loadSpot('pike-place',null,{data});
    try {
        const { ctx } = visit, buildings = ctx.extras.buildings;
        const { base } = thompsonSource(ctx);
        const walls = buildings.colliders.filter(c=>c.sources?.includes(hotel));
        assert.equal(buildings.sourceGeometry.cacheHit,true);
        assert.equal(walls.length,1);
        assert.deepEqual(walls[0].poly,p);
        assert.deepEqual(b.poly,p);
        const roof = data.buildingGeometry.volumes.find(v=>v.source===hotel).roofTop;
        assert.equal(walls[0].y1,roof);
        for (const name of ['The Nest at Thompson Seattle','Thompson Seattle']) {
            assert.deepEqual(ctx.extras.shops.rows.filter(r=>r.name===name),[{name,hero:true}]);
        }
        const group = visit.scene.getObjectByName('thompson-seattle');
        let tris=0, meshes=0, top=-Infinity;
        group.traverse(m=>{
            if (!m.isMesh) return;
            meshes++;
            tris += m.geometry.index.count/3;
            m.geometry.computeBoundingBox();
            top=Math.max(top,m.geometry.boundingBox.max.y);
        });
        assert.ok(Math.abs(top-roof)<.001);
        assert.ok(meshes<=7 && tris<6000);
        t.diagnostic(`Thompson has ${meshes} meshes and ${tris} triangles`);
        const first = streetWall(null,p[0],p[1],base), stewart = streetWall(null,p[1],p[3],base);
        // All four furnished rooms face First. The rooftop bar has no
        // display at the Stewart Street entrance.
        const glass = group.getObjectByName('thompson-seattle:pp-shop').geometry;
        assert.equal(glass.index.count,24);
        const pos = glass.attributes.position;
        for (let i=0; i<pos.count; i++) {
            const d = (pos.getX(i)-p[0][0])*Math.sin(first.yaw)+(pos.getZ(i)-p[0][1])*Math.cos(first.yaw);
            assert.ok(Math.abs(d-.153)<.001);
        }
        const obstruction = (f,u,d) => {
            const [x,z] = f.point(u,d);
            return collide(visit.colliders,x,z,.32,ctx.ground.walkTop(x,z)+.2);
        };
        for (const [f,u] of [[first,first.span-1],[stewart,2],[stewart,stewart.span/2]]) {
            assert.ok(obstruction(f,u,.76));
            for (let dx=-1; dx<=1; dx+=.25) assert.equal(obstruction(f,u+dx,1.75),null);
        }
        // From the street, the canopy lettering must stand clear of the
        // number over the doors, with the corner closed at both heights.
        const probe = (f,u,y) => {
            const [x,z] = f.point(u,4);
            const direction = new Vector3(-Math.sin(f.yaw),0,-Math.cos(f.yaw));
            const hit = new Raycaster(new Vector3(x,base+y,z),direction).intersectObject(group)[0];
            return {name:hit.object.name,depth:4-hit.distance};
        };
        const door = stewart.span/2, grade = ctx.ground.heightAt(...stewart.point(door,.32))-base;
        const name = probe(stewart,door,grade+3.03), number = probe(stewart,door,grade+2.61);
        assert.equal(name.name,'sign-atlas-faces');
        assert.equal(number.name,'sign-atlas-faces');
        assert.ok(name.depth>2 && number.depth<.24);
        const turn = streetWall(null,first.point(first.span,.264),stewart.point(0,.264),base);
        for (const h of [2,5]) assert.ok(Math.abs(probe(turn,turn.span/2,h).depth)<.001);
    } finally {
        visit.dispose();
    }
});
