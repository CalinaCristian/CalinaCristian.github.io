#!/usr/bin/env node
// Hitch probe: plays a place in a real page and records every frame (JS time split into update / render, shader compiles,
// program / geometry / texture count changes, GPU object creations and uploads, JS heap, long tasks), then lists the
// SPIKES: frames far slower than their neighbours, each with what it did (new programs by material, created objects) and,
// with --profile, the game functions that ran in it. Software GL is slow overall, so a spike is relative to the frames
// around it; the milliseconds compare runs on one machine, never hardware frame times.
//
//   node game/dev/harness/hitch-probe.cjs --case=<case>[,<case>...] [--repo=<checkout>] [--out=<dir>] [--profile] [--gate]
//
// cases:  quality:<place>       every quality level in turn (high → medium → low → ultra → low → high → medium → ultra → high)
//         autostep:<place>[:night]  the automatic quality steps: down three tiers, then up again
//         walk:<spot>[:night]   walk the visit: forward and turning for a while, then a stop at every plaque (look around)
//         bike:<spot>           rent the bike, ride and steer, get off and on again; then the guided tour's bike leg
// place:  spot:<id> or roam:<district>   (e.g. quality:roam:romana, walk:old-town-lipscani:night, bike:cismigiu)
// --gate: fail on a spike that compiled shaders or a quality change whose handler and frames after the switch compiled more
//         than --max-switch-compiles shaders (default 6: the shadow pass's depth programs on a tier's first shadow frame).
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

