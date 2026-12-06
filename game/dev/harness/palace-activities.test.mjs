// Palace of the Parliament: "Ghici cât?", the open finishing straight and the Christmas market's dates and mug (pure logic).
import test from 'node:test';
import assert from 'node:assert/strict';
import { BANDS, roundGuess, makeGuesses, bandOf, createGuessQuiz } from '../../src/spots/guess-quiz.js';
import { compileRaceCourse, createRace } from '../../src/spots/race-course.js';
import { MARKET, marketSeason, marketOpen, createMug, mugFeel, SERVED, TOO_HOT, TOO_COLD, SIPS, BURNS } from '../../src/spots/mulled-wine.js';

const lcg = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const QUESTIONS = [1100, 4098500, 6, 480, 200000, 84, 3500].map((truth, i) => ({ id: 'q' + i, truth }));

test('the two guesses are round numbers, differ, and put the real figure in the band asked for', () => {
    for (const v of [1, 6, 84, 480, 1100, 3500, 200000, 4098500]) assert.equal(roundGuess(v) % 1, 0);
    for (let seed = 1; seed <= 40; seed++) for (const { truth } of QUESTIONS) for (const band of BANDS) {
        if (truth < 4 && band === 'higher') continue;
        const [a, b] = makeGuesses(truth, band, lcg(seed));
        assert.ok(a < b && a > 0, `${truth} ${band}: ${a}, ${b}`); assert.ok(a !== truth && b !== truth, 'nobody shouts the answer');
        assert.equal(bandOf(truth, a, b), band, `${truth} ${band}: ${a}, ${b}`);
    }
    assert.throws(() => makeGuesses(0, 'lower')); assert.throws(() => makeGuesses(10, 'sideways'));
});

test('five rounds: three right beats the group, two does not, and no answer repeats three times running', () => {
    for (let seed = 1; seed <= 30; seed++) {
        const quiz = createGuessQuiz(QUESTIONS, { rng: lcg(seed) }), seen = [], bands = [];
        for (let k = 0; k < 5; k++) { const r = quiz.round(); assert.equal(r.index, k); seen.push(r.question.id); bands.push(r.band);
            const res = quiz.answer(k < 3 ? r.band : BANDS[(BANDS.indexOf(r.band) + 1) % 3]); assert.equal(res.correct, k < 3); }
        assert.equal(new Set(seen).size, 5, 'no question twice'); assert.equal(quiz.snapshot().state, 'won'); assert.equal(quiz.snapshot().right, 3);
        assert.equal(quiz.round(), null); assert.equal(quiz.answer('lower'), null);
        for (let k = 2; k < 5; k++) assert.ok(!(bands[k] === bands[k - 1] && bands[k] === bands[k - 2]) || QUESTIONS.some((q) => q.truth < 4));
    }
    const quiz = createGuessQuiz(QUESTIONS, { rng: lcg(7) });
    for (let k = 0; k < 5; k++) { const r = quiz.round(); quiz.answer(k < 2 ? r.band : BANDS[(BANDS.indexOf(r.band) + 1) % 3]); }
    assert.equal(quiz.snapshot().state, 'lost');
    assert.equal(quiz.answer('nonsense'), null);
    assert.throws(() => createGuessQuiz(QUESTIONS.slice(0, 3)));
});

test('an open course runs from its first point to its last; a lap must still close', () => {
    const c = compileRaceCourse([[138, -10], [58, -10]], { open: true });
    assert.equal(c.open, true); assert.equal(c.length, 80);
    assert.deepEqual([c.at(0).x, c.at(0).z], [138, -10]); assert.deepEqual([c.at(80).x, c.at(80).z], [58, -10]); assert.equal(c.at(40).x, 98); assert.equal(c.at(200).x, 58);
    assert.throws(() => compileRaceCourse([[138, -10], [58, -10]]), /Invalid race course/);
    assert.throws(() => compileRaceCourse([[0, 0], [40, 0], [40, 40], [0, 40]]), /must close/);
    assert.throws(() => compileRaceCourse([[0, 0], [5, 0]], { open: true }), /too short/);
    assert.ok(createRace(c), 'a race can be made on the straight');
});

test('the market stands from 27 November to 27 December and serves 12 to 22', () => {
    const on = (month, day, hour = 13) => ({ month: month - 1, day, hour });
    assert.deepEqual(MARKET, { from: { month: 10, day: 27 }, to: { month: 11, day: 27 }, open: 12, close: 22 });
    for (const [m, d] of [[11, 27], [11, 30], [12, 1], [12, 24], [12, 27]]) assert.ok(marketSeason(on(m, d)), `${d}.${m}`);
    for (const [m, d] of [[11, 26], [12, 28], [12, 31], [1, 5], [7, 15], [10, 27]]) assert.ok(!marketSeason(on(m, d)), `${d}.${m}`);
    assert.ok(marketOpen(on(12, 6, 12))); assert.ok(marketOpen(on(12, 6, 21.9)));
    assert.ok(!marketOpen(on(12, 6, 11.9))); assert.ok(!marketOpen(on(12, 6, 22))); assert.ok(!marketOpen(on(7, 15, 13)));
    assert.ok(!marketSeason(undefined)); assert.ok(!marketSeason({}));
});

test('the mug: served scalding, two burnt sips end it, blowing or waiting makes it drinkable, waiting too long loses it', () => {
    assert.equal(mugFeel(SERVED), 'scalding'); assert.equal(mugFeel(TOO_HOT + 1), 'hot'); assert.equal(mugFeel(TOO_HOT), 'right'); assert.equal(mugFeel(TOO_COLD - 1), 'cool');
    const burnt = createMug();
    assert.equal(burnt.sip(), 'burn'); assert.equal(burnt.state, 'drinking'); assert.equal(burnt.sip(), 'burn'); assert.equal(burnt.burns, BURNS); assert.equal(burnt.state, 'burnt'); assert.equal(burnt.sip(), null); assert.equal(burnt.sips, 0);
    const blown = createMug(); let blows = 0; while (blown.temp > TOO_HOT) { blown.blow(); blows++; }
    assert.ok(blows >= 3 && blows <= 6, 'a few breaths, not one');
    for (let k = 0; k < SIPS; k++) assert.equal(blown.sip(), 'good');
    assert.equal(blown.state, 'done'); assert.equal(blown.burns, 0);
    const waited = createMug(); let t = 0; while (waited.temp > TOO_HOT) { waited.tick(.5); t += .5; }
    assert.ok(t > 10 && t < 40, 'the cold air does it in under a minute'); assert.equal(waited.sip(), 'good');
    const cold = createMug(); for (let k = 0; k < 400 && cold.state === 'drinking'; k++) cold.tick(.5);
    assert.equal(cold.state, 'cold'); assert.equal(cold.sip(), null);
    const late = createMug({ temp: TOO_COLD - 2 }); assert.equal(late.sip(), 'cool'); assert.equal(late.sips, 1, 'a lukewarm sip still counts');
});
