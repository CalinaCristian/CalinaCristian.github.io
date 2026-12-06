// Touch devices build every district in a fresh page (spec 10 R10.5a). A phone browser ends a page whose memory peaks
// while a second district is built over the first one; a new page starts each build from a clean heap.
// The travel target and the run's state cross the reload in sessionStorage; the page then boots straight into the target.
// A reload keeps the browser process, so the leaving page first hands back its geometry memory and GL context
// (`releasePage`). Before it leaves, the saved session is moved to the destination (save.commitTravel): Continue then
// opens the destination, never the end of the district just finished.
// The record stays until the destination has been drawn for a few seconds (`settle`): a page the browser ends while it
// builds, or on its first frames, comes back here and tries the same target again (MAX_TRIES) instead of opening the
// menu. Such a page, one that ended while playing, and one whose GL context was lost, mark the device for the light
// profile (`bootProfile`, spec 10 R10.5c), which the next pages run.
const KEY = 'dmcv.travel.v1', TTL = 2 * 60 * 1000, MAX_TRIES = 3;
const ALIVE = 'dmcv.alive.v1', ALIVE_TTL = 10 * 60 * 1000;      // sessionStorage: a page of this tab is in play (heartbeat)
const LEAN = 'dmcv.lean.v1', LEAN_TTL = 3 * 24 * 3600 * 1000;   // localStorage: this device runs the light profile
const CTX = 'dmcv.ctxlost.v1', CTX_WINDOW = 5 * 60 * 1000, CTX_MAX = 2; // sessionStorage: automatic recoveries of a lost GL context
const SETTLE_RENDERS = 90, SETTLE_MS = 6000;
const PHASES = ['leave', 'boot', 'build', 'built', 'frames'];
const TODS = /^(now|real|dawn|rush|noon|day|golden|sunset|dusk|night|h\d{1,2}(\.\d+)?)$/;
const parse = (storage, key) => { try { return JSON.parse(storage.getItem(key) || 'null'); } catch { return null; } };
const put = (storage, key, value) => { try { storage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
const drop = (storage, key) => { try { storage.removeItem(key); } catch { /* ignore */ } };
const tell = (phase, detail = {}) => { try { dispatchEvent(new CustomEvent('dmcv:travel', { detail: { phase, ...detail } })); } catch { /* no DOM */ } };

/** the pending travel record, or null when absent, stale or malformed */
export function readTravel(storage, now = Date.now()) {
    const t = parse(storage, KEY);
    if (t?.v !== 1 || !Number.isFinite(t.t) || now - t.t > TTL || t.t > now + 60000) return null;
    if (!(Number.isInteger(t.chapter) && t.chapter >= 0) && typeof t.roam !== 'string' && t.resume !== true) return null;
    if ((t.tries | 0) >= MAX_TRIES) return null;
    return t;
}

/** What the last page of this tab left behind, read once at boot before anything is built.
 *  `ended`: that page was ended by the browser ({ during: 'travel' | 'restore' | 'play', phase, tries }), else null.
 *  `lean`: this page runs the light profile (a page ended, or the device is marked from an earlier one). */
export function bootProfile(session, local, now = Date.now()) {
    const travel = parse(session, KEY), alive = parse(session, ALIVE), kept = parse(local, LEAN);
    const fresh = (r, ttl) => r?.v === 1 && Number.isFinite(r.t) && now - r.t <= ttl && r.t <= now + 60000;
    let ended = null;
    // a record a page already took (tries ≥ 1) and did not leave in the open (pagehide marks `left`): that page was ended
    if (fresh(travel, TTL) && (travel.tries | 0) >= 1 && !travel.left) ended = { during: travel.resume ? 'restore' : 'travel', phase: PHASES.includes(travel.phase) ? travel.phase : 'boot', tries: travel.tries | 0 };
    else if (fresh(alive, ALIVE_TTL)) ended = { during: 'play', phase: 'play', tries: 0 };
    const marked = fresh(kept, LEAN_TTL);
    return { lean: !!ended || marked, reason: ended ? ended.during : marked ? 'kept' : null, ended };
}
/** mark this device for the light profile (kept LEAN_TTL; choosing a quality in the settings clears it) */
export function rememberLean(local, why, now = Date.now()) { return put(local, LEAN, { v: 1, t: now, why: String(why || '').slice(0, 16) }); }
export function forgetLean(local) { drop(local, LEAN); }

/** the run state that is not in the saved progress: carried to the next page as plain data */
export function captureCarry(g) {
    const cond = g.travelConditions?.() || {};
    let stats = null; try { stats = JSON.parse(JSON.stringify(g.stats || null)); } catch { stats = null; }
    return { visited: [...(g.visited || [])], fuel: Number.isFinite(g.fuel) ? g.fuel : null, stats, honks: g.honks || 0, headlights: g.headlights ?? 'auto',
        tod: cond.tod || 'now', weather: cond.weather || 'live', season: cond.season || 'auto' };
}

export function applyCarry(g, c) {
    if (!c) return;
    for (const id of Array.isArray(c.visited) ? c.visited : []) g.visited.add(id);
    if (Number.isFinite(c.fuel) && c.fuel >= 0) g.fuel = c.fuel;
    if (c.stats && typeof c.stats === 'object' && g.stats) Object.assign(g.stats, c.stats);
    g.honks = Number.isFinite(c.honks) ? c.honks : 0;
    if (c.headlights === true || c.headlights === false || c.headlights === 'auto') g.headlights = c.headlights;
}

/** Free what the leaving page holds outside the collected heap, at once: every geometry / instance / world-data buffer
 *  is detached (ArrayBuffer.transfer) and the GL context is dropped. The page is unusable afterwards. Returns the
 *  number of buffers released. */
export function releasePage(g) {
    let n = 0; const seen = new Set();
    const detach = (a) => {
        const b = a?.buffer;
        if (!(b instanceof ArrayBuffer) || b.byteLength < 4096 || typeof b.transfer !== 'function') return;
        try { b.transfer(0); n++; } catch { /* already detached / not transferable */ }
    };
    const walk = (o, depth) => {
        if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
        if (ArrayBuffer.isView(o)) return detach(o);
        if (depth > 0) for (const v of Array.isArray(o) ? o : Object.values(o)) if (v && typeof v === 'object') walk(v, depth - 1);
    };
    const scene = (root) => root?.traverse?.((o) => {
        const ge = o.geometry;
        if (ge) { for (const a of Object.values(ge.attributes || {})) detach(a.array || a.data?.array); detach(ge.index?.array); }
        detach(o.instanceMatrix?.array); detach(o.instanceColor?.array);
    });
    try { scene(g.scene); } catch { /* ignore */ }
    try { walk(g.world, 4); } catch { /* ignore */ }
    try { const r = g.renderer || g.r3d?.renderer; r?.dispose?.(); r?.forceContextLoss?.(); } catch { /* ignore */ }
    return n;
}

/** Leave for `target` ({ chapter: index } or { roam: districtId, tod, weather, season }) through a reload.
 *  Returns false when this page keeps going (not a touch device, no district built yet, storage unavailable).
 *  onLeave runs once the page is committed to leaving, before its memory is released. */
export function leaveForFreshPage(g, target, onLeave = null) {
    if (!g.freshPageTravel || !g.world) return false;
    if (!put(sessionStorage, KEY, { v: 1, t: Date.now(), tries: 0, phase: 'leave', ...target, fromCity: g.city?.id || null, carry: captureCarry(g) }) || !readTravel(sessionStorage)) return false;
    g.explore?.hooks?.abortDrone?.(); try { g.photo?.close?.(); } catch { /* ignore */ }
    document.getElementById('loading')?.classList.add('show');
    g.leaving = true; // (the frame loop stops: nothing draws from released buffers)
    drop(sessionStorage, ALIVE);
    try { onLeave?.(); } catch { /* ignore */ }
    // Continue now opens the destination: a page ended on the way does not send the player back to redo the last goal
    try { g.save?.commitTravel?.(target); } catch { /* ignore */ }
    tell('leave', { kind: typeof target.roam === 'string' ? 'roam' : 'chapter' });
    // one painted frame of the loading screen, then release and give the browser a moment to return the memory
    setTimeout(() => { releasePage(g); setTimeout(() => location.reload(), 400); }, 60);
    return true;
}

/** the destination counts as reached once it has been drawn for a while: until then the record keeps the retry */
function settle(g, patch, done) {
    const frame = () => g.renderer?.info?.render?.frame || 0;
    const f0 = frame(), t0 = performance.now(); let shown = false;
    const timer = setInterval(() => {
        if (g.leaving) { clearInterval(timer); return; }
        const n = frame() - f0;
        if (!shown && n >= 10) { shown = true; patch({ phase: 'frames' }); }
        if (n < SETTLE_RENDERS || performance.now() - t0 < SETTLE_MS) return;
        clearInterval(timer); done();
        tell('arrived', { ms: Math.round(performance.now() - t0), tries: g.travelRetry | 0 });
    }, 500);
}

/** At boot: enter the pending target. Returns the promise of the entry, or null when there is none. */
export function resumeTravel(g, { save, cities, weathers }) {
    const t = readTravel(sessionStorage);
    const clear = () => drop(sessionStorage, KEY);
    const reveal = () => document.documentElement.classList.remove('travel-boot');
    if (!t) { clear(); reveal(); return null; }
    const tries = t.tries | 0;
    // keep the record while this page builds and first draws: a page the browser ends then comes back here and tries again
    const patch = (p) => { const cur = parse(sessionStorage, KEY); if (cur?.v === 1) put(sessionStorage, KEY, { ...cur, ...p }); };
    put(sessionStorage, KEY, { ...t, t: Date.now(), tries: tries + 1, phase: 'boot', left: false });
    g.travelRetry = tries;
    const c = t.carry || {}, tod = TODS.test(c.tod) ? c.tod : 'now', weather = weathers.includes(c.weather) ? c.weather : 'live';
    const season = ['spring', 'summer', 'autumn', 'winter'].includes(c.season) ? c.season : 'auto';
    const $ = (s) => document.querySelector(s);
    // a page opened by a reload has no user gesture yet: sound starts on the first touch / key
    const wake = () => { g.audio.resume(); if (g.audio.ctx?.state === 'running') for (const e of ['touchend', 'click', 'keydown']) removeEventListener(e, wake, true); };
    for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, wake, true);
    const enter = async () => {
        await save?.ready;
        await new Promise((r) => setTimeout(r, tries ? 1500 : 300)); // (let the browser finish returning the last page's memory)
        patch({ phase: 'build' });
        if (t.resume === true) return await save.restore(g); // (a lost GL context: back where the page was)
        applyCarry(g, c);
        if (typeof t.roam === 'string') {
            const opts = { tod: TODS.test(t.tod) ? t.tod : tod, weather: weathers.includes(t.weather) ? t.weather : weather, season: t.season ?? season };
            return await (typeof g.explore?.roam === 'function' ? g.explore.roam(t.roam, opts) : g.startFreeRoam(t.roam, opts));
        }
        const ch = g.chapters?.[t.chapter]; if (!ch || !cities[ch.city]?.districts?.[ch.district]) return false;
        g._menuTod = tod; g.weatherOverride = weather === 'live' ? null : weather; g.r3d.setSeason?.(season === 'auto' ? null : season);
        g.started = true; g.audio.init(); g.audio.resume();
        $('#menu').classList.remove('show'); $('#hud').classList.add('show'); document.body.classList.add('playing');
        g.startTime = performance.now();
        const ok = await g.enterChapter(t.chapter, { initial: true });
        if (ok && t.fromCity && t.fromCity !== ch.city && ch.city === 'seattle') g.hud.achievement('flight');
        return ok;
    };
    return (async () => {
        let ok = false;
        try { ok = await enter(); } catch (e) { console.error('[travel] resume', e); ok = false; } finally { reveal(); }
        if (!ok) { clear(); return ok; }
        patch({ phase: 'built' });
        settle(g, patch, clear);
        return ok;
    })();
}

/** The page's own exits and losses (called once at boot):
 *  - a page that leaves in the open (reload, navigation, tab closed) says so, so the next boot does not take it for a
 *    page the browser ended; a page in play keeps a heartbeat that a page ended in the foreground leaves behind;
 *  - a lost GL context does not leave a dead picture: the session is saved and the page reloads into the same place. */
export function watchPage(g, save) {
    let beat = 0;
    const alive = () => { if (g.started && !g.leaving && !document.hidden && g.state !== 'menu') put(sessionStorage, ALIVE, { v: 1, t: Date.now() }); };
    const gone = () => drop(sessionStorage, ALIVE);
    setInterval(() => { if (Date.now() - beat > 15000) { beat = Date.now(); alive(); } }, 2000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) gone(); else { beat = Date.now(); alive(); } }); // (a hidden tab the browser discards was not ended in play)
    addEventListener('pagehide', () => { gone(); const cur = parse(sessionStorage, KEY); if (cur?.v === 1 && !g.leaving) put(sessionStorage, KEY, { ...cur, left: true }); });
    const canvas = g.renderer?.domElement; if (!canvas) return;
    let lost = false;
    const recover = async () => {
        if (g.leaving) return;
        if (document.hidden) { document.addEventListener('visibilitychange', recover, { once: true }); return; } // (reload when the player is back)
        const now = Date.now(), seen = parse(sessionStorage, CTX), count = seen && now - seen.t < CTX_WINDOW ? seen.n | 0 : 0;
        if (count >= CTX_MAX) { contextNotice(); return; } // (it keeps happening: the player decides)
        put(sessionStorage, CTX, { n: count + 1, t: now });
        const playing = !!g.started && g.state !== 'menu';
        if (playing) { try { await Promise.race([save.saveSession('context-lost'), new Promise((r) => setTimeout(r, 1500))]); } catch { /* ignore */ } }
        g.leaving = true; save._restoring = true; gone();
        document.getElementById('loading')?.classList.add('show');
        if (playing && save.hasSession()) put(sessionStorage, KEY, { v: 1, t: Date.now(), tries: 0, phase: 'leave', resume: true });
        tell('context', { hidden: lost === 'hidden', playing });
        setTimeout(() => location.reload(), 150);
    };
    canvas.addEventListener('webglcontextlost', (e) => {
        if (g.leaving || lost) return; // (releasePage drops the context on purpose)
        e.preventDefault(); lost = document.hidden ? 'hidden' : 'shown'; g.contextLost = true;
        if (lost === 'shown') rememberLean(localStorage, 'context'); // (dropped in view: the browser was short of memory)
        setTimeout(recover, 400);
    });
    // a page brought back from the back/forward cache with a dead context, or after it had left: start clean
    addEventListener('pageshow', (e) => { if (e.persisted && (g.leaving || g.renderer?.getContext?.()?.isContextLost?.())) location.reload(); });
}
function contextNotice() {
    if (document.getElementById('gl-lost')) return;
    const box = document.createElement('div'); box.id = 'gl-lost'; box.setAttribute('role', 'alertdialog');
    box.style.cssText = 'position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;padding:24px;background:#050914;color:#e2e8f0;font:16px/1.45 system-ui,sans-serif;text-align:center';
    const p = document.createElement('p'); p.textContent = 'The browser dropped the game\'s graphics more than once. Your progress is saved. Closing other tabs or apps frees memory.';
    const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = 'Reload the game'; b.onclick = () => { drop(sessionStorage, CTX); location.reload(); };
    box.append(p, b); document.body.appendChild(box);
}
