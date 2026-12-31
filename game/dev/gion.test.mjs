import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { INVENTORY } from '../src/bucharest-inventory.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { emitGion } from '../src/gion.js';

const id='w242107755';
const district=readDistrictData(new URL('../data/bucharest-unirii.bin.gz',import.meta.url));
const poly=district.buildingFootprints[district.buildingIds.indexOf(id)];
const row=INVENTORY.find(r=>r[0]===id);
const paint=rgb('#dfd0ba');

function edgeAt(ring,i){
    const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length];
    const L=Math.hypot(bx-ax,bz-az),sign=Math.sign(signedArea(ring));
    return {ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,y0:.18,h:row[5]-row[7],tile:8};
}

test('Gion 13 fits the street edge and courtyard return in both windings',()=>{
    assert.deepEqual(row.slice(1,8),[20768,'','unirii','house',7,2,1.52]);
    for(const ring of [poly,[...poly].reverse()]){
        const sides=[];
        for(let i=0;i<ring.length;i++){
            const edge=edgeAt(ring,i),solid=new MeshBuilder(true),trim=new MeshBuilder();
            if(!emitGion(solid,trim,id,edge,paint)){
                assert.equal(solid.ic+trim.ic,0);
                continue;
            }
            const index=ring===poly?i:(ring.length-2-i+ring.length)%ring.length;
            sides.push(index);
            const {ax,az,nx,nz,h}=edge;
            let maxY=0;
            for(const mb of [solid,trim]){
                assert.ok(mb.i.subarray(0,mb.ic).every(n=>n<mb.vc));
                for(let j=0;j<mb.vc*3;j+=3){
                    const [x,y,z]=mb.p.subarray(j,j+3);
                    const depth=(x-ax)*nx+(z-az)*nz;
                    assert.ok(y>=.179 && y<=row[5]);
                    if(y>h+.001)assert.ok(depth<-.35 && depth>-2.1,'dormer inside the hip');
                    else assert.ok(depth>=-2.1 && depth<.21);
                    maxY=Math.max(maxY,y);
                }
            }
            assert.ok(maxY>6.7 && maxY<7);
            assert.ok((solid.ic+trim.ic)/3<1250);
            if(index===8)assert.ok(solid.ic>100 && trim.ic>700,'street trim');
        }
        assert.deepEqual(sides.sort(),[7,8]);
    }
});

test('Gion trim yields to a different source ID, shifted endpoints, base or eaves',()=>{
    for(const k of [7,8]){
        const f=edgeAt(poly,k),solid=new MeshBuilder(true),trim=new MeshBuilder();
        assert.equal(emitGion(solid,trim,'w187078740',f,paint),false);
        for(const change of [{h:6},{y0:1},{ax:f.ax+.12},{bz:f.bz+.12},{nx:-f.nx,nz:-f.nz},{L:f.L+.11}]){
            assert.equal(emitGion(solid,trim,id,{...f,...change},paint),false);
        }
        assert.equal(solid.ic+trim.ic,0);
    }
});
