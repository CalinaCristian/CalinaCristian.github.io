// The Fremont Troll's two activities (spec 15 → "Fremont Troll"), played to their awards with the real inputs:
// keys on a desktop page, taps on a phone held upright (390×844) and on its side (844×390).
//
//   node game/dev/harness/fremont-troll-check.cjs [--modes=keys,phone,landscape,tour] [--hour=13] [--shots] [--out=<dir>]
//        [--tour=tour-down|tour-leave|tour-esc|tour-stay] (one guided-tour run)
//        [--only=climb|beetle] (one activity, while working on it; a pass needs both)
//
// "Up the Troll": every hold with the hand it asks for, one wrong hand on purpose (it must slide back exactly one hold
// and carry on), the three pulls at the hubcap eye with their reactions (the ride into the palm after the first), the
// spin and the climb down. "The Troll's Beetle": the horn, one short answer on purpose (he must drum it again, slower),
// the three rounds, out of the car, the walk to the open hand, the photo and standing up; the glovebox is opened once.
// The game is stepped by the check (the dev page's manual clock), so the rhythm is exact and a run is repeatable.
// Fails (exit code 1) on a page error, a state that stops changing for 25 simulated seconds, a missing award, a walker
// that is not handed back, key names in the phone's wording, a control outside the screen, or a frame over
// 1.5 M triangles / 400 draw calls, a sound that is missing or not on its beat's own update (the horn in the press,
// a tap with its flash, the thud as the wheels land), a hand further from its shoulder than an arm, or a lit hold's ring outside the
// picture. "tour": the guided tour from the arrival with both activities as its stops, once per way out of them
// (Climb down / Stand up, Leave, Esc, staying until the ride down starts by itself; the last run first leaves each
// activity half-way, which must keep the tour on its stop): a stop must be done at its award and the guide must have
// left for the next stop within 6 s of the visitor being back on foot; after the second award the tour ends.
// Writes <out>/results.json; with --shots a picture of every stage per mode.
// Serves the repo itself. Software-GL timings say nothing about hardware frame rates.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require('playwright');
const arg = (k, d) => { const a = process.argv.find((q) => q === `--${k}` || q.startsWith(`--${k}=`)); return a ? (a.includes('=') ? a.slice(k.length + 3) : true) : d; };
const root = path.resolve(arg('root', path.join(__dirname, '../../..'))), out = path.resolve(arg('out', '/tmp/fremont-troll-check'));
const MODES = String(arg('modes', 'keys,phone,landscape,tour')).split(','), HOUR = arg('hour', '13'), SHOTS = !!arg('shots', false), EXTRA = String(arg('query', ''));
const VIEW = { keys: { width: 1280, height: 720 }, phone: { width: 390, height: 844 }, landscape: { width: 844, height: 390 } };
const BUDGET = { triangles: 1.5e6, drawCalls: 400 }, STALL = 25, DT = 1 / 30, DEPART = 6;
// the guided tour, once per way out of the two activities ("tour" in --modes; --tour=<name> plays one)
const TOURS = [{ name: 'tour-down', climb: 'down', beetle: 'stand' }, { name: 'tour-leave', climb: 'leave', beetle: 'leave' }, { name: 'tour-esc', climb: 'esc', beetle: 'esc' }, { name: 'tour-stay', climb: 'stay', beetle: 'stand', quit: true }];
fs.mkdirSync(out, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.gz': 'application/gzip', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(req.url.split('?')[0])) + (req.url.split('?')[0].endsWith('/') ? 'index.html' : '');
    if (!f.startsWith(root)) { res.writeHead(403).end(); return; }
    fs.readFile(f, (e, b) => { if (e) { res.writeHead(404).end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});

async function playMode(browser, port, mode, TOUR = null) {
    const touch = mode !== 'keys', fails = [], log = [], peak = { triangles: 0, drawCalls: 0 };
    const ctx = await browser.newContext({ viewport: VIEW[mode], hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
    const page = await ctx.newPage(); page.setDefaultTimeout(300000);
    page.on('pageerror', (e) => fails.push(`page error: ${e.message}`));
    await page.route(/api\.open-meteo\.com/, (r) => r.fulfill({ json: { error: true } }));
    await page.goto(`http://127.0.0.1:${port}/game/dev/spots.html?id=fremont-troll&manual=1&audit=0&dev=0&weather=clear&season=summer&hour=${HOUR}${touch ? '&touch=1' : ''}${EXTRA ? '&' + EXTRA : ''}`);
    await page.waitForFunction(() => window.spotDev?.ready);
    await page.evaluate(() => { window.troll = spotDev.session.spot.ctx.extras.trollPlay;
        // every sound the visit asks for, with the rig's clock and what is on screen in that same update
        const S = spotDev.session.sound, rig = spotDev.session.spot.ctx.extras.troll.rig, play = S.play.bind(S); window.trollSounds = [];
        S.play = (kind, v, o) => { trollSounds.push({ kind, v, pan: o?.pan ?? 0, t: +rig.clock.toFixed(3), flash: rig.flash, lift: +rig.value('lift').toFixed(3), lidTo: rig.to.lid }); return play(kind, v, o); }; try { localStorage.removeItem('dmcv.spots.v1'); } catch { /* private */ } spotDev.session.progress.activities = {}; });
    let clock = 0, shotN = 0;
    const step = async (seconds) => { const n = Math.max(1, Math.round(seconds / DT)); clock += n * DT;
        // (only the last frame of a step is drawn: software GL draws about one frame a second)
        const st = await page.evaluate(([n, dt, blind]) => { const R = spotDev.r3d.renderer, draw = R.render; if (n > 1 || blind) { R.render = () => { }; try { spotDev.step(blind ? n : n - 1, dt); } finally { R.render = draw; } } if (blind) return { triangles: 0, drawCalls: 0 }; const st = spotDev.step(1, dt); return { triangles: st.triangles, drawCalls: st.drawCalls }; }, [n, DT, !!TOUR && !SHOTS]);
        peak.triangles = Math.max(peak.triangles, st.triangles); peak.drawCalls = Math.max(peak.drawCalls, st.drawCalls); };
    const dbg = () => page.evaluate(() => { const d = troll.debug(), s = spotDev.session; return { ...(d || { kind: null, phase: null }), active: s.ctl.active, panel: !!document.querySelector('.sp-participation'), status: document.querySelector('.sp-participation [data-status]')?.textContent || '', help: document.querySelector('.sp-participation [data-help]')?.textContent || '', x: s.ctl.x, y: s.ctl.y, z: s.ctl.z }; });
    const NAME = TOUR ? TOUR.name : mode;
    const shot = async (name) => { if (!SHOTS) return; await page.screenshot({ path: path.join(out, `${NAME}-${String(++shotN).padStart(2, '0')}-${name}.png`) }); };
    const key = async (code) => { await page.keyboard.down(code); await page.keyboard.up(code); };
    /** tap one of the activity's own controls (they act on pointerdown, as a thumb does) */
    const tap = async (sel) => { const b = page.locator(sel); const box = await b.boundingBox(); if (!box) { fails.push(`${mode}: control ${sel} is not on screen`); return; }
        if (box.x < -1 || box.y < -1 || box.x + box.width > VIEW[mode].width + 1 || box.y + box.height > VIEW[mode].height + 1) fails.push(`${mode}: control ${sel} leaves the screen (${JSON.stringify(box)})`);
        if (touch && (box.width < 44 || box.height < 44)) fails.push(`${mode}: control ${sel} is smaller than a thumb (${Math.round(box.width)}×${Math.round(box.height)})`);
        await b.dispatchEvent('pointerdown', { pointerId: 1, pointerType: touch ? 'touch' : 'mouse', bubbles: true }); await b.dispatchEvent('pointerup', { pointerId: 1, pointerType: touch ? 'touch' : 'mouse', bubbles: true }); };
    const hand = (side) => touch ? tap(`.troll-hud [data-pad="${side}"]`) : key(side ? 'KeyD' : 'KeyA');
    const main = (code = 'Space') => touch ? tap('.troll-hud [data-main]') : key(code);
    const side = () => touch ? tap('.troll-hud [data-side]') : key('KeyB');
    const leave = () => page.locator('.sp-participation [data-leave]').dispatchEvent('click');
    // ---- the guided tour (TOUR): the stop is done at the award, and the guide leads on once the visitor is back on the ground
    const tourState = () => page.evaluate(() => { const s = spotDev.session, T = s.tour, G = s.guide; if (!T) return null; const st = T.stops[T.i]; return { i: T.i, n: T.stops.length, state: T.state, said: T.said, narr: T.narr || '', kind: st?.kind, ids: st?.interaction?.tourActivityIds || [], speed: G.speed, far: Math.hypot(s.ctl.x - G.x, s.ctl.z - G.z) }; });
    let quitNow = false, awardAt = null, stopI = -1;
    const onAward = async (id) => { if (!TOUR || awardAt != null) return; if (!await award(id)) return; awardAt = clock; const ts = await tourState();
        if (!ts || (ts.state !== 'done' && ts.i <= stopI)) fails.push(`${NAME}: the tour's stop "${id}" was not done at its award (stop ${ts?.i}, ${ts?.state})`);
        else if (ts.state !== 'done' && !/stop is done/i.test(ts.narr)) fails.push(`${NAME}: at the award of "${id}" the guide does not say the stop is done ("${ts.narr}")`); };
    const award = (id) => page.evaluate((id) => !!spotDev.session.progress.activities?.[`fremont-troll:${id}`], id);
    const use = async () => { if (touch) { const b = page.locator('[data-spot-use]'); if (!await b.count()) { fails.push(`${mode}: no Use button at the activity`); return; } await b.tap(); } else await key('KeyE'); await step(0.1); };
    const wording = async (where) => { if (!touch) return; const t = await page.evaluate(() => [...document.querySelectorAll('.sp-participation [data-help], .sp-participation button, .troll-hud button, .troll-pop, .troll-beats b')].filter((n) => n.offsetParent !== null).map((n) => [...n.childNodes].filter((c) => !(c.nodeType === 1 && c.tagName === 'KBD')).map((c) => c.textContent).join('')).join(' | '));
        const m = /\b(Space|Esc|Enter)\b|\((E|B)\)|\b[AD] \/ [←→]|\bpress [A-Z]\b/.exec(t); if (m) fails.push(`${mode}: the phone's wording names a key at ${where}: "${m[0]}" in "${t.slice(0, 160)}"`); };
    /** the visitor's own arms: a hand is never further from its shoulder than an arm (ARM m), the upper arm keeps its
     *  length, and while a hold is lit its ring is in the picture */
    const ARM = 0.72, armSeen = { max: 0, n: 0 }, armFails = new Set();
    const armsOk = (d) => { for (const [i, a] of (d.arms || []).entries()) { if (!a.shown) continue; armSeen.n++; armSeen.max = Math.max(armSeen.max, a.reach);
            if (a.reach > ARM || Math.abs(a.upper - 0.33) > 0.02) { const k = `${d.kind}/${d.phase}`; if (!armFails.has(k)) { armFails.add(k); fails.push(`${mode}: the ${i ? 'right' : 'left'} hand is ${a.reach} m from its shoulder (upper arm ${a.upper} m) at ${k}`); } } }
        if (d.kind === 'climb' && d.phase === 'climb' && d.step === 'hang' && d.ring && (d.ring[2] < 0 || Math.abs(d.ring[0]) > 0.92 || Math.abs(d.ring[1]) > 0.92) && !armFails.has('ring' + d.index)) { armFails.add('ring' + d.index); fails.push(`${mode}: the ring of hold ${d.index + 1} is outside the picture (${d.ring})`); } };
    /** run `tick` until it returns true; fail when the activity's state stops changing */
    const until = async (what, tick, limit = 180) => { const t0 = clock; let last = '', lastT = clock;
        for (;;) { const d = await dbg(), sig = JSON.stringify([d.kind, d.phase, d.index, d.step, d.tries, d.round, d.taps, d.right, Math.round((d.turns || 0) * 4), Math.round(d.x * 2), Math.round(d.z * 2), Math.round((d.camU || 0) * 2), Math.round((d.effort || 0) * 10)]);
            if (sig !== last) { last = sig; lastT = clock; }
            armsOk(d);
            if (await tick(d)) return true;
            if (clock - lastT > STALL) { fails.push(`${mode}: stalled at "${what}" (${sig}, status "${d.status}")`); return false; }
            if (clock - t0 > limit) { fails.push(`${mode}: "${what}" took more than ${limit} s (${sig})`); return false; } } };
    await step(0.3); await shot('arrival');
    const ONLY = String(arg('only', ''));

    /** the guided tour from the arrival, as a visitor plays it: behind the flag to every stop, both activities to their
     *  awards and out by TOUR's exits; with TOUR.quit each activity is first left half-way (the tour must stay on it) */
    async function playTour() {
        const acts = { 'up-the-troll': playClimb, 'troll-beetle': playBeetle }, exits = { 'up-the-troll': TOUR.climb, 'troll-beetle': TOUR.beetle }, quit = {}, t0 = clock;
        await page.evaluate(() => spotDev.session.startTour()); let ts = await tourState();
        if (!ts) { fails.push(`${NAME}: the guided tour did not start`); return; }
        const stops = ts.n;
        while (ts && ts.state !== 'done') {
            if (clock - t0 > 1500) { fails.push(`${NAME}: the tour did not end in 1500 s (stop ${ts.i + 1} of ${ts.n}, ${ts.state}, "${ts.narr}")`); break; }
            if (ts.state === 'blocked') { fails.push(`${NAME}: the tour is blocked at stop ${ts.i + 1}`); break; }
            const id = ts.ids.find((q) => acts[q]);
            if (ts.state === 'arrive' && ts.said && ts.kind === 'activity' && id) {
                stopI = ts.i;
                if (TOUR.quit && !quit[id]) { quit[id] = true; quitNow = true; await acts[id](); quitNow = false; await step(DEPART + 4); ts = await tourState(); d = await dbg();
                    if (d.kind || !d.active) fails.push(`${NAME}: after leaving "${id}" half-way the walker was not handed back`);
                    if (ts.i !== stopI || ts.state !== 'arrive') fails.push(`${NAME}: after leaving "${id}" half-way the tour did not stay on its stop (stop ${ts.i + 1}, ${ts.state})`);
                    else if (!/skip/i.test(ts.narr)) fails.push(`${NAME}: after leaving "${id}" half-way the guide offers no way on ("${ts.narr}")`); }
                awardAt = null; await acts[id](); const back = clock; d = await dbg();
                if (awardAt == null) { fails.push(`${NAME}: "${id}" gave no award during the tour`); break; }
                if (d.kind || !d.active || d.panel) fails.push(`${NAME}: after "${id}" (${exits[id]}) the walker was not handed back`);
                let gone = null; for (let k = 0; k <= DEPART / 0.25; k++) { ts = await tourState(); if (ts.state === 'done' || (ts.i > stopI && ts.state === 'walk' && ts.speed > 0)) { gone = clock - back; break; } await step(0.25); }
                if (gone == null) fails.push(`${NAME}: ${DEPART} s after "${id}" (${exits[id]}) the guide has not left for the next stop (stop ${ts.i + 1} of ${ts.n}, ${ts.state}, "${ts.narr}")`);
                log.push({ activity: id, exit: exits[id], quitFirst: !!TOUR.quit, awardToGround: +(back - awardAt).toFixed(1), guideLeftAfter: gone == null ? null : +gone.toFixed(2), tourEnded: ts.state === 'done' });
                if (gone == null) break; continue; }
            if (ts.far > 3.5) await page.evaluate(() => { const s = spotDev.session, G = s.guide; spotDev.walkTo(G.x + 1.1, G.z + 1.1, 0, 0); });
            await step(0.5); ts = await tourState(); }
        if (ts && ts.state === 'done' && log.filter((l) => l.exit).length !== 2) fails.push(`${NAME}: the tour ended after ${log.filter((l) => l.exit).length} of the two activities`);
        log.push({ activity: 'tour', stops, seconds: +(clock - t0).toFixed(1), ended: ts?.state === 'done' });
    }

    // ------------------------------------------------------------------------------------------- Up the Troll
    let d = { kind: null }, slipTested = false, seen = new Set(), reactions = [];
    const snap = async (name) => { if (!seen.has(name)) { seen.add(name); await shot(name); } };
    const playClimb = async () => {
    await page.evaluate(() => { const a = troll.start; spotDev.walkTo(a.x, a.z + 0.4, 0, 0); }); await step(0.3); await use();
    d = await dbg(); if (d.kind !== 'climb') fails.push(`${NAME}: "Up the Troll" did not start`);
    if (d.kind === 'climb') await until('Up the Troll', async (d) => {
        if (d.kind !== 'climb') return true;
        if (quitNow && d.phase === 'climb' && d.step === 'hang' && d.index === 2) { quitNow = false; await leave(); await step(0.3); return false; }
        if (d.phase === 'climb' && d.step === 'hang' && d.want >= 0) {
            await snap(`climb-hold-${String(d.index + 1).padStart(2, '0')}`);
            if (d.index === 0) await wording('the climb');
            if (!slipTested && d.index === 5) { slipTested = true; await hand(1 - d.want); await step(0.2); await snap('climb-slip'); const e = await dbg(); if (e.step !== 'slip') fails.push(`${mode}: the wrong hand did not slip`); await step(1.2); const f = await dbg(); if (f.phase !== 'climb' || f.index !== 4) fails.push(`${mode}: a slip must slide back one hold and carry on (index ${f.index}, phase ${f.phase})`); return false; }
            await step(0.25); await hand(d.want); await step(0.2); if (d.index === 3) await snap('climb-reach'); await step(0.3); return false; }
        if (d.phase === 'pry') { await wording('the pull'); await snap(`pry-${d.tries + 1}-before`);
            if (touch || d.tries !== 1) { // hold … and, on the second pull with keys, mash
                if (touch) await page.locator('.troll-hud [data-main]').dispatchEvent('pointerdown', { pointerId: 1, pointerType: 'touch', bubbles: true }); else await page.keyboard.down('Space');
                for (let i = 0; i < 80; i++) { await step(0.1); if (i === 8) await snap(`pry-${d.tries + 1}-pulling`); if ((await dbg()).phase !== 'pry') break; }
                if (touch) await page.locator('.troll-hud [data-main]').dispatchEvent('pointerup', { pointerId: 1, pointerType: 'touch', bubbles: true }); else await page.keyboard.up('Space');
            } else for (let i = 0; i < 80; i++) { await key('Space'); await step(0.12); if ((await dbg()).phase !== 'pry') break; }
            return false; }
        if (d.phase === 'react') { const n = d.tries; if (!reactions.includes(n)) { reactions.push(n); await step(0.45); await snap(`react-${n}-a`); await step(0.55); await snap(`react-${n}-b`); await step(0.7); await snap(`react-${n}-c`); } else await step(0.2); return false; }
        if (d.phase === 'slide') { await step(0.5); await snap('slide-1'); await step(0.9); await snap('slide-2'); await step(0.9); await snap('slide-3'); await step(0.6); return false; }
        if (d.phase === 'palm') { await step(0.6); await snap('in-the-palm'); await wording('the palm'); await main('KeyE'); await step(0.3); return false; }
        if (d.phase === 'spin') { await wording('the spin'); if (!d.awarded) { await main(); await step(0.35); await snap('spin-1'); await main(); await step(0.5); await snap('spin-2'); return false; }
            await step(1.0); await snap('spin-award'); await onAward('up-the-troll');
            if (!TOUR) await side(); else if (TOUR.climb === 'down') await (touch ? side() : key('KeyE')); else if (TOUR.climb === 'leave') await leave(); else if (TOUR.climb === 'esc') await key('Escape'); /* ('stay': he takes you down after a while) */
            await step(0.3); return false; }
        if (d.phase === 'down') { await step(1.2); await snap('climb-down'); await step(0.8); return false; }
        await step(0.25); return false;
    });
    await step(0.5); d = await dbg(); await shot('after-climb'); };
    if (ONLY !== 'beetle' && !TOUR) { await playClimb(); if (!await award('up-the-troll')) fails.push(`${mode}: "Up the Troll" gave no award`);
    if (d.kind || !d.active || d.panel) fails.push(`${mode}: after "Up the Troll" the walker was not handed back (${JSON.stringify({ kind: d.kind, active: d.active, panel: d.panel })})`);
    if (reactions.length !== 3) fails.push(`${mode}: the eye reacted ${reactions.length} times, not 3`);
    if (!armSeen.n) fails.push(`${mode}: no arm was checked during "Up the Troll"`);
    log.push({ activity: 'up-the-troll', seconds: +clock.toFixed(1), slipTested, reactions, longestArm: armSeen.max }); }
    if (ONLY === 'climb') { await ctx.close(); return { mode, viewport: VIEW[mode], fails, log, peak }; }

    // ------------------------------------------------------------------------------------ The Troll's Beetle
    let t1 = clock, shortTested = false, slowSeen = false, gloveTested = false; const rounds = new Set();
    const playBeetle = async () => { t1 = clock;
    await page.evaluate(() => { const a = troll.door; spotDev.walkTo(a.x, a.z, -a.heading * 180 / Math.PI, 0); }); await step(0.3); await use();
    d = await dbg(); if (d.kind !== 'beetle') fails.push(`${NAME}: "The Troll's Beetle" did not start`);
    seen = new Set();
    if (d.kind === 'beetle') await until('The Troll\'s Beetle', async (d) => {
        if (d.kind !== 'beetle') return true;
        if (quitNow && d.phase === 'seat') { quitNow = false; await step(0.4); await leave(); await step(0.5); return false; }
        if (d.phase === 'seat') { await step(0.4); await snap('seat'); await wording('the seat');
            if (!gloveTested) { gloveTested = true; await side(); await step(1.2); await snap('glovebox'); const t = await page.evaluate(() => document.querySelector('.troll-pop')?.textContent || ''); if (!/legend/i.test(t)) fails.push(`${mode}: the glovebox line does not say it is a legend ("${t}")`); await side(); await step(0.6); }
            await main(); { const last = await page.evaluate(() => trollSounds.at(-1)?.kind); if (last !== 'beetle-horn') fails.push(`${NAME}: the horn does not sound in the press itself (last sound: ${last})`); }
            await step(0.15); await snap('horn'); return false; }
        if (d.phase === 'wake') { await step(0.9); await snap('wake-dust'); await step(0.9); await snap('wake-grip'); await step(1.2); await snap('wake-lift'); await step(1.4); return false; }
        if (d.phase === 'drum') {
            if (d.slow > 1) slowSeen = true;
            if (d.step === 'listen') { if (!rounds.has(d.round + '/' + d.slow)) { rounds.add(d.round + '/' + d.slow); await step(0.5); await snap(`drum-${d.round + 1}${d.slow > 1 ? '-slower' : ''}-listen`); } if (d.played === 1) await snap(`drum-${d.round + 1}${d.slow > 1 ? '-slower' : ''}-tap`); await step(0.1); return false; }
            if (d.step === 'answer' && d.taps === 0) { await wording('the answer'); const times = d.times, n = !shortTested && d.round === 0 ? times.length - 1 : times.length; shortTested = true;
                await step(0.3);
                for (let i = 0; i < n; i++) { await main(); if (i === 1) { await step(0.1); await snap(`drum-${d.round + 1}${d.slow > 1 ? '-slower' : ''}-answer`); if (i + 1 < n) await step(times[i + 1] - times[i] - 0.1); } else if (i + 1 < n) await step(times[i + 1] - times[i]); }
                await step(0.2); return false; }
            await step(0.2); if (d.step === 'right') await snap(`drum-${d.round + 1}-right`); if (d.step === 'wrong') await snap(`drum-${d.round + 1}-wrong`); return false; }
        if (d.phase === 'down') { await step(1.0); await snap('set-down'); await step(0.6); return false; }
        if (d.phase === 'offer') { await step(1.2); await snap('offer'); await wording('the offer'); await main('KeyE'); await step(0.3); return false; }
        if (d.phase === 'out') { await step(0.5); return false; }
        if (d.phase === 'walk') { await snap('walk'); // on foot round his beard to the open hand: the walker's own forward input
            const goTo = async (tx, tz, r) => { let best = Infinity, since = 0; for (let i = 0; i < 300; i++) { const far = await page.evaluate(([tx, tz, touch]) => { const s = spotDev.session, c = s.ctl; c.heading = Math.atan2(-(tx - c.x), -(tz - c.z)); c.pitch = -0.25; if (touch) s.input.touch.throttle = 1; return Math.hypot(tx - c.x, tz - c.z); }, [tx, tz, touch]);
                if (far < r || (await dbg()).phase !== 'walk') break; if (far < best - 0.05) { best = far; since = 0; } else if (++since > 25) { fails.push(`${NAME}: the walk to his hand is blocked ${far.toFixed(1)} m from (${tx.toFixed(1)}, ${tz.toFixed(1)}) ${await page.evaluate(() => { const s = spotDev.session, c = s.ctl, G = s.guide; return JSON.stringify({ at: [c.x, c.z].map((n) => +n.toFixed(2)), active: c.active, guide: G ? [G.x, G.z].map((n) => +n.toFixed(2)) : null, tour: s.tour?.state, keys: [...(s.input?.keys || [])] }); })}`); break; } await step(0.2); } };
            if (!touch) await page.keyboard.down('KeyW');
            const w = await page.evaluate(() => ({ p: troll.palm, a: troll.start }));
            const dr = await page.evaluate(() => troll.door); // clear of the car's nose, across the plaza, then up his fingers
            await goTo(dr.x - Math.sin(dr.heading) * 5, dr.z - Math.cos(dr.heading) * 5, 0.6); await goTo(w.a.x, w.a.z + 1.5, 0.6); await snap('walk-to-hand'); await goTo(w.a.x, w.a.z, 0.4); await goTo(w.p.x, w.p.z, 2.4);
            if (!touch) await page.keyboard.up('KeyW'); else await page.evaluate(() => { spotDev.session.input.touch.throttle = 0; });
            await step(0.2); return false; }
        if (d.phase === 'sit') { await step(0.4); return false; }
        if (d.phase === 'pose') { await step(0.75); await snap('photo-flash'); await step(1.6); await snap('photo-pose'); await wording('the pose'); await onAward('troll-beetle');
            if (TOUR?.beetle === 'leave') await leave(); else if (TOUR?.beetle === 'esc') await key('Escape'); else await main('KeyE');
            await step(0.3); return false; }
        await step(0.25); return false;
    }, 300);
    await step(0.6); d = await dbg(); await shot('after-beetle'); };
    if (TOUR) { await playTour(); await ctx.close(); return { mode: NAME, viewport: VIEW[mode], fails, log, peak }; }
    await playBeetle();
    if (!await award('troll-beetle')) fails.push(`${mode}: "The Troll's Beetle" gave no award`);
    if (d.kind || !d.active || d.panel) fails.push(`${mode}: after "The Troll's Beetle" the walker was not handed back (${JSON.stringify({ kind: d.kind, active: d.active, panel: d.panel })})`);
    if (!slowSeen) fails.push(`${mode}: after a short answer he did not drum the round again slower`);
    // the sounds: each on its beat's own update (the tap with its flash, the thud as the wheels land, the lid as it shuts)
    const snd = await page.evaluate(() => trollSounds), of = (k) => snd.filter((q) => q.kind === k), need = (k, n, what) => { if (of(k).length < n) fails.push(`${NAME}: ${what} sounded ${of(k).length} times, not ${n}${n > 1 ? ' or more' : ''} ("${k}")`); };
    need('beetle-horn', 12, 'the horn'); need('bonnet-tap', 12, 'his taps on the bonnet'); need('metal-creak', 3, 'the creak of the car'); need('car-thud', 1, 'the car set down'); need('shutter', 1, 'the photo'); need('troll-rumble', 3, 'his rumble');
    if (ONLY !== 'beetle') { need('stone-lid', 2, 'his eyelid'); need('dust-puff', 1, 'the puff of dust'); need('hubcap-spin', 2, 'the spinning hubcap'); need('grit-slip', 1, 'the slip'); need('hand-pat', 12, 'a hand on a hold'); need('land', 1, 'the landing in his palm'); }
    if (of('bonnet-tap').some((q) => q.flash !== 1)) fails.push(`${NAME}: a tap sounded on another update than its flash`);
    if (of('car-thud').some((q) => q.lift > 0.06)) fails.push(`${NAME}: the set-down thud came before the wheels were down (lift ${of('car-thud')[0].lift})`);
    if (of('stone-lid').some((q) => q.lidTo !== 1)) fails.push(`${NAME}: the eyelid sounded without the lid closing`);
    const pans = of('bonnet-tap').map((q) => q.pan), kinds = {}; for (const q of snd) kinds[q.kind] = (kinds[q.kind] || 0) + 1;
    log.push({ activity: 'troll-beetle', seconds: +(clock - t1).toFixed(1), shortTested, slowSeen, gloveTested, sounds: kinds, tapPan: pans.length ? [+Math.min(...pans).toFixed(2), +Math.max(...pans).toFixed(2)] : null });
    if (peak.triangles > BUDGET.triangles || peak.drawCalls > BUDGET.drawCalls) fails.push(`${mode}: frame over budget (${peak.triangles} triangles, ${peak.drawCalls} draw calls)`);
    await ctx.close();
    return { mode, viewport: VIEW[mode], fails, log, peak };
}

(async () => {
    await new Promise((r) => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
    const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
    const results = [];
    const runs = MODES.flatMap((m) => m === 'tour' ? TOURS.filter((t) => !arg('tour', '') || t.name === arg('tour', '')).map((t) => ['keys', t]) : [[m, null]]);
    for (const [mode, tour] of runs) { if (!VIEW[mode]) { console.error(`unknown mode ${mode}`); process.exitCode = 1; continue; }
        const r = await playMode(browser, port, mode, tour); results.push(r);
        console.log(`${r.fails.length ? 'FAIL' : 'ok  '} ${r.mode.padEnd(10)} ${r.log.map((l) => l.exit ? `${l.activity} (${l.exit}${l.quitFirst ? ', left half-way first' : ''}): guide left ${l.guideLeftAfter} s after the ground${l.tourEnded ? ', tour ended' : ''}` : `${l.activity} ${l.seconds} s`).join(' · ')} · peak ${r.peak.triangles.toLocaleString('en')} triangles / ${r.peak.drawCalls} draw calls`);
        for (const f of r.fails) console.log('     ' + f); }
    await browser.close(); server.close();
    fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ hour: HOUR, results }, null, 1));
    if (results.some((r) => r.fails.length)) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
