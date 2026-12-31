import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyMemorialPlot } from '../src/seatac-memorial-plot.js';

const data = readDistrictData(new URL('../data/seattle-seatac.bin.gz',import.meta.url));
const sourceId = 'w647567641', i = data.buildingIds.indexOf(sourceId), p = data.buildings[i];
const record = {i,sourceId,ring:data.buildingFootprints[i],levels:p[6],h:p[1]/10,minH:p[2]/10,flags:p[5],
    name:data.strings[p[4]],style:data.styles[p[0]],holes:[],roofProfile:data.buildingRoofProfiles[i]};

test('The Memorial Park lawn replaces just the estimated house without changing its source',()=>{
    const b = structuredClone(record), neighbour = {...b,sourceId:'w647569260'};
    const quads = [];
    const cellOf = ()=>({grass:{flatQuad:(...args)=>quads.push(args)}});
    applyMemorialPlot('seattle-seatac',[neighbour,b],data,cellOf,'#4f7a3f');
    assert.equal(quads.length,1);
    const [x,z,x1,,,z1] = quads[0];
    assert.ok(Math.abs(x1-x-2*data.green.cx)<1e-6);
    assert.ok(Math.abs(z1-z-data.green.cz)<1e-6);
    assert.ok(x<-940 && x1>-940 && z<-737 && z1>-737);
    assert.equal(b.skip,true);
    assert.equal(b.replacedBy,'washington-memorial-park-lawn');
    assert.equal(neighbour.skip,undefined);
    assert.deepEqual(b.ring,record.ring);
    assert.equal(data.buildingIds[i],sourceId);
});

test('A new survey, movement or change of use invalidates the lawn exception',()=>{
    for (const edit of [b=>b.flags=1,b=>b.ring[0][0]+=.1,b=>b.h=5,b=>b.roofProfile.originalOSM={height:'4'}]) {
        const b = structuredClone(record);
        edit(b);
        applyMemorialPlot('seattle-seatac',[b],data);
        assert.equal(b.skip,undefined);
    }
    const b = {...record};
    applyMemorialPlot('seattle-seatac',[b],{buildingSourceTags:{[sourceId]:{building:'chapel'}}});
    applyMemorialPlot('seattle-bellevue',[b],data);
    assert.equal(b.skip,undefined);
});
