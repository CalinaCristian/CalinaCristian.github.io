import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GeoBatch } from '../src/spots/kit.js';
import { CORNER_ID, CORNER_NAME, cornerDress, cornerFronts, marketArch } from '../src/spots/scenes/pike-corner.js';

const { buildings } = JSON.parse(readFileSync(new URL('../data/spots/pike-place.json', import.meta.url)));
const poly = buildings.find(b => b.id === CORNER_ID).poly;
const faces = poly.map(([x,z],i) => {
    const [x2,z2] = poly[(i+1)%poly.length], L = Math.hypot(x2-x,z2-z);
    const ux = (x2-x)/L, uz = (z2-z)/L;
    return { L, ux, uz, nx:uz, nz:-ux, yaw:Math.atan2(uz,-ux), mx:(x+x2)/2, mz:(z+z2)/2 };
});
const front = cornerFronts(faces);

test('the split Pike Street wall shares a centre, five bays and one clock', () => {
    const sides = [...front.values()];
    assert.equal(sides.length,4);
    const pike = sides.filter(f => f.name === 'Pike St');
    assert.equal(pike.length,2);
    assert.deepEqual(pike.map(q => q.count).sort(),[2,3]);
    assert.equal(pike.filter(q => q.sign && q.clock).length,1);
    assert.deepEqual(sides.filter(q => q.clock).map(q => q.name).sort(),['First','Pike St']);
    assert.equal(sides.filter(q => q.sign).length,2);
});

test('the lettering clears its mount and the batched relief on both streets', () => {
    for (const [f,plan] of front) {
        if (!plan.sign) continue;
        const geo = new GeoBatch(), at = (u,y,d) => [f.mx+(u-f.L/2)*f.ux+d*f.nx, y, f.mz+(u-f.L/2)*f.uz+d*f.nz];
        const box = (u,y,d,w,h,depth,color) => geo.box(...at(u,y,d),w,h,depth,color,'paint',f.yaw);
        cornerDress(plan,f,geo,at,box,13,'#95594c');
        const pos = geo.parts.get('paint').pos;
        let high = 0;
        for (let i = 0; i < pos.length; i += 3) {
            if (Math.abs(pos[i+1]-(13-CORNER_NAME.fromTop)) > .5) continue;
            high = Math.max(high,(pos[i]-f.mx)*f.nx+(pos[i+2]-f.mz)*f.nz);
        }
        assert.ok(high > .225 && CORNER_NAME.out-high > .01);
    }
});

test('upper arch glass never doubles over the flat pane below it', () => {
    const geo = new GeoBatch();
    marketArch(geo,(u,y,d) => [-u,y,d],2,8,1.6,'pp-win','#95594c');
    const {pos,nor} = geo.parts.get('pp-win');
    assert.ok(pos.length>0 && pos.every(Number.isFinite) && nor.every(Number.isFinite));
    assert.ok(pos.every((n,i) => i%3 !== 1 || n >= 8));
    assert.ok(nor.some((n,i) => i%3 === 2 && n > .99));
});
