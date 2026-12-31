import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { districtShopfronts } from '../src/district-shopfront.js';
import { emitInternationalPlace } from '../src/seatac-international-place.js';
import { TILE } from '../src/world-shared.js';

const data = readDistrictData(new URL('../data/seattle-seatac.bin.gz',import.meta.url));
const north = 'w294862715', south = 'w294862744';
function tower(sourceId) {
    const i = data.buildingIds.indexOf(sourceId), row = data.buildings[i];
    return {sourceId, ring:data.buildingFootprints[i], h:row[1]/10, levels:row[6],
        flags:row[5], minH:0, name:data.strings[row[4]], roofProfile:data.buildingRoofProfiles[i]};
}

test('International Place rejects different sites, roofs, openings and all modified footprints before writing',()=>{
    const solid = new MeshBuilder(true), trim = new MeshBuilder(), shops = districtShopfronts();
    for(const id of [north,south]){
        const b = tower(id), ring = structuredClone(b.ring);
        ring[2][0] += .05;
        for(const change of [{ring},{h:b.h+.5},{minH:.3},{holes:[ring]},{passages:[{}]},
            {levels:10},{sourceId:'w647214513'},{roofProfile:{...b.roofProfile,shape:'gabled'}}, {assembly:true}]){
            assert.equal(emitInternationalPlace({...b,...change},solid,trim,rgb(WALL_TONES[id]),shops),0);
        }
    }
    assert.equal(solid.ic+trim.ic+shops.bays.length,0);
});

test('SeaTac office slabs preserve the through grid, pale caps, inset bays and mapped 13 Coins frontage',t=>{
    for (const id of [north,south]) {
        const b=tower(id), ring=structuredClone(b.ring);
        const solid=new MeshBuilder(true), trim=new MeshBuilder(), shops=districtShopfronts();
        const walls=[], wall=solid.wall.bind(solid);
        solid.wall=(...args)=>{ walls.push(args); wall(...args); };
        const n=emitInternationalPlace(b,solid,trim,rgb(WALL_TONES[id]),shops);
        assert.ok(n>0);
        assert.equal(n,solid.ic/3);
        assert.deepEqual(b.ring,ring);
        for (const mesh of [solid,trim]) {
            assert.ok(mesh.p.subarray(0,3*mesh.vc).every(Number.isFinite));
            assert.ok(mesh.u.subarray(0,2*mesh.vc).every(Number.isFinite));
            for(let i=0;i<mesh.vc;i++) assert.ok(mesh.p[i*3+1]>=.179 && mesh.p[i*3+1]<=b.h+.001);
            for(let i=0;i<mesh.ic;i+=3){
                const v=mesh.i[i]*3;
                const d=j=>[0,1,2].map(k=>mesh.p[3*mesh.i[i+j]+k]-mesh.p[v+k]);
                const [x,y,z]=d(1), [a,c,e]=d(2);
                assert.ok(Math.hypot(y*e-z*c,z*a-x*e,x*c-y*a)>1e-7,'nondegenerate face');
            }
        }
        const tiles=walls.filter(w=>w[13]===TILE.glass+8+14*16);
        assert.equal(tiles.length,4*19);
        for(let side=0;side<4;side++){
            const panes=tiles.slice(side*19,(side+1)*19);
            const rows=new Set();
            for(const [i,w] of panes.entries()){
                assert.equal((w[10]-w[9])*4,side%2?37:21);
                assert.ok(Math.hypot(w[2]-w[0],w[3]-w[1])>(side%2?55:31));
                if(i) assert.ok(Math.abs(w[4]-panes[i-1][5])<.0001);
                rows.add(Math.floor(w[11]*4));
            }
            assert.equal(rows.size,10);
            assert.ok(Math.abs(panes.at(-1)[5]-(b.h-(id===north?4.25:3.95)))<.0001);
        }
        assert.equal(walls.filter(w=>w[5]===b.h).length,4);
        if (id===south) {
            assert.equal(b.name,'13 Coins');
            assert.equal(shops.bays.length,1);
            const bay=shops.bays[0];
            assert.equal(bay.slot,6);
            assert.ok(bay.x>-784.4 && bay.x<-783.5 && bay.z>970 && bay.z<976);
            assert.equal(walls.filter(w=>w[13]===TILE.glass+8 && w[7]>.99).length,9);
        } else assert.equal(shops.bays.length,0);
        t.diagnostic(id+' '+n+' solid, '+trim.ic/3+' detail triangles');
        assert.ok(n+trim.ic/3<2600);
    }
});
