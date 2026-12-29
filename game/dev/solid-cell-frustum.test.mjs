import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { MeshBuilder } from '../src/geobuild.js';
import { buildFinalMeshes } from '../src/world-final-meshes.js';

test('solid batches retain the visible wall in each camera and the full mesh for raycasts', () => {
    const empty = { empty: true }, cellsGroup = new THREE.Group();
    function cell(i, x) {
        const solid = new MeshBuilder(true);
        // Two subdivided walls within one 250 m cell, on opposite sides of the car.
        for (const z of [80, 120]) for (let n = 0; n < 128; n++) {
            const u = x - 4 + n / 16;
            solid.wall(u, z, u + 1 / 16, z, 0, 8, 0, 1, [180, 160, 140]);
        }
        return { i, j: 0, solid, signs: [], area: empty, grass: empty, pave: empty, sport: empty, roof: empty,
            backdrop: empty, ground: empty, road: empty, pad: empty, marks: empty, water: empty, detail: empty, fine: empty };
    }
    buildFinalMeshes({ cells: [cell(0, 30), cell(1, 310)], cellsGroup, solidMat: new THREE.MeshBasicMaterial(),
        underpassCover: { ic: 0 }, tramGrades: { support: { pieces: [] } }, poiDoorGuides: empty, parkedLots: [],
        vegetation: { treeCrownMeshes: [], treeTrunkMeshes: [] }, horizon: empty, bigWater: empty, landmarkPits: [] });
    assert.equal(cellsGroup.children.length, 1);
    const mesh = cellsGroup.children[0], geo = mesh.geometry, source = geo.index.array.slice();
    const renderer = { coordinateSystem: THREE.WebGLCoordinateSystem };
    const view = (x, back = false, camera = new THREE.PerspectiveCamera(65, 1, .1, 50)) => {
        camera.position.set(x, 4, 100);
        if (back) camera.rotation.y = Math.PI;
        camera.updateMatrixWorld();
        return camera;
    };
    const main = view(30), mirror = view(30, true), shadow = view(310, false, new THREE.OrthographicCamera(-6, 6, 6, -6, .1, 50));
    function checkWall(n) {
        const count = source.length / 4;
        assert.equal(geo.drawRange.count, count);
        assert.deepEqual(geo.index.array.subarray(0, count), source.subarray(n * count, (n + 1) * count));
    }
    mesh.onBeforeRender(renderer, null, mirror);
    checkWall(1);
    mesh.onBeforeShadow(renderer, mesh, main, shadow);
    checkWall(2);
    mesh.onBeforeRender(renderer, null, main);
    checkWall(0);
    const ray = new THREE.Raycaster(new THREE.Vector3(310.03, 4, 100), new THREE.Vector3(0, 0, -1));
    assert.equal(ray.intersectObject(mesh)[0]?.distance, 20);
    checkWall(0);
});
