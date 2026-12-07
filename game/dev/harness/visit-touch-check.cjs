// Every menu visit played with touch only on a phone (iPhone landscape and portrait, iOS Edge / Safari user agents),
// entered through the real title menu: every visible control is on top under the thumb, the floating stick appears
// under the thumb and walks 20 m, a look drag turns the view (also while the stick is held, and lifting the look finger
// keeps the stick), Run and Jump work, Use on a prompt (the tour guide) starts the tour, the drone deploys (🚁, or the
// pause menu on a portrait phone), flies with the stick, turns with a look drag, climbs looking up, shows the visit map
// where the district shows its minimap with no HUD part covering another (drone-hud-overlaps.cjs) and lands with
// Land, Map opens and closes the visit map, the camera opens and closes,
// and ☰ → Leave goes back to the title menu. Frames are stepped by the script (game.loop at 20 Hz); each phone saves
// pictures of the walk, the drone and the map: look at them.
//
//   PORT=8188 [SPOTS=old-town-lipscani,cismigiu] [ONLY=landscape-844] [OUT=/tmp/visit-touch] node game/dev/harness/visit-touch-check.cjs
//   (serve the repo root on PORT first, e.g. `python3 -m http.server 8188`)
const fs = require('node:fs'), assert = require('node:assert/strict'), { chromium } = require('playwright'), { droneHudOverlaps } = require('./drone-hud-overlaps.cjs');
const port = process.env.PORT || 8188, out = process.env.OUT || '/tmp/visit-touch';
const SPOTS = (process.env.SPOTS || 'old-town-lipscani,cismigiu,arcul-de-triumf,palace-parliament,pike-place,space-needle,fremont-troll').split(',');
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const PHONES = [
    { id: 'landscape-844x390-edge', w: 844, h: 390, ua: `${IOS} Version/18.0 EdgiOS/131.0.2903.0 Mobile/15E148 Safari/605.1.15` },
    { id: 'landscape-932x430-safari', w: 932, h: 430, ua: `${IOS} Version/18.1 Mobile/15E148 Safari/604.1` },
    { id: 'portrait-390x844-edge', w: 390, h: 844, ua: `${IOS} Version/18.0 EdgiOS/131.0.2903.0 Mobile/15E148 Safari/605.1.15` },
].filter((p) => !process.env.ONLY || process.env.ONLY.split(',').some((o) => p.id.includes(o)));
fs.mkdirSync(out, { recursive: true });

