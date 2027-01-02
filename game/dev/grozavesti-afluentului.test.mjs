import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { afluentuluiGarage, afluentuluiStrip } from '../src/grozavesti-afluentului.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';

const key='bucharest-grozavesti', garage='w1453379409', neighbour='w1453379408';
const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
const other=rgb('#827d64');
function record(sourceId,tags,changes) {
    const i=data.buildingIds.indexOf(sourceId), a=data.buildings[i], p=data.buildingRoofProfiles[i];
    const b={i,sourceId,levels:a[6],flags:a[5],minH:a[2]/10,h:p.totalM,roofProfile:p,
        heightSourceCode:data.buildingInfo[i*5+4],ring:data.buildingFootprints[i],
        holes:data.buildingHoleFootprints[i]||[],...changes};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:tags?{[sourceId]:tags}:data.buildingSourceTags});
    return b;
}

function render(b,mb=new MeshBuilder(true)) {
    return b.sourceId===garage ? afluentuluiGarage(b,mb,new MeshBuilder(),other,.18,WALL_TONES[garage])
        : afluentuluiStrip(b,mb,other,.18);
}

test('Afluentului reviews leave updated OSM, geometry and assemblies alone',()=>{
    for (const id of [garage,neighbour]) {
        const b=record(id);
        for (const tag of ['height','roof:height','roof:shape','building:levels','min_height'])
            assert.equal(render(record(id,{[tag]:'3'})),null);
        const moved=b.ring.map(([x,z],i)=>[x+(i===4?.1:0),z]);
        for (const changes of [{heightSourceCode:0},{assembly:true},{holes:[b.ring]},{passages:[{}]},
            {sourceRoofColour:'#555555'},{overlapCut:true},{ring:moved}])
            assert.equal(render(record(id,null,changes)),null);
        assert.equal(render({...b,ring:moved}),null);
        assert.equal(render({...b,h:b.h+1}),null);
    }
});

test('Both Afluentului roofs cover exactly their OSM ring and return the drawn heights',()=>{
    for (const id of [garage,neighbour]) {
        const b=record(id), roof=render(b), p=b.roofProfile;
        assert.ok(roof);
        assert.equal(roof.heightAt(0,0),null);
        let area=0;
        for (const face of roof.faces) {
            area+=Math.abs(signedArea(face.map(([x,,z])=>[x,z])));
            const [x,y,z]=[0,1,2].map(i=>face.reduce((s,v)=>s+v[i],0)/3);
            assert.ok(Math.abs(roof.heightAt(x,z)-y)<1e-7);
        }
        assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<1e-7);
        const ys=roof.faces.flat().map(v=>v[1]);
        assert.equal(Math.max(...ys),b.h);
        if (id===garage) {
            assert.deepEqual([b.h,b.levels,p.shape,p.eavesM,p.riseM],[3.74,1,'gabled',2.79,.95]);
            assert.equal(p.heightSource,'oblique image review estimate');
            assert.equal(Math.min(...ys),2.5);
            const [c,d]=b.ring.slice(2,4);
            assert.ok(Math.abs(roof.heightAt((c[0]+d[0])/2,(c[1]+d[1])/2)-b.h)<1e-7);
            assert.ok(Math.abs((d[0]-c[0])*p.axis[1]-(d[1]-c[1])*p.axis[0])<.01);
        } else {
            assert.equal(WALL_TONES[neighbour],undefined);
            assert.deepEqual([p.shape,p.heightSource,b.h],['flat','style estimate',6.4]);
            assert.ok(Math.abs(Math.min(...ys)-5.97)<1e-7);
        }
    }
});

test('Only the garage courtyard elevation receives the low confidence sample',()=>{
    const b=record(garage), [a,c]=b.ring.slice(2,4);
    const mb=new MeshBuilder(true), tone=rgb(WALL_TONES[garage]);
    assert.ok(render(b,mb));
    let counted=0;
    for (let i=0;i<mb.vc*3;i+=3) {
        assert.ok(mb.p.subarray(i,i+3).every(Number.isFinite) && mb.n.subarray(i,i+3).every(Number.isFinite));
        if (!tone.every((v,j)=>mb.c[i+j]===v)) continue;
        const [x,,z]=mb.p.subarray(i,i+3);
        assert.ok(Math.abs((x-a[0])*(c[1]-a[1])-(z-a[1])*(c[0]-a[0]))<.001);
        counted++;
    }
    assert.ok(counted>6 && counted<mb.vc/2);
});
