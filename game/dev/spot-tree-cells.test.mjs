import test from 'node:test';
import assert from 'node:assert/strict';
import { Frustum, Matrix4, PerspectiveCamera, Sphere } from '../vendor/three.module.min.js';
import { buildTrees } from '../src/spots/osm.js';
import { partitionDistantTrunks } from '../src/spots/trunk-cells.js';

const ground = { heightAt: (x, z) => (x - z) * 0.02 };
const trees = Array.from({ length: 1200 }, (_, i) => ({
    x: (i % 40) * 10, z: Math.floor(i / 40) * 10, kind: i % 3 ? 'plane' : 'broad',
}));
const build = () => buildTrees(trees, ground, { lod: { near: 90, max: 500, force: true } });
const low = forest => forest.group.children.filter(m => m.name === 'treeTrunks low');
const matrices = forest => low(forest).flatMap(m =>
    Array.from({ length: m.count }, (_, i) => new Matrix4().fromArray(m.instanceMatrix.array, i * 16).elements.join(','))).sort();

test('distant trunk cells follow the original LOD selection through empty and refilled cells', () => {
    const original = build(), forest = build();
    const crowns = forest.crowns.slice();
    partitionDistantTrunks(forest);
    assert.deepEqual(forest.colliders, original.colliders);
    assert.ok(forest.crowns.every((c, i) => c === crowns[i]));
    const cells = low(forest);
    assert.ok(cells.length > low(original).length);
    assert.ok(cells.every(c => c.castShadow && c.frustumCulled));
    let empty;
    const matrix = new Matrix4(), sphere = new Sphere();
    for (const pos of [[45, 35], [380, 265, 5], [180, 190, 5], [45, 35, 280]]) {
        original.update(...pos);
        forest.update(...pos);
        assert.deepEqual(matrices(forest), matrices(original));
        if (!empty) {
            empty = cells.find(c => c.count === 0);
            assert.ok(empty);
        } else assert.ok(empty.count > 0);
        for (const c of cells) {
            assert.ok(c.count <= c.instanceMatrix.count);
            for (let i = 0; i < c.count; i++) {
                c.getMatrixAt(i, matrix);
                sphere.copy(c.geometry.boundingSphere).applyMatrix4(matrix);
                assert.ok(c.boundingSphere.center.distanceTo(sphere.center) + sphere.radius <= c.boundingSphere.radius + 1e-6);
            }
        }
    }
    const versions = cells.map(c => c.instanceMatrix.version);
    forest.update(46, 36, 280);
    assert.deepEqual(cells.map(c => c.instanceMatrix.version), versions);
});

test('a street view skips distant trunk groups behind the camera', () => {
    const forest = build();
    partitionDistantTrunks(forest);
    forest.update(200, 150, 2);
    const frustum = new Frustum(), camera = new PerspectiveCamera(55, 16 / 9, 0.1, 1000);
    camera.position.set(200, 2, 150);
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const cells = low(forest), total = group => group.reduce((sum, c) => sum + c.count, 0);
    const visible = total(cells.filter(c => frustum.intersectsObject(c)));
    assert.ok(visible > 0 && visible < total(cells) * 0.7);
});
