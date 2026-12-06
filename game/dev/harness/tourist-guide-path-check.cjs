// The guiding path of the tourist visits (spec 15 R15.10; game/src/spots/guide-path.js): for every place a visit can
// mark (each entry of the map's list, every map pin, each stop of the guided tour) the route from the arrival point is
//   1. tested point by point against the player's own body (OnFootController.collide at its 0.3 m radius, ground
//      steps, water, the visit's edge), independently of the planner's clearance, and
//   2. walked with the real walker (the harness only turns it toward the line 1.2 m ahead and holds "forward"): it has
//      to arrive, and 6 s without progress along the route is a failure (held by a person, it steps aside as a player would).
// A place without a route passes only when the UI says so (the card and the chip) and nothing is drawn on the ground.
// With a bike stand in the visit, the route is also planned and followed from the saddle (real W / A / D keys).
// The line and the beacon may add at most two draw calls to the frame.
//
//   node game/dev/harness/tourist-guide-path-check.cjs [--spots=old-town-lipscani,cismigiu | --spots=all] [--hours=12,23]
//        [--kinds=activity,bike,hero,postcard,plaque] [--only=<part of a place's name>] [--out=<dir>]
//
// Without --spots: the menu visits (MENU_ORDER). Serves the repo itself. Writes <out>/results.json and, per visit and
// hour, <out>/<visit>-<hour>-routes.png: every planned route drawn over the visit's colliders from above (a route
// through a wall shows there) and, for a walk that did not arrive, <visit>-<hour>-held-<n>.png from the walker's eye
// where it stopped. Exit code 1 on a route that leaves walkable ground, a walk that does not arrive, a
// place without a route that the UI does not report, or a draw-call budget overrun.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require('playwright');
const arg = (k, d) => { const a = process.argv.find((q) => q === `--${k}` || q.startsWith(`--${k}=`)); return a ? (a.includes('=') ? a.slice(k.length + 3) : true) : d; };
const root = path.resolve(arg('root', path.join(__dirname, '../../..'))), out = path.resolve(arg('out', '/tmp/tourist-guide-path'));
const HOURS = String(arg('hours', '12,23')).split(',').map(Number), KINDS = String(arg('kinds', 'activity,bike,hero,postcard,plaque')).split(','), ONLY = String(arg('only', '') || '').toLowerCase();
fs.mkdirSync(out, { recursive: true });

