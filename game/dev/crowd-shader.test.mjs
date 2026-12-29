import assert from 'node:assert/strict';
import test from 'node:test';
import { ShaderLib } from '../vendor/three.module.min.js';

globalThis.location = new URL('https://example.org/game/');
const { crowdMaterial, crowdDepthMaterial, crowdNormalMaterial } = await import('../src/crowd.js');
delete globalThis.location;

test('the visible, AO and shadow passes evaluate one shared pose per vertex', () => {
    for (const [key, material] of [
        ['standard', crowdMaterial('seattle')], ['standard', crowdMaterial('bucharest')],
        ['normal', crowdNormalMaterial()], ['depth', crowdDepthMaterial()],
    ]) {
        const shader = { ...ShaderLib[key], uniforms:{} };
        material.onBeforeCompile(shader);
        const src = shader.vertexShader;
        // One definition and one call for each function, even when normals
        // are required. Running the joint solver twice hurt first draw time.
        for (const fn of ['crowdPose(', 'posedVertex(']) assert.equal(src.split(fn).length, 3, key);
        assert.ok(src.includes('transformed = crowdPose(transformed, n);'));
        if (key === 'depth') {
            assert.ok(src.includes('transformed = posedVertex(crN)'));
        } else {
            const normal = src.indexOf('vec3 posed = posedVertex(objectNormal)');
            assert.ok(normal >= 0 && normal < src.indexOf('#include <defaultnormal_vertex>'));
            assert.ok(src.indexOf('transformed = posed;') > normal);
        }
    }
});
