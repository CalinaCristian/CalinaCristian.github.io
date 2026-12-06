import test from 'node:test';
import assert from 'node:assert/strict';
import { readTravel, bootProfile, rememberLean, forgetLean, captureCarry, applyCarry, releasePage } from '../../src/fresh-page-travel.js';

// (save.js keeps its sync copy of the session in localStorage: a recording stand-in, set before the module loads)
const writes = [];
globalThis.localStorage = { getItem: () => null, setItem: (k, v) => { writes.push([k, v]); }, removeItem() { }, key: () => null, length: 0 };
const { save } = await import('../../src/save.js');
const memory = (init = {}) => { const m = new Map(Object.entries(init).map(([k, v]) => [k, JSON.stringify(v)])); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };
const TRAVEL = 'dmcv.travel.v1', ALIVE = 'dmcv.alive.v1';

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

test('a record that already used its tries is dropped', () => {
    assert.equal(readTravel(store({ v: 1, t: NOW, chapter: 3, tries: 2 }), NOW).chapter, 3);
    assert.equal(readTravel(store({ v: 1, t: NOW, chapter: 3, tries: 3 }), NOW), null);
});

test('the leaving page detaches its large buffers and drops the GL context', { skip: typeof ArrayBuffer.prototype.transfer !== 'function' }, () => {
    const big = () => new Float32Array(4096), small = new Float32Array(8);
    const geo = { attributes: { position: { array: big() }, tiny: { array: small } }, index: { array: new Uint32Array(4096) } };
    const inst = { instanceMatrix: { array: big() } };
    const world = { data: { roads: { xy: big() } }, self: null }; world.self = world;
    let lost = 0;
    const g = { scene: { traverse: (f) => { f({ geometry: geo }); f(inst); } }, world, renderer: { dispose() { }, forceContextLoss() { lost++; } } };
    assert.equal(releasePage(g), 4);
    assert.deepEqual([geo.attributes.position.array.length, geo.index.array.length, inst.instanceMatrix.array.length, world.data.roads.xy.length, small.length, lost], [0, 0, 0, 0, 8, 1]);
});

test('a lost-context record resumes the saved session', () => {
    assert.equal(readTravel(store({ v: 1, t: NOW - 1000, resume: true }), NOW).resume, true);
    assert.equal(readTravel(store({ v: 1, t: NOW - 1000, resume: 'yes' }), NOW), null);
});

test('boot profile: an ordinary district change is not a page the browser ended', () => {
    // the leaving page wrote the record (tries 0); no page has taken it yet
    const p = bootProfile(memory({ [TRAVEL]: { v: 1, t: NOW - 800, tries: 0, phase: 'leave', chapter: 1 } }), memory(), NOW);
    assert.deepEqual([p.lean, p.reason, p.ended], [false, null, null]);
    assert.deepEqual(bootProfile(memory(), memory(), NOW), { lean: false, reason: null, ended: null });
});

test('boot profile: a page that took the record and vanished makes the next one light', () => {
    for (const phase of ['boot', 'build', 'built', 'frames']) {
        const p = bootProfile(memory({ [TRAVEL]: { v: 1, t: NOW - 4000, tries: 1, phase, chapter: 1 } }), memory(), NOW);
        assert.deepEqual([p.lean, p.reason, p.ended], [true, 'travel', { during: 'travel', phase, tries: 1 }]);
    }
    const restore = bootProfile(memory({ [TRAVEL]: { v: 1, t: NOW - 4000, tries: 2, phase: 'build', resume: true } }), memory(), NOW);
    assert.deepEqual(restore.ended, { during: 'restore', phase: 'build', tries: 2 });
    // the same record after the page left in the open (reload, tab closed): not ended by the browser
    assert.equal(bootProfile(memory({ [TRAVEL]: { v: 1, t: NOW - 4000, tries: 1, phase: 'built', chapter: 1, left: true } }), memory(), NOW).lean, false);
    // too old to say anything
    assert.equal(bootProfile(memory({ [TRAVEL]: { v: 1, t: NOW - 5 * 60 * 1000, tries: 1, phase: 'built', chapter: 1 } }), memory(), NOW).lean, false);
});

