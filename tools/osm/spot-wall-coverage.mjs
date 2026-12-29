// node --no-warnings tools/osm/spot-wall-coverage.mjs [--build] [--csv PATH] [--breakdown]
// Audit the near extracts only. A record can be a part, an outline replaced by
// a landmark, or a background building. This is not a rating of a hero mesh.
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { audit, reviewCSV } from './facade-coverage.mjs';
import { SPOTS_ALL } from '../../game/src/spots/index.js';
import { buildingColour } from '../../game/src/building-colours.js';
import { WALL_TONES } from '../../game/src/building-wall-tones.js';
import { wallSurveys } from './wall-survey.mjs';

export const destination = new URL('../../game/src/spots/survey-tones.js', import.meta.url);

// The compact near data collapses building:part=roof to k=part and omits
// location. Recover literal tags by identity where the Seattle source exists.
function seattleTags() {
    const url = new URL('../../game/data/spots/seattle-context.json.gz', import.meta.url);
    const data = JSON.parse(gunzipSync(fs.readFileSync(url)));
    return new Map(data.buildings.map(b => [b.id, data.tags[b.t]]));
}

function sourceKind(b, tags) {
    if (b.k === 'roof' || tags?.building === 'roof' || tags?.['building:part'] === 'roof') return 'roof';
    if (b.historic === 'aircraft' || tags?.historic === 'aircraft' || tags?.aeroway === 'aircraft') return 'aircraft';
    if (tags?.location === 'indoor') return 'indoor';
    return 'other';
}

// Mirror the three sources of wall geometry in spots/osm.js. Check every
// residual volume of an assembly. A roof can have vertical ends even when
// its full height equals roof:height. No cache entry may mean a custom mesh.
export function cachedWallKinds(cache, buildings = []) {
    const kinds = new Map();
    const roofs = new Set(buildings.filter(b => b.k === 'roof').map(b => b.id));
    for (const a of cache?.stats?.assemblies || []) if (a.mode === 'parts') kinds.set(a.source, 'assembled');
    const priority = ['assembled', 'noWalls', 'baseOnly', 'roofRim', 'roofEnds', 'wallBands'];
    for (const v of cache?.volumes || []) {
        let kind = v.visibleRoof.walls.length ? 'roofEnds' : 'noWalls';
        const hasUpper = bands => bands.some(f => (f.y1 ?? f[3]) > v.datum + 1e-7);
        const outer = v.surface.walls, holes = v.holeWalls;
        if (outer.some(hasUpper) || holes.some(ring => ring.some(hasUpper))) {
            // sourceBuildingProfile uses an elevated 18 cm slab for a mapped
            // roof without a lower height. Its vertical trim isn't a façade.
            const rim = roofs.has(v.source) && v.minH > v.datum &&
                v.roofTop > v.minH && v.roofTop - v.minH <= .18 + 1e-7;
            if (!rim) kind = 'wallBands';
            else if (kind === 'noWalls') kind = 'roofRim';
        }
        else if (kind === 'noWalls' && (outer.some(b => b.length) || holes.some(ring => ring.some(b => b.length)))) kind = 'baseOnly';
        if (priority.indexOf(kind) > priority.indexOf(kinds.get(v.source))) kinds.set(v.source, kind);
    }
    return kinds;
}

// These are independent views of the same remaining records. Never infer
// missing real-world walls from the renderer or use this to award coverage.
function remainingTables(details) {
    const byId = new Map();
    for (const { id, source, geometry } of details) {
        const prior = byId.get(id);
        if (!prior) byId.set(id, { source, geometry });
        else {
            if (prior.source !== source) prior.source = 'other';
            if (prior.geometry !== geometry) prior.geometry = 'mixed';
        }
    }
    const table = (field, keys) => {
        const row = (id, items) => {
            const counts = Object.fromEntries(keys.map(k => [k, 0]));
            for (const item of items) counts[item[field]]++;
            return { id, remaining: items.length, ...counts };
        };
        return [...SPOTS_ALL.map(({ id, scene }) => row(id, details.filter(d => d.scene === scene))),
            row('unique', [...byId.values()])];
    };
    return { byId, source: table('source', ['roof', 'aircraft', 'indoor', 'other']),
        geometry: table('geometry', ['wallBands', 'roofRim', 'roofEnds', 'baseOnly', 'noWalls', 'assembled', 'outsideCache', 'mixed']) };
}

export function spotAudit({ breakdown = false } = {}) {
    const local = wallSurveys('spot'), complex = wallSurveys('complex'), direct = wallSurveys();
    const used = new Set(), records = new Map(), scenes = [];
    const tags = breakdown && seattleTags(), details = [];
    for (const { scene, id } of SPOTS_ALL) {
        const url = new URL('../../game/data/spots/' + scene + '.json', import.meta.url);
        const data = JSON.parse(fs.readFileSync(url, 'utf8'));
        const kinds = breakdown && cachedWallKinds(data.buildingGeometry, data.buildings);
        const row = { id, native: 0, reviewed: 0, remaining: 0, total: 0 };
        for (const b of data.buildings) {
            if (local.has(b.id)) used.add(b.id);
            // A campus-level palette is still an estimate.
            const mapped = buildingColour({ 'building:colour': b.c }, 'building');
            const reviewed = local.has(b.id) || (WALL_TONES[b.id] && (!complex.has(b.id) || direct.has(b.id)));
            const category = mapped ? 'native' : !b.c && reviewed ? 'reviewed' : 'remaining';
            row[category]++;
            row.total++;
            if (!records.has(b.id)) records.set(b.id, []);
            records.get(b.id).push({ scene, category, mapped, part: !!b.part, tag: b.c || '' });
            if (breakdown && category === 'remaining') details.push({ scene, id: b.id,
                source: sourceKind(b, tags.get(b.id)), geometry: kinds.get(b.id) || 'outsideCache' });
        }
        scenes.push(row);
    }
    for (const id of local.keys()) {
        if (!used.has(id)) throw Error('No tourist scene has ' + id);
        if (direct.has(id)) throw Error('Move a shared observation to the district survey only: ' + id);
    }
    const all = Array.from(records.values());
    const unreviewed = all.filter(list => list.some(x => x.category === 'remaining')).length;
    return { scenes, unique: { ids: records.size, supported: records.size - unreviewed, unreviewed }, records,
        ...(breakdown && { breakdown: remainingTables(details) }) };
}

