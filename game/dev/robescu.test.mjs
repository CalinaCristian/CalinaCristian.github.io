import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { INVENTORY } from '../src/bucharest-inventory.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { emitRobescu } from '../src/robescu.js';

test('Robescu street trim uses exactly the photographed side of each surveyed footprint', () => {
    const district = readDistrictData(new URL('../data/bucharest-unirii.bin.gz', import.meta.url));
    const paint = rgb('#e3e0da');
    for (const [id,first,last] of [['w187078740',9,10],['w309155265',8,9]]) {
        const poly = district.buildingFootprints[district.buildingIds.indexOf(id)];
        const row = INVENTORY.find(r => r[0] === id);
        assert.equal(row[6],1);
        const h = row[5] - row[7];
        for (const ring of [poly,[...poly].reverse()]) {
            const sign = Math.sign(signedArea(ring));
            let count = 0;
            for (const [i,[ax,az]] of ring.entries()) {
                const [bx,bz] = ring[(i+1)%ring.length];
                const L = Math.hypot(bx-ax,bz-az);
                const edge = {ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,y0:0,h};
                const solid = new MeshBuilder(true), trim = new MeshBuilder();
                for (const change of [{h:h+1},{ax:ax+3,bx:bx+3},{y0:1}])
                    assert.equal(emitRobescu(solid,trim,id,{...edge,...change},paint),false);
                assert.equal(solid.ic+trim.ic,0);
                if (!emitRobescu(solid,trim,id,edge,paint)) continue;
                count++;
                assert.deepEqual([ring[i],ring[(i+1)%ring.length]],ring===poly ? [poly[first],poly[last]] : [poly[last],poly[first]]);
                assert.ok(trim.ic>500 && (trim.ic+solid.ic)/3<1750,String(trim.ic/3));
                for (const mb of [solid,trim]) {
                    assert.ok(mb.i.subarray(0,mb.ic).every(n=>n<mb.vc));
                    for (let j=0;j<mb.vc*3;j+=3) {
                        const [x,y,z] = mb.p.subarray(j,j+3);
                        assert.ok(y>=0 && y<=h+.001);
                        const depth = (x-ax)*edge.nx+(z-az)*edge.nz;
                        assert.ok(depth>=-.005 && depth<.19);
                    }
                }
            }
            assert.equal(count,1,id);
        }
    }
});
