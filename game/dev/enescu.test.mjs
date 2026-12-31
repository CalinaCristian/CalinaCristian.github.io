import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { enescuPlan, enescuRoof, emitEnescuWall } from '../src/enescu.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { pointInPolygon } from '../src/util.js';
import { signedArea } from '../src/world-shared.js';

const d=readDistrictData(new URL('../data/bucharest-romana.bin.gz',import.meta.url));
function block(sourceId) {
    const i=d.buildingIds.indexOf(sourceId);
    return {sourceId,ring:d.buildingFootprints[i],holes:d.buildingHoleFootprints[i]||[],
        levels:d.buildings[i][6],minH:d.buildings[i][2]/10,roofProfile:d.buildingRoofProfiles[i]};
}

test('George Enescu courtyard wings have independent roof housings with matching support',()=>{
    for (const [id,x,z] of [['w246126049',682,402.4],['w246126050',657,433]]) {
        const b=block(id), plan=enescuPlan(b);
        assert.ok(plan);
        const roof=enescuRoof(b,plan);
        assert.equal(roof.walls.length,8);
        assert.equal(roof.heightAt(x,z),31.2);
        assert.equal(roof.heightAt(0,0),null);
        assert.equal(roof.heightAt(...b.ring[1]),28.8);
        assert.ok(roof.walls.flat().every(([a,,c])=>pointInPolygon(a,c,b.ring)));
        assert.equal(enescuPlan({...b,ring:b.ring.slice(1)}),null);
        assert.equal(enescuPlan({...b,roofProfile:{...b.roofProfile,shape:'gabled'}}),null);
        assert.equal(enescuPlan({...b,assembly:true}),null);
        assert.equal(enescuPlan({...b,passages:[{}]}),null);
    }
});

test('Romană street details are restricted to the observed edges and leave space for shopfronts',()=>{
    for(const [id,indices] of [['w246126045',[15,16,18,20]],['w180559150',[11,12]]]) {
        const b=block(id);
        assert.ok(enescuPlan(b));
        const wall=new MeshBuilder(), detail=new MeshBuilder(), hits=[];
        for(const [k,[ax,az]] of b.ring.entries()) {
            const [bx,bz]=b.ring[(k+1)%b.ring.length], L=Math.hypot(bx-ax,bz-az);
            const sign=Math.sign(signedArea(b.ring));
            const edge={ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,
                y0:id==='w246126045'?4.38:.18,h:b.roofProfile.eavesM};
            if(emitEnescuWall(wall,detail,id,k,edge,rgb(WALL_TONES[id]))) hits.push(k);
        }
        assert.deepEqual(hits,indices);
        for(const mesh of [wall,detail]) {
            assert.ok(mesh.ic>0 && mesh.ic<32000);
            const pts=mesh.p.subarray(0,mesh.vc*3);
            assert.ok(pts.every(Number.isFinite));
            if(id==='w246126045') assert.ok(pts.every((c,j)=>j%3!==1 || c>=4.379));
        }
    }
});
