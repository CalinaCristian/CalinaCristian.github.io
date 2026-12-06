// The three Old Town activities, played end to end through their real inputs (keys on desktop, taps on a phone).
//   PORT=8147 OUT=/tmp/old-town-qa [ONLY=caru,book,dance,tour,mobile] node game/dev/harness/old-town-activities-check.cjs
// (the dance is played in real time on the audio clock: about four minutes for ONLY=dance, three more inside ONLY=mobile)
// Serve the repo root first (any static server). Frames are stepped by the script; every stage is saved as a picture:
// look at them, a pass on the numbers alone is not a visual pass.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const port = Number(process.env.PORT || 8147), out = process.env.OUT || '/tmp/old-town-qa', only = (process.env.ONLY || 'caru,book,dance,tour,mobile').split(',');
fs.mkdirSync(out, { recursive: true });
const ARGS = ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

async function open(browser, options = {}) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...options }), page = await context.newPage(), errors = [];
    page.setDefaultTimeout(240000); page.on('pageerror', (e) => errors.push(e.message));
    await page.route(/api\.open-meteo\.com/, (r) => r.fulfill({ json: { error: true } }));
    await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await page.goto(`http://127.0.0.1:${port}/game/`); await page.waitForFunction(() => window.game?.achievements);
    await page.evaluate(async () => {
        game.setRoamSeason?.('summer'); game.setRoamWeather?.('clear'); game.setRoamHour(13);
        await game.enterSpot('old-town-lipscani');
        window.step = (n = 1, dt = .05) => { for (let i = 0; i < n; i++) { game.syncModalControls?.(); game.spot.update(dt); } };
        window.X = () => game.spot.spot.ctx.extras; window.run = () => X().participation?.run || null;
        window.unlocked = (id) => game.achievements.isUnlocked(id);
        window.goTo = (x, z, lookX, lookZ, y) => { const s = game.spot; s.ctl.enter(x, z, Math.atan2(-(lookX - x), -(lookZ - z)), y); s.input.flush(); step(2); };
        step(3);
    });
    const shot = async (name) => { const frame = await page.evaluate(() => { game.drawFrame(); return { triangles: game.r3d.stats.triangles, calls: game.r3d.stats.drawCalls }; }); await page.screenshot({ path: `${out}/${name}.png` }); assert.ok(frame.triangles < 1.5e6 && frame.calls < 400, `${name} ${JSON.stringify(frame)}`); return frame; };
    /** step frames until the page-side test is true */
    const until = async (test, arg, limit = 1200, label = String(test)) => { for (let i = 0; i < limit; i += 4) { if (await page.evaluate(test, arg)) return i; await page.evaluate(() => step(4)); } throw new Error('never happened: ' + label.slice(0, 160)); };
    return { context, page, errors, shot, until };
}

// ------------------------------------------------------------------ A · Patru mici și o halbă
async function caru(browser, results) {
    const { context, page, errors, shot, until } = await open(browser);
    const sit = async () => { await page.evaluate(() => { const C = X().caruMici; goTo(C.point.x, C.point.z, C.table.x, C.table.z); }); await page.keyboard.press('e'); await page.evaluate(() => step(2)); assert.ok(await page.evaluate(() => !!run()), 'E sits down'); };
    const phase = (p) => until((p) => run()?.phase === p, p, 1600, 'phase ' + p);
    results.caru = { offered: await page.evaluate(() => game.spot.objectives().filter((o) => o.kind === 'activity').map((o) => ({ label: o.full, when: o.when }))) };
    await page.evaluate(() => { const C = X().caruMici; goTo(C.point.x + 1.5, C.point.z + 4, C.table.x, C.table.z); }); await shot('caru-01-terrace-and-waiter');
    // leaving gives nothing
    await sit(); await phase('ask'); await shot('caru-02-first-question'); await page.keyboard.press('1'); await page.evaluate(() => step(8));
    await page.keyboard.press('Escape'); await page.evaluate(() => step(4));
    assert.ok(!(await page.evaluate(() => run())) && !(await page.evaluate(() => unlocked('lm-caru-mici'))), 'Esc leaves without the achievement');
    assert.ok(await page.evaluate(() => game.spot.ctl.active), 'the walker is free again');
    await until(() => !X().caruMici.waiter.route.length, null, 600, 'waiter back at rest'); await shot('caru-03-stood-up-waiter-walks-back');
    // the fail path: three replies in the wrong register and he leaves you the menu
    await sit(); await phase('ask');
    for (const [i, name] of [[0, 'boss'], [1, 'diet'], [2, 'ketchup']]) { await phase('ask'); await page.keyboard.press('3'); await phase('said'); await page.evaluate(() => step(6)); await shot(`caru-04-wrong-${i + 1}-${name}`); }
    await phase('away'); await page.evaluate(() => step(10)); await shot('caru-05-sent-back');
    assert.equal(await page.evaluate(() => run().order.rounds), 2);
    await until(() => run()?.phase === 'ask' && run().order.step === 0, null, 2400, 'second round'); await shot('caru-06-second-try');
    // the local order
    for (let i = 0; i < 3; i++) { await phase('ask'); if (i === 2) await page.locator('.ot-choices [data-choice="1"]').click(); else await page.keyboard.press('1'); await phase('said'); if (i === 1) { await page.evaluate(() => step(6)); await shot('caru-07-se-poate-fara'); } }
    await phase('fetch'); await page.evaluate(() => step(60)); await shot('caru-08-waiter-fetches');
    await phase('eat'); await page.evaluate(() => step(14)); await shot('caru-09-served');
    results.caru.said = await page.evaluate(() => run().log);
    for (let i = 0; i < 5; i++) {
        await until((i) => run()?.phase === 'eat' && run().meal === i && !run().anim, i, 400, 'meal step ' + i);
        if (i % 2) await page.locator('.sp-participation [data-action]').click(); else await page.keyboard.press('e');
        await page.evaluate(() => step(1)); for (let k = 0; k < 6; k++) await page.keyboard.press('e'); // (mashing E cannot skip a bite)
        await page.evaluate(() => step(22)); assert.equal(await page.evaluate(() => run().meal), i, 'one press, one step');
        await shot(`caru-10-meal-${i + 1}`);
    }
    await phase('bye'); await page.evaluate(() => step(8)); await shot('caru-11-last-line');
    assert.ok(!(await page.evaluate(() => unlocked('lm-caru-mici'))), 'not before the last line');
    await until(() => !run(), null, 400, 'activity ends'); assert.ok(await page.evaluate(() => unlocked('lm-caru-mici')));
    results.caru.verdict = await page.evaluate(() => X().caruMici.served); assert.equal(results.caru.verdict.key, 'endLocal');
    await page.evaluate(() => step(20)); await shot('caru-12-done');
    assert.deepEqual(errors, []); await context.close();
}

