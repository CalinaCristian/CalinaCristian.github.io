import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { TILE, signedArea } from '../src/world-shared.js';
import { emitOneMain } from '../src/one-main.js';

const id='w192567185', data=readDistrictData(new URL('../data/seattle-bellevue.bin.gz',import.meta.url));
const index=data.buildingIds.indexOf(id), poly=data.buildingFootprints[index];
const colour=rgb(WALL_TONES[id]);
const fronts=[0,1,2,3,4,5,6,12,13,14,15,16];

function edgeAt(ring,i){
    const [ax,az]=ring[i], [bx,bz]=ring[(i+1)%ring.length];
    const L=Math.hypot(bx-ax,bz-az),sign=Math.sign(signedArea(ring));
    const h=data.buildingDimensions?.[index]?.[0] ?? data.buildings[index][1]/10;
    return {ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,y0:.18,h};
}

test('One Main uses only the packed street faces, in either winding',()=>{
    assert.equal(WALL_TONES[id],'#d4c8aa');
    assert.equal(data.buildings[index][6],10);
    const displayCounts={3:3,4:3,12:1,14:1,15:2};
    for(const ring of [poly,[...poly].reverse()]){
        const sides=[], rooms=[], floors=new Set();
        let tris=0;
        for(let i=0;i<ring.length;i++){
            const edge=edgeAt(ring,i), solid=new MeshBuilder(true), trim=new MeshBuilder(), bays=[];
            const k=ring===poly ? i : (2*ring.length-2-i)%ring.length;
            if(!emitOneMain(solid,trim,edge,colour,bays)){
                assert.equal(solid.ic+trim.ic+bays.length,0);
                continue;
            }
            sides.push(k);
            const {nx,nz,ax,az,L,h}=edge;
            assert.equal(bays.length,displayCounts[k]??0);
            for(const b of bays){
                assert.ok(nz>.99 && b.framed && b.fixedLayout && b.slot===9);
                assert.ok(Math.abs(Math.atan2(nx,nz)-b.yaw)<1e-6);
                assert.ok(b.y>.18 && b.y+b.height<3.33);
                const along=Math.abs((b.x-ax)*nz-(b.z-az)*nx);
                assert.ok(along>b.width/2 && along+b.width/2<L);
                rooms.push(b);
            }
            assert.ok(solid.t.subarray(0,solid.vc).includes(TILE.glass+16*14));
            for(const mesh of [solid,trim]){
                tris+=mesh.ic/3;
                assert.ok(mesh.i.subarray(0,mesh.ic).every(j=>j<mesh.vc));
                for(let j=0;j<mesh.vc*3;j+=3){
                    const [x,y,z]=mesh.p.subarray(j,j+3);
                    const depth=(x-ax)*nx+(z-az)*nz;
                    assert.ok(y>=.179 && y<=h && depth>=-.005 && depth<2.06);
                    if(mesh===trim && y>4.5 && depth>1.035 && mesh.n[j+1]<-.99){
                        floors.add(y.toFixed(3));
                    }
                }
            }
        }
        assert.deepEqual(sides.sort((a,b)=>a-b),fronts);
        assert.equal(floors.size,9);
        assert.equal(rooms.length,10);
        assert.deepEqual(new Set(rooms.map(b=>b.mappedLayout)),new Set([9,14,15,16]));
        assert.ok(tris<3000);
    }
});

test('One Main declines changed heights, moved or partial walls and inverted normals without writes',()=>{
    for(const i of fronts){
        const e=edgeAt(poly,i), solid=new MeshBuilder(true), trim=new MeshBuilder(), bays=[];
        for(const change of [{y0:1},{h:35},{h:NaN},{ax:e.ax+.075},{bz:e.bz+.08},
            {L:e.L-.15},{nx:-e.nx,nz:-e.nz}]){
            assert.equal(emitOneMain(solid,trim,{...e,...change},colour,bays),false);
        }
        assert.equal(solid.ic+trim.ic+bays.length,0);
    }
});
