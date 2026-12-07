// The visit's rented bike ridden with touch only on a phone (iPhone landscape and portrait, iOS Edge / Chrome / Safari
// user agents): Use rents it, the right thumb holds the PEDAL pedal while the left thumb steers with the floating stick,
// the activity panel stays a compact strip clear of both thumbs, the bike rides 30 m and the panel's Dismount completes
// the activity. A tour runs meanwhile (its compact strip sits above the panel). Frames are stepped by the script; each
// phone saves its pictures and a contact strip of the ride: look at them.
//
//   PORT=8188 [SPOT=old-town-lipscani] [OUT=/tmp/bike-touch] node game/dev/harness/bike-touch-check.cjs
//   (serve the repo root on PORT first, e.g. `python3 -m http.server 8188`)
const fs = require('node:fs'), assert = require('node:assert/strict'), { execFileSync } = require('node:child_process'), { chromium } = require('playwright');
const port = process.env.PORT || 8188, out = process.env.OUT || '/tmp/bike-touch', spot = process.env.SPOT || 'old-town-lipscani';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const PHONES = [
    { id: 'landscape-844x390-edge', w: 844, h: 390, ua: `${IOS} Version/18.0 EdgiOS/131.0.2903.0 Mobile/15E148 Safari/605.1.15` },
    { id: 'landscape-932x430-chrome', w: 932, h: 430, ua: `${IOS} CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1` },
    { id: 'portrait-390x844-safari', w: 390, h: 844, ua: `${IOS} Version/18.1 Mobile/15E148 Safari/604.1` },
].filter((p) => !process.env.ONLY || process.env.ONLY.split(',').some((o) => p.id.includes(o)));
fs.mkdirSync(out, { recursive: true });

