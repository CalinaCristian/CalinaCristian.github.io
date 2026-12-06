// Pike Place: the Gum Wall mark and the line at the first Starbucks (pure logic).
import test from 'node:test';
import assert from 'node:assert/strict';
import { MARK_PIECES, MARK_SIZE, MARK_TOLERANCE, MARK_SHAPES, MARK_LETTERS, markPoints, markOffsets, markHit } from '../../src/spots/gum-mark.js';
import { CUP_NAMES, OVERHEARD, offerNames, wrongName, overhear, queueBatches } from '../../src/spots/coffee-queue.js';

const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

test('every gum mark is eight guide points inside the guide, far enough apart to tell one piece from the next', () => {
    assert.ok(MARK_SHAPES.includes('heart')); assert.ok(MARK_LETTERS.length >= 20); assert.ok(!MARK_LETTERS.includes('heart'));
    for (const shape of MARK_SHAPES) {
        const pts = markPoints(shape), off = markOffsets(shape);
        assert.equal(pts.length, MARK_PIECES, shape);
        for (const [u, v] of pts) assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1, shape);
        for (const [x, y] of off) assert.ok(Math.abs(x) <= MARK_SIZE[0] / 2 + 1e-9 && Math.abs(y) <= MARK_SIZE[1] / 2 + 1e-9, shape);
        for (let i = 0; i < off.length; i++) for (let j = i + 1; j < off.length; j++)
            assert.ok(Math.hypot(off[i][0] - off[j][0], off[i][1] - off[j][1]) > MARK_TOLERANCE, `${shape}: points ${i} and ${j} share a piece`);
    }
    assert.deepEqual(markPoints('B'), markPoints('B'), 'the guide is the same every time');
    assert.throws(() => markPoints('?'));
});

test('a piece counts on the nearest open guide point, once, and strays do not count', () => {
    const off = markOffsets('heart'), filled = off.map(() => false);
    assert.equal(markHit(off, filled, off[3][0] + .02, off[3][1] - .02), 3);
    filled[3] = true;
    assert.equal(markHit(off, filled, off[3][0], off[3][1]), -1, 'a filled point takes no second piece');
    assert.equal(markHit(off, filled, 2, 2), -1, 'a piece off the guide is a stray');
    assert.equal(markHit(off, filled, off[0][0] + MARK_TOLERANCE * 1.5, off[0][1]), -1);
    off.forEach((p, i) => { if (!filled[i]) { assert.equal(markHit(off, filled, p[0], p[1]), i); filled[i] = true; } });
    assert.ok(filled.every(Boolean));
});

test('the cup never carries the name that was given', () => {
    for (const name of Object.keys(CUP_NAMES)) for (const r of [0, .34, .67, .999]) { const w = wrongName(name, () => r); assert.ok(w && w !== name, name); assert.ok(CUP_NAMES[name].includes(w)); }
    for (const name of ['Zoltan', 'Bo', '', undefined]) { const w = wrongName(name, () => .5); assert.ok(typeof w === 'string' && w.length > 0 && w !== name); }
    const offered = offerNames(seq(.1, .9, .5, .3));
    assert.equal(offered.length, 4); assert.equal(new Set(offered).size, 4); for (const n of offered) assert.ok(CUP_NAMES[n]);
});

test('three different overheard exchanges, and the line empties in three shuffles', () => {
    const talk = overhear(seq(.2, .8, .5));
    assert.equal(talk.length, 3); assert.equal(new Set(talk.map((t) => t[0])).size, 3);
    for (const t of talk) { assert.ok(OVERHEARD.includes(t)); assert.equal(t.length, 2); }
    assert.deepEqual(queueBatches(11), [4, 4, 3]);
    for (let n = 0; n <= 14; n++) { const b = queueBatches(n); assert.equal(b.length, 3); assert.equal(b.reduce((a, c) => a + c, 0), n); assert.ok(b.every((c) => c >= 0)); }
});
