import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder } from '../src/geobuild.js';
import { undelta, signedArea } from '../src/world-shared.js';
import { districtShopfronts, tenantDisplayId, districtTenants } from '../src/district-shopfront.js';
import { facadeSignBoard } from '../src/facade-sign-layout.js';
import { GROCERY, PRODUCE, SHOWROOM, SIDE_DISPLAY } from '../src/shop-furniture.js';
import { primusFront } from '../src/primus-front.js';
import { districtMarket } from '../src/coltei-market.js';
import { REGISTER_REVIEW } from '../src/building-review-register.js';

function load(district) {
    return readDistrictData(new URL('../data/' + district + '.bin.gz', import.meta.url));
}

function faceAt(b, k) {
    const [ax, az] = b.ring[k], [bx, bz] = b.ring[(k + 1) % b.ring.length], L = Math.hypot(bx - ax, bz - az);
    const sign = signedArea(b.ring) > 0 ? 1 : -1;
    return { k, ax, az, bx, bz, L, nx: sign * (bz - az) / L, nz: -sign * (bx - ax) / L };
}

test('only the surveyed west wall of Primus Auto gets the continuous side display and Volvo sign', () => {
    const data = load('bucharest-unirii'), i = data.buildingIds.indexOf('w264417973');
    const tenants = districtTenants(data, k => data.strings[k]).get(i);
    assert.deepEqual(tenants.map(t=>t.id), [SHOWROOM+1]);
    const poly = data.buildingFootprints[i];
    for (const ring of [poly,[...poly].reverse()]) {
        const wall = new MeshBuilder(true), detail = new MeshBuilder(), bays = [];
        const emit = (edge,list=tenants) => primusFront(wall,detail,bays,edge,[146,152,161],list);
        const edges = ring.map((_,k)=>({...faceAt({ring},k),y0:.18,h:7}));
        const west = edges.find(e=>e.nx<-.99);
        for (const change of [{h:8},{y0:1},{ax:west.ax+2},{L:9}]) assert.equal(emit({...west,...change}),null);
        assert.equal(emit(west,[{id:10}]),null);
        assert.equal(emit(west,[...tenants,{id:7}]),null);
        assert.equal(wall.ic+detail.ic+bays.length,0);
        const signs = edges.map(e=>emit(e)).filter(Boolean);
        assert.equal(signs.length,1);
        assert.equal(bays.length,1);
        const [bay] = bays, [sign] = signs;
        assert.equal(bay.mappedLayout,SIDE_DISPLAY);
        assert.equal(bay.framed,true);
        assert.equal(bay.width,7.22);
        assert.ok(sign.nx<-.999 && sign.z+sign.width/2 < bay.z-bay.width/2);
        assert.ok(sign.centreY-sign.height/2>bay.y+bay.height);
        assert.ok((wall.ic+detail.ic)/3<350);
    }
});

test('Colței 22 shares one stock counter and a clear right-hand entry with the Old Town model', () => {
    const district = 'bucharest-unirii', id = 'w1069684982';
    const data = load(district), i = data.buildingIds.indexOf(id);
    const h = REGISTER_REVIEW[district][id].h;
    const ring = data.buildingFootprints?.[i] || undelta(data.buildings[i],9);
    const mesh = new MeshBuilder(true), bays = [];
    const signs = ring.map((_,k)=>districtMarket(mesh,bays,{...faceAt({ring},k),y0:.18,h},[168,159,138])).filter(Boolean);
    assert.equal(signs.length,1);
    assert.equal(bays.length,1);
    const [s] = signs, [bay] = bays;
    assert.equal(bay.slot,GROCERY);
    assert.equal(bay.fixedLayout,true);
    assert.ok(s.nz<-.97 && s.centreY-s.height/2>bay.y+bay.height);
    const offset = (bay.x-s.x)*s.nz - (bay.z-s.z)*s.nx;
    assert.ok(offset-bay.width/2 > -s.width/2 && offset+bay.width/2 < s.width/2-.95);
    for(let j=0;j<mesh.vc;j++) assert.ok(mesh.p[3*j+1]>=Math.fround(.18) && mesh.p[3*j+1]<=Math.fround(h));
});

