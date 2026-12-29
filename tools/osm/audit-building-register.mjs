// Offline AMCCRS address audit. Accept only unique, exact postal identities
// and the simple S+P+nE form used by the reviewed entries. Never copy the
// city export, people, remarks or administrative classifications into assets.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readDistrictData } from './district-data.mjs';
import { REGISTER_REVIEW } from '../../game/src/building-review-register.js';
import { LANDMARKS } from '../../game/src/landmarks.js';

const districts = ['grozavesti', 'unirii', 'romana', 'otopeni', 'pipera', 'floreasca'];
const normalize = text => String(text ?? '').trim().toUpperCase().normalize('NFD')
    .replace(/\p{Diacritic}/gu, '').replace(/\s+/g, ' ');
export function address(street, number) {
    const s = normalize(street), n = normalize(number);
    return s && n ? s + '|' + n : null;
}
export function storeys(regime) {
    const match = /^S\+P\+([1-9])E$/.exec(normalize(regime));
    return match ? 1 + Number(match[1]) : null;
}

export function auditRegister(exported) {
    const registry = new Map(), owners = new Map(), sources = new Map();
    const landmarks = new Set(LANDMARKS.flatMap(site => site.sourceIds || []));
    for (const row of exported) {
        const { adresa, nr, nrcrt, regimuldeinaltime, anulconstruirii } = row.value ?? row;
        const k = address(adresa, nr);
        if (!k) continue;
        if (!registry.has(k)) registry.set(k, []);
        registry.get(k).push({ row: Number(nrcrt), levels: storeys(regimuldeinaltime), year: String(anulconstruirii) });
    }
    for (const district of districts) {
        const key = 'bucharest-' + district;
        const data = JSON.parse(fs.readFileSync(new URL('../../game/research/' + key + '.json', import.meta.url)));
        const list = data.buildings.filter(b => address(b.addr_street, b.addr_housenumber));
        sources.set(key, list);
        for (const b of list) {
            const k = address(b.addr_street, b.addr_housenumber);
            if (!owners.has(k)) owners.set(k, new Set());
            owners.get(k).add(b.osm);
        }
    }
    const stats = {}, candidates = [];
    for (const [key, list] of sources) {
        const s = stats[key] = { addressed: list.length, exact: 0, ambiguous: 0, absent: 0, split: 0, protected: 0, complex: 0, special: 0, accepted: 0 };
        if (!list.some(b => registry.has(address(b.addr_street, b.addr_housenumber)))) continue;
        const d = readDistrictData(new URL('../../game/data/' + key + '.bin.gz', import.meta.url));
        const assembly = new Set(Object.entries(d.buildingAssemblies).flatMap(([id, a]) => [+id, ...a.parts]));
        for (const b of list) {
            const k = address(b.addr_street, b.addr_housenumber), group = registry.get(k);
            if (!group) continue;
            s.exact++;
            if (owners.get(k).size !== 1 || group.length !== 1) { s.ambiguous++; continue; }
            const { row, levels, year } = group[0], id = b.osm, i = d.buildingIds.indexOf(id);
            if (i < 0) { s.absent++; continue; }
            if (d.buildingIds.lastIndexOf(id) !== i) { s.split++; continue; }
            const profile = d.buildingRoofProfiles[i], raw = d.buildings[i];
            if (b.height || b.building_levels || raw[6] || d.buildingInfo[i * 5 + 4] === 0 ||
                profile?.heightSource !== 'style estimate' || Object.keys(profile.raw || {}).length) { s.protected++; continue; }
            if (!levels) { s.complex++; continue; }
            if (!/^\d+$/.test(normalize(b.addr_housenumber)) || (b.start_date && String(b.start_date) !== year) ||
                !['yes', 'apartments', 'house'].includes(b.building) || b.amenity || b.footprint_m2 >= 1000 ||
                !['eclectic', 'house'].includes(d.styles[raw[0]]) || raw[2] || (raw[5] & 1) || assembly.has(i) ||
                d.buildingCanopies?.[i] || d.buildingPassages?.[i] || d.buildingHoleFootprints?.[i] ||
                d.buildingSourceSkips?.[i] || landmarks.has(id)) { s.special++; continue; }
            const h = +(levels * 3.2 * profile.totalM / profile.eavesM).toFixed(1);
            const entry = REGISTER_REVIEW[key]?.[id];
            const agrees = entry?.registerRow === row && entry?.h === h && entry?.levels === levels;
            candidates.push({ key, id, row, levels, h, agrees });
            s.accepted++;
        }
    }
    return { stats, candidates };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    if (!process.argv[2]) throw Error('Supply a path to the AMCCRS table export or the redacted evidence JSON.');
    const result = auditRegister(JSON.parse(fs.readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, '')));
    console.table(result.stats);
    console.table(result.candidates);
    const current = Object.values(REGISTER_REVIEW).reduce((n, rows) => n + Object.keys(rows).length, 0);
    if (result.candidates.some(row => !row.agrees) || result.candidates.length !== current) process.exitCode = 1;
}
