// Old Town activities: the rules behind the mici order and the bookseller's errand, and the registry entries of the three (the Freddo dance's rules: freddo-dance.test.mjs).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ACHIEVEMENTS } from '../../src/data.js';
import { activityAvailable } from '../../src/spot-availability.js';
import { EXCHANGES, MEAL, REGISTERS, WAITER, greeting, newOrder, pick, terraceTables, verdict } from '../../src/spots/caru-order.js';
import { CLASSICS, SHELVES, bookById, handOver, hintLine, newErrand, take } from '../../src/spots/carusel-errand.js';

const pair = (line) => Array.isArray(line) && line.length === 2 && line.every((t) => typeof t === 'string' && t.trim());

// ---- A · Patru mici și o halbă
assert.equal(EXCHANGES.length, 3);
for (const e of EXCHANGES) { assert(pair(e.waiter)); assert.deepEqual(e.options.map((o) => o.register), REGISTERS); assert(e.options.every((o) => pair(o.say) && pair(o.reply))); }
assert(Object.values(WAITER).every(pair));
assert.equal(greeting(8), WAITER.greetMorning); assert.equal(greeting(13), WAITER.greetDay); assert.equal(greeting(20), WAITER.greetEvening); assert.equal(greeting(2), WAITER.greetEvening);
const order = (...picks) => { const o = newOrder(); let last; for (const i of picks) last = pick(o, i); return { o, last }; };
{ // the local order: three exchanges, the best last line, the shortest wait
    const { o, last } = order(0, 0, 0); assert(last.ok && last.done && !last.sentBack); const v = verdict(o);
    assert.equal(v.key, 'endLocal'); assert.equal(v.line, WAITER.endLocal); assert.equal(v.wait, 1.2); assert.equal(o.rounds, 1);
}
{ // phrase-book Romanian works, only slower
    const { o, last } = order(1, 1, 1); assert(last.done); const v = verdict(o); assert.equal(v.key, 'endPhrasebook'); assert(v.wait > verdict(order(0, 0, 0).o).wait);
}
{ // ketchup is remembered, and a mixed order gets the plain goodbye
    assert.equal(verdict(order(0, 1, 2).o).key, 'endKetchup'); assert.equal(verdict(order(0, 2, 0).o).key, 'endMixed');
}
{ // fail path: three replies in the wrong register send the order back to the start, and the second try can finish
    const { o, last } = order(2, 2, 2); assert(last.ok && last.sentBack && !last.done); assert.equal(o.step, 0); assert.deepEqual(o.picks, []); assert.equal(o.rounds, 2);
    pick(o, 0); pick(o, 0); assert(pick(o, 0).done); assert.equal(verdict(o).key, 'endLocal');
}
assert.equal(pick(newOrder(), 3).ok, false); assert.equal(pick(newOrder(), -1).ok, false);
// the plate: five presses, four mici and the whole halbă, one toast; nothing is un-eaten
assert.equal(MEAL.length, 5); assert.equal(MEAL.at(-1).eaten, 4); assert.equal(MEAL.at(-1).beer, 0); assert.equal(MEAL.filter((m) => m.toast).length, 1);
assert(MEAL.every((m, i) => m.time > 0 && m.label && (!i || (m.eaten >= MEAL[i - 1].eaten && m.beer <= MEAL[i - 1].beer))));
{ // tables: chairs that face each other along the facade pair up, sofa seats facing the street do not
    const terrace = { yaw: 0, W: 8, depth: 3, f: { x: 0, z: 0, nx: 0, nz: 1 } };
    const seats = [{ x: 2.6, z: 1, yaw: Math.PI / 2 }, { x: 1.4, z: 1, yaw: -Math.PI / 2 }, { x: -1.4, z: 1, yaw: Math.PI / 2 }, { x: -2.6, z: 1, yaw: -Math.PI / 2 },
        { x: 0, z: .4, yaw: 0 }, { x: 9, z: 1, yaw: Math.PI / 2 }, { x: 0, z: 5, yaw: Math.PI / 2 }];
    const tables = terraceTables(terrace, seats); assert.equal(tables.length, 2); assert(tables.every((t) => t.seats.length === 2 && Math.abs(t.z - 1) < 1e-9));
    assert.deepEqual(tables.map((t) => Math.round(Math.abs(t.x) * 10) / 10), [2, 2]);
    assert.equal(terraceTables(terrace, [seats[0], seats[3]]).length, 0, 'two chairs of different tables are not a table');
}

