// Guided tours with a "Rent a bike" stop, in every visit that has a bike stand: the stop is done once the player is on a
// bike, the guide then leads the rider on, and the tour reaches its end whether the player rides along, hands the bike
// back at once or declines the stop. Real key presses (E, J, W / S / A / D) or, with TOUCH=1, the touch buttons and the
// left thumbstick. Later activity stops are completed through the session's own `completeTourActivity` (their play has
// its own checks); only the walker's pose is placed for the legs on foot. The bike stop comes on top of the visit's
// activities: a menu visit's tour still stops at each activity open at midday in summer (TOUR_ACTIVITIES), and the
// Palace of the Parliament's stand is the I'Velo dock OSM maps (too far from the arrival to be a tour stop).
// The guide on a bike (guide-bike.js): on a leg of 30 m or more the guide takes the stand's end bike, rides ahead at the
// rider's speed without a jump, and once the rider is off stands the bike (with its collider) and is on foot again.
//
//   PORT=8188 [TOUCH=1] [SPOTS=cismigiu,pike-place] [OUT=/tmp/tour-bike] node game/dev/harness/tourist-tour-bike-check.cjs
//   (serve the repo root on PORT first, e.g. `python3 -m http.server 8188`)
const fs = require('node:fs'), assert = require('node:assert/strict'), { chromium } = require('playwright');
const port = process.env.PORT || 8188, out = process.env.OUT || '/tmp/tourist-tour-bike', touch = process.env.TOUCH === '1';
const SPOTS = (process.env.SPOTS || 'old-town-lipscani,palace-parliament,cismigiu,pike-place').split(',');
/** activity stops of the menu visits' tours at midday in summer (the bike stop is extra) */
const TOUR_ACTIVITIES = { 'old-town-lipscani': 2, cismigiu: 3, 'pike-place': 3 };
fs.mkdirSync(out, { recursive: true });

(async () => {
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const results = { touch, visits: {} }; let failed = false;
    try {
        for (const id of SPOTS) {
            const context = await browser.newContext({ viewport: touch ? { width: 390, height: 844 } : { width: 1280, height: 720 }, hasTouch: touch, isMobile: touch });
            const page = await context.newPage(), errors = []; page.setDefaultTimeout(300000);
            page.on('pageerror', (e) => errors.push(e.message));
            page.on('console', (m) => { if (/\[spots\] map\/tour/.test(m.text())) errors.push(m.text()); });
            await context.route(/api\.open-meteo\.com/, (route) => route.fulfill({ json: { error: true } }));
            await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
            try { results.visits[id] = await visit(page, context, id, errors); }
            catch (e) { failed = true; results.visits[id] = { error: String(e?.stack || e) }; }
            console.log(id, JSON.stringify(results.visits[id]));
            await context.close();
        }
    } finally { await browser.close(); }
    fs.writeFileSync(`${out}/results${touch ? '-touch' : ''}.json`, JSON.stringify(results, null, 2));
    const withBike = Object.values(results.visits).filter((v) => v.bikeStop).length;
    console.log(JSON.stringify({ touch, visits: SPOTS.length, withBikeStop: withBike, failed }));
    if (failed || !withBike) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 1; });

