import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { emitJoinedCorner } from '../src/joined-corners.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { distPointSeg, pointInPolygon } from '../src/util.js';
import { TILE } from '../src/world-shared.js';

const key='bucharest-unirii';
const d=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));

function frontage(sourceId) {
    const i=d.buildingIds.indexOf(sourceId), record=d.buildings[i], roofProfile=d.buildingRoofProfiles[i];
    const b={i,sourceId,roofProfile,h:roofProfile.totalM,ring:structuredClone(d.buildingFootprints[i]),
        holes:d.buildingHoleFootprints[i]||[],minH:record[2]/10,flags:record[5],levels:record[6],
        heightSourceCode:d.buildingInfo[i*5+4]};
    applyBuildingReview({key,bRecs:[b]});
    const solid=new MeshBuilder(true), trim=new MeshBuilder();
    const draw=change=>emitJoinedCorner({...b,...change},solid,trim,[176,171,165]);
    assert.ok(draw({}));
    assert.deepEqual(b.ring,d.buildingFootprints[i]);
    assert.equal(draw({passages:[{}]}),null);
    assert.equal(draw({sourceColour:'#eeeeee'}),null);
    assert.ok((solid.ic+trim.ic)/3<3000,'bounded static geometry on this outline');
    for (const mb of [solid,trim]) {
        assert.ok(mb.p.subarray(0,mb.vc*3).every(Number.isFinite));
        for (let j=1;j<mb.vc*3;j+=3) assert.ok(mb.p[j]>=-.001 && mb.p[j]<=b.h+.001);
    }
    assert.ok(solid.t.subarray(0,solid.vc).includes(TILE.glass),'glass retained when trim is culled');
    // t follows the original OSM edge order. Colour selects a known solid
    // panel so the test can detect a reversed front or a misplaced gate.
    return (hex,edge,min,max)=>{
        const colour=rgb(hex);
        let count=0;
        for (let j=0;j<solid.vc*3;j+=3) {
            if (!colour.every((c,k)=>c===solid.c[j+k])) continue;
            const x=solid.p[j], z=solid.p[j+2];
            const {d,t}=distPointSeg(x,z,...b.ring[edge],...b.ring[edge+1]);
            assert.ok(d>.01 && d<.13 && t>min && t<max);
            assert.ok(!pointInPolygon(x,z,b.ring),'detail must face the street');
            count++;
        }
        assert.ok(count>0,hex+' panel missing');
    };
}

test('Romulus entrance faces east and the frosted fence stays south of its gate',()=>{
    const panel=frontage('w242107733');
    panel('#252d30',2,.78,.97);
    panel('#9caeae',4,.31,1.01);
});

test('Popa Soare shutters are north of the courtyard gate',()=>{
    const panel=frontage('w269823331');
    panel('#756d63',10,.55,1);
    panel('#a8a69d',10,0,.56);
});

test('Valaori gate stays on the southern villa end of the shared edge',()=>{
    frontage('w245117750')('#756d63',0,.89,1);
});
