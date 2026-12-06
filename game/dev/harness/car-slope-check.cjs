#!/usr/bin/env node
// node game/dev/harness/car-slope-check.cjs <repo root> <out dir> [visit] [city] [district]
// Cars lean with the street (spec 13 R13.26). In a visit (default fremont-troll) every parked and every moving car,
// and in a district (default bucharest grozavesti) every moving car, van and taxi on a graded edge and every kerbside
// parked car that leans: the four wheel contact points lie within 3 cm of the surface under them (plus what a warped
// surface makes impossible: the `twist` of car-pose.js) and the car's up axis is within 4° of the ground's normal.
// Simulation facts under software GL (RAF disabled in the district): not a visual or performance acceptance.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(process.argv[2] || '.'), out = path.resolve(process.argv[3] || 'game/dev/harness/report/car-slope');
const visit = process.argv[4] || 'fremont-troll', city = process.argv[5] || 'bucharest', district = process.argv[6] || 'grozavesti';
const WHEEL_M = 0.03, UP_DEG = 4, ONLY = process.env.ONLY || ''; // ONLY=spot | district: one half (while developing)
fs.mkdirSync(out, { recursive: true });
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.gz': 'application/gzip' };
const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname), file = path.resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(file, (error, bytes) => { res.writeHead(error ? 404 : 200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(error ? 'missing' : bytes); });
});
/** runs in the page: wheel points of a posed model against a height function */
const MEASURE = `(m, wb, tr, heightAt, clear) => {
    const e = m.elements, P = (lx, lz) => [e[0] * lx + e[8] * lz + e[12], e[1] * lx + e[9] * lz + e[13], e[2] * lx + e[10] * lz + e[14]];
    const w = [P(-tr / 2, -wb / 2), P(tr / 2, -wb / 2), P(-tr / 2, wb / 2), P(tr / 2, wb / 2)], h = w.map((p) => heightAt(p[0], p[2]));
    if (h.some((v) => v == null || !Number.isFinite(v))) return null;
    const twist = Math.abs(h[0] - h[1] - h[2] + h[3]) / 4, dev = Math.max(...w.map((p, i) => Math.abs(p[1] - clear - h[i])));
    // the ground's normal from the wheel heights (the same four points), against the model's up axis
    const fx = -e[8], fz = -e[10], fl = Math.hypot(fx, fz), rx = e[0], rz = e[2], rl = Math.hypot(rx, rz);
    const a = ((h[0] + h[1]) - (h[2] + h[3])) / (2 * wb), b = ((h[1] + h[3]) - (h[0] + h[2])) / (2 * tr);
    let nx = -a * fx / fl - b * rx / rl, ny = 1, nz = -a * fz / fl - b * rz / rl; const nl = Math.hypot(nx, ny, nz);
    const ul = Math.hypot(e[4], e[5], e[6]), dot = (nx * e[4] + ny * e[5] + nz * e[6]) / nl / ul;
    return { dev, twist, upDeg: Math.acos(Math.min(1, dot)) * 180 / Math.PI, slopeDeg: Math.atan(Math.hypot(a, b)) * 180 / Math.PI, x: e[12], z: e[14] };
}`;
(async () => {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const launch = () => chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    let browser = await launch();
    const base = `http://127.0.0.1:${server.address().port}`, report = { visit, city, district, limits: { wheelM: WHEEL_M, upDeg: UP_DEG } }, failures = [];
    try {
        // ---- the visit
        if (ONLY !== 'district') { const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
            await page.goto(`${base}/game/dev/spots.html?id=${visit}&manual=1&audit=0&ui=0&hud=0&dev=0&ov=day&weather=clear`, { timeout: 300000 });
            await page.waitForFunction(() => window.spotDev?.ready, null, { timeout: 600000 });
            report.spot = await page.evaluate(async ({ MEASURE, WHEEL_M, UP_DEG }) => {
                const measure = eval(MEASURE), D = window.spotDev, S = D.session.spot, G = S.ground, C = (S.ctx?.extras || S).carPoses;
                if (!C) return { error: 'the scene lists no cars (ctx.extras.carPoses)' };
                const rows = [], bad = [], heightAt = (x, z) => G.heightAt(x, z);
                const take = (c, t) => { c.object?.updateMatrixWorld(true); const r = measure(c.object ? c.object.matrixWorld : c.matrix, c.wheelbase, c.track, heightAt, c.clear); if (!r) return; r.kind = c.kind; r.t = t; rows.push(r); if (r.dev > WHEEL_M + r.twist || r.upDeg > UP_DEG) bad.push(r); };
                for (const c of C()) if (c.kind === 'parked') take(c, 0);
                for (let f = 0; f < 900; f++) { D.step(1, 1 / 30); if (f % 6 === 5) for (const c of C()) if (c.kind === 'moving' && c.object.visible) take(c, +(f / 30).toFixed(1)); } // 30 s of driving
                const of = (k) => rows.filter((r) => r.kind === k), max = (a, f) => a.reduce((m, r) => Math.max(m, r[f]), 0);
                return { parked: { cars: of('parked').length, maxWheelM: +max(of('parked'), 'dev').toFixed(4), maxUpDeg: +max(of('parked'), 'upDeg').toFixed(2), maxSlopeDeg: +max(of('parked'), 'slopeDeg').toFixed(2) },
                    moving: { samples: of('moving').length, maxWheelM: +max(of('moving'), 'dev').toFixed(4), maxUpDeg: +max(of('moving'), 'upDeg').toFixed(2), maxSlopeDeg: +max(of('moving'), 'slopeDeg').toFixed(2) }, bad: bad.slice(0, 20), badCount: bad.length };
            }, { MEASURE, WHEEL_M, UP_DEG });
            if (errors.length) failures.push({ type: 'spot-page-error', errors });
            if (report.spot.error) failures.push({ type: 'spot', error: report.spot.error });
            else { if (report.spot.badCount) failures.push({ type: 'spot-car-off-its-ground', count: report.spot.badCount, first: report.spot.bad[0] });
                if (!report.spot.parked.cars || !report.spot.moving.samples) failures.push({ type: 'spot-no-cars' });
                if (Math.max(report.spot.parked.maxSlopeDeg, report.spot.moving.maxSlopeDeg) < 2) failures.push({ type: 'spot-not-hilly' }); }
            await page.close(); await browser.close(); browser = await launch(); } // (the district boots in a browser of its own)
        // ---- the district
        if (ONLY !== 'spot') { const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
            await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
            await page.goto(`${base}/game/`, { waitUntil: 'domcontentloaded', timeout: 300000 });
            await page.waitForFunction(() => window.game, null, { timeout: 600000 });
            report.district = await page.evaluate(async ({ MEASURE, WHEEL_M, UP_DEG, city, district }) => {
                const measure = eval(MEASURE), g = window.game; g.state = 'loading'; g.started = true;
                const { CHAPTERS } = await import('/game/src/cities.js'), { wheelPoints } = await import('/game/src/car-pose.js');
                await g.loadCity(city, { district, start: CHAPTERS.find((c) => c.city === city && c.district === district)?.start });
                const W = g.world, T = g.traffic, rows = [], bad = [], long = { samples: 0, maxWheelM: 0, maxUpDeg: 0 };
                for (let f = 0; f < 600; f++) { T.update(1 / 30); if (f % 10 !== 9) continue;
                    for (const v of T.vehicles) { const e = v.edge; if (!e || e.rail || !v.mesh || e.a.y === undefined || e.b.y === undefined) continue;
                        if (Math.abs(e.b.y - e.a.y) / Math.max(1, e.len) < 0.01) continue; // graded edges only
                        v.mesh.updateMatrixWorld(true); const wp = wheelPoints(v.length, v.width);
                        const r = measure(v.mesh.matrixWorld, wp.wheelbase, wp.track, (x, z) => (e.sourceBridgeGrade?.known ? e.sourceBridgeGrade.heightAtWorld(x, z) + 0.24 : W.roadHeight(x, z, e)), 0); if (!r) continue; // (the edge's own profile under each wheel)
                        r.kind = v.kind; r.t = +(f / 30).toFixed(1);
                        if (v.length > 7) { long.samples++; long.maxWheelM = Math.max(long.maxWheelM, +r.dev.toFixed(3)); long.maxUpDeg = Math.max(long.maxUpDeg, +r.upDeg.toFixed(2)); continue; } // (a bus bridges a change of grade: reported, not asserted)
                        rows.push(r); if (r.dev > WHEEL_M + r.twist || r.upDeg > UP_DEG) bad.push(r); } }
                // kerbside parked cars: the instances that lean
                const parked = { cars: 0, leaning: 0, maxWheelM: 0, maxUpDeg: 0, maxSlopeDeg: 0 }, M = new (g.scene.matrix.constructor)(), pbad = [];
                g.scene.traverse((o) => { if (!o.isInstancedMesh || !o.userData.parkedFleet) return; o.updateMatrixWorld(true);
                    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); parked.cars++; const e = M.elements; if (Math.abs(e[5] - 1) < 1e-7) continue; parked.leaning++;
                        const y0 = e[13], r = measure(M, 2.6, 1.5, (x, z) => { const s = W.surfacesAt(x, z); let best = null; for (const h of s) if (best === null || Math.abs(h - y0) < Math.abs(best - y0)) best = h; return best; }, 0.005); if (!r) continue;
                        parked.maxWheelM = Math.max(parked.maxWheelM, r.dev); parked.maxUpDeg = Math.max(parked.maxUpDeg, r.upDeg); parked.maxSlopeDeg = Math.max(parked.maxSlopeDeg, r.slopeDeg);
                        if (r.dev > WHEEL_M + r.twist || r.upDeg > UP_DEG) pbad.push(r); } });
                const max = (f) => rows.reduce((m, r) => Math.max(m, r[f]), 0);
                return { moving: { samples: rows.length, maxWheelM: +max('dev').toFixed(4), maxUpDeg: +max('upDeg').toFixed(2), maxSlopeDeg: +max('slopeDeg').toFixed(2) }, longVehicles: long, parked, bad: bad.slice(0, 20), badCount: bad.length, parkedBad: pbad.slice(0, 20), parkedBadCount: pbad.length };
            }, { MEASURE, WHEEL_M, UP_DEG, city, district });
            if (errors.length) failures.push({ type: 'district-page-error', errors });
            if (report.district.badCount) failures.push({ type: 'district-car-off-its-road', count: report.district.badCount, first: report.district.bad[0] });
            if (report.district.parkedBadCount) failures.push({ type: 'district-parked-car-off-its-sidewalk', count: report.district.parkedBadCount, first: report.district.parkedBad[0] });
            if (!report.district.moving.samples) failures.push({ type: 'district-no-car-on-a-grade' });
            await page.close(); }
    } finally { await browser.close(); server.close(); }
    report.failures = failures; report.pass = !failures.length;
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
    console.log(JSON.stringify({ pass: report.pass, spot: report.spot && { parked: report.spot.parked, moving: report.spot.moving }, district: report.district && { moving: report.district.moving, parked: report.district.parked }, failures }, null, 1));
    process.exit(report.pass ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
