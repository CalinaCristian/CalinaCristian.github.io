// Exercise the packed tracks and emitted vehicle geometry on the native station
// profile. The road anchors here are model inputs, without the later shared-fork
// correction. This is an isolated arithmetic regression rather than a drive.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodeDistrictPack } from '../src/district-pack.js';
import { stbTram } from '../src/vehicle-models.js';
import { buildTramGrades, tramDeckBand } from '../src/tram-grade.js';
import { TRAM_BRIDGE_MODELS } from '../src/tram-grade-models.js';
import { SHARED_BRIDGE_MODELS } from '../src/shared-bridge-models.js';
import { buildTramNetwork, sampleTramPath } from '../src/tram-path.js';
import { fitTramBodySupport, validateTramSupportCertificate } from '../src/tram-body-support.js';
import * as reference from './fixtures/tram-body-support-reference.mjs';

function basarab() {
    const data = decodeDistrictPack(new Uint8Array(gunzipSync(fs.readFileSync(new URL('../data/bucharest-grozavesti.bin.gz', import.meta.url)))));
    const model = TRAM_BRIDGE_MODELS.find(m => m.id === 'basarab-central-trams');
    const station = SHARED_BRIDGE_MODELS.find(m => m.id === 'basarab-shared-fork').stationHeightM;
    const coreEdges = [];
    for (const [road, s] of Object.entries(data.roadSourceGeometry)) {
        const y = model.stationRoadSources.includes(s.sourceId) ? station : 0;
        const nodes = s.projected.map(([x, z], i) => ({ x, z, y, sourceId: s.nodeIds[i] }));
        for (let i = 1; i < nodes.length; i++) coreEdges.push({ id: coreEdges.length, road, bridge: !!s.tags.bridge,
            ya: y, yb: y, a: nodes[i - 1], b: nodes[i] });
    }
    const { support, resolveGrade } = buildTramGrades(data, { coreEdges, models: [model] });
    const { edges } = buildTramNetwork(data, { resolveGrade });
    return { support, edges: edges.filter(e => e.grade?.modelId === model.id), modelId: model.id };
}

test('Basarab moving fits preserve certificates, original vertex counts, clipped contacts and witness order', () => {
    const { support, edges, modelId } = basarab();
    const segments = ['rail:w314447163:1', 'rail:w118416425:0', 'rail:w118416425:8'];
    for (const kind of ['imperio', 'v3a']) {
        const model = stbTram(kind);
        const tram = { speed: 8, length: model.length, mesh: { scale: { x: 1, y: 1, z: 1 }, userData: { _model: model } } };
        let maxTests = 0;
        for (const id of segments) for (const offset of [0, .01]) {
            const edge = edges.find(e => e.id === id);
            Object.assign(tram, { edge, dir: edge.railDirections[0], s: edge.len * .35 + offset });
            const centre = sampleTramPath(tram), front = sampleTramPath(tram, tram.length * .36), rear = sampleTramPath(tram, -tram.length * .36);
            Object.assign(tram, { x: centre.x, z: centre.z, heading: Math.atan2(rear.x - front.x, rear.z - front.z) });
            const options = { samplePath: sampleTramPath, supportAt: support.at, nativePitch: Math.atan((front.y - rear.y) / Math.hypot(front.x - rear.x, front.z - rear.z)) };
            const actual = fitTramBodySupport(tram, options);
            assert.equal(actual.known, true, actual.reason);
            assert.deepEqual(actual, reference.fitTramBodySupport(tram, options));
            assert.equal(actual.actualSupport.vertices, model.geo.attributes.position.count);
            maxTests = Math.max(maxTests, actual.testedEdges);
            Object.assign(tram, { y: actual.y, pitch: actual.pitch, railSupport: actual });
            assert.deepEqual(validateTramSupportCertificate(tram, support.at), reference.validateTramSupportCertificate(tram, support.at));
            if (offset === 0) {
                // A same-ID replacement must invalidate the cached digest before validation.
                const piece = support.pieces.find(p => p.id === actual.pieceIds[0]), old = piece.topProfile;
                piece.topProfile = { ...old, changed: true };
                assert.equal(validateTramSupportCertificate(tram, support.at).reason, 'stale-tram-support-piece-catalogue');
                piece.topProfile = old;
            }
        }
        assert.ok(maxTests > 1000);
    }
    const p = support.pieces[0], poly = p.poly;
    const query = () => support.inBox(poly[0][0], poly[0][1], poly[0][0], poly[0][1], { modelId });
    assert.ok(query().includes(p));
    p.poly = poly.map(([x, z]) => [x + 100, z]);
    assert.ok(!query().includes(p));
});

test('point and expanded tram bands preserve the original three-sample bounds', () => {
    const grade = { heightAt: t => .15 * t * t - .08 * t, thicknessM: .4 };
    const band = tramDeckBand([0, 0], [3, 4], grade);
    for (const x of [-0, 0, -7, 2.1, 14]) for (const z of [-0, 0, 3, 7]) for (const radius of [0, .01, 2]) {
        const t = (3 * x + 4 * z) / 25, pad = radius / 5, samples = [t - pad, t, t + pad].map(grade.heightAt);
        assert.deepEqual(band(x, z, radius), { top: .2 + Math.max(...samples), bottom: .2 + Math.min(...samples) - .4 });
    }
});
