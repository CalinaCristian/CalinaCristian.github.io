#!/usr/bin/env node
// node tools/osm/store-coverage.mjs [--csv PATH]
// Offline audit of district POIs and game/research/businesses-*.json. A POI
// identifies a tenant. The ID of its containing building is never its identity.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readDistrictData } from './district-data.mjs';
import { reviewCSV } from './facade-coverage.mjs';
import { SIGNED_KIND } from './poi-kinds.mjs';
import { brandStyle, setRESEARCHBRANDS } from '../../game/src/world-shared.js';
import { reviewBrands } from '../../game/src/brand-review.js';
import { fuelStationRow } from '../../game/src/fuel-look.js';
import { pointInPolygon, distPointSeg } from '../../game/src/util.js';

const game = new URL('../../game/', import.meta.url);
const read = name => JSON.parse(fs.readFileSync(new URL('research/' + name + '.json', game), 'utf8'));
const osmURL = id => id ? 'https://www.openstreetmap.org/' + id : '';
const typed = id => /^(node|way|relation)\/\d+$/.test(id) ? id : '';
const normalize = text => (text || '').normalize('NFD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]/gu, '');
const sameLabel = (a, b) => [a.name, a.brand].map(normalize).some(n => n && [b.name, b.brand].map(normalize).includes(n));
const count = (rows, fn) => rows.filter(fn).length;
const histogram = (rows, key) => {
    const out = {};
    for (const r of rows) out[r[key]] = (out[r[key]] || 0) + 1;
    return out;
};

function dossierId(r) {
    if (r.osmType) return typed(r.osmType + '/' + r.osm);
    const type = { n: 'node', w: 'way', r: 'relation' }[r.osm?.[0]];
    return type ? typed(type + '/' + r.osm.slice(1)) : '';
}

// Mirror the initial unit-sign gates in world-roofads-fuel and world-facade-detail.
// Actual spans, overlapping signs, replaced buildings and street fronts require
// the built world. A nearby footprint is a search candidate, never a tenant link.
function signGate(p, buildings) {
    if (!SIGNED_KIND.test(p.kind)) return p.kind === 'fuel' ? 'fuel system' : 'outside unit-sign kinds';
    if (p.sub === 'atm') return 'ATM excluded';
    const text = p.brand || p.name;
    if (!text) return 'missing label';
    if (/\betaj(ul)?\s*[1-9]/i.test(text)) return 'upper floor excluded';
    const eligible = b => b.h >= 3 && b.min <= .5;
    if (p.index >= 0) {
        const b = buildings[p.index];
        return !b ? 'invalid building link' : eligible(b) ? 'linked candidate' : 'packed height guard';
    }
    const near = (x, z, radius) => buildings.some(b => {
        if (!eligible(b) || !b.ring || (Math.abs(x - b.cx) > radius + b.halfWidth || Math.abs(z - b.cz) > radius + b.halfDepth)) return false;
        return pointInPolygon(x, z, b.ring) || b.ring.some(([a, c], i) => distPointSeg(x, z, a, c, ...b.ring.at(i - 1)).d < radius);
    });
    if (p.anchor && near(p.anchor[0], p.anchor[1], 3)) return 'anchor candidate';
    return near(p.x, p.z, p.brand || brandStyle(p.name) || p.kind === 'pharmacy' ? 30 : 16)
        ? 'nearby candidate' : 'no nearby eligible footprint';
}

function poiRows(data, key) {
    const proj = data.proj;
    if (proj.compress) throw Error('Expected an uncompressed projection in ' + key);
    const buildings = data.buildings.map((b, i) => {
        const ring = data.buildingFootprints[i], xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
        const [h, min] = data.buildingDimensions?.[i] || [b[1] / 10, b[2] / 10];
        return { ring, h, min, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, halfWidth: (x1 - x0) / 2, halfDepth: (z1 - z0) / 2 };
    });
    setRESEARCHBRANDS(reviewBrands(key, data.brands || {}));
    return data.pois.map(([kind, px, pz, name, brand, sub, index], i) => {
        const p = {
            key, i, id: typed(data.poiSources?.[i]), kind: data.poiKinds[kind], sub: data.strings[sub] || '',
            name: data.strings[name] || '', brand: data.strings[brand] || '', x: px / data.q, z: pz / data.q,
            index, building: data.buildingIds[index], anchor: data.poiSignAnchors?.[i],
        };
        p.lat = proj.lat0 - p.z / (proj.mPerLat * proj.scale);
        p.lon = proj.lon0 + p.x / (proj.mPerLon * proj.scale);
        const seen = p.kind === 'fuel' && p.building ? fuelStationRow(key, p.building)?.text : '';
        p.mapLabel = seen || p.name || p.brand || p.kind;
        p.gate = signGate(p, buildings);
        return p;
    });
}

function evidence(key, p, r, dossier, possible = '') {
    const id = p ? p.id : typed(r.osm);
    const d = id && dossier.get(id);
    const address = r?.address || d?.address || [d?.addr_street, d?.addr_housenumber].filter(Boolean).join(' ');
    return {
        district: key, poi_index: p?.i, osm_id: id, osm_url: osmURL(id),
        match: p && r ? 'exact district and OSM ID' : p ? id ? 'pack only' : 'pack ID absent' : id ? 'research without exact pack ID' : 'research without OSM ID',
        name: p?.name, brand: p?.brand, kind: p?.kind, sub: p?.sub, map_label: p?.mapLabel,
        lat: (p?.lat ?? r?.lat)?.toFixed(7), lon: (p?.lon ?? r?.lon)?.toFixed(7),
        building_id: p?.building, sign_anchor: p?.anchor ? 'yes' : '', unit_sign_gate: p?.gate || 'no exact POI comparison',
        research_name: r?.name, research_brand: r?.brand, research_category: r?.category, address,
        street: r?.street || d?.street, dossier_kind: d?.kind, research_lat: r?.lat, research_lon: r?.lon,
        label_check: p && r ? sameLabel(p, r) ? 'name or brand agrees' : 'review mismatch' : '',
        historical_game_field: r?.game, possible_idless_poi_index: possible,
        source: r?.source, confidence: r?.confidence, sign_basis: r?.sign?.basis,
        verification: r?.verified?.source, website: d?.website, notes: r?.notes,
    };
}

function summary(rows) {
    const mapped = rows.filter(r => r.poi_index != null), shops = mapped.filter(r => r.kind === 'shop');
    const unit = mapped.filter(r => SIGNED_KIND.test(r.kind));
    const exact = mapped.filter(r => r.label_check), research = rows.filter(r => r.research_category);
    const inventory = list => ({
        rows: list.length, with_osm_id: count(list, r => r.osm_id), exact_research_match: count(list, r => r.label_check),
        missing_name_and_brand: count(list, r => !r.name && !r.brand), brand_only: count(list, r => !r.name && r.brand),
        unit_sign_gate: histogram(list, 'unit_sign_gate'),
    });
    return {
        pois: mapped.length, kinds: histogram(mapped, 'kind'), with_osm_id: count(mapped, r => r.osm_id),
        unique_packed_ids: new Set(mapped.map(r => r.osm_id).filter(Boolean)).size,
        shop: inventory(shops), unit_sign_kinds: inventory(unit),
        research_rows: research.length, research_no_osm_id: count(research, r => !r.osm_id),
        exact_research_matches: exact.length, label_mismatches: count(exact, r => r.label_check === 'review mismatch'),
        exact_previously_marked_missing: count(exact, r => r.historical_game_field === 'missing'),
        unmatched_research: research.length - exact.length,
        possible_idless_matches: count(rows, r => r.possible_idless_poi_index !== ''),
    };
}

export function auditStores() {
    const rows = [], districts = {};
    for (const file of fs.readdirSync(new URL('data/', game)).filter(f => /^(bucharest|seattle)-.+\.bin\.gz$/.test(f)).sort()) {
        const key = file.replace('.bin.gz', ''), data = readDistrictData(new URL('data/' + file, game));
        const pois = poiRows(data, key), research = read('businesses-' + key);
        const dossier = new Map(read(key).businesses.map(d => [dossierId(d), d]));
        const byId = new Map(research.filter(r => typed(r.osm)).map(r => [r.osm, r]));
        const ids = new Set(pois.map(p => p.id).filter(Boolean));
        const district = pois.map(p => evidence(key, p, byId.get(p.id), dossier));
        for (const r of research) {
            if (ids.has(r.osm)) continue;
            // A near-identical label and coordinate can guide a human review of
            // older rows. Never transfer an identity, address or sign this way.
            const proj = data.proj;
            const x = (r.lon - proj.lon0) * proj.mPerLon * proj.scale, z = (proj.lat0 - r.lat) * proj.mPerLat * proj.scale;
            const leads = pois.filter(p => !p.id && Math.hypot(p.x - x, p.z - z) <= .1 && sameLabel(p, r));
            district.push(evidence(key, null, r, dossier, leads.map(p => p.i).join(' | ')));
        }
        rows.push(...district);
        districts[key] = { pois: pois.length, shops: count(pois, p => p.kind === 'shop'),
            research: research.length, exact: count(pois, p => byId.has(p.id)) };
    }
    setRESEARCHBRANDS({});
    return { rows, report: {
        attribution: '© OpenStreetMap contributors, ODbL',
        basis: 'Per district and typed POI ID. Shop includes services. Sign gates are candidates only. Research without an exact ID match is unresolved, not necessarily absent. Possible leads share a normalized label and lie within 0.1 m.',
        all: summary(rows), bucharest: summary(rows.filter(r => r.district.startsWith('bucharest-'))),
        seattle: summary(rows.filter(r => r.district.startsWith('seattle-'))), districts,
    } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const args = process.argv.slice(2);
    if (args.length && (args.length !== 2 || args[0] !== '--csv')) throw Error('Usage: node tools/osm/store-coverage.mjs [--csv PATH]');
    const { rows, report } = auditStores();
    if (args.length) fs.writeFileSync(args[1], reviewCSV(rows));
    console.log(JSON.stringify(report, null, 2));
}
