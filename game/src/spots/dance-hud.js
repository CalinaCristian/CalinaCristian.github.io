// The rhythm game's screen: one canvas (the note highway, the crowd-energy meter, score, combo, rating pops), four
// transparent pads over it on a phone, and the grade card. The canvas is the truth when the sound is off. Drawing
// allocates nothing per frame: every text that changes is cached until its value changes.
import { LANES, LEVELS, ENERGY, RATING, HOLDING, PENDING, MISSED, SKIPPED, DROPPED, multiplierOf } from './dance-circle.js';

export const LANE_COLOUR = ['#58b7ff', '#c58bff', '#ffd166', '#ff7a8a'];
/** one key per lane, in the lanes' own left-to-right order */
export const LANE_KEY = ['D', 'F', 'J', 'K'];
const LANE_NAME = ['LEFT', 'SPIN · hold', 'CLAP', 'RIGHT'];
const POP = { perfect: ['PERFECT', '#ffe27a'], good: ['GOOD', '#8fe39a'], early: ['EARLY', '#8fc7ff'], late: ['LATE', '#8fc7ff'], miss: ['MISS', '#ff6b6b'], held: ['HELD!', '#c58bff'], drop: ['LET GO', '#ff6b6b'] };
/** beats of highway above the hit line */
export const LEAD_BEATS = 2.5;
const CSS = `.dance-hud{position:absolute;inset:0;pointer-events:none;font:14px/1.3 system-ui;color:#fff;user-select:none;-webkit-user-select:none}
.dance-hud canvas{position:absolute;inset:0;width:100%;height:100%}
.dance-pad{position:absolute;margin:0;padding:0;border:0;border-radius:14px;background:transparent;pointer-events:auto;touch-action:none;-webkit-tap-highlight-color:transparent;outline:0}
.dance-sync{position:absolute;right:14px;bottom:30px;display:flex;align-items:center;gap:6px;padding:5px 8px;border-radius:9px;background:#10161cc9;color:#c9c5ba;font:12px system-ui;pointer-events:auto}
#spot-ui .dance-hud [hidden]{display:none}
#spot-ui:has(.dance-hud) .sp-help{visibility:hidden}
@media(max-height:500px){#spot-ui .sp-participation.dance-panel h2{display:none}#spot-ui .sp-participation.dance-panel{padding:6px}}
.dance-sync button{width:26px;height:26px;border:0;border-radius:6px;background:#414b54;color:#fff;font:700 15px system-ui;cursor:pointer}
.dance-grade{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);box-sizing:border-box;width:min(400px,calc(100vw - 24px));max-height:calc(100dvh - 16px);overflow:auto;padding:16px 18px;border:1px solid #cdb16b;border-radius:14px;background:#141b22f7;pointer-events:auto;text-align:center;box-shadow:0 12px 40px #000a}
.dance-grade h3{margin:0;font:700 15px system-ui;letter-spacing:.08em;text-transform:uppercase;color:#cdb16b}
.dance-grade .letter{font:800 84px/1 Georgia,serif;margin:4px 0 0;color:#ffe27a;text-shadow:0 0 24px #ffd36b66}
.dance-grade .verdict{margin:2px 0 8px;font:600 15px system-ui}
.dance-grade blockquote{margin:8px 0;padding:7px 10px;border-radius:9px;background:#0f151b;border-left:3px solid #b3262e;text-align:left}
.dance-grade blockquote b{display:block;font:600 15px/1.35 Georgia,serif}.dance-grade blockquote small{display:block;color:#c9c5ba;font:italic 13px/1.3 system-ui}
.dance-grade dl{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:10px 0}
.dance-grade dl div{padding:6px 2px;border-radius:8px;background:#0f151b}.dance-grade dt{font:600 11px system-ui;letter-spacing:.05em;text-transform:uppercase}.dance-grade dd{margin:0;font:700 20px system-ui}
.dance-grade p{margin:6px 0;color:#d9d5ca}
.dance-grade nav{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:12px}
.dance-grade button{min-height:44px;padding:9px 16px;border:0;border-radius:8px;background:#fbbf24;color:#211b0b;font:700 14px system-ui;cursor:pointer}
.dance-grade button.quiet{background:#414b54;color:#fff}.dance-grade button:focus-visible{outline:3px solid #fff;outline-offset:2px}
@media(max-height:500px){.dance-grade{padding:10px 14px}.dance-grade .letter{font-size:52px}.dance-grade dl{margin:6px 0}.dance-grade blockquote{margin:5px 0}}
#spot-ui .sp-participation.dance-panel{left:12px;top:var(--sp-activity-top,100px);bottom:auto;width:auto;max-width:min(330px,calc(100vw - 24px));padding:6px 8px 6px 12px;display:flex;align-items:center;gap:10px;background:#182027d9;overflow:visible}
#spot-ui .sp-participation.dance-panel h2{font-size:14px;margin:0;white-space:nowrap}
#spot-ui .sp-participation.dance-panel :is(p,progress,[data-action]){display:none}
#spot-ui .sp-participation.dance-panel nav{margin:0;flex-wrap:nowrap}
#spot-ui .sp-participation.dance-panel button[data-leave]{min-height:36px;padding:6px 12px}
body.touch #spot-ui .sp-participation.dance-panel button[data-leave]{min-height:44px}`;

