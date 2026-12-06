#!/usr/bin/env node
// Time-change cost check (spec 18 R18.14): drives the real conditions panel (K, the 24 h slider, the preset chips) as a
// player would and counts what a change of hour makes the page do: shader compiles / program links, environment (PMREM)
// bakes, GPU object creations, buffer and texture uploads, scene-wide passes, DOM writes, and the JS time of each frame
// and input handler. Software GL hides GPU cost, so the gate is on the counted events, not on the timings.
//
//   node game/dev/harness/time-change-cost.cjs [--place=spot:old-town-lipscani,spot:pike-place,roam:grozavesti]
//        [--repo=<checkout>] [--out=<dir>] [--quality=high] [--profile] [--shots | --shots-only] [--no-gate]
//
// --profile adds a CPU profile (top self-time functions) per place; --shots saves fixed-camera pictures at
// 06:00 / 12:00 / 18:30 / 21:00 / 02:00 (clear weather) for a before / after look comparison.
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

const arg = (name, fallback) => { const a = process.argv.find(v => v.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : fallback; };
const flag = name => process.argv.includes(`--${name}`);
const repo = path.resolve(arg('repo', path.resolve(__dirname, '../../..')));
const out = path.resolve(arg('out', '/tmp/dmcv-time-change-cost'));
const places = arg('place', 'spot:old-town-lipscani,spot:pike-place,roam:grozavesti').split(',').filter(Boolean);
const quality = arg('quality', 'high');
const SHOT_HOURS = [6, 12, 18.5, 21, 2];
// Limits for one settled pass over the control (see README → "Time-change cost").
const LIMITS = {
    stepCompiles: 0, stepEnvBakes: 1, stepCreates: 12,       // one 15 min step
    dragCompiles: 0, dragEnvBakes: 14, dragCreatesPerEvent: 3, // one continuous 24 h drag (≤ one bake per 2 s)
    duskCompiles: 0,                                           // crossing dusk again after one warm crossing
    handlerMs: 4,                                              // JS of one slider input event (uniform-level work only)
};
fs.mkdirSync(out, { recursive: true });

function serve() {
    const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
    const server = http.createServer((q, r) => {
        let f = path.resolve(repo, '.' + decodeURIComponent(q.url.split('?')[0]));
        if (f !== repo && !f.startsWith(repo + path.sep)) { r.writeHead(403).end(); return; }
        if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
        fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(e ? 'missing' : b); });
    });
    return new Promise(res => server.listen(0, '127.0.0.1', () => res(server)));
}

