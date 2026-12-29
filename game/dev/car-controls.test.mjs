import test from 'node:test';
import assert from 'node:assert/strict';
import { Input } from '../src/input.js';

globalThis.location = { hostname: '', search: '' };
const { DriveMethods } = await import('../src/game-drive.js');
const { FootMethods } = await import('../src/game-foot.js');
const { RoadMethods } = await import('../src/game-road.js');
const { MenuMethods } = await import('../src/game-menus.js');
const { localDebug } = await import('../src/game-common.js');

test('B colliders requires an explicit local debug session', async () => {
    for (const hostname of ['localhost', '127.0.0.1', '[::1]']) {
        for (const search of ['', '?notrack', '?dev=0', '?dev=false'])
            assert.equal(localDebug({ hostname, search }), false);
        assert.equal(localDebug({ hostname, search: '?notrack&dev=1' }), true);
    }
    for (const hostname of ['cristiancalina.com', 'calinacristian.github.io', 'localhost.example.org'])
        assert.equal(localDebug({ hostname, search: '?dev=1' }), false);
    const { DebugMethods } = await import('../src/game-debug.js');
    const g = Object.assign(new DebugMethods(), { debug: { overlay: false } });
    g.setDebugOverlay(true);
    assert.equal(g.debug.overlay, false);
    assert.equal(g.debugLines, undefined);
});

// Exercise the actual key listeners, action dispatch and car state transitions with no WebGL.
function game() {
    const noop = () => {};
    globalThis.window = new EventTarget();
    globalThis.document = Object.assign(new EventTarget(), {
        getElementById: id => id === 'onfoot-css' ? {} : null,
        body: { classList: { add: noop, remove: noop } },
    });
    const g = Object.assign(new FootMethods(), {
        driveInteractions: DriveMethods.prototype.driveInteractions,
        updateFuelStops: RoadMethods.prototype.updateFuelStops, nearestStation: RoadMethods.prototype.nearestStation,
        updateClosures: () => null, towTruck() { this.towed = true; }, doorReach: () => 7,
        state: 'drive', input: new Input(), city: { id: 'seattle' }, fuel: 10, stopPois: [], visited: new Set(),
        player: { speed: 0, x: 0, z: 0, fx: 0, fz: -1 }, foot: { enter(x, z) { Object.assign(this, { x, z }); } },
        carBody: { position: { set: noop }, rotation: { set: noop }, userData: {} },
        camera: {}, world: {}, scene: { add: noop }, traffic: {}, nav: {}, flags: {}, frameClock: { getDelta: noop },
        setDriveRigShown: noop, talkData: noop, talkTarget: noop, streetChatter: noop,
        audio: { blip: noop, pump: noop }, hud: { prompt(text) { this.text = text; }, toast: noop, setLimit: noop, setSpeed: noop },
        enterOffice(stop) { this.office = stop.id; this.state = 'office'; }, completeChapter() { this.state = 'card'; },
        tick(code) {
            if (code) for (const type of ['keydown', 'keyup']) window.dispatchEvent(Object.assign(new Event(type), { code }));
            if (this.state === 'drive') this.driveInteractions(0.01, Math.abs(this.player.speed));
            else if (this.state === 'foot') this.footInteractions(0.01);
        },
    });
    return g;
}
const office = { stop: { id: 'one', company: 'Office' }, poi: { x: 0, z: 0 } };
const pump = { x: 0, z: 0, price: 3, brand: 'Fuel' };

for (const key of ['KeyE', 'Enter', 'NumpadEnter']) test(key + ' makes one transition per press in Story and Explore', () => {
    for (const active of [false, true]) {
        const g = game();
        g.explore = { active };
        g.tick(); assert.match(g.hud.text, /<kbd>E<\/kbd> Get out/);
        if (key !== 'KeyE') g.stopPois = [office]; // dedicated shortcut even at another action
        g.tick(key); assert.equal(g.state, 'foot');
        g.tick(); assert.match(g.hud.text, /<kbd>E<\/kbd> Get in/);
        g.tick(key); assert.equal(g.state, 'drive');
        assert.equal(g.input.actions.size, 0);
    }
});

