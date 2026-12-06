// The skaters on the Cișmigiu rink (winter), ten minutes of them at noon and at 21:00, in the visit itself: nobody
// closer to anybody than their radii (the couple skating hand in hand counts as one), nobody closer than that to a
// visitor standing still on the ice, everybody shown in the crowd's skating pose (never a walking step on ice), nobody
// stalled, nobody off the ice, no jump of position; and by night the rink is lit: the ice under the masts is far
// lighter than the lake beside it.
//   node game/dev/harness/rink-skaters-check.cjs [--out=<dir>] [--minutes=10] [--hours=12,21]
// Serves the repo itself; exit code 1 on a finding. Pictures from above (every two minutes) and across the ice go to <out>.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require('playwright');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const root = path.resolve(__dirname, '../../..'), out = arg('out', '/tmp/rink-skaters-check'), MINUTES = +arg('minutes', 10), HOURS = arg('hours', '12,21').split(',').map(Number);
const DT = 1 / 30, STALL_S = 10, OVERLAP_M = 0.02, MAX_STEP_M = 8.5 * DT + 0.02, NIGHT_ICE_MIN = 60, NIGHT_ICE_OVER_LAKE = 2.5;
fs.mkdirSync(out, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.gz': 'application/gzip', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(root)) { res.writeHead(403).end(); return; }
    fs.readFile(f, (e, b) => { if (e) { res.writeHead(404).end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});

/** a picture of the page; page.screenshot can hang on a loaded machine: retried, then the canvas alone */
async function picture(page, file) {
    for (let i = 0; i < 3; i++) { try { await page.screenshot({ path: file, timeout: 45000 }); return; } catch (e) { if (!/Timeout/.test(e.message)) throw e; } }
    const d = await page.evaluate(() => { window.spotDev.step(1, 0); return window.spotDev.r3d.renderer.domElement.toDataURL('image/png'); }); fs.writeFileSync(file, Buffer.from(d.split(',')[1], 'base64'));
}
/** in the page: run the rink `seconds` on and report what went wrong; `stand`: somebody standing on that lane's line */
function run({ seconds, DT, STALL_S, OVERLAP_M, MAX_STEP_M, stand }) {
    const { session, step } = window.spotDev, rink = session.spot.ctx.extras.skating, sim = rink.sim, peds = rink.skaters.peds;
    if (stand != null) { const lane = stand === 0 ? sim.rail : sim.lanes.get(stand) || [...sim.lanes.values()][1], p = lane.at(lane.L * 0.37); rink.standOn({ x: p.x, z: p.z }); } else rink.standOn(null);
    const prev = peds.map((p) => ({ x: p.x, z: p.z })), rec = { min: Infinity, pair: null, at: 0, overlaps: 0, walking: {}, stalls: {}, off: 0, jumps: 0, styles: {}, laps: sim.units.map(() => 0) };
    const ang = sim.units.map((u) => Math.atan2(u.z - sim.centre[1], u.x - sim.centre[0]));
    for (let t = 0; t < seconds; t += DT) {
        rink.step(DT);
        const c = rink.check(); if (c.m < rec.min) { rec.min = c.m; rec.pair = c.pair; rec.at = +t.toFixed(1); } if (c.m < -OVERLAP_M) rec.overlaps++;
        c.shown.forEach((pose, i) => { if (pose !== 'skate') rec.walking[i] = pose; });
        c.slow.forEach((s, i) => { if (s > STALL_S) rec.stalls[i] = sim.units[i].role; });
        sim.units.forEach((u, i) => { const a = Math.atan2(u.z - sim.centre[1], u.x - sim.centre[0]); let d = a - ang[i]; d = Math.atan2(Math.sin(d), Math.cos(d)); ang[i] = a; rec.laps[i] -= d / (Math.PI * 2); });
        peds.forEach((p, i) => { if (sim.boards(p.x, p.z) < 0.2) rec.off++; if (Math.hypot(p.x - prev[i].x, p.z - prev[i].z) > MAX_STEP_M) rec.jumps++; prev[i].x = p.x; prev[i].z = p.z; rec.styles[p.skate.style] = 1; });
    }
    rink.standOn(null); step(1, 0);
    rec.laps = rec.laps.map((l) => +l.toFixed(2)); rec.roles = sim.units.map((u) => u.role); rec.styles = Object.keys(rec.styles).map(Number); rec.min = +rec.min.toFixed(3);
    return rec;
}
/** in the page: the mean light (0-255) of the ice under the masts' pools and of the lake outside the boards, from above */
function light() {
    const { session, setCam, step, r3d, camera } = window.spotDev, S = session.spot, rink = S.ctx.extras.skating, c = rink.sim.centre, iceY = S.ctx.extras.lakeShore.level + 0.07;
    setCam(c[0], iceY + 62, c[1], 0, -89.9, 50); step(3, 1 / 30);
    const cv = document.createElement('canvas'), W = cv.width = 320, H = cv.height = 180, k = cv.getContext('2d', { willReadFrequently: true }); k.drawImage(r3d.renderer.domElement, 0, 0, W, H);
    const d = k.getImageData(0, 0, W, H).data, v = new window.spotDev.THREE.Vector3(), at = (x, z) => { v.set(x, iceY, z).project(camera); const px = Math.round((v.x * 0.5 + 0.5) * W), py = Math.round((-v.y * 0.5 + 0.5) * H); if (px < 0 || py < 0 || px >= W || py >= H) return null; const i = (py * W + px) * 4; return 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; };
    const mean = (pts) => { const l = pts.map(([x, z]) => at(x, z)).filter((q) => q != null); return l.length ? +(l.reduce((a, q) => a + q, 0) / l.length).toFixed(1) : null; };
    const ice = [], lake = []; for (const m of rink.masts) { for (const r of [4, 8, 12]) ice.push([m.x - m.ox * r, m.z - m.oz * r]); for (const r of [4, 7, 11]) { const x = m.x + m.ox * r, z = m.z + m.oz * r; if (S.ground.heightAt(x, z) < iceY - 0.3) lake.push([x, z]); } }   // (the lake: open water beyond the masts' pools)
    const res = { ice: mean(ice), centre: mean([[c[0], c[1]]]), lake: mean(lake), lakeSamples: lake.length };
    camera.fov = 72; camera.updateProjectionMatrix();
    return res;
}

(async () => {
    await new Promise((r) => server.listen(0, r));
    const base = `http://127.0.0.1:${server.address().port}/game/dev/spots.html`;
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const result = { minutes: MINUTES, runs: [], findings: [] };
    try {
        const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); page.setDefaultTimeout(300000);
        const errors = []; page.on('pageerror', (e) => errors.push(e.message));
        await page.route(/api\.open-meteo\.com/, (r) => r.fulfill({ json: { error: true } }));
        for (const hour of HOURS) {
            await page.goto(`${base}?id=cismigiu&season=winter&hour=${hour}&weather=clear&manual=1&audit=0&ui=0&dev=0`);
            await page.waitForFunction(() => window.spotDev?.ready);
            await page.evaluate(() => window.spotDev.step(60, 1 / 30));
            const rec = { hour, phase: await page.evaluate(() => window.spotDev.r3d.phase), parts: [] }, find = (kind, o) => result.findings.push({ hour, kind, ...o });
            const shot = async (name) => { await page.evaluate(() => { const { session, setCam, step, camera } = window.spotDev, S = session.spot, c = S.ctx.extras.skating.sim.centre; setCam(c[0], S.ctx.extras.lakeShore.level + 62, c[1], 0, -89.9, 50); step(2, 1 / 30); camera.fov = 72; camera.updateProjectionMatrix(); }); await picture(page, path.join(out, `${name}.png`)); };
            // the ten minutes, two at a time (a picture from above between them), then two minutes round somebody standing on each kind of lane
            const parts = [...Array.from({ length: Math.max(1, Math.round(MINUTES / 2)) }, (_, i) => ({ name: `min-${String((i + 1) * 2).padStart(2, '0')}`, seconds: Math.min(120, MINUTES * 60), stand: null })), { name: 'visitor-at-rail', seconds: 120, stand: 0 }, { name: 'visitor-on-lane', seconds: 120, stand: 0.7 }];
            for (const part of parts) {
                const r = await page.evaluate(run, { seconds: part.seconds, DT, STALL_S, OVERLAP_M, MAX_STEP_M, stand: part.stand }); rec.parts.push({ ...part, ...r });
                if (r.overlaps) find('overlap', { part: part.name, pair: r.pair, by: -r.min, at: r.at, frames: r.overlaps });
                for (const [i, pose] of Object.entries(r.walking)) find('notSkating', { part: part.name, skater: +i, pose });
                for (const [i, role] of Object.entries(r.stalls)) find('stalled', { part: part.name, unit: +i, role });
                if (r.off) find('offTheIce', { part: part.name, frames: r.off });
                if (r.jumps) find('jump', { part: part.name, frames: r.jumps });
                await shot(`above-${hour}h-${part.name}`);
            }
            const laps = rec.parts.filter((p) => p.stand == null).reduce((a, p) => a.map((l, i) => l + p.laps[i]), rec.parts[0].laps.map(() => 0));
            rec.laps = laps.map((l) => +l.toFixed(1)); rec.roles = rec.parts[0].roles;
            laps.forEach((l, i) => { if (l < (rec.roles[i] === 'beginner' ? 0.08 : 0.25) * MINUTES) find('fewLaps', { unit: i, role: rec.roles[i], laps: +l.toFixed(2) }); });
            rec.light = await page.evaluate(light);
            if (rec.phase === 'night' && !(rec.light.ice >= NIGHT_ICE_MIN && rec.light.centre >= NIGHT_ICE_MIN && rec.light.lake != null && rec.light.ice >= NIGHT_ICE_OVER_LAKE * Math.max(rec.light.lake, 4))) find('darkIce', rec.light);
            // across the ice at a skater's eye, for the record
            await page.evaluate(() => { const { session, setCam, step } = window.spotDev, S = session.spot, rink = S.ctx.extras.skating, e = rink.entry; setCam(e.x, S.ctx.extras.lakeShore.level + 0.07 + 1.62, e.z, Math.atan2(Math.sin(e.yaw), -Math.cos(e.yaw)) * 180 / Math.PI, -6); step(2, 1 / 30); });
            await picture(page, path.join(out, `eye-${hour}h.png`));
            result.runs.push(rec);
        }
        for (const e of errors) result.findings.push({ kind: 'pageError', message: e });
    } finally { await browser.close(); server.close(); }
    fs.writeFileSync(path.join(out, 'rink-skaters-check.json'), JSON.stringify(result, null, 1));
    for (const r of result.runs) console.log(`${r.hour}h (${r.phase}): least clearance ${Math.min(...r.parts.map((p) => p.min))} m, laps ${r.roles.map((role, i) => `${role} ${r.laps[i]}`).join(', ')}; light ice ${r.light.ice} centre ${r.light.centre} lake ${r.light.lake}`);
    console.log(result.findings.length ? `${result.findings.length} finding(s): ${JSON.stringify(result.findings.slice(0, 8))}` : 'rink skaters: no findings');
    process.exit(result.findings.length ? 1 : 0);
})();
