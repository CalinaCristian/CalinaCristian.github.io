// The drone's HUD on phones, in a visit (Old Town) and a district on foot (Romana): no part overlaps another or leaves
// the screen at 844 × 390, 932 × 430, 844 × 312 (Safari landscape with its bars), 390 × 844, 430 × 932 and 390 × 664
// (Safari portrait), with the flight notice showing and after it fades. Saves a picture per place and phone: look at them.
//
//   PORT=8188 [ONLY=844x312,390x664] [PLACES=visit,district] OUT=<dir> node game/dev/harness/drone-hud-layout-check.cjs
//   (serve the repo root on PORT first)
const fs = require('node:fs'), { chromium } = require('playwright'), { droneHudOverlaps } = require('./drone-hud-overlaps.cjs');
const port = process.env.PORT || 8188, out = process.env.OUT || '/tmp/drone-hud-layout';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 EdgiOS/131.0.2903.0 Mobile/15E148 Safari/605.1.15';
const SIZES = ['844x390', '932x430', '844x312', '390x844', '430x932', '390x664'].filter((s) => !process.env.ONLY || process.env.ONLY.split(',').includes(s));
const PLACES = (process.env.PLACES || 'visit,district').split(',');
fs.mkdirSync(out, { recursive: true });
(async () => {
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const results = []; let failed = false;
    try {
        for (const place of PLACES) for (const size of SIZES) {
            const [w, h] = size.split('x').map(Number);
            const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, userAgent: IOS });
            const page = await context.newPage(), errors = []; page.setDefaultTimeout(300000); page.on('pageerror', (e) => errors.push(e.message));
            await context.route(/api\.open-meteo\.com/, (r) => r.fulfill({ json: { error: true } }));
            await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
            const rec = { place, size };
            try {
                await page.goto(`http://127.0.0.1:${port}/game/?q=low`); await page.waitForFunction(() => window.game?.achievements, null, { polling: 500 });
                await page.evaluate(async (place) => {
                    game.setRoamHour(13); game.setRoamSeason('summer'); game.setRoamWeather('clear'); game.frameClock.getDelta = () => 0.05; window.tick = (n = 1) => { for (let i = 0; i < n; i++) game.loop(); };
                    if (place === 'visit') await game.enterSpot('old-town-lipscani'); else { await game.startFreeRoam('romana', { tod: 'noon', weather: 'clear', season: 'summer' }); tick(3); game.exitCar(); }
                    tick(60); if (!game.explore.deployDrone()) throw new Error('the drone did not deploy');
                    for (let i = 0; i < 120 && game.explore.drone.phase !== 'fly'; i++) tick(1); tick(2);
                }, place);
                await page.waitForTimeout(1500); // (the loading cover fades out in real time)
                rec.withNotice = await droneHudOverlaps(page);
                await page.evaluate(() => game.drawFrame?.()); await page.screenshot({ path: `${out}/${place}-${size}.png` });
                await page.evaluate(() => tick(90)); rec.after = await droneHudOverlaps(page);
                rec.pass = !rec.withNotice.overlaps.length && !rec.after.overlaps.length && rec.withNotice.parts.includes('notice') && !errors.length;
                if (errors.length) rec.errors = errors;
            } catch (e) { rec.error = String(e.stack || e).slice(0, 600); }
            if (!rec.pass) failed = true;
            console.log(place, size, rec.pass ? 'PASS' : 'FAIL', rec.error || JSON.stringify([...(rec.withNotice?.overlaps || []), ...(rec.after?.overlaps || [])]));
            results.push(rec); await context.close();
        }
    } finally { await browser.close(); }
    fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
    if (failed) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 1; });
