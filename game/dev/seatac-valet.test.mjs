import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { canopyGeometry } from '../src/building-canopies.js';
import { applySeatacCanopies } from '../src/seatac-canopies.js';
import { valetDetails, valetOffice, valetPosts } from '../src/seatac-valet.js';
import { triangulate } from '../src/triangulate.js';
import { collideBuildings } from '../src/world-collide.js';
import { pointInPolygon } from '../src/util.js';
import { MeshBuilder } from '../src/geobuild.js';

const data = readDistrictData(new URL('../data/seattle-seatac.bin.gz',import.meta.url));
const sourceId = 'w647567572', key = 'seattle-seatac', i = data.buildingIds.indexOf(sourceId);
const block = () => ({ sourceId, h:data.buildings[i][1]/10, minH:0, flags:data.buildings[i][5],
    heightSourceCode:data.buildingInfo[5*i+4], ring:structuredClone(data.buildingFootprints[i]),
    holes:[], roofProfile:data.buildingRoofProfiles[i] });

test('Lot B opens the mapped lane crossings under the measured roof and keeps the office solid', () => {
    const b = block();
    applySeatacCanopies(key,[b],data.buildingSourceTags);
    const geom = canopyGeometry(b,triangulate);
    assert.ok(b.canopy.valet && b.reviewedNoShopfront && !(b.flags&1));
    assert.equal(geom.native.heightAt(-752,-50),6);
    assert.equal(geom.walls.length,6);
    assert.equal(b.minH,4.84);
    const solid = new MeshBuilder(), labels = [];
    valetDetails(b,geom.walls,{solid},{get:s=>s},(...args)=>labels.push(args[8]));
    assert.deepEqual(labels,['Lot B','MasterPark']);
    const bodies = [{x:-740,z:-30,r:60,poly:b.ring,holes:[],minH:b.minH,h:b.h}];
    const corners = b => [[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,c])=>[b.x+a*b.hw,b.z+c*b.hd]);
    valetOffice(b,solid,.15,corners,()=>true,bodies);
    assert.equal(bodies.length,1);
    valetOffice(b,solid,.15,corners,()=>false,bodies);
    assert.ok(collideBuildings(bodies,-718,-44,.5,.24));
    for (const [x,z] of valetPosts()) {
        assert.ok(pointInPolygon(x,z,b.ring));
        bodies.push({x,z,r:.26,hw:.18,hd:.18,angle:0,h:b.minH});
    }
    const node = n => data.roadNodePositions.slice(n*2,n*2+2);
    for (const [a,c] of [[1523,1525],[1492,3174],[2988,1524]]) {
        const [x,z] = node(a), [u,v] = node(c);
        for (let j=0;j<=40;j++)
            assert.equal(collideBuildings(bodies,x+(u-x)*j/40,z+(v-z)*j/40,1.4,.24,3.9),null);
    }
    assert.ok(collideBuildings(bodies,-752,-50,.6,.24,5));
});

test('Lot B correction leaves the source pack, changed geometry and explicit height data alone', () => {
    for (const change of [b=>b.ring[1][0]++,b=>b.levels=1,b=>b.minH=1,b=>b.sourceId='other']) {
        const b=block();
        change(b);
        applySeatacCanopies(key,[b]);
        assert.equal(b.canopy,undefined);
    }
    const b=block();
    applySeatacCanopies('seattle-bellevue',[b]);
    applySeatacCanopies(key,[b],{[sourceId]:{height:'7'}});
    assert.equal(b.canopy,undefined);
    assert.equal(data.buildingRoofProfiles[i].totalM,4.2);
});
