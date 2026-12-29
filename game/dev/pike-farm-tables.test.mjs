import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { GeoBatch } from '../src/spots/kit.js';
import { farmTables } from '../src/spots/scenes/pike-farm-tables.js';
import { loadSpot } from '../src/spots/index.js';
import { localAssets } from './spot-test-assets.mjs';

test('Pike produce sits on the raked tray with a label clear of the front lip', t => {
    localAssets(t);
    const tables = farmTables(), batch = new GeoBatch();
    tables.add(batch, { x: 0, y: 0, z: 0, yaw: 0, kind: 'produce', w: 3.3, seed: 6 });
    const group = batch.build('counter', { matOverrides: { farm: tables.material } });
    const farm = group.getObjectByName('counter:farm');
    const { position: p, normal, uv } = farm.geometry.attributes;
    // The bed is tilted about x. The low point of every piece touches its top
    // within a few millimetres. Detached fruit would leave an empty footprint.
    const angle = Math.atan(.49);
    let contacts = 0, labels = 0;
    for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), z = p.getZ(i);
        if (uv.getY(i) > .5) {
            labels++;
            assert.ok(y > .82 && z > .545 && normal.getZ(i) > .999);
        } else {
            const h = Math.cos(angle) * (y - 1.03) + Math.sin(angle) * z - .0375;
            assert.ok(h > -.003);
            if (h <= 0) contacts++;
        }
    }
    assert.equal(contacts, 5 * 4 * 6);
    assert.equal(labels, 5 * 4);
    for (const mesh of group.children) mesh.geometry.dispose();
    tables.disposeTemplates();
    tables.material.map.dispose();
    tables.material.dispose();
});

test('the street tents face Pike Place, the arcade keeps its salmon and three batches share one farm sheet', async t => {
    localAssets(t);
    const data = JSON.parse(readFileSync(new URL('../data/spots/pike-place.json', import.meta.url)));
    const spot = await loadSpot('pike-place', null, { data });
    try {
        const { scene, extras } = spot.ctx, meshes = [];
        scene.traverse(o => { if (o.isMesh && o.material.name === 'pike-farm-tables') meshes.push(o); });
        assert.equal(extras.fishStalls.length, 2);
        assert.equal(extras.marketHalls.tents, 8);
        assert.equal(meshes.length, 3);
        assert.ok(meshes.every(m => m.material === meshes[0].material));
        assert.ok(meshes.reduce((sum, m) => sum + m.geometry.index.count / 3, 0) < 132000);
        // The Sanitary Market has two six-label fruit stands at Choice.
        // Three Girls and Jack's have their own displays.
        for (const [name, labels] of [['market-halls', 29], ['market-facades', 61], ['arcade', 13]]) {
            const mesh = meshes.find(m => m.name === name + ':farm');
            const { uv, normal, position } = mesh.geometry.attributes;
            let cards = 0, blooms = 0;
            for (let i = 0; i < position.count; i++) {
                if (uv.getY(i) > .5) {
                    cards++;
                    // The street is northeast of the tents. Reversing their yaw
                    // shows the blank rear and hides the sloped displays.
                    if (name === 'market-halls') assert.ok(normal.getX(i) > .6 && normal.getZ(i) < -.7);
                } else if (uv.getY(i) > .25) blooms++;
            }
            assert.equal(cards, labels * 4, name);
            assert.ok(blooms > 0, name);
        }
    } finally {
        spot.dispose();
    }
});
