import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { MeshBuilder } from '../src/geobuild.js';
import { splitMeshByTiles } from '../src/mesh-tiles.js';

const tris = (geo) => { const I = geo.index, P = geo.attributes.position, C = geo.attributes.color, out = []; for (let k = 0; k < I.count; k += 3) out.push([0, 1, 2].map(j => { const i = I.getX(k + j); return [P.getX(i), P.getY(i), P.getZ(i), C.getX(i)].map(v => +v.toFixed(5)).join(' '); }).join(' | ')); return out.sort(); };

test('a long strip is split by tiles; every triangle and its vertex data is kept once, the material is shared', () => {
    const mb = new MeshBuilder(false, 16);
    for (let x = 0; x < 600; x += 2.4) mb.wall(x, 0, x + 2.4, 0, 8, 9, 0, 1, [36, 68, 255]);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true }); mat.userData.nightEmissive = 2.2;
    const mesh = new THREE.Mesh(mb.build(), mat); mesh.name = 'band'; mesh.castShadow = false;
    const before = tris(mesh.geometry);
    const g = splitMeshByTiles(mesh, 125);
    assert.ok(g.isGroup && g.children.length === 5, `${g.children.length} tiles`);
    assert.equal(g.name, 'band');
    assert.deepEqual(g.children.flatMap(c => tris(c.geometry)).sort(), before);
    for (const c of g.children) { assert.equal(c.material, mat); assert.equal(c.castShadow, false); assert.ok(c.geometry.boundingSphere.radius < 100); }
});

test('a mesh inside one tile is returned as it is', () => {
    const mb = new MeshBuilder(false, 16); mb.wall(1, 1, 5, 1, 0, 1, 0, 1, [1, 2, 3]);
    const mesh = new THREE.Mesh(mb.build(), new THREE.MeshBasicMaterial());
    assert.equal(splitMeshByTiles(mesh, 125), mesh);
});

test('one opaque lighting batch selects the same coloured triangles for the mirror, main and sun', () => {
    const mb = new MeshBuilder(false, 16);
    // Interleave tiles, and let the long central piece cross its tile edge.
    for (const x of [0, 200, -200, 2]) mb.wall(x, 0, x + (x === 2 ? 60 : 2), 0, 0, 4, 0, 1, [36, 68, 255]);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true });
    const m = new THREE.Mesh(mb.build(), mat), all = tris(m.geometry);
    m.castShadow = true;
    assert.equal(splitMeshByTiles(m, 50, { batch: true }), m);
    assert.equal(m.material, mat);
    assert.equal(m.castShadow, true);
    assert.deepEqual(tris(m.geometry), all);
    const camera = x => {
        const c = new THREE.OrthographicCamera(-4, 4, 4, -4, .1, 60);
        c.position.set(x, 2, 10); c.updateMatrixWorld(); return c;
    };
    const r = { coordinateSystem: THREE.WebGLCoordinateSystem };
    const main = camera(60);
    m.onBeforeRender(r, null, main);
    assert.equal(m.geometry.drawRange.count, 12, 'the end crossing the tile edge is visible');
    m.onBeforeShadow(r, m, main, camera(201));
    assert.equal(m.geometry.drawRange.count, 6);
    const xAt = i => m.geometry.attributes.position.getX(m.geometry.index.getX(i));
    assert.equal(xAt(0), 200);
    m.onBeforeRender(r, null, camera(-199));
    assert.equal(xAt(0), -200);
    m.onBeforeRender(r, null, camera(400));
    assert.equal(m.geometry.drawRange.count, 0);
    m.onBeforeRender(r, null, main);
    assert.equal(m.geometry.drawRange.count, 12);
});
