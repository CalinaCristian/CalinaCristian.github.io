import assert from 'node:assert/strict';
import test from 'node:test';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { emitBellevueLowRise } from '../src/bellevue-low-rise.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { TILE } from '../src/world-shared.js';

const d=readDistrictData(new URL('../data/seattle-bellevue.bin.gz',import.meta.url));
const sourceId='w243990028', i=d.buildingIds.indexOf(sourceId), row=d.buildings[i];
const b={sourceId,ring:d.buildingFootprints[i],h:row[1]/10,minH:row[2]/10,
    flags:row[5],levels:row[6],roofProfile:d.buildingRoofProfiles[i]};
const colour=rgb(WALL_TONES[sourceId]);

test('Alley 111 preserves the twelve levels, roof, and all eight street and courtyard edges',()=>{
    const m=new MeshBuilder(true), trim=new MeshBuilder(), original=structuredClone(b);
    const count=emitBellevueLowRise(b,m,trim,colour);
    assert.ok(count>0 && trim.ic>0);
    assert.equal(count,m.ic/3);
    assert.ok(count+trim.ic/3<2000);
    assert.deepEqual(b,original);
    for(const mesh of [m,trim]) {
        assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
        for(let j=0;j<mesh.vc;j++)assert.ok(mesh.p[3*j+1]>=.179 && mesh.p[3*j+1]<=43.201);
    }
    for(const [x,z] of b.ring) {
        const y=[];
        for(let j=0;j<m.vc;j++) if(Math.hypot(m.p[j*3]-x,m.p[j*3+2]-z)<.002)y.push(m.p[j*3+1]);
        assert.ok(Math.abs(Math.min(...y)-.18)<.001 && Math.abs(Math.max(...y)-43.2)<.001);
    }
    assert.ok(m.t.subarray(0,m.vc).some((t,j)=> t===TILE.glass+13*16 && m.u[j*2+1]===5.5));
});

test('Story Coffee and Minamoto have clear east-facing shop bays',()=>{
    const m=new MeshBuilder(true), trim=new MeshBuilder();
    emitBellevueLowRise(b,m,trim,colour);
    const pins=d.pois.filter(row=>row[6]===i);
    assert.deepEqual(pins.map(row=>d.strings[row[3]]).sort(),['Minamoto','Story Coffee']);
    for(const pin of pins){
        const z=pin[2]/10;
        // Check entire triangles, including canopies whose end vertices
        // might both lie clear while the middle crosses the sign.
        for(const mesh of [trim,m]) for(let j=0;j<mesh.ic;j+=3) {
            const vs=Array.from(mesh.i.subarray(j,j+3),n=>n*3);
            if(vs.every(v=>mesh.p[v]<209.5 || mesh.p[v+1]>=4.21))continue;
            if(mesh===m && mesh.t[vs[0]/3]===TILE.glass+13*16)continue;
            assert.ok(vs.every(v=>mesh.p[v+2]<z-2.75) || vs.every(v=>mesh.p[v+2]>z+2.75),d.strings[pin[3]]);
        }
    }
});

test('a changed outline, source, tenant flag or height leaves the normal Bellevue path intact',()=>{
    const m=new MeshBuilder(true), trim=new MeshBuilder(), p=b.roofProfile;
    const moved=structuredClone(b.ring);
    moved[5][0]+=.05;
    for(const delta of [{sourceId:'w0'},{ring:moved},{ring:b.ring.slice().reverse()},{flags:b.flags|1},
        {minH:.1},{sourceColour:'#123456'},{sourceRoofColour:'#123456'},{assembly:{}},{overlapCut:true},
        {holes:[[]]},{passages:[{}]},{passageSolids:[{}]},{h:44},{levels:11},{roofProfile:null},
        {roofProfile:{...p,shape:'hipped'}},{roofProfile:{...p,heightSource:'OSM height'}}])
        assert.equal(emitBellevueLowRise({...b,...delta},m,trim,colour),0);
    assert.equal(m.ic+trim.ic,0);
});