async function visit(page, context, id, errors) {
    await page.goto(`http://127.0.0.1:${port}/game/?q=low`);
    await page.waitForFunction(() => window.game?.achievements);
    const setup = await page.evaluate(async (id) => {
        game.setRoamHour(12); game.setRoamSeason('summer'); game.setRoamWeather('clear');
        await game.enterSpot(id);
        const s = game.spot, G = s.guide;
        window.step = (n = 1) => { for (let i = 0; i < n; i++) { game.syncModalControls?.(); s.update(.05); } };
        window.rental = () => s.spot.ctx.extras.bikeRental;
        window.tourState = () => { const T = s.tour, st = T?.stops[T.i], d = rental()?.debug(); return T && { i: T.i, n: T.stops.length, state: T.state, said: T.said, skipped: T.skipped, kind: st?.kind, label: st?.label, riding: !!s.riding, ridden: d?.distance ?? null, card: document.querySelector('#spot-ui .sp-tour')?.textContent || '' }; };
        step(5);
        if (!G) return { guide: false };
        window.home = { gx: G.x, gz: G.z, gy: G.y, px: s.ctl.x, pz: s.ctl.z, heading: s.ctl.heading };
        // a fresh tour from the guide's first place, the walker back at the arrival
        window.restart = () => {
            s.spot.ctx.extras.participation?.cancel('leave'); s.endTour();
            G.x = home.gx; G.z = home.gz; G.y = home.gy; s.ctl.enter(home.px, home.pz, home.heading); s.input.flush(); step(2);
            return s.startTour() ? s.tour.stops.map((m) => m.kind) : null;
        };
        // the walker's pose for a leg on foot: at the stop's task (or a step short of the guide's place), facing it
        window.standAtStop = () => {
            const T = s.tour, st = T.stops[T.i], it = st.interaction, x = it ? it.x : st.tx, z = it ? it.z : st.tz;
            s.ctl.enter(x, z, Math.atan2(-(st.x - x), -(st.z - z) || -1e-6)); s.input.flush();
        };
        window.guideToStop = (limit = 6000) => { let n = 0; while (s.tour.state === 'walk' && n++ < limit) step(); step(3); return tourState(); };
        // the stops after the bike: walk there with the guide, then the activity reports its completion
        window.finishOnFoot = () => {
            for (let k = 0; k < 6 && s.tour && s.tour.state !== 'done'; k++) {
                standAtStop(); const t = guideToStop();
                if (t.state !== 'arrive' || !t.said) return { stuck: t };
                s.completeTourActivity(s.tour.stops[s.tour.i]); step(2);
            }
            return tourState();
        };
        // the stops before the bike
        window.reachBikeStop = () => {
            for (let k = 0; k < 4 && s.tour.stops[s.tour.i].kind !== 'bike'; k++) { standAtStop(); const t = guideToStop(); if (t.state !== 'arrive') return t; s.completeTourActivity(s.tour.stops[s.tour.i]); step(2); }
            standAtStop(); return guideToStop();
        };
        window.rideView = () => { const T = s.tour, st = T?.stops[T.i], c = s.ctl, d = rental().debug(); return { state: T?.state, said: T?.said, i: T?.i, riding: !!s.riding, x: c.x, z: c.z, yaw: c.heading, speed: d?.speed ?? 0, ridden: d?.distance ?? 0, gx: G.x, gz: G.z, tx: st?.tx, tz: st?.tz, gb: s.guideBike?.state() || null }; };
        // what a rider sees ahead: the heading nearest to the wanted one with 2.4 m of free way (walls, levels, people)
        const { collide } = await import('./src/spots/walker.js');
        window.rideAim = (tx, tz) => {
            const c = s.ctl, g = s.spot.ground, want = Math.atan2(-(tx - c.x), -(tz - c.z));
            const free = (yaw) => { for (const d of [.8, 1.6, 2.4]) { const x = c.x - Math.sin(yaw) * d, z = c.z - Math.cos(yaw) * d, y = g.groundAt(x, z, c.y + .5);
                if (!Number.isFinite(y) || Math.abs(y - c.y) > .5 || collide(s.spot.colliders, x, z, .7, y + .3) || s.spot.crowd.obstacles(x, z, 1.2).some((o) => Math.hypot(o.x - x, o.z - z) < .95)) return false; } return true; };
            for (const off of [0, .3, -.3, .6, -.6, .9, -.9, 1.2, -1.2]) if (free(want + off)) return want + off;
            return want;
        };
        return { guide: true, bike: !!rental(), source: s.spot.ctx.extras.bikeRentalSource || null, docks: (s.spot.data.pois || []).filter((p) => p.amenity === 'bicycle_rental').map((p) => p.id) };
    }, id);
    if (id === 'palace-parliament') { assert.ok(setup.source?.sourced && setup.source.id === 'n11064727155' && setup.docks.includes(setup.source.id), 'the palace stand is the mapped dock: ' + JSON.stringify(setup.source)); }
    if (!setup.guide || !setup.bike) return { bikeStop: false, reason: setup.guide ? 'no bike stand' : 'no guide' };
    const r = { bikeStop: true, scenarios: {} };
    const state = () => page.evaluate(() => tourState()), steps = (n) => page.evaluate((n) => step(n), n);
    const tap = (sel) => page.locator(sel).tap({ timeout: 20000 });
    const press = async (key, button) => { if (touch) await tap(button); else await page.keyboard.press(key); await steps(3); };
    const rent = () => press('e', '#spot-ui [data-spot-use]'), dismount = () => press('e', '.sp-participation [data-action]');
    const begin = async () => {
        const stops = await page.evaluate(() => restart());
        if (!stops) return null;
        if (!stops.includes('bike')) return { stops };
        const at = await page.evaluate(() => reachBikeStop());
        assert.equal(at.state, 'arrive', 'the guide reaches the bike stand: ' + JSON.stringify(at)); assert.equal(at.kind, 'bike');
        return { stops, at };
    };
    const first = await begin();
    if (!first) return { bikeStop: false, reason: 'no tour route at this hour' };
    if (!first.at) return { bikeStop: false, reason: 'the tour has no bike stop', stops: first.stops };
    r.stops = first.stops; const bikeIndex = first.at.i, last = bikeIndex === first.at.n - 1;
    assert.equal(first.stops.filter((k) => k === 'bike').length, 1, 'one bike stop');
    if (TOUR_ACTIVITIES[id]) assert.equal(first.stops.filter((k) => k === 'activity').length, TOUR_ACTIVITIES[id], `${id}: the bike stop does not replace an activity: ${first.stops}`);

    // ---- declined: Skip (J / the button) moves on and the rest still runs to "Tour ended"
    await press('j', '[data-tour-skip]');
    let t = await state(); assert.ok(t.i === bikeIndex + 1 || t.state === 'done', 'skip leaves the bike stop: ' + JSON.stringify(t)); assert.equal(t.skipped, 1);
    t = await page.evaluate(() => finishOnFoot()); assert.equal(t.state, 'done', JSON.stringify(t)); assert.match(t.card, /Tour ended/);
    r.scenarios.declined = { end: t.card.slice(0, 40) };

    // ---- rented and handed back at once: the stop is done by the rental, the tour goes on on foot
    await begin(); await rent();
    t = await state(); assert.ok(t.riding, 'E / the action button rents the bike');
    assert.ok(t.i === bikeIndex + 1 || t.state === 'done', 'renting the bike completes its stop: ' + JSON.stringify(t)); assert.equal(t.skipped, 0);
    await dismount(); t = await state(); assert.ok(!t.riding, 'E / Dismount gets off');
    t = await page.evaluate(() => finishOnFoot()); assert.equal(t.state, 'done', JSON.stringify(t)); assert.match(t.card, /Tour complete/);
    r.scenarios.returned = { end: t.card.slice(0, 40) };

    // ---- on the bike: the guide leads the rider to the next stop, then the tour runs to its end
    await begin(); await rent();
    t = await state(); assert.ok(t.riding && (t.i === bikeIndex + 1 || t.state === 'done'), JSON.stringify(t));
    if (!last) {
        const ride = await rideAlong(page, context);
        assert.ok(ride.arrived, 'the guide reaches the next stop with the rider: ' + JSON.stringify(ride));
        assert.ok(ride.riding && ride.ridden > 3, 'the player rode there: ' + JSON.stringify(ride));
        r.scenarios.ridden = { metres: +ride.ridden.toFixed(1), guideMetres: +ride.guideMoved.toFixed(1), seconds: ride.seconds, guide: ride.guide };
        if (ride.guide) { // the guide on a bike: rides a leg of any length, never by a jump (four steps of 0.05 s at its top speed)
            if (ride.guideMoved > 30) assert.ok(ride.guide.rode && ride.guide.metres > ride.guideMoved * .5, 'the guide rides a bike while the player rides: ' + JSON.stringify(ride.guide));
            assert.ok(ride.guide.jump <= 4 * .05 * 11.5 + .05, 'the guide never moves by a jump: ' + JSON.stringify(ride.guide));
            if (ride.guide.rode) assert.ok(ride.guide.top <= 11.5 + 1e-6 && ride.guide.speed >= Math.min(2, ride.guide.riderSpeed * .6), 'at about the rider\'s speed: ' + JSON.stringify(ride.guide));
        }
        await dismount(); t = await state(); assert.ok(!t.riding);
        if (ride.guide) { // the rider is off: the guide gets off too and its bike stands there, solid
            const gb = await page.evaluate(() => { step(80); const s = game.spot, b = s.guideBike.state(), G = s.guide; return { ...b, ride: !!G.ride, beside: Math.hypot(G.x - b.x, G.z - b.z) }; });
            assert.equal(gb.mode, 'foot', 'the guide is on foot when the rider is: ' + JSON.stringify(gb)); assert.ok(!gb.ride);
            if (ride.guide.rode) assert.ok(gb.collider || gb.noCollider > 0, 'the bike it left has its collider: ' + JSON.stringify(gb));
            r.scenarios.ridden.guideBike = { collider: gb.collider, beside: +gb.beside.toFixed(2) };
        }
        t = await page.evaluate(() => finishOnFoot());
    } else { await steps(20); t = await state(); r.scenarios.ridden = { lastStop: true }; }
    assert.equal(t.state, 'done', JSON.stringify(t)); assert.match(t.card, /Tour complete/); assert.equal(t.skipped, 0);
    r.scenarios.ridden.end = t.card.slice(0, 40);
    assert.deepEqual(errors, []);
    return r;
}