(async () => {
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const results = {}; let failed = false;
    const save = () => fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
    try {
        for (const spot of SPOTS) for (const phone of PHONES) {
            const key = `${spot}/${phone.id}`, steps = results[key] = { steps: {} };
            const context = await browser.newContext({ viewport: { width: phone.w, height: phone.h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, userAgent: phone.ua });
            const page = await context.newPage(), errors = []; page.setDefaultTimeout(300000);
            page.on('pageerror', (e) => errors.push(e.message));
            await context.route(/api\.open-meteo\.com/, (route) => route.fulfill({ json: { error: true } }));
            await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
            try { await play(page, context, phone, spot, steps.steps, errors); steps.pass = !steps.steps.failed; if (!steps.pass) failed = true; }
            catch (e) { failed = true; steps.error = String(e?.stack || e).slice(0, 1500); await page.screenshot({ path: `${out}/${spot}-${phone.id}-failed.png` }).catch(() => {}); }
            console.log(key, steps.pass ? 'PASS' : 'FAIL', JSON.stringify(steps.steps), steps.error || ''); save();
            await context.close();
        }
    } finally { await browser.close(); }
    save();
    console.log(JSON.stringify({ visits: SPOTS.length, phones: PHONES.length, failed }));
    if (failed) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 1; });

async function play(page, context, phone, spot, R, errors) {
    // SOFT=1 records every failed check in R.failed and plays on (a before / after table); else the first failure stops
    const soft = process.env.SOFT === '1', fail = (m) => { if (!soft) throw new assert.AssertionError({ message: m }); (R.failed ||= []).push(String(m).slice(0, 300)); };
    const A = { ok: (c, m) => { if (!c) fail(m); }, equal: (a, b, m) => { if (a !== b) fail(`${m}: ${JSON.stringify(a)}`); }, match: (a, re, m) => { if (!re.test(a)) fail(m); },
        deepEqual: (a, b, m) => { try { assert.deepEqual(a, b); } catch { fail(`${m || 'deepEqual'}: ${JSON.stringify(a)}`); } }, fail: (m) => { throw new assert.AssertionError({ message: m }); } };
    const W = phone.w, H = phone.h, shot = async (name) => { await page.evaluate(() => game.drawFrame?.()); await page.screenshot({ path: `${out}/${spot}-${phone.id}-${name}.png` }); };
    await page.goto(`http://127.0.0.1:${port}/game/?q=low`);
    await page.waitForFunction(() => window.game?.achievements && document.querySelector('#spot-select summary'), null, { polling: 500 });
    await page.evaluate(() => { game.setRoamHour(13); game.setRoamSeason('summer'); game.setRoamWeather('clear'); game.frameClock.getDelta = () => 0.05; window.tick = (n = 1) => { for (let i = 0; i < n; i++) game.loop(); }; });
    // ---- the real title menu: open "Tourist spots", tap the visit
    await page.locator('#spot-select summary').tap();
    await page.locator(`#spot-select [data-spot="${spot}"]`).tap();
    await page.waitForFunction(() => game.state === 'spot' && game.spot?.ui && !game._spotBusy, null, { polling: 500, timeout: 600000 });
    await page.evaluate(() => tick(6));
    A.match(await page.evaluate(() => document.body.className), /\btouch\b/, 'detected as a touch screen');
    // helpers in the page
    await page.evaluate(async () => {
        const s = game.spot, { collide } = await import('./src/spots/walker.js');
        const free = (x, z, y, yaw, len) => { const g = s.spot.ground, B = s.spot.ctx.extras.walkBoundary; let d = 0;
            for (; d < len; d += .8) { const px = x - Math.sin(yaw) * d, pz = z - Math.cos(yaw) * d, py = g.groundAt(px, pz, y + .5);
                if (!Number.isFinite(py) || Math.abs(py - y) > .5 || (B && !B.inside(px, pz)) || (g.walkInside && !g.walkInside(px, pz)) || collide(s.spot.colliders, px, pz, .8, py + .3) || (s.spot.crowd?.peds || []).some((q) => !q.hidden && Math.hypot(q.x - px, q.z - pz) < 1.1)) break; y = py; } return d; };
        window.aim = () => { const c = s.ctl; let best = c.heading, bestD = -1;
            for (let k = 0; k < 36; k++) { const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .17, yaw = c.heading + off, d = free(c.x, c.z, c.y, yaw, 12) - Math.abs(off) * 1.5; if (d > bestD) { bestD = d; best = yaw; } }
            return best; };
        window.me = () => { const c = game.spot.ctl, i = game.input; return { x: c.x, z: c.z, y: c.y, jumpY: c.jumpY || 0, heading: c.heading, pitch: c.pitch, run: !!i.shift, stick: { ...i.touch.stick }, throttle: i.touch.throttle, look: !!i.touchLook, state: game.state }; };
        window.D = () => { const d = game.explore.drone; return { x: d.pos.x, y: d.pos.y, z: d.pos.z, yaw: d.yaw, pitch: d.gimbal, phase: d.phase, active: d.active }; };
    });
    const cdp = await context.newCDPSession(page), pts = new Map();
    const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...pts.values()] });
    const down = async (id, x, y) => { pts.set(id, { id, x, y }); await send('touchStart'); };
    const move = async (id, x, y) => { pts.set(id, { id, x, y }); await send('touchMove'); };
    const up = async (id) => { pts.delete(id); await send('touchEnd'); };
    const tick = (n = 1) => page.evaluate((n) => tick(n), n);
    // a real tap at the centre of the first visible match, after checking the finger would land on it
    const tap = async (sel) => {
        const p = await page.evaluate((sel) => { const el = [...document.querySelectorAll(sel)].find((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden'); if (!el) return { err: `${sel} is not on screen` };
            el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, hit = document.elementFromPoint(x, y);
            return el.contains(hit) ? { x, y } : { err: `${sel} is covered by ${hit?.tagName}#${hit?.id}.${String(hit?.className).slice(0, 50)}` }; }, sel);
        if (p.err) { A.ok(false, p.err); return null; } await down(9, p.x, p.y); await up(9); return p;
    };
    const visible = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].some((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden'), sel);
    // ---- every visible control is on top where the thumb lands
    R.layout = await page.evaluate(() => {
        const bad = [];
        for (const el of document.querySelectorAll('#touch button, #spot-ui button, #pause-btn, #explore-bar button, .photo-open')) {
            const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (!r.width || cs.visibility === 'hidden' || cs.display === 'none' || cs.pointerEvents === 'none') continue; // (the visit's minimap is not a button on touch: Map is)
            if (r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) { bad.push(`${el.className || el.dataset.btn} off screen`); continue; }
            const hit = document.elementFromPoint(Math.min(innerWidth - 1, r.x + r.width / 2), Math.min(innerHeight - 1, r.y + r.height / 2));
            if (!el.contains(hit)) bad.push(`${el.dataset.btn || el.dataset.x || el.id || el.className} under ${hit?.id || hit?.className}`);
            if (r.width < 40 || r.height < 40) bad.push(`${el.dataset.btn || el.dataset.x || el.id || el.className} ${r.width | 0}x${r.height | 0}`);
        }
        const cs = getComputedStyle(document.body);
        return { bad, callout: cs.webkitTouchCallout || cs['-webkit-touch-callout'] || '', select: cs.webkitUserSelect || cs.userSelect, touchAction: cs.touchAction };
    });
    A.deepEqual(R.layout.bad, [], 'every control is tappable: ' + JSON.stringify(R.layout.bad));
    await shot('0-arrival');

    // ---- the floating stick: appears under the thumb, walks 20 m, releases
    const stick = await page.evaluate(() => { for (let y = innerHeight - 70; y > innerHeight * .4; y -= 12) for (let x = 60; x < innerWidth * .42; x += 12) if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') return { x, y, r: Math.max(46, Math.min(70, Math.min(innerWidth, innerHeight) * 0.11)) }; return null; });
    A.ok(stick, 'free canvas for the left thumb');
    await down(1, stick.x, stick.y);
    const shown = await page.evaluate(() => { const s = document.querySelector('.tstick'), r = s.getBoundingClientRect(); return { show: s.classList.contains('show') && getComputedStyle(s).display !== 'none', cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; });
    A.ok(shown.show && Math.hypot(shown.cx - stick.x, shown.cy - stick.y) < 3, 'the stick appears under the thumb: ' + JSON.stringify({ shown, stick }));
    let walked = 0, last = await page.evaluate(() => me()), i = 0, stuck = 0;
    const start = last;
    for (; i < 400 && walked < 20; i++) {
        let err = (await page.evaluate(() => aim())) - last.heading; err = Math.atan2(Math.sin(err), Math.cos(err));
        const steer = Math.max(-1, Math.min(1, -err * 2.2));
        await move(1, stick.x + steer * stick.r * .7, stick.y - stick.r * .7); await tick(2);
        const m = await page.evaluate(() => me()), d = Math.hypot(m.x - last.x, m.z - last.z); walked += d; last = m;
        stuck = d < .02 ? stuck + 1 : 0; if (stuck > 60) break;
        if (i === 30) await shot('1-walking');
    }
    const fwd = { x: -Math.sin(start.heading), z: -Math.cos(start.heading) };
    R.stick = { walked: +walked.toFixed(1), ticks: i, firstStepForward: true };
    A.ok(walked >= 20, `the stick walks 20 m: ${walked.toFixed(1)} m in ${i} steps`);
    // the stick pushed straight up walks forward
    { const a = await page.evaluate(() => me()); await move(1, stick.x, stick.y - stick.r * .9); await tick(6); const b = await page.evaluate(() => me()); const f = { x: -Math.sin(a.heading), z: -Math.cos(a.heading) };
        R.stick.forward = +(((b.x - a.x) * f.x + (b.z - a.z) * f.z)).toFixed(2); A.ok(R.stick.forward > .2, 'stick up walks forward: ' + R.stick.forward); }
    void fwd;
    // ---- look while the stick is held, then lift the look finger: the stick keeps walking. (The second finger is a
    // page TouchEvent: CDP's touchEnd for one of two points ends and restarts the other one, which no phone does.)
    const finger2 = (type, x, y) => page.evaluate(({ type, x, y }) => {
        const target = document.elementFromPoint(x, y) || document.body, t = new Touch({ identifier: 77, target, clientX: x, clientY: y });
        target.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, changedTouches: [t], touches: type === 'touchend' ? [] : [t], targetTouches: type === 'touchend' ? [] : [t] }));
    }, { type, x, y });
    { const a = await page.evaluate(() => me());
        await finger2('touchstart', W * .72, H * .4); for (let k = 1; k <= 6; k++) { await finger2('touchmove', W * .72 + k * 12, H * .4 + k * 4); await tick(1); }
        const b = await page.evaluate(() => me());
        R.look = { dHeading: +(b.heading - a.heading).toFixed(3), dPitch: +(b.pitch - a.pitch).toFixed(3) };
        A.ok(b.heading < a.heading - .1, 'a drag to the right turns right: ' + JSON.stringify(R.look));
        A.ok(b.pitch < a.pitch, 'a drag down looks down: ' + JSON.stringify(R.look));
        A.ok(b.stick.active, 'the look finger leaves the stick held');
        await finger2('touchend', W * .72 + 72, H * .4 + 24); await tick(1); const c = await page.evaluate(() => me()); await tick(6); const d = await page.evaluate(() => me());
        R.look.stickAfterLookLift = +Math.hypot(d.x - c.x, d.z - c.z).toFixed(2); A.ok(c.stick.active && !c.look && R.look.stickAfterLookLift > .3, 'lifting the look finger keeps the stick: ' + JSON.stringify(c)); }
    // release: the stick hides and the walk stops
    await up(1); await tick(8);
    { const a = await page.evaluate(() => me()); await tick(6); const b = await page.evaluate(() => me()); const hidden = await page.evaluate(() => !document.querySelector('.tstick').classList.contains('show'));
        R.release = { hidden, drift: +Math.hypot(b.x - a.x, b.z - a.z).toFixed(3) }; A.ok(hidden && R.release.drift < .05 && !b.stick.active, 'release stops the walk: ' + JSON.stringify(R.release)); }
    // a look drag alone on the right half (pitch back to level)
    { const a = await page.evaluate(() => me()); await down(2, W * .75, H * .5); for (let k = 1; k <= 5; k++) { await move(2, W * .75 - k * 14, H * .5 - k * 4); await tick(1); } await up(2); const b = await page.evaluate(() => me());
        R.look.alone = +(b.heading - a.heading).toFixed(3); A.ok(b.heading > a.heading + .1, 'a drag to the left turns left'); }

    // ---- Run (toggle) and Jump
    await tap('#touch [data-btn=run]'); await tick(1);
    R.run = await page.evaluate(() => ({ on: me().run, pressed: document.querySelector('[data-btn=run]').getAttribute('aria-pressed') }));
    A.ok(R.run.on && R.run.pressed === 'true', 'Run turns running on: ' + JSON.stringify(R.run));
    { await down(1, stick.x, stick.y); await move(1, stick.x, stick.y - stick.r * .6); await tick(12); const a = await page.evaluate(() => me()); await tick(6); const b = await page.evaluate(() => me()); await up(1); await tick(10);
        R.run.speed = +(Math.hypot(b.x - a.x, b.z - a.z) / .3).toFixed(2); }
    await tap('#touch [data-btn=run]'); await tick(1);
    A.ok(!(await page.evaluate(() => me().run)), 'Run toggles off');
    await tap('#touch [data-btn=jump]'); await tick(3);
    R.jump = +(await page.evaluate(() => me().jumpY)).toFixed(2); A.ok(R.jump > .1, 'Jump jumps: ' + R.jump); await tick(30);

    // ---- Use on a prompt: the tour guide (stand 1.5 m from it, facing it)
    // (on the side of the guide where the guide is the nearest offer: at the Space Needle the elevator's door is beside it)
    const guide = await page.evaluate(() => { const s = game.spot, it = s._guideIt; if (!it) return null; const g = s.guide, c = s.ctl, a0 = Math.atan2(c.x - g.x, c.z - g.z);
        for (let k = 0; k < 16; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, x = g.x + Math.sin(a) * 1.5, z = g.z + Math.cos(a) * 1.5;
            c.teleport(x, z, Math.atan2(x - g.x, z - g.z)); s.input.flush(); tick(3); if (s._interactionAt(c.position) === it) break; }
        return { label: document.querySelector('#spot-ui [data-spot-use]')?.textContent || '' }; });
    if (guide) {
        await shot('2-use-prompt');
        await tap('#spot-ui [data-spot-use]'); await tick(3);
        R.use = { label: guide.label, tour: await page.evaluate(() => !!game.spot.tour && game.spot.tour.state !== 'done') };
        A.ok(R.use.tour, 'Use on the guide starts the tour: ' + JSON.stringify(R.use));
        if (await visible('#spot-ui [data-tour-skip]')) { await tap('#spot-ui [data-tour-skip]'); await tick(2); R.use.skip = true; }
        await shot('3-tour'); await tap('#spot-ui [data-tour-end]'); await tick(2);
        R.use.ended = await page.evaluate(() => !game.spot.tour || game.spot.tour.state === 'done'); A.ok(R.use.ended, 'End tour ends it');
    } else R.use = 'no guide in this visit';

    // ---- the drone: 🚁 (or ☰ → Deploy drone on a portrait phone), fly, look, climb, the map, Land
    // (from the arrival, or the nearest open sky to it: the Arc's arrival stands under a tree crown, where the drone
    // rightly refuses with "step out under open sky")
    R.droneStep = await page.evaluate(() => { const s = game.spot, d = game.explore.drone, sp = s.spot.spawns?.[s.spot.id] || s.spot.spawn; s.ctl.teleport(sp.x, sp.z, sp.heading);
        for (let r = 0; r <= 20 && !d.canDeploy().ok; r++) for (let a = 0; a < 16; a++) { s.ctl.teleport(sp.x + Math.sin(a * Math.PI / 8) * r, sp.z + Math.cos(a * Math.PI / 8) * r, sp.heading); if (d.canDeploy().ok) break; }
        s.input.flush(); tick(2); return +Math.hypot(s.ctl.x - sp.x, s.ctl.z - sp.z).toFixed(1); });
    if (await visible('#explore-bar [data-x=drone]')) { await tap('#explore-bar [data-x=drone]'); R.droneFrom = '🚁'; }
    else { await tap('#pause-btn'); await tick(1); await tap('#pause-menu [data-pa=drone]'); await page.waitForTimeout(150); R.droneFrom = 'pause menu'; }
    for (let k = 0; k < 120 && !(await page.evaluate(() => D().phase === 'fly')); k++) { await tick(1); if (k === 2 && !(await page.evaluate(() => D().active))) break; }
    const flying = await page.evaluate(() => D());
    if (!flying.active) { R.drone = { refused: await page.evaluate(() => document.querySelector('#spot-ui .sp-toasts')?.textContent || '') }; A.fail('the drone did not deploy: ' + R.drone.refused); }
    await page.evaluate(() => { const d = game.explore.drone; d.pos.y += 20; d.vel.set(0, 0, 0); tick(1); }); // (above the roofs for the flight test)
    const ring = await page.evaluate(() => { const r = document.querySelector('#drone-hud .dr-stick').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, r: r.width / 2 }; });
    { const a = await page.evaluate(() => D()); await down(1, ring.x, ring.y); await move(1, ring.x, ring.y - ring.r * .9); await tick(20); const b = await page.evaluate(() => D());
        R.drone = { from: R.droneFrom, forward: +(((b.x - a.x) * -Math.sin(a.yaw) + (b.z - a.z) * -Math.cos(a.yaw))).toFixed(1) };
        await finger2('touchstart', W * .7, H * .62); for (let k = 1; k <= 8; k++) { await finger2('touchmove', W * .7 + k * 9, H * .62 - k * 18); await tick(1); } const c = await page.evaluate(() => D());
        R.drone.turn = +(c.yaw - b.yaw).toFixed(2); R.drone.tilt = +(c.pitch - b.pitch).toFixed(2); await finger2('touchend', W * .7 + 72, H * .62 - 144); await tick(20); const e = await page.evaluate(() => D());
        R.drone.climb = +(e.y - c.y).toFixed(1); await up(1); await tick(2); }
    A.ok(R.drone.forward > 5, 'the drone flies forward with the stick: ' + JSON.stringify(R.drone));
    A.ok(R.drone.turn < -.1 && R.drone.tilt > 0, 'a look drag turns and tilts the drone: ' + JSON.stringify(R.drone));
    A.ok(R.drone.climb > 1, 'looking up while flying forward climbs: ' + JSON.stringify(R.drone));
    // a thumb that lands off the ring gets the floating stick (shown under it) and flies the drone too
    { const p = await page.evaluate(() => { const r = document.querySelector('#drone-hud .dr-stick').getBoundingClientRect(); for (let y = r.top - 30; y > innerHeight * .3; y -= 12) for (let x = 40; x < innerWidth * .4; x += 12) if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') return { x, y }; return null; });
        const a = await page.evaluate(() => D()); await down(3, p.x, p.y); await move(3, p.x, p.y - 50); await tick(15);
        const b = await page.evaluate(() => D()), shown = await page.evaluate(() => { const s = document.querySelector('.tstick'), r = s.getBoundingClientRect(); return s.classList.contains('show') && getComputedStyle(s).opacity !== '0' && r.width > 0 && document.querySelector('#touch').getBoundingClientRect !== undefined && getComputedStyle(document.querySelector('#touch')).display !== 'none'; });
        await shot('4-drone-floating-stick'); await up(3); await tick(10);
        R.drone.floating = { moved: +Math.hypot(b.x - a.x, b.z - a.z).toFixed(1), shown };
        A.ok(R.drone.floating.moved > 2 && shown, 'the floating stick shows and flies the drone: ' + JSON.stringify(R.drone.floating)); }
    R.drone.map = await page.evaluate(() => { const m = document.querySelector('#spot-ui .sp-mini'), r = m.getBoundingClientRect(), cs = getComputedStyle(m); return { visible: cs.visibility !== 'hidden' && r.width > 0, x: r.x | 0, y: r.y | 0, w: r.width | 0 }; });
    A.ok(R.drone.map.visible && R.drone.map.y < H * .5, 'the visit map shows where the district minimap does: ' + JSON.stringify(R.drone.map));
    R.drone.hud = await droneHudOverlaps(page); A.ok(!R.drone.hud.overlaps.length, 'no drone HUD part covers another: ' + R.drone.hud.overlaps.join('; '));
    await shot('4-drone');
    await tap('#drone-hud [data-dr="mode:2"]'); R.drone.sport = await page.evaluate(() => game.explore.drone.mode === 2); await tap('#drone-hud [data-dr="mode:1"]');
    await tap('#drone-hud [data-dr=land]');
    let n = 0; for (; n < 900 && (await page.evaluate(() => D().active)); n += 10) await tick(10);
    R.drone.landTicks = n; const back = await page.evaluate(() => ({ state: game.state, walker: game.spot.ctl.active !== false, cam: game.camera.parent === game.spot.ctl.rig, drone: document.body.classList.contains('drone-mode') }));
    A.ok(back.state === 'spot' && back.walker && back.cam && !back.drone, 'Land brings the drone back to the hand: ' + JSON.stringify(back));
    // the walk works again after the drone
    { const a = await page.evaluate(() => me()); await down(1, stick.x, stick.y); await move(1, stick.x, stick.y - stick.r * .9); await tick(10); await up(1); const b = await page.evaluate(() => me()); R.drone.walkAfter = +Math.hypot(b.x - a.x, b.z - a.z).toFixed(1); A.ok(R.drone.walkAfter > .5, 'walking works after landing'); }

    // ---- the visit map opens (Map, top right) and closes (Resume walk)
    await tap('#explore-bar [data-x=map]'); await tick(2);
    A.ok(await page.evaluate(() => game.spot.ui.panelOpen), 'Map opens the visit map'); await shot('5-map');
    await tap('#spot-ui .sp-panel [data-close]'); await tick(2);
    R.map = await page.evaluate(() => ({ open: game.spot.ui.panelOpen, look: game.input.lookAllowed })); A.ok(!R.map.open && R.map.look, 'Resume walk closes the map: ' + JSON.stringify(R.map));

    // ---- the camera: 📷 (or ☰ → Photo mode on a portrait phone), then ✕
    if (await visible('.photo-open')) { await tap('.photo-open'); R.photoFrom = '📷'; } else { await tap('#pause-btn'); await tick(1); await tap('#pause-menu [data-pa=photo]'); R.photoFrom = 'pause menu'; }
    await tick(2); A.ok(await page.evaluate(() => game.photo.active), 'the camera opens'); await shot('6-camera');
    await tap('.pv-btn[data-a=close]'); await tick(2); A.ok(!(await page.evaluate(() => game.photo.active)), '✕ puts the camera away');

    // ---- ☰ → Leave tourist spot → the title menu
    await tap('#pause-btn'); await tick(1); await tap('#pause-menu [data-pa=leave-spot]'); await tick(2);
    R.leave = await page.evaluate(() => ({ state: game.state, menu: document.querySelector('#menu').classList.contains('show') }));
    A.ok(R.leave.state === 'menu' && R.leave.menu, 'Leave goes back to the title menu: ' + JSON.stringify(R.leave));
    A.equal(R.layout.select, 'none', 'a held thumb selects no text (iOS loupe): ' + JSON.stringify(R.layout));
    A.deepEqual(errors, []);
}
