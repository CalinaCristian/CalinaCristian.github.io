#!/usr/bin/env node
// ============================================================================
//  Far context of a visit (spec 15, "Far context"): what a high viewpoint sees beyond the visit's own OSM extract.
//  OSM (Overpass) → game/data/spots/<scene>-far.json.gz: building outlines with their tagged height, the main roads,
//  railways, water and green areas between the visit's extract and `--radius` metres from its origin, in the visit's
//  own frame (x east, z south, metres from the scene origin, same projection as build-data.mjs).
//
//  usage:  node game/src/spots/tools/fetch-far-context.mjs --scene=arcul-de-triumf [--radius=3000] [--raw=<file>]
//  For the three central Bucharest skylines use --buildings=<combined Overpass JSON>
//  and --radius=1500 --near=900 --min=180. Request building ways and multipolygon
//  building relations with out geom in (44.412,26.066,44.451,26.117).
//
//  Nothing here is drawn up close: far-context.js builds one low-detail layer from it. Kept out: every building the
//  visit already has (by id, and everything inside the box of its own buildings), buildings under `--min` m² beyond
//  `--near` metres (too small to see). Heights: OSM `height` / `building:levels` (3.1 m a level + 1 m); a building
//  with neither gets no height here (the runtime gives it a storey count by footprint: an estimate).
//  `--raw` reads / writes the Overpass answers (`<file>` and `<file>-relations.json`; scratch, outside git) so a rebuild does not ask again.
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { buildingColour } from '../../building-colours.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const arg = (k, d) => { const a = process.argv.find((q) => q.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const scene = arg('scene'), R = +arg('radius', 3000), NEAR = +arg('near', 1400), MIN = +arg('min', 90), raw = arg('raw', null);
if (!scene) { console.error('usage: fetch-far-context.mjs --scene=<id> [--radius=3000]'); process.exit(2); }
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/data/spots', scene + '.json'), 'utf8'));
const { lat: LAT, lon: LON } = data.origin, { mLat, mLon } = data.projection;
const X = (lon) => (lon - LON) * mLon, Z = (lat) => -(lat - LAT) * mLat;
const bbox = [LAT - R / mLat, LON - R / mLon, LAT + R / mLat, LON + R / mLon].map((v) => v.toFixed(6)).join(',');
// (ways with `out tags geom`: no node ids; relations need their members, so they are asked for apart with `out geom`)
const QUERY = `[out:json][timeout:170];(way["building"](${bbox});` +
    `way["highway"~"^(motorway|trunk|primary|secondary|tertiary)(_link)?$"](${bbox});way["railway"="rail"](${bbox});` +
    `way["natural"~"^(water|wood)$"](${bbox});way["leisure"~"^(park|garden|pitch|stadium)$"](${bbox});` +
    `way["landuse"~"^(forest|grass|cemetery|meadow)$"](${bbox}););out tags geom;`;
const RELATIONS = `[out:json][timeout:170];(relation["building"]["type"="multipolygon"](${bbox});relation["natural"="water"](${bbox});relation["leisure"="park"](${bbox}););out geom;`;
const ENDPOINTS = ['https://overpass.kumi.systems/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
function overpass(query, raw) {
    if (raw && fs.existsSync(raw)) return JSON.parse(fs.readFileSync(raw, 'utf8'));
    let last = null;
    for (const url of ENDPOINTS) { // (curl: it follows the machine's proxy settings, node's fetch does not everywhere)
        try { const out = execFileSync('curl', ['-sS', '--fail', '-m', '240', '--data-urlencode', 'data=' + query, url], { maxBuffer: 1 << 30 }); const j = JSON.parse(out.toString('utf8')); if (raw) fs.writeFileSync(raw, out); return j; }
        catch (e) { last = e; console.warn('overpass', url, String(e.message).split('\n')[0]); }
    }
    throw last;
}
const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const ring = (g) => g.map((p) => [X(p.lon), Z(p.lat)]);
const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return Math.abs(a) / 2; };
const centre = (p) => p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]);
/** Douglas-Peucker on an open line / closed ring, tolerance in metres */
function simplify(pts, tol) {
    if (pts.length < 5) return pts; const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
    while (st.length) { const [a, b] = st.pop(); let m = -1, md = tol; const [ax, az] = pts[a], [bx, bz] = pts[b], L = Math.hypot(bx - ax, bz - az) || 1;
        for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - ax) * (bz - az) - (pts[i][1] - az) * (bx - ax)) / L; if (d > md) { md = d; m = i; } }
        if (m > 0) { keep[m] = 1; st.push([a, m], [m, b]); } }
    return pts.filter((_, i) => keep[i]);
}
/** a closed ring (first point not repeated): split at the point farthest from the first, simplify both halves */
function simplifyRing(p, tol) { let m = 1, md = 0; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]); if (d > md) { md = d; m = i; } } return [...simplify(p.slice(0, m + 1), tol).slice(0, -1), ...simplify([...p.slice(m), p[0]], tol).slice(0, -1)]; }
/** the outer member ways of a multipolygon relation, joined end to end into closed rings (open chains are returned as they are) */
function joinRings(parts) {
    const key = (p) => p.lat.toFixed(7) + ',' + p.lon.toFixed(7), closed = (g) => g.length > 3 && key(g[0]) === key(g.at(-1)), out = parts.filter(closed); let open = parts.filter((g) => !closed(g)).map((g) => g.slice());
    while (open.length) { let cur = open.shift(), grew = true;
        while (grew && !closed(cur)) { grew = false; for (let i = 0; i < open.length; i++) { const g = open[i];
                if (key(g[0]) === key(cur.at(-1))) cur = cur.concat(g.slice(1)); else if (key(g.at(-1)) === key(cur.at(-1))) cur = cur.concat(g.slice(0, -1).reverse()); else continue;
                open.splice(i, 1); grew = true; break; } }
        out.push(cur); }
    return out;
}
const q1 = (p) => p.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]);

