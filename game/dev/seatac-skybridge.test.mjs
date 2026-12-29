import assert from 'node:assert/strict';
import test from 'node:test';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { passageSolids } from '../src/building-passages.js';
import { MeshBuilder } from '../src/geobuild.js';
import { emitSkybridgeHotel } from '../src/seatac-skybridge.js';
import { buildingBlocksRoad, collideOne } from '../src/world-collide.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { centroid, TILE } from '../src/world-shared.js';

const data = readDistrictData(new URL('../data/seattle-seatac.bin.gz', import.meta.url));
const sourceId='w246328436', i=data.buildingIds.indexOf(sourceId);
function record() {
    const row=data.buildings[i], ring=data.buildingFootprints[i], h=row[1]/10;
    const xs=ring.map(p=>p[0]), zs=ring.map(p=>p[1]);
    const passages=data.buildingPassages[i].map(p=>({...p,ceilingM:.24+p.clearanceM}));
    return {i,sourceId,ring,c:centroid(ring),holes:[],h,minH:row[2]/10,levels:row[6],flags:row[5]&~1,
        x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),
        name:data.strings[row[4]],roofColour:data.strings[row[8]],roofProfile:data.buildingRoofProfiles[i],
        poiSign:data.pois.findIndex(p=>p[6]===i),passages,passageSolids:passageSolids(ring,[],0,h,passages)};
}
function build() {
    const b=record(), cell={solid:new MeshBuilder(true),roof:new MeshBuilder()}, collision=[];
    const original=structuredClone(b);
    const {wallTris}=buildExtrusion({data,city:{id:'seattle'},distId:'seatac',bRecs:[b],wallTris:0,
        collision,str:j=>data.strings[j]||'',cellOf:()=>cell});
    const {skybridgeEntrance,...retained}=b;
    assert.deepEqual(retained,original);
    assert.equal(collision.length,1);
    return {b,cell,wallTris,c:collision[0],skybridgeEntrance};
}

test('the reviewed hotel yields to edited outlines, levels, source heights and drive clearance',()=>{
    const b=record(), p=b.passages[0];
    for (const edit of [{sourceId:'other'}, {name:'other'}, {poiSign:null}, {levels:10}, {h:39}, {minH:1}, {sourceColour:'#aaaaaa'},
        {roofProfile:{...b.roofProfile,heightSource:'OSM height'}}, {assembly:{}}, {holes:[b.ring]},
        {ring:[...b.ring].reverse()}, {passages:[]}, {passages:[p,p]}, {passages:[{...p,widthM:7}]},
        {passages:[{...p,ceilingM:4}]}, {passages:[{...p,sourceCentreline:[[0,0],[1,1]]}]}]) {
        assert.equal(emitSkybridgeHotel({...b,...edit}),false);
    }
});

test('the hotel keeps its OSM perimeter and POI while separating the tower, bowed glass, hall and lobby',t=>{
    const {b,cell,c,wallTris,skybridgeEntrance}=build();
    assert.equal(c.poly,b.ring);
    assert.equal(c.h,b.h);
    assert.equal(data.strings[data.pois[b.poiSign][3]],'Skybridge Seattle Airport Hotel');
    assert.ok(skybridgeEntrance.x>-790 && skybridgeEntrance.x<-782 && skybridgeEntrance.z<351);
    assert.ok(skybridgeEntrance.centreY+skybridgeEntrance.height/2<b.passages[0].ceilingM);
    assert.equal(c.roofHeightAt(-776,325),39.4);
    assert.equal(c.roofHeightAt(-790,325),35.16);
    assert.equal(c.roofHeightAt(-764,336),35.16);
    assert.equal(c.roofHeightAt(-762,343),4.54);
    assert.equal(c.roofHeightAt(-807.6,336.8),7.78);
    assert.equal(c.roofHeightAt(-810,356),null);
    assert.equal(buildingBlocksRoad(c,-764,313,0),false);
    assert.equal(buildingBlocksRoad(c,-764,313,30),true);
    assert.equal(buildingBlocksRoad(c,-764,336,5),false);
    assert.equal(buildingBlocksRoad(c,-764,336,32),true);
    for (const mesh of [cell.solid,cell.roof]) assert.ok(mesh.p.subarray(0,3*mesh.vc).every(Number.isFinite));
    assert.ok(cell.solid.t.subarray(0,cell.solid.vc).includes(TILE.glass));
    assert.equal(wallTris,cell.solid.ic/3);
    const total=wallTris+cell.roof.ic/3;
    assert.ok(total<5000);
    t.diagnostic(total+' triangles in the existing solid and roof batches');
});

test('the six-metre mapped service road remains open beneath the entrance roof',()=>{
    const {b,c}=build(), p=b.passages[0], [a,d]=p.sourceCentreline;
    for (let j=0;j<=12;j++) {
        const x=a[0]+(d[0]-a[0])*j/12, z=a[1]+(d[1]-a[1])*j/12;
        assert.equal(collideOne(c,x,z,p.widthM/2,.24,p.clearanceM-.001),null);
        for (const offset of [-2.99,0,2.99]) assert.equal(buildingBlocksRoad(c,x,z+offset,.24,p.legalMaxheightM),false);
    }
    assert.equal(buildingBlocksRoad(c,-786.3,357,.24,p.clearanceM+.01),true);
    assert.equal(buildingBlocksRoad(c,-786.3,365,.24),false);
    assert.equal(buildingBlocksRoad(c,-783.04,365.25,.24),true);
    assert.equal(buildingBlocksRoad(c,-789.55,352.3,.24),true);
    assert.ok(Math.abs(c.roofHeightAt(-786.3,362.3)-7.48)<1e-6);
    assert.equal(buildingBlocksRoad(c,-786.3,361,8),false);
});