const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.gz': 'application/gzip', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(req.url.split('?')[0])) + (req.url.split('?')[0].endsWith('/') ? 'index.html' : '');
    if (!f.startsWith(root)) { res.writeHead(403).end(); return; }
    fs.readFile(f, (e, b) => { if (e) { res.writeHead(404).end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});

/** in the page: the tools of the check */
async function install() {
    const s = spotDev.session, S = s.spot, G = s.guidePath, c = s.ctl, g = S.ground, ex = S.ctx.extras;
    const W = window.__guide = { routes: [] }, DT = 1 / 30;
    const frame = () => s.update(DT);
    // the walker's own static collision, on a stand-in body
    const probe = Object.create(Object.getPrototypeOf(c)); Object.assign(probe, { colliders: S.colliders, obstacles: null, traffic: null, jumpY: 0, t: 0, heading: 0, pitch: 0 });
    const pushed = (x, z, y) => { probe.x = x; probe.z = z; probe.y = y; probe.collide?.(); return Math.hypot(probe.x - x, probe.z - z); };
    const home = { ...S.spawn };
    W.home = () => { s.clearWaypoint(); if (s.tour) s.endTour(); ex.participation?.cancel('leave'); c.auto = null; c.enter(home.x, home.z, home.heading, home.y); s.input?.flush?.(); for (let i = 0; i < 3; i++) frame(); };
    W.plan = () => { let n = 0; while (G.state === 'planning' && n++ < 4000) frame(); return n; };
    W.ui = () => ({ card: document.querySelector('#spot-ui .sp-waypoint')?.textContent || '', chip: document.querySelector('#spot-ui .sp-guide')?.textContent || '', chipShown: getComputedStyle(document.querySelector('#spot-ui .sp-guide')).display !== 'none', ribbon: G.ribbon.visible, beacon: G.beacon.visible });
    const points = () => Array.from({ length: G.track.n }, (_, i) => [G.track.x[i], G.track.z[i]]);
    /** every 0.2 m of the line: ground under the feet, no step the walker cannot take, dry, inside the visit, clear of every collider */
    W.ground = () => {
        const T = G.track, q = [0, 0], bad = []; let y = c.y, first = true;
        for (let d = 0; d <= T.length; d += 0.2) {
            T.pointAt(d, q); const h = g.groundAt(q[0], q[1], y + 0.6);
            let why = null;
            if (!Number.isFinite(h)) why = 'no ground'; else if (!first && Math.abs(h - y) > 0.7) why = `step ${(h - y).toFixed(2)} m`;
            else if (g.waterY != null && h < g.waterY) why = 'water'; else if (ex.walkBoundary && !ex.walkBoundary.inside(q[0], q[1])) why = 'outside the visit';
            else if (d > 1.4 && pushed(q[0], q[1], h) > 0.02) why = 'inside a collider'; // (the first steps are the player's own place, wherever that is)
            if (Number.isFinite(h)) y = h; first = false;
            if (why && bad.length < 6) bad.push({ at: +d.toFixed(1), x: +q[0].toFixed(2), z: +q[1].toFixed(2), why });
        }
        return bad;
    };
    /** the real walker along the line: it faces the line 1.2 m ahead and walks; held by somebody for 0.7 s it steps
     *  aside as a player would. No progress along the route for 6 s is a failure. */
    W.walk = () => {
        const T0 = G.track.length, limit = Math.ceil((T0 / 4.6 * 2.5 + 30) / DT), q = [0, 0]; let held = 0, worst = 0, off = 0, replans = 0, track = G.track.at[1], n = 0, best = Infinity, since = 0, side = 0, sideFor = 0;
        for (; n < limit && G.state !== 'arrived' && G.state !== 'none'; n++) {
            if (G.shown) { G.track.pointAt(G.track.s + 1.2, q); c.auto = { fwd: 1, side: sideFor > 0 ? side : 0, run: true, heading: Math.atan2(-(q[0] - c.x), -(q[1] - c.z)) }; off = Math.max(off, G.track.off); }
            const x = c.x, z = c.z; frame(); sideFor -= DT;
            held = Math.hypot(c.x - x, c.z - z) < 0.01 ? held + DT : 0; worst = Math.max(worst, held);
            if (held > 0.7 && sideFor <= 0) { side = side > 0 ? -1 : 1; sideFor = 0.8; }
            if (G.track.at[1] !== track) { track = G.track.at[1]; replans++; best = Infinity; }
            if (G.remaining < best - 0.5) { best = G.remaining; since = 0; } else since += DT;
            if (since > 6) break;
        }
        c.auto = null; frame();
        return { arrived: G.state === 'arrived', state: G.state, seconds: +(n * DT).toFixed(1), heldFor: +worst.toFixed(1), replans, off: +off.toFixed(2), at: [+c.x.toFixed(1), +c.z.toFixed(1)] };
    };
    W.route = (label, kind) => {
        const row = { label, kind, state: G.state, length: +G.track.length.toFixed(1), corners: G.track.n, ...(G.state === 'none' ? { reason: G.reason } : {}) };
        if (G.state === 'routed') { W.routes.push({ label, kind, pts: points() }); row.ground = W.ground(); }
        return row;
    };
    W.objectives = (kinds) => s.objectives().filter((o) => kinds.includes(o.kind)).map((o, i) => ({ i, kind: o.kind, label: o.full || o.label, when: o.when || '', x: o.x, z: o.z }));
    W.pick = (kinds, i) => { W.home(); const o = s.objectives().filter((q) => kinds.includes(q.kind))[i]; s.setWaypoint(o); const frames = W.plan(); frame(); return { ...W.route(o.full || o.label, o.kind), frames, when: o.when || '', straight: +Math.hypot(o.x - c.x, o.z - c.z).toFixed(0), ui: W.ui() }; };
    /** the guided tour: the line leads to each stop in turn */
    W.tour = () => {
        W.home(); if (!s.guide || !s.startTour()) return null;
        const rows = [];
        for (let k = 0; k < 8 && s.tour && s.tour.state !== 'done'; k++) {
            const st = s.tour.stops[s.tour.i]; frame(); W.plan(); frame();
            const row = { ...W.route(st.label, 'tour:' + st.kind), leadsToStop: G.goal === st, colour: G.kind };
            if (G.state === 'routed') row.walk = W.walk(); else if (G.state === 'arrived') row.walk = { arrived: true, seconds: 0, heldFor: 0, replans: 0, off: 0 };
            rows.push(row);
            for (let n = 0; n < 3000 && s.tour?.state === 'walk'; n++) frame(); // the guide comes up
            if (st.kind === 'bike' || s.tour?.state !== 'arrive') s.skipTourStop(); else s.completeTourActivity(st);
            frame();
        }
        const left = { goal: !!G.goal, ribbon: G.ribbon.visible, beacon: G.beacon.visible };
        s.endTour(); frame();
        return { rows, afterTour: left };
    };
    /** on the rented bike: the route is planned for the bike and followed with W / A / D */
    W.ride = (kinds) => {
        W.home(); const rental = ex.bikeRental; if (!rental) return null;
        const stand = S.interactables.find((it) => it.kind === 'bike' && !it.noTour && Math.abs(it.x) < 1e6); if (!stand) return null;
        // the furthest listed place within 250 m of the stand
        const list = s.objectives().filter((o) => kinds.includes(o.kind) && o.kind !== 'bike' && (o.when || 'now') === 'now').map((o) => ({ o, d: Math.hypot(o.x - stand.x, o.z - stand.z) })).filter((q) => q.d > 25 && q.d < 250).sort((a, b) => b.d - a.d);
        if (!list.length) return { skipped: 'no listed place between 25 m and 250 m of the stand' };
        c.enter(stand.x, stand.z, c.heading); frame(); stand.use(s, stand); frame();
        if (!s.riding) return { error: 'the bike was not rented' };
        s.setWaypoint(list[0].o); W.plan(); frame();
        const row = { ...W.route(list[0].o.full || list[0].o.label, 'ride'), plannedForBike: G.riding === true, chipShown: W.ui().chipShown };
        if (G.state === 'routed') {
            const keys = s.input.keys, q = [0, 0], limit = Math.ceil((G.track.length / 4 * 3 + 30) / DT); let held = 0, worst = 0, n = 0, replans = 0, track = G.track.at[1];
            for (; n < limit && G.state !== 'arrived' && G.state !== 'none' && s.riding; n++) {
                if (G.shown) {
                    G.track.pointAt(G.track.s + 3, q); let turn = Math.atan2(-(q[0] - c.x), -(q[1] - c.z)) - c.heading; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
                    keys.delete('KeyA'); keys.delete('KeyD'); if (turn > 0.06) keys.add('KeyA'); else if (turn < -0.06) keys.add('KeyD');
                    if (Math.abs(turn) < 1.2) { keys.add('KeyW'); keys.delete('KeyS'); } else { keys.delete('KeyW'); }
                }
                const x = c.x, z = c.z; frame(); held = Math.hypot(c.x - x, c.z - z) < 0.004 ? held + DT : 0; worst = Math.max(worst, held);
                if (G.track.at[1] !== track) { track = G.track.at[1]; replans++; }
                if (held > 6) break;
            }
            for (const k of ['KeyW', 'KeyA', 'KeyD', 'KeyS']) keys.delete(k);
            row.walk = { arrived: G.state === 'arrived', state: G.state, seconds: +(n * DT).toFixed(1), heldFor: +worst.toFixed(1), replans, riding: !!s.riding, at: [+c.x.toFixed(1), +c.z.toFixed(1)] };
        }
        ex.participation?.cancel('leave'); frame(); s.clearWaypoint(); frame();
        return row;
    };
    /** draw calls and triangles the line and the beacon add to a frame */
    W.budget = (kinds) => {
        W.home(); const o = s.objectives().filter((q) => kinds.includes(q.kind)).sort((a, b) => Math.hypot(b.x - c.x, b.z - c.z) - Math.hypot(a.x - c.x, a.z - c.z)).find((q) => { s.setWaypoint(q); W.plan(); return G.state === 'routed'; });
        if (!o) return null;
        const info = spotDev.r3d.renderer.info, render = () => { info.reset?.(); spotDev.r3d.renderer.render(S.scene, spotDev.camera); return { calls: info.render.calls, triangles: info.render.triangles }; };
        frame(); const on = render(); G.ribbon.visible = G.beacon.visible = false; const off = render(); frame();
        const frameStats = spotDev.step(2); s.clearWaypoint();
        return { calls: on.calls - off.calls, triangles: on.triangles - off.triangles, frame: { drawCalls: frameStats.drawCalls, triangles: frameStats.triangles } };
    };
    /** every route over the colliders, from above */
    W.picture = () => {
        const pts = W.routes.flatMap((r) => r.pts); if (!pts.length) return null;
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
        x0 -= 15; z0 -= 15; x1 += 15; z1 += 15; const k = Math.min(12, 2600 / Math.max(x1 - x0, z1 - z0)), cv = document.createElement('canvas'); cv.width = Math.ceil((x1 - x0) * k); cv.height = Math.ceil((z1 - z0) * k);
        const X = cv.getContext('2d'), P = (x, z) => [(x - x0) * k, (z - z0) * k];
        X.fillStyle = '#e9e6df'; X.fillRect(0, 0, cv.width, cv.height);
        const b = ex.terrainBox, img = s.map?.img; if (img && b) { const [u, v] = P(b.x0, b.z0); X.globalAlpha = 0.55; X.drawImage(img, u, v, (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); X.globalAlpha = 1; }
        X.lineWidth = 1; X.strokeStyle = '#3b1010'; X.fillStyle = 'rgba(120,30,30,.55)';
        for (const col of S.colliders) {
            if (col.x < x0 - 60 || col.x > x1 + 60 || col.z < z0 - 60 || col.z > z1 + 60 || col.crowdOnly) continue;
            X.beginPath();
            if (col.wall) { X.moveTo(...P(col.ax, col.az)); X.lineTo(...P(col.bx, col.bz)); X.lineWidth = 2; X.stroke(); X.lineWidth = 1; continue; }
            if (col.poly) { col.poly.forEach(([x, z], i) => (i ? X.lineTo(...P(x, z)) : X.moveTo(...P(x, z)))); X.closePath(); }
            else if (col.prop && col.hw === col.r) { const [u, v] = P(col.x, col.z); X.arc(u, v, col.r * k, 0, 7); }
            else { const a = col.angle || 0, cs = Math.cos(a), sn = Math.sin(a); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j], n) => { const lx = i * col.hw, lz = j * col.hd, p = P(col.x + lx * cs + lz * sn, col.z - lx * sn + lz * cs); if (n) X.lineTo(...p); else X.moveTo(...p); }); X.closePath(); }
            X.fill(); X.stroke();
        }
        if (ex.walkBoundary && ex.walkRegions) { X.strokeStyle = '#b8860b'; X.setLineDash([6, 4]); for (const poly of ex.walkRegions()) { X.beginPath(); poly.forEach(([x, z], i) => (i ? X.lineTo(...P(x, z)) : X.moveTo(...P(x, z)))); X.closePath(); X.stroke(); } X.setLineDash([]); }
        const hues = ['#0b6bcb', '#c2410c', '#15803d', '#7e22ce', '#be123c', '#0f766e', '#a16207', '#1d4ed8', '#4d7c0f', '#9d174d'];
        X.font = '600 13px system-ui'; X.lineJoin = 'round';
        W.routes.forEach((r, n) => { const hue = r.kind === 'ride' ? '#111' : hues[n % hues.length]; X.strokeStyle = hue; X.lineWidth = Math.max(2, 0.6 * k); X.setLineDash(r.kind.startsWith('tour') ? [8, 5] : r.kind === 'ride' ? [3, 4] : []); X.beginPath(); r.pts.forEach(([x, z], i) => (i ? X.lineTo(...P(x, z)) : X.moveTo(...P(x, z)))); X.stroke(); X.setLineDash([]);
            const [u, v] = P(...r.pts.at(-1)); X.fillStyle = hue; X.beginPath(); X.arc(u, v, 5, 0, 7); X.fill(); const t = `${n + 1} ${r.label.slice(0, 34)}`; X.fillStyle = 'rgba(255,255,255,.85)'; X.fillRect(u + 7, v - 9, X.measureText(t).width + 6, 17); X.fillStyle = hue; X.fillText(t, u + 10, v + 4); });
        const [u, v] = P(home.x, home.z); X.fillStyle = '#111'; X.beginPath(); X.arc(u, v, 6, 0, 7); X.fill(); X.fillText('arrival', u + 9, v + 4);
        return cv.toDataURL('image/png');
    };
    return true;
}

