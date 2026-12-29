import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { audit } from './facade-coverage.mjs';
import { compileTones, destination } from './build-wall-tones.mjs';
import { spotAudit, spotReviewRows, compileSpotTones, destination as spotFile } from './spot-wall-coverage.mjs';
import { wallSurveys } from './wall-survey.mjs';
import { WALL_TONES } from '../../game/src/building-wall-tones.js';
import { SPOT_WALLS } from '../../game/src/spots/survey-tones.js';

const read = url => fs.readFileSync(url, 'utf8').replaceAll('\r\n', '\n');

test('district wall lookup agrees with the source audit and separates site estimates', () => {
    const reports = ['bucharest', 'seattle'].map(city => audit(city));
    assert.equal(read(destination), compileTones(reports), 'Rebuild with node tools/osm/build-wall-tones.mjs');
    for (const { rows } of reports) for (const r of rows) {
        if (r.survey_wall) assert.equal(r.wall_kind, 'building', r.osm_id);
        if (r.source_wall_hex) assert.equal(WALL_TONES[r.osm_id], undefined, r.osm_id);
        else if (r.survey_wall) assert.equal(WALL_TONES[r.osm_id], r.survey_wall.toLowerCase(), r.osm_id);
        if (r.wall_evidence === 'complex estimate') assert.equal(r.wall_basis, 'remaining', r.osm_id);
    }
    const canopy = reports[1].rows.find(r => r.osm_id === 'w433205179');
    assert.equal(canopy.wall_kind, 'canopy');
    assert.equal(canopy.survey_wall, '');
});

test('each visit has source evidence and a separate tally of unresolved records', () => {
    const { scenes, records, unique } = spotAudit();
    assert.equal(read(spotFile), compileSpotTones(), 'Rebuild with node tools/osm/spot-wall-coverage.mjs --build');
    for (const r of scenes) {
        assert.equal(r.native + r.reviewed + r.remaining, r.total);
        assert.ok(r.reviewed > 0, r.id);
    }
    assert.ok(unique.ids < scenes.reduce((n, s) => n + s.total, 0), 'count shared outlines only once');
    assert.equal(unique.supported + unique.unreviewed, records.size);
    const rows = spotReviewRows(records);
    assert.equal(rows.length, scenes.reduce((n, s) => n + s.total, 0));
    for (const r of rows) {
        assert.match(r.osm_url, /^https:\/\/www\.openstreetmap\.org\/(way|relation)\/\d+$/, r.osm_id);
        if (r.osm_id.includes('_')) assert.ok(r.osm_url.endsWith('/relation/' + r.osm_id.slice(1).split('_')[0]));
        assert.equal(!!r.supported_colour, r.category !== 'remaining', r.osm_id);
        assert.equal(!!r.reference, r.category !== 'remaining', r.osm_id);
    }
    for (const [id, r] of wallSurveys('spot')) assert.equal(SPOT_WALLS[id].colour, r.colour);
});

test('Mapillary observations include a photo permalink, capture month and contributor, with no tokens', () => {
    for (const [id, r] of [...wallSurveys(), ...wallSurveys('spot')]) {
        const url = new URL(r.source);
        if (!url.hostname.endsWith('mapillary.com')) continue;
        assert.match(url.searchParams.get('pKey') || '', /^\d+$/, id);
        assert.ok(!url.searchParams.has('access_token'));
        assert.match(r.note, /\d{4}-\d\d, Mapillary contributor (?!unknown).+\.$/, id);
    }
});