const arg = (name, fallback) => { const a = process.argv.find(v => v.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : fallback; };
const flag = name => process.argv.includes(`--${name}`);
const repo = path.resolve(arg('repo', path.resolve(__dirname, '../../..')));
const out = path.resolve(arg('out', '/tmp/dmcv-hitch-probe'));
const cases = arg('case', 'quality:roam:romana').split(',').filter(Boolean);
const startQuality = arg('quality', 'high');
const maxCompiles = +arg('max-compiles', '0');
// (the first shadow frame of a tier with shadows compiles the shadow pass's depth programs: 3 programs, 6 shaders)
const maxSwitchCompiles = +arg('max-switch-compiles', '6');
const walkSeconds = +arg('walk-seconds', '40');
const [vw, vh] = arg('viewport', '960x540').split('x').map(Number); // (a small view and --quality=low: more frames in software GL, for update-side spikes)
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

/** page side, before any game code: GL counters and one record per animation frame */
function instrument() {
    const C = { compile: 0, link: 0, glTex: 0, glBuf: 0, glFbo: 0, glRb: 0, bufBytes: 0, texUploads: 0, texPixels: 0, canvasUploads: 0 };
    const T = window.__hp = { C, frames: [], long: [], on: false, render: 0, renderN: 0, mark: '' };
    const size = d => (d && typeof d === 'object' && 'byteLength' in d ? d.byteLength : typeof d === 'number' ? d : 0);
    for (const P of [window.WebGL2RenderingContext?.prototype, window.WebGLRenderingContext?.prototype]) {
        if (!P) continue;
        const wrap = (name, before) => { const f = P[name]; if (typeof f !== 'function') return; P[name] = function (...a) { before(a); return f.apply(this, a); }; };
        wrap('compileShader', () => C.compile++); wrap('linkProgram', () => C.link++);
        wrap('createTexture', () => C.glTex++); wrap('createBuffer', () => C.glBuf++); wrap('createFramebuffer', () => C.glFbo++); wrap('createRenderbuffer', () => C.glRb++);
        wrap('bufferData', a => { C.bufBytes += size(a[1]); }); wrap('bufferSubData', a => { C.bufBytes += size(a[2]); });
        const tex = a => { C.texUploads++; const s = a.find(v => v && typeof v === 'object'); if (s instanceof HTMLCanvasElement || (window.OffscreenCanvas && s instanceof OffscreenCanvas)) { C.canvasUploads++; C.texPixels += s.width * s.height; } else if (s && s.width) C.texPixels += s.width * s.height; };
        wrap('texImage2D', tex); wrap('texSubImage2D', tex);
    }
    try { new PerformanceObserver(l => { if (T.on) for (const e of l.getEntries()) T.long.push({ at: e.startTime, ms: +e.duration.toFixed(1), mark: T.mark }); }).observe({ type: 'longtask', buffered: false }); } catch { /* unsupported */ }
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => raf(t => {
        if (!T.on || (window.game?.loop && cb !== window.game.loop)) return cb(t);
        const c0 = { ...C }, g = window.game, info = g?.r3d?._renderer?.info, p0 = info ? info.programs.length : 0;
        const keys0 = T.keys || (T.keys = new Set(info ? info.programs.map(p => p.cacheKey) : []));
        const geo0 = info?.memory.geometries || 0, tex0 = info?.memory.textures || 0, heap0 = performance.memory?.usedJSHeapSize || 0;
        T.render = 0; T.renderN = 0;
        const t0 = performance.now(), gap = T.lastT ? t0 - T.lastT : 0; T.lastT = t0;
        try { return cb(t); } finally {
            const ms = performance.now() - t0, f = { at: t0, ms: +ms.toFixed(2), render: +T.render.toFixed(2), update: +(ms - T.render).toFixed(2), mark: T.mark, state: g?.state };
            for (const k in C) if (C[k] !== c0[k]) f[k] = C[k] - c0[k];
            if (info) {
                f.programs = info.programs.length - p0; f.geo = info.memory.geometries - geo0; f.tex = info.memory.textures - tex0;
                f.calls = g.r3d.stats.drawCalls; f.tris = g.r3d.stats.triangles;
                if (f.programs || C.link !== c0.link) { const added = []; for (const p of info.programs) if (!keys0.has(p.cacheKey)) { keys0.add(p.cacheKey); added.push(p.name || String(p.cacheKey).slice(0, 28).replace(/\s+/g, ' ')); } if (added.length) f.newPrograms = added; }
            }
            if (performance.memory) f.heap = Math.round((performance.memory.usedJSHeapSize - heap0) / 1024);
            f.quality = g?.r3d?.stats?.quality; if (g?.r3d?._levelJob) f.pend = 1;
            T.frames.push(f);
        }
    });
}
/** page side, after boot: the render share of a frame */
function hook() {
    const r = game.r3d, T = window.__hp;
    if (!r.frame.__hp) { const f = r.frame; r.frame = function (...a) { const t0 = performance.now(); try { return f.apply(this, a); } finally { T.render += performance.now() - t0; T.renderN++; } }; r.frame.__hp = true; }
}

async function boot(page, base, place, { hour = 12 } = {}) {
    await page.addInitScript(instrument);
    await page.route(/api\.open-meteo\.com/, r => r.fulfill({ json: { error: true } }));
    await page.goto(base + '/game/index.html?notrack', { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => window.game?.explore && game.save, null, { timeout: 120000 });
    await page.evaluate(async () => { await game.save.ready; game.audio.setMuted(true); });
    await page.selectOption('#quality', startQuality); await page.selectOption('#lookmode', 'off').catch(() => {});
    const [kind, ...rest] = place.split(':'), id = rest.join(':');
    const ok = await page.evaluate(async ([kind, id, hour]) => {
        game.setRoamHour(hour); game.setRoamWeather('clear'); game.setRoamSeason?.('summer');
        return kind === 'spot' ? await game.enterSpot(id) : await game.startFreeRoam(id, { tod: 'h' + hour, weather: 'clear', season: 'summer' });
    }, [kind, id, hour]);
    if (ok === false) throw new Error('could not open ' + place);
    await page.waitForFunction(k => game.state === (k === 'spot' ? 'spot' : 'drive'), kind, { timeout: 600000 });
    await page.evaluate(hook);
    // the warm-ups of the scene (light sets, environment) run over its first seconds: measure after them, as a player
    // who has been in the place for a while (the arrival itself is the load's own cost)
    const t0 = Date.now();
    await page.waitForFunction(() => typeof game.r3d._stepLightWarm !== 'function' || game.r3d._lightWarm?.done || game.r3d.lean, null, { timeout: 900000, polling: 500 });
    await page.waitForTimeout(2000);
    return { warmMs: Date.now() - t0, programs: await page.evaluate(() => game.r3d._renderer.info.programs.length) };
}

let cdp = null, profT0 = 0;
async function startRecord(page, mark) {
    await page.evaluate(m => { __hp.frames.length = 0; __hp.long.length = 0; __hp.keys = null; __hp.mark = m; __hp.on = true; }, mark);
    if (cdp) { await cdp.send('Profiler.start'); profT0 = await page.evaluate(() => performance.now()); }
}
async function mark(page, m) { await page.evaluate(m => { __hp.mark = m; }, m); }
async function stopRecord(page) {
    const r = await page.evaluate(() => { __hp.on = false; return { frames: __hp.frames.slice(), long: __hp.long.slice() }; });
    if (cdp) { const { profile } = await cdp.send('Profiler.stop'); r.profile = profile; }
    return r;
}

const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
/** spikes: slower than 2.5× the median of the 30 frames around them and at least 60 ms over it */
function spikes(frames) {
    const list = [];
    for (let i = 0; i < frames.length; i++) {
        const near = frames.slice(Math.max(0, i - 15), i).concat(frames.slice(i + 1, i + 16)).map(f => f.ms), m = median(near), f = frames[i];
        if (f.ms > 2.5 * m && f.ms - m > 60) list.push({ i, ...f, localMedian: +m.toFixed(1) });
    }
    return list;
}
/** the profile's game functions in a frame's time window (self time, and the deepest game frame of each sample) */
function attribute(profile, start, ms) {
    if (!profile) return null;
    const byId = new Map(profile.nodes.map(n => [n.id, n])), parent = new Map();
    for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
    const self = new Map(), game = new Map(); let t = 0;
    const key = f => `${f.functionName || '(anon)'} ${f.url.split('/').slice(-2).join('/')}:${f.lineNumber + 1}`;
    for (let i = 0; i < profile.samples.length; i++) {
        t += profile.timeDeltas[i] / 1000; const at = t + profT0Of(profile);
        if (at < start || at > start + ms) continue;
        const dt = (profile.timeDeltas[i + 1] || 0) / 1000, n = byId.get(profile.samples[i]);
        self.set(key(n.callFrame), (self.get(key(n.callFrame)) || 0) + dt);
        const seen = new Set();
        for (let id = n.id; id; id = parent.get(id)) { const f = byId.get(id).callFrame; if (/\/game\/src\//.test(f.url) && !/hitch|telemetry-health/.test(f.url)) { const k = key(f); if (!seen.has(k)) { seen.add(k); game.set(k, (game.get(k) || 0) + dt); } } }
    }
    const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0)} ms ${k}`);
    return { self: top(self, 6), game: top(game, 10) };
}
function profT0Of(profile) { return profile.__t0 ?? 0; }

function summarise(name, rec, skipFirstMs = 0) {
    const frames = rec.frames.filter(f => f.state !== 'menu'); if (!frames.length) return { name, frames: 0, spikes: [] };
    const t0 = frames[0].at, ms = frames.map(f => f.ms);
    if (rec.profile) rec.profile.__t0 = profT0;
    const sp = spikes(frames).map(s => ({ ...s, early: s.at - t0 < skipFirstMs, why: attribute(rec.profile, s.at, s.ms) }));
    const sum = k => frames.reduce((n, f) => n + (f[k] || 0), 0);
    const gaps = frames.map(f => f.gap).filter(g => g > 0);
    const long = rec.long.filter(l => l.ms >= 100).map(l => { const f = rec.frames.find(f => f.at >= l.at - 1 && f.at <= l.at + l.ms); return { ...l, mark: f ? f.mark : l.mark, inFrame: !!f, why: attribute(rec.profile, l.at, l.ms) }; });
    // the frame's whole task (software GL draws inside it): long-task spikes relative to the tasks around them
    const lt = rec.long.map(l => l.ms); long.forEach(l => { const i = rec.long.findIndex(x => x.at === l.at), near = lt.slice(Math.max(0, i - 15), i).concat(lt.slice(i + 1, i + 16)); l.localMedian = +median(near).toFixed(0); l.spike = l.ms > 2 * l.localMedian && l.ms - l.localMedian > 150; });
    // frames that made GPU objects, uploaded canvases or compiled: what ran in them
    const work = frames.filter(f => f.compile || f.geo > 0 || f.tex > 0 || f.canvasUploads).map(f => ({ at: +(f.at - t0).toFixed(0), mark: f.mark, ms: f.ms, compile: f.compile || 0, geo: f.geo || 0, tex: f.tex || 0, canvas: f.canvasUploads || 0, texPixels: f.texPixels || 0, bufKB: Math.round((f.bufBytes || 0) / 1024), newPrograms: f.newPrograms, why: attribute(rec.profile, f.at, f.ms)?.game.slice(0, 5) }));
    return { name, work, gapP50: +pct(gaps, 0.5).toFixed(1), gapP95: +pct(gaps, 0.95).toFixed(1), gapWorst: +Math.max(0, ...gaps).toFixed(1), long, frames: frames.length, p50: +pct(ms, 0.5).toFixed(1), p95: +pct(ms, 0.95).toFixed(1), p99: +pct(ms, 0.99).toFixed(1), worst: +Math.max(...ms).toFixed(1),
        compiles: sum('compile'), programs: sum('programs'), geo: sum('geo'), tex: sum('tex'), created: sum('glTex') + sum('glBuf') + sum('glFbo'), canvasUploads: sum('canvasUploads'),
        longTasks: rec.long.length, longWorst: +Math.max(0, ...rec.long.map(l => l.ms)).toFixed(0), spikes: sp };
}
function printCase(s) {
    console.log(`\n== ${s.name}: ${s.frames} frames, frame ms p50 ${s.p50} p95 ${s.p95} p99 ${s.p99} worst ${s.worst} | compiles ${s.compiles} programs +${s.programs} geometries ${s.geo >= 0 ? '+' : ''}${s.geo} textures ${s.tex >= 0 ? '+' : ''}${s.tex} GPU objects +${s.created} canvas uploads ${s.canvasUploads} | long tasks ${s.longTasks} (worst ${s.longWorst} ms) | spikes ${s.spikes.length}`);
    console.log(`   frame interval (rAF) p50 ${s.gapP50} p95 ${s.gapP95} worst ${s.gapWorst} ms`);
    for (const l of (s.long || []).filter(l => l.spike)) console.log(`  long task [${l.mark}] ${l.ms} ms vs ${l.localMedian} around it${l.inFrame ? ' (a frame)' : ' (outside the frame callback)'}${l.why ? `\n     game: ${l.why.game.slice(0, 7).join(' | ')}\n     self: ${l.why.self.slice(0, 4).join(' | ')}` : ''}`);
    for (const w of (s.work || []).slice(0, 14)) console.log(`  work @${w.at} ms [${w.mark}] ${w.ms} ms: compile ${w.compile} geometries +${w.geo} textures +${w.tex} canvas ${w.canvas} (${w.texPixels} px) buffers ${w.bufKB} kB${w.why?.length ? ' | ' + w.why.slice(0, 4).join(' | ') : ''}`);
    for (const k of s.spikes) {
        const extra = ['compile', 'programs', 'geo', 'tex', 'glTex', 'glBuf', 'glFbo', 'texUploads', 'canvasUploads', 'heap'].filter(x => k[x]).map(x => `${x} ${k[x]}`).join(' ');
        console.log(`  #${k.i} [${k.mark}] ${k.ms} ms (local median ${k.localMedian}; update ${k.update} render ${k.render}) ${k.quality || ''} ${extra}${k.early ? ' (first second)' : ''}`);
        if (k.newPrograms) console.log(`     new programs: ${summariseNames(k.newPrograms)}`);
        if (k.why) console.log(`     game: ${k.why.game.slice(0, 6).join(' | ')}\n     self: ${k.why.self.slice(0, 4).join(' | ')}`);
    }
}
function summariseNames(list) { const m = new Map(); for (const n of list) m.set(n, (m.get(n) || 0) + 1); return [...m].map(([n, c]) => `${n}×${c}`).join(', '); }

const LEVELS = arg('levels', startQuality === 'low' ? 'low,high,medium,low,ultra,low,medium,high,low' : 'high,medium,low,ultra,low,high,medium,ultra,high').split(',');
async function caseQuality(page, place) {
    const res = [];
    await startRecord(page, 'idle');
    await page.waitForTimeout(3000);
    const steps = [], handler = [];
    for (let i = 1; i < LEVELS.length; i++) {
        const from = LEVELS[i - 1], to = LEVELS[i];
        await mark(page, `${from}→${to}`);
        const h = await page.evaluate(q => { const s = document.querySelector('#quality'), c0 = __hp.C.compile, t0 = performance.now(); s.value = q; s.dispatchEvent(new Event('change')); return { ms: +(performance.now() - t0).toFixed(1), compile: __hp.C.compile - c0 }; }, to);
        handler.push(h);
        await page.waitForTimeout(5000);
        steps.push(`${from}→${to}`);
    }
    const rec = await stopRecord(page);
    const s = summarise(`quality ${place}`, rec);
    // per switch: the frames right after it
    s.perSwitch = steps.map(m => { const fr = rec.frames.filter(f => f.mark === m), w = fr.filter(f => !f.pend).slice(0, 40), pend = fr.filter(f => f.pend); return { switch: m, warmFrames: pend.length, warmCompiles: pend.reduce((n, f) => n + (f.compile || 0), 0), warmWorst: +Math.max(0, ...pend.map(f => f.ms)).toFixed(1), handlerMs: handler[steps.indexOf(m)].ms, handlerCompiles: handler[steps.indexOf(m)].compile, worst: +Math.max(0, ...w.map(f => f.ms)).toFixed(1), median: +median(fr.map(f => f.ms)).toFixed(1), compiles: w.reduce((n, f) => n + (f.compile || 0), 0), programs: w.reduce((n, f) => n + (f.programs || 0), 0), created: w.reduce((n, f) => n + (f.glTex || 0) + (f.glBuf || 0) + (f.glFbo || 0), 0), worstTask: +Math.max(0, ...rec.long.filter(l => { const f = rec.frames.find(f => f.at >= l.at - 1 && f.at <= l.at + l.ms); return f && f.mark === m && !f.pend; }).map(l => l.ms)).toFixed(0) }; });
    res.push(s);
    return res;
}
/** the automatic quality steps (render.js _adapt) as a slow / fast device makes them: down three tiers, then back up */
async function caseAutoStep(page, place) {
    await page.evaluate(() => { const s = document.querySelector('#quality'); s.value = 'auto'; s.dispatchEvent(new Event('change')); });
    await page.waitForTimeout(4000);
    await startRecord(page, 'idle'); await page.waitForTimeout(3000);
    const steps = [];
    for (const d of [1, 1, 1, -1, -1, -1]) {
        const m = await page.evaluate(d => { const r = game.r3d, from = r.tier.name; (r._switchLevel || r._applyLevel).call(r, r.level + d); return `${from}→${d > 0 ? 'down' : 'up'}`; }, d);
        await mark(page, m); steps.push(m);
        // (a staged switch: until it is applied)
        await page.waitForFunction(() => !game.r3d._levelJob, null, { timeout: 120000, polling: 200 }).catch(() => {});
        await page.waitForTimeout(4000);
    }
    const rec = await stopRecord(page), s = summarise(`auto steps ${place}`, rec);
    s.perSwitch = steps.map(m => { const all = rec.frames.filter(f => f.mark === m), fr = all.filter(f => !f.pend), pend = all.filter(f => f.pend); return { switch: m, warmFrames: pend.length, warmCompiles: pend.reduce((n, f) => n + (f.compile || 0), 0), warmWorst: +Math.max(0, ...pend.map(f => f.ms)).toFixed(1), handlerMs: 0, handlerCompiles: 0, worst: +Math.max(0, ...fr.map(f => f.ms)).toFixed(1), median: +median(fr.map(f => f.ms)).toFixed(1), compiles: fr.reduce((n, f) => n + (f.compile || 0), 0), programs: fr.reduce((n, f) => n + (f.programs || 0), 0), created: fr.reduce((n, f) => n + (f.glTex || 0) + (f.glBuf || 0) + (f.glFbo || 0), 0), worstTask: +Math.max(0, ...rec.long.filter(l => { const f = rec.frames.find(f => f.at >= l.at - 1 && f.at <= l.at + l.ms); return f && f.mark === m && !f.pend; }).map(l => l.ms)).toFixed(0) }; });
    return [s];
}
async function caseWalk(page, spot) {
    const res = [];
    await startRecord(page, 'walk');
    // forward, turning now and then, running part of the time
    const t0 = Date.now(); let k = 0;
    await page.keyboard.down('w');
    while (Date.now() - t0 < walkSeconds * 1000) {
        const turn = ['ArrowLeft', 'ArrowRight'][k++ % 2];
        await page.keyboard.down(turn); await page.waitForTimeout(700); await page.keyboard.up(turn);
        if (k % 3 === 0) { await page.keyboard.down('Shift'); await page.waitForTimeout(2500); await page.keyboard.up('Shift'); } else await page.waitForTimeout(2500);
        // stuck against something: turn around
        await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(k % 4 === 0 ? 1400 : 0); await page.keyboard.up('ArrowLeft');
    }
    await page.keyboard.up('w');
    res.push(summarise(`walk ${spot}`, await stopRecord(page)));
    // the plaques (tour stops, entering areas): stand there and look all around
    const stops = await page.evaluate(() => game.spot.spot.plaques.map(p => ({ name: p.title || p.name || '?', x: p.x, z: p.z })));
    await startRecord(page, 'plaques');
    for (const p of stops.slice(0, 14)) {
        await mark(page, 'at ' + p.name.slice(0, 40));
        await page.evaluate(p => { const s = game.spot, G = s.spot.ground; s.ctl.enter(p.x + 1.5, p.z + 1.5, 0, G.groundAt?.(p.x + 1.5, p.z + 1.5, G.heightAt(p.x + 1.5, p.z + 1.5) + 1)); }, p);
        await page.keyboard.down('ArrowRight'); await page.waitForTimeout(2600); await page.keyboard.up('ArrowRight');
    }
    res.push(summarise(`plaques ${spot} (${Math.min(14, stops.length)} teleports + look around)`, await stopRecord(page), 0));
    return res;
}
async function caseBike(page, spot) {
    const res = [];
    const ok = await page.evaluate(() => !!game.spot.spot.ctx.extras.bikeRental);
    if (!ok) return [{ name: `bike ${spot}: no bike rental`, frames: 0, spikes: [] }];
    // walk up to the station
    await page.evaluate(() => { const s = game.spot, it = s.spot.interactables.find(i => i.kind === 'bike'); s.ctl.enter(it.x, it.z, s.ctl.heading); });
    await page.waitForTimeout(2000);
    await startRecord(page, 'rent');
    await page.keyboard.press('e'); await page.waitForTimeout(3000);
    await mark(page, 'ride');
    await page.keyboard.down('w');
    for (let i = 0; i < 6; i++) { const k = i % 2 ? 'a' : 'd'; await page.keyboard.down(k); await page.waitForTimeout(600); await page.keyboard.up(k); await page.waitForTimeout(1600); }
    await page.keyboard.up('w'); await page.waitForTimeout(2500);
    await mark(page, 'get off'); await page.keyboard.press('e'); await page.waitForTimeout(3000);
    await mark(page, 'get on'); await page.keyboard.press('e'); await page.waitForTimeout(3000);
    await mark(page, 'ride 2'); await page.keyboard.down('w'); await page.waitForTimeout(4000); await page.keyboard.up('w'); await page.waitForTimeout(1500);
    await mark(page, 'get off 2'); await page.keyboard.press('e'); await page.waitForTimeout(3000);
    const rec = await stopRecord(page);
    const riding = rec.frames.some(f => f.mark === 'ride');
    res.push(summarise(`bike ${spot}: rent, ride, off, on, ride, off`, rec, 0));
    res.at(-1).riding = riding;
    // the guided tour with its bike stop: the guide takes the end bike and rides ahead
    const tour = await page.evaluate(() => {
        const s = game.spot; if (!s.guide) return null; s.endTour?.(); s.ctl.enter(s.guide.x + 1.5, s.guide.z + 1.5, s.ctl.heading);
        return s.startTour() ? s.tour.stops.map(m => m.kind) : null;
    });
    if (tour && tour.includes('bike')) {
        await startRecord(page, 'tour');
        // follow the tour on foot (teleport next to each stop's place) until its bike stop, then rent and ride after the guide
        for (let k = 0; k < 8; k++) {
            const st = await page.evaluate(() => { const T = game.spot.tour; return T && { i: T.i, kind: T.stops[T.i]?.kind, state: T.state }; });
            if (!st || st.state === 'done') break;
            await mark(page, `tour stop ${st.i} ${st.kind}`);
            if (st.kind === 'bike') {
                await page.evaluate(() => { const s = game.spot, it = s.spot.interactables.find(i => i.kind === 'bike'); s.ctl.enter(it.x, it.z, s.ctl.heading); });
                await page.waitForTimeout(3000); await page.keyboard.press('e'); await page.waitForTimeout(2500);
                await mark(page, 'tour: ride after the guide');
                await page.keyboard.down('w'); await page.waitForTimeout(8000); await page.keyboard.up('w');
                await mark(page, 'tour: get off'); await page.keyboard.press('e'); await page.waitForTimeout(4000);
                break;
            }
            await page.evaluate(() => { const s = game.spot, T = s.tour, st = T.stops[T.i], it = st.interaction; const x = it ? it.x : st.tx ?? st.x, z = it ? it.z : st.tz ?? st.z; s.ctl.enter(x, z, s.ctl.heading); });
            await page.waitForTimeout(5000);
            await page.evaluate(() => { const s = game.spot, T = s.tour, st = T?.stops[T.i]; if (st && T.state === 'arrive' && st.kind !== 'bike') { if (st.kind === 'activity' || st.kind === 'postcard') s.completeTourActivity?.(st); else s._nextTourStop?.(); } });
            await page.waitForTimeout(1000);
        }
        res.push(summarise(`tour ${spot} with the guide's bike`, await stopRecord(page), 0));
    }
    return res;
}

function gate(all) {
    const fails = [];
    for (const s of all) {
        for (const k of s.spikes || []) if ((k.compile || 0) > maxCompiles && !k.early && !k.pend) // (a warm-up frame of a quality switch compiles by design: one program) fails.push(`${s.name}: spike #${k.i} [${k.mark}] ${k.ms} ms compiled ${k.compile} shaders`);
        for (const w of s.perSwitch || []) if (w.compiles + w.handlerCompiles > maxSwitchCompiles) fails.push(`${s.name}: ${w.switch} compiled ${w.compiles + w.handlerCompiles} shaders in its change handler and the frames after the switch`);
    }
    return fails;
}

(async () => {
    const server = await serve(), base = 'http://127.0.0.1:' + server.address().port;
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
    const report = { repo, note: 'Software GL (SwiftShader): milliseconds compare runs on this machine only, never hardware frame times. Spikes are relative to the neighbouring frames.', cases: [], fails: [] };
    try {
        for (const c of cases) {
            const [kind, ...rest] = c.split(':');
            const night = rest.at(-1) === 'night'; if (night) rest.pop();
            const place = kind === 'quality' || kind === 'autostep' ? rest.join(':') : 'spot:' + rest.join(':');
            const context = await browser.newContext({ viewport: { width: vw, height: vh } }), page = await context.newPage(), errors = [];
            page.on('pageerror', e => errors.push(e.message)); page.on('crash', () => errors.push('page crashed')); page.setDefaultTimeout(180000);
            try {
                const warm = await boot(page, base, place, { hour: night ? 22 : 12 });
                cdp = null;
                if (flag('profile')) { cdp = await context.newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); }
                console.log(`\n### ${c}: warm after ${warm.warmMs} ms, ${warm.programs} programs`);
                const res = kind === 'quality' ? await caseQuality(page, place) : kind === 'autostep' ? await caseAutoStep(page, place) : kind === 'walk' ? await caseWalk(page, rest.join(':')) : kind === 'bike' ? await caseBike(page, rest.join(':')) : [];
                for (const s of res) { s.case = c; s.night = night; printCase(s); if (s.perSwitch) for (const w of s.perSwitch) console.log(`   ${w.switch.padEnd(16)} warm-up ${w.warmFrames ?? 0} frames (${w.warmCompiles ?? 0} compiles, worst JS ${w.warmWorst ?? 0} ms) | change handler ${w.handlerMs} ms (${w.handlerCompiles} compiles) | frames after the switch: worst JS ${w.worst} ms (median ${w.median}), worst task ${w.worstTask} ms compiles ${w.compiles} programs +${w.programs} GPU objects +${w.created}`); }
                report.cases.push({ case: c, warm, errors, results: res.map(s => { const { ...x } = s; return x; }) });
                if (errors.length) report.fails.push(`${c}: page errors: ${errors.join(' | ')}`);
            } catch (e) { report.fails.push(`${c}: ${String(e.message || e).split('\n')[0]}`); console.log(`${c}: ${e.message}`); }
            finally { await context.close().catch(() => {}); }
        }
    } finally { await browser.close(); await new Promise(r => server.close(r)); }
    if (flag('gate')) report.fails.push(...gate(report.cases.flatMap(c => c.results || [])));
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    console.log('\nreport: ' + path.join(out, 'report.json'));
    if (report.fails.length) { console.log('FAIL\n  ' + report.fails.join('\n  ')); process.exitCode = 1; } else if (flag('gate')) console.log('PASS hitch probe');
})().catch(e => { console.error(String(e.message || e).split('\n')[0]); process.exitCode = 1; });
