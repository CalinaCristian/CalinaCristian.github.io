import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder } from '../src/geobuild.js';
import { districtShopfronts, districtTenants } from '../src/district-shopfront.js';
import { addRouteKiosks, doughnutKiosk } from '../src/route-kiosks.js';

function scene(district) {
    const data = readDistrictData(new URL('../data/bucharest-'+district+'.bin.gz', import.meta.url));
    const solid = new MeshBuilder(true), quads = [], props = [];
    return {
        data, str: i => data.strings[i] || '', solid, quads, props,
        bRecs: [], facadeBoards: [], fasciaLayoutAudit: [], signedSpots: [],
        cellOf: () => ({ solid }), signs: { get: () => ({ aspect:4 }) },
        addSignQuad: (...args) => quads.push(args), addPropColl: (...args) => props.push(args),
        nearestEdge: (x,z) => ({ cx:x-13.57, cz:z+6.79, d:15.17 }),
        buildingAt: () => false, onRibbon: () => false, raisedTop: () => null, DY_SIDE:.22,
    };
}

test('Grozăvești corner shops display bakery stock behind one south-east fascia', () => {
    const s = scene('grozavesti'), {data} = s;
    const i = doughnutKiosk(data);
    assert.equal(data.buildingIds[i], 'w803126216');
    const b = s.bRecs[i] = {i, ring:data.buildingFootprints[i], h:3.75, minH:0, style:'shop'};
    const display = districtTenants(data,s.str).get(i);
    const shops = districtShopfronts();
    for (let k=0; k<b.ring.length; k++) {
        const [x,z] = b.ring[k], [u,v] = b.ring[(k+1)%b.ring.length], L = Math.hypot(u-x,v-z);
        shops.wall(b,k,(z-v)/L,(u-x)/L,.18,b.h-.18,0,3,0,L,display);
    }
    assert.ok(shops.bays.length>2 && shops.bays.every(bay => bay.slot===1));
    assert.equal(addRouteKiosks(s),-1);
    assert.equal(s.quads.length,1);
    const [sign] = s.fasciaLayoutAudit;
    assert.equal(sign.text,'GOGOȘERIE');
    assert.ok(sign.nx>.7 && sign.nz>.6);
    assert.ok(sign.y>shops.bays[0].y+shops.bays[0].height && sign.y+sign.height<b.h);
    assert.ok(s.solid.vc>0);
    b.ring = b.ring.slice().reverse();
    addRouteKiosks(s);
    assert.deepEqual(s.fasciaLayoutAudit[1],sign);
    data.pois.push([data.poiKinds.indexOf('food'),0,0,0,-1,-1,i]);
    assert.equal(doughnutKiosk(data),-1);
    addRouteKiosks(s);
    assert.equal(s.quads.length,2);
});

test('Romană florist remains a two-sided display at its OSM point, independent of the villa', () => {
    const s = scene('romana'), {data} = s;
    const j = addRouteKiosks(s);
    assert.ok(j >= 0);
    const r = data.pois[j], [sign] = s.fasciaLayoutAudit;
    assert.equal(s.str(r[3]),'Florărie Non-Stop');
    assert.equal(sign.building,-1);
    assert.equal(s.quads.length,2);
    assert.deepEqual(s.quads.map(q=>q[4]),[1,-1]);
    assert.ok(s.solid.vc>0 && s.props.length>0);
    assert.ok(Math.hypot(sign.x-r[1]/data.q,sign.z-r[2]/data.q)<.06);
    assert.ok(s.props.every(([x,z]) => Math.hypot(x-r[1]/data.q,z-r[2]/data.q)<.55));
    s.onRibbon = () => true;
    assert.equal(addRouteKiosks(s),j);
    assert.equal(s.quads.length,2);
    s.onRibbon = () => false;
    data.poiSignAnchors = { [j]: [475,130] };
    assert.equal(addRouteKiosks(s),-1);
    data.poiSignAnchors = {};
    r[6] = data.buildingIds.indexOf('w171045087');
    assert.equal(addRouteKiosks(s),-1);
    assert.equal(s.quads.length,2);
});
