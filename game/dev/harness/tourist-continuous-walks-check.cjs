// Production OnFootController physics with its documented harness auto input.
// Setup writes are labelled per case. No movement bypasses floor, collider or
// crowd handling; this runner does not claim mouse/touch input coverage.
const fs = require('node:fs'), cp = require('node:child_process'), assert = require('node:assert/strict');
const { chromium } = require('playwright');
const out = process.env.OUT || '/tmp/tourist-continuous-walks'; fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(__filename, `${out}/runner.cjs`);
(async () => {
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const result = { sourceCommit: cp.execFileSync('git', ['rev-parse', process.env.SOURCE_COMMIT || 'HEAD'], { encoding: 'utf8' }).trim(), input: 'Production OnFootController.auto harness input; physics, floors, colliders and crowd retained.', cases: [], errors: [] };
    const save = () => fs.writeFileSync(`${out}/results.json`, JSON.stringify(result, null, 2));
    try {
        const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage();
        page.setDefaultTimeout(180000); page.on('pageerror', error => result.errors.push(error.message));
        await page.route(/api\.open-meteo\.com/, route => route.fulfill({ json: { error: true } }));
        await page.addInitScript(() => requestAnimationFrame = () => 0);
        await page.goto(`http://127.0.0.1:${process.env.PORT || 8432}/game/?q=high`, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.game?.achievements);
        await page.evaluate(() => {
            game.setRoamHour(12); game.setRoamSeason('summer'); game.setRoamWeather('clear');
            window.step = (n = 1) => { for (let i = 0; i < n; i++) { game.syncModalControls(); game.spot.update(.05); } };
        });
        const enter = async id => { await page.evaluate(id => game.enterSpot(id), id); assert.equal(await page.evaluate(() => game.spot.walkerKind), 'OnFootController'); };
        const frame = async label => {
            const f = await page.evaluate(() => {
                game.drawFrame(); const q = game.camera.position.clone(), d = q.clone(); game.camera.getWorldPosition(q); game.camera.getWorldDirection(d);
                return { image: document.querySelector('canvas').toDataURL('image/webp', .85), player: { ...game.spot.position }, pose: { position: q.toArray(), bearing: (Math.atan2(d.x, -d.z) * 180 / Math.PI + 360) % 360, pitch: Math.asin(d.y) * 180 / Math.PI }, triangles: game.r3d.stats.triangles, calls: game.r3d.stats.drawCalls };
            });
            fs.writeFileSync(`${out}/${label}.webp`, Buffer.from(f.image.split(',')[1], 'base64')); delete f.image;
            assert.ok(f.triangles <= 1.5e6 && f.calls <= 400); return { file: `${label}.webp`, ...f };
        };
        await page.exposeFunction('saveWalkProgress', progress => { result.walkProgress = progress; save(); });
        const walk = async (points, tolerance = .45) => page.evaluate(async ({ points, tolerance }) => {
            const s = game.spot, samples = []; let i = 0, frames = 0, walked = 0, maxStep = 0, maxRise = 0, stuck = 0, noProgress = 0, best = Infinity, previous = { ...s.position };
            while (i < points.length && frames++ < 12000) {
                const [x, z] = points[i], dx = x - s.position.x, dz = z - s.position.z;
                const distance = Math.hypot(dx, dz);
                if (distance < tolerance) { i++; best = Infinity; noProgress = 0; continue; }
                if (distance < best - .03) { best = distance; noProgress = 0; } else noProgress++;
                s.ctl.auto = { fwd: 1, run: true, heading: Math.atan2(-dx, -dz) }; step();
                const p = { ...s.position }, delta = Math.hypot(p.x - previous.x, p.z - previous.z), rise = Math.abs(p.y - previous.y);
                walked += delta; maxStep = Math.max(maxStep, delta); maxRise = Math.max(maxRise, rise); stuck = delta < .005 ? stuck + 1 : 0;
                if (frames % 20 === 0) { samples.push({ frames, waypoint: i, ...p }); await saveWalkProgress({ spot: s.spot.id, frames, waypoint: i, distance, walked, position: p }); }
                previous = p; if (stuck > 100 || noProgress > 100 || delta > .8 || rise > .8) break;
            }
            s.ctl.auto = null; s.input.flush(); step(4);
            return { reached: i === points.length, waypointsReached: i, waypoints: points.length, frames, walked, maxStep, maxRise, stuck, noProgress, samples, position: { ...s.position } };
        }, { points, tolerance });
        const selected = id => !process.env.ONLY_SPOTS || process.env.ONLY_SPOTS.split(',').includes(id);

        if (selected('palace-parliament')) {
            await enter('palace-parliament');
            const rec = { id: 'palace-parliament', setup: 'Initial pose at the declared north public-course waypoint; continuous controller walking after setup.' }; result.cases.push(rec); save();
            rec.course = await page.evaluate(() => {
                const s = game.spot, p = s.spot.ctx.extras.palacePace; s.ctl.enter(p.start.x, p.start.z, Math.PI); s.input.flush(); step();
                return { start: p.start, end: p.end, source: p.source, metres: Math.hypot(p.end.x - p.start.x, p.end.z - p.start.z) };
            });
            await page.keyboard.press('e'); await page.evaluate(() => step());
            assert.ok(await page.evaluate(() => game.spot.spot.ctx.extras.palacePace.debug()));
            rec.modeCancels = [];
            for (const mode of ['conditions', 'pause', 'map']) {
                const state = await page.evaluate(mode => {
                    const s = game.spot, p = s.spot.ctx.extras.palacePace, before = p.debug();
                    if (mode === 'conditions') { game.buildConditions(); game.toggleConditions(true); }
                    if (mode === 'pause') game.togglePause(true);
                    if (mode === 'map') s.openMap();
                    return { before, after: p.debug(), award: game.achievements.isUnlocked('lm-palace-pace') };
                }, mode);
                assert.ok(state.before && !state.after && !state.award, JSON.stringify({ mode, state })); rec.modeCancels.push({ mode, ...state }); save();
                await page.evaluate(() => { if (game.condOpen) game.toggleConditions(false); game.togglePause(false); game.spot.ui.closePanel(); game.spot.input.flush(); step(); });
                await page.keyboard.press('e'); await page.evaluate(() => step());
            }
            rec.walk = await walk([[rec.course.end.x, rec.course.end.z]], .4);
            rec.counter = await page.evaluate(() => game.spot.spot.ctx.extras.palacePace.debug());
            assert.ok(rec.walk.reached && rec.counter?.walked >= rec.course.metres - 5, JSON.stringify(rec));
            await page.keyboard.press('e'); await page.evaluate(() => step());
            rec.award = await page.evaluate(() => game.achievements.isUnlocked('lm-palace-pace')); rec.frame = await frame('palace-continuous-frontage');
            assert.ok(rec.award); save();
        }
        await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.game?.achievements);
        result.persisted = await page.evaluate(() => ['lm-palace-pace'].map(id => ({ id, unlocked: game.achievements.isUnlocked(id) })));
        assert.deepEqual(result.errors, []); result.passed = true; save(); await context.close();
    } catch (error) { result.failure = { message: error.message, stack: error.stack }; save(); throw error; }
    finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
