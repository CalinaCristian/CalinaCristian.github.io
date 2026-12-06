// Touch district changes go through a fresh page (game/src/fresh-page-travel.js).
// Usage: node game/dev/harness/fresh-page-travel-check.cjs ROOT OUT.json
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../../..'));
const out = path.resolve(process.argv[3] || '/tmp/fresh-page-travel.json');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(e ? 'missing' : b); }); });
const need = (ok, message) => { if (!ok) throw Error(message); };
async function run() {
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const result = { root, errors: [], steps: [] };
    let browser;
    try {
        browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--mute-audio', '--no-sandbox', '--use-angle=swiftshader', '--enable-webgl'] });
        const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
        const page = await context.newPage();
        page.on('pageerror', e => result.errors.push(e.message)); page.on('crash', () => result.errors.push('PAGE_CRASH'));
        await page.addInitScript(() => {
            window.__generation = (+(sessionStorage.__probeGeneration || 0)) + 1; sessionStorage.__probeGeneration = window.__generation;
            window.__menuSeen = false;
            // (a page the browser ended runs no pagehide: its travel record is put back as that page left it)
            { const e = sessionStorage.__probeEnded; if (e) { sessionStorage.removeItem('__probeEnded'); sessionStorage.setItem('dmcv.travel.v1', JSON.stringify({ ...JSON.parse(e), t: Date.now() })); } }
            const watch = () => { const m = document.querySelector('#menu'); if (m && getComputedStyle(m).display !== 'none' && m.classList.contains('show') && document.documentElement.classList.contains('travel-boot') === false && window.__generation > 1 && !window.game?.started) window.__menuSeen = true; requestAnimationFrame(watch); };
            requestAnimationFrame(watch);
        });
        await page.route('**/api.open-meteo.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ current: { temperature_2m: 20, weather_code: 0, is_day: 1, wind_speed_10m: 0, wind_direction_10m: 0, relative_humidity_2m: 50, cloud_cover: 0, precipitation: 0 }, hourly: { time: [] } }) }));
        const url = 'http://127.0.0.1:' + server.address().port + '/game/?freshpage=1';
        const state = () => page.evaluate(() => { const g = game; return { generation: window.__generation, state: g.state, city: g.city?.id || null, district: g.district, chapterIdx: g.chapterIdx, freeRoam: g.freeRoam, fuel: g.fuel, visited: [...g.visited], dist: g.stats.dist, honks: g.honks, weather: g.weatherOverride, override: g.clock.override, menu: document.querySelector('#menu').classList.contains('show'), loading: document.querySelector('#loading').classList.contains('show'), bootClass: document.documentElement.classList.contains('travel-boot'), pending: sessionStorage.getItem('dmcv.travel.v1'), session: (() => { try { const s = JSON.parse(localStorage.getItem('dmcv.save.session')); return s ? { district: s.district, chapterIdx: s.chapterIdx, arrive: !!s.arrive } : null; } catch { return null; } })(), lean: !!g.lean, ended: g.boot?.ended || null, tier: g.r3d.stats.quality, menuSeen: window.__menuSeen, world: g.world?.district?.id || null }; });
        const arrived = (generation) => page.waitForFunction(n => window.__generation === n && window.game?.state === 'drive' && window.game.world && !document.documentElement.classList.contains('travel-boot'), generation, { timeout: 180000, polling: 250 });

        await page.goto(url, { waitUntil: 'load', timeout: 60000 });
        await page.waitForFunction(() => window.game?.r3d && window.game.explore, { timeout: 60000 });
        // chapter 1 in this page, then a chapter in another district
        const plan = await page.evaluate(async () => {
            const g = game; await g.save.ready; await g.start(0);
            const here = g.chapters[0], next = g.chapters.findIndex(c => c.district !== here.district && c.city === here.city);
            g.fuel = 40; g.visited.add('probe-stop'); g.stats.dist = 1234; g.honks = 3; g.weatherOverride = 'fog'; g.applyRoamTime('night', g.clock.timeZone);
            return { first: here.district, next, nextDistrict: g.chapters[next].district };
        });
        result.plan = plan;
        const first = await state(); result.steps.push({ step: 'first', ...first });
        need(first.generation === 1 && first.state === 'drive' && first.district === plan.first, 'the first chapter did not start in its own page');
        await page.evaluate(i => { game.goToChapter(i); }, plan.next); // (the promise never settles: the page reloads)
        // the page that comes up: Continue already names the destination while it is still being built
        await page.waitForFunction(() => window.__generation === 2 && window.game?.save, null, { timeout: 60000, polling: 50 });
        const early = await page.evaluate(() => JSON.parse(localStorage.getItem('dmcv.save.session') || 'null'));
        need(early?.district === plan.nextDistrict && early.chapterIdx === plan.next && early.chapterDone === false, 'the saved session did not move to the destination before the page left');
        await arrived(2);
        const chapter = await state(); result.steps.push({ step: 'chapter', ...chapter });
        need(chapter.district === plan.nextDistrict && chapter.world === plan.nextDistrict && chapter.chapterIdx === plan.next, 'the reload did not enter the requested chapter');
        need(chapter.fuel > 39.5 && chapter.fuel <= 40 && chapter.visited.includes('probe-stop') && chapter.dist >= 1234 && chapter.honks === 3, 'run state did not cross the reload');
        need(chapter.weather === 'fog' && chapter.override === 'night', 'travel conditions did not cross the reload');
        need(!chapter.menu && !chapter.loading && !chapter.menuSeen && !chapter.lean && !chapter.ended, 'the title menu was shown, or an ordinary district change was taken for an ended page');
        need(/"phase":"(built|frames)"/.test(chapter.pending || ''), 'the travel record was gone before the destination had been drawn');
        await page.waitForFunction(() => !sessionStorage.getItem('dmcv.travel.v1'), null, { timeout: 240000, polling: 500 }); // (drawn for a while: the record goes)
        need((await state()).session?.district === plan.nextDistrict, 'the saved session does not name the district arrived in');
        // free roam to a third district
        const roamTo = await page.evaluate(({ a, b }) => game.roamDistricts().find(d => d.id !== a && d.id !== b && d.city === game.city.id).id, { a: plan.first, b: plan.nextDistrict });
        await page.evaluate(d => { game.startFreeRoam(d, { tod: 'noon', weather: 'clear', season: 'summer' }); }, roamTo);
        await arrived(3);
        const roam = await state(); result.steps.push({ step: 'roam', ...roam });
        need(roam.district === roamTo && roam.freeRoam?.district === roamTo && roam.freeRoam.tod === 'noon' && roam.weather === 'clear', 'the reload did not enter the requested free roam');
        need(roam.fuel > 39 && roam.fuel <= 40 && roam.visited.includes('probe-stop') && !roam.menu && !roam.menuSeen, 'free-roam state did not cross the reload');
        // a page that ended mid-build left its record behind: the next page enters the same target, the leaving page
        // having released its buffers
        await page.evaluate((i) => sessionStorage.setItem('dmcv.travel.v1', JSON.stringify({ v: 1, t: Date.now(), tries: 1, chapter: i })), plan.next);
        await page.reload({ waitUntil: 'load' });
        await arrived(4);
        const retry = await state(); result.steps.push({ step: 'retry', ...retry, retryCount: await page.evaluate(() => game.travelRetry) });
        need(retry.district === plan.nextDistrict && !retry.menu && result.steps.at(-1).retryCount === 1, 'an interrupted travel was not resumed');
        need(!retry.lean, 'a page reloaded in the open was taken for a page the browser ended');
        // a page the browser ended on its first frames: the next one resumes the same target in the light profile
        await page.evaluate((i) => { sessionStorage.__probeEnded = JSON.stringify({ v: 1, tries: 1, phase: 'built', chapter: i }); }, plan.next);
        await page.reload({ waitUntil: 'load' });
        await arrived(5);
        const ended = await state(); result.steps.push({ step: 'ended', ...ended, marked: await page.evaluate(() => !!localStorage.getItem('dmcv.lean.v1')) });
        need(ended.district === plan.nextDistrict && !ended.menu && !ended.menuSeen, 'a page the browser ended did not resume its target');
        need(ended.lean && ended.ended?.during === 'travel' && ended.ended.phase === 'built' && result.steps.at(-1).marked && /\(low-?\)/.test(ended.tier), 'a page the browser ended did not start the light profile: ' + JSON.stringify([ended.lean, ended.ended, ended.tier]));
        await page.waitForFunction(() => game._leanTold && !sessionStorage.getItem('dmcv.travel.v1'), null, { timeout: 240000, polling: 500 });
        await page.screenshot({ path: out.replace(/\.json$/, '-light.png') });
        // the player's own quality choice ends the light profile
        need(await page.evaluate(() => { game.setQuality('auto'); return !game.lean && !game.r3d.lean && !localStorage.getItem('dmcv.lean.v1'); }), 'choosing a quality did not end the light profile');
        // a lost GL context: the page reloads into the same place
        await page.waitForTimeout(1000);
        await page.evaluate(() => { game.saveNow = game.save.saveSession('probe'); return game.saveNow; });
        await page.evaluate(() => { game.renderer.getContext().getExtension('WEBGL_lose_context').loseContext(); });
        await arrived(6);
        const relit = await state(); result.steps.push({ step: 'context', ...relit });
        need(relit.district === plan.nextDistrict && relit.chapterIdx === plan.next && !relit.menu && !relit.menuSeen, 'a lost GL context did not reload into the same place');
        need(relit.lean, 'a GL context lost in view did not mark the device for the light profile');
        await page.evaluate(() => { localStorage.removeItem('dmcv.lean.v1'); sessionStorage.removeItem('dmcv.ctxlost.v1'); });
        // a record out of tries or stale is ignored: the title menu shows
        await page.evaluate(() => sessionStorage.setItem('dmcv.travel.v1', JSON.stringify({ v: 1, t: Date.now(), tries: 3, chapter: 0 })));
        await page.reload({ waitUntil: 'load' });
        await page.waitForFunction(() => window.game?.explore && !document.documentElement.classList.contains('travel-boot'), { timeout: 60000 });
        need((await state()).state === 'menu', 'a travel record out of tries was acted on');
        await page.evaluate(() => sessionStorage.setItem('dmcv.travel.v1', JSON.stringify({ v: 1, t: Date.now() - 10 * 60 * 1000, chapter: 0 })));
        await page.reload({ waitUntil: 'load' });
        await page.waitForFunction(() => window.game?.explore && !document.documentElement.classList.contains('travel-boot'), { timeout: 60000 });
        const stale = await state(); result.steps.push({ step: 'stale', ...stale });
        need(stale.state === 'menu' && stale.menu && !stale.pending, 'a stale travel record was acted on');
        need(!result.errors.length, 'browser error: ' + result.errors.join('; '));
        await page.screenshot({ path: out.replace(/\.json$/, '.png') });
    } catch (e) { result.fatal = String(e.stack || e); console.error(result.fatal); process.exitCode = 1; } finally { fs.writeFileSync(out, JSON.stringify(result, null, 2)); await browser?.close(); server.close(); }
    if (!result.fatal) console.log('fresh-page travel ok', JSON.stringify(result.steps.map(s => [s.step, s.generation, s.district])));
}
run();