test('E follows the displayed office before airport, pump and exit', () => {
    const g = game();
    g.stations = [pump]; g.airport = { x: 0, z: 0 }; g.ch = { stop: 'otopeni' };
    g.stopPois = [office, { ...office, stop: { id: 'two', company: 'Other' } }];
    g.tick(); assert.match(g.hud.text, /Office/);
    g.tick('KeyE'); assert.equal(g.office, 'one');
    g.state = 'drive'; g.stopPois = [];
    g.tick('KeyE'); assert.equal(g.state, 'card'); assert.ok(!g.refuel);
});

test('E refuels or tows, with no deferred exit after refuelling or a closure', () => {
    const g = game(); g.stations = [pump];
    g.tick('KeyE'); assert.equal(g.refuel.st, pump);
    g.tick('KeyE'); g.tick('Enter'); assert.equal(g.state, 'drive');
    g.refuel = null; g.stations = [{ ...pump, x: 80 }];
    g.updateClosures = () => 'Turn around'; g.tick('KeyE');
    g.updateClosures = () => null; g.tick(); assert.equal(g.state, 'drive');
    g.fuel = 0;
    for (const code of ['KeyE', 'KeyT']) {
        g.towed = false; g.tick(code);
        assert.match(g.hud.text, /<kbd>E<\/kbd> Call tow truck/);
        assert.ok(g.towed); assert.equal(g.state, 'drive');
    }
});

test('moving in either direction or standing away from the door cannot queue a car switch', () => {
    const g = game();
    for (const speed of [-1.51, 1.51]) {
        g.player.speed = speed; g.tick('KeyE'); assert.equal(g.hud.text, null);
        g.player.speed = 0; g.tick(); assert.equal(g.state, 'drive');
    }
    g.tick('KeyE'); const x = g.foot.x; g.foot.x = 5;
    g.tick('NumpadEnter'); g.foot.x = x; g.tick(); assert.equal(g.state, 'foot');
    g.stopPois = [office]; g.foot.x = 5; g.tick('KeyE'); assert.equal(g.state, 'office');
});

test('the touch action follows the prompt and clears held controls when changing modes', () => {
    const g = game(), button = new EventTarget();
    g.touch = true;
    button.classList = document.body.classList;
    document.body.classList.contains = () => false;
    document.querySelector = selector => selector === '[data-btn=act]' ? button : null;
    document.querySelectorAll = () => [];
    g.input.bindTouch(document);
    const tap = () => {
        button.dispatchEvent(new Event('touchstart'));
        button.dispatchEvent(new Event('touchend'));
        g.tick();
    };
    g.input.touch.brake = true;
    tap(); assert.equal(g.state, 'foot'); assert.equal(g.input.touch.brake, false);
    g.input.touch.run = true;
    tap(); assert.equal(g.state, 'drive'); assert.equal(g.input.touch.run, false);
    g.stopPois = [office];
    tap(); assert.equal(g.state, 'office');
});

// Render the actual pause markup and dispatch key events through buildPause's
// listener. Only the menu container and its native button clicks are stubbed.
function pauseMenu() {
    const g = game(), nodes = new Map([['onfoot-css', {}]]), actions = [];
    document.getElementById = id => nodes.get(id);
    document.body.appendChild = node => nodes.set(node.id, node);
    document.createElement = () => Object.assign(new EventTarget(), {
        classList: { contains: () => false }, setAttribute() {},
        querySelector(selector) {
            if (selector === 'details[open]') return this.section;
            if (selector === '[data-pa=map], [data-pa=worldmap]') {
                const id = this.innerHTML.match(/data-pa="(map|worldmap)"/)?.[1];
                return id && { click: () => g.pauseAction(id) };
            }
        },
    });
    for (const name of ['buildPause', 'renderPause', 'pauseItems', 'pauseAction']) g[name] = MenuMethods.prototype[name];
    g.explore = { active: false, openWorldMap: () => actions.push('worldmap') };
    g.photo = {};
    g.fastTravelStatus = () => ({ disabled: false });
    g.toggleMap = () => actions.push('map');
    g.togglePause = open => { if (!open) actions.push('resume'); };
    g.buildPause();
    const el = document.getElementById('pause-menu');
    const buttons = () => {
        g.renderPause();
        const byId = {};
        for (const [, id, attrs, html] of el.innerHTML.matchAll(/<button data-pa="([^"]+)"([^>]*)>(.*?)<\/button>/gs))
            byId[id] = { key: html.match(/<kbd>([^<]+)<\/kbd>/)?.[1], disabled: attrs.includes('disabled'), html };
        return byId;
    };
    const press = (code, repeat = false) => {
        const event = Object.assign(new Event('keydown', { cancelable: true }), { key: code === 'KeyM' ? 'm' : code, code, repeat });
        el.dispatchEvent(event);
        return event;
    };
    return { g, el, actions, buttons, press };
}

