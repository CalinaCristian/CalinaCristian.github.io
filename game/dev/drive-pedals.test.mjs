import assert from 'node:assert/strict';
import test from 'node:test';
import { Input } from '../src/input.js';
import { Player } from '../src/player.js';

globalThis.location = { hostname: '', search: '' };
const { DriveMethods } = await import('../src/game-drive.js');
const { RoadMethods } = await import('../src/game-road.js');

// Use the real pedal listeners and vehicle integration. Only the DOM and scene are stubs.
function setup(speed = 0) {
    const element = () => Object.assign(new EventTarget(), {
        style: {}, classList: { toggle() {}, remove() {}, contains: () => false },
        appendChild() {}, querySelector: () => null,
        querySelectorAll: () => [gas, brake],
    });
    function pedal(name) {
        const label = { textContent: name.toUpperCase() }, fill = { style: {} };
        return Object.assign(element(), {
            label, dataset: { pedal: name }, querySelector: key => key === 'span' ? label : fill,
            getBoundingClientRect: () => ({ bottom: 100, height: 100 }),
        });
    }
    const gas = pedal('gas'), brake = pedal('brake'), host = element();
    globalThis.window = new EventTarget();
    globalThis.document = Object.assign(new EventTarget(), {
        body: element(), createElement: element, getElementById: () => null,
        querySelector: q => q === '#touch' ? host : null, querySelectorAll: () => [],
    });
    const input = new Input();
    input.bindTouch(document);
    const car = Object.assign(Object.create(Player.prototype), {
        x: 0, z: 0, speed, maxSpeed: 38, steer: 0, steerVisual: 0, heading: 0,
        bob: 0, shake: 0, collisionCd: 0, followSurface() {}, collide() {}, collidePeds() {}, updateRig() {},
    });
    function step(n = 1) { for (let i = 0; i < n; ++i) car.update(1 / 60, input); }
    function touch(el, type, y = 0, id = 1) {
        el.dispatchEvent(Object.assign(new Event(type), { changedTouches: [{ identifier: id, clientY: y }] }));
    }
    return { input, car, step, gas, brake, touch };
}

test('a pedal press at any pressure while moving stops and holds in either direction', () => {
    for (const speed of [-5, 5]) for (const y of [0, 50, 100]) {
        const { car, step, brake, touch } = setup(speed);
        touch(brake, 'touchstart', y);
        step(150);
        assert.equal(car.speed, 0);
        assert.equal(brake.label.textContent, 'BRAKE');
        touch(brake, 'touchmove', 100 - y);
        step(10);
        assert.equal(car.speed, 0);
        touch(brake, 'touchend'); step();
        assert.equal(brake.label.textContent, 'REV');
        touch(brake, 'touchstart', y); step(5);
        assert.ok(car.speed < 0 && car.pedal > 0);
        touch(brake, 'touchend'); step(60);
        assert.equal(car.speed, 0);
    }
});

test('physical pedal pressure scales gas, brake and reverse, including when sliding', () => {
    for (const [speed, name, direction] of [[0, 'gas', 1], [4, 'brake', -1], [0, 'brake', -1]]) {
        const g = setup(speed);
        g.touch(g[name], 'touchstart', 100); g.step(4);
        const light = g.car.speed - speed;
        assert.ok(light * direction > 0);
        assert.equal(Math.abs(g.car.pedal), 0.35);
        g.touch(g[name], 'touchmove', 0); g.step(4);
        assert.ok((g.car.speed - speed - light) * direction > Math.abs(light));
        assert.equal(Math.abs(g.car.pedal), 1);
    }
});

test('overlapping pedals, cancelled touches and mouse releases cannot leave reverse held', () => {
    const { gas, brake, touch, step, car, input } = setup();
    touch(gas, 'touchstart'); touch(brake, 'touchstart', 0, 2); step();
    touch(gas, 'touchend'); step();
    assert.equal(car.speed, 0);
    touch(brake, 'touchcancel', 0, 2); step();
    brake.dispatchEvent(new Event('mousedown')); step(3);
    assert.ok(car.speed < 0);
    brake.dispatchEvent(new Event('mouseleave'));
    assert.equal(input.throttle, 0);
    touch(gas, 'touchstart'); window.dispatchEvent(new Event('blur'));
    touch(gas, 'touchmove'); step();
    assert.equal(input.throttle, 0);
    touch(brake, 'touchstart'); // the rented bike reads the controls without updating a car
    assert.ok(input.brake && !input.throttle);
});

test('a brake press during refuelling or a wheel clamp cannot select reverse after release of the car', () => {
    const { brake, touch, input, car, step } = setup();
    touch(brake, 'touchstart');
    input.drivePedals(car.speed, true);
    step(5);
    assert.equal(car.speed, 0);
    assert.equal(brake.label.textContent, 'BRAKE');
    touch(brake, 'touchend'); step();
    assert.equal(brake.label.textContent, 'REV');
});

test('Space and scripted brakes stop without crossing zero, S backs away after contact with signed steering', () => {
    for (const speed of [-0.01, 0, 0.01]) {
        const { input, car, step } = setup(speed);
        input.keys.add('Space'); input.keys.add('KeyS'); step(6);
        assert.equal(car.speed, 0);
        car.update(0, { brake: true, throttle: 0, steer: 0 });
        assert.equal(car.speed, 0);
    }
    for (const direction of [-1, 1]) {
        const { input, car, step } = setup(-direction);
        car.contactAge = 0;
        input.keys.add(direction > 0 ? 'KeyW' : 'KeyS'); input.keys.add('KeyD');
        step(4);
        assert.ok(direction * car.speed > 0 && direction * car.heading < 0);
    }
});

test('U is a single press at an eligible closure, never a deferred turn', () => {
    const { input, car } = setup();
    const g = Object.assign(new DriveMethods(), {
        input, state: 'drive', player: car, hud: { prompt() {} }, turns: 0, stopPois: [],
        closures: [{}], closureStopT: 0, updateClosures: RoadMethods.prototype.updateClosures,
        updateFuelStops: () => null, uTurn() { this.turns++; },
    });
    car.atLevel = () => false;
    const tick = () => g.driveInteractions(0.01, 0);
    input.actions.add('KeyU'); tick();
    g.closureStopT = 3; tick();
    assert.equal(g.turns, 0);
    input.actions.add('KeyU'); tick(); tick();
    assert.equal(g.turns, 1);
});
