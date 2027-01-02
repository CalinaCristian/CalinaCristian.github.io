import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSpot, SPOTS_ALL } from '../src/spots/index.js';
import { localAssets } from './spot-test-assets.mjs';
import { LOOK_REVIEW } from '../src/building-review-look.js';
import { BUILDING_REVIEW } from '../src/building-review.js';
import { OLD_TOWN_STREET_HEIGHTS } from '../src/building-review-street-heights.js';
import { hasHirschornScreen } from '../src/spots/scenes/franceza-five.js';
import { covaciThirteenFits } from '../src/spots/scenes/covaci-thirteen.js';
import { INVENTORY } from '../src/bucharest-inventory.js';
import { spotHeightData, spotWallData } from '../src/spots/wall-review.js';
import { SEATTLE_VISIT_HEIGHTS } from '../src/spots/seattle-visit-heights.js';
import { IZVOR_BLOCKS } from '../src/spots/izvor-blocks.js';
import { SHARED_CENTRE } from '../src/spots/shared-centre.js';
import { OLD_TOWN_PROFILES } from '../src/spots/old-town-profiles.js';
import { CISMIGIU_STREETS } from '../src/spots/cismigiu-streets.js';
import { inPoly, polyArea } from '../src/spots/kit.js';
import { colteaPlan } from '../src/spots/scenes/coltea.js';
import { freddoFrontagePlan } from '../src/spots/scenes/freddo-look.js';
import { porticoPlan } from '../src/spots/scenes/cathedral-porticoes.js';
import { prepareAntim } from '../src/spots/scenes/antim.js';
import { prepareVeterinaryCampus } from '../src/spots/scenes/veterinary-campus.js';
import { splaiPlan } from '../src/spots/scenes/splai-petrom.js';
import { SKIS, BOOTS, BOARDS } from '../src/shop-furniture.js';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { sourceBuildingProfile, sourceRecord } from '../src/spots/source-buildings.js';

test('Colțea and Splaiul Independenței partition their exact source rings and respect remaps', () => {
    const load = id => JSON.parse(readFileSync(new URL('../data/spots/'+id+'.json',import.meta.url)));
    const area = b => Math.abs(polyArea(b.poly)) - (b.holes||[]).reduce((n,h)=>n+Math.abs(polyArea(h)),0);
    const old = load('buc-old-town');
    const {base,shell,north,south} = colteaPlan(old);
    assert.equal(base.holes.length,4);
    assert.equal(shell.holes.length,2);
    assert.ok(Math.abs(area(base)-area(shell)-area(north)-area(south))<.0001);
    for (const b of [north,south,base]) {
        const data = {...old,buildings:old.buildings.map(q=>b===q?{...q,minH:4}:q)};
        assert.equal(colteaPlan(data),undefined);
    }
    for (const data of [old,load('cismigiu')]) {
        const {station,shop,canopy}=splaiPlan(data);
        assert.ok(Math.abs(area(station)-Math.abs(polyArea(shop))-Math.abs(polyArea(canopy)))<.0001);
        for (const override of [{h:4},{minLv:1},{lv:2},{amenity:'parking'},{poly:station.poly.slice(1)}]) {
            assert.equal(splaiPlan({id:data.id,buildings:[{...station,...override}]}),undefined);
        }
    }
});

test('ARCEN profiles at the arch only apply to unmeasured outlines', () => {
    const scene = JSON.parse(readFileSync(new URL('../data/spots/arcul-de-triumf.json',import.meta.url)));
    const targets = [
        ['w384221118',10,3,'hipped'], ['w162545101',15,5,'flat'], ['w162545117',15,6,'flat'],
        ['w384221135',9,2,'hipped'], ['w496849768',8,2,'hipped'], ['w501046929',15,5,'hipped'],
        ['w533579295',19,6,'flat'],
        ['w162545115',9,3,'flat'],
        ['w496849738',7,2,'hipped'],
        ['w496849763',10,2,'hipped'],
        ['w496849765',7,2,'hipped'],
        ['w384221127',9,3,'flat'],
        ['w501046937',6,2,'hipped'],
        ['w1150146423',12,4,'flat'],
        ['w1150146422',12,4,'flat'],
        ['w389741982',16,5,'hipped'],
        ['w541467045',6,2,'hipped'],
        ['w162545131',10,3,'flat'],
        ['w162545102',8,2,'hipped'],
        ['w162545121',10,3,'hipped'],
        ['w497994453',10,3,'hipped'],
        ['w384221082',10,3,'hipped'],
        ['w384221080',7,2,'hipped'],
        ['w162545125',10,3,'flat'],
        ['w384221086',12,3,'hipped'],
        ['w580708746',9,2,'hipped'],
        ['w203592791',31,11,'flat'],
        ['w488056483',23.5,8,'flat'],
    ];
    const changed = spotHeightData(scene);
    for (const [id,metres,floors,shape] of targets) {
        const i = scene.buildings.findIndex(b=>b.id===id);
        const b = scene.buildings[i], review = changed.buildings[i];
        assert.equal(review.poly,b.poly);
        assert.equal(b.estimatedHeight,undefined);
        const { profile } = sourceBuildingProfile(review);
        assert.deepEqual([profile.totalM,review.reviewedFloors,profile.shape],[metres,floors,shape],id);
        for (const patch of [{h:7},{lv:1},{part:true},{hasParts:true},{minH:1}]) {
            const input = {id:scene.id,buildings:[{...b,...patch}]};
            assert.equal(spotHeightData(input),input);
        }
    }
});

test('visit measurements yield to mapped heights, parts and other source dimensions', () => {
    const b = { id:'w1453040668', k:'yes', poly:[] };
    const original = { id:'cismigiu', buildings:[b] };
    const d = spotHeightData(original);
    assert.equal(d.buildings[0].estimatedHeight,22.4);
    assert.equal(d.buildings[0].poly,b.poly);
    assert.equal(b.estimatedHeight,undefined);
    assert.equal(spotHeightData(d),d);
    for (const change of [{h:10},{lv:3},{minH:4},{minLv:1},{part:true},{hasParts:true},{k:'roof'}]) {
        const data = { ...original, buildings:[{...b,...change}] };
        assert.equal(spotHeightData(data),data);
    }
});