// ---- B · Căutați ceva anume?
assert.equal(CLASSICS.length, 3); assert(CLASSICS.every((b) => b.author && b.title && pair(b.handOver) && /^#[0-9a-f]{6}$/.test(b.cover)));
assert(SHELVES.every((s) => s.level >= 1 && s.level <= 3 && ['left', 'right'].includes(s.side)));
assert.deepEqual(hintLine(2, 'left'), ['La etajul doi, pe peretele din stânga. E cu coperta la vedere.', 'Two floors up, on the left-hand wall. It stands cover out.']);
const seq = (...values) => { let i = 0; return () => values[i++ % values.length]; };
{ // every draw is a real classic on a real shelf, with all three covers on it; a second errand asks for another book
    for (let n = 0; n < 40; n++) { const e = newErrand(seq(n / 40, (n * 7 % 40) / 40, .3, .8)); assert(bookById(e.book)); assert(SHELVES.some((s) => s.level === e.level && s.side === e.side));
        assert.deepEqual([...e.order].sort(), CLASSICS.map((b) => b.id).sort()); assert(e.ask[0].includes(bookById(e.book).title) && e.ask[0].includes(e.hint[0])); }
    for (const b of CLASSICS) for (const r of [0, .5, .999, 1]) assert.notEqual(newErrand(seq(r, 0, 0, 0), b.id).book, b.id);
    assert(bookById(newErrand(() => 1).book), 'a source that returns 1 stays in range');
}
{ // empty hands, the wrong book (fail path: taken back, up again), then the right one
    const e = newErrand(seq(0, 0, 0, 0)); assert.equal(e.book, 'caragiale');
    const empty = handOver(e); assert.equal(empty.result, 'empty'); assert(empty.line[0].includes('Momente și schițe') && empty.line[0].includes(e.hint[0]));
    assert.equal(take(e, 'nobody'), null); assert.equal(take(e, 'eminescu').right, false); assert.equal(e.held, 'eminescu');
    const wrong = handOver(e); assert.equal(wrong.result, 'wrong'); assert.equal(e.held, null); assert.equal(e.tries, 1); assert(wrong.line[0].includes('Eminescu') && wrong.line[0].includes('Caragiale'));
    take(e, 'creanga'); assert.equal(take(e, 'caragiale').right, true); assert.equal(e.held, 'caragiale', 'the one in hand goes back');
    const right = handOver(e); assert.equal(right.result, 'right'); assert.equal(right.line, bookById('caragiale').handOver);
}

// ---- C · Intră în cerc: the rhythm game's rules have their own test, freddo-dance.test.mjs

// ---- the registry: three offered activities, the hidden-bar secrets, and the retired ids old saves may hold
const registry = fs.readFileSync(new URL('../../src/spots/index.js', import.meta.url), 'utf8');
const listed = [...registry.matchAll(/\['old-town-lipscani', '([a-z-]+)',/g)].map((m) => m[1]);
assert.deepEqual([...listed].sort(), ['caru-mici', 'carusel-book', 'freddo-dance', 'romanian-style', 'wcp-bar', 'wcp-halba']);
for (const id of ['caru-mici', 'carusel-book', 'freddo-dance']) { const a = ACHIEVEMENTS.find((x) => x.activity === `old-town-lipscani:${id}`); assert(a && a.live && a.cat === 'landmarks' && activityAvailable(a), `achievement for ${id}`); }
for (const id of ['carusel', 'lipscani-coffee', 'jacks-papanasi', 'lipscani-busker', 'mojo-karaoke', 'freddo-shot', 'lipscani-photo-walk']) {
    const a = ACHIEVEMENTS.find((x) => x.activity === `old-town-lipscani:${id}`); assert(a, `${id} stays known for old saves`); assert(!activityAvailable(a), `${id} does not count`); }
const scenes = ['old-town-activities.js', 'old-town-nightlife.js', 'freddo-dance.js'].map((f) => fs.readFileSync(new URL('../../src/spots/scenes/' + f, import.meta.url), 'utf8')).join('\n');
for (const id of ['caru-mici', 'carusel-book', 'freddo-dance']) assert(scenes.includes(`'${id}'`), `${id} is completed by a scene`);
console.log('Old Town activities: the mici order (verdicts, sent back, the plate), the bookseller errand (draws, wrong book) passed; three activities listed, retired ids kept and not counted.');