test('placed Bellevue and Romană signs have the right ground-floor displays on their exact source walls', () => {
    // Edge and distance are the fitted sign centres from the district layout audit.
    const seattle = load('seattle-bellevue'), bucharest = load('bucharest-romana');
    for (const [data, label, source, k, centre, width, slot] of [
        [seattle, 'Hummus Republic', 'r8064670', 8, 26.951, 3.30, 6],
        [seattle, 'CoCo', 'r8064670', 10, 2.142, 2.086, 0],
        [seattle, 'Hermès', 'w549785656', 13, 1.413, 2.525, 2],
        [bucharest, 'Farmacia Dona', 'w317347462', 1, 2.915, 3.30, 8],
    ]) {
        const str = i => data.strings[i] ?? '';
        const i = data.buildingIds.indexOf(source), row = data.buildings[i];
        const r = data.pois.find(r => r[6] === i && [str(r[3]), str(r[4])].includes(label));
        const id = tenantDisplayId(data, r, str, data.poiKinds[r[0]], label);
        const b = { i, flags: row[5], style: data.styles[row[0]], ring: data.buildingFootprints?.[i] || undelta(row, 9),
            h: row[1] / 10, minH: row[2] / 10, levels: row[6],
            passages: (data.buildingPassages?.[i] || []).map(p => ({ ...p, ceilingM: p.clearanceM })) };
        const face = faceAt(b, k), shops = districtShopfronts(), mb = new MeshBuilder(64, true);
        const before = JSON.stringify(b);
        shops.sign(mb, b, face, centre, width, 3, i === 3989 ? .14 : .36, id);
        assert.equal(shops.bays.length, 1, label);
        const bay = shops.bays[0];
        assert.equal(bay.slot, slot);
        assert.ok(bay.width <= width && bay.y + bay.height <= 2.91);
        const t = ((bay.x - face.ax) * (face.bx - face.ax) + (bay.z - face.az) * (face.bz - face.az)) / face.L;
        assert.ok(Math.abs(t - centre) < 1e-6);
        assert.equal(JSON.stringify(b), before);
        assert.equal(mb.ic, 24); // four quads join the support to the original wall
    }
});

test('moft and Maxbet no longer furnish one another or the rest of their Floreasca block', () => {
    const data = load('bucharest-floreasca'), i = data.buildingIds.indexOf('w245414410');
    const tenants = districtTenants(data, k => data.strings[k] || '').get(i);
    assert.deepEqual(tenants.map(t=>t.id).sort((a,b)=>a-b), [7,12]);
    const shops = districtShopfronts();
    // Sample a shop opening at each packed anchor and one between them.
    for (const {x,z} of [tenants[0], tenants[1], {x:-251,z:563}]) {
        const b = { i, ring:[[x-2,z],[x+2,z],[x+2,z+8],[x-2,z+8]], h:9, minH:0, flags:1 };
        shops.wall(b,0,0,-1,.18,4,0,6,0,4,tenants);
    }
    assert.deepEqual(shops.bays.map(b=>b.slot), [tenants[0].id-1,tenants[1].id-1,9]);
});

test('two businesses on a shopping strip use the original bays and keep their neighbours', () => {
    const b = { i: 17, ring: [[0,0],[16,0],[16,8],[0,8]], h: 9, minH: 0, flags: 1 };
    const f = faceAt(b, 0), shops = districtShopfronts(), mb = new MeshBuilder(64, true);
    shops.wall(b, 0, f.nx, f.nz, .18, 4.2, 0, 6, 0, 16, 0);
    const first = { ...shops.bays[0] };
    assert.ok(shops.bays.every(bay => bay.slot === 9));
    shops.sign(mb, b, f, 6, 3, 3.4, .14, 9);
    shops.sign(mb, b, f, 10, 3, 3.4, .14, 3);
    assert.equal(mb.ic, 0); assert.equal(shops.bays.length, 4);
    assert.deepEqual(shops.bays[0], first);
    assert.equal(shops.bays[1].slot, 8); assert.equal(shops.bays[2].slot, 2);
    for (let i = 0; i < 4; i++) assert.equal(shops.bays[i].closedAt, ((i * 421 + 6 * 283) % 997) / 997);
});

