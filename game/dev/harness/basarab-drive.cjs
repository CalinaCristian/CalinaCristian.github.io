#!/usr/bin/env node
// Basarab, Grozăvești. From the repository root, with Playwright and installed Chrome:
//   node game/dev/harness/basarab-drive.cjs . <out-dir>
//   node game/dev/harness/basarab-drive.cjs . <out-dir> --accelerated
// Optional --direction=ne or --direction=sw. Each direction gets a fresh page, a start
// screenshot and a JSON file (raw frames and [p50, p95, p99, max] summaries, times in ms).
// High (or --quality=ultra), 2560×1440, summer season. Default: 15:00 snow, 400 m in 18 s (~80 km/h).
// --rush-hour uses 08:00 clear, --accelerated covers nearly the entire bridge in that traffic.
// --minimap turns on the HUD map alongside the dashboard navigation.
// The driver follows a scripted distance along packed road edges before each real
// player update. The physics seed is 17 m/s in both cases, independent of route
// speed. Traffic, collisions, cockpit, HUD, mirror and rendering still run. This
// measures frame pacing, not manual handling or uninterrupted driving by traffic AI.
// JS includes synchronous render submission. Subtimers nest and must not be summed.
// GPU samples are asynchronous, optional and may be discarded on disjoint events.
// Compare the same mode, device and browser with no competing GPU workloads.
const fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const { parseArgs } = require('node:util');
const { chromium } = require('playwright');

const { positionals, values } = parseArgs({ allowPositionals: true, options: {
    accelerated: { type: 'boolean' }, direction: { type: 'string' }, quality: { type: 'string', default: 'high' },
    minimap: { type: 'boolean' }, 'rush-hour': { type: 'boolean' },
} });
if (!['high','ultra'].includes(values.quality)) throw Error('Expected --quality=high or --quality=ultra');
if (positionals.length > 2 || (values.direction !== undefined && !['ne', 'sw'].includes(values.direction)) ||
    (values.accelerated && values['rush-hour'])) throw Error('Expected [repo-root] [out-dir] [--accelerated|--rush-hour] [--direction=ne|sw] [--quality=high|ultra] [--minimap]');
const root = path.resolve(positionals[0] || '.'), out = path.resolve(positionals[1] || 'game/dev/harness/report/basarab-drive');
const mode = values.accelerated ? 'accelerated' : values['rush-hour'] ? 'rush' : 'span';
const conditions = mode !== 'span' ? { hour: 8, weather: 'clear', lane: 0 } : { hour: 15, weather: 'snow', lane: 1 };
const directions = {
    ne: { roads: [122, 127, 385, 386, 364, 363, 360, 362, 361, 365], node: 286, offset: 1075 },
    sw: { roads: [253, 389, 388, 179, 178, 128], node: 1014, offset: 235 },
};
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json',
    '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.gz': 'application/gzip' };
const server = http.createServer((req, res) => {
    const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    fs.readFile(file, (err, data) => {
        res.writeHead(err ? 404 : 200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
        res.end(err ? 'missing' : data);
    });
});

// Install before main.js binds the game loop. Other RAF callbacks run untouched.
function installTimer() {
    const raf = window.requestAnimationFrame.bind(window);
    const t = window.basarab = { on: false, frames: [], pending: [], disjoint: 0 };
    t.poll = () => {
        const { gl, ext } = t;
        if (!ext) return;
        if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
            t.disjoint++;
            for (const { query } of t.pending) gl.deleteQuery(query);
            t.pending.length = 0;
        }
        while (t.pending.length && gl.getQueryParameter(t.pending[0].query, gl.QUERY_RESULT_AVAILABLE)) {
            const { query, frame } = t.pending.shift();
            frame.gpu = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
            gl.deleteQuery(query);
        }
    };
    window.requestAnimationFrame = cb => raf(stamp => {
        if (!t.on || cb !== window.game?.loop) return cb(stamp);
        t.poll();
        const { gl, ext } = t, query = ext && gl.createQuery();
        const f = t.cur = { stamp, gap: t.last == null ? null : stamp - t.last, gpu: null, tram: 0, cell: 0, reindex: 0, renderMirror: 0, drawCarScreen: 0 };
        if (query) gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
        const before = performance.now();
        try { return cb(stamp); }
        finally {
            f.js = performance.now() - before;
            if (query) { gl.endQuery(ext.TIME_ELAPSED_EXT); t.pending.push({ query, frame: f }); }
            const { drawCalls, triangles } = game.r3d.stats;
            Object.assign(f, { calls: drawCalls, tris: triangles, edge: game.player.supportEdge?.road, y: game.player.surfY,
                dashAge: performance.now() - game._screenDrawn, mapAge: game.opts.minimap ? performance.now() - game._mapDrawn : null,
                dtProbe: game.traffic._dt, lod: game.traffic.stats.lodVehicles });
            t.last = stamp; t.frames.push(f); t.cur = null;
            if (f.s >= t.end || game.state !== 'drive') t.on = false;
        }
    });
}

