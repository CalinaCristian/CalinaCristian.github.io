import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { MeshBuilder } from '../src/geobuild.js';
import { buildFinalMeshes } from '../src/world-final-meshes.js';
import { cullMergedCells } from '../src/cell-frustum.js';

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
    const stats = mesh.userData.cellFrustum;
    const uploads = geo.index.version;
    geo.setDrawRange(0, 0);
    mesh.onBeforeRender(renderer, null, main); // Ultra normals after the colour pass
    checkWall(0);
    assert.equal(stats.reuses, 1);
    assert.equal(geo.index.version, uploads);
    mesh.onBeforeRender(renderer, null, mirror);
    checkWall(1);
    mesh.onBeforeRender(renderer, null, main);
    checkWall(0);
    mesh.onBeforeShadow(renderer, mesh, main, shadow);
    checkWall(2);
    mesh.onBeforeRender(renderer, null, main);
    checkWall(0);
    assert.equal(stats.reuses, 1);
    mesh.onBeforeRender(renderer, null, main);
    assert.equal(stats.reuses, 2);
});

test('each merged mesh invalidates its last selection on camera, projection, coordinate system and world transform changes', () => {
    function pair() {
        const solid = new MeshBuilder(true), parts = [];
        for (const x of [0, 100]) {
            const start = solid.ic;
            solid.wall(x - 1, -5, x + 1, -5, -1, 1, 0, 1, [90, 90, 90]);
            parts.push({ start, count: solid.ic - start, bounds: [x - 1, -1, -5, x + 1, 1, -5] });
        }
        const mesh = new THREE.Mesh(solid.build());
        cullMergedCells(mesh, parts);
        return mesh;
    }
    const a = pair(), b = pair(), camera = new THREE.PerspectiveCamera(60, 1, .1, 10);
    const renderer = { coordinateSystem: THREE.WebGLCoordinateSystem };
    function draw(mesh, expectedX, reuses) {
        mesh.onBeforeRender(renderer, null, camera);
        const g = mesh.geometry;
        assert.equal(g.drawRange.count, expectedX === null ? 0 : 6);
        if (expectedX !== null) assert.ok(Math.abs(g.attributes.position.getX(g.index.getX(0)) - expectedX) <= 1);
        assert.equal(mesh.userData.cellFrustum.reuses, reuses);
    }
    draw(a, 0, 0);
    draw(b, 0, 0);
    draw(a, 0, 1);
    camera.position.x = 100;
    camera.updateMatrixWorld();
    draw(b, 100, 0); // refreshes the shared camera cache before mesh a sees it
    draw(a, 100, 1);
    camera.far = 4;
    camera.updateProjectionMatrix();
    draw(a, null, 1);
    draw(a, null, 2);
    camera.far = 10;
    camera.updateProjectionMatrix();
    draw(a, 100, 2);
    a.position.x = 100;
    a.updateMatrixWorld();
    draw(a, 0, 2);
    draw(a, 0, 3);
    renderer.coordinateSystem = THREE.WebGPUCoordinateSystem;
    draw(a, 0, 3);
    draw(a, 0, 4);
});
