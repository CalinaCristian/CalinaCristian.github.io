import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { waterMaterial } from '../src/spots/scenes/sea-common.js';
import { compileSourceWaterFaces, sourceFaceHeightAt } from '../src/spots/source-water-faces.js';

test('Seattle terrain keeps the traced shoreline, winding and slopes across water cells', () => {
    const water = [[[0,0],[0,4],[4,0]], [[4,4],[0,4],[4,0]]];
    const fast = compileSourceWaterFaces(water, { cellM:2 });
    const traced = compileSourceWaterFaces(water, { cellM:2 });
    traced.trace = []; // Request edge provenance, forcing the full clipper.
    const check = face => {
        const result = fast.cut(face);
        assert.deepEqual(result, traced.cut(face));
        return result;
    };
    const dry = [[5.125,1/3,0],[5.25,2,1],[6,1,0]];
    assert.deepEqual(check(dry), [dry.map(p => p.map(Math.fround))]);
    assert.deepEqual(check([[1,1,1],[2,2,1],[1,3,2]]), []); // strictly submerged
    assert.deepEqual(check([[0,1,0],[4,2,0],[0,3,4]]), []); // coincident triangle
    const edge = [[4,2,1],[5,3,1],[4,4,3]];
    assert.deepEqual(check(edge), [edge]);
    const shore = check([[-2,1,1],[2,5,1],[-2,4,4]]);
    assert.deepEqual(shore, [
        [[-2,1,1],[0,3,1],[0,4.5,2.5]],
        [[-2,1,1],[0,4.5,2.5],[-2,4,4]],
    ]);
    assert.ok(Math.abs(sourceFaceHeightAt(shore,-1,2) - 3) < 1e-6);
    assert.equal(sourceFaceHeightAt(shore,1,1.5), null);
    assert.deepEqual(fast.serialization, traced.serialization);
});

test('Float32 terrain reuses dry triangles and preserves every subdivision near the shore', () => {
    const water = [[[0,0],[6,0],[0,6]], [[5,3],[5,6],[3,6]]];
    const fast = compileSourceWaterFaces(water, {cellM:2});
    const full = compileSourceWaterFaces(water, {cellM:2});
    full.trace = [];
    const dry = [[5.5,0,4],[6,1,4],[5.5,2,5]];
    assert.equal(fast.cut(dry,true)[0],dry);
    // Vary the edge order, overlap, height and winding, including exact contacts.
    for (let x=-1;x<=6;x+=.5) for (let z=-1;z<=6;z+=.5) {
        const f = [[x,1,z],[x+1,0,z],[x,2,z+1]];
        for (const face of [f,[...f].reverse()]) {
            assert.deepEqual(fast.cut(face,true),full.cut(face));
        }
    }
    assert.deepEqual(fast.serialization,full.serialization);
});

test('dry triangles that collapse in Float32 or share a line still report their omission', () => {
    const water = compileSourceWaterFaces([]);
    assert.deepEqual(water.cut([[10000,10,0],[10000+1e-6,11,0],[10000,7,1]]), []);
    assert.deepEqual(water.cut([[10,0,1],[10,0,1],[10,8,3]]), []);
    assert.deepEqual(water.serialization, {
        lineOnlyFragments:1, collapsedOrInvertedFragments:1, wrongSideFragments:[],
    });
});

test('the shared Seattle ripple texture matches all bytes of the original wave sampler', t => {
    const previous = globalThis.document;
    t.after(() => {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    });
    const uploads = [];
    const ctx = {
        createImageData: (w,h) => ({ data:new Uint8ClampedArray(w*h*4) }),
        putImageData: image => uploads.push(image.data),
    };
    globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
    const materials = [waterMaterial({onUpdate(){}}), waterMaterial({onUpdate(){}})];
    t.after(() => materials.forEach(m => { m.normalMap.dispose(); m.dispose(); }));
    assert.equal(uploads.length, 1);
    assert.equal(uploads[0].length, 256*256*4);
    assert.equal(createHash('sha256').update(uploads[0]).digest('hex'),
        'f4705eb014d020eea62d2aab8dedf6e808e60d17a673ede085868d4e18b19c78');
});
