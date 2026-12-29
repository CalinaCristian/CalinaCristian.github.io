import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLandmark, LANDMARKS } from '../src/landmarks.js';

function model(id, ctx) {
    return buildLandmark(LANDMARKS.find(lm => lm.id === id), ctx);
}

test('Europe House has glass on both sides of the lobby transom in its existing glass batch', () => {
    const { mesh, triangles, collision } = model('europehouse');
    assert.equal(mesh.children.length, 3);
    assert.ok(triangles < 3500);
    assert.deepEqual(collision.map(c => [c.poly.length, c.y1]), [[12, 44]]);
    const { position, normal } = mesh.children.find(m => m.material.isMeshStandardMaterial).geometry.attributes;
    const frontage = new Set();
    for (let i = 0; i < position.count; i++) {
        if (normal.getX(i) > 0.5 && normal.getZ(i) < -0.7 && position.getY(i) < 5.5)
            frontage.add(Math.round(position.getY(i) * 100));
    }
    for (const height of [25, 340, 354, 515]) assert.ok(frontage.has(height));
});

test('Hermes preserves the courtyard, source heights and colour without another draw', () => {
    const { mesh, triangles, collision } = model('hermes', {
        sourceBuildings: { w533147567: [{ colour: '#ff0000', levels: 9, h: 35 }] },
    });
    assert.equal(mesh.children.length, 2);
    assert.ok(triangles < 6000);
    assert.deepEqual(collision.map(c => [c.poly.length, c.holes.length, c.y1]), [[4, 0, 35], [4, 0, 9], [6, 1, 32.4]]);
    const { color } = mesh.children.find(m => m.material.isMeshLambertMaterial).geometry.attributes;
    let red = 0;
    for (let i = 0; i < color.count; i++)
        if (color.getX(i) === 1 && color.getY(i) === 0 && color.getZ(i) === 0) red++;
    assert.ok(red > 0, 'the mapped wall colour overrides the estimated spandrel tone');
});

test('Hermes hall uses the source roof height, two glazed rows and no glazing on the east wall', () => {
    const {mesh, collision} = model('hermes', {sourceBuildings: {w231123137:[{h:8.6,levels:2}]}});
    assert.equal(collision[1].y1, 8.6);
    const {position,normal}=mesh.children.find(m=>m.material.isMeshStandardMaterial).geometry.attributes;
    const heights=new Set();
    for (let i=0;i<position.count;i++) {
        const x=position.getX(i), z=position.getZ(i), y=position.getY(i);
        if (x<4 || x>44 || z> -20 || z< -58) continue;
        assert.ok(y < 10, 'no spurious third storey');
        if (y >= 8.6) continue;
        assert.ok(normal.getZ(i)>-.8);
        if (normal.getX(i)>.8) heights.add(Math.round(y*100));
    }
    assert.deepEqual([...heights].sort((a,b)=>a-b), [138,387,550,800]);
});
