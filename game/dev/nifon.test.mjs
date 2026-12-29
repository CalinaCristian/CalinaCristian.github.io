import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { roofMesh } from '../src/building-roofs.js';
import { sourceRecord, triangulateSource } from '../src/spots/source-buildings.js';
import { nifonPlan, withNifon } from '../src/spots/scenes/nifon.js';

const town=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const data={id:town.id,buildings:town.buildings.filter(b=>/^r14862831_[01]$|^w1159208931$/.test(b.id))};

test('Nifon preserves the courtyard, drum and roof part and fits the metal covering over the whole cap',()=>{
    const ground={heightAt:()=>0}, groups=[];
    const {drum,dome}=nifonPlan(data);
    const ctx={data,skipBuildings:new Set(),ground,add:o=>groups.push(o)};
    let record;
    withNifon(ctx,()=>{
        const cap=ctx.data.buildings.find(b=>b.id===dome.id);
        assert.equal(cap.poly,dome.poly);
        assert.equal(cap.roof,'dome');
        assert.equal(ctx.data.buildings.find(b=>b.id===drum.id),drum);
        record=sourceRecord(cap,0,ground);
    });
    assert.equal(ctx.data,data);
    assert.equal(dome.estimatedHeight,undefined);
    assert.equal(groups.length,1);
    const g=groups[0];
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    const mesh=roofMesh(dome.poly,[],record.profile,triangulateSource);
    for(const t of mesh.faces){
        for(const [x,y,z] of [...t,t[0].map((_,i)=>(t[0][i]+t[1][i]+t[2][i])/3)]){
            ray.ray.origin.set(x,20,z);
            const cover=ray.intersectObject(g)[0];
            assert.ok(cover && cover.point.y>y+.01,'separate roof skin at '+[x,y,z]);
        }
    }
    assert.throws(()=>withNifon(ctx,()=>{throw Error('build error');}),/build error/);
    assert.equal(ctx.data,data);
});

test('Nifon declines an incompatible survey, a shifted part or a conflicting source height',()=>{
    const {main,drum,dome}=nifonPlan(data);
    for(const [b,over] of [[main,{lv:4}],[drum,{h:12}],[drum,{holes:main.holes}],
        [dome,{lv:3}],[dome,{roofH:1}],[dome,{rc:'red'}],[dome,{roof:'flat'}],
        [dome,{poly:dome.poly.map(([x,z])=>[x+.1,z])}]]){
        assert.equal(nifonPlan({...data,buildings:data.buildings.map(v=>v===b?{...b,...over}:v)}),undefined);
    }
});
