// Native phone inputs for the remaining short market / shore interactions.
// Every case declares its nearby setup pose; these are not public-route proofs.
const fs = require('node:fs'), cp = require('node:child_process'), assert = require('node:assert/strict'), { chromium } = require('playwright');
const out = process.env.OUT || '/tmp/tourist-shore-market'; fs.mkdirSync(out, { recursive: true }); fs.copyFileSync(__filename, `${out}/runner.cjs`);
(async () => {
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const report = { sourceCommit: cp.execFileSync('git', ['rev-parse', process.env.SOURCE_COMMIT || 'HEAD'], { encoding: 'utf8' }).trim(), touch: true, setup: 'Explicit nearby setup for each interaction, actual CDP look/action touches afterwards; no source/collider/crowd changes.', cases: [], errors: [], captures: [] };
    const save = () => fs.writeFileSync(`${out}/results.json`, JSON.stringify(report, null, 2));
    try {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), page = await context.newPage(), cdp = await context.newCDPSession(page);
        page.setDefaultTimeout(180000); page.on('pageerror', e => { report.errors.push(e.message); save(); });
        await page.route(/api\.open-meteo\.com/, r => r.fulfill({ json: { error: true } })); await page.addInitScript(() => requestAnimationFrame = () => 0);
        await page.goto(`http://127.0.0.1:${process.env.PORT || 8437}/game/?q=high`, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.game?.achievements);
        await page.evaluate(() => { window.step = (n = 1) => { for (let i = 0; i < n; i++) { game.syncModalControls(); game.spot.update(.05); } }; window.activityEvents = []; addEventListener('dmcv:activity', e => activityEvents.push({ ...e.detail })); game.setRoamTime('day'); game.setRoamWeather('clear'); game.setRoamSeason('summer'); });
        const tap = async selector => {
            const q = await page.locator(selector).evaluate(el => { const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (!el.contains(document.elementFromPoint(x, y))) throw Error(`Obstructed native target ${el.outerHTML.slice(0, 100)}`); return { x, y, width: r.width, height: r.height }; });
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: q.x, y: q.y, id: 1 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); return q;
        };
        const act = async () => { const q = await tap('[data-btn=act]'); assert.ok(q.width >= 44 && q.height >= 44); await page.evaluate(() => step()); return q; };
        const capture = async name => {
            const r = await page.evaluate(() => { game.drawFrame(); const a = game.camera.position.clone(), d = a.clone(); game.camera.getWorldPosition(a); game.camera.getWorldDirection(d); return { image: document.querySelector('canvas').toDataURL('image/webp', .85), capturedAt: new Date().toISOString(), position: { ...game.spot.position }, pose: { position: a.toArray(), bearing: (Math.atan2(d.x, -d.z) * 180 / Math.PI + 360) % 360, pitch: Math.asin(d.y) * 180 / Math.PI }, triangles: game.r3d.stats.triangles, calls: game.r3d.stats.drawCalls }; });
            fs.writeFileSync(`${out}/${name}.webp`, Buffer.from(r.image.split(',')[1], 'base64')); delete r.image; report.captures.push({ name, ...r }); save(); assert.ok(r.triangles <= 1.5e6 && r.calls <= 400); return r;
        };
        const setup = async kind => page.evaluate(kind => { const s = game.spot, it = s.spot.interactables.find(it => it.kind === kind); if (!it) throw Error(`Missing ${kind}`); s.ctl.enter(it.x, it.z, 0, it.y); s.input.flush(); step(); game.drawFrame(); return { position: { ...s.position }, kind, label: typeof it.label === 'function' ? it.label(s) : it.label }; }, kind);
        const aim = async target => {
            for (let n = 0; n < 45; n++) {
                const q = await page.evaluate(t => { const s = game.spot, p = s.camera.getWorldPosition(s.camera.position.clone()), dx = t.x - p.x, dz = t.z - p.z, desired = Math.atan2(-dx, -dz), pitch = Math.atan2(t.y - p.y, Math.hypot(dx, dz)); return { dx: (((s.ctl.heading - desired + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) / .0024, dy: (s.ctl.pitch - pitch) / .0024 }; }, target);
                // CDP touch movements below about ten CSS pixels can stay in
                // the browser's gesture slop. The game still requires its real
                // wall ray; this tolerance only stops the aiming helper.
                if (Math.abs(q.dx) < 25 && Math.abs(q.dy) < 25) return n;
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 285, y: 550, id: 2 }] });
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 285 + Math.max(-75, Math.min(75, q.dx / 1.6)), y: 550 + Math.max(-150, Math.min(150, q.dy / 1.6)), id: 2 }] });
                await page.evaluate(() => step()); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            }
            throw Error('Native touch look did not acquire the subject: ' + JSON.stringify(await page.evaluate(t => ({ target: t, position: { ...game.spot.position }, eye: game.camera.getWorldPosition(game.camera.position.clone()).toArray(), heading: game.spot.ctl.heading, pitch: game.spot.ctl.pitch, lookMode: game.input.lookMode, lookAllowed: game.input.lookAllowed, active: game.spot.ctl.active }), target)));
        };
        const test = async (name, fn) => { if (process.env.CASES && !process.env.CASES.split(',').includes(name)) return; const record = { name }; report.cases.push(record); save(); try { await fn(record); record.passed = true; } catch (e) { record.passed = false; record.failure = { message: e.message, stack: e.stack }; } save(); };
        if (!process.env.CASES?.startsWith('pier-')) await page.evaluate(() => game.enterSpot('pike-place'));
        // Pike Place Fish (pike-place-fish.js): the crew throw five salmon over the ice to the player behind the counter; a
        // catch needs the button at the end of the flight while facing the monger who threw it; three catches win
        const fishState = () => page.evaluate(() => ({ game: game.spot.spot.ctx.extras.fishToss.game, active: game.spot.spot.ctx.extras.participation.active, fish: game.achievements.isUnlocked('lm-pike-fish'), crew: game.achievements.isUnlocked('lm-pike-fish-crew'), count: game.spot.progress.fish || 0 }));
        const fishUntil = (cond) => page.evaluate(cond => { const f = () => game.spot.spot.ctx.extras.fishToss.game; for (let i = 0; i < 200 && f() && !(new Function('q', 'return ' + cond))(f()); i++) step(); return f(); }, cond);
        const faceThrower = async () => { const t = await page.evaluate(() => { const F = game.spot.spot.ctx.extras.fishToss, T = F.throwers[F.game.thrower], y = game.camera.getWorldPosition(game.camera.position.clone()).y; return { x: T.x, y, z: T.z }; }); return aim(t); };
        await test('fish-immediate-pause-cancellation', async r => {
            r.setup = await setup('fish'); r.controls = await act(); r.inFlight = await fishUntil("q.state === 'flight'");
            r.inFlight = await fishState(); assert.equal(r.inFlight.game.state, 'flight'); assert.equal(r.inFlight.active, true); assert.equal(r.inFlight.crew, false);
            await tap('#pause-btn'); r.paused = { ...(await fishState()), open: await page.evaluate(() => game.pauseOpen) };
            await tap('#pause-menu .pm-x[data-pa=resume]'); assert.equal(r.paused.open, true); assert.equal(r.paused.crew, false);
            assert.equal(r.paused.active, false, 'Unfinished fish toss survived host pause before another update'); assert.equal(r.paused.game, null);
        });
        await test('fish-native-timing-aim-and-completion', async r => {
            await page.evaluate(() => step(50)); r.setup = await setup('fish'); await act(); r.start = await fishState(); assert.equal(r.start.active, true);
            await fishUntil("q.state === 'flight' && q.time > 0.2 && !q.catchNow"); await tap('.sp-participation [data-action]'); // too early
            r.early = await fishState(); assert.equal(r.early.game.last, 'early'); assert.equal(r.early.game.catches, 0);
            r.catches = [];
            for (let i = 0; i < 3; i++) {
                await fishUntil("q.state === 'call'"); r.catches.push({ drags: await faceThrower() });
                await fishUntil("q.state === 'flight' && q.k > 0.5"); if (i === 0) await capture('fish-in-flight');
                await fishUntil('q.catchNow'); await tap('.sp-participation [data-action]'); r.catches[i].after = await fishState(); assert.equal(r.catches[i].after.game.last, 'catch', 'Facing the thrower at the end of the flight is a catch');
            }
            await page.evaluate(() => step(30)); r.complete = await fishState();
            assert.equal(r.complete.active, false); assert.equal(r.complete.fish, true); assert.equal(r.complete.crew, true); assert.ok(r.complete.count >= 3);
            r.events =await page.evaluate(() => activityEvents.filter(e => e.spot === 'pike-place')); assert.ok(r.events.some(e => e.id === 'fish-crew'));
        });
        if (process.env.ONLY !== 'fish') {
            await test('gum-native-aim-and-physical-wall-placement', async r => {
                // setup pose only: stand in Post Alley at the activity's point, find a gum face by trying the action at sixteen headings, then stand 1.5 m off it looking away
                r.setup = await page.evaluate(() => { const s = game.spot, X = s.spot.ctx.extras, it = X.gumMark.interactable; s.ctl.enter(it.x, it.z, 0, s.spot.ground.groundAt(it.x, it.z, -3)); step(2); let g = null;
                    for (let k = 0; k < 16 && !g; k++) { s.ctl.heading = k * Math.PI / 8; s.ctl.pitch = 0; s.ctl.place(); step(); game.drawFrame(); it.use(s); step(); if (X.participation.active) { g = X.gumMark.guide.position; X.participation.cancel('leave'); step(); } }
                    if (!g) throw Error('No gum face in reach of the activity point');
                    const dx = g[0] - s.ctl.x, dz = g[2] - s.ctl.z, d = Math.hypot(dx, dz); s.ctl.enter(g[0] - dx / d * 1.5, g[2] - dz / d * 1.5, Math.atan2(dx, dz), s.position.y); s.input.flush(); step(3); game.drawFrame();
                    const p = { ...s.position }; return { position: p, wall: { x: g[0], y: g[1], z: g[2] }, sky: { x: p.x - dx / d * 4, y: g[1] + 10, z: p.z - dz / d * 4 } }; });
                const mark = () => page.evaluate(() => { const f = game.spot.spot.ctx.extras.participation, g = game.spot.spot.ctx.extras.gumMark; return { active: !!f.active, pieces: g.pieces, guide: !!g.guide, award: game.achievements.isUnlocked('lm-gum-wall') }; });
                const use = '#spot-ui .sp-prompt [data-spot-use]', offered = async () => { await page.evaluate(() => step(2)); return page.locator(use).count(); };
                r.before = await mark(); r.skyDrags = await aim(r.setup.sky); if (await offered()) { await tap(use); await page.evaluate(() => step()); } r.sky = await mark(); assert.equal(r.sky.active, false, 'Looking away from the wall started the mark'); assert.equal(r.sky.pieces, r.before.pieces);
                r.wallDrags = await aim(r.setup.wall); assert.equal(await offered(), 1); await tap(use); await page.evaluate(() => step()); r.started = await mark(); assert.ok(r.started.active && r.started.guide, 'Facing the wall draws the chalk guide');
                await tap('.sp-participation [data-action]'); await page.evaluate(() => step(4)); r.piece = await mark(); assert.equal(r.piece.pieces, r.before.pieces + 1, 'A piece sticks where the visitor aims'); assert.equal(r.piece.award, false, 'One piece is not a mark'); await capture('gum-placed-on-wall');
                await tap('.sp-participation [data-leave]'); await page.evaluate(() => step()); assert.equal((await mark()).active, false);
            });
        }
        report.checked = true; save(); await context.close();
    } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
