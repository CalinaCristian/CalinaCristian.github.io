import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spotHeightData } from '../src/spots/wall-review.js';
import { prepareVanatori } from '../src/spots/scenes/vanatori-lot.js';

const former='w198264174';
function setup(data) {
    return {data,skipBuildings:new Set(),extras:{},ground:{heightAt:()=>1},
        colliders:[],crownMeshes:[],groups:[],painter:{poly(){}},
        add(group){this.groups.push(group);},collider(c){this.colliders.push(c);},
        box(x,z,hw,hd,angle,o){this.colliders.push({x,z,hw,hd,angle,...o});}};
}

for(const name of ['buc-old-town','buc-parliament']){
    const data=spotHeightData(JSON.parse(readFileSync(new URL('../data/spots/'+name+'.json',import.meta.url))));
    const old=data.buildings.find(b=>b.id===former);
    test(name+' replaces the Vânători extrusion while retaining its historical geometry',()=>{
        const ctx=setup(data),before=JSON.stringify(data.buildings);
        prepareVanatori(ctx)();
        assert.equal(JSON.stringify(data.buildings),before);
        assert.equal(ctx.skipBuildings.size,0);
        assert.deepEqual(ctx.retiredSourceIds,new Set([former]));
        assert.deepEqual(ctx.extras.mapBuildings,data.buildings.filter(b=>b!==old));
        const fence=ctx.colliders.filter(c=>c.wall);
        assert.equal(fence.length,2);
        assert.ok(fence.every(s=>s.y1a>2.9&&s.y1b<3.2));
        assert.ok(ctx.crownMeshes.length>0);
        const lot=ctx.groups.find(g=>g.name==='vanatori-lot');
        assert.ok(lot.children.every(m=>m.geometry.attributes.position.array.every(Number.isFinite)));
        assert.ok(lot.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0)<3000);
    });
    test(name+' defers to remapped structures and changed lane geometry',()=>{
        for(const changes of [{h:6},{part:true},{c:'#fafafa'},{poly:old.poly.slice().reverse()}]){
            const ctx=setup({...data,buildings:data.buildings.map(b=>b===old?{...b,...changes}:b)});
            assert.equal(prepareVanatori(ctx),undefined);
            assert.equal(ctx.retiredSourceIds,undefined);
        }
        const remap={...old,id:'replacement'};
        assert.equal(prepareVanatori(setup({...data,buildings:[...data.buildings,remap]})),undefined);
        assert.equal(prepareVanatori(setup({...data,ways:[]})),undefined);
    });
}
