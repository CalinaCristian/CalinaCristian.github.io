import test from 'node:test';
import assert from 'node:assert/strict';
import { vpPen, vvPen } from '../src/traffic-shared.js';

// Previous uncached SAT. Returning the first separating axis is significant:
// the guard compares the signed result before and after a proposed movement.
function reference(a, b, x = a.x, z = a.z, h = a.heading) {
    const fx = -Math.sin(h), fz = -Math.cos(h), gx = -Math.sin(b.heading), gz = -Math.cos(b.heading);
    let best = Infinity;
    for (const [u, v] of [[fx, fz], [-fz, fx], [gx, gz], [-gz, gx]]) {
        const ra = Math.abs(fx * u + fz * v) * (a.length / 2) + Math.abs(-fz * u + fx * v) * (a.width / 2);
        const rb = Math.abs(gx * u + gz * v) * (b.length / 2) + Math.abs(-gz * u + gx * v) * (b.width / 2);
        const p = ra + rb - Math.abs((b.x - x) * u + (b.z - z) * v);
        if (p < best) best = p;
        if (best <= 0) break;
    }
    return best;
}

const compare = (...args) => assert.equal(vvPen(...args), reference(...args));
test('a car passing the player in another lane keeps its lateral clearance as the bumpers draw level', () => {
    const P = { x: 0, z: 0, fx: 0, fz: -1, length: 4.5, width: 1.865, front: 2.64, rear: 1.86 };
    const car = { x: 3.4, z: P.rear + 4.69 / 2 + .027, heading: 0, length: 4.69, width: 1.83 };
    assert.ok(vpPen(car, P) < -1.5, 'a 27 mm longitudinal gap must not hide a clear adjacent lane');
    car.x = 0;
    assert.ok(Math.abs(vpPen(car, P) + .027) < 1e-9, 'a follower in the same lane must still yield');
    car.z -= .1;
    assert.ok(Math.abs(vpPen(car, P) - .073) < 1e-9, 'physical player overlap is still measured');
});

test('contact uses exact angles even on hash collisions around the rollback threshold', () => {
    const a = Object.freeze({ x: 0, z: 0, length: 4, width: 2, heading: 0 });
    for (const x of [0, 1.949999, 1.95, 1.950001, 2, 10]) {
        for (const heading of [0, -0, 0.0000003, -0.0000003, 2048.5 / 1000003, Math.PI / 2]) {
            const b = Object.freeze({ ...a, x, heading });
            compare(a, b);
            compare(b, a);
        }
    }
});

test('changing headings, rollback and new dimensions agree with uncached SAT in both pair orders', () => {
    const a = { x: 0, z: 0, length: 4.3, width: 1.8, heading: 0 };
    const b = { ...a };
    for (let k = 1; k <= 5000; k++) {
        const { x, z, heading } = a;
        a.x = Math.sin(k) * 4;
        a.z = Math.cos(k) * 5;
        a.heading += 0.032;
        b.heading -= 0.017;
        b.length = k % 3 ? 4.4 : 12;
        b.width = k % 5 ? 2.5 : 1.7;
        compare(a, b);
        compare(a, b, x, z, heading);
        compare(a, b, x, z);
        if (k % 2) Object.assign(a, { x, z, heading });
        compare(b, a);
    }
});