test('pause shows the correct driving shortcuts and the same car-exit guard as the keyboard', () => {
    const { g, buttons } = pauseMenu();
    const b = buttons();
    assert.deepEqual(Object.fromEntries(Object.entries(b).filter(([, item]) => item.key).map(([id, item]) => [id, item.key])), {
        resume: 'Esc', map: 'M', 'fast-travel': 'Hold F', 'reset-position': 'R',
        'car-exit': 'E / Enter', headlights: 'L', conditions: 'K',
    });
    assert.equal(b['car-exit'].disabled, false);
    for (const speed of [-1.51, 1.51]) {
        g.player.speed = speed;
        assert.ok(buttons()['car-exit'].disabled);
        g.pauseAction('car-exit'); assert.equal(g.state, 'drive');
    }
    g.player.speed = 0; g.refuel = {};
    assert.ok(buttons()['car-exit'].disabled);
    g.pauseAction('car-exit'); assert.equal(g.state, 'drive');
    g.refuel = null; g.pauseAction('car-exit'); assert.equal(g.state, 'foot');
    assert.ok(!buttons()['car-exit']);
});

test('pause routes M once to the local or world map and keeps Escape inside an expanded section first', () => {
    const { g, el, actions, buttons, press } = pauseMenu();
    for (const active of [false, true]) {
        g.explore.active = active;
        const bindings = Object.entries(buttons()).filter(([, b]) => b.key === 'M').map(([id]) => id);
        const target = active ? 'worldmap' : 'map';
        assert.deepEqual(bindings, [target]);
        press('KeyM');
        assert.equal(actions.at(-1), target);
        const count = actions.length;
        press('KeyM', true);
        g._pauseView = 'settings'; press('KeyM');
        assert.equal(actions.length, count);
    }
    let focused = false;
    g._pauseView = 'main';
    el.section = { open: true, querySelector: () => ({ focus: () => { focused = true; } }) };
    const count = actions.length;
    assert.ok(press('Escape').defaultPrevented);
    assert.equal(el.section.open, false); assert.ok(focused);
    assert.equal(actions.length, count);
    el.section = null; press('Escape');
    assert.equal(actions.at(-1), 'resume');
});

test('foot, drone, tourist and touch menus advertise only applicable shortcuts', () => {
    const { g, buttons, el } = pauseMenu();
    g.state = 'foot'; g.carBody.parent = g.scene;
    let b = buttons();
    assert.equal(b['car-return'].key, 'V'); assert.equal(b['car-call'].key, 'T');
    assert.equal(b.drone.key, 'G'); assert.equal(b.photo.key, 'P'); assert.ok(!b.headlights);
    g.explore.drone = { active: true };
    b = buttons();
    assert.equal(b['drone-land'].key, 'G'); assert.ok(!b.drone);
    assert.equal(b['car-call'].key, undefined);
    g.state = 'drive'; b = buttons(); assert.ok(!b['car-exit'] && !b.headlights);
    g.state = 'spot'; g.explore.drone.active = false; b = buttons();
    assert.ok(!b['car-return'] && !b['car-call'] && !b['car-exit']);
    assert.equal(b.worldmap?.key, undefined);
    g.touch = true; g.state = 'drive'; b = buttons();
    assert.doesNotMatch(el.innerHTML, /<kbd>/);
    assert.match(b['car-exit'].html, /Get out of the car/);
    assert.match(b.headlights.html, /Off/);
});