/** page side: GL / frame / handler / DOM counters (installed before any game code) */
function instrument() {
    const C = { compile: 0, link: 0, glTex: 0, glTexDel: 0, glBuf: 0, glBufDel: 0, glFbo: 0, glFboDel: 0, bufBytes: 0, bufUploads: 0, texUploads: 0, texPixels: 0, canvasUploads: 0, dom: 0 };
    const T = window.__tc = { C, frames: [], handlers: [], calls: {} };
    const size = d => (d && typeof d === 'object' && 'byteLength' in d ? d.byteLength : typeof d === 'number' ? d : 0);
    for (const P of [window.WebGL2RenderingContext?.prototype, window.WebGLRenderingContext?.prototype]) {
        if (!P) continue;
        const wrap = (name, before) => { const f = P[name]; if (typeof f !== 'function') return; P[name] = function (...a) { before(a); return f.apply(this, a); }; };
        wrap('compileShader', () => C.compile++); wrap('linkProgram', () => C.link++);
        wrap('createTexture', () => C.glTex++); wrap('deleteTexture', () => C.glTexDel++);
        wrap('createBuffer', () => C.glBuf++); wrap('deleteBuffer', () => C.glBufDel++);
        wrap('createFramebuffer', () => C.glFbo++); wrap('deleteFramebuffer', () => C.glFboDel++);
        wrap('bufferData', a => { C.bufUploads++; C.bufBytes += size(a[1]); });
        wrap('bufferSubData', a => { C.bufUploads++; C.bufBytes += size(a[2]); });
        const tex = a => { C.texUploads++; const s = a.find(v => v && typeof v === 'object'); if (s instanceof HTMLCanvasElement || (window.OffscreenCanvas && s instanceof OffscreenCanvas)) { C.canvasUploads++; C.texPixels += s.width * s.height; } else if (s && s.width) C.texPixels += s.width * s.height; else if (typeof a[3] === 'number' && typeof a[4] === 'number') C.texPixels += a[3] * a[4]; };
        wrap('texImage2D', tex); wrap('texSubImage2D', tex);
    }
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => raf(t => { const t0 = performance.now(); try { return cb(t); } finally { T.frames.push(performance.now() - t0); } });
    const add = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, fn, o) {
        if ((type === 'input' || type === 'change' || type === 'click') && typeof fn === 'function') {
            const g = function (e) { const t0 = performance.now(); try { return fn.call(this, e); } finally { if (e.target?.closest?.('#cond-panel')) T.handlers.push(performance.now() - t0); } };
            return add.call(this, type, g, o);
        }
        return add.call(this, type, fn, o);
    };
    addEventListener('DOMContentLoaded', () => new MutationObserver(l => { C.dom += l.length; }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true }));
}
/** page side: count the calls of the game's own heavy paths (after boot) */
function hook() {
    const T = window.__tc, g = window.game, r = g.r3d;
    const count = (obj, name, key = name) => { const f = obj?.[name]; if (typeof f !== 'function' || f.__tc) return; T.calls[key] ??= 0; const w = function (...a) { T.calls[key]++; return f.apply(this, a); }; w.__tc = true; obj[name] = w; };
    for (const n of ['_buildEnvMap', '_finishEnvMap', '_setNight', 'setVegetation', '_refreshWeather', '_updateAmbient', '_buildPasses', '_syncLampPool', 'setLamps', 'setScene']) count(r, n);
    for (const n of ['setHour', 'setNightLights']) count(g.traffic, n, 'traffic.' + n);
    count(g.spot, 'setConditions', 'spot.setConditions');
    count(g.spot?.spot?.crowd, 'setWeather', 'crowd.setWeather');
    count(g, 'syncConditions'); count(g, 'updateClock');
    // sun.castShadow / light visibility flips change the light state hash: every lit program is looked up again
    T.lightKey = () => { let k = ''; (r.scene || g.scene)?.traverse(o => { if (o.isLight) { let v = true; for (let p = o; p; p = p.parent) if (!p.visible) { v = false; break; } k += (v ? 1 : 0) + (o.castShadow ? 's' : '-'); } }); return k; };
    T.snap = () => { const i = r._renderer.info; return { ...T.C, ...T.calls, programs: i.programs.length, geometries: i.memory.geometries, textures: i.memory.textures, lightKey: T.lightKey(), nFrames: T.frames.length, nHandlers: T.handlers.length }; };
}

const stat = a => { if (!a.length) return { n: 0, worst: 0, median: 0, total: 0, blocked: 0 }; const s = [...a].sort((x, y) => x - y); return { n: a.length, worst: +s.at(-1).toFixed(1), median: +s[s.length >> 1].toFixed(1), total: +a.reduce((x, y) => x + y, 0).toFixed(0), blocked: +a.reduce((x, y) => x + Math.max(0, y - 50), 0).toFixed(0) }; };

