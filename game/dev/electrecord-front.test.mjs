import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { emitElectrecord } from '../src/electrecord-front.js';
import { LOOK_REVIEW } from '../src/building-review-look.js';
import { WALL_TONES } from '../src/building-wall-tones.js';

test('the Electrecord pediment reaches the reviewed roof peak only on the entrance wall', () => {
    const id='w197737747', data=readDistrictData(new URL('../data/bucharest-unirii.bin.gz',import.meta.url));
    const ring=data.buildingFootprints[data.buildingIds.indexOf(id)];
    const sign=Math.sign(signedArea(ring)), colour=rgb(WALL_TONES[id]);
    const r=LOOK_REVIEW['bucharest-unirii'][id], h=r.h-r.riseM;
    const matches=[];
    for (const [i,[ax,az]] of ring.entries()) {
        const [bx,bz]=ring[(i+1)%ring.length], L=Math.hypot(bx-ax,bz-az);
        const edge={ax,az,bx,bz,L,nx:(bz-az)*sign/L,nz:(ax-bx)*sign/L,y0:.18,h};
        const wall=new MeshBuilder(true), detail=new MeshBuilder();
        assert.equal(emitElectrecord(wall,detail,{...edge,h:12},colour),false);
        const used=emitElectrecord(wall,detail,edge,colour);
        if (!used) {
            assert.equal(wall.ic+detail.ic,0);
            continue;
        }
        matches.push(i);
        assert.equal(wall.ic,i===9?12:6);
        assert.ok(detail.ic>0 && detail.ic<18000);
        let peak=0;
        for (let j=1;j<detail.vc*3;j+=3) {
            assert.ok(detail.p[j]>=.17);
            peak=Math.max(peak,detail.p[j]);
        }
        assert.ok(Math.abs(peak-(i===9?r.h:h))<.001);
    }
    assert.deepEqual(matches,[7,9,11]);
});
