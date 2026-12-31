import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodeDistrictPack } from '../src/district-pack.js';
import { uniriiRails, southernRails } from '../src/unirii-glass.js';
import { districtDecks, southDecks, southFountainCrown } from '../src/unirii-decks.js';

const read = file => readFileSync(new URL('../data/' + file, import.meta.url));
const pack = decodeDistrictPack(new Uint8Array(gunzipSync(read('bucharest-unirii.bin.gz'))));
const spot = JSON.parse(read('spots/buc-old-town.json'));
const rails = [...uniriiRails].map(sourceId => ({
    sourceId, ring: pack.buildingFootprints[pack.buildingIds.indexOf(sourceId)],
}));
function reproject([x,z]) {
    const {origin,projection} = spot;
    const {lat0,lon0,mPerLat,mPerLon} = pack.proj;
    return [(origin.lon+x/projection.mLon-lon0)*mPerLon, (lat0-origin.lat+z/projection.mLat)*mPerLat];
}

function floorLayers(pos) {
    const floor = [];
    for (let i=0; i<pos.length; i+=9) {
        if (![1,4,7].every(j => pos[i+j] === .24)) continue;
        floor.push([0,3,6].map(j => [pos[i+j],pos[i+j+2]]));
    }
    return function layers(x,z) {
        return floor.filter(tri => {
            const side = tri.map(([a,b],i)=>{
                const [c,d] = tri[(i+1)%3];
                return (c-a)*(z-b)-(d-b)*(x-a);
            });
            return side.every(k=>k>0) || side.every(k=>k<0);
        }).length;
    };
}

test('Unirii district paving stays on the two mapped north crossings, with a single floor at each landing', () => {
    const collision = [];
    const {pos, rgb} = districtDecks(rails, collision);
    assert.equal(pos.length, rgb.length);
    assert.ok(pos.every(Number.isFinite));
    assert.ok(pos.length / 9 < 1200);
    const layers=floorLayers(pos);
    for (const id of ['w768609382','w768609384']) {
        const path = spot.ways.find(w=>w.id === id);
        assert.equal(path.surface, 'paving_stones');
        assert.equal(path.access, 'no');
        const [[x,z],[u,v]] = path.pts.map(reproject);
        const length = Math.hypot(u-x,v-z), dx = (u-x)/length, dz = (v-z)/length;
        const at = (s,t) => layers(x+dx*s-dz*t,z+dz*s+dx*t);
        for (let s=.17; s<length; s+=.43)
            for (const t of [-.82,.01,.7]) assert.equal(at(s,t), 1, id + ' at ' + [s,t]);
        for (const side of [-1,1]) {
            assert.equal(at(15.21,2.5*side),1);
            assert.equal(at(15.21,3.9*side),0);
            assert.equal(at(8.13,2.5*side),0);
            assert.equal(at(21.27,2.5*side),0);
        }
    }
    assert.deepEqual(collision.map(b=>b.sourceId).sort(), ['w1176591239','w1176591241','w1176632023','w1176632024']);
    for (const wall of collision) {
        const source = spot.areas.find(a=>a.id===wall.sourceId);
        assert.equal(source.barrier, 'wall');
        assert.equal(wall.h, Number(source.height));
        assert.equal(source.poly.length,wall.poly.length);
        for (const [i,[x,z]] of source.poly.map(reproject).entries()) {
            const [u,v] = wall.poly[i];
            assert.ok(Math.hypot(x-u,z-v) < .075, wall.sourceId);
            assert.ok(Math.hypot(wall.x-u,wall.z-v) <= wall.r);
        }
    }
});

test('Incomplete or misaligned district rails do not leave deck meshes or lookout colliders', () => {
    const collision = [];
    assert.equal(districtDecks(rails.slice(1),collision), undefined);
    const shifted = {...rails[0],ring:rails[0].ring.map(([x,z])=>[x+10,z])};
    assert.equal(districtDecks([shifted,...rails.slice(1)],collision), undefined);
    assert.deepEqual(collision,[]);
});

test('both south decks meet the two perimeter paths and follow the surveyed parapets', () => {
    const parts=[...southernRails].map(sourceId=>({
        sourceId,ring:pack.buildingFootprints[pack.buildingIds.indexOf(sourceId)],
    }));
    const collision=[], {pos,rgb}=districtDecks(parts,collision,southDecks);
    assert.equal(pos.length,rgb.length);
    assert.ok(pos.every(Number.isFinite));
    assert.ok(pos.length/9<2000);
    assert.equal(collision.length,4);
    for(const wall of collision){
        assert.equal(wall.h,1.4);
        assert.deepEqual(wall.poly,southDecks.lookouts[wall.sourceId]);
    }
    const ends=parts.flatMap(b=>b.ring), layers=floorLayers(pos);
    for(const wall of collision)
        assert.equal(wall.poly.filter(p=>ends.includes(p)).length,4);
    for(const {path} of southDecks.crossings){
        for(const [i,[x,z]] of path.entries()){
            const {line}=southDecks.paths[1-i];
            assert.ok(line.some(([u,v])=>Math.hypot(u-x,v-z)<.01));
        }
        const [[x,z],[u,v]]=path;
        const d=Math.hypot(u-x,v-z);
        for(let s=.093;s<d;s+=.347){
            for(const t of [-.71,.04,.63]){
                const px=x+((u-x)*s-(v-z)*t)/d, pz=z+((v-z)*s+(u-x)*t)/d;
                assert.equal(layers(px,pz),1);
            }
        }
    }
    const broken=structuredClone(parts), empty=[];
    broken[0].ring[1][0]+=.5;
    assert.equal(districtDecks(broken,empty,southDecks),undefined);
    assert.deepEqual(empty,[]);
});

test('only measured crowns over the south paving conflict, preserving mapped trees and rows',()=>{
    const removed=[];
    for(let i=0;i<pack.trees.length;i+=3) {
        const x=pack.trees[i]/10,z=pack.trees[i+1]/10, flags=pack.treeInfo[i+2];
        if(!southFountainCrown(x,z,flags)) continue;
        assert.ok(flags & 32);
        assert.equal(southFountainCrown(x,z,flags&31),false);
        assert.equal(southFountainCrown(x,z,16),false);
        removed.push(i/3);
    }
    assert.deepEqual(removed,[7306,7315,7344,7361,7422,7511,7518,7585,7604,7669,7676,7709]);
    assert.equal(southFountainCrown(-576.51,373.73,0),false);
    assert.equal(southFountainCrown(-576.51,373.73,32),true);
    assert.equal(southFountainCrown(-576.51,381.73,32),false);
});