async function boot(page, base, place) {
    await page.addInitScript(instrument);
    await page.route(/api\.open-meteo\.com/, r => r.fulfill({ json: { error: true } }));
    await page.goto(base + '/game/index.html?notrack', { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => window.game?.explore && game.save, null, { timeout: 120000 });
    await page.evaluate(async () => { await game.save.ready; game.audio.setMuted(true); });
    await page.selectOption('#quality', quality); await page.selectOption('#lookmode', 'off').catch(() => {});
    const [kind, id] = place.split(':');
    const ok = await page.evaluate(async ([kind, id]) => kind === 'spot' ? await game.enterSpot(id) : await game.startFreeRoam(id, { tod: 'h12', weather: 'clear', season: 'auto' }), [kind, id]);
    if (ok === false) throw new Error('could not open ' + place);
    await page.waitForFunction(k => game.state === (k === 'spot' ? 'spot' : 'drive'), kind, { timeout: 600000 });
    await page.waitForTimeout(3000);
    // the light-state programs are compiled ahead over the first seconds of a scene: the measured changes come after that
    const programs0 = await page.evaluate(() => game.r3d._renderer.info.programs.length), t0 = Date.now();
    await page.waitForFunction(() => typeof game.r3d._stepLightWarm !== 'function' || game.r3d._lightWarm?.done, null, { timeout: 600000, polling: 500 });
    const warm = { programsAtArrival: programs0, programsWarm: await page.evaluate(() => game.r3d._renderer.info.programs.length), waitedMs: Date.now() - t0 };
    await page.evaluate(hook);
    return warm;
}
async function measure(page, name, act, settleMs = 2500) {
    const a = await page.evaluate(() => __tc.snap());
    const t0 = Date.now(); const events = await act() || 1; const actMs = Date.now() - t0;
    await page.waitForTimeout(settleMs);
    const b = await page.evaluate(() => ({ snap: __tc.snap(), frames: __tc.frames.slice(), handlers: __tc.handlers.slice() }));
    const d = {}; for (const k in b.snap) if (typeof b.snap[k] === 'number') d[k] = b.snap[k] - (a[k] || 0);
    const created = Math.max(0, d.glTex) + Math.max(0, d.glBuf) + Math.max(0, d.glFbo);
    return { name, events, actMs, lightFlip: a.lightKey !== b.snap.lightKey, frames: stat(b.frames.slice(a.nFrames)), handlers: stat(b.handlers.slice(a.nHandlers)), counts: d, created };
}
async function slider(page) { const b = await page.locator('#cond-hour').boundingBox(); const pad = 9; return { x: h => b.x + pad + (b.width - 2 * pad) * (h / 23.75), y: b.y + b.height / 2 }; }
async function drag(page, h0, h1, steps, stepMs = 30) {
    const s = await slider(page);
    await page.mouse.move(s.x(h0), s.y); await page.mouse.down();
    for (let i = 1; i <= steps; i++) { await page.mouse.move(s.x(h0 + (h1 - h0) * i / steps), s.y); await page.waitForTimeout(stepMs); }
    await page.mouse.up(); return steps;
}
async function setHour(page, h) { await drag(page, h, h, 1, 10); }

async function run(browser, base, place) {
    const context = await browser.newContext({ viewport: { width: 800, height: 450 } }), page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('crash', () => errors.push('page crashed')); page.setDefaultTimeout(120000);
    const tag = place.replace(/[^a-z0-9]+/gi, '-'), result = { place, quality, errors, scenarios: [] };
    try {
        result.warm = await boot(page, base, place);
        const isSpot = place.startsWith('spot:');
        result.idle = await measure(page, 'idle (panel closed)', async () => {}, 3000);
        await page.keyboard.press('k'); await page.waitForSelector('#cond-panel.show');
        await page.click('#cond-panel [data-wx="clear"]'); await setHour(page, 12); await page.waitForTimeout(4000);
        result.idleOpen = await measure(page, 'idle (panel open, no change)', async () => {}, 3000);
        if (flag('shots') || flag('shots-only')) {
            for (const h of SHOT_HOURS) {
                await setHour(page, h); await page.keyboard.press('k'); await page.waitForTimeout(4000);
                // settled: the night factor reached its end, the reflection bake of this hour is finished and faded in
                await page.waitForFunction(() => { const r = game.r3d, k = game.spot ? game.spot.nightK : r._nightK; const due = Math.abs(r.sunElevation - r._envEl) > 3 && !(r.sunElevation < -14 && r._envEl < -14); return !due && !r._envJob && r._envFade >= 1 && (k === 0 || k === 1); }, null, { timeout: 120000, polling: 250 }); await page.waitForTimeout(1500);
                await page.evaluate(() => { document.body.classList.add('tc-shot'); const s = document.createElement('style'); s.id = 'tc-shot'; s.textContent = '#hud,#spot-ui,#explore-bar,#touch,#minimap,#story-chip,.toast{visibility:hidden!important}'; document.head.appendChild(s); });
                await page.waitForTimeout(400);
                const hh = `${String(Math.floor(h)).padStart(2, '0')}${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;
                await page.locator('canvas').first().screenshot({ path: path.join(out, `${tag}-${hh}.png`) });
                result.shots ??= {}; result.shots[hh] = await page.evaluate(() => ({ el: +game.r3d.sunElevation.toFixed(2), night: !!game.r3d.nightLights, nightK: game.r3d._nightK, spotNightK: game.spot?.nightK ?? null, programs: game.r3d._renderer.info.programs.length, castShadow: game.r3d.sun.castShadow, lampsVisible: game.r3d._lampGroup.visible }));
                await page.evaluate(() => document.getElementById('tc-shot')?.remove());
                await page.keyboard.press('k'); await page.waitForSelector('#cond-panel.show');
            }
            await setHour(page, 12); await page.waitForTimeout(4000);
        }
        if (flag('shots-only')) return result;
        let cdp = null;
        if (flag('profile')) { cdp = await context.newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
        const S = result.scenarios;
        S.push(await measure(page, 'step: one slider click (12:00 → 12:30)', () => setHour(page, 12.5)));
        S.push(await measure(page, 'steps: 8 slider clicks, 30 min each, 150 ms apart', async () => { for (let i = 1; i <= 8; i++) { await setHour(page, 12.5 + i * 0.5); await page.waitForTimeout(150); } return 8; }));
        S.push(await measure(page, 'preset: Night chip', async () => { await page.click('#cond-panel [data-tod="night"]'); }, 4000));
        S.push(await measure(page, 'preset: Noon chip', async () => { await page.click('#cond-panel [data-tod="noon"]'); }, 4000));
        await setHour(page, 0); await page.waitForTimeout(3000);
        S.push(await measure(page, 'drag: 24 h, first pass', () => drag(page, 0, 23.75, 96), 4000));
        await setHour(page, 0); await page.waitForTimeout(3000);
        S.push(await measure(page, 'drag: 24 h, warm', () => drag(page, 0, 23.75, 96), 4000));
        await setHour(page, 14); await page.waitForTimeout(3000);
        S.push(await measure(page, 'dusk: drag 14:00 → 20:00', () => drag(page, 14, 20, 48), 4000));
        S.push(await measure(page, 'dusk: drag 20:00 → 14:00', () => drag(page, 20, 14, 48), 4000));
        await setHour(page, 21); await page.waitForTimeout(500);
        S.push(await measure(page, 'close panel at 21:00 (play resumes at night)', async () => { await page.keyboard.press('k'); }, 5000));
        await page.keyboard.press('k'); await page.waitForSelector('#cond-panel.show'); await setHour(page, 12); await page.waitForTimeout(500);
        S.push(await measure(page, 'close panel at 12:00 (play resumes by day)', async () => { await page.keyboard.press('k'); }, 5000));
        await page.keyboard.press('k'); await page.waitForSelector('#cond-panel.show'); await setHour(page, 21); await page.waitForTimeout(500);
        S.push(await measure(page, 'close panel at 21:00, warm', async () => { await page.keyboard.press('k'); }, 5000));
        if (cdp) {
            const { profile } = await cdp.send('Profiler.stop');
            const self = new Map(), dt = profile.timeDeltas, byId = new Map(profile.nodes.map(n => [n.id, n]));
            profile.samples.forEach((id, i) => { const n = byId.get(id), f = n.callFrame, k = `${f.functionName || '(anonymous)'} ${f.url.split('/').slice(-2).join('/')}:${f.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + (dt[i] || 0) / 1000); });
            result.profileTop = [...self].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, ms]) => `${ms.toFixed(0)} ms  ${k}`);
            fs.writeFileSync(path.join(out, `${tag}.cpuprofile`), JSON.stringify(profile));
        }
    } finally { await context.close().catch(() => {}); }
    return result;
}

