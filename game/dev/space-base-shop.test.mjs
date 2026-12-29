import assert from 'node:assert/strict';
import test from 'node:test';
import { GeoBatch } from '../src/spots/kit.js';
import { NEEDLE } from '../src/spots/space-needle-frame.js';
import { spaceBaseShop } from '../src/spots/space-base-shop.js';

const geometry = new GeoBatch();
spaceBaseShop(geometry);

test('SpaceBase display geometry stays inside the pavilion and outside the elevator core', () => {
    let west = false, east = false;
    for (const {pos} of geometry.parts.values()) {
        for (let i = 0; i < pos.length; i += 3) {
            const x = pos[i], y = pos[i+1], z = pos[i+2], r = Math.hypot(x,z);
            assert.ok(r >= NEEDLE.drumR && r <= NEEDLE.pavR - 1);
            assert.ok(y >= .03 - 1e-6 && y <= NEEDLE.pavH + 1e-6); // Float32 on the floor
            if (z > 16 && y > .6 && y < 2.4) {
                west ||= x < -1 && x > -3;
                east ||= x > 1 && x < 3;
                assert.ok(Math.abs(x) > 1.2, 'keep the view through the middle clear');
            }
        }
    }
    assert.ok(west && east);
});

test('SpaceBase fixtures reuse pavilion materials and stay within the entrance geometry budget', () => {
    assert.deepEqual([...geometry.parts.keys()].sort(), ['glow', 'metal', 'pInt']);
    assert.ok(geometry.tris <= 14000, geometry.tris + ' triangles');
});