(async () => {
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const results = {}; let failed = false;
    try {
        for (const phone of PHONES) {
            const context = await browser.newContext({ viewport: { width: phone.w, height: phone.h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, userAgent: phone.ua });
            const page = await context.newPage(), errors = []; page.setDefaultTimeout(300000);
            page.on('pageerror', (e) => errors.push(e.message));
            await context.route(/api\.open-meteo\.com/, (route) => route.fulfill({ json: { error: true } }));
            await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
            try { results[phone.id] = await ride(page, context, phone, errors); }
            catch (e) { failed = true; results[phone.id] = { error: String(e?.stack || e) }; await page.screenshot({ path: `${out}/${phone.id}-failed.png` }).catch(() => {}); }
            console.log(phone.id, JSON.stringify(results[phone.id]));
            await context.close();
        }
    } finally { await browser.close(); }
    fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
    console.log(JSON.stringify({ spot, phones: PHONES.length, failed }));
    if (failed) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 1; });

async function ride(page, context, phone, errors) {
    await page.goto(`http://127.0.0.1:${port}/game/?q=low`);
    await page.waitForFunction(() => window.game?.achievements);
    const setup = await page.evaluate(async (id) => {
        game.setRoamHour(13); game.setRoamSeason('summer'); game.setRoamWeather('clear');
        await game.enterSpot(id);
        const s = game.spot;
        window.step = (n = 1) => { for (let i = 0; i < n; i++) { game.syncModalControls?.(); s.update(.05); } };
        window.rental = () => s.spot.ctx.extras.bikeRental;
        step(5); const tour = !!s.startTour?.(); step(5);
        const it = s.spot.ctx.interactables.find((i) => i.kind === 'bike' && !i.noTour);
        if (!it) return { bike: false };
        s.ctl.enter(it.x, it.z, s.ctl.heading); s.input.flush(); step(4);
        // the free straight run from here, for a heading (walls, levels, the visit's edge, water)
        const { collide } = await import('./src/spots/walker.js');
        const free = (x, z, y, yaw, len) => { const g = s.spot.ground, B = s.spot.ctx.extras.walkBoundary; let d = 0;
            for (; d < len; d += .8) { const px = x - Math.sin(yaw) * d, pz = z - Math.cos(yaw) * d, py = g.groundAt(px, pz, y + .5);
                if (!Number.isFinite(py) || Math.abs(py - y) > .5 || (B && !B.inside(px, pz)) || (g.walkInside && !g.walkInside(px, pz)) || collide(s.spot.colliders, px, pz, .8, py + .3)) break; y = py; } return d; };
        window.aim = () => { const c = s.ctl; let best = c.heading, bestD = -1;
            for (let k = 0; k < 36; k++) { const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .17, yaw = c.heading + off, d = free(c.x, c.z, c.y, yaw, 14) - Math.abs(off) * 1.5; if (d > bestD) { bestD = d; best = yaw; } }
            return best; };
        window.view = () => { const d = rental().debug(), c = s.ctl, ui = document.querySelector('.sp-participation'); return { riding: !!s.riding, x: c.x, z: c.z, yaw: c.heading, speed: d?.speed ?? 0, distance: d?.distance ?? 0, pedalSeconds: d?.pedalSeconds ?? 0, status: ui?.querySelector('[data-status]')?.textContent || '', panel: !!ui }; };
        return { bike: true, tour, body: document.body.className };
    }, spot);
    assert.ok(setup.bike, `${spot} has a bike stand`);
    assert.match(setup.body, /\btouch\b/, 'the phone is detected as a touch screen: ' + setup.body);
    const shot = async (name) => { await page.evaluate(() => game.drawFrame()); const p = `${out}/${phone.id}-${name}.png`; await page.screenshot({ path: p }); return p; };
    await page.locator('#spot-ui [data-spot-use]').tap();
    await page.evaluate(() => step(4));
    let v = await page.evaluate(() => view());
    assert.ok(v.riding && v.panel, 'Use rents the bike: ' + JSON.stringify(v));
    await shot('1-on-bike');
    // the layout: the pedals show, the panel is a strip that covers neither thumb, the keyboard line is hidden
    const layout = await page.evaluate(() => {
        const R = (el) => { const r = el?.getBoundingClientRect(); return r && r.width && r.height ? { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom } : null; };
        const panel = R(document.querySelector('.sp-participation')), tour = R(document.querySelector('#spot-ui .sp-card')), gas = R(document.querySelector('.tpedal.gas')), brake = R(document.querySelector('.tpedal.brake')), mini = R(document.querySelector('#spot-ui .sp-mini'));
        const hit = (r) => { if (!r) return null; const e = document.elementFromPoint(r.x + r.w / 2, r.y + r.h / 2); return e?.closest('.tpedal')?.dataset.pedal || e?.tagName; };
        let n = 0, freeN = 0; for (let y = 10; y < innerHeight; y += 10) for (let x = 10; x < innerWidth * .5; x += 10) { n++; if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') freeN++; }
        const over = (a, b) => a && b && a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
        return { panel, tour, gas, brake, mini, gasHit: hit(gas), brakeHit: hit(brake), freeLeft: +(freeN / n).toFixed(2), panelOverPedals: over(panel, gas) || over(panel, brake), pedalsOverMini: over(gas, mini) || over(brake, mini),
            help: getComputedStyle(document.querySelector('#spot-ui .sp-help')).display, panelHelp: getComputedStyle(document.querySelector('.sp-participation [data-help]')).display, cardPedal: !!document.querySelector('[data-bike=pedal]') };
    });
    assert.equal(layout.gasHit, 'gas', 'the PEDAL pedal is on top under the thumb: ' + JSON.stringify(layout));
    assert.equal(layout.brakeHit, 'brake', 'the BRAKE pedal is on top: ' + JSON.stringify(layout));
    assert.ok(!layout.panelOverPedals && !layout.pedalsOverMini, 'the pedals are clear of the panel and the minimap: ' + JSON.stringify(layout));
    assert.ok(layout.panel.h <= phone.h * .3, 'the activity panel is a compact strip: ' + JSON.stringify(layout.panel));
    assert.ok(layout.freeLeft >= .5, 'the left thumb has free view for the stick: ' + layout.freeLeft);
    assert.equal(layout.help, 'none', 'no keyboard line on a phone'); assert.equal(layout.panelHelp, 'none', 'the how-to text is folded under ?');
    assert.ok(!layout.cardPedal, 'the hold pedals replace the panel\'s tap Pedal button');
    // the ? opens the how-to text and closes it again
    await page.locator('.sp-participation [data-help-toggle]').tap(); await shot('2-help-open');
    assert.notEqual(await page.evaluate(() => getComputedStyle(document.querySelector('.sp-participation [data-help]')).display), 'none', '? shows the help');
    await page.locator('.sp-participation [data-help-toggle]').tap();

    // ---- the ride: finger 1 = the stick (free view, lower left), finger 2 = PEDAL held
    const client = await context.newCDPSession(page), points = new Map();
    const send = (type) => client.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [...points.values()] });
    // lift one finger: CDP ends every point, the others land again where the thumb started (the stick re-centres there)
    const release = async (id) => { points.delete(id); await send('touchEnd'); if (points.has(1)) { points.set(1, { x: stick.x, y: stick.y, id: 1 }); } if (points.size) await send('touchStart'); };
    const stick = await page.evaluate(() => { for (let y = innerHeight - 50; y > innerHeight * .35; y -= 15) for (let x = 50; x < innerWidth * .45; x += 15) if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') return { x, y, r: Math.max(46, Math.min(70, Math.min(innerWidth, innerHeight) * 0.11)) }; return null; });
    assert.ok(stick, 'free canvas for the thumbstick');
    const pedal = { x: layout.gas.x + layout.gas.w / 2, y: layout.gas.y + layout.gas.h * .3 };
    points.set(1, { x: stick.x, y: stick.y, id: 1 }); await send('touchStart');
    points.set(2, { x: pedal.x, y: pedal.y, id: 2 }); await send('touchStart');
    const frames = [], track = [];
    const d0 = (await page.evaluate(() => view())).distance; let held = 0, stuck = 0, back = 0, i = 0, bodyShown = false;
    for (; i < 900; i++) {
        v = await page.evaluate(() => view());
        if (!v.riding) break;
        if (v.distance >= 31 && v.pedalSeconds >= 3) break;
        // steer toward the longest free way ahead (yaw falls when steering right)
        let err = (await page.evaluate(() => aim())) - v.yaw; err = Math.atan2(Math.sin(err), Math.cos(err));
        const steer = Math.max(-1, Math.min(1, -err * 2.5));
        if (Math.abs(v.speed) < .15 && i > 30) stuck++; else stuck = 0;
        if (stuck > 25 && !back) { back = 20; stuck = 0; }
        if (back) { back--; if (points.has(2)) await release(2); points.set(1, { x: stick.x - steer * stick.r * .6, y: stick.y + stick.r * .9, id: 1 }); await send('touchMove'); }
        else { if (!points.has(2)) { points.set(2, { x: pedal.x, y: pedal.y, id: 2 }); await send('touchStart'); } points.set(1, { x: stick.x + steer * stick.r * .9, y: stick.y, id: 1 }); await send('touchMove'); held++; }
        await page.evaluate(() => step(2));
        if (i % 4 === 0) track.push([+v.x.toFixed(1), +v.z.toFixed(1), +v.speed.toFixed(2)]);
        if (i % 14 === 0 && frames.length < 12) { frames.push(await shot(`ride-${String(frames.length).padStart(2, '0')}`)); bodyShown ||= await page.evaluate(() => document.querySelector('.tpedal.gas')?.classList.contains('active')); }
    }
    v = await page.evaluate(() => view());
    assert.ok(v.riding, 'still on the bike');
    assert.ok(bodyShown, 'the PEDAL pedal shows it is held');
    assert.ok(v.distance - d0 >= 30, `rode 30 m by touch: ${JSON.stringify(v)} after ${i} ticks`);
    assert.match(v.status, /Dismount to finish/, 'the panel says the ride can end: ' + v.status);
    frames.push(await shot('3-ridden'));
    // brake to a stop with the BRAKE pedal, lift both thumbs, then the panel's Dismount
    points.delete(1); await release(2);
    points.set(2, { x: layout.brake.x + layout.brake.w / 2, y: layout.brake.y + layout.brake.h * .3, id: 2 }); await send('touchStart');
    for (let k = 0; k < 40 && Math.abs((await page.evaluate(() => view())).speed) > .1; k++) await page.evaluate(() => step(2));
    const stopped = await page.evaluate(() => view());
    assert.ok(Math.abs(stopped.speed) <= .1, 'BRAKE stops the bike: ' + stopped.speed);
    points.clear(); await send('touchEnd');
    await page.locator('.sp-participation [data-action]').tap();
    await page.evaluate(() => step(4));
    const end = await page.evaluate((id) => ({ riding: !!game.spot.riding, done: !!game.spot._bucDone?.has(id + ':bike'), panel: !!document.querySelector('.sp-participation'), toast: document.querySelector('#spot-ui .sp-toasts')?.textContent || '', pedals: getComputedStyle(document.querySelector('.tpedals')).display }), spot);
    frames.push(await shot('4-completed'));
    assert.ok(!end.riding && !end.panel, 'Dismount gets off: ' + JSON.stringify(end));
    assert.ok(end.done, 'the activity is completed: ' + JSON.stringify(end));
    assert.equal(end.pedals, 'none', 'the pedals go with the bike');
    // contact strip of the ride
    try { execFileSync('montage', [...frames, '-tile', phone.w > phone.h ? '3x' : '7x', '-geometry', phone.w > phone.h ? '560x+4+4' : '260x+4+4', '-background', '#111', `${out}/${phone.id}-ride-strip.png`]); } catch (e) { console.warn('montage', e.message); }
    assert.deepEqual(errors, []);
    return { tour: setup.tour, metres: +(v.distance - d0).toFixed(1), pedalSeconds: +v.pedalSeconds.toFixed(1), ticks: i, held, panel: layout.panel, freeLeft: layout.freeLeft, end, track: track.length };
}