function gate(result) {
    const fails = [], by = n => result.scenarios.find(s => s.name.startsWith(n));
    const need = (ok, text) => { if (!ok) fails.push(`${result.place}: ${text}`); };
    const step = by('step:'), drag = by('drag: 24 h, warm'), dusk = by('dusk: drag 20:00'), closeWarm = by('close panel at 21:00, warm');
    need(step.counts.compile <= LIMITS.stepCompiles, `one step compiled ${step.counts.compile} shaders`);
    need((step.counts._buildEnvMap || 0) <= LIMITS.stepEnvBakes, `one step started ${step.counts._buildEnvMap} environment bakes`);
    need(step.created <= LIMITS.stepCreates, `one step created ${step.created} GPU objects`);
    need(drag.counts.compile <= LIMITS.dragCompiles, `a warm 24 h drag compiled ${drag.counts.compile} shaders`);
    need((drag.counts._buildEnvMap || 0) <= LIMITS.dragEnvBakes, `a 24 h drag started ${drag.counts._buildEnvMap} environment bakes`);
    need(drag.created <= LIMITS.dragCreatesPerEvent * drag.events, `a 24 h drag created ${drag.created} GPU objects`);
    need(dusk.counts.compile <= LIMITS.duskCompiles, `crossing dusk again compiled ${dusk.counts.compile} shaders`);
    need(closeWarm.counts.compile <= LIMITS.duskCompiles, `resuming play at night again compiled ${closeWarm.counts.compile} shaders`);
    need(drag.handlers.median <= LIMITS.handlerMs, `a slider input event takes ${drag.handlers.median} ms of JS (median)`);
    need(!result.errors.length, `page errors: ${result.errors.join(' | ')}`);
    return fails;
}

