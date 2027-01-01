import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { fitAvenueCourt, emitAvenueCourt } from '../src/bellevue-avenue.js';
import { planOverlapCuts } from '../src/building-overlap.js';
import { buildCoveredRoadModels } from '../src/covered-road-models.js';
import { ringArea, insideRing } from '../src/building-parts.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { buildingBlocksRoad, collideOne } from '../src/world-collide.js';

const data = readDistrictData(new URL('../data/seattle-bellevue.bin.gz',import.meta.url));

function records() {
    const model = buildCoveredRoadModels(data);
    return ['w1223091246','w1223091251','w1223667608','w1223667609','w1223667610','w1223667611'].map(sourceId => {
        const i = data.buildingIds.indexOf(sourceId), p = data.buildings[i], ring = structuredClone(data.buildingFootprints[i]);
        const xs = ring.map(v => v[0]), zs = ring.map(v => v[1]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
        const passages = (model.passages.get(i) || []).map(q => ({...q,ceilingM:.24+q.clearanceM}));
        return { i,sourceId,ring,x0,x1,z0,z1,c:[(x0+x1)/2,(z0+z1)/2],area:Math.abs(ringArea(ring)),
            h:p[1]/10,minH:p[2]/10,holes:[],roofProfile:structuredClone(data.buildingRoofProfiles[i]),passages };
    });
}

test('Avenue keeps the mapped upper floor and four ground parts through overlap cutting',()=>{
    const group = records(), [outline,wing,...cores] = group;
    assert.equal(fitAvenueCourt(group),true);
    assert.equal(outline.skip,true);
    assert.equal(outline.assemblyPrimary,wing.i);
    assert.deepEqual(outline.assemblyParts,group.slice(1).map(b => b.i));
    assert.equal(wing.minH,3.44);
    assert.equal(wing.h,7.2);
    assert.equal(wing.passageSolids,null);
    assert.deepEqual(planOverlapCuts(group).cuts,[]);
    assert.deepEqual(wing.ring,outline.ring);
    assert.equal(cores.reduce((n,b)=>n+b.area,0).toFixed(2),'99.61');
    for (const b of [wing,...cores]) {
        assert.ok(!b.skip);
        assert.deepEqual(b.ring,data.buildingFootprints[b.i]);
    }
});

test('Avenue relief stays on its original side of the lane and only the observed service corner gains a tone',()=>{
    const group = records(), [,,back,stair,,service] = group;
    assert.ok(fitAvenueCourt(group));
    assert.equal(WALL_TONES[service.sourceId],'#ab9b89');
    const mesh = new MeshBuilder(true), collision = [];
    for (const b of [back,stair,service]) {
        const first = mesh.vc;
        const count = emitAvenueCourt(b,mesh,collision,WALL_TONES,4);
        assert.ok(count>24 && count<380);
        for (let k=first;k<mesh.vc;k++) {
            const [x,y,z] = mesh.p.subarray(3*k,3*k+3);
            assert.ok(x>b.x0-.23 && x<b.x1+.23 && z>b.z0-.23 && z<b.z1+.23);
            assert.ok(y>=0 && y<=3.441);
            assert.ok(b===back ? z>-434.34 : z<-443.1);
        }
    }
    assert.equal(collision.length,3);
    for (const [i,b] of [back,stair,service].entries()) assert.deepEqual(collision[i].poly,b.ring);
});

test('Soffit, panels and supports are solid and both traffic lanes are clear',()=>{
    const group = records(), [,wing,...cores] = group, road = wing.passages;
    assert.ok(fitAvenueCourt(group));
    const collision = [], mb = new MeshBuilder(true);
    for (const b of [wing,...cores]) {
        const start = mb.vc, tone = WALL_TONES[b.sourceId];
        assert.ok(emitAvenueCourt(b,mb,collision,WALL_TONES,4)>0);
        if (tone) {
            const colour = rgb(tone);
            assert.ok(mb.c.subarray(start*3,mb.vc*3).some((_,i,arr) =>
                i%3===0 && colour.every((v,j) => arr[i+j]===v)),b.sourceId);
        }
    }
    assert.ok(mb.p.subarray(0,mb.vc*3).every(Number.isFinite));
    assert.ok(mb.ic/3 < 4000);
    const posts = collision.filter(c => c.kind === 'pier');
    assert.equal(posts.length,6);
    assert.ok(posts.every(c => c.poly.every(p => insideRing(p,wing.ring))));
    for (const core of cores) assert.ok(collision.some(c => buildingBlocksRoad(c,...core.c,.24)));
    assert.ok(road.length);
    for (const {sourceCentreline:[[x,z],[u,v]]} of road) {
        const len = Math.hypot(u-x,v-z);
        for (let i=0; i<=10; i++) for (const offset of [-1.5,0,1.5]) {
            const a = x+(u-x)*i/10+(v-z)*offset/len, b = z+(v-z)*i/10-(u-x)*offset/len;
            for (const c of collision) assert.equal(collideOne(c,a,b,1.1,.24,3.19),null);
        }
    }
    const overhead = collision.find(c => c.sourceId===wing.sourceId);
    assert.ok(buildingBlocksRoad(overhead,-550,-440,.24,3.21));
    assert.ok(!buildingBlocksRoad(overhead,-550,-440,.24,3.19));
});

test('Updated OSM outlines, named businesses and changed passage clearance retain normal processing',()=>{
    for (const change of [
        g => g.pop(),
        g => { g[3].ring[0][1]+=.05; },
        g => { g[2].name='New tenant'; },
        g => { g[1].roofProfile.heightSource='OSM height'; },
        g => { g[1].passages[0].ceilingM=3.8; },
    ]) {
        const g = records();
        change(g);
        const old = structuredClone(g);
        assert.equal(fitAvenueCourt(g),false);
        assert.deepEqual(g,old);
    }
});
