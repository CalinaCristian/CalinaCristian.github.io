import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { emitA14Wall } from '../src/seatac-a14.js';
import { WALL_TONES } from '../src/building-wall-tones.js';

const data = readDistrictData(new URL('../data/seattle-seatac.bin.gz',import.meta.url));

test('A14 has a masonry end on the low bay and glazing above the overlapping apron edge', () => {
    for (const [id,h] of [['w1167133008',4.7],['w1167133007',8.1]]) {
        const ring = data.buildingFootprints[data.buildingIds.indexOf(id)];
        const sign = Math.sign(signedArea(ring)), colour = rgb(WALL_TONES[id]);
        let east = 0;
        for (const [i,[ax,az]] of ring.entries()) {
            const [bx,bz] = ring[(i+1)%ring.length], L = Math.hypot(bx-ax,bz-az);
            const nx=(bz-az)*sign/L, nz=(ax-bx)*sign/L;
            const edge = {ax,az,bx,bz,L,nx,nz,y0:.18,h};
            const wall = new MeshBuilder(true), trim = new MeshBuilder();
            assert.equal(emitA14Wall(wall,trim,id,{...edge,h:h+1},colour),false);
            assert.equal(emitA14Wall(wall,trim,'w1167133006',edge,colour),false);
            assert.equal(wall.ic + trim.ic,0);
            assert.equal(emitA14Wall(wall,trim,id,edge,colour),true);
            if (nx>.99) {
                east++;
                assert.ok(wall.vc>20 && trim.ic>200);
                if (h>8 && L>12) {
                    for (let j=1;j<trim.vc*3;j+=3) assert.ok(trim.p[j]>=4.69);
                }
            }
            if (nz>.99 && h<5) assert.equal(wall.ic,6);
            for (const mesh of [wall,trim]) {
                assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
                for (let j=1;j<mesh.vc*3;j+=3) assert.ok(mesh.p[j]>=.179 && mesh.p[j]<=h+.001);
            }
        }
        assert.equal(east,h<5?1:2);
    }
});