const buildings = arg('buildings', null);
const json = buildings ? JSON.parse(fs.readFileSync(buildings, 'utf8')) : overpass(QUERY, raw);
if (json.remark || !json.elements.length) throw Error(json.remark || 'Missing Overpass elements');
if (!buildings) json.elements = [...json.elements.filter((e) => e.type === 'way'), ...overpass(RELATIONS, raw && raw.replace(/(\.json)?$/, '-relations.json')).elements];
const have = new Set(data.buildings.map((b) => b.id));
const memberWays = new Set(json.elements.filter(e => e.type === 'relation' && e.tags?.building)
    .flatMap(e => (e.members || []).filter(m => m.role === 'outer').map(m => 'w' + m.ref)));
let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity;
for (const b of data.buildings) for (const [x, z] of b.poly) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); }
const inNear = (c) => c[0] > bx0 && c[0] < bx1 && c[1] > bz0 && c[1] < bz1;
const out = { schema: 1, scene, radius: R, near: { x0: +bx0.toFixed(1), x1: +bx1.toFixed(1), z0: +bz0.toFixed(1), z1: +bz1.toFixed(1) }, buildings: [], roads: [], rails: [], water: [], green: [], named: [] };
const stats = { elements: json.elements.length, small: 0, inside: 0 };
for (const e of json.elements) {
    const t = e.tags || {}, id = (e.type === 'way' ? 'w' : 'r') + e.id;
    if (buildings && (!t.building || memberWays.has(id) || /^(roof|canopy|construction|ruins|demolished)$/.test(t.building))) continue;
    const outer = e.type === 'way' ? (e.geometry ? [e.geometry] : []) : joinRings((e.members || []).filter((m) => m.role === 'outer' && m.geometry).map((m) => m.geometry));
    if (t.building) {
        if (have.has(id) || t.building === 'no' || t.location === 'underground') continue;
        for (const g of outer) { if (g.length < 4) continue; let p = ring(g); if (Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < .05) p = p.slice(0, -1); else if (e.type !== 'way') continue;
            const c = centre(p), d = Math.hypot(c[0], c[1]), a = area(p); if (d > R) continue; if (inNear(c)) { stats.inside++; continue; } if (a < 25 || (d > NEAR && a < MIN)) { stats.small++; continue; }
            if (buildings && (a < 90 || p.some(inNear))) continue;
            p = simplifyRing(p, d > NEAR ? 1.5 : .6); if (p.length < 3) continue;
            const h = num(t.height), lv = num(t['building:levels']), rec = { id, p: q1(p) }; if (h) rec.h = +h.toFixed(1); else if (lv) rec.l = lv; if (t.name && a > 1500) rec.n = t.name;
            const wall = buildingColour(t, 'building'), roof = buildingColour(t, 'roof');
            if (wall) rec.c = wall;
            if (roof) rec.rc = roof;
            out.buildings.push(rec); if (t.name && (a > 4000 || (h || 0) > 40)) out.named.push({ id, name: t.name, x: +c[0].toFixed(0), z: +c[1].toFixed(0), h: h || null }); }
        continue;
    }
    if (t.highway || t.railway) { if (e.type !== 'way' || !e.geometry || t.tunnel === 'yes') continue; const p = simplify(ring(e.geometry), 1.2); if (!p.some(([x, z]) => Math.hypot(x, z) < R)) continue;
        if (t.railway) out.rails.push({ id, p: q1(p) }); else out.roads.push({ id, p: q1(p), k: t.highway.replace('_link', ''), ...(num(t.lanes) ? { ln: num(t.lanes) } : {}), ...(t.oneway === 'yes' ? { o: 1 } : {}), ...(t.name ? { n: t.name } : {}) }); continue; }
    const kind = t.natural === 'water' ? 'water' : 'green';
    for (const g of outer) { if (g.length < 4) continue; const p0 = ring(g); if (Math.hypot(p0[0][0] - p0.at(-1)[0], p0[0][1] - p0.at(-1)[1]) > .05) continue; // (a ring the answer does not close: left out)
        if (area(p0) < 400) continue; const p = simplifyRing(p0.slice(0, -1), 2); if (p.length < 3 || !p.some(([x, z]) => Math.hypot(x, z) < R)) continue;
        out[kind].push({ id, p: q1(p), ...(t.name ? { n: t.name } : {}), ...(kind === 'green' ? { k: t.leisure || t.landuse || t.natural } : {}) }); }
}
out.source = { api: 'Overpass API (OpenStreetMap)', fetched: new Date().toISOString().slice(0, 10), bbox, attribution: '© OpenStreetMap contributors (ODbL 1.0)' };
if (buildings) {
    out.source.bbox = arg('bbox', '44.412,26.066,44.451,26.117');
    out.source.fetched = json.osm3s.timestamp_osm_base.slice(0, 10);
}
const file = path.join(ROOT, 'game/data/spots', scene + '-far.json.gz');
fs.writeFileSync(file, zlib.gzipSync(JSON.stringify(out), { level: 9 }));
console.log(JSON.stringify({ ...stats, buildings: out.buildings.length, roads: out.roads.length, rails: out.rails.length, water: out.water.length, green: out.green.length, named: out.named.length, bytes: fs.statSync(file).size, file: path.relative(ROOT, file) }));
