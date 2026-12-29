import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildLandmark, LANDMARKS } from '../src/landmarks.js';

const source = JSON.parse(readFileSync(new URL('../research/landmark-source-bucharest.json', import.meta.url)))
    .landmarks.find(l => l.id === 'ateneu');
const ring = id => source.associatedParts.find(p => p.id === 'w' + id).ring;
const model = buildLandmark(LANDMARKS.find(l => l.id === 'ateneu'));
const stone = model.mesh.children.find(m => m.material.name === 'landmark-floodlit').geometry.attributes.position;

function hasPoint(x, y, z, tolerance = .02) {
    for (let i = 0; i < stone.count; i++)
        if (Math.abs(stone.getY(i) - y) < tolerance &&
            Math.hypot(stone.getX(i) - x, stone.getZ(i) - z) < tolerance) return true;
    return false;
}

test('the eight Ionic bases and the three flights meet their surveyed rings', () => {
    for (let id = 1493065632; id <= 1493065639; id++) {
        const centre = [0,1].map(j => {
            const v = ring(id).map(p => p[j]);
            return (Math.max(...v) + Math.min(...v))/2;
        });
        assert.ok(hasPoint(centre[0] + .73, 1, centre[1] + .73), 'column ' + id);
    }
    for (const [x,z] of ring(1493065626)) assert.ok(hasPoint(x,1,z));
    for (const [x,z] of ring(1493065629)) assert.ok(hasPoint(x,0,z) || hasPoint(x,1,z));
    assert.equal(model.collision.length,1);
    assert.equal(model.collision[0].poly.length,14);
});

test('the Athenaeum drum matches the drum footprint and the envelope uses the parent height', () => {
    const drum = ring(1493112469);
    for (const [x,z] of drum) {
        const radius = Math.hypot(x - 8.21,z - .08);
        assert.ok(Math.abs(radius - 14.9) < .3);
    }
    assert.ok(hasPoint(8.21 + 14.9, 18.95, .08));
    assert.equal(model.mesh.children.length, 2);
    assert.ok(model.triangles < 18000);
    const top = Math.max(...model.mesh.children.map(m => m.geometry.boundingBox.max.y));
    assert.equal(top, Number(source.primarySources[0].tags.height));
});