const districtAudits = () => ['bucharest', 'seattle'].map(city => audit(city));

// Keep covered parent outlines distinct. A district can flag a researched
// canopy even when the raw type is missing, and many roofs are also canopies.
export function districtRemaining(reports) {
    return reports.flatMap(({ rows, report }) => ['playable', 'all'].map(scope => {
        const counts = { city: report.city, scope, remaining: 0, canopy: 0, aircraft: 0, roof: 0, covered: 0, other: 0 };
        for (const r of rows) {
            if (r.wall_basis !== 'remaining' || (scope === 'playable' && r.scope !== scope)) continue;
            counts.remaining++;
            if (r.wall_kind === 'canopy' || r.wall_kind === 'aircraft') counts[r.wall_kind]++;
            else if (r.wall_kind === 'covered outline') counts.covered++;
            else if (r.type === 'roof') counts.roof++;
            else counts.other++;
        }
        return counts;
    }));
}

// Earlier district reviews keep their photographs in prose. Supply a usable
// reference in the visit export as well, without assigning a new wall colour.
// See game/research/{building-review-estates,bucharest-romana,bucharest-unirii}.md.
function districtReference(id) {
    if (['w246137429', 'w246137430', 'w246137431', 'w246137420', 'w246137421'].includes(id))
        return 'https://www.dental-tribune.com/event/sser-international-congress-of-esthetic-dentistry-2026/';
    if (id === 'w246137422' || id === 'w246137423')
        return 'https://informat.ro/actualitate/lucrarile-la-planseul-unirii-din-bucuresti-depasesc-60-din-total-124942';
    if (id === 'w1476760553')
        return 'https://www.google.com/maps/@?api=1&map_action=pano&pano=q4sm16NZ5g9nzAl59Pleug&heading=140';
    if (id === 'w23492027')
        return 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=44.4269991,26.1037744&heading=40';
}

// Export per occurrence so a shared footprint with conflicting tags remains auditable.
export function spotReviewRows(records, reports = districtAudits()) {
    const local = wallSurveys('spot'), direct = wallSurveys(), district = new Map();
    for (const { rows } of reports) {
        for (const row of rows) if (row.wall_basis === 'review') district.set(row.osm_id, row);
    }
    const rows = [];
    for (const [id, occurrences] of records) {
        const osm = 'https://www.openstreetmap.org/' + (id[0] === 'r' ? 'relation/' : 'way/') + id.slice(1).split('_')[0];
        const survey = local.get(id) || direct.get(id), r = district.get(id);
        for (const { scene, category, mapped, part, tag } of occurrences) {
            const reviewed = category === 'reviewed';
            rows.push({
                scene, osm_id: id, osm_url: osm, part, category, raw_wall_tag: tag,
                supported_colour: mapped || (reviewed ? survey?.colour || WALL_TONES[id] : ''),
                reference: mapped ? osm : reviewed ? survey?.source || districtReference(id) || r?.review_source || r?.research_sources : '',
                note: reviewed ? survey?.note || r?.review_note || (id === 'w23492027'
                    ? 'Unirea Shopping Center. May 2024 view of the light south front. The western louvres are darker. The linked panorama can change.'
                    : r?.wall_evidence) : '',
            });
        }
    }
    return rows;
}

export function compileSpotTones() {
    const rows = wallSurveys('spot');
    const lines = ['// Generated by tools/osm/spot-wall-coverage.mjs. Photo estimates only.', 'export const SPOT_WALLS = {'];
    for (const id of [...rows.keys()].sort()) {
        const { colour, material } = rows.get(id);
        lines.push('    ' + id + ': ' + JSON.stringify({ colour, material }) + ',');
    }
    return [...lines, '};', ''].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { values: { build, csv, breakdown } } = parseArgs({ options: {
        build: { type:'boolean' }, csv: { type:'string' }, breakdown: { type:'boolean' } } });
    const { scenes, unique, records, breakdown: detail } = spotAudit({ breakdown });
    const reports = (csv !== undefined || breakdown) && districtAudits();
    if (build) fs.writeFileSync(destination, compileSpotTones());
    if (csv !== undefined) fs.writeFileSync(csv, reviewCSV(spotReviewRows(records, reports)));
    console.table(scenes);
    console.log('Unique near-extract OSM records across visits', unique);
    if (detail) {
        console.log('Remaining visit records by explicit source type. Roof includes mapped canopies.');
        console.table(detail.source);
        console.log('Same records by cached geometry. Base only means walls stop at the terrain datum. Roof ends include gables.');
        console.log('Roof rims are exposed edges of elevated roof slabs up to 18 cm thick.');
        console.log('Assembled outlines have no residual volume. Outside-cache and mixed records may have custom or scene-specific walls.');
        console.table(detail.geometry);
        console.log('Remaining district records by type. Covered outlines are listed separately.');
        console.table(districtRemaining(reports));
    }
}
