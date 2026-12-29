import test from 'node:test';
import assert from 'node:assert/strict';
import { worldMapKey } from '../src/explore.js';
import { PhotoMode, canOpenGamePhoto } from '../src/photo.js';

function key(code, target = { tagName: 'BUTTON' }) {
    return {
        code, target, prevented: false, stopped: false,
        preventDefault() { this.prevented = true; },
        stopPropagation() { this.stopped = true; },
    };
}
const editors = [
    { tagName: 'INPUT', type: 'search' },
    { tagName: 'TEXTAREA' },
    { tagName: 'SELECT' },
    { tagName: 'DIV', isContentEditable: true },
];

test('map search accepts M and F anywhere, including as the first letter, and Escape still closes', () => {
    const input = { keys: new Set() };
    for (const target of editors) {
        const map = { open: true, close() { this.open = false; } };
        for (const code of ['KeyM', 'KeyF', 'Space', 'KeyM', 'Enter']) {
            const e = key(code, target);
            worldMapKey(e, map, input);
            assert.ok(map.open && !e.prevented && !e.stopped);
        }
        const esc = key('Escape', target);
        worldMapKey(esc, map, input);
        assert.ok(!map.open && esc.prevented && esc.stopped);
    }
    assert.equal(input.keys.size, 0);
});

test('outside search M closes the map, only F carries through to hold-to-travel', () => {
    for (const code of ['KeyM', 'KeyF', 'Escape']) {
        const input = { keys: new Set() }, e = key(code);
        const map = { open: true, close() { this.open = false; input.keys.clear(); } };
        worldMapKey(e, map, input);
        assert.ok(!map.open && e.prevented && e.stopped);
        assert.deepEqual([...input.keys], code === 'KeyF' ? ['KeyF'] : []);
    }
});

function pressPhoto(game, e = key('KeyP')) {
    let opened = false;
    PhotoMode.prototype._key.call({
        q: {}, hotkey: 'KeyP', o: { canOpen: () => canOpenGamePhoto(game) },
        open() { opened = true; },
    }, e);
    assert.equal(e.prevented, opened);
    assert.equal(e.stopped, opened);
    return opened;
}

test('capture-phase photo shortcut respects pause, maps, dialogs and conditions in all playable camera modes', () => {
    for (const state of ['foot', 'office', 'spot']) {
        assert.equal(pressPhoto({ state }), true);
        for (const overlay of [
            { _pauseOpen: true }, { condOpen: true }, { mapOpen: true },
            { explore: { map: { isOpen: true } } }, { hud: { panelOpen: true } },
        ]) assert.equal(pressPhoto({ state, ...overlay }), false);
        for (const target of [...editors, { tagName: 'BUTTON', closest: sel => sel === '#controls-dialog' }]) {
            assert.equal(pressPhoto({ state }, key('KeyP', target)), false);
        }
    }
    assert.equal(pressPhoto({ state: 'spot', spot: { ui: { panelOpen: true } } }), false);
    assert.equal(pressPhoto({ state: 'drive' }), false);
    assert.equal(pressPhoto({ state: 'menu' }), false);
});
