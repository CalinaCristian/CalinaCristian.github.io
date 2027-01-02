import assert from 'node:assert/strict';
import test from 'node:test';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { passageSolids } from '../src/building-passages.js';
import { MeshBuilder } from '../src/geobuild.js';
import { emitHilton } from '../src/seatac-hilton.js';
import { buildingBlocksRoad, collideOne } from '../src/world-collide.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { centroid, signedArea, TILE } from '../src/world-shared.js';

const data=readDistrictData(new URL('../data/seattle-seatac.bin.gz',import.meta.url));
const sourceId='r5186200', i=data.buildingIds.indexOf(sourceId);
function record() {
    const ring=data.buildingFootprints[i], holes=data.buildingHoleFootprints[i], row=data.buildings[i], h=row[1]/10;
    const xs=ring.map(p=>p[0]), zs=ring.map(p=>p[1]);
    const passages=data.buildingPassages[i].map(p=>({...p,ceilingM:.24+p.clearanceM}));
    const poiSign=data.pois.findIndex(p=>p[6]===i && data.strings[p[3]]==='Hilton Seattle Airport & Conference Center');
    return {i,sourceId,ring,holes,h,minH:row[2]/10,levels:row[6],flags:78,c:centroid(ring),name:'Hilton',poiSign,
        x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),
        roofProfile:data.buildingRoofProfiles[i],passages,passageSolids:passageSolids(ring,holes,0,h,passages)};
}
function build() {
    const b=record(), original=structuredClone(b), collision=[];
    const cell={solid:new MeshBuilder(true),detail:new MeshBuilder(),roof:new MeshBuilder()};
    const {wallTris}=buildExtrusion({data,city:{id:'seattle'},distId:'seatac',bRecs:[b],wallTris:0,
        collision,str:j=>data.strings[j]||'',cellOf:()=>cell});
    const {hiltonEntrance,...source}=b;
    assert.deepEqual(source,original);
    assert.equal(collision.length,1);
    return {b,c:collision[0],hiltonEntrance,cell,wallTris};
}

test('Hilton reverts to source geometry when the plan, garden, height or drive changes',()=>{
    const b=record(), p=b.passages[0];
    for(const edit of [{name:'other'},{sourceId:'other'},{assembly:{}},{sourceSurface:{}},{poiSign:null},
        {ring:b.ring.slice(1)},{holes:[]},{holes:[b.holes[0].slice().reverse()]},{levels:3},{h:13},
        {passages:[]},{passages:[{...p,sourceRoadId:'other'}]},{passages:[{...p,ceilingM:5}]},
        {roofProfile:{...b.roofProfile,heightSource:'OSM height'}},{sourceColour:'#dddddd'}])
        assert.equal(emitHilton({...b,...edit}),false);
});

test('the four Hilton sections partition the actual ring around the garden and retain the two POIs',t=>{
    const {b,c,hiltonEntrance:f,cell,wallTris}=build();
    assert.equal(c.poly,b.ring);
    assert.equal(c.holes,b.holes);
    assert.deepEqual(data.pois.filter(p=>p[6]===i).map(p=>data.strings[p[3]]).sort(),
        ['Hilton Seattle Airport & Conference Center',"Spencer's"]);
    assert.ok(b.poiSign>=0 && f.z>635 && f.centreY-f.height/2>4.55);
    const area=c.passageSolids.filter(s=>s.y1>=5 && s.y0<12).reduce((a,s)=>a+signedArea(s.polys[0]),0);
    assert.ok(Math.abs(area-signedArea(b.ring)-signedArea(b.holes[0]))<.0001);
    assert.equal(c.roofHeightAt(-780,580),null);
    assert.equal(c.roofHeightAt(-780,550),12.8);
    assert.equal(c.roofHeightAt(-780,610),7.05);
    assert.equal(c.roofHeightAt(-735,615),5.25);
    assert.equal(c.roofHeightAt(-806,618),16);
    assert.equal(c.roofHeightAt(-780,630),7.25);
    assert.ok(cell.solid.t.subarray(0,cell.solid.vc).includes(TILE.glass+13*16));
    assert.equal(wallTris,cell.solid.ic/3);
    let triangles=0;
    for(const mesh of Object.values(cell)) {
        assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
        triangles+=mesh.ic/3;
    }
    t.diagnostic(triangles+' triangles across the three existing batches');
    assert.ok(triangles<5000);
});

test('the full swept OSM lane stays clear, with collidable columns and lobby',()=>{
    const {b,c}=build(), p=b.passages[0], [a,d]=p.sourceCentreline;
    for(let k=0;k<=32;k++) {
        const x=a[0]+(d[0]-a[0])*k/32,z=a[1]+(d[1]-a[1])*k/32;
        assert.equal(collideOne(c,x,z,p.widthM/2,.24,p.clearanceM-.001),null);
        for(const off of [-1.49,0,1.49]) assert.equal(buildingBlocksRoad(c,x,z+off,.24),false);
    }
    assert.equal(buildingBlocksRoad(c,-780,610,.24),true);
    assert.equal(buildingBlocksRoad(c,-780,634,.24),false);
    assert.equal(buildingBlocksRoad(c,-780,634,4.6),true);
    assert.equal(buildingBlocksRoad(c,-775.55,634.55,.24),true);
    assert.equal(buildingBlocksRoad(c,-780,580,.24),false);
});
