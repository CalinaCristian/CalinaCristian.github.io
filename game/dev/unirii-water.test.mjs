import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Ground } from '../src/spots/ground.js';
import { disposeTree, inPoly } from '../src/spots/kit.js';
import { FOUNTAIN_WATER } from '../src/landmarks/fountain-water.js';
import { buildUniriiWater } from '../src/spots/scenes/unirii-water.js';

test('Unirii plaza uses six level OSM basins with all mapped jets, without altering the source or retaining geometry', t => {
    const data = JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
    const snapshot = JSON.stringify(data);
    const ground = new Ground(data.terrain);
    const y = ground.heightAt(0,0);
    ground.mod((x,z,h) => y + (h-y)*0.35);
    const added = [], collisions = new Map();
    const size = FOUNTAIN_WATER.size;
    const group = buildUniriiWater({data,ground,add:o => added.push(o),poly:(ring,c) => collisions.set(c.source,c)});
    t.after(() => { if (FOUNTAIN_WATER.size > size) disposeTree(group); });
    assert.equal(added.length,1);
    assert.equal(added[0],group);
    assert.equal(JSON.stringify(data), snapshot);
    const footprints = group.userData.waterFootprints;
    assert.deepEqual(footprints.map(f=>f.sourceId).sort(), [
        'w1128204292','w1128204293','w1176581103','w1176591248','w1176632036','w1176632037',
    ]);
    assert.equal(group.children.length,3);
    const water = group.children.find(m => FOUNTAIN_WATER.has(m));
    const jets = group.getObjectByName('fountain-jets');
    assert.equal(FOUNTAIN_WATER.size,size+1);
    assert.ok(group.children.some(m=>m.castShadow && m.receiveShadow));
    assert.ok(group.children.every(m=>m.material.userData.shared));
    const tris = group.children.reduce((n,m)=>n+(m.geometry.index?.count ?? m.geometry.attributes.position.count)/3,0);
    assert.ok(tris < 7000);
    for (const {sourceId,ring} of footprints) {
        const source = data.areas.find(a=>a.id===sourceId);
        assert.deepEqual([...ring].sort(),[...source.poly].sort());
        const {y0,y1}=collisions.get(sourceId);
        for(const [x,z] of ring) {
            const h=ground.heightAt(x,z);
            assert.ok(y0 < h && h < y1-0.25);
        }
    }
    for(const m of [water,jets]) {
        const p = m.geometry.attributes.position;
        for(let i=0;i<p.count;i++) {
            const basin = footprints.find(f=>inPoly(p.getX(i),p.getZ(i),f.ring));
            assert.ok(basin,'water and spray stay inside a mapped polygon');
            const surface=collisions.get(basin.sourceId).y1-0.25;
            if(m===water) assert.ok(Math.abs(p.getY(i) - surface) < 1e-5);
            if(m===jets && m.geometry.attributes.aJ.getX(i)===2)
                assert.ok(Math.abs(p.getY(i)+m.position.y-surface-0.02) < 1e-5);
        }
    }
    // The cylinder's lower ring sits around each nozzle. Check real anchors
    // instead of relying on a fixed number of triangles per spray element.
    const p=jets.geometry.attributes.position, j=jets.geometry.attributes.aJ;
    const anchors=data.pois.filter(a=>a.amenity==='fountain' && footprints.some(f=>inPoly(a.x,a.z,f.ring)));
    assert.equal(anchors.length,98);
    for(const {x,z} of anchors) {
        let found=false;
        for(let i=0;i<p.count;i++) if(j.getX(i)===0 && Math.hypot(x-p.getX(i),z-p.getZ(i))<0.1) {found=true;break;}
        assert.ok(found);
    }
    disposeTree(group);
    assert.equal(FOUNTAIN_WATER.size,size);
});

test('absent plaza data does not instantiate the boulevard landmark', () => {
    assert.equal(buildUniriiWater({data:{areas:[],pois:[]}}),null);
});
