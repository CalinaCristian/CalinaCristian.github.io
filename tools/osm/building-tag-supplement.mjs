#!/usr/bin/env node
// Offline rebuild: node tools/osm/building-tag-supplement.mjs
// To refresh, run --query in Overpass, save the unmodified JSON outside
// the repo, then run with --input <path>. The game never contacts Overpass.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { CITIES } from '../../game/src/cities.js';
import { buildingColour } from '../../game/src/building-colours.js';
import { readDistrictData } from './district-data.mjs';

const game = new URL('../../game/', import.meta.url);
export const evidenceURL = new URL('research/osm-building-tags.json', game);
export const outputURL = new URL('src/building-tag-supplement.js', game);
const boxes = [
    [44.414,26.039,44.488,26.134], [44.548,26.059,44.578,26.089],
    [47.431,-122.316,47.464,-122.283], [47.608,-122.214,47.626,-122.176],
];
const selector = 'wr[~"^(building|building:part)$"~"."][~"(^|:)(colour|color|material|cladding|facade|covering)(:.*)?$"~"."]';
export const query = '[out:json][timeout:60];(' + boxes.map(box => selector + '(' + box.join(',') + ');').join('') + ');out bb;';
const allowed = /^(?:material|(?:building|building:facade|facade|roof|building:roof):(?:colour|color|material))$/;

export function readPacks() {
    const packs = {};
    for (const [city, config] of Object.entries(CITIES)) {
        for (const district of Object.keys(config.districts).sort()) {
            const key = city + '-' + district;
            const pack = readDistrictData(new URL('data/' + key + '.bin.gz', game));
            if (pack.city !== city || pack.district.id !== district || pack.proj.compress) throw Error('Unexpected pack ' + key);
            packs[key] = pack;
        }
    }
    return packs;
}

// Keep only bounded buildings found by their full way/relation identity.
// Do not retain unrelated addresses, user metadata, names or other tags.
export function extract(raw, packs) {
    if (raw.remark || !raw.osm3s?.timestamp_osm_base || !raw.elements?.length) throw Error('Incomplete Overpass response');
    const ids = new Set(Object.values(packs).flatMap(p => p.buildingIds));
    const entries = {};
    for (const { type, id, bounds, tags } of raw.elements) {
        if (!['way', 'relation'].includes(type) || !(tags?.building || tags?.['building:part'])) continue;
        const key = type[0] + id;
        if (!ids.has(key)) continue;
        const rawTags = Object.fromEntries(Object.entries(tags).filter(([k,v]) => allowed.test(k) && typeof v === 'string' && v.trim()));
        if (!Object.keys(rawTags).length) continue;
        const box = [bounds.minlat, bounds.minlon, bounds.maxlat, bounds.maxlon];
        if (!box.every(Number.isFinite) || entries[key]) throw Error('Invalid OSM record ' + key);
        entries[key] = [box, rawTags];
    }
    return {
        source:'https://overpass-api.de/api/interpreter', timestamp_osm_base:raw.osm3s.timestamp_osm_base,
        attribution:'© OpenStreetMap contributors, ODbL 1.0. https://www.openstreetmap.org/copyright',
        query, format:'w=way, r=relation. Each entry contains [south,west,north,east] and literal OSM tags. Material alone does not specify facade colour.',
        entries,
    };
}

// Compare all four edges of the source bounds against the packed outer
// rings, including multiple outers with the same relation ID. A translation
// or a replacement of similar size cannot pass the check on identity alone.
export function sameBounds(pack, indices, expected) {
    const p = pack.proj;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const index of indices) for (const [x,z] of pack.buildingFootprints[index]) {
        x0 = Math.min(x0,x); x1 = Math.max(x1,x);
        z0 = Math.min(z0,z); z1 = Math.max(z1,z);
    }
    const lat = p.mPerLat * p.scale, lon = p.mPerLon * p.scale;
    const [s,w,n,e] = expected;
    return Math.max(Math.abs((p.lat0-s)*lat-z1), Math.abs((w-p.lon0)*lon-x0),
        Math.abs((p.lat0-n)*lat-z0), Math.abs((e-p.lon0)*lon-x1)) <= 1;
}