// Build a connected directed chain and fail loudly if new data no longer
// covers the reference span. Place the car now to let nearby assets warm up.
async function positionCar({ roads, node, offset, lane, accelerated }) {
    const g = game, p = g.player, t = window.basarab;
    const list = g.world.graph.edges.filter(e => roads.includes(e.road)), byStart = new Map(list.map(e => [e.a.id, e]));
    const route = [];
    let total = 0;
    while (byStart.has(node)) {
        const e = byStart.get(node);
        byStart.delete(node);
        route.push({ e, start: total, end: total + e.len });
        total += e.len;
        node = e.b.id;
    }
    if (accelerated) offset = 12;
    t.end = accelerated ? total - 12 : offset + 400;
    if (!Number.isFinite(total) || total < t.end + 5 || t.end <= offset || !route.length || route.at(-1).e.road !== roads.at(-1))
        throw Error('Basarab route changed. Check the reference road IDs, start node and span.');
    // Exercise the generated widths even when the timed span starts past the
    // ramp. The first height samples are at street level, before the railing.
    if (route[0].e.a.id === 286) {
        const { laneDividers } = await import('/game/src/road-markings.js');
        const section = (e, s) => {
            const left = -e.wL - g.world.sideExtra(e, -1, s), right = e.wR + g.world.sideExtra(e, 1, s);
            const paint = [];
            laneDividers(e, g.world.sideExtra, false, off => paint.push(typeof off === 'function' ? off(s) : off));
            const a = g.traffic.laneOffset(e, 0, 1, s), b = g.traffic.laneOffset(e, 1, 1, s);
            const xs = [left, a, ...paint, b, right];
            if (xs.length !== 5 || !(right - left >= 6.99) ||
                xs.some((x, i) => !(Math.abs(x - (left + i * (right - left) / 4)) < .001)))
                throw Error('Uneven Basarab lanes at edge ' + e.id + ' station ' + s + ': ' + xs);
            return xs;
        };
        let last, count = 0;
        for (const { e } of route) {
            if (e.sourceBridgeGrade?.modelId !== 'pasaj-west-northbound-ascent') break;
            const start = section(e, 0), end = section(e, e.len);
            section(e, e.len / 2);
            if (last && start.some((x, i) => Math.abs(x - last[i]) > .001))
                throw Error('Basarab lane step at node ' + e.a.id + ': ' + last + ' to ' + start);
            if (end.some((x, i) => Math.abs(x - start[i]) > e.len / 12 + .001))
                throw Error('Basarab taper too steep on edge ' + e.id);
            last = end;
            count++;
        }
        if (count < 14) throw Error('Incomplete Basarab northbound ascent coverage: ' + count);
    }
    const point = m => {
        const { e, start } = route.find(q => q.end >= m);
        const off = g.traffic.laneOffset(e, lane, 1, m - start);
        return { e, x: e.a.x + (m - start) * e.dirx + off * e.nx, z: e.a.z + (m - start) * e.dirz + off * e.nz };
    };
    const start = point(offset), update = p.update;
    p.place(start.x, start.z, Math.atan2(-start.e.dirx, -start.e.dirz), start.e);
    g.traffic.clearForPlayer(p, { r: 10, ahead: 28, behind: 13 });
    p.update = function (...args) {
        if (t.cur) {
            const now = performance.now();
            t.started ??= now;
            const m = t.cur.s = Math.min(t.end, offset + (now - t.started) * (t.end - offset) / 18000);
            const pt = point(m), look = point(m + 5);
            Object.assign(this, { x: pt.x, z: pt.z, heading: Math.atan2(pt.x - look.x, pt.z - look.z), speed: 17, supportEdge: pt.e });
        }
        return update.apply(this, args);
    };
    return { roads, lane, edges: route.length, total, offset, end: t.end, kmh: (t.end - offset) / 18 * 3.6 };
}

function startTiming() {
    const g = game, p = g.player, a = g.traffic, t = window.basarab;
    const gl = t.gl = g.r3d._renderer.getContext(), device = gl.getExtension('WEBGL_debug_renderer_info');
    t.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    function wrap(obj, method, name = method, cell) {
        const original = obj?.[method];
        if (typeof original !== 'function') return;
        obj[method] = function (...args) {
            const f = t.cur;
            if (!f || (name === 'tram' && !args[0].tram)) return original.apply(this, args);
            const n = cell?.updates, before = performance.now();
            try { return original.apply(this, args); }
            finally {
                f[name] = (f[name] || 0) + performance.now() - before;
                if (cell && n !== cell.updates) f.reindex += cell.visibleIndices;
            }
        };
    }
    wrap(a, 'update', 'traffic'); wrap(a.peds, 'update', 'peds'); wrap(a, 'placeOnLane', 'tram'); wrap(a, 'overlapGuard');
    wrap(p, 'update', 'player'); wrap(p.hands, 'update', 'hands'); wrap(g.hud, 'update', 'hud'); wrap(g, 'drawFrame', 'draw');
    for (const name of ['collide', 'followSurface', 'surfaceAt', 'renderMirror']) wrap(p, name);
    wrap(g, 'drawCarScreen'); wrap(g.r3d, 'advanceEnvironment');
    g.scene.traverse(obj => {
        const cell = obj.userData.cellFrustum;
        if (cell) for (const name of ['onBeforeRender', 'onBeforeShadow']) wrap(obj, name, 'cell', cell);
    });
    t.on = true;
    return { device: device && gl.getParameter(device.UNMASKED_RENDERER_WEBGL), resolution: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        query: !!t.ext, quality: g.r3d.stats.quality, vehicles: a.vehicles.length, people: a.peds.list.length, warm: !!g.r3d._lightWarm?.done };
}

