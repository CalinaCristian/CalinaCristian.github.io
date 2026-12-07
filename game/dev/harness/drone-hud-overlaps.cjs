// The drone HUD's on-screen parts on a touch screen, and every pair of them that overlaps (shared by
// drone-hud-layout-check.cjs and visit-touch-check.cjs). Decorations (the frame corners, the horizon line and reticle)
// are left out; the flight notice counts while it shows.
async function droneHudOverlaps(page) {
    return page.evaluate(() => {
        const parts = [], seen = (el, fading) => { if (!el) return null; const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (r.width < 1 || r.height < 1 || cs.display === 'none' || cs.visibility === 'hidden' || (!fading && +cs.opacity === 0)) return null; for (let p = el.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.display === 'none' || s.visibility === 'hidden') return null; } return r; };
        const add = (name, el, fading) => { const r = seen(el, fading); if (r) parts.push({ name, x: Math.round(r.left), y: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }); };
        const q = (s) => document.querySelector(s);
        for (const c of document.querySelectorAll('#drone-hud .dr-top > *')) add('top:' + (c.className.split(' ').find((k) => k !== 'dr-chip') || c.className), c);
        add('compass', q('#drone-hud .dr-compass')); add('gimbal', q('#drone-hud .dr-gimbal')); add('gimbal label', q('#drone-hud .dr-gimbal span')); add('ALT', q('#drone-hud .dr-left')); add('DIST', q('#drone-hud .dr-right'));
        add('notice', q('#drone-hud .dr-warn.show'), true); // (counted while it fades in) add('modes', q('#drone-hud .dr-modes')); add('actions', q('#drone-hud .dr-acts')); add('ring', q('#drone-hud .dr-stick'));
        add('minimap', q('body:not(.in-spot) #hud > .bottom-left #minimap')); add('minimap', q('#spot-ui .sp-mini'));
        add('menu ☰', q('#pause-btn')); for (const b of document.querySelectorAll('#explore-bar button')) add('bar:' + b.dataset.x, b); add('camera', q('.photo-open'));
        const W = innerWidth, H = innerHeight, bad = [];
        for (const p of parts) if (p.x < 0 || p.y < 0 || p.r > W || p.b > H) bad.push(`${p.name} off screen ${JSON.stringify(p)}`);
        for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { const a = parts[i], b = parts[j];
            if (a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b) bad.push(`${a.name} [${a.x},${a.y} ${a.r - a.x}x${a.b - a.y}] overlaps ${b.name} [${b.x},${b.y} ${b.r - b.x}x${b.b - b.y}]`); }
        return { viewport: `${W}x${H}`, parts: parts.map((p) => p.name), overlaps: bad };
    });
}
module.exports = { droneHudOverlaps };