/** Ride behind the guide with real input until it has arrived at the next stop and spoken (the rider is within 6 m). */
async function rideAlong(page, context) {
    const client = touch ? await context.newCDPSession(page) : null, held = new Set();
    const keys = async (want) => {
        for (const k of [...held]) if (!want.includes(k)) { await page.keyboard.up(k); held.delete(k); }
        for (const k of want) if (!held.has(k)) { await page.keyboard.down(k); held.add(k); }
    };
    // the floating thumbstick: a touch on free canvas in the left half, dragged by (steer, −throttle) stick radii
    let stick = null;
    const thumb = async (throttle, steer) => {
        if (!stick) {
            stick = await page.evaluate(() => { for (let y = innerHeight - 60; y > innerHeight * .45; y -= 20) for (let x = 60; x < innerWidth * .45; x += 20) if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') return { x, y, r: Math.max(46, Math.min(70, Math.min(innerWidth, innerHeight) * 0.11)) }; return null; });
            assert.ok(stick, 'free canvas for the thumbstick');
            await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: stick.x, y: stick.y, id: 1 }] });
        }
        const m = Math.hypot(throttle, steer) || 1, k = Math.min(1, m) / m * .9;
        await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: stick.x + steer * k * stick.r, y: stick.y - throttle * k * stick.r, id: 1 }] });
    };
    const drive = async (throttle, steer) => {
        if (touch) return thumb(throttle, steer);
        await keys([throttle > 0 ? 'w' : throttle < 0 ? 's' : null, steer > 0 ? 'd' : steer < 0 ? 'a' : null].filter(Boolean));
    };
    // the rider keeps to the guide's own track (a straight line to a guide round a corner runs into the corner)
    let v = await page.evaluate(() => rideView()), stuck = 0, back = 0, detour = 0, side = 1, guideMoved = 0, ticks = 0, bestGap = Infinity;
    const trail = [[v.gx, v.gz]], guide = { ticks: 0, metres: 0, top: 0, rider: 0, ahead: 0, jump: 0 };
    for (; ticks < 4000; ticks++) {
        if (v.state !== 'walk' && v.said) break;
        if (v.state === 'blocked' || v.state === 'done' || !v.riding) break;
        // behind the guide while it walks (3 m back), up to the stop once it stands there
        const walking = v.state === 'walk', toGuide = Math.hypot(v.gx - v.x, v.gz - v.z);
        if (Math.hypot(v.gx - trail.at(-1)[0], v.gz - trail.at(-1)[1]) > .6) trail.push([v.gx, v.gz]);
        while (trail.length > 1 && Math.hypot(trail[0][0] - v.x, trail[0][1] - v.z) < 1.6) trail.shift();
        const [gx, gz] = trail[0], dx = gx - v.x, dz = gz - v.z, gap = walking ? toGuide : Math.hypot(v.tx - v.x, v.tz - v.z);
        // (after backing out of a person or a corner: pass it on one side, then the other)
        let err = await page.evaluate(([x, z]) => rideAim(x, z), [gx, gz]) + (detour > 0 ? side * .9 : 0) - v.yaw; err = Math.atan2(Math.sin(err), Math.cos(err));
        if (detour > 0) detour--;
        const steer = Math.abs(err) < .08 ? 0 : err < 0 ? 1 : -1; // (yaw falls when steering right)
        let throttle = gap > (walking ? 3 : 1.5) && Math.abs(err) < .7 ? 1 : 0;
        if (back > 0) { back--; await drive(-1, 0); } // wedged (the dock, a wall, a person): back out
        else {
            if (throttle && Math.abs(v.speed) < .2) stuck++; else stuck = 0;
            if (gap < bestGap - .3) { bestGap = gap; stuck = Math.min(stuck, 4); }
            if (stuck > 5) { stuck = 0; back = 6; detour = 16; side = -side; throttle = 0; }
            await drive(throttle, steer);
        }
        const before = v; v = await page.evaluate(() => { step(4); return rideView(); });
        const moved = Math.hypot(v.gx - before.gx, v.gz - before.gz); guideMoved += moved;
        if (v.gb) { guide.jump = Math.max(guide.jump, moved); if (v.gb.mode === 'ride') { guide.ticks++; guide.metres += moved; guide.top = Math.max(guide.top, v.gb.speed); guide.rider += Math.abs(v.speed); guide.ahead += Math.hypot(v.gx - v.x, v.gz - v.z); } }
    }
    if (touch && stick) await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); else await keys([]);
    await page.evaluate(() => step(2));
    // what stands in the rider's way when the ride did not get there (static world, levels, the walk boundary, people)
    const around = v.state === 'arrive' && v.said ? null : await page.evaluate(async () => {
        const s = game.spot, S = s.spot, c = s.ctl, g = S.ground, { collide } = await import('./src/spots/walker.js'), rows = [];
        for (let dz = -3; dz <= 3; dz += .5) { let row = ''; for (let dx = -3; dx <= 3; dx += .5) { const x = c.x + dx, z = c.z + dz, y = g.groundAt(x, z, c.y + .5);
            row += !dx && !dz ? '@' : !Number.isFinite(y) ? 'N' : Math.abs(y - c.y) > .6 ? 'S' : S.ctx.extras.walkBoundary && !S.ctx.extras.walkBoundary.inside(x, z) ? 'B' : collide(S.colliders, x, z, .45, y + .3) ? 'C' : S.crowd.obstacles(x, z, .6).some((o) => Math.hypot(o.x - x, o.z - z) < .6) ? 'p' : '.'; } rows.push(row); }
        return { rows, people: S.crowd.obstacles(c.x, c.z, 3).map((o) => [+(o.x - c.x).toFixed(1), +(o.z - c.z).toFixed(1), o.ped?.act, +(o.ped?.speed ?? 0).toFixed(1)].join(' ')) };
    });
    const onBike = v.gb && { rode: guide.ticks > 0, seconds: +(guide.ticks * .2).toFixed(1), metres: +guide.metres.toFixed(1), speed: guide.ticks ? +(guide.metres / (guide.ticks * .2)).toFixed(2) : 0, top: +guide.top.toFixed(2),
        riderSpeed: guide.ticks ? +(guide.rider / guide.ticks).toFixed(2) : 0, ahead: guide.ticks ? +(guide.ahead / guide.ticks).toFixed(1) : 0, jump: +guide.jump.toFixed(2), relaxed: v.gb.relaxed, gaveUp: v.gb.gaveUp, noCollider: v.gb.noCollider };
    return { arrived: v.state === 'arrive' && v.said, state: v.state, riding: v.riding, ridden: v.ridden, guideMoved, guide: onBike, seconds: Math.round(ticks * .2), toStop: +Math.hypot(v.tx - v.x, v.tz - v.z).toFixed(1), toGuide: +Math.hypot(v.gx - v.x, v.gz - v.z).toFixed(1), at: [v.x, v.z, v.tx, v.tz, v.gx, v.gz].map((n) => +n.toFixed(1)), trail: trail.length, around };
}
