// Touch devices build every district in a fresh page (spec 10). A phone browser ends a page whose memory peaks while a
// second district is built over the first one's uncollected garbage; a new page starts each build from a clean heap.
// The travel target and the run's state cross the reload in sessionStorage; the page then boots straight into the target.
// A reload keeps the browser process, so the leaving page first hands back its geometry memory and GL context
// (`releasePage`). The record stays until the target is entered: when the browser ends the page mid-build and reloads
// it, the next page tries the same target again (MAX_TRIES) instead of opening the menu.
const KEY = 'dmcv.travel.v1', TTL = 2 * 60 * 1000, MAX_TRIES = 3;
const TODS = /^(now|real|dawn|rush|noon|day|golden|sunset|dusk|night|h\d{1,2}(\.\d+)?)$/;

/** the pending travel record, or null when absent, stale or malformed */
export function readTravel(storage, now = Date.now()) {
    try {
        const t = JSON.parse(storage.getItem(KEY) || 'null');
        if (t?.v !== 1 || !Number.isFinite(t.t) || now - t.t > TTL || t.t > now + 60000) return null;
        if (!(Number.isInteger(t.chapter) && t.chapter >= 0) && typeof t.roam !== 'string') return null;
        if ((t.tries | 0) >= MAX_TRIES) return null;
        return t;
    } catch { return null; }
}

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
    const drop = (a) => {
        const b = a?.buffer;
        if (!(b instanceof ArrayBuffer) || b.byteLength < 4096 || typeof b.transfer !== 'function') return;
        try { b.transfer(0); n++; } catch { /* already detached / not transferable */ }
    };
    const walk = (o, depth) => {
        if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
        if (ArrayBuffer.isView(o)) return drop(o);
        if (depth > 0) for (const v of Array.isArray(o) ? o : Object.values(o)) if (v && typeof v === 'object') walk(v, depth - 1);
    };
    const scene = (root) => root?.traverse?.((o) => {
        const ge = o.geometry;
        if (ge) { for (const a of Object.values(ge.attributes || {})) drop(a.array || a.data?.array); drop(ge.index?.array); }
        drop(o.instanceMatrix?.array); drop(o.instanceColor?.array);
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
    try {
        sessionStorage.setItem(KEY, JSON.stringify({ v: 1, t: Date.now(), tries: 0, ...target, fromCity: g.city?.id || null, carry: captureCarry(g) }));
        if (!readTravel(sessionStorage)) return false;
    } catch { return false; }
    g.explore?.hooks?.abortDrone?.(); try { g.photo?.close?.(); } catch { /* ignore */ }
    document.getElementById('loading')?.classList.add('show');
    g.leaving = true; // (the frame loop stops: nothing draws from released buffers)
    try { onLeave?.(); } catch { /* ignore */ }
    // one painted frame of the loading screen, then release and give the browser a moment to return the memory
    setTimeout(() => { releasePage(g); setTimeout(() => location.reload(), 400); }, 60);
    return true;
}

/** At boot: enter the pending target. Returns the promise of the entry, or null when there is none. */
export function resumeTravel(g, { save, cities, weathers }) {
    const t = readTravel(sessionStorage);
    const clear = () => { try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } };
    const done = () => { clear(); document.documentElement.classList.remove('travel-boot'); };
    if (!t) { done(); return null; }
    const tries = t.tries | 0;
    // keep the record while this page builds: a page the browser ends mid-build comes back here and tries again
    try { sessionStorage.setItem(KEY, JSON.stringify({ ...t, t: Date.now(), tries: tries + 1 })); } catch { /* ignore */ }
    g.travelRetry = tries;
    const c = t.carry || {}, tod = TODS.test(c.tod) ? c.tod : 'now', weather = weathers.includes(c.weather) ? c.weather : 'live';
    const season = ['spring', 'summer', 'autumn', 'winter'].includes(c.season) ? c.season : 'auto';
    const $ = (s) => document.querySelector(s);
    // a page opened by a reload has no user gesture yet: sound starts on the first touch / key
    const wake = () => { g.audio.resume(); if (g.audio.ctx?.state === 'running') for (const e of ['touchend', 'click', 'keydown']) removeEventListener(e, wake, true); };
    for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, wake, true);
    return (async () => {
        try {
            await save?.ready;
            await new Promise((r) => setTimeout(r, tries ? 1500 : 300)); // (let the browser finish returning the last page's memory)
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
        } catch (e) { console.error('[travel] resume', e); return false; } finally { done(); }
    })();
}
