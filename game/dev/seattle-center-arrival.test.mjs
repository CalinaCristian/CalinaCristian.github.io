import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSpot } from '../src/spots/index.js';
import { distPolyline, inPoly, polyArea } from '../src/spots/kit.js';
import { sourceRecord } from '../src/spots/source-buildings.js';
import { glassCanopy } from '../src/spots/scenes/seattle-center-arrival.js';
import { localAssets } from './spot-test-assets.mjs';

const file = new URL('../data/spots/seattle-center.json',import.meta.url);
const ids=['w241876407','w394260006','w394260012'];

test('Needle drop-off keeps the mapped glazing, open bays and accessible entrance',async t=>{
    localAssets(t);
    const data=JSON.parse(readFileSync(file)), before=structuredClone(data);
    const visit=await loadSpot('space-needle',null,{data});
    try {
        const {ctx}=visit;
        let triangles=0;
        const colliders=source=>ctx.colliders.filter(c=>c.source===source);
        const path=id=>data.ways.find(w=>w.id===id).pts;
        const kerb=data.areas.find(a=>a.id==='w394259994').poly;
        const bed=data.areas.find(a=>a.id==='w394259987').poly;
        for (const [k,id] of ids.entries()) {
            const roof=before.buildings.find(b=>b.id===id);
            assert.deepEqual(data.buildings.find(b=>b.id===id).poly,roof.poly);
            assert.ok(ctx.skipBuildings.has(id));
            assert.ok(!ctx.extras.buildings.sourceMembers.some(m=>m.source===id));
            assert.ok(!ctx.extras.sourceContext.renderedSourceIds.includes(id));
            assert.equal(glassCanopy(ctx,id,[]),null);
            const matches=ctx.scene.getObjectsByProperty('name','glass-canopy-'+id);
            assert.equal(matches.length,1);
            const [group]=matches;
            assert.equal(group.children.length,2);
            const glass=group.children.find(m=>m.material.transparent);
            assert.equal(glass.castShadow,false);
            assert.equal(glass.material.depthWrite,false);
            const {index,attributes:{position:p}}=glass.geometry;
            // The pavement pass raises the ground after canopy construction.
            // Keep the original 4.3 m extraction and check the final clearance too.
            const datum=group.userData.sourceDatum;
            if (k===0) assert.equal(datum,1.5);
            assert.ok(datum+roof.h-sourceRecord(roof,0,ctx.ground).datum>4);
            let area=0;
            for (let i=0;i<index.count;i+=3) area+=Math.abs(polyArea([0,1,2].map(q=>{
                const j=index.getX(i+q);
                assert.ok(Math.abs(p.getY(j)-datum-4.3)<1e-4,id+' measured top '+p.getY(j)+' above datum '+datum);
                return [p.getX(j),p.getZ(j)];
            })));
            assert.ok(Math.abs(area-Math.abs(polyArea(roof.poly)))<.001);
            for (const mesh of group.children) triangles+=mesh.geometry.index.count/3;
            const posts=colliders(id);
            assert.equal(posts.length,[4,3,1][k]);
            for (const {x,z,r,h,post} of posts) {
                assert.ok(post && h>2.35);
                if (!k) assert.ok(distPolyline(x,z,kerb.slice(0,11)).d<.01);
                assert.ok(distPolyline(x,z,path('w12903131')).d-r>4);
            }
        }
        const bodies=colliders('needle-ball'), bins=colliders('needle-bin');
        assert.equal(bodies.length,12);
        assert.equal(bins.length,3);
        for (const {x,z,r} of [...bodies,...bins,...ids.flatMap(colliders)]) {
            for (const way of ['w1136496119','w1136496122','w1136496123']) {
                assert.ok(distPolyline(x,z,path(way)).d-r>.79,way+' at '+[x,z]);
            }
        }
        const booth=colliders('needle-valet');
        assert.equal(booth.length,1);
        for (const [x,z] of booth[0].poly) assert.ok(inPoly(x,z,bed));
        assert.ok(ctx.scene.getObjectByName('sign:Valet Parking'));
        const arrival=ctx.scene.getObjectByName('needle-arrival');
        assert.ok(arrival.children.length<=3);
        for (const mesh of arrival.children) triangles+=mesh.geometry.index.count/3;
        assert.ok(triangles<18000,'arrival triangles '+triangles);
    } finally {
        visit.dispose();
    }
});

test('changed or incomplete roof data falls back before adding geometry or supports',()=>{
    for (const tweak of [r=>r.h=5, r=>r.mat='steel', r=>r.poly.reverse(), (r,kerb)=>kerb[3]=[4,49]]) {
        const data=JSON.parse(readFileSync(file));
        tweak(data.buildings.find(b=>b.id===ids[0]),data.areas.find(a=>a.id==='w394259994').poly);
        const ctx={data,skipBuildings:new Set()}, posts=[];
        assert.equal(glassCanopy(ctx,ids[0],posts),null);
        assert.equal(ctx.skipBuildings.size,0);
        assert.equal(posts.length,0);
    }
});
