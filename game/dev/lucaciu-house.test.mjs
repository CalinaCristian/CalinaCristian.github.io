import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea, TILE } from '../src/world-shared.js';
import { emitLucaciu, emitLucaciu49 } from '../src/lucaciu-house.js';

const key='bucharest-unirii', data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
function reviewedHouse(sourceId) {
    const i=data.buildingIds.indexOf(sourceId), row=data.buildings[i], ring=data.buildingFootprints[i];
    const b={sourceId,i,ring,holes:[],levels:row[6],flags:row[5],roof:data.roofs[row[3]],h:row[1]/10,
        minH:row[2]/10,roofProfile:data.buildingRoofProfiles[i],heightSourceCode:data.buildingInfo[i*5+4]};
    const colour=rgb(WALL_TONES[sourceId]);
    const tagged={...b,roofProfile:{...b.roofProfile,originalOSM:{height:'6'}}};
    applyBuildingReview({key,bRecs:[tagged]});
    assert.ok(!tagged.reviewedHeight);
    applyBuildingReview({key,bRecs:[b]});
    assert.equal(b.ring,ring);
    return {b,ring,colour};
}

test('Vasile Lucaciu 51 has a two-storey street bay and four openings on the OSM frontage',()=>{
    const {b,ring,colour}=reviewedHouse('w1065602540');
    assert.equal(b.h,7.4);
    assert.equal(b.levels,2);
    assert.equal(b.roofProfile.shape,'flat');
    assert.equal(b.flags&1,0);
    let tris=0;
    for (const [k,[ax,az]] of ring.entries()) {
        const [bx,bz]=ring[(k+1)%ring.length], L=Math.hypot(bx-ax,bz-az), s=Math.sign(signedArea(ring))/L;
        const mb=new MeshBuilder(true), edge={ax,az,bx,bz,L,nx:(bz-az)*s,nz:(ax-bx)*s,y0:.18,h:b.h,k};
        assert.equal(emitLucaciu({...b,sourceColour:'#fefefe'},mb,edge,colour),false);
        assert.equal(emitLucaciu({...b,levels:3},mb,edge,colour),false);
        assert.equal(emitLucaciu(b,mb,edge,colour),true);
        assert.ok(mb.p.subarray(0,mb.vc*3).every(Number.isFinite));
        assert.ok(mb.i.subarray(0,mb.ic).every(v=>v<mb.vc));
        for(let j=1;j<mb.vc*3;j+=3) assert.ok(mb.p[j]>=.179&&mb.p[j]<7.401);
        const panes=mb.t.subarray(0,mb.vc).filter(v=>v===TILE.glass+13*16);
        assert.equal(panes.length,k===6 ? 16 : 0);
        if(k===6) assert.ok(edge.nz>.9);
        tris+=mb.ic/3;
    }
    assert.ok(tris<460);
});

test('Vasile Lucaciu 49 closes the hipped roof at its south-facing glazed cross-gable',()=>{
    const {b,ring,colour}=reviewedHouse('w309155252');
    assert.equal(b.h,8);
    assert.equal(b.roofProfile.eavesM,5.4);
    assert.equal(b.roofProfile.shape,'hipped');
    const mb=new MeshBuilder(true);
    assert.equal(emitLucaciu49({...b,sourceColour:'#22dd33'},mb,colour),null);
    assert.equal(emitLucaciu49({...b,overlapCut:true},mb,colour),null);
    assert.equal(emitLucaciu49({...b,h:10},mb,colour),null);
    assert.equal(mb.ic,0);
    const {faces,heightAt}=emitLucaciu49(b,mb,colour);
    assert.ok(mb.p.subarray(0,mb.vc*3).every(Number.isFinite));
    assert.equal(mb.t.subarray(0,mb.vc).filter(v=>v===TILE.glass+13*16).length,6*6);
    assert.ok(mb.ic/3<300); // includes glazing, glass blocks, roof lights and the canopy
    let lights=0;
    for(let j=0;j<mb.vc;j++) {
        const [x,y,z]=mb.p.subarray(3*j,3*j+3);
        if (z>=-259.3||y<=b.roofProfile.eavesM+.001) continue;
        const rise=y-heightAt(x,z);
        assert.ok(rise>.02&&rise<.065);
        lights++;
    }
    assert.ok(lights>60);
    let area=0;
    for (const tri of faces) {
        const footprint=tri.map(([x,y,z])=>[x,z]);
        const d=Math.abs(signedArea(footprint));
        assert.ok(d>1);
        area+=d;
        const [x,y,z]=[0,1,2].map(j=>tri.reduce((s,p)=>s+p[j],0)/3);
        assert.ok(Math.abs(heightAt(x,z)-y)<1e-6);
    }
    assert.ok(Math.abs(area-Math.abs(signedArea(ring)))<1e-6);
    const southPeak=faces.flat().find(([x,y,z])=>y===8&&z>-259);
    assert.ok(southPeak);
    const [x,,z]=southPeak;
    assert.ok(Math.abs(heightAt(x,z)-8)<1e-6);
    assert.equal(heightAt(x,z+.2),null);
    assert.ok(heightAt(x,z+.2,.4)>7.98);
    assert.ok(ring.every(([x,z])=>Math.abs(heightAt(x,z)-5.4)<1e-6));
});
