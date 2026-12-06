// Which prompt E answers on a visit: an offered activity wins over small talk with the person standing at it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SpotSession, TALK_YIELD_M } from '../../src/spots/session.js';

const session = (interactables, tour = null) => { const s = Object.create(SpotSession.prototype); s.spot = { interactables }; s.tour = tour; return s; };
const talkTo = (ped) => ({ kind: 'talk', r: 2.6, ped, get x() { return this.ped.x; }, get z() { return this.ped.z; }, label: 'Talk to them' });
const coin = (extra = {}) => ({ kind: 'activity', x: 0, z: 0, r: 1.5, label: 'Toss a coin to the busker', ...extra });

test('in reach of both, the activity wins even when the person is nearer', () => {
    const act = coin(), talk = talkTo({ x: .6, z: 0 }), s = session([talk, act]);
    assert.equal(s._interactionAt({ x: 1.2, y: 0, z: 0 }), act);
});

test('the people around an activity (a watcher a step outside its reach) hand E to it too', () => {
    const act = coin(), talk = talkTo({ x: 1.5 + TALK_YIELD_M - .2, z: 0 }), s = session([talk, act]);
    assert.equal(s._interactionAt({ x: 1.5 + TALK_YIELD_M + 1, y: 0, z: 0 }), act, 'from beyond them');
    assert.equal(s._interactionAt({ x: 1.8, y: 0, z: 0 }), act, 'from between them and the activity');
});

test('from the person\'s other side, a step beyond the activity\'s reach, E still starts the activity', () => {
    const act = coin(), talk = talkTo({ x: .9, z: 0 }), s = session([talk, act]);
    const p = { x: 1.5 + TALK_YIELD_M - .2, y: 0, z: 0 };
    assert(Math.hypot(p.x, p.z) > act.r, 'the visitor is outside the activity\'s own reach');
    assert.equal(s._interactionAt(p), act);
});

test('talk stays reachable: from further away, with a person who is not at the activity, and when the activity is not on offer', () => {
    const act = coin(), near = talkTo({ x: .9, z: 0 });
    const passer = talkTo({ x: 1.5 + TALK_YIELD_M + .2, z: 0 });
    assert.equal(session([passer, act])._interactionAt({ x: 2.6, y: 0, z: 0 }), passer, 'a passer-by further from the activity than its people stand');
    const far = talkTo({ x: 1.5 + TALK_YIELD_M - .1, z: .5 });
    assert.equal(session([far, act])._interactionAt({ x: 1.5 + 2 * TALK_YIELD_M + .1, y: 0, z: 0 }), far, 'the visitor too far from the activity');
    const done = coin({ cond: () => false });
    assert.equal(session([near, done])._interactionAt({ x: 1.2, y: 0, z: 0 }), near, 'an activity whose condition fails');
    const closed = coin({ tourAvailable: () => false });
    assert.equal(session([near, closed])._interactionAt({ x: 1.5 + TALK_YIELD_M - .2, y: 0, z: 0 }), near, 'a closed activity does not reach beyond its own radius');
    assert.equal(session([near])._interactionAt({ x: 1.2, y: 0, z: 0 }), near, 'no activity here');
});

test('a plaque beside a person does not pull E from further away, and another floor does not count', () => {
    const plaque = { kind: 'plaque', x: 0, z: 0, r: 1.5, label: 'Read the plaque' }, talk = talkTo({ x: .9, z: 0 });
    assert.equal(session([talk, plaque])._interactionAt({ x: 2.6, y: 0, z: 0 }), talk);
    const upstairs = coin({ y: 8 });
    assert.equal(session([talk, upstairs])._interactionAt({ x: 1.2, y: 0, z: 0 }), talk);
});

test('a guided tour\'s arrived stop wins over a nearer activity while the guide stands there', () => {
    const stop = coin({ x: 1, z: 0, label: 'Order at the table' }), other = coin({ x: .2, z: 0 }), guide = { kind: 'guide', x: .1, z: 0, r: 2.6, label: 'Ask the guide' };
    const s = session([guide, other, stop], { state: 'arrive', i: 0, stops: [{ interaction: stop }] });
    assert.equal(s._interactionAt({ x: 0, y: 0, z: 0 }), stop);
});
