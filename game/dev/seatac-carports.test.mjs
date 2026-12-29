import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { applySeatacCanopies, reviewedCanopy, seatacCarportRows } from '../src/seatac-canopies.js';
import { parkingPolygonsOverlap } from '../src/parking-layout.js';
import { vehicleSize } from '../src/vehicles.js';
import { canopyGeometry } from '../src/building-canopies.js';
import { triangulate } from '../src/triangulate.js';
import { collideBuildings } from '../src/world-collide.js';
import { pointInPolygon } from '../src/util.js';

const key = 'seattle-seatac', d = readDistrictData(new URL('../data/seattle-seatac.bin.gz',import.meta.url));
const tops = { w647568513:3.4, w647566492:3.4, w647568333:3.9, w647569625:3.8 };
function block(sourceId) {
    const i = d.buildingIds.indexOf(sourceId), b = d.buildings[i];
    return { sourceId, h:d.buildingDimensions?.[i]?.[0] ?? b[1]/10, minH:d.buildingDimensions?.[i]?.[1] ?? b[2]/10,
        flags:b[5], levels:b[6], heightSourceCode:d.buildingInfo[5*i+4], roofProfile:d.buildingRoofProfiles[i],
        ring:structuredClone(d.buildingFootprints[i]), holes:d.buildingHoleFootprints?.[i] || [] };
}

test('Olympic View keeps four distinct open parking roofs through height review and scene construction', () => {
    const bRecs = Object.keys(tops).map(block), buildingSourceTags = d.buildingSourceTags;
    for (const b of bRecs) assert.equal(reviewedCanopy(key,b,buildingSourceTags).top,tops[b.sourceId]);
    applyBuildingReview({key,bRecs,buildingSourceTags});
    assert.ok(bRecs[2].reviewedHeight);
    applySeatacCanopies(key,bRecs,buildingSourceTags);
    for (const b of bRecs) {
        const {x0,x1,z0,pitch} = b.canopy.carport, x = (x0+x1)/2, z = z0+5*pitch;
        const geom = canopyGeometry(b,triangulate);
        assert.deepEqual(b.ring,block(b.sourceId).ring);
        assert.equal(b.h,tops[b.sourceId]);
        assert.ok(b.reviewedNoShopfront && !(b.flags&1));
        assert.equal(b.levels,0);
        assert.equal(b.roofProfile.shape,'hipped');
        assert.ok(Math.abs(geom.native.heightAt(x,z)-b.h)<.01);
        assert.ok(geom.native.heightAt(x,z0)<b.h && geom.native.heightAt(x,z0+10*pitch)<b.h);
        assert.equal(geom.walls.length,4);
        assert.equal(geom.underside.length,2);
        assert.ok(geom.underside.flat().every(p=>p[1]===b.minH));
        assert.equal(b.canopy.posts.length,12);
        const bodies = [{x,z,r:16,poly:b.ring,holes:[],minH:b.minH,h:b.h,roofHeightAt:geom.native.heightAt}];
        for (const [u,v] of b.canopy.posts) {
            assert.ok(pointInPolygon(u,v,b.ring));
            bodies.push({x:u,z:v,r:.10,hw:.07,hd:.07,angle:0,h:b.minH});
            assert.ok(collideBuildings(bodies,u,v,.25,.24));
        }
        assert.ok(collideBuildings(bodies,x,z,.25,.24,3));
        for (let j=0; j<10; j++) for (let u=x0; u<=x1; u+=.25) {
            assert.equal(collideBuildings(bodies,u,z0+(j+.5)*pitch,1.2,.24,2),null);
        }
    }
});

test('All forty parking spaces fit the largest local parked model between the live posts', () => {
    const records = Object.keys(tops).map(block);
    const rows = () => [...seatacCarportRows((x,z)=>records.find(b=>pointInPolygon(x,z,b.ring)))];
    assert.equal(rows().length,0);
    applySeatacCanopies(key,records,d.buildingSourceTags);
    assert.equal(rows().length,4);
    const size = vehicleSize('suv','seattle');
    const rect = (x,z,l,w) => [[x-l,z-w],[x+l,z-w],[x+l,z+w],[x-l,z+w]];
    for (const row of rows()) {
        const b = records.find(b=>b.sourceId===row.sourceId);
        const taken = b.canopy.posts.map(([x,z])=>rect(x,z,.07,.07));
        assert.ok(b.minH>size.height+.24);
        assert.equal(row.stalls.length,10);
        for (const [x,z] of row.stalls) {
            const fp = rect(x,z,size.length/2+.1,size.width/2+.1);
            assert.ok(fp.every(([u,v])=>pointInPolygon(u,v,b.ring)));
            assert.ok(!taken.some(p=>parkingPolygonsOverlap(fp,p)));
            taken.push(fp);
        }
    }
    records[1].skip=true;
    assert.equal(rows().length,3);
});

test('Carports do not replace an enclosed building or override a new mapping', () => {
    const id = 'w647568333';
    const paint = block(id);
    paint.roofColour = '#394959';
    applySeatacCanopies(key,[paint],{[id]:{'roof:colour':paint.roofColour}});
    assert.ok(paint.canopy.carport);
    assert.equal(paint.roofColour,'#394959');
    assert.equal(reviewedCanopy(key,block('w647568611')),undefined);
    assert.equal(reviewedCanopy('seattle-bellevue',block(id)),undefined);
    for (const change of [b=>b.ring[0][0]++, b=>b.levels=1, b=>b.minH=2, b=>b.heightSourceCode=0, b=>b.skip=true]) {
        const b = block(id);
        change(b);
        assert.equal(reviewedCanopy(key,b),undefined);
    }
    for (const tag of [{building:'garage'},{height:'4'},{'building:levels':'1'},{'roof:shape':'flat'}]) {
        assert.equal(reviewedCanopy(key,block(id),{[id]:tag}),undefined);
    }
});
