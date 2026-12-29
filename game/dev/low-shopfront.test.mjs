import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { districtShopfronts, districtTenants } from '../src/district-shopfront.js';
import { GROCERY, PRODUCE, GRILL } from '../src/shop-furniture.js';
import { addShopInteriors } from '../src/shop-interiors.js';
import * as THREE from '../vendor/three.module.min.js';
import { TILE, signedArea } from '../src/world-shared.js';

test('both Otopeni hei shops fit stock beneath the original 3 m gabled roofs', () => {
    const data = readDistrictData(new URL('../data/bucharest-otopeni.bin.gz', import.meta.url));
    const tenants = districtTenants(data, i => data.strings[i] || '');
    for (const sourceId of ['w918040920', 'w918040923']) {
        const i = data.buildingIds.indexOf(sourceId);
        const ring = data.buildingFootprints[i], roofProfile = data.buildingRoofProfiles[i];
        const b = { ring, style:'shop', roofProfile, levels:data.buildings[i][6] };
        const shops = districtShopfronts(), sign = Math.sign(signedArea(ring));
        assert.deepEqual(tenants.get(i).map(t => t.id), [GROCERY + 1]);
        const base = .18, height = roofProfile.eavesM - base;
        assert.ok(height >= 2 && height < 2.4);
        let perimeter = 0;
        for (let k = 0; k < ring.length; k++) {
            const [x,z] = ring[k], [u,v] = ring[(k+1) % ring.length];
            const length = Math.hypot(u-x, v-z), tx = (u-x)/length, tz = (v-z)/length;
            const start = shops.bays.length;
            shops.lowWall(b, k, sign*tz, -sign*tx, base, height, perimeter, TILE.shop + 8, length, tenants.get(i));
            assert.ok(shops.bays.length > start, sourceId + ' wall ' + k);
            for (const bay of shops.bays.slice(start)) {
                const s = tx*(bay.x-x) + tz*(bay.z-z);
                assert.ok(s-bay.width/2 > 0 && s+bay.width/2 < length);
                if (length < 4) assert.ok(bay.width > length - .1, 'one full window under the hei sign');
                assert.ok(bay.y > base && bay.y + bay.height < roofProfile.eavesM);
                assert.equal(bay.slot, GROCERY);
            }
            perimeter += length;
        }
        assert.equal(roofProfile.shape, 'gabled');
        assert.equal(roofProfile.totalM, 3);
    }
});

test('a short cut in a larger wall never gains a shop interior', () => {
    const b = {ring:[[0,0],[8,0],[8,6],[0,6]], style:'shop', levels:1, roofProfile:{eavesM:2.25}};
    const shops = districtShopfronts();
    for (const extra of [
        {levels:2}, {style:'house'}, {roofProfile:null}, {roofProfile:{eavesM:2.8}},
        {passages:[{}]}, {sourceSurface:{}}, {assembly:[{}]}, {canopy:{}}, {reviewedNoShopfront:true},
    ]) shops.wall({...b, ...extra}, 0, 0, -1, .18, 2.07, 0, TILE.shop, 0, 8, GROCERY+1);
    shops.wall(b, 0, 0, -1, .18, 2.07, 0, TILE.glass, 0, 8, GROCERY+1);
    shops.wall(b, 0, 0, -1, .18, 2.07, 0, TILE.shop, 0, 8, GROCERY+1, true);
    shops.wall(b, 0, 0, -1, .35, 1.90, 0, TILE.shop, 0, 8, GROCERY+1);
    assert.equal(shops.bays.length, 0);
});

test('short returns use one shutter across the whole opening and keep the original clock threshold', () => {
    for (const [length, phase] of [[1.25, 3.4], [1.91368, 30.78], [2.72, 18.68]]) {
        const shop = districtShopfronts(), b = {ring:[[0,0],[length,0],[length,8],[0,8]]};
        const p = shop.lowWall(b, 0, 0, -1, .18, 4.02, phase, TILE.shop + 8, length, 10);
        const unit = Math.floor((phase+length/2)/4);
        assert.equal(shop.bays.length, 1);
        const [bay] = shop.bays;
        assert.equal(p + length / 2, 4 * unit + 2);
        assert.equal(Math.floor(p / 4), Math.floor((p+length) / 4));
        assert.equal(bay.closedAt, ((unit * 421 + 14 * 283) % 997) / 997);
        assert.ok(Math.abs(bay.x - length/2) < 1e-6);
        assert.ok(bay.width >= 1.2 && bay.width < length);
    }
});

