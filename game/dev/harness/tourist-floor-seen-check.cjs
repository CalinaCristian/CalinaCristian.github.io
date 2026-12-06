// Raised walkable floors of the tourist visits (upper storeys, decks, galleries, stairs): each is drawn where the walker
// stands, and a see-through one (a glass floor) still shows in the picture by day and by night. A glass floor that
// vanishes leaves the player, the furniture and the people on it hanging above whatever is under it.
//   node game/dev/harness/tourist-floor-seen-check.cjs [--spots=space-needle,pike-place | --spots=all] [--out=<dir>]
// Without --spots: the menu visits (MENU_ORDER).
// Serves the repo itself; exit code 1 on a finding. Pictures of every glass-floor view go to <out>.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const { chromium } = require('playwright');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const root = path.resolve(__dirname, '../../..'), out = arg('out', '/tmp/tourist-floor-seen');
const MIN_SEEN = 7;       // light (luminance, 0-255) the glass adds to the standing look-down picture (seen())
const FLOOR_BAND = 0.25;  // a drawn floor counts within this of the walk surface (a stair's tread against its nominal rise)
fs.mkdirSync(out, { recursive: true });

const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.gz': 'application/gzip', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(root)) { res.writeHead(403).end(); return; }
    fs.readFile(f, (e, b) => { if (e) { res.writeHead(404).end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});

/** in the page: the raised walk surfaces, the floor drawn under each sample, the see-through ones */
async function survey({ FLOOR_BAND }) {
    const { session, THREE } = window.spotDev, S = session.spot, G = S.ground, scene = S.scene;
    const { collide } = await import('/game/src/spots/walker.js');
    scene.updateMatrixWorld(true);
    const meshes = [];
    scene.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes?.position) return;
        for (let a = o; a; a = a.parent) if (/^(crowd|people|sky|bubble)/i.test(a.name || '')) return;
        meshes.push(o);   // hidden ones too: a room shown only while the player is in it still has its floor
    });
    const shown = (o) => { for (let a = o; a; a = a.parent) if (!a.visible) return false; return true; };
    const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
    const matOf = (h) => (Array.isArray(h.object.material) ? h.object.material[h.face?.materialIndex || 0] : h.object.material);
    const clear = (m) => !!m && m.transparent && m.opacity < 0.6;
    const surfaces = [], glass = [], missing = [];
    window.__floorGlass = new Map();
    G.surfaces.forEach((s, n) => {
        const step = Math.max(1.1, s.r / 7), pts = [];
        for (let x = s.x - s.r; x <= s.x + s.r; x += step) for (let z = s.z - s.r; z <= s.z + s.r; z += step) {
            if (!s.contains(x, z)) continue;
            const t = s.top(x, z); if (!Number.isFinite(t) || t - G.terrainHeightAt(x, z) < 1.5) continue;   // raised floors only
            if (Math.abs(G.groundAt(x, z, t) - t) > 0.02) continue;                                             // something else carries the walker here
            if (s.steepAt?.(x, z) || [[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]].some(([dx, dz]) => Math.abs(G.groundAt(x + dx, z + dz, t) - t) > 0.6)) continue; // an edge or a face too steep to stand on
            if (S.colliders.length && collide(S.colliders, x, z, 0.3, t + 0.2)) continue;                   // inside a planter, a wall, a counter
            pts.push([x, z, t]);
        }
        if (!pts.length) return;
        const rec = { n, name: s.name || s.kind, x: +s.x.toFixed(1), z: +s.z.toFixed(1), samples: pts.length, drawn: 0, glass: 0 };
        for (const [x, z, t] of pts) {
            from.set(x, t + 1.65, z); ray.set(from, down); ray.near = 0; ray.far = 1.65 + FLOOR_BAND;
            const hits = ray.intersectObjects(meshes, false).filter((h) => Math.abs(h.point.y - t) <= FLOOR_BAND);
            if (!hits.length) { missing.push({ surface: rec.name, x: +x.toFixed(2), z: +z.toFixed(2), y: +t.toFixed(2) }); continue; }
            rec.drawn++;
            if (hits.some((h) => !clear(matOf(h)) || !shown(h.object))) continue;
            rec.glass++;
            const id = glass.length; window.__floorGlass.set(id, [...new Set(hits.map((h) => h.object))]);
            glass.push({ id, surface: rec.name, x, z, y: t, cx: s.x, cz: s.z, meshes: [...new Set(hits.map((h) => h.object.name))] });
        }
        surfaces.push(rec);
    });
    return { surfaces, glass, missing };
}
/** in the page: the look-down picture from standing height with and without the glass */
function seen({ g, pitch }) {
    const { r3d, setCam, step } = window.spotDev, own = window.__floorGlass.get(g.id);
    const bearing = Math.atan2(g.cx - g.x, -(g.cz - g.z)) * 180 / Math.PI + 70;   // across the floor, not at its centre
    setCam(g.x, g.y + 1.65, g.z, bearing, pitch);
    const W = 160, H = 100, c = document.createElement('canvas'); c.width = W; c.height = H; const k = c.getContext('2d', { willReadFrequently: true });
    const shot = () => { step(1, 0); k.drawImage(r3d.renderer.domElement, 0, 0, W, H); const d = k.getImageData(0, 0, W, H).data, l = new Float32Array(W * H); for (let i = 0; i < l.length; i++) l[i] = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]; return l; };
    const a = shot(); for (const m of own) m.visible = false;
    const b = shot(); for (const m of own) m.visible = true;
    // how much light the glass adds (its reflection of the sky or of its room), over the quarter of the picture where it
    // adds most: the view also holds opaque floor, walls and furniture. A pane that only darkens what is under it adds none.
    const d = Float32Array.from(a, (v, i) => v - b[i]).sort(), q = d.subarray(Math.floor(d.length * 0.75));
    step(1, 0);
    return +(q.reduce((t, v) => t + v, 0) / q.length).toFixed(2);
}