function retained(pack, index, key) {
    const source = pack.buildingSourceTags?.[pack.buildingIds[index]];
    const raw = pack.buildingRoofProfiles?.[index]?.originalOSM;
    // Both spellings are the same field. Packed materials retain the first
    // listed value, whereas colour swatches may just be estimates.
    if (key === 'building:material' && pack.strings[pack.buildingInfo[index*5+3]]) return true;
    const aliases = [key.replace(/:color$/, ':colour'), key.replace(/:colour$/, ':color')];
    return aliases.some(k => source?.[k] != null || raw?.[k] != null);
}

export function supplement(packs, evidence) {
    const records = {}, rejected = [], byCity = {};
    for (const [district, pack] of Object.entries(packs)) {
        const additions = records[district] = {};
        const groups = new Map();
        for (const [index,id] of pack.buildingIds.entries()) if (evidence.entries[id]) {
            if (!groups.has(id)) groups.set(id, []);
            groups.get(id).push(index);
        }
        const stats = byCity[pack.city] ??= {};
        for (const id of [...groups.keys()].sort()) {
            const indices = groups.get(id), [box,tags] = evidence.entries[id];
            if (!sameBounds(pack, indices, box)) { rejected.push(district + '/' + id); continue; }
            const mark = field => (stats[field] ??= new Set()).add(id);
            const add = {};
            for (const [key,value] of Object.entries(tags)) {
                if (!allowed.test(key)) throw Error('Unexpected tag ' + key);
                mark(key);
                if (!indices.some(i => retained(pack, i, key))) add[key] = value;
            }
            if (!Object.keys(add).length) continue;
            additions[id] = add;
            mark('supplemented');
            for (const [surface,column] of [['building',7],['roof',8]]) {
                if (!add[surface + ':colour'] && !add[surface + ':color']) continue;
                const swatch = buildingColour(add, surface);
                const status = !swatch ? 'unresolved' : indices.every(i => pack.strings[pack.buildings[i][column]] === swatch) ? 'same' : 'different or missing';
                mark(surface + ' ' + status);
            }
        }
    }
    const counts = {};
    for (const [city,stats] of Object.entries(byCity)) counts[city] = Object.fromEntries(Object.entries(stats).map(([k,v]) => [k,v.size]));
    return { records, counts, rejected };
}

function rowJSON(records) {
    if (!Object.keys(records).length) return '{}';
    return '{\n' + Object.entries(records).map(([id,tags]) => '  "' + id + '":' + JSON.stringify(tags)).join(',\n') + '\n}';
}
export function render(records) {
    const body = Object.entries(records).map(([key,rows]) => JSON.stringify(key) + ':' + rowJSON(rows)).join(',\n');
    return '// Generated by tools/osm/building-tag-supplement.mjs from game/research/osm-building-tags.json.\n' +
        '// © OpenStreetMap contributors, ODbL 1.0. https://www.openstreetmap.org/copyright\n' +
        'export const BUILDING_TAG_SUPPLEMENT = {\n' + body + '\n};\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const {values} = parseArgs({options:{ query:{type:'boolean'}, input:{type:'string'} }});
    if (values.query) console.log(query);
    else {
        const packs = readPacks();
        const evidence = values.input ? extract(JSON.parse(fs.readFileSync(values.input,'utf8')),packs)
            : JSON.parse(fs.readFileSync(evidenceURL,'utf8'));
        const {records, counts, rejected} = supplement(packs, evidence);
        if (values.input) {
            const { entries, ...header } = evidence;
            fs.writeFileSync(evidenceURL, JSON.stringify(header,null,2).slice(0,-2) + ',\n  "entries":' + rowJSON(entries) + '\n}\n');
        }
        fs.writeFileSync(outputURL, render(records));
        console.log(JSON.stringify({counts,rejected},null,2));
    }
}
