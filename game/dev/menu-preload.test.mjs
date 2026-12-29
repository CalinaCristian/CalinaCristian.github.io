import assert from 'node:assert/strict';
import test from 'node:test';
import { CHAPTERS, CITIES } from '../src/cities.js';
import { bindMenuPreload, canPreloadPlace } from '../src/menu-preload.js';

const pike = { kind:'spot', id:'pike-place', city:'seattle' };
const saved = { kind:'district', id:'bellevue', city:'seattle' };
const next = { kind:'district', id:'grozavesti', city:'bucharest' };
const button = (dataset, id = '') => ({ id, dataset, contains:node => node?.inside });

function setup(t) {
    t.mock.timers.enable({ apis:['setTimeout'] });
    // Keep eligibility deterministic on small CI runners.
    const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    Object.defineProperty(globalThis, 'navigator', { value:{ deviceMemory:8, hardwareConcurrency:8 }, configurable:true });
    t.after(() => {
        if (nav) Object.defineProperty(globalThis, 'navigator', nav);
        else delete globalThis.navigator;
    });
    const calls = [], events = {};
    const menu = { addEventListener(type, fn) { events[type] = fn; } };
    const game = {
        state:'menu', chapters:CHAPTERS, progress:{ done:new Set([CHAPTERS[0].id]) },
        travelConditions: () => ({ tod:'dawn' }),
        r3d:{ primeArrival(place, tod) { calls.push(['programs', place, tod]); } },
        spotsMod:{
            SPOTS:[pike],
            preloadSpot(id) { calls.push(['spot', id]); return Promise.resolve(true); },
            cancelSpotPreload() { calls.push('cancel spot'); },
        },
    };
    const save = { session:{ city:'seattle', freeRoam:{ district:'bellevue' } } };
    const api = bindMenuPreload(game, menu, save, {
        cancelDistrictPreload() { calls.push('cancel district'); },
        preloadDistrict(city, id) {
            calls.push(['district', city.id, id]);
            return Promise.resolve(CITIES[city.id] === city);
        },
    });
    const fire = (type, b, relatedTarget) => events[type]({ type, target:{ closest:() => b }, relatedTarget, button:0 });
    return { ...api, game, save, calls, fire, tick:n => t.mock.timers.tick(n) };
}

test('only a vacant desktop title screen with spare resources can prepare a place', () => {
    const game = { state:'menu' };
    assert.equal(canPreloadPlace(game, {}), true);
    for (const flag of ['world', 'started', 'leaving', '_spotBusy', '_transit', 'lean', 'touch', 'freshPageTravel']) {
        assert.equal(canPreloadPlace({ ...game, [flag]:true }, {}), false, flag);
    }
    assert.equal(canPreloadPlace({ state:'drive' }, {}), false);
    for (const device of [{ deviceMemory:4 }, { hardwareConcurrency:2 }, { connection:{ saveData:true } },
        { connection:{ effectiveType:'slow-2g' } }, { connection:{ effectiveType:'2g' } }]) {
        assert.equal(canPreloadPlace(game, device), false);
    }
});

test('idle selects only the saved session', t => {
    const a = setup(t);
    a.suggest();
    a.tick(500);
    assert.deepEqual(a.calls, ['cancel spot', ['district', 'seattle', 'bellevue'], ['programs', saved, 'dawn']]);
});

test('idle with no session selects the first unfinished district', t => {
    const b = setup(t);
    b.save.session = null;
    b.suggest();
    b.tick(500);
    assert.deepEqual(b.calls, ['cancel spot', ['district', 'bucharest', 'grozavesti'], ['programs', next, 'dawn']]);
});

test('a map selection supersedes the pending idle guess and ignores malformed choices', async t => {
    const { suggest, request, calls, tick } = setup(t);
    suggest();
    assert.equal(await request({ ...pike, key:'spot:pike-place' }), true);
    tick(500);
    for (const place of [null, { ...pike, city:'bucharest' }, { ...pike, id:'absent' },
        { ...next, id:'constructor' }, { ...next, city:'seattle' }]) assert.equal(await request(place), false);
    assert.deepEqual(calls, ['cancel district', ['spot', pike.id], ['programs', pike, 'dawn']]);
});

test('a slow spot module cannot override a newer choice or run after departure', async t => {
    const { game, request, calls } = setup(t), mod = game.spotsMod;
    let finish;
    game.spotsMod = null;
    game.loadSpotsModule = () => new Promise(resolve => { finish = resolve; });
    const pending = request(pike);
    assert.equal(await request(next), true);
    finish(mod);
    assert.equal(await pending, false);
    const later = request(pike);
    game.started = true;
    finish(mod);
    assert.equal(await later, false);
    assert.deepEqual(calls, [['district', 'bucharest', next.id], ['programs', next, 'dawn']]);
});

test('fleeting hovers do no work, a sustained hover or focus prepares once, a press can act early', t => {
    const { fire, calls, tick } = setup(t);
    const ch = button({chapter:'1'}), sp = button({spot:pike.id});
    fire('pointerover', ch);
    tick(100);
    fire('pointerout', ch);
    tick(150);
    assert.deepEqual(calls, []);
    fire('pointerover', sp);
    tick(100);
    fire('pointerout', sp, { inside:true });
    fire('pointerover', sp);
    tick(50);
    fire('pointerdown', sp);
    fire('focusin', sp);
    tick(150);
    assert.deepEqual(calls.splice(0), ['cancel district', ['spot', pike.id], ['programs', pike, 'dawn']]);
    fire('focusin', ch);
    tick(150);
    assert.deepEqual(calls.splice(0), ['cancel spot', ['district', 'bucharest', next.id], ['programs', next, 'dawn']]);
    const resume = button({}, 'continue');
    fire('pointerover', resume);
    fire('pointerdown', resume);
    assert.deepEqual(calls.splice(0), ['cancel spot', ['district', 'seattle', saved.id], ['programs', saved, 'dawn']]);
    fire('focusin', button({}, 'start'));
    tick(150);
    assert.equal(calls[1][2], CHAPTERS[0].district);
});

test('preparation failures do not propagate to menu navigation or suppress CPU work', async t => {
    const { game, request } = setup(t);
    game.r3d.primeArrival = () => { throw new Error('unavailable'); };
    assert.equal(await request(next), true);
    game.spotsMod.preloadSpot = () => Promise.reject(new Error('offline'));
    assert.equal(await request(pike), false);
});
