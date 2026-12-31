import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { dinamoRoof, emitDinamoWall } from '../src/dinamo-north.js';
import { pointInPolygon } from '../src/util.js';
import { MeshBuilder } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { WALL_TONES } from '../src/building-wall-tones.js';

const key = 'bucharest-floreasca';
const data = readDistrictData(new URL('../data/bucharest-floreasca.bin.gz', import.meta.url));
function record(sourceId) {
    const i = data.buildingIds.indexOf(sourceId);
    assert.ok(i >= 0,sourceId);
    const b = data.buildings[i], roofProfile = data.buildingRoofProfiles[i];
    return { i, sourceId, ring:data.buildingFootprints[i], h:roofProfile.totalM, roofProfile,
        heightSourceCode:data.buildingInfo[i*5+4], levels:b[6], flags:b[5], style:data.styles[b[0]] };
}

test('Dinamo pitch retains separate footprints and uses explicit OSM roof tags when available', () => {
    const ids=['w245414396','w1100942781','w1189303195','w245414401','w1441704040'];
    const bRecs=ids.map(record);
    applyBuildingReview({key,bRecs});
    assert.deepEqual(bRecs.slice(0,3).map(b=>[b.levels,b.h,b.roofProfile.shape,b.roofProfile.eavesM]),[
        [2,8.31,'hipped',6.3],[2,8.15,'gabled',5.8],[2,8.3,'flat',8.3]
    ]);
    for(const b of bRecs) {
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.ok(WALL_TONES[b.sourceId]);
    }
    for(const id of ids.slice(0,2)) {
        const b=record(id);
        const audit=applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[id]:{'roof:height':'1.3'}}});
        assert.ok(audit.osmKept.includes(id));
        assert.equal(b.roofProfile,data.buildingRoofProfiles[b.i]);
        assert.equal(dinamoRoof(b,new MeshBuilder(true)),null);
    }
});

test('pitch dormer and cross gable both support a player on the drawn slopes', () => {
    const bRecs=['w245414396','w1100942781'].map(record);
    applyBuildingReview({key,bRecs});
    for(const b of bRecs) {
        const mb=new MeshBuilder(true);
        for(const bad of [{overlapCut:true},{minH:.5},{assembly:true},{passages:[[]]},{ring:b.ring.slice(1)}])
            assert.equal(dinamoRoof({...b,...bad},mb),null);
        assert.equal(mb.ic,0);
        const roof=dinamoRoof(b,mb), {ring,roofProfile:{eavesM:h,totalM:top}}=b;
        const x=ring.map(p=>p[0]), z=ring.map(p=>p[1]);
        for(let u=Math.min(...x);u<Math.max(...x);u+=.2) {
            for(let v=Math.min(...z);v<Math.max(...z);v+=.2) {
                if(!pointInPolygon(u,v,ring))continue;
                const y=roof.heightAt(u,v);
                assert.ok(y>=h-.001 && y<=top+.001,[b.sourceId,u,v,y]);
            }
        }
        assert.equal(roof.heightAt(Math.max(...x)+1,z[0],.1),null);
        if(b.sourceId==='w1100942781') {
            const area=roof.faces.reduce((sum,f)=>sum+Math.abs(signedArea(f.map(([x,,z])=>[x,z]))),0);
            assert.ok(Math.abs(area-Math.abs(signedArea(ring)))<.001,area);
            assert.equal(roof.walls.length,6);
            assert.equal(roof.wallColours.length,4);
        } else {
            assert.ok(mb.ic>0);
            const cap=roof.faces[0];
            for(const [x,y,z] of cap)assert.ok(Math.abs(y-roof.heightAt(x,z))<.001);
        }
    }
});

test('street details stay on the photographed sides, inside each mapped wall and its gable', () => {
    const counts = {w245414396:1,w1100942781:2,w1189303195:2,w245414401:0,w1441704040:0};
    const bRecs=Object.keys(counts).map(record);
    applyBuildingReview({key,bRecs});
    let triangles=0;
    for(const b of bRecs) {
        const {ring,sourceId}=b, h=b.roofProfile.eavesM;
        let count=0;
        for(let k=0;k<ring.length;k++) {
            const [ax,az]=ring[k],[bx,bz]=ring[(k+1)%ring.length];
            const L=Math.hypot(bx-ax,bz-az), ux=(bx-ax)/L, uz=(bz-az)/L, s=Math.sign(signedArea(ring));
            const nx=uz*s, nz=-ux*s, y0=.18;
            const mb=new MeshBuilder(true),detail=new MeshBuilder(true);
            const emit=(building,wall={})=>emitDinamoWall(mb,detail,building,{ax,az,bx,bz,nx,nz,L,h,y0,...wall},[205,208,203]);
            assert.equal(emit({...b,levels:3}),false);
            assert.equal(emit({...b,overlapCut:true}),false);
            assert.equal(emit(b,{h:h+.5}),false);
            assert.equal(mb.ic+detail.ic,0);
            if (!emit(b)) continue;
            count++;
            assert.ok(mb.ic>12 && detail.ic>0);
            for(const mesh of [mb,detail]) {
                triangles+=mesh.ic/3;
                for(let i=0;i<mesh.vc*3;i+=3) {
                    const x=mesh.p[i]-ax, y=mesh.p[i+1], z=mesh.p[i+2]-az;
                    const u=x*ux+z*uz, d=x*nx+z*nz;
                    const top=h;
                    assert.ok(u>=-.001 && u<L+.001 && d>-.07 && d<1 && y>y0-.001 && y<top+.001,
                        [sourceId,k,u,d,y]);
                }
            }
        }
        assert.equal(count,counts[sourceId],sourceId);
    }
    assert.ok(triangles<2300,triangles);
});