test('boot profile: a page ended in play, and a device already marked', () => {
    const play = bootProfile(memory({ [ALIVE]: { v: 1, t: NOW - 20000 } }), memory(), NOW);
    assert.deepEqual([play.lean, play.reason, play.ended?.during], [true, 'play', 'play']);
    assert.equal(bootProfile(memory({ [ALIVE]: { v: 1, t: NOW - 30 * 60 * 1000 } }), memory(), NOW).lean, false);
    const local = memory(); rememberLean(local, 'travel', NOW - 24 * 3600 * 1000);
    assert.deepEqual([bootProfile(memory(), local, NOW).lean, bootProfile(memory(), local, NOW).reason, bootProfile(memory(), local, NOW).ended], [true, 'kept', null]);
    assert.equal(bootProfile(memory(), local, NOW + 4 * 24 * 3600 * 1000).lean, false); // (the mark expires)
    forgetLean(local); assert.equal(bootProfile(memory(), local, NOW).lean, false);     // (the player chose a quality)
    assert.equal(bootProfile({ getItem() { throw new Error('denied'); } }, { getItem() { throw new Error('denied'); } }, NOW).lean, false);
});

const fakeGame = () => ({ fuel: 31, stats: { dist: 1200 }, honks: 2, visited: new Set(['stop-a']), headlights: 'auto', clock: { offsetMs: 0, override: 'night' }, weatherOverride: 'fog',
    city: { id: 'bucharest', districts: { grozavesti: { name: 'Grozăvești' } } }, district: 'floreasca', chapterIdx: 0, chapterDone: true,
    chapters: [{ id: 'c1', city: 'bucharest', district: 'floreasca', title: 'One' }, { id: 'c2', city: 'bucharest', district: 'grozavesti', title: 'Two' }],
    roamDistricts: () => [{ id: 'unirii', city: 'bucharest', name: 'Unirii' }] });

test('the session written before leaving names the destination at its start', () => {
    const s = save.travelSession({ chapter: 1 }, fakeGame(), NOW);
    assert.deepEqual([s.mode, s.city, s.district, s.chapterIdx, s.chapter, s.chapterDone, s.arrive, s.reason, s.t], ['story', 'bucharest', 'grozavesti', 1, 'c2', false, true, 'travel', NOW]);
    assert.deepEqual([s.fuel, s.stats.dist, s.honks, s.visited, s.weatherOverride, s.clock.override], [31, 1200, 2, ['stop-a'], 'fog', 'night']);
    assert.match(s.label, /^Chapter 2 · Two · Grozăvești$/);
    const r = save.travelSession({ roam: 'unirii', tod: 'noon', weather: 'clear', season: 'summer' }, fakeGame(), NOW);
    assert.deepEqual([r.mode, r.district, r.chapterIdx, r.freeRoam, r.arrive], ['explore', 'unirii', -1, { district: 'unirii', tod: 'noon', weather: 'clear', season: 'summer' }, true]);
    assert.equal(save.travelSession({ chapter: 7 }, fakeGame(), NOW), null);
    assert.equal(save.travelSession({ roam: 'nowhere' }, fakeGame(), NOW), null);
});

test('committing a district change writes the destination to the sync copy at once', () => {
    writes.length = 0;
    const s = save.commitTravel({ chapter: 1 }, fakeGame());
    assert.equal(save.session, s);
    const last = writes.filter(([k]) => k === 'dmcv.save.session').at(-1);
    assert.ok(last, 'no synchronous write of the session');
    const stored = JSON.parse(last[1]);
    assert.deepEqual([stored.district, stored.chapterIdx, stored.chapterDone, stored.arrive], ['grozavesti', 1, false, true]);
});
