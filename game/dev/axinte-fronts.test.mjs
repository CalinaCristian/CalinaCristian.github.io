import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { LOOK_REVIEW } from '../src/building-review-look.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea, TILE } from '../src/world-shared.js';
import { emitAxinte } from '../src/axinte-fronts.js';

for (const key of ['bucharest-floreasca', 'bucharest-romana']) {
    test(key + ' uses just the surveyed street walls on Axinte Uricariul', () => {
        const data = readDistrictData(new URL('../data/' + key + '.bin.gz', import.meta.url));
        for (const id of ['w1441697998','w1441697996','w373440315','w373440321']) {
            const ring = data.buildingFootprints[data.buildingIds.indexOf(id)];
            const sign = Math.sign(signedArea(ring));
            const r = LOOK_REVIEW[key][id], h = r.h - r.riseM;
            const wall = new MeshBuilder(true), trim = new MeshBuilder();
            const colour = rgb(WALL_TONES[id]);
            let count = 0;
            for (const [i,[ax,az]] of ring.entries()) {
                const [bx,bz] = ring[(i+1)%ring.length], L = Math.hypot(bx-ax,bz-az);
                const edge = {ax,az,bx,bz,L,nx:(bz-az)*sign/L,nz:(ax-bx)*sign/L,y0:0,h};
                assert.equal(emitAxinte(wall,trim,id,{...edge,h:h+1},colour),false);
                if (emitAxinte(wall,trim,id,edge,colour)) count++;
            }
            if (id === 'w373440321') {
                assert.equal(count,0);
                assert.equal(wall.ic + trim.ic,0);
                continue;
            }
            assert.equal(count,1,id);
            assert.equal(r.openSouth,true);
            const tiles = new Set(wall.t.subarray(0,wall.vc));
            const materials = id === 'w1441697998' ? [7,8] : [6];
            assert.deepEqual(tiles,new Set(materials.map(n => TILE.plain + 16*n)));
            assert.ok(trim.ic > 300 && trim.ic < 4000);
            for (const mesh of [wall,trim]) {
                assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
                assert.ok(mesh.i.subarray(0,mesh.ic).every(i => i < mesh.vc));
                for (let i=1; i<mesh.vc*3; i+=3) assert.ok(mesh.p[i] >= 0 && mesh.p[i] < h+.03);
            }
        }
    });
}