// ------------------------------------------------------------------ B · Căutați ceva anume?
async function book(browser, results) {
    const { context, page, errors, shot } = await open(browser);
    await page.evaluate(() => game.input.setLookMode?.('hold'));
    /** turn with the mouse (right button held), as a player does */
    const aim = async (x, z) => { for (let n = 0; n < 40; n++) {
        const a = await page.evaluate(({ x, z }) => { const s = game.spot, d = Math.atan2(-(x - s.position.x), -(z - s.position.z)); return { dx: (((s.ctl.heading - d + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI) / .0024, dy: (s.ctl.pitch + .12) / .0024 }; }, { x, z });
        if (Math.abs(a.dx) < 12) return;
        await page.mouse.move(800, 420); await page.mouse.down({ button: 'right' }); await page.mouse.move(800 + Math.max(-600, Math.min(400, a.dx)), 420 + Math.max(-300, Math.min(200, a.dy))); await page.evaluate(() => step()); await page.mouse.up({ button: 'right' });
    } throw new Error('could not turn toward ' + x + ',' + z); };
    /** walk there with W, one stepped frame at a time; never a pose write */
    const walk = async (points, label) => { for (const [i, t] of points.entries()) { let stuck = 0, before = await page.evaluate(() => ({ ...game.spot.position }));
        for (let n = 0; ; n++) {
            const d = await page.evaluate((t) => Math.hypot(game.spot.position.x - t.x, game.spot.position.z - t.z), t); if (d < (t.near || .22)) break;
            assert.ok(n < 400, `${label}: waypoint ${i} not reached (${d.toFixed(2)} m left)`);
            await aim(t.x, t.z); await page.keyboard.down('w'); await page.evaluate((n) => step(n), d > 1.2 ? 3 : 1); await page.keyboard.up('w');
            const now = await page.evaluate(() => ({ ...game.spot.position })), moved = Math.hypot(now.x - before.x, now.z - before.z);
            assert.ok(moved < 1.3 && Math.abs(now.y - before.y) < .7, `${label}: a jump, not a walk`); stuck = moved < .002 ? stuck + 1 : 0; before = now;
            if (stuck > 14) { await shot('book-stuck'); throw new Error(`${label}: stuck at waypoint ${i} ${JSON.stringify(now)} → ${JSON.stringify(t)}`); }
        } } };
    const route = (level, id) => page.evaluate(({ level, id }) => { const E = X().caruselErrand, P = E.frame.P, st = E.stands.find((q) => q.book.id === id), stairs = X().caruselStairs, top = stairs.landings[level - 1].pathIndex;
        const o = P(0, 0), r1 = P(1, 0), s1 = P(0, 1), loc = (x, z) => ({ r: (x - o[0]) * (r1[0] - o[0]) + (z - o[1]) * (r1[1] - o[1]), s: (x - o[0]) * (s1[0] - o[0]) + (z - o[1]) * (s1[1] - o[1]) }), q = loc(st.point.x, st.point.z), pt = (r, s) => ({ x: P(r, s)[0], z: P(r, s)[1] });
        const ground = [pt(-2, 9), pt(-2, -11.9)], climb = stairs.path.slice(0, top + 1).map((p) => ({ x: p.x, z: p.z, near: .16 }));
        const gallery = q.r > 0 ? [pt(-4, -12.3), pt(5.05, -12.3), pt(5.05, q.s)] : [pt(-4, -12.3), pt(5.05, -12.3), pt(5.05, 11.85), pt(-5.05, 11.85), pt(-5.05, q.s)];
        return { ground, climb, gallery, shelf: { x: st.point.x, z: st.point.z, near: .18 }, y: st.point.y, meet: { ...E.meet, near: .6 } }; }, { level, id });
    const prompt = () => page.evaluate(() => { step(2); return document.querySelector('.sp-prompt')?.textContent || ''; });
    // every shelf the bookseller can name is a place one can stand at
    results.book = { shelves: await page.evaluate(async () => { const { collide } = await import('./src/spots/walker.js'), E = X().caruselErrand, S = game.spot.spot, list = [];
        for (const level of [1, 2, 3]) for (const side of ['left', 'right']) { const B = E.bays(level, side); list.push({ level, side, ok: !!B && B.at.every((p) => { const x = p.x + B.nx * 1.15, z = p.z + B.nz * 1.15; return Math.abs(S.ground.groundAt(x, z, B.y + 1.2) - B.y) < .05 && !collide(S.colliders, x, z, .34, B.y + .3); }) }); } return list; }) };
    assert.ok(results.book.shelves.every((q) => q.ok), JSON.stringify(results.book.shelves));
    // the bookseller names a book
    await page.evaluate(() => { const E = X().caruselErrand, d = X().caruselDoor; goTo(d.x - d.nx * .2, d.z - d.nz * .2, E.seller.x, E.seller.z); }); await shot('book-01-bookseller-at-the-door');
    await page.evaluate(() => { Math.random0 = Math.random; Math.random = () => 0; });
    assert.match(await prompt(), /Căutați ceva anume/); await page.keyboard.press('e'); await page.evaluate(() => { step(3); Math.random = Math.random0; });
    const errand = await page.evaluate(() => { const e = X().caruselErrand.errand; return e && { book: e.book, level: e.level, side: e.side, order: e.order, ask: e.ask, hint: e.hint }; });
    results.book.errand = errand; assert.equal(errand.book, 'caragiale'); assert.equal(errand.level, 1);
    await page.evaluate(() => step(20)); await shot('book-02-she-asks'); await page.evaluate(() => step(70)); await shot('book-03-which-book-and-where');
    assert.match(await prompt(), /Ask the bookseller again/); await page.keyboard.press('e'); await page.evaluate(() => step(12)); await shot('book-04-not-found-yet');
    // the fail path, walked for real: up the stair, the wrong cover, back down
    const wrong = errand.order.find((id) => id !== errand.book), R = await route(errand.level, wrong);
    await walk(R.ground, 'to the stairs'); await shot('book-05-foot-of-the-stairs'); await walk(R.climb, 'up the stairs'); await shot('book-06-gallery');
    await walk([...R.gallery, R.shelf], 'along the gallery'); await page.evaluate(({ y }) => { const s = game.spot; s.ctl.pitch = 0; s.ctl.place(); void y; }, R); await aim(R.shelf.x + (R.shelf.x - R.gallery.at(-1).x) * 3, R.shelf.z + (R.shelf.z - R.gallery.at(-1).z) * 3);
    assert.ok(Math.abs((await page.evaluate(() => game.spot.position.y)) - R.y) < .2, 'on the right gallery');
    results.book.shelfPrompt = await prompt(); await shot('book-07-three-covers'); assert.match(results.book.shelfPrompt, /Take „/);
    await page.keyboard.press('e'); await page.evaluate(() => step(6)); assert.equal(await page.evaluate(() => X().caruselErrand.errand.held), wrong); await shot('book-08-wrong-book-in-hand');
    await walk([...R.gallery].reverse(), 'back along the gallery'); await walk([...R.climb].reverse(), 'down the stairs'); await walk([...R.ground].reverse().concat(R.meet), 'to the bookseller'); { const q = await page.evaluate(() => ({ x: X().caruselErrand.seller.x, z: X().caruselErrand.seller.z })); await aim(q.x, q.z); await page.evaluate(() => step(2)); } await shot('book-09-back-with-the-wrong-one');
    assert.match(await prompt(), /Hand „/); await page.keyboard.press('e'); await page.evaluate(() => step(16)); await shot('book-10-wrong-up-you-go-again');
    assert.ok(!(await page.evaluate(() => unlocked('lm-carusel-book')))); assert.equal(await page.evaluate(() => X().caruselErrand.errand.tries), 1); assert.equal(await page.evaluate(() => X().caruselErrand.errand.held), null);
    // the second trip is placed by the script (the walk above is the same route): the right cover, down, hand it over
    const R2 = await route(errand.level, errand.book);
    await page.evaluate(({ R2 }) => { const g = R2.gallery.at(-1); goTo(R2.shelf.x, R2.shelf.z, R2.shelf.x * 2 - g.x, R2.shelf.z * 2 - g.z, R2.y); }, { R2 });
    assert.match(await prompt(), /Momente și schițe/); await page.keyboard.press('e'); await page.evaluate(() => step(6)); await shot('book-11-right-book');
    await page.evaluate(() => { const E = X().caruselErrand; goTo(E.meet.x, E.meet.z, E.seller.x, E.seller.z, E.frame.floorY); }); await page.keyboard.press('e'); await page.evaluate(() => step(16)); await shot('book-12-good-choice');
    assert.ok(await page.evaluate(() => unlocked('lm-carusel-book'))); assert.equal(await page.evaluate(() => X().caruselErrand.errand), null); assert.ok(!(await page.evaluate(() => !!document.querySelector('.ot-chip'))));
    // a shelf three floors up on the other side, for the picture
    await page.evaluate(() => { const E = X().caruselErrand; Math.random = () => .99; goTo(E.meet.x, E.meet.z, E.seller.x, E.seller.z, E.frame.floorY); game.spot.input.actions.add('KeyE'); step(3); Math.random = Math.random0;
        const e = E.errand, st = E.stands.find((q) => q.book.id === e.book); goTo(st.point.x, st.point.z, st.g.position.x, st.g.position.z, st.point.y); step(3); });
    results.book.second = await page.evaluate(() => { const e = X().caruselErrand.errand; return { book: e.book, level: e.level, side: e.side }; }); assert.notEqual(results.book.second.book, 'caragiale'); await shot('book-13-third-floor-shelf');
    await page.evaluate(() => { const e = X().caruselErrand; e.reset(); });
    assert.deepEqual(errors, []); await context.close();
}

// ------------------------------------------------------------------ C · Intră în cerc
// The rhythm game runs on the club music's audio clock, so it is played in real time: a 16 ms frame loop in the page (the
// harness disables requestAnimationFrame), a bot that presses each move's key at its time through the window key path, and
// pictures in between (a picture stalls the page for a moment: the bot's presses after it land late, as a player's would).
async function enterFreddo(page) {
    await page.evaluate(() => { game.setRoamHour(23); step(30); const N = X().oldTownNightlife; goTo(N.entry.x, N.entry.z, N.entry.x, N.entry.z - 1); });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function danceTools(page) {
    await page.evaluate(() => {
        const BEAT = 60 / 126, CODE = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
        window.loopOn = () => { clearInterval(window.loopId); let last = performance.now(); window.loopId = setInterval(() => { const now = performance.now(); step(1, Math.min(.1, Math.max(.001, (now - last) / 1000))); last = now; }, 16); };
        window.loopOff = () => clearInterval(window.loopId);
        /** milliseconds until a chart beat is heard */
        window.noteMs = (beat) => { const r = run(); return (beat + r.startBeat + r.dance.offsetMs / 1000 / BEAT - r.dance.clock.shift) * BEAT * 1000 - performance.now(); };
        const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
        /** press every move still ahead, `err(i)` ms off its beat (null leaves it out) */
        window.bot = (err = () => 0) => { const g = run().game; window.botOff(); g.chart.notes.forEach((n, i) => { const e = err(i, n), ms = noteMs(n.beat) + (e || 0); if (e == null || ms < 30 || g.state[i] !== 0) return;
            window.botTimers.push(setTimeout(() => { if (run()?.game === g && g.state[i] === 0) key('keydown', CODE[n.lane]); }, ms), setTimeout(() => key('keyup', CODE[n.lane]), ms + (n.hold ? n.hold * BEAT * 1000 - 40 : 70))); }); };
        window.botOff = () => { (window.botTimers || []).forEach(clearTimeout); window.botTimers = []; };
        window.dance = () => { const r = run(), g = r?.game; if (!g) return null; const N = X().oldTownNightlife;
            return { stage: r.dance.stage, beat: r.dance.beat, combo: g.combo, energy: g.energy, level: g.level, counts: [...g.counts], rescues: g.rescues, drops: g.drops, said: [...r.said], result: r.result, heard: r.dance.clock.heard,
                turned: N.dancers.filter((p) => p.face > .9).length, inCircle: N.dancers.filter((p) => p.ring && Math.hypot(p.cx - p.ring.x, p.cz - p.ring.z) < .1).length }; };
    });
}
const danceState = (page) => page.evaluate(() => dance());
const toBeat = async (page, beat) => { for (;;) { const d = await danceState(page); if (!d || d.beat >= beat || d.stage === 'grade') return d; await sleep(Math.min(400, Math.max(15, (beat - d.beat) * 476 - 30))); } };
const toGrade = async (page) => { for (let i = 0; i < 400; i++) { const d = await danceState(page); if (d?.stage === 'grade') return d; await sleep(300); } throw new Error('dance: the track never ended'); };
/** nothing of the round is left: the walker, the camera, the screen */
const danceGone = (page) => page.evaluate(() => ({ run: !!run(), walker: game.spot.ctl.active, hud: !!document.querySelector('.dance-hud'), limbs: X().oldTownNightlife.dance.limbs.object.visible, near: game.spot.camera.near, rig: game.spot.camera.parent === game.spot.ctl.rig }));
const GONE = { run: false, walker: true, hud: false, limbs: false, near: .25, rig: true };
async function dance(browser, results) {
    const { context, page, errors, shot } = await open(browser); await danceTools(page);
    await page.evaluate(() => { game.setRoamHour(13); step(30); });
    results.dance = { byDay: await page.evaluate(() => game.spot.objectives().filter((o) => o.kind === 'activity').map((o) => ({ label: o.full, when: o.when }))) };
    assert.ok(results.dance.byDay.some((o) => /Freddo/.test(o.label) && o.when === 'later'), 'closed by day: listed under opens later');
    await enterFreddo(page); await shot('dance-01-freddo-door-at-night'); await page.keyboard.press('e'); await page.evaluate(() => step(4));
    assert.ok(await page.evaluate(() => X().oldTownNightlife.room.visible), 'E enters Freddo');
    // walk to the dance slot with W
    await page.evaluate(() => { const N = X().oldTownNightlife, s = game.spot; s.ctl.heading = Math.atan2(-(N.slot.x - s.position.x), -(N.slot.z - s.position.z)); s.ctl.place(); });
    const floor = await shot('dance-02-the-floor-and-the-regular');
    for (let n = 0; n < 80 && await page.evaluate(() => { const N = X().oldTownNightlife; return Math.hypot(game.spot.position.x - N.slot.x, game.spot.position.z - N.slot.z) > 1.2; }); n++) { await page.keyboard.down('w'); await page.evaluate(() => step(2)); await page.keyboard.up('w'); }
    assert.match(await page.evaluate(() => { step(2); return document.querySelector('.sp-prompt')?.textContent || ''; }), /Intră în cerc/);
    await page.evaluate(() => loopOn()); await sleep(900); // (the audio clock settles in the first half second of the music)
    // ---- 1 · step in, try a few moves, leave with Esc: nothing is given and nothing is left behind
    await page.keyboard.press('e'); await sleep(120); assert.ok(await page.evaluate(() => !!run()?.game), 'E starts the round');
    assert.notEqual((await danceState(page)).heard, null, 'the round runs on the audio clock');
    const screen = await page.evaluate(() => { const L = run().dance.hud.L, panel = document.querySelector('.sp-participation.dance-panel').getBoundingClientRect().toJSON(); return { panel, x: L.x, width: L.width, top: L.top, hit: L.hit, bar: { ...L.bar }, keys: !document.body.classList.contains('touch') }; });
    assert.ok(screen.panel.height < 70 && (screen.panel.right < screen.x || screen.panel.bottom < screen.top - 40) && (screen.panel.right < screen.bar.x || screen.panel.top > screen.bar.y + 40), 'the activity strip covers neither the highway nor the meter: ' + JSON.stringify(screen));
    await shot('dance-03-stepping-in-your-own-arms-and-feet'); await page.evaluate(() => bot()); await toBeat(page, 9.3); await shot('dance-04-warm-up');
    const first = await danceState(page); assert.ok(first.counts[3] + first.counts[2] >= 2, 'the first moves are hit: ' + JSON.stringify(first.counts));
    await page.evaluate(() => botOff()); await page.keyboard.press('Escape'); await sleep(150);
    assert.deepEqual(await danceGone(page), GONE); assert.ok(!(await page.evaluate(() => unlocked('lm-freddo-dance'))), 'Esc leaves without the achievement');
    // ---- 2 · again (re-entry): nothing pressed until the floor turns away and the regular pulls the visitor back in, then on the beat
    await page.keyboard.press('e'); await sleep(120); assert.ok(await page.evaluate(() => !!run()?.game), 're-entry');
    let d; for (let i = 0; i < 300; i++) { d = await danceState(page); if (d.rescues) break; await sleep(200); }
    assert.equal(d.rescues, 1, 'the rescue'); assert.equal(d.level, 0); assert.ok(d.said.includes('Hai că poți! Ușurel, după mine.')); assert.ok(d.beat < 40, 'during the first sections: beat ' + d.beat);
    assert.equal(d.inCircle, 0); await sleep(300); await shot('dance-05-floor-turned-away-the-regular-pulls-you-back');
    await page.evaluate(() => bot((i) => ((i * 37) % 21) - 10));
    for (const [beat, name, test] of [[66.3, 'dance-06-combo-the-floor-turns', (q) => q.level >= 2 && q.turned >= 3], [86.2, 'dance-07-the-circle-forms', (q) => q.level >= 3], [98.2, 'dance-08-breakdown-he-calls', () => true], [102.4, 'dance-09-breakdown-your-answer', () => true], [141.2, 'dance-10-finale-hands-up', (q) => q.level === 4 && q.inCircle >= 5]]) {
        const q = await toBeat(page, beat); assert.ok(test(q), `${name}: ${JSON.stringify(q)}`); const frame = await shot(name); (results.dance.frames ||= {})[name] = frame; await page.evaluate(() => bot((i) => ((i * 37) % 21) - 10)); }
    const second = await toGrade(page); await sleep(400); await shot('dance-11-grade-after-a-rescue');
    assert.ok(second.result.passed && second.result.rescues === 1 && !second.result.fullCombo && second.result.miss > 10, JSON.stringify(second.result)); assert.ok(second.said.includes('Uită-te la mine!') && second.said.includes('Acum tu!') && second.said.includes('Și acum, tot ce ai!'));
    assert.ok(!(await page.evaluate(() => unlocked('lm-freddo-dance'))), 'not before the visitor leaves the grade card');
    // ---- 3 · "Dance again": the whole track within 10 ms of the beat, with a 500 ms main-thread stall in the first bar
    await page.locator('.dance-grade [data-again]').click(); await sleep(150); assert.equal((await danceState(page)).stage, 'intro');
    await page.evaluate(() => bot((i) => ((i * 37) % 21) - 10)); await toBeat(page, .6);
    const stall = await page.evaluate(() => { const a = { beat: run().dance.beat, t: performance.now() }; while (performance.now() - a.t < 500); return a; }); await sleep(150);
    const drift = await page.evaluate((a) => (run().dance.beat - a.beat) * 60 / 126 * 1000 - (performance.now() - a.t), stall);
    assert.ok(Math.abs(drift) < 12, `the beat holds through a stalled frame: ${drift.toFixed(1)} ms`);
    const third = await toGrade(page); await sleep(400); await shot('dance-12-grade-full-combo');
    const r = third.result; results.dance.results = { afterRescue: second.result, clean: r, stallDriftMs: +drift.toFixed(2) };
    assert.ok(r.miss <= 1 && r.perfect + r.good >= r.total - 2 && r.total === 178 && r.passed && r.drops === 0 && (r.grade === 'S' || r.grade === 'A'), JSON.stringify(r)); assert.ok(Math.abs(r.lateMs) < 40, 'on the beat to the end: ' + r.lateMs);
    assert.ok(third.said.includes(r.fullCombo ? 'Fără greșeală! De mâine ții tu cercul.' : 'Ce-a fost asta?! Rămâi în mijloc!'), third.said.join(' | '));
    await page.keyboard.press('e'); await sleep(200); assert.deepEqual(await danceGone(page), GONE);
    assert.ok(await page.evaluate(() => unlocked('lm-freddo-dance'))); results.dance.said = await page.evaluate(() => [...document.querySelectorAll('.sp-toast b')].map((q) => q.textContent));
    await sleep(1500); await shot('dance-13-back-on-the-floor');
    // the guests walk back to their own groups and turn away again (no one is left staring), at their own pace
    await sleep(4500); assert.ok(await page.evaluate(() => X().oldTownNightlife.dancers.every((p) => p.face < .05 && Math.hypot(p.cx - p.x, p.cz - p.z) < .05)));
    await page.evaluate(() => loopOff());
    results.dance.budget = { floorBefore: floor, ...results.dance.frames };
    // the shot at the bar still leads to the secret, unlisted
    assert.ok(await page.evaluate(() => game.spot.spot.interactables.some((it) => /Pour a shot/.test(typeof it.label === 'function' ? it.label(game.spot) : it.label))));
    assert.deepEqual(errors, []); await context.close();
}

// ------------------------------------------------------------------ the guided tour and the list
async function tour(browser, results) {
    const { context, page, errors } = await open(browser);
    const stops = (hour) => page.evaluate((hour) => { const s = game.spot; game.setRoamHour(hour); step(30); s.endTour?.(); const sp = s.spot.spawns['old-town-lipscani']; goTo(sp.x, sp.z, sp.x, sp.z - 1);
        const listed = s.objectives().filter((o) => ['activity', 'bike'].includes(o.kind)).map((o) => ({ label: o.full, when: o.when, kind: o.kind })); s.startTour();
        return { hour, listed, stops: (s.tour?.stops || []).map((m) => m.full || m.label), walked: s.tour ? Math.round(s.tour.walked) : null }; }, hour);
    results.tour = []; for (const hour of [4, 9, 13, 19, 23, 2]) results.tour.push(await stops(hour));
    for (const t of results.tour) { const now = t.listed.filter((o) => o.kind === 'activity' && o.when === 'now'); assert.ok(now.length >= 2, `two activities at ${t.hour}:00: ${JSON.stringify(t.listed)}`); assert.ok(t.stops.length >= 1, `a tour at ${t.hour}:00`);
        assert.ok(!t.listed.some((o) => /coffee|papanași|busker|karaoke|shaorma|shot|candle|stairs/i.test(o.label)), JSON.stringify(t.listed)); }
    assert.equal(results.tour.find((t) => t.hour === 23).listed.filter((o) => o.kind === 'activity' && o.when === 'now').length, 3);
    // the tour stops at every activity open at that hour, Caru' cu Bere included; the bike stand is an extra stop
    for (const t of results.tour) { const now = t.listed.filter((o) => o.kind === 'activity' && o.when === 'now').length, acts = t.stops.filter((l) => !/Rent a bike/.test(l));
        assert.equal(acts.length, now, `${t.hour}:00 ${JSON.stringify(t.stops)}`);
        assert.ok(acts.some((l) => /Caru’/.test(l)) && acts.some((l) => /Carusel/.test(l)), `${t.hour}:00 ${JSON.stringify(t.stops)}`); }
    // a tour stop at the bookseller is completed by the errand itself, not by opening it
    const done = await page.evaluate(() => { const s = game.spot, E = X().caruselErrand; game.setRoamHour(13); step(30); s.endTour(); const sp = s.spot.spawns['old-town-lipscani']; goTo(sp.x, sp.z, sp.x, sp.z - 1); s.startTour();
        const i = s.tour.stops.findIndex((m) => m.interaction === E.interactable); if (i < 0) return { skipped: true, stops: s.tour.stops.map((m) => m.full) };
        while (s.tour.i < i) s.skipTourStop(); const before = s.tour.i;
        goTo(E.meet.x, E.meet.z, E.seller.x, E.seller.z, E.frame.floorY); s.input.actions.add('KeyE'); step(3); const afterAsk = s.tour.i, e = E.errand, st = E.stands.find((q) => q.book.id === e.book);
        goTo(st.point.x, st.point.z, st.g.position.x, st.g.position.z, st.point.y); s.input.actions.add('KeyE'); step(3);
        goTo(E.meet.x, E.meet.z, E.seller.x, E.seller.z, E.frame.floorY); s.input.actions.add('KeyE'); step(3);
        return { before, afterAsk, after: s.tour?.i ?? null, state: s.tour?.state ?? null, n: s.tour?.stops.length ?? null }; });
    results.tourBook = done; assert.ok(!done.skipped, JSON.stringify(done)); assert.equal(done.afterAsk, done.before, 'asking does not complete the stop'); assert.ok(done.after > done.before || done.state === 'done', JSON.stringify(done));
    // old saves: retired ids stay known and do not count
    results.saves = await page.evaluate(async () => { const { ACHIEVEMENTS } = await import('./src/data.js'), { activityAvailable } = await import('./src/spot-availability.js');
        for (const id of ['carusel', 'lipscani-coffee', 'jacks-papanasi', 'lipscani-busker', 'dristor-shaorma', 'shoteria-shot', 'freddo-shot', 'mojo-karaoke']) window.dispatchEvent(new CustomEvent('dmcv:activity', { detail: { spot: 'old-town-lipscani', id } }));
        return ['carusel', 'lipscani-coffee', 'jacks-papanasi', 'lipscani-busker', 'freddo-shot', 'mojo-karaoke'].map((id) => { const a = ACHIEVEMENTS.find((q) => q.activity === 'old-town-lipscani:' + id); return { id, known: !!a, counts: activityAvailable(a) }; }); });
    assert.ok(results.saves.every((q) => q.known && !q.counts), JSON.stringify(results.saves));
    assert.deepEqual(errors, []); await context.close();
}

// ------------------------------------------------------------------ phones: every step by tap
async function mobile(browser, results) {
    results.mobile = [];
    for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
        const { context, page, errors, shot, until } = await open(browser, { viewport, isMobile: true, hasTouch: true }), tag = `${viewport.width}x${viewport.height}`;
        const inside = async (selector) => { const b = await page.locator(selector).first().evaluate((q) => q.getBoundingClientRect().toJSON()); assert.ok(b.left >= -1 && b.right <= viewport.width + 1 && b.top >= -1 && b.bottom <= viewport.height + 1, `${selector} inside ${tag}: ${JSON.stringify(b)}`); return b; };
        const act = async () => { await page.locator('.sp-prompt [data-spot-use]').tap(); await page.evaluate(() => step(3)); };
        assert.ok(await page.evaluate(() => document.body.classList.contains('touch')), 'touch controls');
        // A: sit down, answer by tapping (the phrase-book way), eat by tapping
        await page.evaluate(() => { const C = X().caruMici; goTo(C.point.x, C.point.z, C.table.x, C.table.z); }); await act(); assert.ok(await page.evaluate(() => !!run()), 'tap sits down');
        for (let i = 0; i < 3; i++) { await until((p) => run()?.phase === p, 'ask', 1600, 'ask'); await page.evaluate(() => step(4)); if (!i) { await inside('.sp-participation'); await shot(`mobile-${tag}-caru-order`); }
            const buttons = await page.locator('.ot-choices button').evaluateAll((list) => list.map((b) => b.getBoundingClientRect().height)); assert.ok(buttons.length === 3 && buttons.every((h) => h >= 44), 'tap targets ' + buttons);
            await page.locator(`.ot-choices [data-choice="${i === 2 ? 3 : 2}"]`).tap(); }
        await until((p) => run()?.phase === p, 'eat', 2400, 'eat'); await page.evaluate(() => step(12)); await inside('.sp-participation'); await shot(`mobile-${tag}-caru-plate`);
        for (let i = 0; i < 5; i++) { await until((i) => run()?.phase === 'eat' && run().meal === i && !run().anim, i, 400, 'meal ' + i); await page.locator('.sp-participation [data-action]').tap(); await page.evaluate((n) => step(n), i === 3 ? 26 : 4); if (i === 3) await shot(`mobile-${tag}-caru-noroc`); }
        await until(() => !run(), null, 600, 'done'); assert.ok(await page.evaluate(() => unlocked('lm-caru-mici'))); const verdict = await page.evaluate(() => X().caruMici.served.key); assert.equal(verdict, 'endKetchup');
        // B: ask by tap; the reminder chip stays on screen
        await page.evaluate(() => { const E = X().caruselErrand; goTo(E.meet.x, E.meet.z, E.seller.x, E.seller.z, E.frame.floorY); }); await act(); await page.evaluate(() => step(30));
        assert.ok(await page.evaluate(() => !!X().caruselErrand.errand), 'tap asks the bookseller'); await inside('.ot-chip'); await shot(`mobile-${tag}-book-errand`);
        await page.evaluate(() => { const E = X().caruselErrand, e = E.errand, st = E.stands.find((q) => q.book.id === e.book); goTo(st.point.x, st.point.z, st.g.position.x, st.g.position.z, st.point.y); }); await act(); await page.evaluate(() => step(8)); await inside('.ot-chip'); await shot(`mobile-${tag}-book-in-hand`);
        await page.evaluate(() => { const E = X().caruselErrand; goTo(E.meet.x, E.meet.z, E.seller.x, E.seller.z, E.frame.floorY); }); await act(); await page.evaluate(() => step(10)); assert.ok(await page.evaluate(() => unlocked('lm-carusel-book')));
        // C: the whole track on the four pads, two thumbs: doubles are two touches at once, a spin is a held touch with claps under the other thumb
        await danceTools(page); await enterFreddo(page); await act(); assert.ok(await page.evaluate(() => X().oldTownNightlife.room.visible));
        await page.evaluate(() => { const N = X().oldTownNightlife; goTo(N.slot.x + 1, N.slot.z + .1, N.slot.x, N.slot.z, N.slot.y); loopOn(); }); await sleep(900);
        await page.locator('.sp-prompt [data-spot-use]').tap(); await sleep(150); assert.ok(await page.evaluate(() => !!run()?.game), 'tap starts the round');
        const pads = await page.evaluate(() => run().dance.hud.L.pad.map((q) => ({ x: q.x + q.w / 2, y: q.y + q.h / 2, w: q.w, h: q.h })));
        for (let i = 0; i < 4; i++) { const b = await inside(`.dance-pad[data-lane="${i}"]`); assert.ok(b.width >= 44 && b.height >= 44, 'pad size ' + JSON.stringify(b)); }
        const strip = await inside('.sp-participation.dance-panel'), hw = await page.evaluate(() => { const L = run().dance.hud.L; return { x: L.x, right: L.x + L.width, top: L.top, bar: { ...L.bar } }; });
        assert.ok(strip.height < 70 && (strip.bottom < hw.top - 40 || strip.right < hw.x) && (strip.bottom < hw.bar.y - 12 || strip.right < hw.bar.x), 'the strip covers neither the highway nor the meter ' + JSON.stringify({ strip, hw }));
        assert.ok(await page.evaluate(() => document.querySelector('.dance-sync').hidden && getComputedStyle(document.querySelector('.dance-sync')).display === 'none'), 'no key controls on a phone');
        const cdp = await context.newCDPSession(page), held = new Map(); let touchId = 1, doubles = 0;
        const point = (lane) => ({ x: Math.round(pads[lane].x), y: Math.round(pads[lane].y), id: held.get(lane) });
        const down = async (lanes) => { for (const l of lanes) held.set(l, touchId++); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [...held.keys()].map(point) }); };
        const up = (lane) => { if (!held.has(lane)) return; const gone = [point(lane)]; held.delete(lane); return cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: gone }).catch(() => {}); }; // (CDP: a touchEnd lists the points lifted)
        const notes = await page.evaluate(() => run().game.chart.notes.map((n) => ({ beat: n.beat, lane: n.lane, hold: n.hold }))), pictures = [[57.5, 'dance-double'], [77.5, 'dance-spin-with-claps']], taken = [];
        for (let i = 0; i < notes.length;) { const n = notes[i], group = [n]; while (notes[i + group.length]?.beat === n.beat) group.push(notes[i + group.length]); i += group.length;
            if (pictures.length && n.beat >= pictures[0][0]) { await inside('.sp-participation'); await shot(`mobile-${tag}-${pictures.shift()[1]}`); taken.push([n.beat - .5, (await danceState(page)).beat + 1.5]); continue; }
            const ms = await page.evaluate((beat) => noteMs(beat), n.beat); if (ms < -150) continue; if (ms > 14) await sleep(ms - 14);
            await down(group.map((q) => q.lane)); if (group.length > 1) doubles++;
            for (const q of group) setTimeout(() => up(q.lane), q.hold ? q.hold * 476 - 50 : 55); }
        const end = await toGrade(page); await sleep(400); await inside('.dance-grade'); await shot(`mobile-${tag}-dance-grade`);
        // (a picture stalls the page: the moves that went by during one are not counted against the pads)
        const missed = await page.evaluate((taken) => { const g = run().game; return g.chart.notes.filter((n, i) => g.state[i] === 2 && !taken.some(([from, to]) => n.beat >= from && n.beat < to)).map((n) => n.beat); }, taken);
        assert.ok(end.result.passed && end.result.drops === 0 && missed.length <= 2 && doubles >= 20 && end.result.perfect + end.result.good >= 140, `${tag} ${doubles} doubles, missed at ${missed} ${JSON.stringify(end.result)}`);
        assert.ok(await page.evaluate(() => { const g = run().game, n = g.chart.notes; let both = 0; for (let i = 1; i < n.length; i++) if (n[i].beat === n[i - 1].beat && g.state[i] === 1 && g.state[i - 1] === 1) both++; return both; }) >= 18, 'both pads of a double register');
        await page.locator('.dance-grade [data-continue]').tap(); await sleep(200); await page.evaluate(() => loopOff()); (results.mobileDance ||= []).push({ viewport, result: end.result, doubles });
        assert.ok(await page.evaluate(() => unlocked('lm-freddo-dance'))); results.mobile.push({ viewport, verdict });
        assert.deepEqual(errors, []); await context.close();
    }
}

(async () => {
    const browser = await chromium.launch({ headless: true, args: ARGS }), results = {};
    try {
        if (only.includes('caru')) await caru(browser, results);
        if (only.includes('book')) await book(browser, results);
        if (only.includes('dance')) await dance(browser, results);
        if (only.includes('tour')) await tour(browser, results);
        if (only.includes('mobile')) await mobile(browser, results);
        fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2)); console.log(JSON.stringify(results, null, 2)); console.log('PASS', only.join(','));
    } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