function icon(c, lane, x, y, r) {
    c.beginPath();
    if (lane === 0 || lane === 3) { const d = lane ? 1 : -1; c.moveTo(x + d * r, y); c.lineTo(x - d * r * .1, y - r * .9); c.lineTo(x - d * r * .1, y - r * .35); c.lineTo(x - d * r, y - r * .35); c.lineTo(x - d * r, y + r * .35); c.lineTo(x - d * r * .1, y + r * .35); c.lineTo(x - d * r * .1, y + r * .9); c.closePath(); c.fill(); }
    else if (lane === 1) { c.lineWidth = r * .34; c.arc(x, y, r * .72, -Math.PI * .1, Math.PI * 1.45); c.stroke(); c.beginPath(); const ax = x + r * .72 * Math.cos(-Math.PI * .1), ay = y + r * .72 * Math.sin(-Math.PI * .1); c.moveTo(ax - r * .5, ay - r * .12); c.lineTo(ax + r * .42, ay - r * .2); c.lineTo(ax + r * .05, ay + r * .62); c.closePath(); c.fill(); }
    else { c.lineWidth = r * .26; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, i = k % 2 ? .5 : .38; c.moveTo(x + Math.cos(a) * r * i, y + Math.sin(a) * r * i); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke(); c.beginPath(); c.arc(x, y, r * .2, 0, Math.PI * 2); c.fill(); }
}
function box(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }

/**
 * @param {{ parent: HTMLElement, touch: boolean, onPress: (lane, timeStamp) => void, onRelease: (lane, timeStamp) => void, onOffset: (delta) => void }} o
 */
