import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spotAudit, spotReviewRows, cachedWallKinds, districtRemaining } from './spot-wall-coverage.mjs';

test('each estimated tourist wall colour has a link to evidence and stays distinct from the OSM tag', () => {
    const rows = spotReviewRows(spotAudit().records);
    for (const row of rows) {
        if (row.category === 'reviewed') {
            assert.match(row.reference, /^https:\/\//, row.osm_id);
            assert.notEqual(row.reference, row.osm_url, row.osm_id);
            assert.ok(row.supported_colour, row.osm_id);
        } else if (row.category === 'native') assert.equal(row.reference, row.osm_url);
        else assert.equal(row.reference, '');
    }
});

test('optional breakdown keeps all source records and both views reconcile to the original totals', () => {
    const { breakdown, ...same } = spotAudit({ breakdown: true });
    assert.deepEqual(same, spotAudit());
    assert.equal(breakdown.byId.size, same.unique.unreviewed);
    for (const table of [breakdown.source, breakdown.geometry]) {
        for (const { id, remaining, ...counts } of table) {
            const expected = id === 'unique' ? same.unique.unreviewed : same.scenes.find(r => r.id === id).remaining;
            assert.equal(remaining, expected, id);
            assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), expected, id);
        }
    }
    // Literal source tags are independent of a fascia or other generated surface.
    assert.equal(breakdown.byId.get('w231359017').source, 'roof'); // compacted to k=part
    assert.equal(breakdown.byId.get('w1220369177').source, 'roof');
    assert.equal(breakdown.byId.get('w244468438').source, 'indoor');
    // MoPOP now has a surveyed east wall. Its custom geometry remains
    // outside the cache even though it left the unresolved list.
    const center = JSON.parse(readFileSync(new URL('../../game/data/spots/seattle-center.json', import.meta.url)));
    assert.equal(cachedWallKinds(center.buildingGeometry).has('w161587742'), false);
    // The Chihuly walkway has a separate open glass canopy now. Keep the
    // mapped roof in the survey even though the generic slab is gone.
    const kinds = cachedWallKinds(center.buildingGeometry,center.buildings);
    assert.equal(kinds.has('w394260008'),false);
    assert.equal(breakdown.byId.get('w394260008').source,'roof');
    assert.equal(kinds.get('w231764926'),'roofRim');
    assert.equal(same.records.get('w161587742')[0].category, 'reviewed');
    assert.equal(breakdown.byId.has('w161587742'), false);
    // The Gemenii parent is now reviewed in both visits. Keep checking
    // its different cache representations independently of this survey.
    assert.deepEqual(same.records.get('w206047853').map(r=>r.category),['reviewed','reviewed']);
    assert.equal(breakdown.byId.has('w206047853'),false);
    for (const [scene,kind] of [['buc-old-town','assembled'],['buc-parliament','wallBands']]) {
        const data = JSON.parse(readFileSync(new URL('../../game/data/spots/'+scene+'.json', import.meta.url)));
        assert.equal(cachedWallKinds(data.buildingGeometry,data.buildings).get('w206047853'),kind);
        // With the same 8 m fallback the enclosing outline no longer
        // protrudes above its parts in Old Town.
        assert.equal(cachedWallKinds(data.buildingGeometry,data.buildings).get('w1473951914'),'noWalls');
        assert.ok(data.buildingGeometry.volumes.some(v=>v.source==='w1473951914' && v.h-v.datum===8));
    }
    assert.equal(breakdown.byId.get('w1473951914').geometry,'noWalls');
    assert.equal(breakdown.byId.get('w1473892586').geometry,'mixed'); // walls exposed only in Old Town
});

test('only the thin elevated rims of mapped roofs are separated from wall faces', () => {
    const slab = (source,minH,roofTop) => ({source,minH,roofTop,datum:-4,
        surface:{walls:[[[0,1,minH,roofTop]]]},holeWalls:[],visibleRoof:{walls:[]}});
    const buildings = ['thin','thick','ground','mixed'].map(id=>({id,k:'roof'}));
    const kinds = cachedWallKinds({volumes:[slab('thin',-.18,0),slab('thick',1,3),slab('ground',-4,-3.82),
        slab('mixed',1,1.18),slab('mixed',2,3),slab('other',1,1.18)]},buildings);
    assert.deepEqual(Object.fromEntries(kinds),{thin:'roofRim',thick:'wallBands',ground:'wallBands',
        mixed:'wallBands',other:'wallBands'});
});

test('courtyards, roof ends and residual walls are included even on otherwise covered footprints', () => {
    const band = [[0, 1, 3, 5]];
    const volume = (source, outer = [], holeWalls = [], ends = []) => ({
        source, datum: 3, surface: { walls: [outer] }, holeWalls, visibleRoof: { walls: ends },
    });
    const kinds = cachedWallKinds({
        stats: { assemblies: [{ source: 'parent', mode: 'parts' }, { source: 'split', mode: 'parts' }] },
        volumes: [volume('blank'), volume('sloped', [], [], [{}]), volume('court', [], [[band]]),
            volume('plinth', [[0, 1, 1, 3]]), volume('split'), volume('split', band), volume('split')],
    });
    assert.deepEqual(Object.fromEntries(kinds), { parent: 'assembled', split: 'wallBands',
        blank: 'noWalls', sloped: 'roofEnds', court: 'wallBands', plinth: 'baseOnly' });
});

test('district summaries count a mapped canopy only once and retain covered outlines', () => {
    const row = (wall_kind, type = '', scope = 'playable', wall_basis = 'remaining') => ({ wall_kind, type, scope, wall_basis });
    const [core, all] = districtRemaining([{ report: { city: 'fixture' }, rows: [
        row('canopy', 'roof'), row('aircraft'), row('covered outline'), row('building', 'roof'),
        row('building', 'house', 'scenery'), row('building', 'shop', 'playable', 'review'),
    ] }]);
    assert.deepEqual(core, { city: 'fixture', scope: 'playable', remaining: 4,
        canopy: 1, aircraft: 1, roof: 1, covered: 1, other: 0 });
    assert.deepEqual(all, { ...core, scope: 'all', remaining: 5, other: 1 });
});
