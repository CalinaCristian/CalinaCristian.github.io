// Memory across district changes on the phone profile (spec 10 R10.5b).
// Part 1, in one page (?freshpage=0): district 1 → 2 → 3 → 2. After each change nothing of the district left may stay
// reachable (world, scene group, traffic, road graph: weak references after a forced collection), the build's working
// buffers are released, and the second visit of district 2 settles within TOLERANCE of the first (heap + ArrayBuffers,
// scene geometry bytes, GL geometry / texture counts).
// Part 2, through reloads (?freshpage=1, the path a phone takes): 1 → 2 → 3. Each arrival is a new page with one GL
// context, the saved session already names the destination when the page comes up, and the travel record stays until
// the destination has been drawn for a while, then goes.
// Desktop Chromium on software GL: this holds the rules, it does not reproduce a phone browser's memory limit.
// Usage: node game/dev/harness/travel-memory-check.cjs ROOT OUT.json   (exit 1 on a finding; OUT.png = district 2)
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../../..'));
const out = path.resolve(process.argv[3] || '/tmp/travel-memory.json');
const TOLERANCE = { heapMB: 40, heapRatio: 1.12, geoMB: 2, geometries: 12, textures: 4 };
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(e ? 'missing' : b); }); });
const result = { root, tolerance: TOLERANCE, findings: [], errors: [], inPage: [], freshPage: [] };
const need = (ok, message) => { if (!ok) { result.findings.push(message); console.error('FINDING', message); } };

/** settled numbers of the page: the heap after forced collections, the scene's geometry bytes, GL object counts */
const measure = () => page_measure();
async function page_measure() {
    for (let i = 0; i < 6; i++) { if (typeof gc === 'function') gc(); await new Promise(r => setTimeout(r, 150)); }
    const g = game, seen = new Set(); let geo = 0, emptied = 0, broken = 0;
    g.scene.traverse((o) => {
        const ge = o.geometry; if (!ge) return;
        // an attribute with vertices and no array: its array was dropped after upload (released), or something took it away (broken)
        for (const a of [...Object.values(ge.attributes || {}), ge.index]) { const arr = a?.array; if (arr && a.count > 0 && arr.length === 0) { if (a.released) emptied++; else broken++; } }
        for (const a of [...Object.values(ge.attributes || {}), ge.index]) { const arr = a?.array || a?.data?.array, b = arr?.buffer; if (b && !seen.has(b)) { seen.add(b); geo += b.byteLength; } }
    });
    const alive = {}; for (const [k, w] of Object.entries(window.__left || {})) alive[k] = !!w.deref();
    const m = g.renderer.info.memory, MB = (n) => Math.round(n / 104857.6) / 10;
    return { district: g.district, state: g.state, tier: g.r3d.stats.quality, heapMB: MB(performance.memory?.usedJSHeapSize || 0), geoMB: MB(geo), geometries: m.geometries, textures: m.textures,
        programs: g.renderer.info.programs.length, emptied, broken, build: g.world?.stats?.buildMemory || null, alive, parked: g.world?.parked?.length ?? null };
}
const tagLeaving = () => { const g = game; window.__left = { world: new WeakRef(g.world), group: new WeakRef(g.world.group), traffic: new WeakRef(g.traffic), graph: new WeakRef(g.world.graph || g.world) }; };