export function danceHud({ parent, touch, onPress, onRelease, onOffset }) {
    if (!document.getElementById('dance-hud-css')) { const st = document.createElement('style'); st.id = 'dance-hud-css'; st.textContent = CSS; document.head.append(st); }
    const el = document.createElement('div'); el.className = 'dance-hud';
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d'); el.append(canvas);
    const pads = LANES.map((name, lane) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dance-pad'; b.dataset.lane = String(lane); b.setAttribute('aria-label', LANE_NAME[lane]); b.hidden = !touch;
        const down = (e) => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ } onPress(lane, e.timeStamp); };
        const up = (e) => { e.preventDefault(); onRelease(lane, e.timeStamp); };
        b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
        b.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); b.addEventListener('contextmenu', (e) => e.preventDefault());
        el.append(b); return b; });
    const sync = document.createElement('div'); sync.className = 'dance-sync'; sync.hidden = touch;
    sync.innerHTML = '<span>Timing</span><button type="button" data-d="-10" aria-label="Notes earlier" title="Notes 10 ms earlier  [">−</button><output>0 ms</output><button type="button" data-d="10" aria-label="Notes later" title="Notes 10 ms later  ]">+</button>';
    for (const b of sync.querySelectorAll('button')) b.onclick = () => onOffset(Number(b.dataset.d)); el.append(sync);
    parent.append(el);

    const L = { w: 0, h: 0, dpr: 1, mode: 'desktop', x: 0, width: 0, lane: 0, top: 0, hit: 0, note: 20, pad: [{}, {}, {}, {}], padsBelow: false, bar: { x: 0, y: 0, w: 0 }, combo: { x: 0, y: 0, align: 'right' }, bannerY: 0, frame: { x: 0, headY: 0 } };
    const fx = { press: [-1e9, -1e9, -1e9, -1e9], down: [false, false, false, false], flash: [-1e9, -1e9, -1e9, -1e9], flashColour: ['', '', '', ''], pop: null, popAt: -1e9, comboAt: -1e9, levelAt: -1e9 };
    const text = { score: -1, scoreText: '0', combo: -1, comboText: '', times: 0, timesText: '', section: '' };
    let grade = null, panelBottom = 0;
    /** places the highway, pads and meters for the viewport; `panel` is the activity strip to stay clear of */
    const layout = (panel) => {
        const r = el.getBoundingClientRect(), w = Math.max(200, r.width), h = Math.max(200, r.height), dpr = Math.min(2, window.devicePixelRatio || 1);
        panelBottom = panel ? Math.max(0, panel.getBoundingClientRect().bottom - r.top) : panelBottom;
        if (w === L.w && h === L.h && dpr === L.dpr && L.panel === panelBottom) return L;
        L.w = w; L.h = h; L.dpr = dpr; L.panel = panelBottom; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        const portrait = w <= 600 && h > w, low = h <= 500; L.mode = portrait ? 'portrait' : low ? 'landscape' : 'desktop';
        if (portrait) {
            const padH = Math.min(132, h * .17); L.x = 0; L.width = w; L.padsBelow = touch; L.hit = touch ? h - padH - 34 : h - 96; L.top = Math.max(h * .43, panelBottom + 96);
            L.bar.x = 16; L.bar.w = w - 32; L.bar.y = panelBottom + 22; L.combo.x = w - 14; L.combo.y = L.top - 62; L.combo.align = 'right'; L.bannerY = L.top - 34;
            for (let i = 0; i < 4; i++) Object.assign(L.pad[i], { x: i * w / 4 + 3, y: h - padH, w: w / 4 - 6, h: padH - 6 });
            L.frame.x = w / 2; L.frame.headY = L.bar.y + 172;
        } else if (low) {
            L.width = Math.min(320, w * .38); L.x = (w - L.width) / 2; L.padsBelow = false; L.hit = h - 46; L.top = 58;
            const pw = Math.min(104, (L.x - 34) / 2), ph = Math.min(92, h * .26), y = h - ph - 10;
            L.pad[0].x = 12; L.pad[1].x = 18 + pw; L.pad[2].x = w - 18 - pw * 2; L.pad[3].x = w - 12 - pw; for (const p of L.pad) Object.assign(p, { y, w: pw, h: ph });
            L.bar.w = Math.min(300, w * .36); L.bar.x = (w - L.bar.w) / 2; L.bar.y = 18; L.combo.x = L.x - 16; L.combo.y = h * .5; L.combo.align = 'right'; L.bannerY = L.top + 6;
            L.frame.x = L.x + L.width + (w - L.x - L.width) * .5; L.frame.headY = 62;
        } else {
            L.width = Math.min(440, w * .36); L.x = (w - L.width) / 2; L.padsBelow = touch; const padH = 96; L.hit = touch ? h - padH - 34 : h - 112; L.top = Math.max(h * .25, 150);
            for (let i = 0; i < 4; i++) Object.assign(L.pad[i], { x: L.x + i * L.width / 4 + 3, y: h - padH, w: L.width / 4 - 6, h: padH - 8 });
            L.bar.w = Math.min(520, w * .42); L.bar.x = (w - L.bar.w) / 2; L.bar.y = 30; L.combo.x = L.x - 26; L.combo.y = L.hit - 150; L.combo.align = 'right'; L.bannerY = L.top - 34;
            L.frame.x = L.x + L.width + Math.max(96, (w - L.x - L.width) * .4); L.frame.headY = h * .3;
        }
        L.lane = L.width / 4; L.note = Math.max(16, Math.min(24, L.lane * .24));
        const bottom = L.padsBelow ? L.hit + 30 : Math.min(h, L.hit + 74); L.shade = c.createLinearGradient(0, L.top - 40, 0, bottom); L.shade.addColorStop(0, '#0b101600'); L.shade.addColorStop(.22, '#0b101680'); L.shade.addColorStop(1, '#0b1016b8');
        L.fill = c.createLinearGradient(L.bar.x, 0, L.bar.x + L.bar.w, 0); L.fill.addColorStop(0, '#5f7fd6'); L.fill.addColorStop(.45, '#ffd166'); L.fill.addColorStop(1, '#ff5a5f');
        pads.forEach((b, i) => { const p = L.pad[i]; b.style.cssText = `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px`; });
        return L;
    };
    const yOf = (beat, now) => L.hit - (beat - now) / LEAD_BEATS * (L.hit - L.top);

    function highway(g, now, wallMs, view) {
        const x = L.x, width = L.width, lane = L.lane, top = L.top, hit = L.hit, bottom = L.padsBelow ? hit + 30 : Math.min(L.h, hit + 74);
        c.fillStyle = L.shade; c.fillRect(x, top - 40, width, bottom - top + 40);
        // lanes and the beat grid (bar lines brighter): the grid alone shows the music's pulse
        c.lineWidth = 1; c.strokeStyle = '#ffffff22'; c.beginPath(); for (let i = 0; i <= 4; i++) { c.moveTo(x + i * lane, top - 10); c.lineTo(x + i * lane, bottom); } c.stroke();
        for (let b = Math.ceil(now - .2); b < now + LEAD_BEATS; b++) { const y = yOf(b, now), bar = ((b % 4) + 4) % 4 === 0; c.strokeStyle = bar ? '#ffffff66' : '#ffffff26'; c.lineWidth = bar ? 2 : 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + width, y); c.stroke(); }
        const notes = g.chart.notes, calls = g.chart.calls, nh = L.note, nw = lane - 12;
        // what the regular calls in the breakdown: outlined, not to be played
        c.lineWidth = 3;
        for (let i = 0; i < calls.length; i++) { const n = calls[i]; if (n.beat + n.hold < now - .2) continue; if (n.beat > now + LEAD_BEATS) break;
            const y = yOf(n.beat, now), nx = x + n.lane * lane + 6; c.globalAlpha = n.beat < now ? Math.max(0, 1 - (now - n.beat) * 5) : .85; c.strokeStyle = '#ff5a5f';
            if (n.hold) { const y1 = yOf(n.beat + n.hold, now); box(c, nx + nw * .3, y1, nw * .4, y - y1, 6); c.stroke(); }
            box(c, nx, y - nh / 2, nw, nh, 7); c.stroke(); }
        c.globalAlpha = 1;
        for (let i = g.draw; i < notes.length; i++) { const n = notes[i]; if (n.beat > now + LEAD_BEATS) break; const st = g.state[i]; if (st === SKIPPED) continue;
            const colour = LANE_COLOUR[n.lane], nx = x + n.lane * lane + 6; let y = yOf(n.beat, now);
            if (n.hold) { const y1 = Math.max(top - 30, yOf(n.beat + n.hold, now)), y0 = st === HOLDING ? hit : y; if (y0 > y1 && st !== MISSED) { c.globalAlpha = st === DROPPED ? .25 : st === HOLDING ? .95 : .6; c.fillStyle = colour; box(c, nx + nw * .28, y1, nw * .44, y0 - y1, 8); c.fill(); c.globalAlpha = 1; } if (st === HOLDING) y = hit; }
            if (st !== PENDING && st !== HOLDING && st !== MISSED) continue;
            if (st === MISSED) { c.globalAlpha = Math.max(0, .5 - (now - n.beat) * .6); if (c.globalAlpha <= 0) { c.globalAlpha = 1; continue; } }
            c.fillStyle = colour; box(c, nx, y - nh / 2, nw, nh, 7); c.fill(); c.fillStyle = '#0c1116'; c.strokeStyle = '#0c1116'; icon(c, n.lane, nx + nw / 2, y, nh * .36); c.globalAlpha = 1; }
        // the hit line and its four receptors
        c.fillStyle = '#ffffff'; c.globalAlpha = .9; c.fillRect(x, hit - 1.5, width, 3); c.globalAlpha = 1;
        for (let i = 0; i < 4; i++) { const cx = x + (i + .5) * lane, since = wallMs - fx.press[i], flash = wallMs - fx.flash[i], r = Math.min(26, lane * .3) * (fx.down[i] ? .9 : 1);
            c.lineWidth = 3; c.strokeStyle = LANE_COLOUR[i]; c.fillStyle = fx.down[i] || since < 110 ? LANE_COLOUR[i] : '#0c1116cc'; c.beginPath(); c.arc(cx, hit, r, 0, Math.PI * 2); c.fill(); c.stroke();
            c.fillStyle = c.strokeStyle = fx.down[i] || since < 110 ? '#0c1116' : LANE_COLOUR[i]; icon(c, i, cx, hit, r * .5);
            if (flash < 260) { c.globalAlpha = 1 - flash / 260; c.strokeStyle = fx.flashColour[i]; c.lineWidth = 4; c.beginPath(); c.arc(cx, hit, r + 6 + flash * .09, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1; }
            if (!touch) { c.textAlign = 'center'; c.textBaseline = 'middle'; const k = 15, ky = hit + r + 6; box(c, cx - k, ky, k * 2, k * 2, 6); c.fillStyle = '#f4f1e8'; c.fill(); c.lineWidth = 2; c.strokeStyle = LANE_COLOUR[i]; c.stroke(); c.font = '800 17px system-ui'; c.fillStyle = '#0c1116'; c.fillText(LANE_KEY[i], cx, ky + k + 1); if (!L.padsBelow && L.mode !== 'landscape') { c.font = '600 10px system-ui'; c.fillStyle = LANE_COLOUR[i]; c.fillText(LANE_NAME[i], cx, ky + k * 2 + 12); } }
        }
        if (touch) for (let i = 0; i < 4; i++) { const p = L.pad[i]; c.globalAlpha = fx.down[i] ? .75 : .32; c.fillStyle = LANE_COLOUR[i]; box(c, p.x, p.y, p.w, p.h, 14); c.fill(); c.globalAlpha = 1; c.lineWidth = 2; c.strokeStyle = LANE_COLOUR[i]; c.stroke();
            c.fillStyle = c.strokeStyle = '#ffffff'; icon(c, i, p.x + p.w / 2, p.y + p.h * .42, Math.min(p.w, p.h) * .2); c.font = '700 11px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(LANE_NAME[i], p.x + p.w / 2, p.y + p.h - 14); }
        // rating pop, countdown, the breakdown's banner
        const cx = x + width / 2; c.textAlign = 'center'; c.textBaseline = 'middle';
        if (fx.pop && wallMs - fx.popAt < 520) { const t = (wallMs - fx.popAt) / 520, s = 1 + Math.max(0, .35 - t * 1.6); c.globalAlpha = Math.min(1, 2.4 - t * 2.4); c.font = '800 30px system-ui'; c.lineWidth = 5; c.strokeStyle = '#0c1116'; c.save(); c.translate(cx, hit - 78 - t * 22); c.scale(s, s); c.strokeText(fx.pop[0], 0, 0); c.fillStyle = fx.pop[1]; c.fillText(fx.pop[0], 0, 0); c.restore(); c.globalAlpha = 1; }
        if (view.count) { const p = now - Math.floor(now); const s = 1 + .3 * (1 - p); c.globalAlpha = Math.max(.15, 1 - p); c.font = '800 96px system-ui'; c.lineWidth = 8; c.strokeStyle = '#0c1116'; c.save(); c.translate(cx, (top + hit) / 2); c.scale(s, s); c.strokeText(view.count, 0, 0); c.fillStyle = '#ffe27a'; c.fillText(view.count, 0, 0); c.restore(); c.globalAlpha = 1; }
        if (view.banner) { c.font = '800 17px system-ui'; const bw = c.measureText(view.banner).width + 28; c.fillStyle = view.bannerColour; box(c, cx - bw / 2, L.bannerY, bw, 28, 14); c.fill(); c.fillStyle = '#0c1116'; c.fillText(view.banner, cx, L.bannerY + 15); }
    }

    function meters(g, now, wallMs, view) {
        const x = L.bar.x, y = L.bar.y, w = L.bar.w, p = now - Math.floor(now), kick = now >= 0 ? (1 - p) * (1 - p) : 0, e = g.energy / ENERGY.max;
        c.textBaseline = 'middle'; c.font = '700 11px system-ui'; c.textAlign = 'left'; c.fillStyle = '#ffffffcc'; c.lineWidth = 4; c.strokeStyle = '#0c1116'; c.strokeText('CROWD', x, y - 12); c.fillText('CROWD', x, y - 12);
        c.fillStyle = '#0c1116cc'; box(c, x - 3, y - 3, w + 6, 20, 10); c.fill();
        const fill = L.fill;
        if (g.level >= 3) { c.shadowColor = '#ffd166'; c.shadowBlur = 8 + kick * 16; }
        c.fillStyle = fill; box(c, x, y, Math.max(8, w * e), 14, 7); c.fill(); c.shadowBlur = 0;
        c.fillStyle = '#0c1116'; for (let i = 0; i < LEVELS.length; i++) c.fillRect(x + w * LEVELS[i] / ENERGY.max - 1, y, 2, 14);
        if (wallMs - fx.levelAt < 600) { c.globalAlpha = 1 - (wallMs - fx.levelAt) / 600; c.strokeStyle = '#ffffff'; c.lineWidth = 3; box(c, x - 4, y - 4, w + 8, 22, 11); c.stroke(); c.globalAlpha = 1; }
        // the track's progress under the meter
        c.fillStyle = '#ffffff33'; c.fillRect(x, y + 20, w, 2); c.fillStyle = '#ffffffcc'; c.fillRect(x, y + 20, w * Math.max(0, Math.min(1, now / g.chart.end)), 2);
        if (text.score !== g.score) { text.score = g.score; text.scoreText = g.score.toLocaleString('en-US'); }
        c.font = '800 17px system-ui'; c.textAlign = 'right'; c.lineWidth = 4; c.strokeStyle = '#0c1116'; c.strokeText(text.scoreText, x + w, y - 13); c.fillStyle = '#ffffff'; c.fillText(text.scoreText, x + w, y - 13);
        if (view.section) { c.font = '600 12px system-ui'; c.textAlign = 'center'; c.strokeText(view.section, x + w / 2, y + 34); c.fillStyle = '#ffffffd9'; c.fillText(view.section, x + w / 2, y + 34); }
        if (g.combo >= 3) {
            if (text.combo !== g.combo) { text.combo = g.combo; text.comboText = String(g.combo); const m = multiplierOf(g.combo); if (m !== text.times) { text.times = m; text.timesText = m > 1 ? `COMBO ×${m}` : 'COMBO'; } }
            const bump = 1 + Math.max(0, .25 - (wallMs - fx.comboAt) / 400), q = L.combo; c.textAlign = q.align; c.lineWidth = 6; c.strokeStyle = '#0c1116';
            c.font = L.mode === 'desktop' ? '800 54px system-ui' : '800 34px system-ui'; c.save(); c.translate(q.x, q.y); c.scale(bump, bump); c.strokeText(text.comboText, 0, 0); c.fillStyle = text.times > 1 ? '#ffe27a' : '#ffffff'; c.fillText(text.comboText, 0, 0); c.restore();
            c.font = '700 12px system-ui'; c.lineWidth = 4; c.strokeText(text.timesText, q.x, q.y + (L.mode === 'desktop' ? 36 : 24)); c.fillText(text.timesText, q.x, q.y + (L.mode === 'desktop' ? 36 : 24));
        }
    }

    return {
        el, pads, layout, get L() { return L; },
        /** @param view {{ count: string, banner: string, bannerColour: string, section: string }} */
        draw(g, now, wallMs, view) { c.setTransform(L.dpr, 0, 0, L.dpr, 0, 0); c.clearRect(0, 0, L.w, L.h); if (grade) return; highway(g, now, wallMs, view); meters(g, now, wallMs, view); },
        down(lane, wallMs) { fx.press[lane] = wallMs; fx.down[lane] = true; },
        up(lane) { fx.down[lane] = false; },
        /** kind: a POP key; lane -1 for a pop with no receptor flash */
        pop(kind, lane, wallMs) { fx.pop = POP[kind]; fx.popAt = wallMs; if (lane >= 0 && kind !== 'miss' && kind !== 'drop') { fx.flash[lane] = wallMs; fx.flashColour[lane] = POP[kind][1]; } },
        combo(wallMs) { fx.comboAt = wallMs; }, level(wallMs) { fx.levelAt = wallMs; },
        offset(ms) { sync.querySelector('output').textContent = `${ms > 0 ? '+' : ''}${ms} ms`; },
        /** the grade card. o: { line: [ro, en], verdict, offsetMs, onAgain, onContinue, onShift } */
        grade(sum, o) {
            grade?.remove(); grade = document.createElement('section'); grade.className = 'dance-grade'; grade.setAttribute('role', 'dialog'); grade.setAttribute('aria-label', 'Dance result');
            grade.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
            const late = Math.round(sum.lateMs), shift = Math.abs(late) >= 20 && sum.total - sum.miss >= 12;
            grade.innerHTML = `<h3>Intră în cerc · Freddo</h3><div class="letter"></div><p class="verdict"></p><blockquote><b lang="ro"></b><small></small></blockquote>
<dl><div><dt style="color:${POP.perfect[1]}">Perfect</dt><dd>${sum.perfect}</dd></div><div><dt style="color:${POP.good[1]}">Good</dt><dd>${sum.good}</dd></div><div><dt style="color:${POP.early[1]}">Early / late</dt><dd>${sum.ok}</dd></div><div><dt style="color:${POP.miss[1]}">Miss</dt><dd>${sum.miss}</dd></div></dl>
<p>Longest combo <b>${sum.best}</b> · score <b>${sum.score.toLocaleString('en-US')}</b> · ${Math.round(sum.accuracy * 100)}% on the beat</p>
<p class="timing">${sum.total - sum.miss ? `Your hits were ${Math.abs(late)} ms ${late >= 0 ? 'late' : 'early'} on average.` : ''}</p>
<nav>${shift ? '<button type="button" class="quiet" data-shift></button>' : ''}<button type="button" class="quiet" data-again>Dance again</button><button type="button" data-continue></button></nav>`;
            grade.querySelector('.letter').textContent = sum.grade; grade.querySelector('.verdict').textContent = o.verdict;
            grade.querySelector('blockquote b').textContent = `„${o.line[0]}”`; grade.querySelector('blockquote small').textContent = o.line[1];
            const go = grade.querySelector('[data-continue]'); go.textContent = sum.passed ? 'Back to the floor' : 'Leave the floor'; go.onclick = o.onContinue; grade.querySelector('[data-again]').onclick = o.onAgain;
            const sh = grade.querySelector('[data-shift]'); if (sh) { sh.textContent = `Shift timing ${late > 0 ? '+' : '−'}${Math.abs(late)} ms`; sh.onclick = () => { o.onShift(late); sh.disabled = true; sh.textContent = 'Timing shifted'; }; }
            for (const b of pads) b.hidden = true; sync.hidden = true; el.append(grade); go.focus?.({ preventScroll: true }); return grade;
        },
        clearGrade() { grade?.remove(); grade = null; for (const b of pads) b.hidden = !touch; sync.hidden = touch; },
        get grading() { return !!grade; },
        dispose() { el.remove(); grade = null; },
    };
}
export { RATING };
