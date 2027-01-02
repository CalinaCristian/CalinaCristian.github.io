import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { emitBogdanSide } from '../src/grozavesti-bogdan-upper.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';

const key='bucharest-grozavesti';
const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
function record(sourceId,tags={}) {
    const i=data.buildingIds.indexOf(sourceId), row=data.buildings[i], p=data.buildingRoofProfiles[i];
    // The extrusion receives four-decimal heights, while roof metadata
    // retains the source double. Both the test and the live guard need both.
    const b={i,sourceId,roofProfile:p,h:+p.totalM.toFixed(4),minH:row[2]/10,flags:row[5],levels:row[6],
        heightSourceCode:data.buildingInfo[5*i+4],style:data.styles[row[0]],
        ring:data.buildingFootprints[i],holes:data.buildingHoleFootprints[i]||[],
        sourceSurface:data.buildingUnions.surfaces.find(s=>s.i===i)?.surface};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{...data.buildingSourceTags[sourceId],...tags}}});
    return b;
}
function draw(b,k) {
    const mb=new MeshBuilder(true), detail=new MeshBuilder(true);
    const [ax,az]=b.ring[k], [bx,bz]=b.ring[(k+1)%b.ring.length];
    const L=Math.hypot(bx-ax,bz-az), sign=Math.sign(signedArea(b.ring));
    const nx=sign*(bz-az)/L, nz=sign*(ax-bx)/L;
    const hit=emitBogdanSide(b,k,mb,detail,{ax,az,bx,bz,nx,nz,L,y0:.18,h:b.roofProfile.eavesM},
        rgb(WALL_TONES[b.sourceId]||'#f0f0f0'));
    return {mb,detail,hit};
}

const sides=[
    ['w1453379397',4,'hipped','#c6b48b'],
    ['w539570255',3,'hipped','#a9aaa2'],
    ['w539570254',1,'flat','#d4cacd']
];

for (const [id,side,shape,colour] of sides) {
    test(id+' replaces windows on one observed side, retains unmeasured heights and the source footprint',()=>{
        const b=record(id), p=b.roofProfile, original=data.buildingRoofProfiles[b.i];
        assert.equal(WALL_TONES[id],colour);
        assert.equal(p.shape,shape);
        assert.deepEqual([p.eavesM,p.totalM,p.riseM,p.heightSource,p.riseSource],
            [original.eavesM,original.totalM,original.riseM,original.heightSource,original.riseSource]);
        assert.ok(!b.reviewedHeight);
        assert.equal(b.h,+original.totalM.toFixed(4));
        assert.equal(b.levels,data.buildings[b.i][6]);
        assert.deepEqual(b.ring,data.buildingFootprints[b.i]);
        for(let i=0;i<b.ring.length;i++) {
            const {mb,detail,hit}=draw(b,i);
            assert.equal(hit,i===side);
            if (!hit) { assert.equal(mb.ic+detail.ic,0); continue; }
            assert.ok(mb.ic>6 && mb.ic+detail.ic<2050);
            for (const m of [mb,detail]) {
                assert.ok(m.i.subarray(0,m.ic).every(x=>x<m.vc));
                assert.ok(m.p.subarray(0,m.vc*3).every(Number.isFinite));
            }
            const ys=mb.p.subarray(0,mb.vc*3).filter((_,j)=>j%3===1);
            if (side===4) {
                assert.ok(detail.ic>900);
                assert.ok(Math.abs(Math.max(...ys)-8.003)<.001);
            } else if (side===1) {
                assert.ok(ys.filter(y=>Math.abs(y-6.497)<.001).length>=4*4);
                assert.ok(Math.max(...ys)<6.52);
            } else assert.ok(Math.max(...ys)<6.43);
        }
    });

    test(id+' declines tagged heights, altered geometry and split sides',()=>{
        const b=record(id);
        for (const patch of [{sourceColour:'#ab1234'},{sourceRoofColour:'#282828'},{sourceSurface:{walls:[]}},
            {passages:[{}]},{assembly:true},{holes:[{}]},{overlapCut:true},{minH:.7},{flags:b.flags|1},{h:b.h+.01},
            {ring:b.ring.map(([x,z],i)=>[i===1?x+.04:x,z])},
            {roofProfile:{...b.roofProfile,raw:{'roof:angle':'15'}}}]) {
            const {mb,detail,hit}=draw({...b,...patch},side);
            assert.equal(hit,false);
            assert.equal(mb.ic+detail.ic,0);
        }
        // An independent OSM storey count can coexist with a roof-only
        // observation. Preserve that count and decline the old side mesh.
        const measured=record(id,{'building:levels':3});
        const p={...measured.roofProfile,heightSource:'OSM building:levels estimate'};
        assert.equal(draw({...measured,levels:3,roofProfile:p},side).hit,false);
        for (const tags of [{height:9},{'roof:height':1.4},{'roof:shape':'gabled'}]) {
            const guarded=record(id,tags);
            assert.equal(guarded.roofProfile,data.buildingRoofProfiles[b.i]);
            assert.equal(draw(guarded,side).hit,false);
        }
    });
}
