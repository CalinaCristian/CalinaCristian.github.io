#!/usr/bin/env node
// Jump cost check (spec 15 R15.19): walks and jumps in a visit with real keys (W, Space) and compares the frames spent in
// the air with the frames spent walking at the same place: JS time, draw calls / triangles, meshes shown or hidden,
// shader compiles, GPU object creations and uploads. Software GL hides GPU cost, so the gate is on the counted events.
//
//   node game/dev/harness/jump-cost.cjs [--spot=old-town-lipscani] [--places=street,carusel,...] [--tod=h12]
//        [--repo=<checkout>] [--out=<dir>] [--quality=high] [--profile] [--no-gate]
//
// Places are resolved in the page from the visit itself (spawn, plaques, interactables, ctx.extras): see PLACES.
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

const arg = (name, fallback) => { const a = process.argv.find(v => v.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : fallback; };
const flag = name => process.argv.includes(`--${name}`);
const repo = path.resolve(arg('repo', path.resolve(__dirname, '../../..')));
const out = path.resolve(arg('out', '/tmp/dmcv-jump-cost'));
const spot = arg('spot', 'old-town-lipscani'), quality = arg('quality', 'high'), tod = arg('tod', 'h12');
const only = arg('places', '').split(',').filter(Boolean);
// An airborne frame may not do more than a walking frame at the same place (see README → "Jump cost").
const LIMITS = { compiles: 0, created: 0, toggledPerJump: 0, drawCallRatio: 1.15, triangleRatio: 1.15 };
fs.mkdirSync(out, { recursive: true });

function serve() {
    const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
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
    const C = { compile: 0, glTex: 0, glBuf: 0, glFbo: 0, bufBytes: 0, bufUploads: 0, texUploads: 0 };
    const T = window.__jc = { C, frames: [], vis: null, on: false };
    const size = d => (d && typeof d === 'object' && 'byteLength' in d ? d.byteLength : typeof d === 'number' ? d : 0);
    for (const P of [window.WebGL2RenderingContext?.prototype, window.WebGLRenderingContext?.prototype]) {
        if (!P) continue;
        const wrap = (name, before) => { const f = P[name]; if (typeof f !== 'function') return; P[name] = function (...a) { before(a); return f.apply(this, a); }; };
        wrap('compileShader', () => C.compile++); wrap('createTexture', () => C.glTex++); wrap('createBuffer', () => C.glBuf++); wrap('createFramebuffer', () => C.glFbo++);
        wrap('bufferData', a => { C.bufUploads++; C.bufBytes += size(a[1]); }); wrap('bufferSubData', a => { C.bufUploads++; C.bufBytes += size(a[2]); });
        wrap('texImage2D', () => C.texUploads++); wrap('texSubImage2D', () => C.texUploads++);
    }
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => raf(t => {
        if (!T.on) return cb(t);
        const c0 = { ...C }, t0 = performance.now();
        try { return cb(t); } finally {
            const ms = performance.now() - t0, g = window.game, s = g?.spot, ctl = s?.ctl, r = g?.r3d;
            // meshes whose own `visible` flag changed since the previous frame (outside the timed part)
            let toggled = 0, toggledTris = 0; const now = new Map();
            (r?.scene)?.traverse(o => { if (!o.isMesh && !o.isGroup) return; now.set(o, o.visible); if (T.vis && T.vis.has(o) && T.vis.get(o) !== o.visible) { toggled++; const geo = o.geometry; toggledTris += geo ? ((geo.index ? geo.index.count : geo.attributes.position?.count || 0) / 3) * (o.isInstancedMesh ? o.count : 1) : 0; } });
            T.vis = now;
            const f = { ms, air: (ctl?.jumpY || 0) > 0, y: ctl ? ctl.y + (ctl.jumpY || 0) : 0, x: ctl?.x, z: ctl?.z, calls: r?.stats.drawCalls, tris: r?.stats.triangles, toggled, toggledTris: Math.round(toggledTris), programs: r?._renderer.info.programs.length };
            for (const k in C) f[k] = C[k] - c0[k];
            T.frames.push(f);
        }
    });
}
/** page side: the places to jump at, from the visit's own data */
function places() {
    const s = game.spot, sp = s.spot, X = sp.ctx.extras, G = sp.ground, list = [];
    const add = (name, x, z, y, heading = 0, note = '') => { if (Number.isFinite(x) && Number.isFinite(z)) list.push({ name, x, z, y: y ?? G.groundAt(x, z, G.heightAt(x, z) + 1), heading, note }); };
    add('street', sp.spawn.x, sp.spawn.z, null, sp.spawn.heading || 0, 'spawn');
    const plaque = re => sp.plaques.find(p => re.test(p.title || p.name || ''));
    const P = (name, re) => { const p = plaque(re); if (p) add(name, p.x + 1.2, p.z + 1.2, null, 0, p.title || p.name); };
    P('stavropoleos', /Stavropoleos/i); P('passage', /Hanul cu Tei|Pasaj/i); P('manuc', /Manuc/i);
    if (X.caruselStairs?.path?.length) { const pa = X.caruselStairs.path, top = pa[pa.length - 1], low = pa[0]; add('carusel-ground', low.x ?? low[0], low.z ?? low[1], low.y ?? low[2], 0, 'foot of the stairs'); add('carusel-top', top.x ?? top[0], top.z ?? top[1], top.y ?? top[2], 0, 'top of the stairs'); }
    else if (X.caruselDoor) { const d = X.caruselDoor; add('carusel-ground', d.x - d.nx * 5, d.z - d.nz * 5, d.y, 0, 'inside the door'); }
    if (X.freddoFrontage) { const f = X.freddoFrontage; add('freddo-front', f.x ?? f.cx ?? f.door?.x, f.z ?? f.cz ?? f.door?.z, null, 0, 'Freddo frontage'); }
    for (const it of sp.interactables) { const l = typeof it.label === 'function' ? '' : String(it.label || ''); if (/Freddo|club|dance/i.test(l) && !list.some(p => p.name === 'freddo-door')) add('freddo-door', it.x, it.z, it.y, 0, l); }
    return { list, plaques: sp.plaques.map(p => `${p.title || p.name}@${Math.round(p.x)},${Math.round(p.z)}`), extras: Object.keys(X), interactables: sp.interactables.map(i => `${i.kind || ''}:${typeof i.label === 'function' ? 'fn' : i.label}@${Math.round(i.x)},${Math.round(i.z)}`).slice(0, 80), surfaces: G.surfaces.length, colliders: sp.colliders.length };
}

const med = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const sum = (a, k) => a.reduce((n, f) => n + (f[k] || 0), 0);
function summarise(frames) {
    return { n: frames.length, jsMedian: +med(frames.map(f => f.ms)).toFixed(1), jsWorst: +Math.max(0, ...frames.map(f => f.ms)).toFixed(1), calls: med(frames.map(f => f.calls)), callsMax: Math.max(0, ...frames.map(f => f.calls)), tris: med(frames.map(f => f.tris)), trisMax: Math.max(0, ...frames.map(f => f.tris)),
        toggled: sum(frames, 'toggled'), toggledTris: sum(frames, 'toggledTris'), compiles: sum(frames, 'compile'), created: sum(frames, 'glTex') + sum(frames, 'glBuf') + sum(frames, 'glFbo'), bufKB: Math.round(sum(frames, 'bufBytes') / 1024 / Math.max(1, frames.length)), texUploads: sum(frames, 'texUploads') };
}

(async () => {
    const server = await serve(), base = 'http://127.0.0.1:' + server.address().port;
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const report = { repo, spot, quality, tod, note: 'Software GL: JS milliseconds are for comparison between runs only, never hardware frame times.', limits: LIMITS, places: [], fails: [] };
    try {
        const context = await browser.newContext({ viewport: { width: 800, height: 450 } }), page = await context.newPage();
        page.on('pageerror', e => report.fails.push('page error: ' + e.message)); page.setDefaultTimeout(120000);
        await page.addInitScript(instrument);
        await page.route(/api\.open-meteo\.com/, r => r.fulfill({ json: { error: true } }));
        await page.goto(base + '/game/index.html?notrack', { waitUntil: 'domcontentloaded', timeout: 120000 });
        await page.waitForFunction(() => window.game?.explore && game.save, null, { timeout: 120000 });
        await page.evaluate(async () => { await game.save.ready; game.audio.setMuted(true); });
        await page.selectOption('#quality', quality); await page.selectOption('#lookmode', 'off').catch(() => {});
        await page.evaluate(async ([id, tod]) => { game.setRoamTime(tod); game.setRoamWeather('clear'); await game.enterSpot(id); }, [spot, tod]);
        await page.waitForFunction(() => game.state === 'spot', null, { timeout: 600000 });
        await page.waitForTimeout(6000);
        await page.waitForFunction(() => typeof game.r3d._stepLightWarm !== 'function' || game.r3d._lightWarm?.done, null, { timeout: 600000, polling: 500 });
        const found = await page.evaluate(places);
        report.scene = { surfaces: found.surfaces, colliders: found.colliders, plaques: found.plaques, extras: found.extras, interactables: found.interactables };
        console.log(`${spot}: ${found.surfaces} walkable surfaces, ${found.colliders} colliders; places: ${found.list.map(p => p.name).join(', ')}`);
        let cdp = null;
        if (flag('profile')) { cdp = await context.newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); }
        for (const place of found.list) {
            if (only.length && !only.includes(place.name)) continue;
            await page.evaluate(p => { const s = game.spot; s.ctl.enter(p.x, p.z, p.heading, p.y); __jc.vis = null; }, place);
            await page.waitForTimeout(2500); // (settle: programs and textures of the new view)
            const run = async (label, keys, jumps) => {
                await page.evaluate(() => { __jc.frames.length = 0; __jc.vis = null; __jc.on = true; });
                if (cdp) await cdp.send('Profiler.start');
                for (const k of keys) await page.keyboard.down(k);
                if (!jumps) await page.waitForTimeout(3000);
                for (let i = 0; i < jumps; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(1100); }
                for (const k of keys) await page.keyboard.up(k);
                const frames = await page.evaluate(() => { __jc.on = false; return __jc.frames.slice(1); });
                let top = null;
                if (cdp) {
                    const { profile } = await cdp.send('Profiler.stop'), self = new Map(), byId = new Map(profile.nodes.map(n => [n.id, n]));
                    profile.samples.forEach((id, i) => { const f = byId.get(id).callFrame, k = `${f.functionName || '(anonymous)'} ${f.url.split('/').slice(-2).join('/')}:${f.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + (profile.timeDeltas[i] || 0) / 1000); });
                    top = [...self].filter(([k]) => !/^\((program|idle)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, ms]) => `${ms.toFixed(0)} ms ${k}`);
                    fs.writeFileSync(path.join(out, `${place.name}-${label}.cpuprofile`), JSON.stringify(profile));
                }
                return { label, jumps, all: summarise(frames), air: summarise(frames.filter(f => f.air)), ground: summarise(frames.filter(f => !f.air)), peakY: +(Math.max(...frames.map(f => f.y)) - Math.min(...frames.map(f => f.y))).toFixed(3), top };
            };
            const stand = await run('stand', [], 0), standJump = await run('stand-jump', [], 4);
            await page.evaluate(p => game.spot.ctl.enter(p.x, p.z, p.heading, p.y), place);
            const walk = await run('walk', ['w'], 0);
            await page.evaluate(p => game.spot.ctl.enter(p.x, p.z, p.heading, p.y), place);
            const walkJump = await run('walk-jump', ['w'], 4);
            const r = { place, stand, standJump, walk, walkJump }; report.places.push(r);
            console.log(`\n== ${place.name} (${place.note}) at ${place.x.toFixed(1)}, ${place.z.toFixed(1)}, y ${(+place.y).toFixed(2)}`);
            for (const q of [stand, standJump, walk, walkJump]) {
                const line = (t, s) => `   ${t.padEnd(7)} n=${String(s.n).padStart(3)} JS median ${s.jsMedian} worst ${s.jsWorst} ms | draw calls ${s.calls} (max ${s.callsMax}) tris ${s.tris} (max ${s.trisMax}) | toggled ${s.toggled} meshes (${s.toggledTris} tris) compiles ${s.compiles} GPU objects +${s.created} uploads ${s.bufKB} kB/frame tex ${s.texUploads}`;
                console.log(` ${q.label}${q.jumps ? ` (${q.jumps} jumps, height range ${q.peakY} m)` : ''}`); if (q.ground.n) console.log(line('ground', q.ground)); if (q.air.n) console.log(line('air', q.air));
                if (q.top) console.log('     ' + q.top.slice(0, 8).join('\n     '));
            }
            if (!flag('no-gate')) {
                const need = (ok, text) => { if (!ok) report.fails.push(`${place.name}: ${text}`); };
                for (const [j, ref] of [[standJump, stand], [walkJump, walk]]) {
                    if (!j.air.n) { need(false, `${j.label}: no airborne frame was recorded`); continue; }
                    need(j.air.compiles <= LIMITS.compiles, `${j.label}: ${j.air.compiles} shaders compiled in the air`);
                    need(j.air.created <= LIMITS.created + ref.all.created, `${j.label}: ${j.air.created} GPU objects created in the air`);
                    need(j.all.toggled <= LIMITS.toggledPerJump * j.jumps + ref.all.toggled, `${j.label}: ${j.all.toggled} meshes shown / hidden (${ref.all.toggled} without jumping)`);
                    need(j.air.callsMax <= ref.all.callsMax * LIMITS.drawCallRatio + 5, `${j.label}: up to ${j.air.callsMax} draw calls in the air, ${ref.all.callsMax} on the ground`);
                    need(j.air.trisMax <= ref.all.trisMax * LIMITS.triangleRatio + 2000, `${j.label}: up to ${j.air.trisMax} triangles in the air, ${ref.all.trisMax} on the ground`);
                }
            }
        }
        await context.close();
    } finally { await browser.close(); await new Promise(r => server.close(r)); }
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    console.log('\nreport: ' + path.join(out, 'report.json'));
    if (report.fails.length) { console.log('FAIL\n  ' + report.fails.join('\n  ')); process.exitCode = 1; } else if (!flag('no-gate')) console.log('PASS jump cost');
})().catch(e => { console.error(String(e.message || e).split('\n')[0]); process.exitCode = 1; });