async function run() {
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    let browser;
    try {
        browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--mute-audio', '--no-sandbox', '--use-angle=swiftshader', '--enable-webgl', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
        const open = async (query) => {
            const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
            const page = await context.newPage();
            page.on('pageerror', e => result.errors.push(e.message)); page.on('crash', () => result.errors.push('PAGE_CRASH'));
            await page.addInitScript(() => {
                window.__generation = (+(sessionStorage.__probeGeneration || 0)) + 1; sessionStorage.__probeGeneration = window.__generation;
                // every GL context this page makes on a canvas of the document
                window.__gl = 0; const get = HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext = function (type, ...a) { const had = this.__ctx; const c = get.call(this, type, ...a); if (c && !had && /webgl/.test(type)) { this.__ctx = true; window.__gl++; } return c; };
            });
            await page.route('**/api.open-meteo.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ current: { temperature_2m: 20, weather_code: 0, is_day: 1, wind_speed_10m: 0, wind_direction_10m: 0, relative_humidity_2m: 50, cloud_cover: 0, precipitation: 0 }, hourly: { time: [] } }) }));
            await page.goto('http://127.0.0.1:' + server.address().port + '/game/' + query, { waitUntil: 'load', timeout: 60000 });
            await page.waitForFunction(() => window.game?.r3d && window.game.explore, null, { timeout: 60000 });
            return { context, page };
        };
        const inDistrict = (page, id, generation = null) => page.waitForFunction(({ id, generation }) => (generation == null || window.__generation === generation) && window.game?.state === 'drive' && window.game.world?.district?.id === id && window.game.district === id
            && !document.querySelector('#loading').classList.contains('show') && !document.documentElement.classList.contains('travel-boot'), { id, generation }, { timeout: 300000, polling: 250 });
        const plan = (page) => page.evaluate(async () => {
            const g = game; await g.save.ready; const first = g.chapters[0];
            const ids = [first.district]; for (const c of g.chapters) if (c.city === first.city && !ids.includes(c.district) && ids.length < 3) ids.push(c.district);
            return ids;
        });

        // ---- part 1: in one page
        {
            const { context, page } = await open('?freshpage=0');
            const [d1, d2, d3] = await plan(page); result.districts = [d1, d2, d3];
            const visit = async (id, label) => {
                if (await page.evaluate(() => !!game.world)) await page.evaluate(tagLeaving);
                await page.evaluate(d => { game.startFreeRoam(d, { tod: 'noon', weather: 'clear', season: 'summer' }); }, id);
                await inDistrict(page, id); await page.waitForTimeout(4000);
                const m = { step: label, ...(await page.evaluate(page_measure)) }; result.inPage.push(m); console.log('in-page', JSON.stringify(m));
                for (const [k, v] of Object.entries(m.alive)) need(!v, `in-page ${label}: the ${k} of the district left is still reachable`);
                need(m.build && m.build.builders > 0 && m.build.bytes > 0, `in-page ${label}: the build's working buffers were not released`);
                need(m.broken === 0, `in-page ${label}: ${m.broken} attributes lost their array without having been uploaded`);
                need(m.emptied > 0, `in-page ${label}: no uploaded attribute dropped its array on the phone profile`);
                return m;
            };
            await visit(d1, '1');
            const a = await visit(d2, '2'); await page.screenshot({ path: out.replace(/\.json$/, '.png') });
            await visit(d3, '3');
            const b = await visit(d2, '2-again');
            need(b.heapMB <= a.heapMB * TOLERANCE.heapRatio + TOLERANCE.heapMB, `settled heap of ${d2} grew from ${a.heapMB} to ${b.heapMB} MB over two more district changes`);
            need(Math.abs(b.geoMB - a.geoMB) <= TOLERANCE.geoMB, `scene geometry of ${d2} changed from ${a.geoMB} to ${b.geoMB} MB`);
            need(b.geometries <= a.geometries + TOLERANCE.geometries, `GL geometries of ${d2} grew from ${a.geometries} to ${b.geometries}`);
            need(b.textures <= a.textures + TOLERANCE.textures, `GL textures of ${d2} grew from ${a.textures} to ${b.textures}`);
            await context.close();
        }

        // ---- part 2: through reloads
        {
            const { context, page } = await open('?freshpage=1');
            const [d1, d2, d3] = result.districts;
            const stored = () => page.evaluate(() => { const j = (s, k) => { try { return JSON.parse(s.getItem(k) || 'null'); } catch { return null; } }; const t = j(sessionStorage, 'dmcv.travel.v1'), s = j(localStorage, 'dmcv.save.session');
                return { generation: window.__generation, gl: window.__gl, record: t ? { phase: t.phase, tries: t.tries } : null, session: s ? { district: s.district, reason: s.reason, arrive: !!s.arrive } : null, lean: !!game.lean, ended: game.boot?.ended || null }; });
            await page.evaluate(d => { game.startFreeRoam(d, { tod: 'noon', weather: 'clear', season: 'summer' }); }, d1);
            await inDistrict(page, d1, 1); await page.waitForTimeout(1500);
            let generation = 1;
            for (const id of [d2, d3]) {
                await page.evaluate(d => { game.startFreeRoam(d, { tod: 'noon', weather: 'clear', season: 'summer' }); }, id);
                // the page that comes up: before it builds, the saved session already names the destination
                await page.waitForFunction(n => window.__generation === n && window.game?.save, ++generation, { timeout: 60000, polling: 50 });
                const boot = await stored();
                need(boot.session?.district === id, `fresh page → ${id}: the saved session still names ${boot.session?.district} while the destination is built`);
                need(!boot.lean && !boot.ended, `fresh page → ${id}: an ordinary district change was taken for a page the browser ended`);
                await inDistrict(page, id, generation);
                const arrived = await stored();
                need(arrived.record && ['built', 'frames'].includes(arrived.record.phase), `fresh page → ${id}: the travel record was gone before the destination had been drawn (${JSON.stringify(arrived.record)})`);
                await page.waitForFunction(() => !sessionStorage.getItem('dmcv.travel.v1'), null, { timeout: 240000, polling: 500 }).catch(() => need(false, `fresh page → ${id}: the travel record was never cleared`));
                await page.waitForTimeout(1500);
                const m = { step: id, ...(await page.evaluate(page_measure)), ...(await stored()) }; result.freshPage.push(m); console.log('fresh-page', JSON.stringify(m));
                need(m.gl === 1, `fresh page → ${id}: ${m.gl} GL contexts in the page`);
                need(m.session?.district === id, `fresh page → ${id}: the saved session names ${m.session?.district}`);
                need(m.build && m.build.builders > 0, `fresh page → ${id}: the build's working buffers were not released`);
                need(m.broken === 0, `fresh page → ${id}: ${m.broken} attributes lost their array without having been uploaded`);
            }
            await context.close();
        }
        need(!result.errors.length, 'browser error: ' + result.errors.join('; '));
    } catch (e) { result.fatal = String(e.stack || e); console.error(result.fatal); } finally { fs.writeFileSync(out, JSON.stringify(result, null, 2)); await browser?.close(); server.close(); }
    if (result.fatal || result.findings.length) process.exitCode = 1;
    else console.log('travel memory ok', JSON.stringify({ inPage: result.inPage.map(s => [s.step, s.district, s.heapMB, s.geoMB]), freshPage: result.freshPage.map(s => [s.step, s.heapMB, s.geoMB]) }));
}
run();
