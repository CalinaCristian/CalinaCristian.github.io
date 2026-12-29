import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { finishContextFacades } from '../src/spots/facade-finish.js';

function visitPair(order) {
    // Two buildings, each replaced by a local model in one of the scenes.
    const position = new Float32Array([0, 24].flatMap(x => [x,0,0, x+10,0,0, x+10,8,0, x,8,0]));
    const uv = new Float32Array([0, 24].flatMap(() => [0,0, 1,0, 1,8/12, 0,8/12]));
    const index = new Uint16Array([0,1,2,0,2,3, 4,5,6,4,6,7]);
    const packet = [{ attributes: { uv: { array: uv } }, index }];
    let seeds;
    for (const owner of order) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
        geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        const draw = index.slice(owner*6, owner*6+6);
        geometry.setIndex(new THREE.BufferAttribute(draw, 1));
        const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial());
        mesh.name = 'source-context:f-test';
        mesh.material.userData.style = { floor: 3, bay: 3 };
        const stats = finishContextFacades(mesh, [], packet);
        const next = geometry.attributes.facadeSeed.array;
        assert.deepEqual(geometry.index.array, index.slice(owner*6, owner*6+6));
        assert.equal(uv[owner*8+5], .75);
        assert.ok(next[owner*8] > 0);
        if (seeds) {
            assert.equal(stats.reused, 1);
            assert.equal(next, seeds);
        } else assert.equal(stats.quads, 2);
        seeds = next;
    }
    return { uv, seeds };
}

test('shared Seattle walls keep complete floors and stable lighting in either visit order', () => {
    assert.deepEqual(visitPair([0, 1]), visitPair([1, 0]));
});

test('connected walls retain source order at equal bends and independent heights at shared corners', () => {
    const positions = [], uv = [], indices = [];
    function wall(x, z, X, Z, height = 9) {
        const k = positions.length / 3;
        positions.push(x,0,z, X,0,Z, X,height,Z, x,height,z);
        uv.push(0,0, 1,0, 1,height/12, 0,height/12);
        indices.push(k,k+2,k+1, k,k+3,k+2);
    }
    wall(-10, 0, 0, 0);
    wall(0, 0, 10, 1);
    wall(0, 0, 10, -1);
    wall(0, 0, 0, 12, 12);
    // These two starts would alias if rounded world coordinates outside
    // the signed 26-bit range were packed into the same numeric key.
    wall(.02, -.02, .02, -6);
    wall(0, 1342177.25, 6, 1342177.25);
    // One vertex of a gable is shared with the first wall.
    positions.push(-5,12,0, -10,9,0);
    uv.push(0,1, 0,.75);
    indices.push(2,24,25);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    const mesh = new THREE.Mesh(g);
    mesh.name = 'source-context:f-apartment';
    mesh.material.userData.style = { floor: 3, bay: 3 };
    const stats = finishContextFacades(mesh);
    assert.equal(stats.buildings, 4);
    assert.equal(stats.runs, 5);
    assert.equal(stats.plainFaces, 2);
    const seed = g.attributes.facadeSeed;
    assert.deepEqual([0,4,8,12,16,20].map(i => seed.getY(i)), [2,2,3,4,5,6]);
    assert.equal(g.attributes.uv.getX(2), g.attributes.uv.getX(4));
    assert.equal(g.attributes.uv.getY(2), .75);
    assert.equal(g.attributes.uv.getY(24), .375);
});