(async () => {
    const server = await serve(), base = 'http://127.0.0.1:' + server.address().port;
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const report = { repo, quality, note: 'Software GL: JS milliseconds are for comparison between runs only, never hardware frame times.', limits: LIMITS, places: [], fails: [] };
    try {
        for (const place of places) {
            const r = await run(browser, base, place); report.places.push(r);
            console.log(`\n== ${place} (${quality})  idle frame median ${r.idle.frames.median} ms, panel open ${r.idleOpen.frames.median} ms; programs ${r.warm.programsAtArrival} at arrival, ${r.warm.programsWarm} after the warm-up (${r.warm.waitedMs} ms)`);
            for (const s of r.scenarios) {
                const c = s.counts;
                console.log(`${s.name}\n   frames n=${s.frames.n} worst ${s.frames.worst} ms median ${s.frames.median} blocked>50 ${s.frames.blocked} ms | handlers n=${s.handlers.n} worst ${s.handlers.worst} median ${s.handlers.median} total ${s.handlers.total} ms`
                    + `\n   compiles ${c.compile} links ${c.link} programs ${c.programs >= 0 ? '+' : ''}${c.programs} envBakes ${c._buildEnvMap || 0} lightFlip ${s.lightFlip} | GPU objects +${s.created} (tex ${c.glTex}/-${c.glTexDel} buf ${c.glBuf}/-${c.glBufDel} fbo ${c.glFbo}/-${c.glFboDel}) uploads buf ${c.bufUploads} (${(c.bufBytes / 1024).toFixed(0)} kB) tex ${c.texUploads} canvas ${c.canvasUploads}`
                    + `\n   calls ${Object.entries(c).filter(([k, v]) => /^[_a-z].*[A-Z.]/.test(k) && !/^(gl|buf|tex|canvas)/.test(k) && v).map(([k, v]) => `${k} ${v}`).join(', ')} | DOM writes ${c.dom}`);
            }
            if (r.profileTop) console.log('   CPU profile, top self time:\n     ' + r.profileTop.slice(0, 25).join('\n     '));
            if (!flag('no-gate') && !flag('shots-only')) report.fails.push(...gate(r));
        }
    } finally { await browser.close(); await new Promise(r => server.close(r)); }
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    console.log('\nreport: ' + path.join(out, 'report.json'));
    if (report.fails.length) { console.log('FAIL\n  ' + report.fails.join('\n  ')); process.exitCode = 1; } else if (!flag('no-gate') && !flag('shots-only')) console.log('PASS time-change cost');
})().catch(e => { console.error(String(e.message || e).split('\n')[0]); process.exitCode = 1; });
