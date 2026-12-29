import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { address, auditRegister, storeys } from '../../tools/osm/audit-building-register.mjs';
import { REGISTER_REVIEW } from '../src/building-review-register.js';
import { applyBuildingReview } from '../src/building-review.js';

const evidence = JSON.parse(fs.readFileSync(new URL('../research/evidence/bucharest-register.json', import.meta.url)));

test('register matches complete addresses and plain basement, ground and upper floor entries only', () => {
    assert.equal(address('  Calea  Moșilor ', '23'), address('CALEA MOSILOR', 23));
    for (const [street, number] of [['Strada Moșilor', '23'], ['Calea Moșilor', '23A'], ['Calea Moșilor', '23-25']])
        assert.notEqual(address(street, number), address('Calea Moșilor', '23'));
    assert.equal(address('Calea Moșilor', ''), null);
    assert.equal(storeys('S+P+2E'), 3);
    for (const code of ['D+P+2E', 'S+P+2E+Ma', 'P+2E+Pod', 'S+P+2E+3r', 'S+P+Mz+2E', 'S+P+2E S+P+3E'])
        assert.equal(storeys(code), null);
});

test('all register reviews reproduce from a minimal public extract and single untagged pack footprints', () => {
    const { candidates, stats } = auditRegister(evidence);
    assert.equal(candidates.length, evidence.length);
    assert.equal(stats['bucharest-unirii'].accepted, 10);
    assert.equal(stats['bucharest-romana'].accepted, 2);
    const ids = new Set(candidates.map(r => r.id));
    assert.equal(ids.size, 12);
    assert.equal(Object.values(REGISTER_REVIEW).flatMap(Object.keys).length, ids.size);
    for (const c of candidates) {
        assert.ok(c.agrees, c.id);
        assert.equal(REGISTER_REVIEW[c.key][c.id].sourceType, 'register');
        const building = { sourceId: c.id, h: 16, roofProfile: { shape: 'flat', totalM: 16, heightSource: 'style estimate' } };
        applyBuildingReview({ key: c.key, bRecs: [building] });
        assert.equal(building.roofProfile.heightSource, 'AMCCRS floor count estimate');
        assert.equal(building.h, c.h);
        assert.equal(building.levels, c.levels);
    }
    for (const t of evidence)
        assert.deepEqual(Object.keys(t).sort(), ['adresa', 'anulconstruirii', 'nr', 'nrcrt', 'regimuldeinaltime']);
});

test('duplicate official entries disqualify an otherwise exact address', () => {
    const result = auditRegister([evidence[0], { value: { ...evidence[0], nrcrt: 'other' } }]);
    assert.equal(result.candidates.length, 0);
    assert.equal(result.stats['bucharest-unirii'].ambiguous, 1);
});