test('source cutouts, passages, reviewed exceptions, upper floors and unrelated signs stay clear', () => {
    const b = { ring: [[0,0],[16,0],[16,8],[0,8]], h: 9, minH: 0, flags: 0 };
    const f = faceAt(b, 0), shops = districtShopfronts(), mb = new MeshBuilder(64, true);
    for (const extra of [
        { reviewedNoShopfront: true }, { shopFaceAt: [45,26], shopFaces: [false] }, { minH: 4 }, { skip: true }, { salonPlaque: {} },
        { arch: 'bank' }, { arch: 'parking' }, { carParkCols: { levels: 2 } },
        { passages: [{ ring: [[1,-2],[5,-2],[5,1],[1,1]], ceilingM: 4.2 }] },
        { sourceSurface: { walls: [[{t0: .5, t1: 1, y0: 0, y1: 8}]] } },
        { portals: [{ px: 3, pz: 0, hw: 2 }] },
    ]) shops.sign(mb, { ...b, ...extra }, f, 3, 2, 3, .36, 7);
    shops.sign(mb, b, f, 3, 2, 5, .36, 7);
    shops.sign(mb, b, f, 3, 2, 3, .36, tenantDisplayId({}, [], () => '', 'hotel', 'Grand Hotel'));
    assert.equal(shops.bays.length, 0); assert.equal(mb.ic, 0);
});

test('general retail gets shelving while service-office signs never add displays', () => {
    const display = (sub, kind = 'shop', label = '') =>
        tenantDisplayId({}, [0, 0, 0, 0, 0, 1], i => i === 1 ? sub : '', kind, label);
    for (const sub of ['houseware', 'kitchen']) assert.equal(display(sub), 8);
    assert.equal(display('bag'), 3);
    assert.equal(display('chocolate'), 2);
    for (const sub of ['convenience:italian', 'convenience', 'grocery', 'supermarket'])
        assert.equal(display(sub), GROCERY+1, sub);
    assert.equal(display('greengrocer'), PRODUCE+1);
    assert.equal(display('car'), SHOWROOM+1);
    assert.equal(display('car:used'), SHOWROOM+1);
    assert.equal(display('car_parts'), 10);
    assert.equal(display('car', 'office'), 0);
    for (const sub of ['yes', 'newsagent', 'copyshop', 'furniture', 'carpet', 'paper', 'appliance'])
        assert.equal(display(sub), 10, sub);
    for (const sub of ['money_transfer', 'dentist', 'car_repair', 'post_office', 'unknown'])
        assert.equal(display(sub, 'shop', 'Café office'), 0, sub);
    assert.equal(display('general', 'bank', 'Coffee Bank'), 0);
});

test('a fitted unit covers the last sliver of a host window only if no neighbour or opening claims it', () => {
    // CoCo's signed span on Courtyard Bellevue falls inside the first of three window bays.
    const centre = 2.142, width = 2.086, length = 10.709;
    const own = facadeSignBoard(centre, -.36, 1, 0, width, 2.9, 4, 'CoCo');
    const bank = facadeSignBoard(.5, -.36, 1, 0, .8, 2.9, 4, 'Bank');
    function run(neighbours, portals = []) {
        const b = { ring: [[0,0],[length,0],[length,8],[0,8]], h: 18, minH: 0, portals };
        const shops = districtShopfronts(), mb = new MeshBuilder(64, true);
        shops.windows.set(b, { bayW: 3.217, tile: 8 });
        const boards = [own, ...neighbours], before = JSON.stringify(boards);
        shops.sign(mb, b, faceAt(b, 0), centre, width, 3, .36, 1, own);
        shops.finish(boards);
        assert.equal(JSON.stringify(boards), before);
        assert.equal(shops.bays.length, 1);
        assert.equal(mb.ic, 24);
        return shops.bays[0];
    }
    const clear = run([]), reserved = run([bank]), opening = run([], [{px: .6, pz: 0, hw: .3}]);
    assert.ok(clear.width > reserved.width && clear.x < centre);
    assert.equal(reserved.x, centre);
    assert.deepEqual(reserved, opening);
});
