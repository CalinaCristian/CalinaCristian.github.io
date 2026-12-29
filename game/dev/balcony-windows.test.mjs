import test from 'node:test';
import assert from 'node:assert/strict';
import { MeshBuilder } from '../src/geobuild.js';
import { balconyWindows } from '../src/world-facade-detail.js';

test('glazing fits over the existing parapet, with three framed faces and a cap', () => {
    const edge = { ax: 0, az: 0, ux: 1, uz: 0, nx: 0, nz: -1 };
    const buf = new MeshBuilder(true);
    balconyWindows(buf, edge, 1, 1.1, 3.97, 5.82, 0, 1);
    assert.equal(buf.ic, 0);
    balconyWindows(buf, edge, 1, 4, 3.97, 5.82, 2, 1);
    assert.equal(buf.ic, 24);
    for (let i = 0; i < buf.vc; i++) {
        const [x, y, z] = buf.p.subarray(i * 3, i * 3 + 3);
        assert.ok(x >= 1 && x <= 4 && y > 3.96 && y < 5.83 && z >= -1.021 && z < 0);
        if (i >= 12) continue;
        assert.equal(buf.t[i], 11);
        assert.ok(buf.u[i * 2] > 0.5 && buf.u[i * 2] < 0.75);
        assert.ok(buf.u[i * 2 + 1] > 0.5 && buf.u[i * 2 + 1] < 1);
    }
    buf.release();
});
