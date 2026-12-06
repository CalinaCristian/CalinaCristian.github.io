// Native mouse / CDP touch proof. Setup poses isolate feature controls; they do
// not establish walking access from the destination's public arrival.
const fs = require('node:fs');
const cp = require('node:child_process');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const port = process.env.PORT || 8431;
const touch = process.env.TOUCH === '1';
const out = process.env.OUT || '/tmp/tourist-seattle-participation';
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(__filename, `${out}/runner.cjs`);

(async () => {
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const result = { sourceCommit: cp.execFileSync('git', ['rev-parse', process.env.SOURCE_COMMIT || 'HEAD'], { encoding: 'utf8' }).trim(), touch, setup: 'Initial feature-adjacent poses isolate controls; public arrival routes require separate verification.', cases: [], errors: [] };
    let page;
    const save = () => fs.writeFileSync(`${out}/results.json`, JSON.stringify(result, null, 2));
    try {
        const context = await browser.newContext({ viewport: touch ? { width: 390, height: 844 } : { width: 1280, height: 720 }, hasTouch: touch, isMobile: touch });
        page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        page.setDefaultTimeout(120000);
        page.on('pageerror', error => result.errors.push(error.message));
        await page.route(/api\.open-meteo\.com/, route => route.fulfill({ json: { error: true } }));
        await page.addInitScript(() => requestAnimationFrame = () => 0);
        const boot = async () => { await page.goto(`http://127.0.0.1:${port}/game/?q=high`, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.game?.achievements);
        await page.evaluate(() => {
            window.step = (n = 1) => { for (let i = 0; i < n; i++) { game.syncModalControls(); game.spot.update(.05); } };
            window.flow = () => game.spot.spot.ctx.extras.participation;
            game.setRoamHour(12); game.setRoamSeason('summer'); game.setRoamWeather('clear');
        }); };
        await boot();
        const tap = async selector => {
            if (!touch) return page.locator(selector).click();
            // Verify the actual current DOM hit, then send a real touchscreen
            // gesture at the same point, independently of locator hit checks.
            const point = await page.locator(selector).evaluate(el => {
                const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
                if (!el.contains(document.elementFromPoint(x, y))) throw Error('Native tap point is actually obstructed');
                return { x, y };
            });
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...point, id: 1 }] });
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        };
        const enter = async (id, key, title, walkUp = false) => {
            await page.evaluate(async ({ id, key, title, walkUp }) => {
                await game.enterSpot(id);
                window.hunt = () => game.spot.spot.ctx.extras[key];
                const s = game.spot, it = s.spot.interactables.find(it => it.label === title);
                if (!it) throw Error(`Missing interaction: ${title}`);
                if (walkUp) { // from the arrival side, inside the prompt's reach, facing it
                    const sp = s.spot.spawns[s.spot.id], dx = sp.x - it.x, dz = sp.z - it.z, L = Math.hypot(dx, dz) || 1, k = (it.r || 2) * .7;
                    s.ctl.enter(it.x + dx / L * k, it.z + dz / L * k, Math.atan2(dx, dz), it.y); s.input.flush(); step(20); game.drawFrame(); return;
                }
                s.ctl.enter(it.x, it.z, Math.PI, it.y); s.input.flush(); step(); game.drawFrame();
            }, { id, key, title, walkUp });
        };
        const start = async () => {
            if (touch) await tap('[data-btn=act]'); else await page.keyboard.press('e');
            await page.evaluate(() => step());
            assert.ok(await page.evaluate(() => flow().active));
            const controls = await page.locator('.sp-participation').evaluate(el => ({ panel: el.getBoundingClientRect().toJSON(), buttons: [...el.querySelectorAll('button')].map(b => b.getBoundingClientRect().toJSON()) }));
            assert.ok(controls.buttons.every(b => b.width >= 44 && b.height >= 44));
            assert.ok(controls.panel.left >= 0 && controls.panel.right <= (touch ? 390 : 1280) && controls.panel.bottom <= (touch ? 844 : 720));
            return controls;
        };
        const frame = async label => {
            const f = await page.evaluate(() => {
                game.drawFrame();
                const q = game.camera.position.clone(), d = q.clone(); game.camera.getWorldPosition(q); game.camera.getWorldDirection(d);
                return { image: document.querySelector('canvas').toDataURL('image/webp', .85), visibility: hunt()?.visibility, position: { ...game.spot.position }, camera: { position: q.toArray(), bearing: (Math.atan2(d.x, -d.z) * 180 / Math.PI + 360) % 360, pitch: Math.asin(d.y) * 180 / Math.PI }, triangles: game.r3d.stats.triangles, calls: game.r3d.stats.drawCalls };
            });
            fs.writeFileSync(`${out}/${label}.webp`, Buffer.from(f.image.split(',')[1], 'base64')); delete f.image;
            assert.ok(f.triangles <= 1.5e6 && f.calls <= 400, JSON.stringify(f));
            return { file: `${label}.webp`, ...f };
        };
        if (!process.env.ONLY_SPOTS || process.env.ONLY_SPOTS.split(',').includes('space-needle')) {
            await enter('space-needle', 'needleElevator', 'Up the Needle: ride the elevator (41 s)');
            const elevator = result.elevator = { cancels: [] }, origin = await page.evaluate(() => ({ ...game.spot.position }));
            for (const mode of ['leave', 'escape', 'pause', 'conditions', 'photo', 'map', 'hidden']) {
                elevator.controls = await start(); await page.evaluate(() => step(40));
                assert.ok(await page.evaluate(() => hunt().debug()?.t > 1));
                assert.ok(!await page.evaluate(() => game.achievements.isUnlocked('lm-needle-up')));
                if (mode === 'leave') await tap('.sp-participation [data-leave]');
                else if (mode === 'escape') await page.keyboard.press('Escape');
                else await page.evaluate(mode => {
                    if (mode === 'pause') game.togglePause(true);
                    if (mode === 'conditions') { game.buildConditions(); game.toggleConditions(true); }
                    if (mode === 'photo') game.photo.open();
                    if (mode === 'map') game.spot.openMap();
                    if (mode === 'hidden') { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; }
                    step();
                }, mode);
                const state = await page.evaluate(() => ({ active: flow().active, ride: hunt().debug(), position: { ...game.spot.position }, walker: game.spot.ctl.active, award: game.achievements.isUnlocked('lm-needle-up') }));
                assert.ok(!state.active && !state.ride && state.walker && !state.award, JSON.stringify({ mode, state }));
                for (const key of ['x', 'y', 'z']) assert.ok(Math.abs(state.position[key] - origin[key]) < .01);
                elevator.cancels.push({ mode, ...state }); save();
                await page.evaluate(() => { game.togglePause(false); if (game.condOpen) game.toggleConditions(false); if (game.photo.active) game.photo.close(); game.spot.ui.closePanel(); game.spot.input.flush(); step(); });
            }
            await start(); await tap('.sp-participation [data-action]'); await page.evaluate(() => step(100));
            elevator.midpoint = await frame('elevator-moving');
            assert.ok(!await page.evaluate(() => game.achievements.isUnlocked('lm-needle-up')));
            await page.evaluate(() => step(110));
            elevator.complete = await page.evaluate(() => ({ active: flow().active, ride: hunt().debug(), position: { ...game.spot.position }, walker: game.spot.ctl.active, award: !!game.spot.progress.activities?.['space-needle:elevator'], retiredRideAward: game.achievements.isUnlocked('lm-needle-up'), retiredDeckAward: game.achievements.isUnlocked('lm-needle-360') }));
            assert.ok(elevator.complete.award && !elevator.complete.active && elevator.complete.walker && !elevator.complete.retiredRideAward && !elevator.complete.retiredDeckAward); // the ride is the first beat of "Up the Needle"
            elevator.arrival = await frame('elevator-loupe-arrival'); save();
        }

        // The offered Seattle activities that open a panel: started by a real E press / tap from the walk-up spot, their
        // controls fit the screen, and waiting or leaving awards nothing. (The photo walks at Chihuly, on the Loupe and at
        // MoPOP are retired: photo-hunt.js PHOTO_WALKS_OFFERED. The Gum Wall mark is played by tourist-shore-market-check.cjs.)
        let lastSpot = result.elevator ? 'space-needle' : null;
        for (const [id, title, award, walkUp] of [
            ['space-needle', 'Play Sonic Bloom', 'lm-sonic-bloom', true], // (walked up to: its centre is among the flowers' stems)
            ['pike-place', 'Join the line at the first Starbucks', 'lm-pike-starbucks'],
        ].filter(([id]) => !process.env.ONLY_SPOTS || process.env.ONLY_SPOTS.split(',').includes(id))) {
            if (id !== lastSpot) { if (lastSpot) await boot(); lastSpot = id; } // (a fresh page per visit: one scene at a time)
            await enter(id, 'participation', title, !!walkUp);
            const rec = { id, title, controls: await start() }; result.cases.push(rec); save();
            await page.evaluate(() => step(100));
            rec.frame = await frame(`${id}-${award}`);
            assert.ok(!await page.evaluate(id => game.achievements.isUnlocked(id), award), `${title}: waiting awarded it`);
            await tap('.sp-participation [data-leave]'); await page.evaluate(() => step(2));
            assert.ok(!await page.evaluate(() => flow().active), `${title}: Leave did not close it`);
            assert.ok(!await page.evaluate(id => game.achievements.isUnlocked(id), award), `${title}: leaving awarded it`);
            rec.cancelAward = false; save();
        }
        await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.game?.achievements);
        result.persisted = await page.evaluate(() => ['lm-sonic-bloom', 'lm-pike-starbucks', 'lm-needle-nerve'].map(id => ({ id, unlocked: game.achievements.isUnlocked(id) })));
        assert.ok(result.persisted.every(a => !a.unlocked), JSON.stringify(result.persisted));
        assert.deepEqual(result.errors, []); result.passed = true; save(); await context.close();
    } catch (error) {
        result.failure = { message: error.message, stack: error.stack };
        if (page) {
            result.failure.state = await page.evaluate(() => {
                const button = document.querySelector('.sp-participation [data-action]'), box = button?.getBoundingClientRect(), parents = [];
                for (let p = button; p; p = p.parentElement) { const s = getComputedStyle(p); parents.push({ tag: p.tagName, id: p.id, className: p.className, pointer: s.pointerEvents, display: s.display, visibility: s.visibility, opacity: s.opacity, transform: s.transform, zIndex: s.zIndex }); }
                return { position: { ...game.spot?.position }, visibility: typeof hunt === 'function' ? hunt()?.visibility : null, active: typeof flow === 'function' ? flow()?.active : null, bodyClass: document.body.className, button: box?.toJSON(), hit: box ? document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.outerHTML?.slice(0, 300) : null, parents };
            }).catch(() => null);
            await page.screenshot({ path: `${out}/failed-ui.webp`, type: 'webp' }).catch(() => {});
        }
        save(); throw error;
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
