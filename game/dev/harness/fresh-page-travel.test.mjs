import test from 'node:test';
import assert from 'node:assert/strict';
import { readTravel, captureCarry, applyCarry } from '../../src/fresh-page-travel.js';

const store = (value) => ({ getItem: () => (typeof value === 'string' ? value : JSON.stringify(value)) });
const NOW = 1_800_000_000_000;

test('a fresh chapter or free-roam record is read', () => {
    assert.equal(readTravel(store({ v: 1, t: NOW - 5000, chapter: 3 }), NOW).chapter, 3);
    assert.equal(readTravel(store({ v: 1, t: NOW - 5000, roam: 'unirii' }), NOW).roam, 'unirii');
});

test('stale, future, malformed and target-less records are ignored', () => {
    assert.equal(readTravel(store({ v: 1, t: NOW - 3 * 60 * 1000, chapter: 3 }), NOW), null);
    assert.equal(readTravel(store({ v: 1, t: NOW + 5 * 60 * 1000, chapter: 3 }), NOW), null);
    assert.equal(readTravel(store({ v: 2, t: NOW, chapter: 3 }), NOW), null);
    assert.equal(readTravel(store({ v: 1, t: NOW, chapter: -1 }), NOW), null);
    assert.equal(readTravel(store({ v: 1, t: NOW }), NOW), null);
    assert.equal(readTravel(store('{ not json'), NOW), null);
    assert.equal(readTravel({ getItem() { throw new Error('denied'); } }, NOW), null);
});

test('run state crosses as plain data and is applied to the next game', () => {
    const from = { visited: new Set(['a', 'b']), fuel: 12.5, stats: { dist: 900, fines: { RON: 50 } }, honks: 4, headlights: true, travelConditions: () => ({ tod: 'night', weather: 'fog', season: 'winter' }) };
    const carry = JSON.parse(JSON.stringify(captureCarry(from)));
    assert.deepEqual([carry.tod, carry.weather, carry.season], ['night', 'fog', 'winter']);
    const to = { visited: new Set(), fuel: 27, stats: { dist: 0, time: 0, fines: { RON: 0 } }, honks: 0, headlights: 'auto' };
    applyCarry(to, carry);
    assert.deepEqual([...to.visited], ['a', 'b']);
    assert.deepEqual([to.fuel, to.stats.dist, to.stats.time, to.stats.fines.RON, to.honks, to.headlights], [12.5, 900, 0, 50, 4, true]);
    applyCarry(to, { visited: 'x', fuel: -1, stats: null, honks: 'many', headlights: 'blue' });
    assert.deepEqual([to.fuel, to.honks, to.headlights], [12.5, 0, true]);
});
