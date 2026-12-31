import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Color,Group,Raycaster,Vector3} from '../vendor/three.module.min.js';
import {centroid} from '../src/world-shared.js';
import {readDistrictData} from '../../tools/osm/district-data.mjs';
import {districtRails,uniriiRails,southernRails} from '../src/unirii-glass.js';
import {prepareCrossings} from '../src/spots/scenes/unirii-crossings.js';
import {disposeTree} from '../src/spots/kit.js';
import {spotWallColour} from '../src/spots/wall-review.js';

const source=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const rows=source.buildings.filter(b=>uniriiRails.has(b.id));
function panes(group,solids,ids){
    const glass=group.getObjectByName('unirii-glass:panes');
    assert.ok(glass.material.transparent&&glass.material.opacity>0&&glass.material.opacity<1);
    assert.ok(!glass.material.depthWrite&&glass.material.forceSinglePass);
    const {position,color}=glass.geometry.attributes;
    assert.equal(position.count,8*6);
    for(const [i,id] of ids.entries()){
        const row=rows.find(b=>b.id===id);
        const match=solids.filter(c=>(c.sourceId||c.source)===id);
        assert.equal(match.length,1);
        const [c]=match;
        const expected=new Color(spotWallColour(row));
        const {r,g,b}=new Color().fromBufferAttribute(color,i*6);
        assert.ok(Math.max(Math.abs(r-expected.r),Math.abs(g-expected.g),Math.abs(b-expected.b))<1e-6);
        const top=c.y1??c.h;
        assert.ok(Math.abs(position.getY(i*6+2)+.027-top)<1e-5);
        assert.ok(Math.abs(position.getY(i*6)+.95-top)<1e-5);
    }
}

function districtParts(ids){
    const source=readDistrictData(new URL('../data/bucharest-unirii.bin.gz',import.meta.url));
    return ids.map(sourceId=>{
        const i=source.buildingIds.indexOf(sourceId);
        const ring=source.buildingFootprints[i],x=ring.map(p=>p[0]),z=ring.map(p=>p[1]);
        return {sourceId,ring,c:centroid(ring),h:source.buildings[i][1]/10,minH:source.buildings[i][2]/10,
            material:source.strings[source.buildingInfo[i*5+3]],
            x0:Math.min(...x),z0:Math.min(...z),x1:Math.max(...x),z1:Math.max(...z)};
    });
}
test('north district glass retains its eight 1.4 m collision rings and reviewed pane tints',()=>{
    const buildings=districtParts([...uniriiRails]);
    const group=new Group(),solids=[];
    const {records}=districtRails(group,buildings,solids);
    assert.equal(records.size,8);
    for(const b of buildings){
        const c=solids.find(s=>s.sourceId===b.sourceId);
        assert.deepEqual(c.poly,b.ring);
        assert.equal(c.h,1.4);
    }
    panes(group,solids,[...uniriiRails]);
    disposeTree(group);
});

test('four crossings share two meshes, with one collider per rail, landing wall and bench',()=>{
    const survey=JSON.parse(readFileSync(new URL('../research/wall-survey-unirii-extra.json',import.meta.url)));
    const seats=['w1176572798','w1176572799','w1176572800','w1176572802'];
    const buildings=districtParts([...southernRails,...uniriiRails,...seats]);
    const group=new Group(), solids=[];
    const {records}=districtRails(group,buildings,solids);
    assert.equal(records.size,20);
    assert.equal(solids.length,28);
    assert.equal(new Set(solids.map(s=>s.sourceId)).size,28);
    assert.equal(group.children[0].children.length,2);
    const {position,color}=group.getObjectByName('unirii-glass:panes').geometry.attributes;
    assert.equal(position.count,16*6);
    for(const [i,id] of [...southernRails].entries()){
        assert.equal(survey[id].material,'glass');
        assert.equal(new Color().fromBufferAttribute(color,i*6).getHexString(),survey[id].colour.slice(1));
    }
    const stone=group.getObjectByName('unirii-glass:stone');
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    for(const b of buildings){
        const c=solids.find(s=>s.sourceId===b.sourceId);
        assert.deepEqual(c.poly,b.ring);
        assert.equal(c.h,b.h);
        assert.equal(c.minH,b.minH);
        if(!seats.includes(b.sourceId))continue;
        ray.ray.origin.set(b.c[0]+.01,2,b.c[1]);
        const [top,bottom,floor]=ray.intersectObject(stone);
        assert.ok(Math.abs(top.point.y-.7)<1e-5 && Math.abs(bottom.point.y-.4)<1e-5);
        assert.ok(Math.abs(floor.point.y-.24)<1e-5);
        if(survey[b.sourceId]){
            const tint=new Color().fromBufferAttribute(stone.geometry.attributes.color,top.face.a);
            assert.equal(tint.getHexString(),survey[b.sourceId].colour.slice(1));
        }
    }
    disposeTree(group);

    // A missing southern rail leaves the northern installation intact.
    const partial=new Group(), remaining=[];
    const fallback=districtRails(partial,buildings.slice(1),remaining);
    assert.equal(fallback.records.size,15);
    assert.equal(remaining.length,19);
    assert.ok(remaining.some(s=>s.sourceId==='w1176591239'));
    assert.ok(!remaining.some(s=>s.sourceId==='w1176128435'));
    disposeTree(partial);
});

function setup(){
    const solids=[], group=new Group();
    return {
        data:{buildings:structuredClone(rows),areas:source.areas,ways:source.ways},
        skipBuildings:new Set(),ground:{heightAt:()=>.2},solids,group,
        poly(poly,o){solids.push({poly,...o});},add(obj){group.add(obj);}
    };
}
test('Old Town keeps four landing walls and a single continuous surface under each crossing',()=>{
    const ctx=setup();
    const finish=prepareCrossings(ctx);
    assert.deepEqual(ctx.skipBuildings,uniriiRails);
    finish();
    assert.deepEqual(ctx.data.buildings,rows);
    assert.equal(ctx.solids.length,12);
    panes(ctx.group,ctx.solids,rows.map(r=>r.id));
    const deck=ctx.group.getObjectByName('unirii-crossings');
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    for(const id of ['w768609382','w768609384']){
        const path=source.ways.find(w=>w.id===id);
        assert.equal(path.access,'no');
        const [[x,z],[u,v]]=path.pts,dx=u-x,dz=v-z,L=Math.hypot(dx,dz);
        for(let i=.23;i<L;i+=.31){
            for(const a of (i>12.9&&i<17.8?[-2.8,0,2.8]:[-.75,0,.75])){
                ray.ray.origin.set(x+(i*dx-a*dz)/L,2,z+(i*dz+a*dx)/L);
                const hits=ray.intersectObject(deck);
                assert.ok(hits.length&&hits[0].point.y<.3);
                assert.equal(hits.filter(h=>Math.abs(h.point.y-.275)<1e-4).length,1);
            }
        }
    }
    disposeTree(ctx.group);
});
test('a changed rail or prior replacement leaves the set with the native builder',()=>{
    for(const patch of [{mat:'brick'},{h:1.2},{minH:.3},{lv:1},{part:false},{poly:rows[0].poly.slice(1)}]){
        const ctx=setup();
        Object.assign(ctx.data.buildings[0],patch);
        assert.equal(prepareCrossings(ctx),undefined);
        assert.equal(ctx.skipBuildings.size,0);
    }
    const ctx=setup();
    ctx.skipBuildings.add(rows[0].id);
    assert.equal(prepareCrossings(ctx),undefined);
    assert.equal(ctx.skipBuildings.size,1);
});