async function finish() {
    const t = window.basarab;
    for (let i = 0; i < 20 && t.pending.length; i++) { await new Promise(requestAnimationFrame); t.poll(); }
    for (const { query } of t.pending) t.gl.deleteQuery(query);
    return { frames: t.frames, disjoint: t.disjoint, state: game.state, quality: game.r3d.stats.quality };
}

function percentiles(values) {
    const samples = values.filter(Number.isFinite).sort((a, b) => a - b);
    return samples.length ? [.5, .95, .99, 1].map(q => +samples[Math.ceil(q * samples.length) - 1].toFixed(3)) : null;
}

async function measure(browser, base, direction) {
    const name = mode + '-' + direction + (values.quality === 'high' ? '' : '-' + values.quality) + (values.minimap ? '-minimap' : ''), errors = [];
    const page = await browser.newPage({ viewport: { width: 2560, height: 1440 }, deviceScaleFactor: 1 });
    try {
        page.on('pageerror', e => errors.push(e.message));
        await page.addInitScript(installTimer);
        await page.route('**/*', r => r.request().url().startsWith(base + '/') ? r.continue() : r.fulfill({ json: { error: true } }));
        await page.goto(base + '/game/index.html?notrack', { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.game?.explore && game.save);
        await page.evaluate(async () => { await game.save.ready; game.audio.setMuted(true); });
        await page.selectOption('#quality', values.quality, { force: true });
        await page.selectOption('#lookmode', 'off', { force: true });
        if (values.minimap) await page.evaluate(() => { game.opts.minimap = true; game.applyOpts(); });
        const started = Date.now();
        const ok = await page.evaluate(async ({ hour, weather }) => {
            game.setRoamHour(hour); game.setRoamWeather(weather); game.setRoamSeason('summer');
            return game.startFreeRoam('grozavesti', { tod: 'h' + hour, weather, season: 'summer' });
        }, conditions);
        if (ok === false) throw Error('Could not open Grozăvești');
        await page.waitForFunction(() => game.state === 'drive');
        const loadMs = Date.now() - started;
        await page.waitForFunction(() => game.r3d._lightWarm?.done || game.r3d.lean, null, { timeout: 90000 });
        const route = await page.evaluate(positionCar, { ...directions[direction], lane: conditions.lane, accelerated: !!values.accelerated });
        await page.waitForTimeout(1600);
        await page.screenshot({ path: path.join(out, name + '.jpg'), quality: 90 });
        await page.waitForTimeout(450);
        const env = await page.evaluate(startTiming);
        if (env.quality !== values.quality) throw Error('Expected ' + values.quality + ', got ' + env.quality);
        await page.waitForFunction(() => !window.basarab.on, null, { timeout: 45000 });
        const data = await page.evaluate(finish);
        const frames = data.frames.slice(1); // first timestamp has no previous interval
        if (!frames.length || data.state !== 'drive' || frames.at(-1).s !== route.end)
            throw Error('Drive stopped before the end of the reference span');
        const result = { name, loadMs, device: env.device, minimap: !!values.minimap, n: frames.length, measured: frames.filter(f => f.gpu != null).length,
            disjoint: data.disjoint, vehicles: env.vehicles, people: env.people,
            fps: +(1000 * frames.length / frames.reduce((sum, f) => sum + f.gap, 0)).toFixed(2),
            over25: frames.filter(f => f.gap > 25).length, over50: frames.filter(f => f.gap > 50).length, errors };
        for (const k of ['gap', 'js', 'gpu', 'traffic', 'player', 'draw', 'collide', 'followSurface', 'surfaceAt', 'hands', 'renderMirror',
            'drawCarScreen', 'dashAge', 'mapAge', 'tram', 'peds', 'hud', 'overlapGuard', 'advanceEnvironment', 'cell', 'reindex', 'calls', 'tris'])
            result[k] = percentiles(frames.map(f => f[k]));
        console.log(JSON.stringify(result));
        fs.writeFileSync(path.join(out, name + '.json'), JSON.stringify({ result, env, conditions, route, data, chrome: browser.version() }));
        if (errors.length) process.exitCode = 1;
    } finally { await page.close(); }
}

(async () => {
    fs.mkdirSync(out, { recursive: true });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--mute-audio'] });
    try {
        const base = 'http://127.0.0.1:' + server.address().port;
        for (const direction of values.direction ? [values.direction] : ['ne', 'sw']) await measure(browser, base, direction);
    } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => server.close());
