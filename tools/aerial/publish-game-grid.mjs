#!/usr/bin/env node
// Publish one captured game grid (capture-game-grid.cjs + validate-game-grid.py output) as the district's current
// tile set of the overview's aerial comparison: replaces game/overview/comparison-data/<district>/ in place.
//   node tools/aerial/publish-game-grid.mjs --out=<capture dir> --district=<id> --label="<name>"
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const args = Object.fromEntries(process.argv.slice(2).map(s => { const i = s.indexOf('='); return [s.slice(2, i), s.slice(i + 1)]; }));
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.resolve(args.out || ''), district = args.district, label = args.label;
const destRoot = path.resolve(args.dest || path.join(repo, 'game/overview/comparison-data'));
if (!district || !label || !fs.existsSync(path.join(out, 'manifest.json'))) throw new Error('usage: --out=<capture dir> --district=<id> --label=<name> [--dest=<comparison-data dir>]');
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const source = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json')));
const report = source.capture || {};
if (report.pageErrors?.length || report.consoleErrors?.length) throw new Error('capture recorded page or console errors');
if (!/^[0-9a-f]{40}$/.test(source.gameSourceCommit || '')) throw new Error('capture has no source commit');
const KEEP = ['id', 'label', 'row', 'column', 'lat', 'lon', 'x', 'z', 'h', 'size', 'fov', 'heading', 'pitch', 'scope', 'boundsWgs84', 'cameraY',
    'season', 'weather', 'time', 'capturedAt', 'image', 'thumbnail', 'sha256', 'width', 'height', 'dataset'];
const dest = path.join(destRoot, district);
fs.rmSync(dest, { recursive: true, force: true });
for (const dir of ['images', 'thumbs']) fs.mkdirSync(path.join(dest, dir), { recursive: true });
const items = source.items.map(item => {
    for (const key of ['image', 'thumbnail']) {
        if (!/^(images|thumbs)\/[a-z0-9-]+\.jpg$/.test(item[key] || '')) throw new Error(`${item.id}: unexpected ${key} path`);
        fs.copyFileSync(path.join(out, item[key]), path.join(dest, item[key]));
    }
    if (sha(path.join(dest, item.image)) !== item.sha256) throw new Error(`${item.id}: image does not match its recorded hash`);
    return { ...Object.fromEntries(KEEP.filter(k => k in item).map(k => [k, item[k]])), gameSourceCommit: source.gameSourceCommit, captureType: 'game-topdown', traffic: !!item.traffic?.visible };
});
const note = `Top-down game tiles of the whole district, all captured from ${source.gameSourceCommit.slice(0, 8)} on ${source.generatedAt.slice(0, 10)}: summer, clear day, high quality, moving traffic hidden.`;
const manifest = {
    schemaVersion: 1, title: `${label} · game beside aerial imagery`, generatedAt: source.generatedAt, gameSourceCommit: source.gameSourceCommit,
    defaultTile: source.defaultTile, tileMetres: source.tileMetres, orientation: 'north-up', atlasScopeCounts: source.atlasScopeCounts,
    locations: source.locations, description: note, collectionNotes: { atlas: note },
    coverageNote: `${source.coverage} Boundary cells also contain land outside the ring.`,
    reviewNote: 'The tiles show the game next to reality; they are not a claim of exact visual parity.',
    aerial: {
        provider: 'Esri World Imagery', endpoint: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export',
        attribution: 'Esri, Maxar, Earthstar Geographics, and the GIS User Community', acquisitionDate: null,
        delivery: 'Live image request; no aerial reference imagery is stored in this repository.',
        extent: `${source.tileMetres} m ground square centred at each listed WGS84 coordinate; EPSG:3857 with latitude scale correction.`,
    },
    items,
};
fs.writeFileSync(path.join(dest, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
const catalogFile = path.join(destRoot, 'catalog.json');
const catalog = fs.existsSync(catalogFile) ? JSON.parse(fs.readFileSync(catalogFile)) : { schemaVersion: 1, locations: [] };
const entry = { id: district, label, manifest: `${district}/manifest.json` }, at = catalog.locations.findIndex(l => l.id === district);
if (at < 0) catalog.locations.push(entry); else catalog.locations[at] = entry;
fs.writeFileSync(catalogFile, JSON.stringify(catalog, null, 1) + '\n');
console.log(`${district}: ${items.length} tiles from ${source.gameSourceCommit.slice(0, 8)} → ${path.relative(repo, dest)}`);
