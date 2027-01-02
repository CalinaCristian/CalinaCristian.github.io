import assert from 'node:assert/strict';
import test from 'node:test';

globalThis.location = { hostname: '', search: '' };
globalThis.document = { querySelector: () => null };
const { DriveMethods } = await import('../src/game-drive.js');

function drive(touch, minimap, gaps) {
    const dash = [], map = [], samples = [];
    const game = Object.assign(new DriveMethods(), {
        player: { x: 0, z: 4, heading: 1 },
        opts: { minimap }, world: { pois: [] }, touch,
        minimap: { draw({ cx }) { map.push(cx); } },
        drawRouteOverlay(ctx, canvas, view) { assert.equal(view.cx, map.at(-1)); },
        drawCarScreen(street) { dash.push(this.player.x); assert.equal(street, 'Basarab ' + this.player.x); },
    });
    let now = 0;
    for (let i = 0; i < 120; i++) {
        now += gaps[i % gaps.length];
        game.player.x = now;
        game.updateDriveDisplays(now, 'Basarab ' + now, '57%');
        assert.ok(map.at(-1) !== now || dash.at(-1) !== now, 'redraw at most one display per frame');
        if (i > 2) samples.push([now - dash.at(-1), now - map.at(-1)]);
    }
    return { dash, map, samples };
}

test('Basarab at 20 FPS keeps the dashboard and minimap moving on alternate frames', () => {
    const { dash, map } = drive(false, true, [50]);
    assert.equal(dash.length, 60);
    assert.equal(map.length, 60);
    assert.deepEqual(dash.slice(0, 3), [50, 150, 250]);
    assert.deepEqual(map.slice(0, 3), [100, 200, 300]);
});

test('variable frame times and slow touch devices cannot starve either display', () => {
    for (const touch of [false, true]) for (const gaps of [[34], [16, 34, 50, 67, 16], [130]]) {
        const { dash, map, samples } = drive(touch, true, gaps);
        for (const [a, b] of samples) assert.ok(a < (touch ? 125 : 50) + Math.max(...gaps) && b < (touch ? 100 : 33) + Math.max(...gaps));
        for (const [events, min] of [[dash, touch ? 125 : 50], [map, touch ? 100 : 33]]) {
            for (let i = 1; i < events.length; i++) assert.ok(events[i] - events[i - 1] >= min);
        }
    }
});

test('with the minimap off the dashboard uses its own full refresh budget', () => {
    const { dash, map } = drive(false, false, [50]);
    assert.equal(dash.length, 120);
    assert.equal(map.length, 0);
});