(async () => {
    await new Promise((r) => server.listen(0, r));
    const base = `http://127.0.0.1:${server.address().port}/game/dev/spots.html`;
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const result = { minSeen: MIN_SEEN, spots: [], findings: [] };
    try {
        const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
        page.setDefaultTimeout(180000);
        const errors = []; page.on('pageerror', (e) => errors.push(e.message));
        await page.route(/api\.open-meteo\.com/, (r) => r.fulfill({ json: { error: true } }));
        let ids = arg('spots', '');
        if (!ids || ids === 'all') { // default: the menu visits; all: every scene the dev page can load
            await page.goto(`${base}?id=space-needle&manual=1&audit=0&ui=0`); await page.waitForFunction(() => window.spotDev?.ready);
            ids = await page.evaluate(async (all) => (all ? [...document.querySelectorAll('#spot option')].map((o) => o.value) : (await import('/game/src/spot-availability.js')).MENU_ORDER).join(','), ids === 'all');
        }
        for (const id of ids.split(',').filter(Boolean)) {
            const rec = { id, surfaces: 0, samples: 0, glassSamples: 0, missing: [], views: [] };
            for (const ov of ['night', 'day']) {
                await page.goto(`${base}?id=${id}&ov=${ov}&weather=clear&manual=1&audit=0&ui=0`);
                await page.waitForFunction(() => window.spotDev?.ready);
                await page.evaluate(() => window.spotDev.step(60, 1 / 30));   // lamps and room lights reach their level for the hour
                const s = await page.evaluate(survey, { FLOOR_BAND });
                if (ov === 'night') { rec.surfaces = s.surfaces.length; rec.samples = s.surfaces.reduce((t, q) => t + q.samples, 0); rec.glassSamples = s.glass.length; rec.missing = s.missing; rec.missingBySurface = Object.entries(s.missing.reduce((m, q) => { m[q.surface] = (m[q.surface] || 0) + 1; return m; }, {})); }
                const pick = s.glass.filter((_, i) => i % Math.max(1, Math.floor(s.glass.length / 6)) === 0).slice(0, 6);
                for (const g of pick) for (const pitch of [-35, -65]) {
                    const change = await page.evaluate(seen, { g, pitch });
                    const file = `${id}-${ov}-${g.id}-${-pitch}.png`; await page.screenshot({ path: path.join(out, file) });
                    const view = { ov, surface: g.surface, x: +g.x.toFixed(1), y: +g.y.toFixed(2), z: +g.z.toFixed(1), pitch, change, file };
                    rec.views.push(view);
                    if (change < MIN_SEEN) result.findings.push({ id, kind: 'glassFloorUnseen', ...view });
                }
            }
            for (const [surface, n] of rec.missingBySurface || []) result.findings.push({ id, kind: 'walkSurfaceNotDrawn', surface, samples: n, eg: rec.missing.find((q) => q.surface === surface) });
            delete rec.missing;
            result.spots.push(rec);
            console.log(`${id}: ${rec.surfaces} raised surfaces, ${rec.samples} samples, ${rec.glassSamples} on glass, views ${rec.views.map((v) => `${v.ov}/${v.pitch}:${v.change}`).join(' ') || '-'}`);
        }
        result.errors = errors;
    } finally { fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(result, null, 2)); await browser.close(); server.close(); }
    for (const f of result.findings) console.log('FINDING', JSON.stringify(f));
    assert.equal(result.findings.length, 0, `${result.findings.length} floor finding(s), see ${out}/results.json`);
    console.log('floors seen: ok');
})().catch((e) => { console.error(e.message || e); process.exit(1); });