test('existing, undersized and reserved openings retain their original phase', () => {
    for (const [length, phase, reserved, count] of [[1.24, 3.4, false, 0], [1.9, .5, false, 1],
        [1.9, 3.3, true, 0], [8, 0, false, 2]]) {
        const shop = districtShopfronts();
        const b = {ring:[[0,0],[length,0],[length,8],[0,8]], reviewedNoShopfront:reserved};
        assert.equal(shop.lowWall(b, 0, 0, -1, .18, 4, phase, TILE.shop, length, 10), phase);
        assert.equal(shop.bays.length, count);
    }
});

test('a verified business way fits its own rooms even without a nearby point', () => {
    const districts = {
        'seattle-bellevue': {
            w160183437:[6,13,6,12], w160183438:[15,14], w358932210:[13,6],
            w30256722:[GRILL,13], w32613545:[GRILL,13], w38224227:[GROCERY,PRODUCE],
            w55383799:[GROCERY,PRODUCE], w55383798:[15,14],
        },
        'seattle-seatac': {w647568170:[15,14]},
        'bucharest-grozavesti': {w341740055:[6,13,6,12], w897948616:[GROCERY,PRODUCE], w1558570091:[0,6]},
        'bucharest-romana': {w1001017507:[0,6]},
        'bucharest-unirii': {w1001017507:[0,6], w710543656:[4]},
    };
    for (const [district, rows] of Object.entries(districts)) {
        const data = readDistrictData(new URL('../data/' + district + '.bin.gz', import.meta.url));
        const tenants = districtTenants(data, i => data.strings[i] || '');
        for (const [sourceId, fixtures] of Object.entries(rows)) {
            const i = data.buildingIds.indexOf(sourceId);
            const b = { sourceId, name:data.strings[data.buildings[i][4]] || '', ring:[[0,0],[16,0],[16,8]] };
            const shop = districtShopfronts();
            shop.lowWall(b, 0, 0, -1, .18, 4, 0, TILE.shop, 16, tenants.get(i) || 0);
            assert.deepEqual(shop.bays.map(b => b.mappedLayout), [0,1,2,3].map(k => fixtures[k % fixtures.length]), sourceId);
        }
    }
});

test('premises never spread by name, override new tenants or reshuffle later shops', () => {
    const b = {sourceId:'w160183437', name:'The Crab Pot', ring:[[0,0],[4,0],[4,8]]};
    const tenant = {x:2,z:0,id:7}, other = {...tenant,id:5};
    for (const [extra, tenants] of [[{name:'Another restaurant'},0],[{sourceId:'w160183438'},0],
        [{},[tenant,other]],[{},[other]]]) {
        const shop = districtShopfronts();
        shop.lowWall({...b,...extra}, 0, 0, 1, .18, 4, 0, TILE.shop, 4, tenants);
        assert.equal(shop.bays[0].mappedLayout, undefined);
    }
    const shop = districtShopfronts();
    shop.lowWall(b, 0, 0, 1, .18, 4, 0, TILE.shop, 4, 0);
    shop.lowWall({...b,sourceId:'other',ring:[[4,0],[8,0],[8,8]]}, 0, 0, 1, .18, 4, 0, TILE.shop, 4, 0);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .2, 300);
    const group = addShopInteriors(scene,shop.bays);
    cam.position.set(4,1.6,16);
    cam.updateMatrixWorld();
    scene.updateMatrixWorld();
    scene.onBeforeRender(null,scene,cam);
    assert.deepEqual(group.children.filter(m=>m.count).map(m=>m.name), ['shop-display-6','shop-display-15']);
    shop.sign(null,b,{k:0},2,3,3.4,.14,5);
    assert.equal(shop.bays[0].mappedLayout, undefined);
    assert.equal(shop.bays[0].slot, 4);
});
