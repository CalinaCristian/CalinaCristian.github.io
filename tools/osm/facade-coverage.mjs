#!/usr/bin/env node
// node tools/osm/facade-coverage.mjs [--city bucharest|seattle] [--csv PATH]
// Offline source inventory, not a prediction of the final rendered colour.
// A single OSM identity can have several outer rings and appear in multiple packs.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { readDistrictData } from './district-data.mjs';
import { CITIES } from '../../game/src/cities.js';
import { BUCHAREST_FACADES } from '../../game/src/bucharest-facades.js';
import { BUILDING_REVIEW } from '../../game/src/building-review.js';
import { LOOK_REVIEW } from '../../game/src/building-review-look.js';
import { applySourceColours, buildingColour } from '../../game/src/building-colours.js';
import { BUILDING_TAG_SUPPLEMENT } from '../../game/src/building-tag-supplement.js';
import { wallSurveys } from './wall-survey.mjs';
import { reviewedCanopy } from '../../game/src/seatac-canopies.js';

const game = new URL('../../game/', import.meta.url);
const unique = values => [...new Set(values.filter(v => v != null && v !== ''))].join(' | ');
const count = (rows, field) => rows.filter(r => r[field]).length;
const histogram = (rows, field) => {
    const counts = {};
    for (const row of rows) {
        const key = row[field] || 'none';
        counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
};

// Outer-ring centroid for locating the object, not an entrance or a surveyed point.
function location(ring, proj) {
    if (proj.compress || !ring?.length) throw Error('Expected a precise ring and uncompressed district projection');
    let area2 = 0, x = 0, z = 0;
    let [a, b] = ring.at(-1);
    for (const [c, d] of ring) {
        const cross = a * d - b * c;
        area2 += cross;
        x += (a + c) * cross;
        z += (b + d) * cross;
        a = c; b = d;
    }
    if (!area2) throw Error('Degenerate source ring');
    const lat = proj.lat0 - z / (3 * area2 * proj.mPerLat * proj.scale);
    const lon = proj.lon0 + x / (3 * area2 * proj.mPerLon * proj.scale);
    return { lat: lat.toFixed(7), lon: lon.toFixed(7), area: Math.abs(area2) / 2 };
}

// Seattle's original rows have a numeric ID and osmType. Later additions
// already carry the pack prefix. Preserve the namespace, including relations.
function seattleRecord(r) {
    const osm = /^[wr]\d+$/.test(r.osm) ? r.osm : ({ way: 'w', relation: 'r' })[r.osmType] + String(r.osm);
    if (!/^[wr]\d+$/.test(osm)) throw Error(`Invalid Seattle dossier ID ${r.osmType}/${r.osm}`);
    const tags = r.osmTags || {};
    // Curated glass, frame and crown tones describe parts of a facade. Keep
    // the component labels and exclude text notes such as rooftop lettering.
    const components = Object.entries(r.facade || {}).filter(([, c]) => /^#[0-9a-f]{6}$/i.test(c));
    return {
        osm, name: r.name || tags.name,
        building_colour: tags['building:colour'] || tags['building:color'],
        roof_colour: tags['roof:colour'] || tags['roof:color'],
        building_material: tags['building:material'], roof_material: tags['roof:material'],
        facade_hex_est: components.map(([part, colour]) => part + ' ' + colour).join(', '),
    };
}

function packRows(data, dossier) {
    const district = data.district.id;
    const key = data.city + '-' + district;
    const walls = new Map(dossier.filter(r => r.building_colour).map(r =>
        [r.osm, buildingColour({ 'building:colour': r.building_colour }, 'building')]));
    return data.buildings.map((b, i) => {
        const id = data.buildingIds[i], profile = data.buildingRoofProfiles?.[i];
        if (!/^[wr]\d+$/.test(id)) throw Error(`Missing OSM identity at ${district}:${i}`);
        const tags = { ...profile?.originalOSM, ...data.buildingSourceTags?.[id] };
        const type = data.strings[data.buildingInfo[i * 5]], levels = b[6] || '';
        // Same field precedence as applyBuildingReview, without changing the source measurements.
        const review = { ...LOOK_REVIEW[key]?.[id], ...BUILDING_REVIEW[key]?.[id] };
        const design = data.city === 'bucharest' && BUCHAREST_FACADES[district]?.[id];
        const matches = design && design.type === type && design.levels === levels;
        const reference = district + ':' + i, wall = data.strings[b[7]];
        const verified = wall && walls.get(id) === wall.toLowerCase() ? wall : '';
        const canopy = data.buildingCanopies?.[i] || (data.city === 'seattle' && reviewedCanopy(key, {
            sourceId:id, levels, heightSourceCode:data.buildingInfo[i*5+4], roofProfile:profile,
            ring:data.buildingFootprints[i], holes:data.buildingHoleFootprints?.[i] || [],
            minH:data.buildingDimensions?.[i]?.[1] ?? b[2]/10, assembly:data.buildingAssemblies?.[i],
        }, data.buildingSourceTags));
        const extra = BUILDING_TAG_SUPPLEMENT[key]?.[id], literal = {};
        applySourceColours(literal, data.buildingSourceTags?.[id], profile?.originalOSM, verified, extra);
        return {
            id, district, reference, core: !(b[5] & 32),
            wall_kind: data.buildingAircraft?.[i] ? 'aircraft' : canopy ? 'canopy' :
                data.buildingCoveredBy?.[i] != null ? 'covered outline' : 'building',
            ...location(data.buildingFootprints[i], data.proj),
            name: tags.name, type, levels, height_m: data.buildingDimensions?.[i]?.[0] ?? b[1] / 10,
            height_source: profile?.heightSource || (data.buildingAircraft?.[i] ? 'aircraft' : 'unknown'),
            pack_wall_tag: tags['building:colour'] || tags['building:color'],
            pack_roof_tag: tags['roof:colour'] || tags['roof:color'],
            pack_wall_swatch: wall, pack_roof_swatch: data.strings[b[8]],
            dossier_wall_match: verified ? reference : '',
            pack_wall_material: data.strings[data.buildingInfo[i * 5 + 3]], pack_roof_material: tags['roof:material'],
            supplement_wall_tag: extra?.['building:colour'] || extra?.['building:color'],
            supplement_roof_tag: extra?.['roof:colour'] || extra?.['roof:color'],
            supplement_wall_material: extra?.['building:material'], supplement_roof_material: extra?.['roof:material'],
            supplement_generic_material: extra?.material, supplement_match: extra ? reference : '',
            source_wall_hex: literal.sourceColour, source_roof_hex: literal.sourceRoofColour,
            review_wall: review?.colour, review_roof: review?.roofColour, review_note: review?.note,
            review_source: review.sourceType || (review.year && !review.colour ? 'assessor' : review.note ? 'visual' : ''),
            review_height_m: review.h, review_levels: review.levels,
            review_year: review.year, review_frame: review.construction, review_material: review.material,
            review_brick_stone_pct: review.brickStonePct, review_style: review.style,
            design_finish: matches ? district + '/' + design.finish : '', design_tone: matches ? design.colour : '',
        };
    });
}

// Report the strongest available evidence on the identity. Swatches alone do
// not distinguish palette guesses, material defaults and sampled aerial colours.
export function colourEvidence(row, surface) {
    if (surface === 'wall' && row.survey_wall && !row.source_wall_hex) return 'photo survey tone';
    if (row['pack_' + surface + '_tag']) return 'retained OSM tag';
    if (surface === 'wall' && row.dossier_wall_match) return 'matched district dossier tag';
    if (row['supplement_' + surface + '_tag']) return row['source_' + surface + '_hex']
        ? 'supplemental OSM tag' : 'supplemental OSM tag (unresolved)';
    if (row['dossier_' + surface + '_tag']) return 'district dossier tag';
    if (row['review_' + surface]) return row.review_source === 'design' ? 'design estimate' : 'visual review tone';
    if (row['research_' + surface]) return 'research tone';
    if (surface === 'wall' && row.complex_wall) return 'complex estimate';
    if (surface === 'wall' && row.design_finish) return 'design estimate';
    if (surface === 'wall' && row.palette_estimate) return 'palette estimate';
    return row['pack_' + surface + '_swatch'] ? 'unattributed swatch' : 'unknown';
}

function combine(id, rows, records, survey, complex) {
    // Prefer the largest core ring for the locator. Keep every distinct source
    // value, including disagreements between districts, in the evidence fields.
    const point = rows.toSorted((a, b) => b.core - a.core || b.area - a.area)[0];
    const row = {
        osm_id: id, osm_url: 'https://www.openstreetmap.org/' + (id[0] === 'w' ? 'way/' : 'relation/') + id.slice(1),
        scope: point.core ? 'playable' : 'scenery', lat: point.lat, lon: point.lon,
        districts: unique(rows.map(r => r.district)), pack_rows: unique(rows.map(r => r.reference)),
        wall_evidence: '', roof_evidence: '', wall_kind: point.wall_kind,
    };
    for (const field of ['name', 'type', 'levels', 'height_m', 'height_source', 'pack_wall_tag', 'pack_roof_tag',
        'pack_wall_swatch', 'pack_roof_swatch', 'pack_wall_material', 'pack_roof_material', 'dossier_wall_match',
        'supplement_wall_tag', 'supplement_roof_tag', 'supplement_wall_material', 'supplement_roof_material',
        'supplement_generic_material', 'supplement_match', 'source_wall_hex', 'source_roof_hex',
        'review_wall', 'review_roof', 'review_note', 'review_source', 'review_height_m', 'review_levels',
        'review_year', 'review_frame', 'review_material', 'review_brick_stone_pct', 'review_style', 'design_finish', 'design_tone']) {
        row[field] = unique(rows.map(r => r[field]));
    }
    const dossier = field => unique(records.map(r => r[field]));
    const research = field => unique(records.map(r => r.research?.[field]));
    Object.assign(row, {
        dossier_districts: dossier('district'), dossier_name: dossier('name'),
        dossier_wall_tag: dossier('building_colour'), dossier_roof_tag: dossier('roof_colour'),
        dossier_wall_material: dossier('building_material'), dossier_roof_material: dossier('roof_material'),
        palette_estimate: dossier('facade_hex_est'), research_wall: research('facade_hex'), research_roof: research('roof_hex'),
        research_material: research('material'), research_sources: research('src'),
        survey_wall: survey?.colour || '', survey_source: survey?.source || '', survey_note: survey?.note || '',
        survey_material: survey?.material || '',
        complex_wall: complex?.colour || '', complex_source: complex?.source || '', complex_note: complex?.note || '',
    });
    row.wall_evidence = colourEvidence(row, 'wall');
    row.wall_basis = row.source_wall_hex ? 'OSM' :
        ['photo survey tone', 'visual review tone', 'research tone'].includes(row.wall_evidence) ? 'review' : 'remaining';
    row.roof_evidence = colourEvidence(row, 'roof');
    return row;
}

function tagCoverage(rows) {
    return {
        pack_wall_tag: count(rows, 'pack_wall_tag'), pack_roof_tag: count(rows, 'pack_roof_tag'),
        dossier_wall_match: count(rows, 'dossier_wall_match'),
        pack_dossier_wall_union: rows.filter(r => r.pack_wall_tag || r.dossier_wall_match).length,
        supplement_wall_tag: count(rows, 'supplement_wall_tag'), supplement_roof_tag: count(rows, 'supplement_roof_tag'),
        supplement_wall_material: count(rows, 'supplement_wall_material'), supplement_roof_material: count(rows, 'supplement_roof_material'),
        supplement_generic_material: count(rows, 'supplement_generic_material'),
        wall_tag_union: rows.filter(r => r.pack_wall_tag || r.dossier_wall_match || r.supplement_wall_tag).length,
        roof_tag_union: rows.filter(r => r.pack_roof_tag || r.supplement_roof_tag).length,
        source_wall_hex: count(rows, 'source_wall_hex'), source_roof_hex: count(rows, 'source_roof_hex'),
    };
}

function summary(rows) {
    const coverage = tagCoverage(rows);
    const wallBasis = histogram(rows, 'wall_basis');
    const supported = (wallBasis.OSM || 0) + (wallBasis.review || 0);
    const wallProgress = { ...wallBasis, supported, total: rows.length, percent: Math.floor(10000 * supported / rows.length) / 100,
        remainingByKind: histogram(rows.filter(r => r.wall_basis === 'remaining'), 'wall_kind') };
    for (const key of ['pack_wall_material', 'pack_roof_material', 'review_year', 'review_frame', 'review_material', 'review_brick_stone_pct',
        'dossier_wall_tag', 'dossier_roof_tag', 'research_material', 'review_note', 'design_finish']) coverage[key] = count(rows, key);
    return { ids: rows.length, wallProgress, height: histogram(rows, 'height_source'), wall: histogram(rows, 'wall_evidence'),
        roof: histogram(rows, 'roof_evidence'), review: histogram(rows,'review_source'), coverage };
}

export function audit(city = 'bucharest') {
    if (city !== 'bucharest' && city !== 'seattle') throw Error('Expected --city bucharest or --city seattle');
    const byId = new Map(), dossiers = new Map(), districts = {};
    for (const district of Object.keys(CITIES[city].districts).sort()) {
        const key = city + '-' + district;
        const data = readDistrictData(new URL('data/' + key + '.bin.gz', game));
        if (data.city !== city || data.district.id !== district) throw Error('Wrong district pack for ' + key);
        const dossier = JSON.parse(fs.readFileSync(new URL('research/' + key + '.json', game), 'utf8'));
        const records = city === 'seattle' ? dossier.buildings.map(seattleRecord) : dossier.buildings;
        const rows = packRows(data, records);
        districts[district] = { rows: rows.length, ids: new Set(rows.map(r => r.id)).size,
            design_ids: new Set(rows.filter(r => r.design_finish).map(r => r.id)).size };
        for (const row of rows) {
            if (!byId.has(row.id)) byId.set(row.id, []);
            byId.get(row.id).push(row);
        }
        for (const r of records) {
            if (!dossiers.has(r.osm)) dossiers.set(r.osm, []);
            dossiers.get(r.osm).push({ ...r, district });
        }
    }
    const surveys = wallSurveys(), complexes = wallSurveys('complex');
    const rows = [...byId].map(([id, parts]) => combine(id, parts, dossiers.get(id) || [], surveys.get(id), complexes.get(id)));
    const packed = [...byId.values()].flat(), playable = packed.filter(r => r.core);
    return { rows, report: {
        city, attribution: '© OpenStreetMap contributors, ODbL',
        basis: 'Colour categories are exclusive per ID. Coverage fields overlap. Dossier matches require district, ID and swatch. Supplemental OSM tags require district, ID and matching bounds. Source hex counts include only resolvable tags, with named colours mapped to the game palette. Design matches require district, ID, type and storeys. Coordinates locate one outer ring.',
        districts, pack_rows: packed.length, pack_height: histogram(packed, 'height_source'),
        pack_coverage: tagCoverage(packed), playable_pack_rows: playable.length, playable_pack_coverage: tagCoverage(playable),
        all: summary(rows), playable: summary(rows.filter(r => r.scope === 'playable')),
    } };
}

export function reviewCSV(rows) {
    const fields = Object.keys(rows[0]);
    const cell = value => {
        const text = String(value ?? '');
        // OSM names and notes are external input. Keep formula-like text literal in spreadsheets.
        const unsafe = /^\s*[=+@-]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text);
        return '"' + (unsafe ? "'" : '') + text.replaceAll('"', '""') + '"';
    };
    return [fields.join(','), ...rows.map(row => fields.map(key => cell(row[key])).join(','))].join('\r\n') + '\r\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { values: { city, csv } } = parseArgs({ options: { city: { type: 'string' }, csv: { type: 'string' } } });
    const { rows, report } = audit(city);
    if (csv !== undefined) fs.writeFileSync(csv, reviewCSV(rows));
    console.log(JSON.stringify(report, null, 2));
}
