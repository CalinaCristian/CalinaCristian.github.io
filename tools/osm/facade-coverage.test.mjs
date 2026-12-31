import test from 'node:test';
import assert from 'node:assert/strict';
import { audit, colourEvidence, reviewCSV } from './facade-coverage.mjs';

test('Bucharest audit joins evidence by identity and separates source tags from estimates', () => {
    const { report, rows } = audit();
    const byId = new Map(rows.map(r => [r.osm_id, r]));
    assert.equal(report.city, 'bucharest');
    assert.deepEqual(Object.keys(report.districts), ['floreasca', 'grozavesti', 'otopeni', 'pipera', 'romana', 'unirii']);
    assert.equal(rows.length, byId.size);
    assert.equal(report.pack_rows, rows.reduce((n, r) => n + r.pack_rows.split(' | ').length, 0));
    assert.equal(Object.values(report.all.wall).reduce((a, b) => a + b), rows.length);
    assert.ok(report.pack_coverage.pack_dossier_wall_union < report.pack_coverage.dossier_wall_match + report.pack_coverage.pack_wall_tag);
    assert.equal(report.all.coverage.source_wall_hex, 746);
    assert.equal(report.all.coverage.source_roof_hex, 454);
    const hotel = byId.get('w129321564');
    assert.equal(hotel.pack_wall_tag, '');
    assert.equal(hotel.supplement_wall_tag, '#d1d1c9ff');
    assert.equal(hotel.source_wall_hex, '#d1d1c9');
    assert.equal(hotel.wall_evidence, 'supplemental OSM tag');
    const multi = byId.get('w152241956');
    assert.equal(multi.supplement_wall_tag, 'white and purple');
    assert.equal(multi.wall_evidence, 'supplemental OSM tag (unresolved)');
    assert.equal(multi.source_wall_hex, '');
    assert.equal(rows.filter(r => r.supplement_roof_tag === 'clear' && !r.source_roof_hex).length, 30);

    const dgas = byId.get('r2192278');
    assert.equal(dgas.districts, 'romana | unirii');
    assert.equal(dgas.osm_url, 'https://www.openstreetmap.org/relation/2192278');
    assert.equal(dgas.pack_wall_tag, '#dee1e6ff');
    assert.equal(byId.get('w164369112').pack_roof_tag, '#a0892cff');
    const tower = byId.get('w219622660');
    assert.equal(tower.height_source, 'OSM height');
    assert.equal(tower.height_m, '137');
    assert.equal(tower.dossier_wall_match, tower.pack_rows);
    assert.equal(tower.pack_wall_swatch, '#3960da');
    assert.ok(Math.abs(tower.lat - 44.47797) < .0001 && Math.abs(tower.lon - 26.10473) < .0001);
    const low = byId.get('w39348410');
    assert.equal(low.height_source, 'OSM building:levels estimate');
    assert.equal(low.design_tone, '#cfc8b8');
    assert.equal(low.wall_evidence, 'photo survey tone');
    assert.equal(low.survey_wall, '#ccc9bd');
    assert.ok(rows.some(r => r.wall_evidence === 'design estimate' && !r.survey_wall));
    assert.ok(rows.some(r => r.wall_evidence === 'unknown' && !r.pack_wall_swatch));
});

test('Seattle counts both packs and joins numeric, prefixed and relation IDs without inferring colours', () => {
    const { report, rows } = audit('seattle');
    const byId = new Map(rows.map(r => [r.osm_id, r]));
    assert.equal(report.city, 'seattle');
    assert.deepEqual(Object.keys(report.districts), ['bellevue', 'seatac']);
    assert.equal(rows.length, byId.size);
    assert.equal(report.pack_rows, rows.reduce((n, r) => n + r.pack_rows.split(' | ').length, 0));
    assert.equal(report.pack_rows, report.districts.bellevue.rows + report.districts.seatac.rows);
    for (const s of [report.all, report.playable]) {
        assert.equal(Object.values(s.wall).reduce((a, b) => a + b), s.ids);
        assert.equal(Object.values(s.roof).reduce((a, b) => a + b), s.ids);
        assert.equal(s.coverage.design_finish, 0);
    }
    const glass = byId.get('w1223091245');
    assert.equal(glass.dossier_wall_tag, '#d4d4d4');
    assert.equal(glass.wall_evidence, 'matched district dossier tag');
    assert.equal(glass.supplement_wall_tag, '#d4d4d4');
    assert.equal(glass.pack_wall_tag, '');
    assert.equal(report.all.coverage.source_wall_hex, 1);
    assert.equal(report.all.coverage.source_roof_hex, 0);
    assert.equal(glass.dossier_wall_material, 'glass');
    const unpainted = byId.get('w1556489730');
    assert.equal(unpainted.dossier_wall_material, 'glass');
    assert.equal(unpainted.wall_evidence, 'unknown');
    assert.equal(byId.get('r8064670').dossier_name, 'Courtyard');
    assert.equal(byId.get('r8064670').review_wall, '#9A9D9C');
    assert.equal(byId.get('w647567422').review_wall, '#D7642F');
    const pergola = byId.get('w838537614');
    assert.equal(pergola.wall_kind, 'canopy');
    assert.equal(pergola.wall_evidence, 'unknown');
    assert.equal(pergola.survey_wall, '');
    const tower = byId.get('w604028609');
    assert.equal(tower.wall_evidence, 'photo survey tone');
    assert.equal(tower.survey_wall, '#708798');
    assert.match(tower.survey_note, /Lincoln Square North/);
    // All seven Seattle palette entries now have independent photo sources.
    // Removing just that source must bring the earlier classification back.
    const south = byId.get('w1326151866');
    assert.match(south.survey_source, /kdc\.bellevuecollection\.com/);
    assert.equal(south.wall_evidence, 'photo survey tone');
    assert.equal(south.scope, 'scenery');
    assert.equal(colourEvidence({...south, survey_wall:''}, 'wall'), 'palette estimate');
    assert.match(tower.palette_estimate, /glass #7f97ad/);
    assert.equal(tower.dossier_wall_tag, '');
    assert.ok(Math.abs(Number(tower.lat) - 47.617) < .0001 && Math.abs(Number(tower.lon) + 122.2012) < .0001);
    assert.ok(reviewCSV([tower]).includes('"' + tower.lon + '"'));
    assert.ok(rows.some(r => r.roof_evidence === 'unattributed swatch' && r.pack_roof_swatch));
    assert.ok(!byId.has('w104068913'), 'a dossier-only building falls outside the SeaTac pack');
});

test('the city argument cannot select arbitrary packs', () => {
    assert.throws(() => audit('bellevue'), /--city/);
});

test('CSV keeps quoted source names and neutralizes formula-like text', () => {
    assert.equal(reviewCSV([{ id: 'w1', name: 'București, "A"', note: '=1+1' }]),
        `id,name,note\r\n"w1","București, ""A""","'=1+1"\r\n`);
});