test('cismigiu survey heights agree with the district and only change unmeasured outlines', () => {
    const raw = JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json', import.meta.url), 'utf8'));
    const visit = spotHeightData(raw);
    const painted = spotWallData(visit);
    const shared = [];
    for (const [id, row] of Object.entries(CISMIGIU_STREETS)) {
        const i = raw.buildings.findIndex(b => b.id === id);
        const b = raw.buildings[i], v = visit.buildings[i], wall = painted.buildings[i];
        assert.equal(v.poly, b.poly, id);
        assert.equal(v.k, b.k, id);
        assert.equal(b.estimatedHeight, undefined, id);
        assert.deepEqual([v.estimatedHeight, v.reviewedFloors, v.estimatedRoof], [row.h, row.floors, row.roofShape], id);
        assert.match(wall.c, /^#[0-9a-f]{6}$/i, id);
        assert.equal(wall.k, row.home ? 'residential' : row.office ? 'office' : b.k, id);
        for (const key of ['bucharest-romana', 'bucharest-unirii']) {
            const district = LOOK_REVIEW[key][id];
            if (!district) continue;
            shared.push([key,id]);
            assert.deepEqual([district.h, district.levels, district.roofShape ?? district.roof], [row.h, row.floors, row.roofShape], id);
            assert.ok(Math.abs(sourceBuildingProfile(v).profile.riseM - (district.riseM ?? 0)) < .01, id);
        }
    }
    assert.equal(shared.length, 29);
    assert.equal(shared.filter(([,id]) => id==='w174990102').length,2);
    for (const id of ['w39340328','w753761850','w39249564','w996909613','w996909616','w243832692']) {
        const i = raw.buildings.findIndex(b => b.id === id);
        assert.ok(raw.buildings[i].lv, id);
        assert.equal(visit.buildings[i], raw.buildings[i], id);
    }
    const mixed = { id: raw.id, buildings: [ { id:'w313527212', k:'yes', shop:'books' },
        { id:'w170814763', k:'yes', amenity:'clinic' } ] };
    assert.deepEqual(spotWallData(spotHeightData(mixed)).buildings.map(b => b.k), ['yes','yes']);
});

test('Mircea Vasilescu keeps its low houses and roof profiles in the Parliament visit', () => {
    const data = JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json', import.meta.url), 'utf8'));
    const reviewed = spotHeightData(data);
    for (const [id, h, levels, shape] of [
        ['w1458828726', 6.4, 1, 'hipped'],
        ['w1458828736', 5.2, 1, 'hipped'],
        ['w1458828735', 9.3, 2, 'gabled'],
    ]) {
        const source = data.buildings.find(b => b.id === id);
        const visit = reviewed.buildings.find(b => b.id === id);
        const row = LOOK_REVIEW['bucharest-unirii'][id];
        assert.deepEqual([row.h, row.levels, row.roofShape], [h, levels, shape], id);
        assert.equal(visit.poly, source.poly);
        assert.equal(source.estimatedRoof, undefined);
        assert.equal(visit.roof, undefined);
        const { profile } = sourceBuildingProfile(visit);
        assert.deepEqual([profile.totalM, profile.shape], [row.h, row.roofShape], id);
        assert.ok(Math.abs(profile.riseM - row.riseM) < .01, id);
        for (const change of [{ roof: 'flat' }, { roofTags: { 'roof:shape': 'flat' } }, { estimatedRoof: 'flat' }]) {
            const raw = { id: data.id, buildings: [{ ...source, ...change }] };
            const b = spotHeightData(raw).buildings[0];
            assert.equal(sourceBuildingProfile(b).profile.shape, 'flat', id);
            assert.equal(b.estimatedRoof, change.estimatedRoof);
        }
    }
});

test('ARCEN profiles retain mapped roofs and separate the Doamnei house from the main building', () => {
    const raw = JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json', import.meta.url),'utf8'));
    const profiles = [
        ['w1472869050',8,2,'mansard'], ['w172051237',13,4,'hipped'],
        ['w1075487130',18,7,'flat'], ['w1474722948',22,8,'hipped'],
        ['w658273515',19,6,'hipped'], ['w232361474',13,4,'flat'],
        ['w1111615362',4,1,'flat'], ['w1111615361',7,2,'hipped'],
        ['w1111615360',5,1,'hipped'], ['w1111615359',4,1,'hipped'],
        ['w1111615366',6,2,'hipped'], ['w1111615365',7,2,'hipped'],
        ['w1111615332',11,3,'hipped'], ['w658450489',22,7,'hipped'],
        ['w658450464',22,7,'hipped'], ['w658450458',22,7,'hipped'],
        ['w1448686790',5,1,'hipped']
    ];
    for (const [id,h,levels,roof] of profiles) {
        const b = raw.buildings.find(v=>v.id===id);
        const render = overrides => spotWallData(spotHeightData({id:'buc-old-town',
            buildings:[{...b,...overrides}]})).buildings[0];
        const model = render({});
        assert.deepEqual([model.estimatedHeight,model.reviewedFloors,model.estimatedRoof],[h,levels,roof]);
        assert.equal(render({roofTags:{'roof:shape':'gabled'}}).estimatedRoof,undefined);
        assert.equal(render({h:6}).estimatedHeight,undefined);
        if (id==='w1472869050') {
            assert.equal(model.rc,'#a24b4c');
            assert.equal(render({roofTags:{'roof:colour':'grey'}}).rc,undefined);
            assert.equal(render({rc:'#112233'}).rc,'#112233');
            assert.equal(render({h:6}).rc,undefined);
        }
    }
});

test('Stelea Spătarul uses the first courtyard wing and the upper garden wall only on their source outlines', () => {
    const raw = JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json', import.meta.url),'utf8'));
    const row = spotWallData(spotHeightData(raw)).buildings;
    for (const [id,c] of [['w1111615360','#e5ceba'],['w1111615359','#d6b3a6'],['w1111615365','#c7c1b6'],
        ['w1111615366','#d5c7ac'],['w1111615332','#c0b49d'],
        // The opposite view through the Moșilor lot identifies the rear
        // wall separately from the closer wing through the gate at no. 9.
        ['w1111615331','#bdb7a4'],['w1111615326','#ebd6ad']]) {
        const source = raw.buildings.find(b=>b.id===id);
        assert.equal(row.find(b=>b.id===id).c,c);
        assert.equal(source.c,undefined);
        const tagged = spotWallData({id:raw.id,buildings:[{...source,c:'#abcdef'}]});
        assert.equal(tagged.buildings[0].c.toLowerCase(),'#abcdef');
    }
    assert.equal(row.find(b=>b.id==='w1111615327').c,'#bcb6ab','piers either side of the sports shop');
    assert.equal(row.find(b=>b.id==='w198139730').c,'#d8c6a6','narrow Slănic outbuilding');
    assert.equal(row.find(b=>b.id==='w1474405994').c,'#deddda','south link at the Slănic gate');
    assert.equal(row.find(b=>b.id==='w1474405995').c,'#c4c5c1','the north link has its own source');
    assert.equal(row.find(b=>b.id==='w1111615362').shop,'stationery');
});

test('Brezoianu, Smârdan, Stelea and Gemenii share reviewed heights only on their own source types', () => {
    for (const [scene, district, id, k, h, levels, roof='flat'] of [
        ['cismigiu', 'bucharest-romana', 'w236193983', 'apartments', 25, 8, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w414194643', 'yes', 6.5, 1],
        ['buc-old-town', 'bucharest-unirii', 'w657982408', 'yes', 13, 4, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w1456350533', 'yes', 10, 3, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w657433976', 'yes', 13, 4, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'r19922310', 'yes', 25, 8, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w1560544910', 'yes', 12, 3, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w657436864', 'yes', 10, 3, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w657436872', 'yes', 13, 4, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w657568283', 'yes', 5.8, 1, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w657568288', 'yes', 6, 2, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w1560544903', 'yes', 15, 4, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w657660977', 'yes', 11, 3, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w1560544918', 'yes', 12, 3, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w1560544913', 'yes', 12, 3, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w1560544909', 'yes', 10, 3, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w658009107', 'yes', 11, 3, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w658009100', 'yes', 8, 2, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w1560544914', 'yes', 13, 4, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w658009160', 'yes', 10, 3, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w658009165', 'yes', 5, 1, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w658009167', 'yes', 5, 1, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w658009172', 'yes', 13, 3, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w658204333', 'yes', 11.35, 2, 'skillion'],
        ['buc-old-town', 'bucharest-unirii', 'w657436897', 'yes', 6, 2, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w658220828', 'yes', 3.75, 1],
        ['buc-old-town', 'bucharest-unirii', 'w1448686786', 'yes', 3.2, 1, 'skillion'],
        ['buc-old-town', 'bucharest-unirii', 'w1448686787', 'yes', 4, 1, 'hipped'],
        ['buc-old-town', 'bucharest-unirii', 'w1560544905', 'yes', 7.4, 2],
        ['buc-old-town', 'bucharest-unirii', 'w1560544908', 'yes', 7.4, 2],
        ['buc-old-town', 'bucharest-unirii', 'w206047787', 'apartments', 32, 10],
        ['buc-parliament', 'bucharest-unirii', 'w206047787', 'apartments', 32, 10],
    ]) {
        const raw = JSON.parse(readFileSync(new URL('../data/spots/'+scene+'.json', import.meta.url),'utf8'));
        const b = raw.buildings.find(v => v.id === id);
        assert.equal(b.k, k);
        const data = { id: scene, buildings: [b] };
        const measured = spotHeightData(data).buildings[0];
        assert.equal(measured.poly, b.poly);
        if (id==='w206047787') assert.equal(measured.reviewedFloors,10);
        assert.equal(b.estimatedHeight, undefined);
        const { profile } = sourceBuildingProfile(measured);
        const row = LOOK_REVIEW[district][id];
        assert.deepEqual([row.h, row.levels, row.roofShape ?? row.roof], [h, levels, roof]);
        assert.deepEqual([profile.totalM, profile.shape], [h, roof]);
        if (id === 'w657568283') {
            const front = freddoFrontagePlan({ data: spotHeightData(raw) });
            assert.equal(front.source, id);
            assert.equal(measured.reviewedFloors, 1);
            assert.ok(profile.eavesM > front.opening.y1);
            assert.ok(row.h - row.riseM > front.opening.y1);
        }
        for (const change of [{ k: k === 'yes' ? 'apartments' : 'yes' }, { lv: 4 }, { h: 11 }, { part: true }, { minH: 2 }]) {
            const other = { ...data, buildings: [{ ...b, ...change }] };
            assert.equal(spotHeightData(other), other);
        }
    }
});

test('Seattle visit height estimates have individual evidence and preserve mapped dimensions', () => {
    const ledger = readFileSync(new URL('../research/evidence/seattle-visits/building-heights.csv', import.meta.url), 'utf8');
    const rows = ledger.trim().split(/\r?\n/).slice(1).map(line => line.split(','));
    assert.equal(rows.length, 129);
    assert.equal(new Set(rows.map(row => row[1])).size, rows.length);
    for (const [scene, profiles] of Object.entries(SEATTLE_VISIT_HEIGHTS)) {
        const data = JSON.parse(readFileSync(new URL('../data/spots/'+scene+'.json', import.meta.url)));
        const reviewed = spotHeightData(data), rendered = spotWallData(reviewed);
        const entries = rows.filter(r => r[0] === scene);
        assert.equal(entries.length, Object.keys(profiles).length);
        for (const [, id, type, , height, roof, home, samples, ground] of entries) {
            const i = data.buildings.findIndex(b => b.id === id);
            const b = data.buildings[i], m = reviewed.buildings[i];
            assert.ok(+samples >= 50 && +ground >= 50, id);
            assert.equal(m.poly, b.poly);
            assert.equal(m.k, type);
            assert.equal(m.estimatedHeight, +height);
            if (roof) assert.equal(m.estimatedRoof, roof);
            assert.equal(rendered.buildings[i].k, +home ? 'residential' : type);
            for (const change of [{h:12}, {lv:2}, {part:true}, {minH:2}, {hasParts:true}]) {
                const original = {id: scene, buildings: [{...b,...change}]};
                assert.equal(spotHeightData(original), original);
                assert.equal(spotWallData(original).buildings[0].k, type);
            }
            if (+home) {
                const tenant = {id: scene, buildings: [{...m,shop:'bakery'}]};
                assert.equal(spotWallData(tenant).buildings[0].k, type);
            }
        }
    }
});

test('Fremont keeps the two residential roof profiles and limits the deck colour to its top', () => {
    const data = JSON.parse(readFileSync(new URL('../data/spots/fremont-troll.json', import.meta.url)));
    const source = id => data.buildings.find(b => b.id === id);
    const rendered = spotWallData(spotHeightData(data));
    for (const [id, shape] of [['w234934668','gabled'], ['w234934671','flat']]) {
        const home = rendered.buildings.find(b => b.id === id);
        const { profile } = sourceBuildingProfile(home);
        assert.deepEqual([home.reviewedFloors, profile.totalM, profile.shape], [1, 4.5, shape]);
        assert.equal(home.poly, source(id).poly);
    }
    const deck = source('w234934665');
    const render = overrides => spotWallData(spotHeightData({
        id:data.id, buildings:[{...deck, c:'#665544', ...overrides}],
    })).buildings[0];
    const model = render({});
    assert.equal(model.poly, deck.poly);
    assert.deepEqual([model.estimatedHeight, model.estimatedRoof, model.rc, model.c],
        [3, 'flat', '#a8a18b', '#665544']);
    assert.equal(render({rc:'#884422'}).rc, '#884422');
    assert.equal(render({roofTags:{'roof:colour':'red'}}).rc, undefined);
    const pitched = render({roof:'gabled'});
    assert.equal(pitched.rc, undefined);
    assert.equal(sourceBuildingProfile(pitched).profile.shape, 'gabled');
});

function checkBaratia(ctx, shipped, row) {
    const {id, poly, estimatedHeight} = row;
    assert.ok(!shipped.volumes.some(v=>v.source===id),id);
    const walls = ctx.colliders.filter(c=>c.source===id);
    assert.equal(walls.length,1,id);
    assert.deepEqual(walls[0].poly,poly,id);
    assert.deepEqual(walls[0].holes,row.holes || [],id);
    assert.equal(walls[0].y1,sourceRecord(row,0,ctx.ground).datum+estimatedHeight,id);
}

function checkInventory(scene, ctx, shipped) {
    const expected = INVENTORY.filter(([, , scenes]) => scenes.split(',').includes(scene));
    // Matched by the two yard photographs, outside the point-in-polygon inventory.
    if (scene==='buc-old-town') expected.push(['w1071303658',4081,scene,'','yes',9,2,true]);
    const applied = ctx.data.buildings.filter(b => b.inventoryPin);
    assert.equal(applied.length, expected.length, scene);
    for (const [id, pin, , , , height, levels, rise] of expected) {
        const row = applied.find(b => b.id === id);
        assert.ok(row, id);
        assert.deepEqual([row.inventoryPin, row.estimatedHeight, row.reviewedFloors, row.estimatedRoof],
            [pin, height, levels, rise ? 'hipped' : 'flat'], id);
        if (scene==='buc-old-town' && (id==='w658582886' || id==='w657987579')) {
            checkBaratia(ctx, shipped, row);
            continue;
        }
        const volumes = shipped.volumes.filter(v => v.source === id);
        assert.equal(volumes.length, 1, id);
        const { roofTop, datum } = volumes[0];
        assert.ok(Math.abs(roofTop - datum - height) < .001, id);
        const walls = ctx.extras.buildings.colliders.filter(c => c.sources.includes(id));
        assert.equal(walls.length, 1, id);
        assert.ok(ctx.colliders.includes(walls[0]), id);
        assert.deepEqual(walls[0].poly, row.poly, id);
        assert.deepEqual(walls[0].holes, row.holes || [], id);
        assert.ok(Math.abs(walls[0].y1 - roofTop) < .001, id);
    }
}

// Use the real scene setup. Terrain settlement, custom replacements and
// source heights all affect the plan even when the OSM arrays are identical.
for (const {id,scene} of SPOTS_ALL) {
    test(id+' reuses the shipped building geometry on first entry', async t => {
        localAssets(t);
        const file = new URL('../data/spots/'+scene+'.json', import.meta.url);
        const data = JSON.parse(readFileSync(file,'utf8'));
        const shipped = data.buildingGeometry;
        assert.ok(shipped?.volumes?.length);
        const spot = await loadSpot(id,null,{data});
        try {
            const b = spot.ctx.extras.buildings;
            assert.equal(b.sourceGeometry.cacheHit,true,'Rebake the visit with tourist-source-bake.cjs');
            assert.ok(b.geometryCache === shipped);
            if(scene==='cismigiu'||scene==='buc-old-town'){
                const hall='w198362240';
                assert.equal(spot.scene.getObjectByName('cismigiu-city-hall').userData.source,hall);
                assert.ok(!shipped.volumes.some(v=>v.source===hall));
                const source=data.buildings.find(v=>v.id===hall);
                const {datum}=sourceRecord(source,0,spot.ctx.ground);
                const solids=spot.ctx.colliders.filter(v=>v.source===hall);
                assert.deepEqual(solids.map(v=>v.poly),[source.poly]);
                assert.ok(Math.abs(solids[0].y1-datum-38.86)<.001);
            }
            if (scene === 'fremont-troll') {
                for (const [source, height] of [['w234934665',3], ['w234934668',4.5], ['w234934671',4.5]]) {
                    const volumes = shipped.volumes.filter(v => v.source === source);
                    assert.equal(volumes.length, 1, source);
                    const { datum, roofTop } = volumes[0];
                    assert.ok(Math.abs(roofTop - datum - height) < .001, source);
                    assert.ok(b.colliders.some(c => c.sources?.includes(source) && Math.abs(c.y1-roofTop)<.001), source);
                }
                const row = b.sourceMembers.filter(v => /^w126761556[1-4]$/.test(v.source));
                const tops = row.map(v => v.top);
                assert.equal(tops.length, 4);
                assert.ok(Math.max(...tops) - Math.min(...tops) < .6);
                assert.ok(spot.scene.getObjectByName('north-36th:wood'));
                for (const number of [920,922,924]) assert.ok(spot.scene.getObjectByName('sign:'+number));
                const steps = spot.ctx.colliders.filter(v=>v.stoop);
                assert.equal(steps.length,4);
                for (const v of steps) {
                    assert.ok(row.some(m => m.source === v.source));
                    assert.ok(v.y1 > v.y0 && v.hw > 0 && v.hd > 0);
                    assert.equal(spot.ctx.roads.inCarriage(v.x, v.z, v.r), null);
                }
            }
            if (scene==='arcul-de-triumf') {
                const sontu = spot.scene.getObjectByName('sontu-8-12');
                assert.deepEqual(sontu.userData.ids, ['w282198619','w533579295']);
                const pair = sontu.userData.ids.map(id => shipped.volumes.find(v => v.source === id));
                assert.ok(Math.abs(pair[0].roofTop - pair[1].roofTop)<.02);
                for (const v of pair) {
                    assert.equal(v.roofTop-v.datum,19);
                    assert.ok(b.colliders.some(c => c.sources.includes(v.source) && Math.abs(c.y1-v.roofTop)<.001));
                }
                const id = 'w809899143';
                const kiosk = spot.scene.getObjectByName('terasa-start');
                assert.equal(kiosk.userData.sourceId,id);
                assert.equal(shipped.volumes.some(v => v.source === id),false);
                const volume = spot.ctx.colliders.find(v => v.source === id);
                assert.deepEqual(volume.poly,data.buildings.find(r => r.id === id).poly);
                assert.ok(volume.y1 < 4.5);
                assert.ok(spot.scene.getObjectByName('terasa-start-sign'));
                assert.ok(!spot.ctx.extras.arcBusinessSigns.some(s => s.id === 'n559591213'));
                const villas = spot.scene.getObjectByName('kiseleff-villas');
                assert.equal(villas.children.length,1);
                const stand = spot.scene.getObjectByName('iolanda-stand');
                const standId = 'w860317045';
                assert.equal(stand.userData.sourceId,standId);
                assert.equal(stand.children.length,2);
                assert.equal(shipped.volumes.some(v=>v.source===standId),false);
                const ring = data.buildings.find(v=>v.id===standId);
                const solid = spot.ctx.colliders.filter(v=>v.source===standId);
                assert.equal(solid.length,1);
                assert.deepEqual(solid[0].poly,ring.poly);
                for (const mesh of stand.children) mesh.geometry.computeBoundingBox();
                const roof = Math.max(...stand.children.map(m=>m.geometry.boundingBox.max.y));
                assert.ok(Math.abs(roof-solid[0].y1)<.001);
                assert.ok(stand.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<6500);
                const track = spot.scene.getObjectByName('iolanda-track');
                const perimeter = data.areas.find(a=>a.id==='r11767145');
                assert.equal(track.userData.sourceId,perimeter.id);
                const {position:p,normal,uv} = track.geometry.attributes;
                const far = spot.scene.getObjectByName('far-ground');
                const ray = new Raycaster(new Vector3(),new Vector3(0,-1,0));
                assert.equal(track.geometry.index.count, (p.count/9-1)*8*6);
                assert.ok(p.count>9 && p.count<3000);
                for (let j=0;j<p.count;j++) {
                    const x=p.getX(j), z=p.getZ(j);
                    assert.equal(uv.getX(j),(j%9)/8);
                    assert.ok(normal.getY(j)>.9);
                    assert.ok(Math.abs(p.getY(j)-spot.ctx.ground.drawnHeightAt(x,z)-.04)<.001);
                    assert.ok(inPoly(x,z,perimeter.poly));
                    if (j%9) assert.ok(!inPoly(x,z,perimeter.holes[0]));
                    if (j%90===4) {
                        ray.ray.origin.set(x,100,z);
                        for (const hit of ray.intersectObject(far,false))
                            assert.ok(hit.point.y<p.getY(j),'far ground covers the track');
                    }
                    if (j<9) {
                        assert.equal(p.getX(p.count-9+j),x);
                        assert.equal(p.getZ(p.count-9+j),z);
                    }
                }
                const alia = spot.scene.getObjectByName('alia-residence');
                assert.equal(alia.children.length,2);
                assert.equal(alia.userData.elevations.length,7);
                const drive = spot.ctx.roads.roads.find(r=>r.w.id==='w908994664');
                assert.equal(drive.W,5.6);
                assert.equal(spot.ctx.roadOpts.markings(drive.w),false);
                assert.deepEqual(spot.ctx.roadOpts.sides(drive.w),[null,null]);
            }
            assert.equal(b.sourceMembers.length+(b.sourceGeometry.retiredVolumes || 0),shipped.volumes.length);
            checkInventory(scene, spot.ctx, shipped);
            if (scene==='buc-old-town') {
                const gate=spot.scene.getObjectByName('baratia-gate');
                assert.deepEqual(gate.userData.sourceIds,['w657987570','w657987571','w657987572',
                    'w657987573','w657987574','w657987575','w657987579']);
                assert.ok(!shipped.volumes.some(v=>gate.userData.sourceIds.includes(v.source)));
                const supports=spot.ctx.colliders.filter(c=>c.source==='w657987570');
                assert.equal(supports.length,3);
                assert.equal(supports.filter(c=>c.y0>gate.position.y+2).length,1);
                for(const source of ['n3462280486','n7942344847']) {
                    const boards=spot.ctx.extras.outerVenueSigns.signs.filter(s=>s.source===source);
                    assert.equal(boards.length,1);
                    assert.equal(boards[0].text,spot.ctx.data.pois.find(p=>p.id===source).name);
                }
                const parent=spot.ctx.data.buildings.find(b=>b.id==='w1448388407');
                const {datum}=sourceRecord(parent,0,spot.ctx.ground);
                const model=spot.scene.getObjectByName('baratia');
                const members=['w1448388406','w1448388408','w1448388409','w1448388410',
                    'w1448388411','w1448388412','w1448388413'];
                assert.deepEqual(new Set(model.userData.sourceIds),new Set([parent.id,...members,
                    'w658582889','w658582890','w658582886','w1078908531']));
                assert.ok(!shipped.volumes.some(v=>model.userData.sourceIds.includes(v.source)));
                assert.ok(!spot.ctx.colliders.some(c=>c.source===parent.id));
                for(const [i,id] of members.entries()) {
                    const walls=spot.ctx.colliders.filter(c=>c.source===id);
                    assert.equal(walls.length,1,id);
                    assert.deepEqual(walls[0].poly,data.buildings.find(b=>b.id===id).poly,id);
                    assert.ok(Math.abs(walls[0].y1-datum-[5.8,13.8,8,6.45,5.8,13.2,6.45][i])<.001,id);
                }
                const labels=spot.ctx.extras.outerVenueSigns.signs.filter(s=>s.source==='n1814904360');
                assert.equal(labels.length,1);
                assert.equal(labels[0].text,'Covrigi Calzi');
                const bakery=spot.ctx.data.buildings.find(b=>b.id==='w1078908531');
                const [a,b]=bakery.poly;
                assert.ok(Math.hypot(labels[0].x-(a[0]+b[0])/2,labels[0].z-(a[1]+b[1])/2)<.32);
                assert.ok(spot.scene.getObjectByName('shop-signs-outer'));
            }
            const count = { cismigiu:96, 'buc-old-town':192, 'buc-parliament':63 }[scene];
            if (scene==='cismigiu') {
                const lookup = id => spot.ctx.data.buildings.find(v=>v.id===id);
                const lantern=spot.scene.getObjectByName('radisson-garden-glass');
                assert.equal(lantern.userData.poolId,'w161118148');
                const panel=lookup('w1227791189');
                assert.equal(shipped.volumes.some(v=>v.source===panel.id),false);
                const glass=spot.ctx.colliders.filter(v=>v.source===panel.id);
                assert.deepEqual(glass.map(v=>v.poly),[panel.poly]);
                const level=sourceRecord(panel,0,spot.ctx.ground).datum;
                assert.ok(Math.abs(glass[0].y1-level-5.65)<.001);
                const down=new Raycaster(new Vector3(148,level+15,-445),new Vector3(0,-1,0));
                const roofHit=down.intersectObject(lantern)[0];
                assert.ok(roofHit.point.y>level+3 && roofHit.point.y<=glass[0].y1);
                const house = 'w170814771', court = 'w699948450';
                for(const [id,n,height] of [['w163639740',8,23.2],['w163639743',4,12],
                    ['w251681733',7,21.5],['w163639751',7,22.3],['w39340326',5,16.8],['w39340327',6,20]]) {
                    const row=lookup(id), g=spot.scene.getObjectByName('west-apartment-'+id);
                    assert.equal(g.userData.sourceId,id);
                    assert.equal(row.lv ?? row.reviewedFloors,n,id);
                    assert.ok(!shipped.volumes.some(v=>v.source===id));
                    const walls=spot.ctx.colliders.filter(v=>v.source===id);
                    assert.deepEqual(walls.map(v=>v.poly),[row.poly],id);
                    const {datum}=sourceRecord(row,0,spot.ctx.ground);
                    assert.ok(Math.abs(walls[0].y1-datum-height)<.001,id);
                    assert.ok(g.children.length<=3);
                    for (const m of g.children) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
                }
                assert.ok(spot.scene.getObjectByName('perlea-inner-court'));
                assert.ok(shipped.volumes.some(v=>v.source==='w163639755'));
                const model = spot.scene.getObjectByName('schitu-13');
                assert.equal(model.userData.sourceId,house);
                assert.deepEqual([lookup(house).estimatedHeight,lookup(house).reviewedFloors,lookup(house).estimatedRoof],
                    [19.1,6,'flat']);
                assert.ok(lookup(court) && shipped.volumes.some(v=>v.source===court));
                assert.ok(spot.ctx.retiredSourceIds.has(court));
                assert.ok(spot.ctx.retiredSourceIds.has('w678184262'));
                assert.ok(!spot.ctx.colliders.some(c=>c.source==='w678184262'));
                assert.ok(spot.scene.getObjectByName('brezoianu-park'));
                assert.equal(spot.ctx.colliders.filter(c=>c.source==='w232501826').length,4);
                assert.ok(!spot.ctx.extras.mapBuildings.some(v=>v.id===court));
                assert.ok(!spot.ctx.colliders.some(v=>v.sources?.includes(court) || v.source===court));
                assert.deepEqual(spot.ctx.colliders.filter(v=>v.source===house).map(v=>v.poly),[lookup(house).poly]);
                for(const [id,h,floors] of [['w753761837',8,2],['w753761838',10,3],['w170814764',6,2]]){
                    const row = lookup(id);
                    assert.deepEqual([row.estimatedHeight,row.reviewedFloors,row.estimatedRoof],[h,floors,'hipped'],id);
                }
                const rigas = lookup('w174989494');
                assert.deepEqual([rigas.lv,rigas.roof,rigas.estimatedHeight],[2,'pyramidal',undefined]);
            }
            if (scene==='buc-old-town' || scene==='cismigiu') {
                const source='w167231768';
                const station = spot.ctx.colliders.filter(c=>c.source===source);
                assert.ok(spot.scene.getObjectByName('splai-petrom'));
                assert.equal(station.filter(c=>c.poly).length,2,'separate canopy and shop');
                assert.equal(station.filter(c=>c.hw===.97).length,4,'pump units');
                assert.equal(b.colliders.some(c=>c.sources?.includes(source)),false);
                assert.ok(spot.ctx.roads.pieces.C.some(p=>p.r.w.id==='w659166316' && p.r.detailed && p.i===-1));
                if (scene==='buc-old-town') {
                    const hospital=spot.scene.getObjectByName('coltea');
                    const floor=shipped.volumes.find(v=>v.source==='r2184619').datum;
                    const body=b.colliders.find(c=>c.sources?.includes('r2184619'));
                    assert.equal(body.holes.length,2);
                    hospital.updateMatrixWorld(true);
                    for (const [source,x,z] of [['w1474405995',371.5,-403],['w1474405994',388.6,-317]]) {
                        const parts=spot.ctx.colliders.filter(c=>c.source===source);
                        assert.equal(parts.filter(p=>p.prop).length,4,'columns');
                        const deck=parts.find(p=>p.poly);
                        assert.ok(deck.y0>=floor+4.49 && inPoly(x,z,deck.poly));
                        assert.ok(!inPoly(x,z,body.poly),'no parent solid through the drive');
                        const ray=new Raycaster(new Vector3(x,floor+1.5,z),new Vector3(0,1,0));
                        const [hit]=ray.intersectObject(hospital);
                        assert.ok(hit && Math.abs(hit.point.y-deck.y0)<.001,'rendered soffit agrees with collision');
                    }
                    assert.equal(spot.scene.getObjectByName('central-fronts:pp-shop').geometry.index.count,24);
                    for (const slot of [2,SKIS,BOOTS,BOARDS]) {
                        assert.ok(spot.scene.getObjectByName('shop-display-'+slot));
                        assert.ok(spot.scene.getObjectByName('shop-display-'+slot+'-far'));
                    }
                    const road = spot.ctx.roads.roads.find(r=>r.w.id==='w236434387');
                    const last = road.pts.length-2;
                    for (const k of ['C','K','S'])
                        assert.ok(spot.ctx.roads.pieces[k].some(p=>p.r===road && p.i===last),'complete shop approach '+k);
                    for (const [x,z] of [[501.24,-93.29],[500.02,-92.34],[499.6,-92.02]]) {
                        const ray=new Raycaster(new Vector3(x,5,z),new Vector3(0,-1,0));
                        const hit=ray.intersectObject(spot.scene).find(h=>h.object.name==='road surfaces');
                        assert.ok(hit && Math.abs(hit.point.y-spot.ctx.ground.terrainHeightAt(x,z))<.001,
                            'Moșilor road remains above the outer terrain at '+[x,z]);
                    }
                }
                const fronts = spot.scene.getObjectByName('central-fronts');
                assert.deepEqual(fronts.userData.fronts.slice().sort(),scene==='cismigiu' ?
                    ['w1474722948','w232501970','w236194064','w753761836'] :
                    ['w1075487130','w1111615326','w1111615327','w1111615359','w1111615360','w1111615361','w1453038823','w1474722948','w198139730','w658273515']);
                assert.equal(fronts.children.length,scene==='cismigiu'?2:3);
                for (const obj of fronts.children) {
                    assert.ok(obj.geometry.attributes.position.array.every(Number.isFinite));
                    assert.ok(obj.geometry.index.count<30000);
                }
            }
            if (scene==='buc-old-town' || scene==='buc-parliament') {
                const block=spot.scene.getObjectByName('bloc-110');
                assert.ok(block,scene+' must reserve Block 110 before any fallback floor counts');
                for(const id of block.userData.parts){
                    const part=spot.ctx.data.buildings.find(v=>v.id===id);
                    assert.ok(!shipped.volumes.some(v=>v.source===id));
                    const [solid]=spot.ctx.colliders.filter(v=>v.source===id);
                    assert.deepEqual(solid.poly,part.poly);
                    assert.equal(solid.y1,block.userData.datum+part.h);
                }
                assert.equal(spot.scene.getObjectByName('vigilentei').children.length,1);
                const group = spot.scene.getObjectByName('gemenii');
                assert.equal(group.children.length,4);
                const panes = group.getObjectByName('gemenii:pp-shop').geometry;
                assert.equal(panes.index.count,12);
                const pos = panes.attributes.position;
                const { gemeniiSigns, mixedShops } = spot.ctx.extras;
                const stores = ['n12912449123','n13795317401'];
                assert.deepEqual(gemeniiSigns.map(s=>s.source).sort(),[...stores,'w1473951912','w206047787']);
                for (const id of stores) {
                    const sign = gemeniiSigns.find(s=>s.source===id);
                    assert.equal(sign.text,spot.ctx.data.pois.find(p=>p.id===id).name);
                    assert.ok(!mixedShops.some(s=>s.id===id));
                    const i = stores.indexOf(id)*4;
                    const dx = pos.getX(i+1)-pos.getX(i), dz = pos.getZ(i+1)-pos.getZ(i);
                    assert.ok(Math.abs(dx*Math.sin(sign.yaw)+dz*Math.cos(sign.yaw))<.001);
                    assert.ok(pos.getY(i+2)<sign.y-sign.h/2);
                    for (const t of [0,.5,1]) {
                        const x = pos.getX(i)+t*dx, z = pos.getZ(i)+t*dz;
                        if (t===.5) assert.ok(Math.hypot(x-sign.x,z-sign.z)<.25);
                        const clearance = pos.getY(i)-spot.ctx.ground.heightAt(x,z);
                        assert.ok(clearance>.15 && clearance<1, scene+' '+id+' clearance '+clearance);
                    }
                }
            }
            const izvor = {
                w563983986:[12.8,4], w239902333:[18,6],
                w242111801:[6,2], w242111827:[2,1],
                w372655099:[32.4,9], w372655100:[16,5], w154985901:[29.6,9],
                w372655101:[32.4,9], w406365428:[7.2,2], w393044133:[4.8,1],
                w1216735990:[22.4,7], w1485807905:[12.8,4], w563984002:[6.4,1],
                w1001645326:[5.8,1], w1001645327:[5.5,1],
                w396908807:[8.9,2], w563985803:[5.1,1], w563985789:[6.1,1], w563985740:[5.4,1],
                w563985816:[9.5,2], w682940515:[9.2,2], w1485807910:[5.3,1], w1485807912:[5.5,1],
                w579776507:[9.4,2], w579776522:[5.7,1], w579776510:[6.4,1],
                w387423782:[13.2,3], w1449982765:[5.1,1],
            };
            if (scene==='buc-parliament') {
                const court=spot.scene.getObjectByName('sabinelor-eight');
                assert.deepEqual(court.userData.ids,['w387423782','w1449982765']);
                const sabinelor=spot.scene.getObjectByName('sabinelor');
                assert.equal(sabinelor.userData.ids.length,11);
                for(const id of sabinelor.userData.ids){
                    const source=data.buildings.find(b=>b.id===id);
                    assert.deepEqual(spot.ctx.colliders.filter(c=>c.source===id).map(c=>c.poly),[source.poly]);
                }
                const garage=spot.scene.getObjectByName('izvor-garage');
                const gateBuilding=data.buildings.find(v=>v.id==='w393036569');
                assert.deepEqual([gateBuilding.k,gateBuilding.lv],['garages',undefined]);
                assert.ok(!shipped.volumes.some(v=>v.source===gateBuilding.id));
                const gateFace=spot.ctx.ground.heightAt(...gateBuilding.poly[2]);
                const shell=spot.ctx.colliders.filter(v=>v.source===gateBuilding.id);
                assert.deepEqual(shell.map(v=>v.poly),[gateBuilding.poly]);
                assert.ok(Math.abs(shell[0].y1-gateFace-10.7)<.001);
                for (const [x,z] of [[-775,-149],[-800,-99],[-790,-60],[-650,-170]]) {
                    const ray=new Raycaster(new Vector3(x,50,z),new Vector3(0,-1,0));
                    const roof=ray.intersectObject(garage);
                    assert.equal(roof.length,1,'one garage cap at '+x);
                    assert.ok(Math.abs(roof[0].point.y-shell[0].y1)<.001);
                }
                const campus=spot.scene.getObjectByName('veterinary-campus');
                assert.equal(campus.children.length,1);
                for (const id of ['r12431908','w915944635']) {
                    const b=data.buildings.find(b=>b.id===id);
                    assert.ok(!shipped.volumes.some(v=>v.source===id),id);
                    const hits=spot.ctx.colliders.filter(v=>v.source===id);
                    assert.equal(hits.length,1);
                    assert.deepEqual(hits[0].poly,b.poly);
                    assert.deepEqual(hits[0].holes || [],b.holes || []);
                    const roof=(x,z)=>new Raycaster(new Vector3(x,50,z),new Vector3(0,-1,0)).intersectObject(campus);
                    if (b.holes?.length) {
                        assert.equal(roof(-764,-296).length,0,'open clinic yard');
                        for (const [x,z] of [[-780,-295],[-767,-275],[-764,-315],[-737,-294]])
                            assert.equal(roof(x,z).length,1,'one cap on each wing');
                    } else assert.equal(roof(-737,-486).length,1,'hospital roof');
                    for (const edit of [{h:11},{roof:'gabled'},{lv:3},{part:true},{holes:b.holes ? [] : [[[1,2],[1,1],[2,3]]]},
                            {poly:b.poly.slice().reverse()}]) {
                        const ctx={data:{buildings:[{...b,...edit}]},skipBuildings:new Set(),exclude:[]};
                        assert.equal(prepareVeterinaryCampus(ctx),undefined);
                        assert.equal(ctx.skipBuildings.size,0);
                    }
                }
                const gates=spot.scene.getObjectByName('cathedral-porticoes');
                assert.equal(gates.children.length,2);
                const monument=spot.scene.getObjectByName('antim-arches');
                assert.ok(monument);
                assert.equal(spot.scene.getObjectByName('osm-buildings:f-antim').material.name,'antim-masonry');
                const passage=new Raycaster(new Vector3(231,1.08,152.88),new Vector3(.825,0,-.565).normalize(),0,22);
                assert.equal(passage.intersectObject(monument).length,0,'clear through the belfry');
                const volume=id=>shipped.volumes.find(v=>v.source==='w'+id);
                assert.equal(volume(197742379),undefined,'the unmeasured church outline cannot fill the porch');
                assert.ok(Math.abs(volume(1178576406).minH-volume(1178576405).roofTop-5)<.001);
                for(const [id,height] of [[1179769299,12],[1177337364,17],[1177337365,17],[1178572868,12]]){
                    const v=volume(id);
                    assert.ok(Math.abs(v.roofTop-v.datum-height)<.001,String(id));
                }
                const site=rows=>({data:{buildings:rows},skipBuildings:new Set(),exclude:[]});
                const plan=prepareAntim(site(data.buildings));
                assert.equal(plan.options.preserveSources.length,10);
                for(const id of plan.options.preserveSources)assert.ok(volume(id.slice(1)),id);
                for(const edit of [{h:7},{minH:5},{lv:2},{roof:'gabled'},{part:false},{poly:[]}]){
                    const ctx=site(data.buildings.map(b=>b.id==='w1178576406'?{...b,...edit}:b));
                    assert.equal(prepareAntim(ctx),undefined);
                    assert.equal(ctx.skipBuildings.size,0);
                    assert.equal(ctx.exclude.length,0);
                }
                const galleries=porticoPlan(data);
                assert.equal(galleries.length,4);
                assert.equal(porticoPlan({...data,buildings:galleries.slice(1)}),undefined);
                for (const edit of [{roof:'flat'},{h:12},{lv:3},{holes:[[[1,2],[2,3],[1,4]]]}]) {
                    const changed=galleries.map((b,i)=>i===1?{...b,...edit}:b);
                    assert.equal(porticoPlan({...data,buildings:changed}),undefined);
                }
                const floor=spot.ctx.ground.heightAt(-785,94);
                for (const b of galleries) {
                    assert.equal(shipped.volumes.some(v=>v.source===b.id),false,b.id);
                    const parts=spot.ctx.colliders.filter(c=>c.source===b.id);
                    const canopy=parts.find(c=>c.poly);
                    assert.deepEqual(canopy.poly,b.poly);
                    assert.ok(canopy.y0>floor+7);
                    assert.ok(parts.filter(p=>p.prop && p.y0<=floor).length>=18);
                }
                const along=(x,z,dx,dy,dz,len)=>new Raycaster(new Vector3(x,floor+1.7,z),
                    new Vector3(dx,dy,dz),0,len).intersectObject(gates);
                assert.ok(along(-785,94,0,1,0,10).length,'covered north aisle');
                assert.equal(along(-785,94,1,0,0,32).length,0,'walk along north aisle');
                assert.equal(along(-910,141,1,0,0,160).length,0,'walk between the gate towers');
                assert.equal(spot.scene.getObjectByName('izvor-hotel').children.length,2);
                const arena = spot.scene.getObjectByName('arena-centrala');
                assert.equal(arena.children.length,2);
                assert.equal(shipped.volumes.some(v=>v.source==='r3361439'),false);
                const walls = spot.ctx.colliders.filter(c=>c.source==='r3361439');
                const outline = data.buildings.find(b=>b.id==='r3361439');
                const pitch = data.areas.find(a=>a.id==='w250099281');
                assert.equal(walls.length,1);
                assert.deepEqual(walls[0].poly,outline.poly);
                assert.deepEqual(walls[0].holes,[pitch.poly]);
                const stand = arena.getObjectByName('arena-centrala:stands');
                const ray = new Raycaster(new Vector3(-1102,50,-391),new Vector3(0,-1,0));
                assert.equal(ray.intersectObject(stand).length,0,'court clear of seats and roof');
                assert.ok(ray.intersectObject(arena).length>0,'clay surface');
                ray.ray.origin.x=-1124;
                assert.ok(ray.intersectObject(stand).length>0,'west stand');
                for (const [id, [h,floors]] of Object.entries(izvor)) {
                    const row = spot.ctx.data.buildings.find(b=>b.id===id);
                    assert.deepEqual([row.estimatedHeight,row.reviewedFloors],[h,floors],id);
                }
            }
            if (scene==='buc-old-town') {
                const lamps=spot.scene.getObjectByName('festoon-bulbs');
                assert.ok(spot.scene.getObjectByName('franceza-filitti'));
                assert.equal(spot.scene.getObjectByName('unirii-water').userData.waterFootprints.length,6);
                assert.ok(spot.scene.getObjectByName('unirii-crossings'));
                assert.ok(spot.scene.getObjectByName('unirii-glass:panes').material.transparent);
                for(const id of ['w236194044','w657430492','w657430493','w657430494','w657430495','w657430496']){
                    assert.ok(!shipped.volumes.some(v=>v.source===id),'no duplicate shop floors at '+id);
                    assert.ok(spot.ctx.colliders.some(c=>c.source===id && c.poly),id);
                }
                const cables=spot.scene.getObjectByName('festoon-cables');
                const tally=name=>lamps.children.filter(m=>m.name===name).reduce((n,m)=>n+m.count,0);
                // Low eaves including the single-storey café on Covaci rule
                // out spans that would hang below the 3 m clearance.
                // Removing attachment points on the Stavropoleos church and
                // gallery also removes 216 bulbs and the matching sockets.
                assert.equal(tally('festoon-glass'),5735);
                assert.equal(tally('festoon-sockets'),5735);
                let budget=0;
                for(const group of [lamps,cables])group.traverse(m=>{
                    if(!m.isMesh)return;
                    assert.equal(m.castShadow,false);
                    budget+=(m.geometry.index?.count??m.geometry.attributes.position.count)*(m.count??1)/3;
                });
                assert.ok(budget<110000,'all Old Town spans and lamps');
                assert.equal(spot.scene.getObjectByName('smardan-33').children.length,1);
                const court=spot.scene.getObjectByName('nifon-court');
                const part=shipped.volumes.find(v=>v.source==='w1159208931');
                const drum=shipped.volumes.find(v=>v.source==='r14862831_1');
                assert.ok(Math.abs(part.h-drum.h)<.002,'dome starts at the three-storey cornice');
                assert.ok(part.roofTop>drum.h+.9);
                const ray=new Raycaster(new Vector3(-63.3,50,-333.95),new Vector3(0,-1,0));
                const cover=ray.intersectObject(court)[0].point.y;
                assert.ok(cover>part.roofTop && cover-part.roofTop<.1);
                for(const [x,z] of [[-75,-326],[-59,-322]]){
                    ray.ray.origin.set(x,50,z);
                    assert.equal(ray.intersectObject(court).length,0,'courtyard still open');
                }
                const sign = spot.ctx.extras.sourceFrontages.signs.find(s=>s.source==='n4957277421');
                assert.equal(sign.w,3.5);
                assert.ok(sign.z-sign.w/2>19.4 && sign.z+sign.w/2<24.1);
                const market = spot.ctx.extras.mixedShops.filter(o=>o.source==='w1069684982');
                const frontage=spot.scene.getObjectByName('covaci-thirteen');
                const building=spot.ctx.data.buildings.find(covaciThirteenFits);
                assert.equal(frontage.userData.source,building.id);
                assert.equal(covaciThirteenFits({...building,roof:'hipped'}),false);
                assert.equal(covaciThirteenFits({...building,poly:building.poly.slice().reverse()}),false);
                assert.equal(frontage.children.length,2);
                assert.ok(frontage.children.reduce((n,o)=>n+o.geometry.index.count/3,0)<3500);
                assert.equal(spot.ctx.extras.mixedShops.some(o=>o.source===building.id),false);
                const solid=shipped.volumes.find(v=>v.source===building.id);
                const [south,north]=building.poly;
                const normal=new Vector3(north[1]-south[1],0,south[0]-north[0]).normalize();
                // Passage balcony projects a metre towards the lane and spans just bays 7 and 8.
                for (const bay of [6,7,8,9]) {
                    const a=(bay-.5)/14;
                    const start=new Vector3(north[0]+a*(south[0]-north[0]),solid.datum+4.8,
                        north[1]+a*(south[1]-north[1])).addScaledVector(normal,2);
                    const hit=new Raycaster(start,normal.clone().negate(),0,2).intersectObject(frontage)[0];
                    assert.ok(hit && Math.abs(hit.distance-([7,8].includes(bay)?1:1.944))<.06,bay);
                }
                const screen = spot.scene.getObjectByName('franceza-five');
                const house = spot.ctx.data.buildings.find(hasHirschornScreen);
                assert.equal(screen.userData.source,house.id);
                assert.equal(screen.children.length,2);
                assert.ok(screen.children.reduce((n,o)=>n+o.geometry.index.count/3,0)<1100);
                assert.equal(spot.ctx.extras.mixedShops.some(o=>o.source===house.id),false);
                assert.equal(hasHirschornScreen({...house,lv:3}),false);
                assert.equal(hasHirschornScreen({...house,poly:house.poly.slice().reverse()}),false);
                const [[x,z],[X,Z]]=house.poly;
                const inward=new Vector3(Z-z,0,x-X).normalize();
                const eave=shipped.volumes.find(v=>v.source===house.id).h;
                for (const t of [.06,.47,.94]) {
                    const origin=new Vector3(x+t*(X-x),0,z+t*(Z-z)).addScaledVector(inward,-1);
                    const ground=spot.ctx.ground.heightAt(origin.x,origin.z);
                    for (const y of [ground+.12,ground+2,eave-.44,eave-.08]) {
                        origin.y=y;
                        const hit=new Raycaster(origin,inward,0,1).intersectObject(screen)[0];
                        assert.equal(hit?.object.name,y===eave-.08 ? 'franceza-five:metal' : 'franceza-five:sheet');
                        assert.ok(hit.distance>.75 && hit.distance<.95);
                    }
                }
                const trim = spot.scene.getObjectByName('lipscani-shop-trim');
                assert.equal(trim.children.length,1);
                assert.ok(trim.children[0].geometry.index.count<5000);
                for (const id of ['n10775260919','n10775260920']) {
                    const store = spot.ctx.extras.mixedShops.find(o=>o.id===id);
                    const labels = spot.ctx.extras.sourceFrontages.signs.filter(s=>s.source===id);
                    assert.equal(labels.length,1);
                    assert.ok(Math.abs(labels[0].x-store.x)<.02 && labels[0].w<store.width);
                    assert.ok(labels[0].y+labels[0].h/2 < store.base+store.height);
                }
                assert.equal(market.length,1);
                assert.equal(market[0].id,'n14028218100');
                const boards = spot.ctx.extras.outerVenueSigns.signs.filter(s=>s.source===market[0].id);
                assert.equal(boards.length,1);
                assert.equal(boards[0].text,'Mini Market');
                assert.ok(boards[0].y+boards[0].h/2 < market[0].base+market[0].height);
                assert.ok(Math.hypot(boards[0].x-market[0].x,boards[0].z-market[0].z)<.15);
                const front = spot.scene.getObjectByName('coltei-mini-market');
                assert.ok(front);
                assert.equal(front.children.length,1);
                front.children[0].geometry.computeBoundingBox();
                const bounds = front.children[0].geometry.boundingBox;
                assert.ok(bounds.max.y<=6.4 && bounds.min.y>2.2);
                assert.ok(bounds.max.x-bounds.min.x<=market[0].width+.001);
            }
            if (count) {
                const reviewed = spot.ctx.data.buildings.filter(r=>r.estimatedHeight != null && !r.inventoryPin);
                assert.equal(reviewed.length,count);
                const eforie = spot.scene.getObjectByName('eforie-balconies');
                if (scene==='buc-old-town' || scene==='cismigiu') {
                    assert.deepEqual(eforie.userData.ids,['w167231771','w167231777','w167231748']);
                    assert.equal(eforie.children.length,5);
                    const roof = eforie.getObjectByName('eforie-balconies:roofs').geometry;
                    roof.computeBoundingBox();
                    assert.ok(Math.abs(roof.boundingBox.max.y - eforie.userData.datum - 21) < .001);
                    assert.equal(eforie.getObjectByName('eforie-balconies:pp-shop').geometry.index.count,8*6);
                }
                for (const r of reviewed) {
                    if (scene==='cismigiu' && ['w170814771','w163639740','w163639743','w251681733','w163639751','w465801006'].includes(r.id)) {
                        assert.ok(!shipped.volumes.some(v=>v.source===r.id));
                        const {datum} = sourceRecord(r,0,spot.ctx.ground);
                        assert.equal(spot.ctx.colliders.find(v=>v.source===r.id).y1,datum+r.estimatedHeight);
                        assert.equal(data.buildings.find(v=>v.id===r.id).estimatedHeight,undefined);
                        continue;
                    }
                    const district = scene==='cismigiu' ? 'bucharest-romana' : 'bucharest-unirii';
                    const local = { w1563442953:3.6, w657436879:6.9, w1476179701:10.6, w1476179708:7, w1476179712:11,
                        w170814764:6, w675050205:17, w172051237:13, w1111615326:10,
                        w1111615327:10, w198139730:11, w1453038823:4.2, w232502471:13, w232502547:25 };
                    const height = local[r.id] ?? OLD_TOWN_PROFILES[r.id]?.h ?? SHARED_CENTRE[r.id]?.h ?? izvor[r.id]?.[0] ?? IZVOR_BLOCKS[r.id]?.h ??
                        CISMIGIU_STREETS[r.id]?.h ?? OLD_TOWN_STREET_HEIGHTS[r.id]?.h ??
                        (LOOK_REVIEW[district]?.[r.id] ?? BUILDING_REVIEW[district][r.id]).h;
                    if (OLD_TOWN_STREET_HEIGHTS[r.id]) assert.equal(r.reviewedFloors,OLD_TOWN_STREET_HEIGHTS[r.id].levels,r.id);
                    if (IZVOR_BLOCKS[r.id]) assert.equal(r.reviewedFloors,IZVOR_BLOCKS[r.id].floors);
                    assert.equal(r.estimatedHeight,height,r.id);
                    const v = shipped.volumes.find(v=>v.source===r.id);
                    if (scene==='buc-old-town' && ['w658582889','w658582890','w1078908531'].includes(r.id)) {
                        checkBaratia(spot.ctx,shipped,r);
                    } else if (scene==='buc-old-town' && r.id==='w1472869050') {
                        assert.equal(v,undefined,'the bespoke mansard replaces the generic roof');
                        const {elevations}=spot.scene.getObjectByName('doamnei').userData;
                        const house=elevations.find(e=>e.id===r.id);
                        assert.equal(house.height,height);
                        assert.ok(Math.abs(house.eave-5.87)<.001);
                        const walls=spot.ctx.colliders.filter(c=>c.source===r.id);
                        assert.equal(walls.length,1);
                        assert.deepEqual(walls[0].poly,r.poly);
                        assert.equal(walls[0].y1,house.datum+height);
                    } else if (eforie?.userData.ids.includes(r.id)) {
                        assert.equal(v,undefined,'the general renderer must leave the custom wall clear');
                        const walls = spot.ctx.colliders.filter(c=>c.source===r.id);
                        assert.equal(walls.length,1);
                        assert.equal(walls[0].y1-eforie.userData.datum,height);
                        assert.equal(r.reviewedFloors,9);
                    } else assert.ok(Math.abs(v.roofTop-v.datum-height)<.001,r.id);
                    assert.equal(data.buildings.find(z=>z.id===r.id).estimatedHeight,undefined);
                }
            }
        } finally {
            spot.dispose();
        }
    });
}
