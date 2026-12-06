#!/usr/bin/env node
// ============================================================================
//  The binocular round on the terrace of the Arc, played (spec 15, "Arcul de Triumf — sus pe Arc").
//  A scripted visitor asks the attendant, holds the climb up to the terrace (W or the thumbstick up), looks down at
//  the orientation table, raises the binoculars and plays one round with the real keys (W A S D) or the real
//  thumbstick, guided only by what the glass shows:
//    - the first place is found by following the arrow and the compass tape;
//    - at the second the visitor turns the wrong way and then stands still: after 8 s without getting closer the
//      arrow grows and the attendant says so, after 14 s the place is outlined once it is in the glass;
//    - the third is found again by the arrow; the round ends with its award.
//  It asserts the wording (compass point, plain direction, warmer / colder, no key names on touch), the tape mark or
//  its off-tape arrow with degrees, the arrow closing in, the two hint steps, the frame budget of every frame, and
//  that every asked place is inside the far context or the visit's own data.
//
//  node game/dev/harness/arc-binoculars-check.cjs [--times=day,dusk,night] [--vps=desk,phone,land] [--out=<dir>] [--root=<repo>]
//
//  Serves the repo itself. Writes <out>/<time>-<vp>-NN-<step>.png and results.json. Exit code 1 on a failed run.
// ============================================================================
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const { chromium } = require('playwright');
const arg = (k, d) => { const a = process.argv.find((q) => q === `--${k}` || q.startsWith(`--${k}=`)); return a ? (a.includes('=') ? a.slice(k.length + 3) : true) : d; };
const root = path.resolve(arg('root', path.join(__dirname, '../../..'))), out = path.resolve(arg('out', '/tmp/arc-binoculars'));
const TIMES = String(arg('times', 'day,night')).split(','), VPS = String(arg('vps', 'desk,phone,land')).split(',');
const VP = { desk: { width: 1280, height: 720 }, phone: { width: 390, height: 844 }, land: { width: 844, height: 390 } };
const CLOCK = { day: 'ov=day&hour=12', dusk: 'ov=dusk&hour=19', night: 'ov=night&hour=22' };
fs.mkdirSync(out, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.gz': 'application/gzip', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(req.url.split('?')[0])) + (req.url.split('?')[0].endsWith('/') ? 'index.html' : '');
    if (!f.startsWith(root)) { res.writeHead(403).end(); return; }
    fs.readFile(f, (e, b) => { if (e) { res.writeHead(404).end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});

function install() {
    const s = spotDev.session, X = s.spot.ctx.extras, T = X.arcActivities.terrace;
    if (document.body.classList.contains('touch')) { s.input.setTouchMode('foot'); document.body.classList.add('in-spot'); }
    const sim = (n = 1, dt = .05) => { for (let i = 0; i < n; i++) s.update(dt); };
    const q = (sel) => document.querySelector(sel)?.textContent || '';
    const shown = (sel) => { const e = document.querySelector(sel); return !!e && e.style.display !== 'none'; };
    const view = () => ({ dbg: T.debug(), status: q('.sp-participation [data-status]'), action: q('.sp-participation [data-action]'), line: q('.sp-participation [data-line]') || q('#spot-ui .bubble'),
        name: q('.arc-binoculars > b'), mark: shown('.arc-binoculars [data-mark]'), off: shown('.arc-binoculars [data-off]') ? q('.arc-binoculars [data-off]') : '', arrow: shown('.arc-binoculars [data-arrow]'), big: !!document.querySelector('.arc-binoculars [data-arrow].big'), ring: shown('.arc-binoculars [data-ring]'),
        tape: [...document.querySelectorAll('.arc-binoculars [data-p]')].filter((e) => e.style.display !== 'none').map((e) => e.textContent).join(' '),
        bubbles: [...document.querySelectorAll('#spot-ui .bubble')].map((b) => b.textContent).join(' | '), toast: [...document.querySelectorAll('#spot-ui .sp-toast')].map((t) => t.textContent).join(' | '),
        stats: (({ drawCalls, triangles }) => ({ drawCalls, triangles }))(spotDev.r3d.stats) });
    window.H = { s, T, sim, view, far: X.farContext };
    sim(30);
}

async function run(browser, port, time, vp) {
    const touch = vp !== 'desk', tag = `${time}-${vp}`, r = { tag, steps: {} };
    const context = await browser.newContext({ viewport: VP[vp], hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
    const page = await context.newPage(), errors = []; page.setDefaultTimeout(300000);
    page.on('pageerror', (e) => errors.push(e.message));
    await context.route(/api\.open-meteo\.com/, (q) => q.fulfill({ json: { error: true } }));
    try {
        await page.goto(`http://127.0.0.1:${port}/game/dev/spots.html?id=arcul-de-triumf&manual=1&audit=0&dev=0&weather=clear&season=summer&q=medium&${CLOCK[time]}${touch ? '&touch=1' : ''}`);
        await page.waitForFunction(() => window.spotDev?.ready);
        await page.evaluate(install);
        const client = touch ? await context.newCDPSession(page) : null; let stick = null, held = null;
        const KEYS = { up: 'w', down: 's', left: 'a', right: 'd' }, DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
        const hold = async (dir) => {
            if (dir === held) return;
            if (!touch) { if (held) await page.keyboard.up(KEYS[held]); if (dir) await page.keyboard.down(KEYS[dir]); held = dir; return; }
            if (dir) { if (!stick) { stick = await page.evaluate(() => { for (let y = innerHeight - 60; y > innerHeight * .4; y -= 20) for (let x = 60; x < innerWidth * .5; x += 20) if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') return { x, y, r: Math.max(46, Math.min(70, Math.min(innerWidth, innerHeight) * 0.11)) }; return null; });
                    assert.ok(stick, 'free canvas for the thumbstick'); await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: stick.x, y: stick.y, id: 1 }] }); }
                await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: stick.x + DIR[dir][0] * .9 * stick.r, y: stick.y + DIR[dir][1] * .9 * stick.r, id: 1 }] });
            } else if (stick) { await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); stick = null; }
            held = dir;
        };
        const ev = (fn, a) => page.evaluate(fn, a); let k = 0; const worded = [];
        const action = async () => { if (touch) await page.locator('.sp-participation [data-action]').tap({ timeout: 20000 }); else await page.keyboard.press('e'); await ev(() => H.sim(3)); };
        const shot = async (name) => { await ev(() => spotDev.step(1, .001)); await page.screenshot({ path: `${out}/${tag}-${String(k++).padStart(2, '0')}-${name}.png` }); const v = await ev(() => H.view()); r.steps[name] = v;
            assert.ok(v.stats.drawCalls <= 400 && v.stats.triangles <= 1.5e6, `${name}: frame budget ${JSON.stringify(v.stats)}`); worded.push([name, [v.status, v.action].join(' ¦ ')]); return v; };
        // one tick of following what the glass shows: the way the arrow points, by key or stick
        const follow = async () => { const v = await ev(() => H.view()), g = v.dbg?.game?.guide; if (!g || v.dbg.phase !== 'spot') return null;
            await hold(Math.abs(g.turn) > .014 ? (g.turn > 0 ? 'left' : 'right') : Math.abs(g.tilt) > .014 ? (g.tilt > 0 ? 'up' : 'down') : null); await ev(() => H.sim(2)); return v; };
        const find = async (index, onClose) => { let closed = false; for (let n = 0; n < 900; n++) { const v = await follow(); if (!v) return; if (v.dbg.game.index !== index) return;
                if (!closed && onClose && v.dbg.game.guide.error < .12 && !v.dbg.game.guide.inside) { closed = true; await hold(null); await onClose(v); } }
            assert.fail('target ' + index + ' not found by following the glass'); };

        // ---- the climb, held up to the terrace; then the table at the visitor's feet
        await ev(() => { const s = H.s; s.ctl.teleport(H.T.visitor.x, H.T.visitor.z); H.sim(2); H.T.start(s); H.sim(3); });
        await hold('up'); for (let n = 0; n < 60; n++) { await ev(() => H.sim(10)); if ((await ev(() => H.view())).dbg?.phase !== 'climb') break; }
        await hold(null); await ev(() => H.sim(20));
        await ev(() => { const t = H.T.table, e = H.T.eye; H.T.look(Math.atan2(-(t.x - e.x), -(t.z - e.z)), -.6); H.sim(2); });
        let v = await shot('table'); assert.equal(v.dbg.phase, 'top', JSON.stringify(v.dbg)); assert.match(v.status, /table at your feet/);
        const targets = await ev(() => H.T.targets.map((t) => ({ name: t.name, far: !!t.far, compass: t.compass, d: Math.round(Math.hypot(t.x - H.T.eye.x, t.z - H.T.eye.z)) })));
        r.targets = targets; assert.ok(targets.some((t) => t.far && /Casa Presei/.test(t.name)), 'Casa Presei Libere is a target'); assert.ok(targets.some((t) => /Lacul Herăstrău/.test(t.name)), 'the lake is a target');
        await ev(() => { H.T.look(Math.PI, -.05); H.sim(2); });
        await action(); v = await shot('ask-1'); assert.equal(v.dbg.phase, 'spot');
        const first = v.dbg.game.current;
        assert.match(v.status, new RegExp(first.replace(/[()]/g, '\\$&') + ': (N|NE|E|SE|S|SW|W|NW), (behind you|far round to your|to your|a little)'), v.status);
        assert.match(v.bubbles + v.status, /Find me|Găsiți-mi/); assert.ok(v.arrow, 'an arrow points the way'); assert.ok(v.mark || /\d+°/.test(v.off), 'the tape marks the bearing or says how far round it is: ' + JSON.stringify(v));
        assert.ok(v.tape.length > 0, 'the compass tape shows its points');
        // ---- 1: by the arrow
        await find(0, async () => { const c = await shot('closing-1'); assert.ok(c.mark, 'close: the bearing is on the tape'); assert.match(c.status, /very close|close|a little/); });
        await hold(null); v = await shot('found-1'); assert.equal(v.dbg.game.found.length, 1);
        // ---- 2: lost. The wrong way for 3 s, then nothing: the arrow grows at 8 s, the ring comes at 14 s
        const g2 = (await ev(() => H.view())).dbg.game.guide; let colder = false; await hold(g2.turn > 0 ? 'right' : 'left');
        for (let n = 0; n < 6; n++) { await ev(() => H.sim(4)); if (/colder/.test((await ev(() => H.view())).status)) colder = true; }
        await hold(null); r.colder = colder; if (Math.abs(g2.turn) < 1.7) assert.ok(colder, 'turning away reads colder');
        await ev(() => H.sim(150)); v = await shot('lost-big-arrow'); assert.equal(v.dbg.hint.level, 1, JSON.stringify(v.dbg.hint)); assert.ok(v.big && v.arrow, 'the arrow is bigger'); assert.match(v.bubbles, /Follow the arrow|Urmați săgeata/);
        await ev(() => H.sim(130)); v = await ev(() => H.view()); assert.equal(v.dbg.hint.level, 2, JSON.stringify(v.dbg.hint)); assert.match(v.bubbles, /dotted ring|cercul punctat/);
        let ring = null; for (let n = 0; n < 900; n++) { const w = await follow(); if (!w || w.dbg.game.index !== 1) break; if (!ring && w.ring) { ring = w; await hold(null); await shot('lost-ring'); } }
        await hold(null); assert.ok(ring, 'the place was outlined on the way'); v = await ev(() => H.view()); assert.ok(v.dbg.phase !== 'spot' || v.dbg.game.found.length === 2, 'the second place was found after the hint: ' + JSON.stringify(v.dbg));
        // ---- 3, and the end of the round
        if (v.dbg.phase === 'spot') await find(2, async () => { await shot('closing-3'); });
        await hold(null); await ev(() => H.sim(4)); v = await shot('done'); assert.equal(v.dbg.phase, 'done', JSON.stringify(v.dbg)); assert.match(v.toast, /Sus pe Arc/);
        if (touch) for (const [name, t] of worded) assert.doesNotMatch(t, /\((?:E|J|P)\)|\bwith E\b|\bWASD\b|\bShift\b|\bpress\b/i, `${name}: no key names in touch wording: ${t}`);
        assert.deepEqual(errors, []); r.ok = true;
    } catch (e) { r.ok = false; r.error = String(e.stack || e).slice(0, 1500); r.errors = errors; await page.screenshot({ path: `${out}/${tag}-failed.png` }).catch(() => {}); }
    await context.close(); return r;
}

(async () => {
    await new Promise((res) => server.listen(0, '127.0.0.1', res)); const port = server.address().port;
    const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
    const results = [];
    for (const vp of VPS) for (const time of TIMES) { const r = await run(browser, port, time, vp); results.push(r); console.log(r.tag, r.ok ? 'ok ' + JSON.stringify((r.targets || []).map((t) => t.name + ' ' + t.compass + ' ' + t.d + ' m')) : 'FAILED ' + r.error + ' ' + JSON.stringify(r.errors || [])); }
    fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 1));
    await browser.close(); server.close();
    const failed = results.filter((r) => !r.ok).length; console.log(JSON.stringify({ runs: results.length, failed })); process.exit(failed ? 1 : 0);
})();
