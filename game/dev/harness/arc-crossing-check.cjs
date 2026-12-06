// The crossing to the Arc (spec 15, "Arcul de Triumf — the crossing"), played to its award as a first-time visitor
// would: alone and on the guided tour, with real keys (W, E) at 1280 × 720 or with the touch thumbstick and buttons at
// 390 × 844 / 844 × 390, by day and at night. Every run takes one deliberate step off on red and stands through one
// whole green. Checked on the way:
//   - the card mirrors the pedestrian head of the stage in turn (lamp, word, real seconds: the countdown is timed),
//     says "Crossing i of n", "Not enough time: wait for the next green" and "You stepped off on red: back to the kerb";
//   - the marks: the standing mark and the stop bar at the kerb, the guiding path to the kerb on red and over the
//     stages on green, the island as its end;
//   - the step off on red: walked back to the kerb at walking pace with the view unturned, never a jump;
//   - the light matches the traffic: no car moves over a stage on its green, cars are held at its line and pass on red;
//   - locals who waited at a kerb step off within two seconds of its green;
//   - on the tour the guide waits at the kerb with the visitor, is never on a carriageway on red, never gets a stage
//     ahead of a visitor who has not stepped off, reaches the island and leads on to the next stop; with the stop
//     skipped (mode `skip`: J / the Skip button at the kerb) the next leg crosses by the same lights;
//   - touch wording carries no key names, the card stays inside the screen, the frame stays in budget.
//
//   node game/dev/harness/arc-crossing-check.cjs [--modes=solo,tour,skip] [--times=day,night] [--vps=desk,phone,land] [--out=<dir>] [--root=<repo>]
//
// Serves the repo itself. Writes <out>/<mode>-<time>-<vp>-NN-<step>.png (a frame at every step) and results.json.
// Exit code 1 on a failed run.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const { chromium } = require('playwright');
const arg = (k, d) => { const a = process.argv.find((q) => q === `--${k}` || q.startsWith(`--${k}=`)); return a ? (a.includes('=') ? a.slice(k.length + 3) : true) : d; };
const root = path.resolve(arg('root', path.join(__dirname, '../../..'))), out = path.resolve(arg('out', '/tmp/arc-crossing'));
const MODES = String(arg('modes', 'solo,tour,skip')).split(','), TIMES = String(arg('times', 'day,night')).split(','), VPS = String(arg('vps', 'desk,phone,land')).split(',');
const VP = { desk: { width: 1280, height: 720 }, phone: { width: 390, height: 844 }, land: { width: 844, height: 390 } };
fs.mkdirSync(out, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.gz': 'application/gzip', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(req.url.split('?')[0])) + (req.url.split('?')[0].endsWith('/') ? 'index.html' : '');
    if (!f.startsWith(root)) { res.writeHead(403).end(); return; }
    fs.readFile(f, (e, b) => { if (e) { res.writeHead(404).end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});

// in the page: the simulation in 50 ms steps with a monitor that looks at every step
function install() {
    const s = spotDev.session, X = s.spot.ctx.extras, C = X.arcActivities.crossing, cars = X.arcAmbientTraffic.cars, n = C.stages.length;
    const stageAt = (st, x, z) => { const dx = st.to.x - st.from.x, dz = st.to.z - st.from.z, l2 = dx * dx + dz * dz; return { u: ((x - st.from.x) * dx + (z - st.from.z) * dz) / l2, lat: Math.abs((x - st.from.x) * dz - (z - st.from.z) * dx) / Math.sqrt(l2) }; };
    const inRoad = (i, x, z, w = 9) => { const q = stageAt(C.stages[i], x, z); return q.u > .08 && q.u < .92 && q.lat < w; };
    /** stages behind somebody walking to the island, + 0.5 while on a carriageway */
    const progress = (x, z) => { let p = 0; for (let i = 0; i < n; i++) { const q = stageAt(C.stages[i], x, z); if (q.u >= .92) p = i + 1; else if (q.u > .08 && q.lat < 9) p = i + .5; } return p; };
    const M = { ticks: 0, carsMovingOnGreen: 0, carsHeld: Array(n).fill(0), carsPassedOnRed: Array(n).fill(0), guideOnRed: 0, guideAhead: 0, guideFar: 0, maxStep: 0, turned: 0, backTicks: 0, errors: 0 };
    let last = { x: s.ctl.x, z: s.ctl.z, h: s.ctl.heading };
    const watch = () => {
        M.ticks++; const d = C.debug();
        for (let i = 0; i < n; i++) { const ph = C.plan.phase(i, C.clock).state;
            for (const c of cars) { if (!c.v.visible) continue; const on = inRoad(i, c.x, c.z, 2.5);
                if (ph !== 'wait' && on && c.speed > .6) M.carsMovingOnGreen++;
                if (ph !== 'wait' && c.stopAt?.stage === i && c.speed < .2) M.carsHeld[i]++;
                if (ph === 'wait' && on && c.speed > 2) M.carsPassedOnRed[i]++; }
            if (s.tour && s.guide && ph === 'wait' && inRoad(i, s.guide.x, s.guide.z)) { M.guideOnRed++; M.guideRedAt ||= { stage: i, ...stageAt(C.stages[i], s.guide.x, s.guide.z), me: stageAt(C.stages[i], s.ctl.x, s.ctl.z), clock: C.clock, said: document.querySelector('#spot-ui .sp-tour')?.textContent }; } }
        if (s.tour && s.guide) { const g = progress(s.guide.x, s.guide.z), p = progress(s.ctl.x, s.ctl.z); if (g >= Math.floor(p) + 1 && p === Math.floor(p)) M.guideAhead++; }
        const step = Math.hypot(s.ctl.x - last.x, s.ctl.z - last.z); M.maxStep = Math.max(M.maxStep, step);
        if (d.sendBack) { M.backTicks++; M.turned = Math.max(M.turned, Math.abs(s.ctl.heading - last.h)); }
        last = { x: s.ctl.x, z: s.ctl.z, h: s.ctl.heading };
    };
    const sim = (k = 1) => { for (let i = 0; i < k; i++) { s.update(.05); watch(); } };
    const face = (x, z, pitch = -.04) => { s.ctl.heading = Math.atan2(-(x - s.ctl.x), -(z - s.ctl.z)); s.ctl.pitch = pitch; s.ctl.place?.(); last.h = s.ctl.heading; };
    const go = (x, z, r = .5, max = 1500, stop = null) => { let k = 0; while (k++ < max) { if (Math.hypot(x - s.ctl.x, z - s.ctl.z) < r) return { ok: true, k }; if (stop?.()) return { stopped: true, k }; face(x, z); sim(1); } return { ok: false, k, x: s.ctl.x, z: s.ctl.z }; };
    const until = (cond, max = 4000) => { let k = 0; while (!cond() && k++ < max) sim(1); return { ok: k <= max, seconds: k * .05 }; };
    const ph = (i) => C.plan.phase(i, C.clock).state;
    const text = (sel) => document.querySelector(sel)?.textContent || '';
    const box = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { x0: b.left, y0: b.top, x1: b.right, y1: b.bottom, w: innerWidth, h: innerHeight }; };
    const hud = () => { const e = document.querySelector('.sp-signal'); return e ? { lamp: e.dataset.lamp, flash: 'flash' in e.dataset, key: e.dataset.key, word: e.querySelector('b').textContent, detail: e.querySelector('span').textContent, stage: e.querySelector('small').textContent, box: box('.sp-signal') } : null; };
    const view = () => { const d = C.debug(), G = s.guidePath; return { hud: hud(), status: text('.sp-participation [data-status]'), help: text('.sp-participation [data-help]'), action: text('.sp-participation [data-action]'), tour: text('#spot-ui .sp-tour'), prompt: text('#spot-ui .sp-prompt'), toast: [...document.querySelectorAll('#spot-ui .sp-toast')].map((t) => t.textContent).join(' | '),
        walk: d.walk, sendBack: d.sendBack, marks: d.marks, phases: d.phases.map((p) => p.state), rate: d.rate, goal: s.activityGoal ? { colour: s.activityGoal.colour, end: [G.track.x[G.track.n - 1], G.track.z[G.track.n - 1]], length: G.track.length, shown: G.shown, beacon: [G.beacon.position.x, G.beacon.position.z] } : null,
        pos: { x: s.ctl.x, z: s.ctl.z }, guide: s.guide && { x: s.guide.x, z: s.guide.z, d: Math.hypot(s.guide.x - s.ctl.x, s.guide.z - s.ctl.z), progress: progress(s.guide.x, s.guide.z) }, me: progress(s.ctl.x, s.ctl.z), tourState: s.tour && { i: s.tour.i, state: s.tour.state, n: s.tour.stops.length },
        stats: (({ drawCalls, triangles }) => ({ drawCalls, triangles }))(spotDev.r3d.stats) }; };
    /** the locals waiting at either kerb of stage i (to be asked again two seconds after its green) */
    const waiting = (i) => C.locals.peds.filter((p) => p.rest <= 0 && p.speed < .2 && Math.min(Math.abs(p.s - C.stages[i].s0), Math.abs(p.s - C.stages[i].s1)) < .7);
    if (document.body.classList.contains('touch')) { s.input.setTouchMode('foot'); document.body.classList.add('in-spot'); } // (as main.js does for a visit)
    window.H = { s, C, M, sim, face, go, until, ph, view, waiting, stageAt, progress, u: (i) => stageAt(C.stages[i], s.ctl.x, s.ctl.z).u };
    sim(40);
}

async function run(browser, port, mode, time, vp) {
    const touch = vp !== 'desk', tag = `${mode}-${time}-${vp}`, r = { tag, steps: {} };
    const context = await browser.newContext({ viewport: VP[vp], hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
    const page = await context.newPage(), errors = []; page.setDefaultTimeout(300000);
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (/\[spots\] map\/tour/.test(m.text())) errors.push(m.text()); });
    await context.route(/api\.open-meteo\.com/, (q) => q.fulfill({ json: { error: true } }));
    try {
        await page.goto(`http://127.0.0.1:${port}/game/dev/spots.html?id=arcul-de-triumf&manual=1&audit=0&dev=0&weather=clear&season=summer&q=medium&${time === 'night' ? 'ov=night&hour=22' : 'ov=day&hour=12'}${touch ? '&touch=1' : ''}`);
        await page.waitForFunction(() => window.spotDev?.ready);
        await page.evaluate(install);
        const client = touch ? await context.newCDPSession(page) : null; let stick = null;
        const forward = async (on) => {
            if (!touch) return on ? page.keyboard.down('w') : page.keyboard.up('w');
            if (on) { // the floating thumbstick: a touch on free canvas in the lower left, pushed up
                if (!stick) { stick = await page.evaluate(() => { for (let y = innerHeight - 60; y > innerHeight * .45; y -= 20) for (let x = 60; x < innerWidth * .45; x += 20) if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') return { x, y, r: Math.max(46, Math.min(70, Math.min(innerWidth, innerHeight) * 0.11)) }; return null; });
                    assert.ok(stick, 'free canvas for the thumbstick'); await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: stick.x, y: stick.y, id: 1 }] }); }
                await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: stick.x, y: stick.y - .9 * stick.r, id: 1 }] });
            } else if (stick) { await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); stick = null; }
        };
        const use = async () => { if (touch) await page.locator('#spot-ui [data-spot-use]').tap({ timeout: 20000 }); else await page.keyboard.press('e'); await page.evaluate(() => H.sim(3)); };
        const ev = (fn, a) => page.evaluate(fn, a), walk = async (fn, a) => { await forward(true); const q = await ev(fn, a); await forward(false); await ev(() => H.sim(2)); return q; };
        let k = 0; const worded = [];
        const shot = async (name) => { await ev(() => spotDev.step(1, .001)); await page.screenshot({ path: `${out}/${tag}-${String(k++).padStart(2, '0')}-${name}.png` }); const v = await ev(() => H.view()); r.steps[name] = v;
            assert.ok(v.stats.drawCalls <= 400 && v.stats.triangles <= 1.5e6, `${name}: frame budget ${JSON.stringify(v.stats)}`);
            if (v.hud) { const b = v.hud.box; assert.ok(b.x0 >= 0 && b.y0 >= 0 && b.x1 <= b.w && b.y1 <= b.h, `${name}: the signal card is inside the screen ${JSON.stringify(b)}`); }
            worded.push([name, [v.status, v.help, v.action, v.tour, v.prompt, v.hud?.detail || ''].join(' ¦ ')]); return v; };
        const face = (i, end = 'to') => ev(([i, end]) => { const p = H.C.stages[i][end]; H.face(p.x, p.z, .02); }, [i, end]);
        const lampIs = (v, i) => assert.equal(v.hud.lamp, v.phases[i] === 'wait' ? 'stop' : 'go', 'the card shows the head of stage ' + (i + 1));

        // ---- the stop skipped: the next leg still crosses by the lights, the guide with the visitor
        const skipped = async () => {
            if (touch) await page.locator('[data-tour-skip]').tap({ timeout: 20000 }); else await page.keyboard.press('j'); await ev(() => H.sim(3));
            let v = await ev(() => H.view()); assert.deepEqual([v.tourState.i, v.tourState.state], [1, 'walk'], 'skipped to the next stop'); assert.equal(v.walk, null);
            for (const i of [0, 1]) {
                await walk((i) => H.go(H.C.stages[i].from.x, H.C.stages[i].from.z, .6, 600), i);
                await ev((i) => { H.until(() => H.ph(i) === 'wait' && H.C.plan.phase(i, H.C.clock).left / H.C.rate > 8); H.sim(40); }, i); await face(i);
                v = await shot(`skip-red-${i + 1}`); assert.equal(v.guide.progress, i, 'the guide waits at the kerb on red: ' + JSON.stringify(v.guide)); assert.ok(v.guide.d < 7); assert.match(v.tour, /We wait here together/);
                await ev((i) => { H.until(() => H.ph(i) === 'walk'); H.sim(30); }, i); v = await ev(() => H.view()); assert.equal(v.guide.progress, i, 'and does not step off before the visitor'); assert.match(v.tour, /Step off now/);
                await walk((i) => H.go(H.C.stages[i].to.x, H.C.stages[i].to.z, .4, 600, () => H.u(i) > .5), i); v = await shot(`skip-mid-${i + 1}`); assert.ok(v.guide.progress >= i + .5 && v.guide.progress <= i + 1 && v.guide.d < 12, 'then crosses with the visitor and waits on the far side: ' + JSON.stringify(v.guide));
                await walk((i) => H.go(H.C.stages[i].to.x, H.C.stages[i].to.z, .4, 600, () => H.u(i) > .97), i);
            }
            await walk(() => { let k = 0; while (H.s.tour?.state === 'walk' && k++ < 1500) { H.face(H.s.guide.x, H.s.guide.z); H.sim(1); } return k; });
            await ev(() => H.sim(10)); v = await shot('skip-next-stop'); assert.deepEqual([v.tourState.i, v.tourState.state], [1, 'arrive'], 'the guide reaches the next stop on the island'); assert.match(v.tour, /Climb to the terrace/);
            const m = await ev(() => H.M); r.monitor = m; r.greens = [];
            assert.equal(m.guideOnRed, 0, 'the guide is never on a carriageway on red: ' + JSON.stringify(m.guideRedAt)); assert.equal(m.guideAhead, 0, 'the guide never gets a stage ahead of a visitor at the kerb'); assert.equal(m.carsMovingOnGreen, 0);
            if (touch) for (const [name, t] of worded) assert.doesNotMatch(t, /\((?:E|J|P)\)|\bwith E\b|\bWASD\b|\bpress\b/i, `${name}: no key names in touch wording: ${t}`);
            assert.deepEqual(errors, []); r.ok = true; await context.close(); return r;
        };
        await face(0, 'from'); await shot('arrive');
        if (mode !== 'solo') {
            assert.ok((await walk(() => H.go(H.s.guide.x, H.s.guide.z, 2.1))).ok, 'reached the guide');
            await shot('guide-prompt'); await use(); await ev(() => H.sim(20));
            let v = await shot('tour-started'); assert.ok(v.tourState, 'E / Use on the guide starts the tour'); assert.match(v.tour, /Cross to the Arc/);
        }
        assert.ok((await walk(() => H.go(H.C.startPoint.x, H.C.startPoint.z, 1.2))).ok, 'reached the start of the footway');
        if (mode !== 'solo') assert.ok((await ev(() => H.until(() => H.s.tour?.state === 'arrive' && H.s.tour.said, 600))).ok, 'the guide walks to the kerb and speaks');
        await ev(() => H.sim(4)); await face(0);
        let v = await shot('kerb-prompt'); assert.match(v.prompt, /Cross to the Arc/); if (mode !== 'solo') assert.ok(v.guide.d < 5, 'the guide stands at the kerb');
        if (mode === 'skip') return await skipped();
        await use(); v = await ev(() => H.view()); assert.ok(v.walk, 'E / Use starts the crossing'); assert.ok(v.hud, 'the signal card is up');

        // ---- stage 1, on red: what counts, where to stand, how long
        await ev(() => { H.until(() => H.ph(0) === 'wait' && H.C.plan.phase(0, H.C.clock).left / H.C.rate > 9); H.sim(30); }); await face(0);
        v = await shot('wait-red'); lampIs(v, 0); assert.equal(v.hud.word, 'Wait'); assert.match(v.hud.detail, /^green in \d+ s$/); assert.match(v.hud.stage, /^Crossing 1 of 2/);
        assert.deepEqual(v.marks, { pad: true, ring: true, bar: true }, 'the standing mark, the stop bar and the refuge ring'); assert.ok(v.goal && v.goal.length < 6, 'no line over the carriageway on red');
        assert.ok(Math.hypot(v.goal.beacon[0] - (await ev(() => H.C.stages.at(-1).to.x)), 0) < .1, 'the beacon marks the island');
        if (mode === 'tour') { assert.ok(v.guide.d < 6 && v.guide.progress === 0, 'the guide waits at the kerb with the visitor: ' + JSON.stringify(v.guide)); assert.match(v.tour, /We wait here together/); }
        const told = +v.hud.detail.match(/\d+/)[0];
        // ---- the deliberate step off on red
        const off = await walk(() => H.go(H.C.stages[0].to.x, H.C.stages[0].to.z, .5, 400, () => H.C.debug().walk?.jaywalks > 0)); assert.ok(off.stopped, 'stepping off on red is noticed');
        await ev(() => H.sim(2)); v = await shot('red-step'); assert.equal(v.hud.word, 'Back'); assert.equal(v.hud.detail, 'You stepped off on red: back to the kerb'); assert.match(v.status, /stepped off on red/); assert.equal(v.hud.lamp, 'stop');
        if (mode === 'tour') assert.match(v.tour, /Not on red/);
        assert.ok((await ev(() => H.until(() => H.C.debug().walk?.status === 'waiting' && !H.C.debug().sendBack, 400))).ok, 'walked back to the kerb');
        v = await shot('sent-back'); assert.equal(v.walk.jaywalks, 1); assert.ok(v.me === 0, 'back off the carriageway');
        let m = await ev(() => H.M); assert.ok(m.backTicks > 3, 'walked back, not put back'); assert.ok(m.turned < 1e-6, 'the view is not turned on the way back'); assert.ok(m.maxStep < .13, 'no jump: ' + m.maxStep);
        await walk(() => H.go(H.C.stages[0].from.x, H.C.stages[0].from.z, .5, 300));
        // ---- the green: the countdown was true, the locals step off, the line runs over the stages
        const greens = [];
        const green = async (i, name) => {
            await ev((i) => H.until(() => H.ph(i) === 'wait'), i); const before = (await ev(() => H.view())).hud.detail.match(/green in (\d+) s/);
            const waited = await ev((i) => { const t = H.until(() => H.C.plan.phase(i, H.C.clock).left < .4 && H.ph(i) === 'wait'); window.W = H.waiting(i); H.until(() => H.ph(i) === 'walk'); return t.seconds; }, i);
            if (before) assert.ok(Math.abs(+before[1] - waited) <= 1.6, `the countdown is in real seconds: told ${before[1]}, waited ${waited.toFixed(1)}`);
            await ev(() => H.sim(40)); greens.push(await ev(() => ({ waited: W.length, off: W.filter((p) => p.speed > .5).length }))); await face(i);
            const q = await shot(name); lampIs(q, i); assert.equal(q.hud.word, 'Walk'); assert.match(q.hud.detail, /^\d+ s left$/); assert.equal(q.marks.bar, false, 'no stop bar on green');
            assert.ok(q.goal.length > 12 && q.goal.colour === '#34d399', 'the line runs over the carriageway on green'); assert.match(q.status, /^Cross now/); return q;
        };
        v = await green(0, 'green-locals'); if (mode === 'tour') assert.match(v.tour, /Step off now/);
        assert.ok(told > 5, 'a countdown was shown');
        await walk(() => H.go(H.C.stages[0].to.x, H.C.stages[0].to.z, .4, 600, () => H.u(0) > .5));
        v = await shot('mid-stage-1'); assert.equal(v.walk.status, 'crossing'); assert.equal(v.hud.word, 'Walk'); assert.match(v.status, /refuge/); if (mode === 'tour') assert.ok(v.guide.progress >= .5 && v.guide.d < 9, 'the guide crosses with the visitor: ' + JSON.stringify(v.guide));
        assert.ok((await walk(() => H.go(H.C.stages[0].to.x, H.C.stages[0].to.z, .4, 600, () => H.C.debug().walk?.stage === 1))).stopped, 'the refuge is reached');
        await ev(() => H.sim(10)); await face(1, 'from'); v = await shot('refuge'); assert.match(v.hud.stage, /^Crossing 2 of 2/); lampIs(v, 1);
        await walk(() => H.go(H.C.stages[1].from.x, H.C.stages[1].from.z, .6, 600));
        await ev(() => { H.until(() => H.ph(1) === 'wait' && H.C.plan.phase(1, H.C.clock).left / H.C.rate > 6); H.sim(20); }); await face(1);
        v = await shot('kerb2-red'); assert.equal(v.hud.word, 'Wait'); assert.equal(v.marks.pad, true); assert.equal(v.marks.ring, false, 'the last stage ends at the beacon on the island');
        if (mode === 'tour') assert.ok(v.guide.progress === 1 && v.guide.d < 7, 'the guide waits on the refuge with the visitor: ' + JSON.stringify(v.guide));
        // ---- the missed green: stand through it
        await ev(() => { H.until(() => H.ph(1) === 'walk'); H.until(() => H.C.debug().advice?.key === 'short' || H.ph(1) !== 'walk'); H.sim(4); }); await face(1);
        v = await shot('green-running-out'); assert.equal(v.hud.key, 'short'); assert.equal(v.hud.word, 'Wait'); assert.match(v.hud.detail, /^Not enough time: wait for the next green \(\d+ s\)$/); assert.equal(v.hud.lamp, 'go'); assert.ok(v.goal.length < 6, 'the line is taken back to the kerb');
        if (mode === 'tour') assert.match(v.tour, /Not enough green left/);
        await ev(() => { H.until(() => H.ph(1) === 'blink'); H.sim(12); }); await face(1);
        v = await shot('missed-green'); assert.equal(v.hud.key, 'late'); assert.ok(v.hud.flash); assert.equal(v.walk.jaywalks, 1, 'standing still is no mistake'); assert.equal(v.walk.stage, 1);
        if (mode === 'tour') assert.ok(v.guide.progress === 1 && v.guide.d < 7, 'the guide stays with a visitor who missed the green: ' + JSON.stringify(v.guide));
        v = await green(1, 'green-2');
        await walk(() => H.go(H.C.stages[1].to.x, H.C.stages[1].to.z, .4, 600, () => H.u(1) > .5)); v = await shot('mid-stage-2'); assert.match(v.status, /island of the Arc/);
        assert.ok((await walk(() => H.go(H.C.stages[1].to.x, H.C.stages[1].to.z, .3, 600, () => !H.C.debug().walk))).stopped, 'the island is reached');
        await ev(() => H.sim(8)); v = await shot('island-award'); assert.match(v.toast, /Cu răbdare/); assert.match(v.toast, /after 1 try against the light/); assert.equal(v.hud, null); assert.equal(v.marks, false); assert.equal(v.goal, null);
        if (mode === 'tour') {
            assert.deepEqual([v.tourState.i, v.tourState.state], [1, 'walk'], 'the tour goes on to its next stop'); assert.ok(v.guide.progress >= 1.5, 'the guide came across: ' + JSON.stringify(v.guide));
            await ev(() => { const x = H.C.stages.at(-1).to.x - 3.5; H.sim(160); H.until(() => H.s.guide.x < x, 400); H.face(H.s.guide.x, H.s.guide.z, -.05); H.sim(2); }); v = await shot('tour-after'); assert.equal(v.guide.progress, 2, 'the guide is on the island'); assert.ok(v.guide.x < (await ev(() => H.C.stages.at(-1).to.x)) - 3, 'and leads on from there');
        }
        m = await ev(() => H.M); r.monitor = m; r.greens = greens;
        assert.equal(m.carsMovingOnGreen, 0, 'no car moves over a stage on its green'); assert.ok(m.carsHeld.every((q) => q > 0), 'cars are held at each line on green: ' + m.carsHeld); assert.ok(m.carsPassedOnRed.every((q) => q > 0), 'cars pass on red: ' + m.carsPassedOnRed);
        assert.ok(m.maxStep < .26, 'the walker never jumps: ' + m.maxStep);
        for (const g of greens) assert.equal(g.off, g.waited, 'every local who waited stepped off on the green: ' + JSON.stringify(greens));
        assert.ok(greens.some((g) => g.waited > 0), 'locals waited at a kerb for one of the two greens: ' + JSON.stringify(greens));
        if (mode === 'tour') { assert.equal(m.guideOnRed, 0, 'the guide is never on a carriageway on red: ' + JSON.stringify(m.guideRedAt)); assert.equal(m.guideAhead, 0, 'the guide never gets a stage ahead of a visitor at the kerb'); }
        if (touch) for (const [name, t] of worded) assert.doesNotMatch(t, /\((?:E|J|P)\)|\bwith E\b|\bWASD\b|\bpress\b/i, `${name}: no key names in touch wording: ${t}`);
        assert.deepEqual(errors, []); r.ok = true;
    } catch (e) { r.ok = false; r.error = String(e?.stack || e).split('\n').slice(0, 6).join('\n'); try { await page.screenshot({ path: `${out}/${tag}-failed.png` }); } catch { /* closed */ } }
    await context.close(); return r;
}

(async () => {
    await new Promise((q) => server.listen(0, '127.0.0.1', q));
    const port = server.address().port, results = [];
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    try {
        for (const vp of VPS) for (const time of TIMES) for (const mode of MODES) {
            const r = await run(browser, port, mode, time, vp); results.push(r);
            console.log(r.tag, r.ok ? 'ok' : 'FAILED', r.ok ? JSON.stringify({ greens: r.greens, held: r.monitor.carsHeld, passed: r.monitor.carsPassedOnRed, maxStep: +r.monitor.maxStep.toFixed(3) }) : r.error);
            if (!r.ok && arg('bail', false)) break;
        }
    } finally { await browser.close(); server.close(); }
    fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 1));
    const failed = results.filter((r) => !r.ok).length; console.log(JSON.stringify({ runs: results.length, failed }));
    if (failed) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 1; });