(async () => {
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const results = { hours: HOURS, visits: {} }, failures = [];
    try {
        let spots = String(arg('spots', '') || '').split(',').filter(Boolean);
        if (!spots.length || spots[0] === 'all') {
            const av = await import('file://' + path.join(root, 'game/src/spot-availability.js'));
            spots = spots[0] === 'all' ? [...new Set([...av.MENU_ORDER, ...av.MENU_AVAILABLE])] : av.MENU_ORDER;
        }
        for (const id of spots) for (const hour of HOURS) {
            const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage(), errors = [], key = `${id}@${hour}`;
            page.setDefaultTimeout(600000);
            page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (/\[spots\] map\/tour/.test(m.text())) errors.push(m.text()); });
            await context.route(/api\.open-meteo\.com/, (route) => route.fulfill({ json: { error: true } }));
            const fail = (what, detail) => { failures.push({ visit: key, what, ...detail }); };
            try {
                await page.goto(`http://127.0.0.1:${port}/game/dev/spots.html?id=${id}&manual=1&audit=0&dev=0&q=low&hour=${hour}&season=summer&weather=clear`);
                await page.waitForFunction(() => window.spotDev?.ready);
                await page.evaluate(install);
                const list = await page.evaluate((kinds) => window.__guide.objectives(kinds), KINDS), rows = [];
                let held = 0;
                for (const o of list) {
                    if (ONLY && !o.label.toLowerCase().includes(ONLY)) continue;
                    const row = await page.evaluate(([kinds, i]) => window.__guide.pick(kinds, i), [KINDS, o.i]);
                    if (row.state === 'routed') {
                        row.walk = await page.evaluate(() => window.__guide.walk());
                        if (row.ground.length) fail('route leaves walkable ground', { label: row.label, where: row.ground });
                        if (!row.walk.arrived) { fail('the walker did not arrive', { label: row.label, walk: row.walk }); await page.evaluate(() => spotDev.step(2)); await page.screenshot({ path: path.join(out, `${id}-${hour}-held-${++held}.png`) }); }
                        if (!row.ui.ribbon || !row.ui.beacon) fail('route without its line or beacon', { label: row.label });
                    } else if (row.state === 'none') {
                        if (row.ui.ribbon || !/no walking route|too far|nothing to stand/i.test(row.ui.card) || !/no walking route/i.test(row.ui.chip)) fail('no route and the UI does not say so', { label: row.label, ui: row.ui });
                    } else if (row.state !== 'arrived') fail('route never settled', { label: row.label, state: row.state });
                    rows.push(row);
                    console.log(key, row.kind, JSON.stringify(row.label), row.state, row.state === 'routed' ? `${row.length} m, walk ${row.walk.arrived ? 'arrived' : 'FAILED ' + JSON.stringify(row.walk)} in ${row.walk.seconds} s (held ${row.walk.heldFor} s, replans ${row.walk.replans})${row.ground.length ? ' GROUND ' + JSON.stringify(row.ground) : ''}` : row.reason || '');
                }
                const tour = ONLY ? null : await page.evaluate(() => window.__guide.tour());
                for (const row of tour?.rows || []) {
                    if (!row.leadsToStop) fail('the tour line does not lead to the current stop', { label: row.label });
                    if (row.state === 'routed' && row.ground.length) fail('route leaves walkable ground', { label: 'tour: ' + row.label, where: row.ground });
                    if (row.walk && !row.walk.arrived) fail('the walker did not arrive', { label: 'tour: ' + row.label, walk: row.walk });
                    console.log(key, row.kind, JSON.stringify(row.label), row.state, row.walk ? `${row.length} m, walk ${row.walk.arrived ? 'arrived' : 'FAILED'} in ${row.walk.seconds} s` : row.reason || '');
                }
                if (tour && (tour.afterTour.ribbon || tour.afterTour.goal)) fail('a line is left after the tour', tour.afterTour);
                const ride = ONLY ? null : await page.evaluate((kinds) => window.__guide.ride(kinds), KINDS);
                if (ride && !ride.skipped) {
                    if (ride.error) fail(ride.error, {});
                    else {
                        if (!ride.plannedForBike) fail('the route was not planned for the bike', { label: ride.label });
                        if (ride.state === 'routed' && ride.ground.length) fail('route leaves walkable ground', { label: 'ride: ' + ride.label, where: ride.ground });
                        if (ride.walk && !ride.walk.arrived) fail('the rider did not arrive', { label: ride.label, walk: ride.walk });
                        if (!ride.chipShown) fail('no distance chip while riding', { label: ride.label });
                    }
                    console.log(key, 'ride', JSON.stringify(ride.label || ''), ride.state || ride.error, ride.walk ? `${ride.length} m, ride ${ride.walk.arrived ? 'arrived' : 'FAILED'} in ${ride.walk.seconds} s` : '');
                }
                const budget = await page.evaluate((kinds) => window.__guide.budget(kinds), KINDS);
                if (budget && budget.calls > 2) fail('the line and beacon add more than two draw calls', budget);
                if (budget && (budget.frame.triangles > 1.5e6 || budget.frame.drawCalls > 400)) fail('frame budget', budget);
                const picture = await page.evaluate(() => window.__guide.picture());
                if (picture) fs.writeFileSync(path.join(out, `${id}-${hour}-routes.png`), Buffer.from(picture.split(',')[1], 'base64'));
                if (errors.length) fail('page errors', { errors: errors.slice(0, 5) });
                results.visits[key] = { rows, tour, ride, budget, errors };
                console.log(key, 'budget', JSON.stringify(budget));
            } catch (e) { fail('check crashed', { error: String(e?.stack || e).slice(0, 600) }); }
            await context.close();
        }
    } finally { await browser.close(); server.close(); }
    results.failures = failures;
    fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2));
    for (const f of failures) console.log('FAIL', JSON.stringify(f));
    console.log(JSON.stringify({ visits: Object.keys(results.visits).length, failures: failures.length, out }));
    if (failures.length) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 1; });
