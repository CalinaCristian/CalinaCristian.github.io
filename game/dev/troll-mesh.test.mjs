import assert from 'node:assert/strict';
import test from 'node:test';
import { prepareTroll } from '../src/spots/index.js';
import { sculptTroll, restoreTrollMesh, trollShapes } from '../src/spots/scenes/troll-rig.js';

test('the Fremont worker transfer keeps all local positions, normals, colours, triangles and bounds', async () => {
    const pool = {
        async job({ type, body }) {
            assert.equal(type, 'trollMesh');
            const { meshes, buffers } = sculptTroll(body);
            assert.equal(Object.hasOwn(meshes, 'body'), body);
            assert.equal(Object.keys(meshes).length, body ? 1 : 17);
            const reply = structuredClone({meshes}, {transfer:buffers});
            assert.ok(buffers.every(b=>!b.byteLength));
            return reply;
        }
    };
    const result = await prepareTroll(pool), parts = trollShapes();
    assert.deepEqual(Object.keys(result).sort(), Object.keys(parts).sort());
    let triangles = 0;
    for (const [name, build] of Object.entries(parts)) {
        const local = build(), transferred = restoreTrollMesh(result[name]);
        for (const key of ['position', 'normal', 'color']) {
            assert.deepEqual(transferred.attributes[key].array, local.attributes[key].array, name+' '+key);
        }
        assert.deepEqual(transferred.index.array,local.index.array,name);
        assert.deepEqual(transferred.boundingBox,local.boundingBox);
        assert.deepEqual(transferred.boundingSphere,local.boundingSphere);
        assert.deepEqual(transferred.userData.stats,local.userData.stats);
        triangles += transferred.index.count / 3;
        local.dispose();
        transferred.dispose();
    }
    // The remaining 880 triangles in rig.tris belong to the animated eyelid built locally.
    assert.equal(triangles,150360);
});

test('Fremont can still construct either partition or the whole sculpture locally', async () => {
    assert.equal(prepareTroll(null), null);
    const received = await prepareTroll({
        async job({ body }) {
            if (body) throw Error('worker unavailable');
            return {meshes:{beetle:'ready'}};
        }
    });
    assert.deepEqual(received,{beetle:'ready'});
    assert.deepEqual(await prepareTroll({job(){ throw Error('unavailable'); }}), {});
});
