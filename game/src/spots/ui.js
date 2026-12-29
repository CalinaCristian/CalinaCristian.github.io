import {inspectionEnabled} from '../inspection.js';
// ============================================================================
//  Spot UI: DOM overlay for tourist-spot scenes — title card, interaction
//  prompt, plaque reader (title, text, artist credit, source link), toasts,
//  postcard-challenge tracker, crosshair, and chat bubbles that follow people
//  (same look as the driving reactions: `.bubble`, translation line below).
//  3-D plaques (post + angled bronze board with readable text) live here too.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import { canvas, canvasTexture, fitDraw } from './kit.js';

const CSS = `
#spot-ui{position:fixed;inset:0;pointer-events:none;z-index:20;font:14px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#f5f5f4}
#spot-ui .sp-card{position:absolute;top:12px;left:12px;max-width:min(360px,calc(100vw - 24px));background:rgba(15,18,22,.62);backdrop-filter:blur(6px);border-radius:12px;padding:9px 13px;box-shadow:0 8px 24px rgba(0,0,0,.25)}
#spot-ui .sp-card b{display:block;font-size:15px;letter-spacing:.2px}
#spot-ui .sp-card span{display:block;opacity:.78;font-size:12px}
#spot-ui .sp-chal{margin-top:6px;font-size:12px;opacity:.95}
#spot-ui .sp-chal.done{color:#86efac}
#spot-ui .sp-prompt{position:absolute;left:50%;bottom:16%;transform:translateX(-50%);background:rgba(15,18,22,.72);padding:8px 14px;border-radius:999px;font-weight:600;white-space:nowrap;max-width:calc(100vw - 32px);overflow:hidden;text-overflow:ellipsis;opacity:0;transition:opacity .15s}
#spot-ui .sp-prompt.show{opacity:1}
#spot-ui .sp-prompt kbd{display:inline-block;background:#f5f5f4;color:#111;border-radius:5px;padding:0 6px;margin-right:6px;font:700 12px/18px system-ui}
#spot-ui .sp-cross{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:rgba(255,255,255,.75);box-shadow:0 0 0 1px rgba(0,0,0,.35);opacity:0}
#spot-ui .sp-cross.show{opacity:1}
#spot-ui .sp-panel{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.45);pointer-events:auto}
#spot-ui .sp-panel.show{display:flex}
#spot-ui .sp-plaque{width:min(520px,calc(100vw - 32px));max-height:calc(100vh - 40px);max-height:calc(100dvh - 40px);overflow:auto;background:linear-gradient(160deg,#4a3b23,#2f2616);border:3px solid #a8894f;border-radius:10px;padding:20px 22px;color:#f3e7c9;box-shadow:0 20px 60px rgba(0,0,0,.55);font-family:Georgia,"Times New Roman",serif}
#spot-ui .sp-plaque h3{margin:0 0 4px;font-size:22px;letter-spacing:.5px;color:#ffe6a8}
#spot-ui .sp-plaque .sp-place{font:600 11px/1.4 system-ui;text-transform:uppercase;letter-spacing:1.2px;opacity:.7;margin-bottom:10px}
#spot-ui .sp-plaque p{margin:0 0 12px;font-size:16px;line-height:1.5}
#spot-ui .sp-plaque .sp-credit{font:italic 13px Georgia,serif;opacity:.9;margin-bottom:8px}
#spot-ui .sp-plaque .sp-src{font:12px system-ui;opacity:.8;word-break:break-all}
#spot-ui .sp-plaque .sp-src a{color:#ffd98a}
#spot-ui .sp-plaque button{margin-top:12px;font:600 14px system-ui;background:#a8894f;color:#1d160a;border:0;border-radius:8px;padding:8px 16px;cursor:pointer}
#spot-ui .sp-toasts{position:absolute;top:12px;right:12px;display:flex;flex-direction:column;gap:8px;align-items:flex-end;max-width:min(340px,calc(100vw - 24px))}
#spot-ui>.sp-toasts{top:var(--sp-toast-top,12px);max-height:calc(100% - var(--sp-toast-top,12px) - 12px);overflow:hidden}
#spot-ui :is(.sp-participation,.sp-venue) .sp-toasts{position:static;max-width:none;align-items:stretch}
#spot-ui :is(.sp-participation,.sp-venue) .sp-toasts:not(:empty){margin-top:8px}
#spot-ui .sp-toast{background:rgba(15,18,22,.78);border-left:3px solid #fbbf24;border-radius:8px;padding:8px 12px;transform:translateX(30px);opacity:0;transition:all .3s}
#spot-ui .sp-toast.show{transform:none;opacity:1}
#spot-ui .sp-toast b{display:block}
#spot-ui .sp-help{position:absolute;left:12px;bottom:10px;font-size:11px;opacity:.6;max-width:calc(100vw - 24px)}
#spot-ui .sp-bubbles{position:absolute;inset:0;overflow:hidden}
#spot-ui .bubble{position:absolute;left:0;top:0;transform-origin:center bottom;background:#fff;color:#111;padding:7px 12px;border-radius:14px;font-size:14px;font-weight:700;white-space:normal;width:max-content;min-width:min(180px,60vw);max-width:min(300px,70vw);text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.3);animation:sp-pop .25s ease-out}
#spot-ui .bubble::after{content:'';position:absolute;left:calc(50% + var(--tx,0px));bottom:-8px;margin-left:-8px;border:8px solid transparent;border-top-color:#fff;border-bottom:0}
#spot-ui .bubble.angry{background:#fca5a5}#spot-ui .bubble.angry::after{border-top-color:#fca5a5}
#spot-ui .bubble.friendly{background:#e0f2fe}#spot-ui .bubble.friendly::after{border-top-color:#e0f2fe}
#spot-ui .bubble small{display:block;opacity:.72;font-size:.85em;font-weight:500;margin-top:2px;font-style:italic}
@keyframes sp-pop{from{opacity:0}}
#spot-ui .sp-mini{position:absolute;right:12px;bottom:12px;width:168px;height:168px;border-radius:14px;overflow:hidden;box-shadow:0 6px 20px rgba(0,0,0,.35);border:2px solid rgba(255,255,255,.75);pointer-events:auto;cursor:pointer;background:#1c2125}
#spot-ui .sp-mini canvas{width:100%;height:100%;display:block}
#spot-ui .sp-mini b{position:absolute;left:6px;top:4px;font:700 10px system-ui;color:#fff;text-shadow:0 1px 2px #000;letter-spacing:.5px}
#spot-ui .sp-map{position:relative;width:min(1100px,calc(100vw - 16px));height:min(760px,calc(100vh - 16px));height:min(760px,calc(100dvh - 16px));background:#15191d;border-radius:14px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.55)}
#spot-ui .sp-map canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:crosshair}
#spot-ui .sp-map .sp-side{position:absolute;top:10px;right:10px;width:min(260px,calc(100% - 20px));max-height:calc(100% - 20px);overflow:auto;background:rgba(18,21,25,.96);border-radius:12px;padding:10px 12px;font-size:13px;box-shadow:0 6px 18px rgba(0,0,0,.4)}
#spot-ui .sp-map h3{margin:0 0 6px;font-size:15px}
#spot-ui .sp-map .sp-legend{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}
#spot-ui .sp-map .sp-legend button{font:600 12px system-ui;background:#2a3036;color:#f5f5f4;border:0;border-radius:999px;padding:3px 9px;cursor:pointer;margin:0}
#spot-ui .sp-map .sp-legend button[aria-pressed=false]{opacity:.4;text-decoration:line-through}
#spot-ui .sp-map ul{list-style:none;margin:4px 0 8px;padding:0}
#spot-ui .sp-map li{padding:3px 4px;border-radius:6px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#spot-ui .sp-map li:hover,#spot-ui .sp-map li.sel{background:rgba(251,191,36,.18)}
#spot-ui .sp-map li.done{opacity:.55}
#spot-ui .sp-map li.sp-h{cursor:default;min-height:0;padding:8px 4px 2px;font:700 11px system-ui;letter-spacing:.08em;text-transform:uppercase;color:#94a3b8;background:none!important}
#spot-ui .sp-map li.later{opacity:.7}
#spot-ui .sp-map li{white-space:normal;overflow-wrap:anywhere;min-height:36px;box-sizing:border-box;display:flex;align-items:center}
#spot-ui .sp-map .sp-nav-status{padding:7px 0;color:#b9e4ff;overflow-wrap:anywhere}
#spot-ui .sp-waypoint{margin-top:7px;color:#b9e4ff;font-size:12px}
#spot-ui .sp-waypoint button{pointer-events:auto;margin-left:7px;padding:5px 8px;min-height:32px;border:1px solid #64748b;border-radius:6px;background:#263442;color:#fff;cursor:pointer}
#spot-ui .sp-map .sp-btns button{font:600 13px system-ui;background:#fbbf24;color:#1d160a;border:0;border-radius:8px;padding:7px 12px;cursor:pointer;margin:4px 6px 0 0}
#spot-ui .sp-map .sp-btns button[data-close]{background:#3a4148;color:#fff}
#spot-ui .sp-map .sp-tip{position:absolute;pointer-events:none;background:#fff;color:#111;font:600 13px system-ui;padding:4px 8px;border-radius:8px;transform:translate(-50%,-130%);white-space:nowrap;display:none;box-shadow:0 3px 10px rgba(0,0,0,.35)}
@media(max-width:600px){#spot-ui .sp-map :is(button,li[data-i]),#spot-ui .sp-waypoint button,#spot-ui .sp-tour button{min-height:44px}}
@media (max-width:600px){#spot-ui .sp-map .sp-side{top:auto;bottom:8px;right:8px;left:8px;width:auto;max-height:42%}}
#spot-ui .sp-tour{margin-top:6px;font-size:12px;border-top:1px solid rgba(255,255,255,.15);padding-top:5px}
#spot-ui .sp-tour .sp-dots{letter-spacing:3px;color:#fde68a;font-size:11px}
#spot-ui .sp-tour .sp-stop{font-weight:700;color:#fde68a;margin-top:2px}
#spot-ui .sp-tour .sp-narr{opacity:.92;margin-top:2px;max-height:7.5em;overflow:hidden}
#spot-ui .sp-tour .sp-tour-controls{display:flex;gap:6px;margin-top:6px;pointer-events:auto}
#spot-ui .sp-tour button{font:600 12px system-ui;border:0;border-radius:6px;padding:6px 9px;background:#fbbf24;color:#1d160a;cursor:pointer}
#spot-ui .sp-tour button[data-tour-end]{background:#3a4148;color:#fff}
body.photo-mode #spot-ui .sp-mini,
body.photo-mode #spot-ui .sp-card,body.photo-mode #spot-ui .sp-prompt,body.photo-mode #spot-ui .sp-help,body.photo-mode #spot-ui .sp-cross{display:none}
/* a phone: the keyboard line is not for it; on the visit's bike the right thumb holds the car's analog pedals (input.js),
   left of the minimap (above it on a portrait phone), relabelled PEDAL; the left thumb has the stick (Jump and Use, the
   Dismount button's twin, step out of its way) */
body.touch #spot-ui .sp-help{display:none}
body.touch.in-spot.spot-riding .tpedals{display:flex;right:194px;bottom:max(12px,env(safe-area-inset-bottom))}
body.touch.in-spot.spot-riding .tpedal.gas span{font-size:0}body.touch.in-spot.spot-riding .tpedal.gas span::after{content:'PEDAL';font-size:10px}
body.touch.in-spot.spot-riding #hud .pad button:is([data-btn=jump],[data-btn=act]){display:none!important}
@media (max-width:600px) and (orientation:portrait){body.touch.in-spot.spot-riding .tpedals{right:12px;bottom:206px}}
@media (max-width:600px){#spot-ui .sp-help{display:none}#spot-ui .bubble{font-size:12px}#spot-ui .sp-mini{width:112px;height:112px}}
@media(max-width:600px),(max-height:500px){
  #spot-ui.sp-participating .sp-card>b,#spot-ui.sp-participating .sp-card>span,#spot-ui.sp-participating .sp-chal,#spot-ui.sp-participating .sp-waypoint,#spot-ui.sp-participating .sp-tour>b,#spot-ui.sp-participating .sp-dots,#spot-ui.sp-participating .sp-narr{display:none}
  #spot-ui.sp-participating:not(.sp-tour-active) .sp-card{display:none}
  #spot-ui.sp-participating .sp-tour{margin:0;padding:0;border:0}
  #spot-ui.sp-participating .sp-card{top:8px;left:8px;padding:5px 6px 5px 10px;max-width:min(380px,calc(100vw - 16px))}
  #spot-ui.sp-participating .sp-tour{display:flex;align-items:center;gap:8px}
  #spot-ui.sp-participating .sp-tour .sp-stop{flex:1;min-width:0;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #spot-ui.sp-participating .sp-tour .sp-tour-controls{margin:0;flex:none}
  #spot-ui.sp-participating .sp-tour button{min-height:36px;padding:4px 10px}
  #spot-ui.sp-participating :is(.sp-participation,.sp-venue){top:var(--sp-activity-top,108px);bottom:auto;max-height:calc(100dvh - var(--sp-activity-top,108px) - 12px);overflow:auto}
}
`;

export class SpotUI {
    constructor(root = document.body) {
        if (!document.getElementById('spot-ui-css')) { const st = document.createElement('style'); st.id = 'spot-ui-css'; st.textContent = CSS; document.head.appendChild(st); }
        const el = this.el = document.createElement('div'); el.id = 'spot-ui';
        el.innerHTML = `<div class="sp-bubbles"></div><div class="sp-card"><b></b><span></span><div class="sp-chal"></div><div class="sp-tour"></div></div><button type="button" class="sp-mini" aria-label="Open tourist map" title="Map"><canvas width="168" height="168"></canvas><b>N ↑</b></button>
            <div class="sp-cross"></div><div class="sp-prompt"></div><div class="sp-toasts"></div><div class="sp-help"></div><div class="sp-panel"></div>`;
        root.appendChild(el);
        this.$ = (s) => el.querySelector(s);
        this.bubbles = new BubbleLayer(this.$('.sp-bubbles'));
        this._prompt = null;
        // (touch: one map launcher, the HUD Map button at the top right; the mini-map only shows the place and lets the
        // look drag through. Mouse: a click on it still opens the map, like M)
        // a phone: Use and the tour buttons answer the finger lifting on them, like the pad buttons answer a
        // touch (input.js), so they work while the other thumb holds the stick (iOS sends no click while a second finger is
        // down); the click the browser would add after it is cancelled
        el.addEventListener('touchend', (e) => {
            const t = e.changedTouches[0], b = e.target.closest?.('[data-spot-use], .sp-tour button');
            if (!b || !t || e.changedTouches.length > 1 || !b.contains(document.elementFromPoint(t.clientX, t.clientY))) return;
            e.preventDefault(); b.click();
        }, { passive: false });
        const card=this.$('.sp-card'),toasts=this.$('.sp-toasts');
        this._layoutToasts=()=>{
            if(toasts.parentElement!==el)return;
            const c=card.getBoundingClientRect(),t=toasts.getBoundingClientRect(),o=el.getBoundingClientRect();
            const overlap=c.height>0&&c.right+8>t.left&&c.left-8<t.right;
            el.style.setProperty('--sp-toast-top',`${overlap?Math.max(12,Math.ceil(c.bottom-o.top)+8):12}px`);
        };
        this._toastLayoutObserver=new ResizeObserver(this._layoutToasts);
        this._toastLayoutObserver.observe(card);this._toastLayoutObserver.observe(toasts);
        window.addEventListener('resize',this._layoutToasts);this._layoutToasts();
    }
    setTitle(name, sub) { this.$('.sp-card b').textContent = name; this.$('.sp-card span').textContent = sub || ''; }
    setHelp(t) { this.$('.sp-help').textContent = (t || '')+(inspectionEnabled()?' · F8 copy location · Places: districts / visits':''); }
    /** Keep the current step and Skip/End accessible above a phone activity. */
    setActivityActive(active, panel = null) {
        this._activityLayout?.disconnect(); this._activityLayout = null;
        // Notifications stay in the activity's scrollable flow, clear of its
        // buttons and the compact tour card. Restore before removing that panel.
        const toasts = this.$('.sp-toasts');
        if (toasts) (active ? panel || this.$('.sp-participation,.sp-venue') || this.el : this.el).append(toasts);
        this.el.classList.toggle('sp-participating', active);
        if (!active) { this.el.style.removeProperty('--sp-activity-top'); this._layoutToasts(); return; }
        const card = this.$('.sp-card'), measure = () => {
            const bottom = card.getBoundingClientRect().bottom - this.el.getBoundingClientRect().top;
            this.el.style.setProperty('--sp-activity-top', `${Math.max(12, Math.ceil(bottom) + 8)}px`);
        };
        this._activityLayout = new ResizeObserver(measure); this._activityLayout.observe(card); measure();
    }
    setChallenge(text, done = false) { const c = this.$('.sp-chal'); c.textContent = text ? (done ? '✅ ' : '📷 ') + text : ''; c.classList.toggle('done', !!done); }
    prompt(html) {
        if (html === this._prompt) return; this._prompt = html;
        const p = this.$('.sp-prompt'), touch = document.body.classList.contains('touch');
        p.innerHTML = html ? (touch ? `<button class="sp-use" data-spot-use>${html.replace(/<kbd>E<\/kbd>/g, '')}</button>` : html) : '';
        p.classList.toggle('show', !!html);
    }
    crosshair(on) { this.$('.sp-cross').classList.toggle('show', !!on); }
    toast(title, body = '') {
        const t = document.createElement('div'); t.className = 'sp-toast'; t.innerHTML = `<b></b><span></span>`;
        t.querySelector('b').textContent = title; t.querySelector('span').textContent = document.body.classList.contains('touch') ? body.replace(/Press E\b/gi, 'Tap Use') : body;
        this.$('.sp-toasts').appendChild(t); this._layoutToasts(); requestAnimationFrame(() => t.classList.add('show'));
        setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 4200);
    }
    get panelOpen() { return this.$('.sp-panel').classList.contains('show'); }
    /** plaque reader; resolves when closed */
    showPlaque(pl, place = '') {
        this.closePanel();
        const p = this.$('.sp-panel');
        const src = pl.source_url ? `<div class="sp-src">Source: <a href="${encodeURI(pl.source_url)}" target="_blank" rel="noopener">${esc(pl.source_url)}</a></div>` : '';
        p.innerHTML = `<div class="sp-plaque"><div class="sp-place">${esc(place)}</div><h3>${esc(pl.title)}</h3><p>${esc(pl.text)}</p>${pl.credit ? `<div class="sp-credit">${esc(pl.credit)}</div>` : ''}${src}<button data-close>Close${document.body.classList.contains('touch') ? '' : ' (E)'}</button></div>`;
        p.classList.add('show');
        return new Promise((res) => {
            // note 21: the closing key is consumed (its keyup too, so it neither re-opens the plaque nor opens the pause
            // menu), focus leaves the panel; the session hands focus back to the game (pointer lock on the next click)
            let keyTimer = null;
            const swallowUp = (e) => { e.preventDefault(); e.stopPropagation(); window.removeEventListener('keyup', swallowUp, true); };
            const close = (e) => { clearTimeout(keyTimer); window.removeEventListener('keydown', key, true); if (this._closePanel !== close) return; p.classList.remove('show'); if (e?.type === 'keydown') window.addEventListener('keyup', swallowUp, true); document.activeElement?.blur?.(); p.innerHTML = ''; this._closePanel = null; res(); };
            const key = (e) => { if (this._closePanel === close && p.classList.contains('show') && ['Escape', 'KeyE', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); close(e); } };
            p.querySelector('[data-close]').onclick = () => close();
            p.onclick = (e) => { if (e.target === p) close(); };
            keyTimer = setTimeout(() => { if (this._closePanel === close) window.addEventListener('keydown', key, true); }, 120);
            this._closePanel = close;
        });
    }
    closePanel() { this._closePanel?.(); }
    /** the one persistent tour card under the title (notes 67/81): progress dots, current stop, the guide's narration; null hides it */
    setTour(t) {
        this.el.classList.toggle('sp-tour-active', !!t);
        const el = this.$('.sp-tour'); if (!t) { el.innerHTML = ''; el.style.display = 'none'; return; }
        el.style.display = '';
        el.innerHTML = `<b>🚩 ${esc(t.title)}${t.done ? '' : ` · ${Math.min(t.i + 1, t.n)}/${t.n}`}</b><div class="sp-dots">${(t.dots || []).map((d) => (d === 1 ? '●' : d === 2 ? '◉' : d === 3 ? '×' : '○')).join('')}</div>${t.stop ? `<div class="sp-stop">▶ ${esc(t.stop)}</div>` : ''}${t.text ? `<div class="sp-narr">${esc(t.text)}</div>` : ''}${t.skip || t.end ? `<div class="sp-tour-controls">${t.skip ? `<button type="button" data-tour-skip aria-keyshortcuts="J" title="Skip this tour step (J)">${document.body.classList.contains('touch') ? 'Skip step' : 'Skip step (J)'}</button>` : ''}${t.end ? `<button data-tour-end>${t.done ? 'Close' : 'End tour'}</button>` : ''}</div>` : ''}`;
        for (const [selector, run] of [['[data-tour-skip]', t.skip], ['[data-tour-end]', t.end]]) {
            const b = el.querySelector(selector); if (!b) continue;
            b.onpointerdown = (e) => e.stopPropagation();
            b.onclick = (e) => { e.stopPropagation(); run(); };
        }
    }
    setWaypoint(t) {
        let el = this.$('.sp-waypoint');
        if (!el) { el = document.createElement('div'); el.className = 'sp-waypoint'; this.$('.sp-card').append(el); }
        if (!t) { el.replaceChildren(); el.hidden = true; return; }
        el.hidden = false;
        if (!el.firstChild) { el.innerHTML = '<span></span><button type="button" aria-label="Clear waypoint">Clear</button>'; el.lastChild.onpointerdown = (e) => e.stopPropagation(); }
        el.firstChild.textContent = `📍 ${t.label} · ${Math.round(t.distance)} m${t.status ? ' · ' + t.status : ''}`;
        el.lastChild.onclick = (e) => { e.stopPropagation(); t.clear(); };
    }
    /**
     * full spot map (notes 32/33/67): the map with every objective + legend + checklist + tour button. Same panel
     * discipline as the plaque (closing key consumed, focus back to the game). `map` is the SpotMap; resolves on close.
     */
    showMap(map, { title = '', items = [], tour = null, navigate = null } = {}) {
        this.closePanel();
        const p = this.$('.sp-panel'), kinds = MAP_KINDS.filter(([k]) => k === 'you' || k === 'guide' && map.markers.some((m) => m.kind === 'guide') || map.markers.some((m) => m.kind === k));
        p.innerHTML = `<div class="sp-map"><canvas></canvas><div class="sp-tip"></div><div class="sp-side"><h3>${esc(title)}</h3>
            ${navigate ? '<p>Tap a place or the map to set a waypoint. A blue line on the ground leads you there; gold leads to the guide\'s next stop.</p><div class="sp-nav-status" role="status" aria-live="polite"></div>' : ''}
            <div class="sp-legend">${kinds.filter(([k]) => k !== 'you').map(([k, ic, nm]) => `<button data-kind="${k}" aria-pressed="${!map.hidden.has(k)}" title="Show / hide">${ic} ${nm}</button>`).join('')}</div>
            <ul>${items.map((it, i) => it.header ? `<li class="sp-h" role="presentation">${esc(it.header)}</li>` : `<li data-i="${i}" class="${it.done ? 'done' : ''}${it.later ? ' later' : ''}">${it.done ? '✓' : it.icon} ${esc(it.label)}</li>`).join('')}</ul>
            <div class="sp-btns">${navigate ? '<button type="button" data-clear-waypoint>Clear waypoint</button>' : ''}${tour ? `<button data-tour>${esc(tour.label)}</button>` : ''}<button data-close>Resume walk${document.body.classList.contains('touch') ? '' : ' (M)'}</button></div></div></div>`;
        const box = p.querySelector('.sp-map'), cv = p.querySelector('canvas'), tip = p.querySelector('.sp-tip');
        p.classList.add('show');
        const fit = () => { const r = box.getBoundingClientRect(), sr = p.querySelector('.sp-side').getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
            const below = sr.top - r.top > r.height * 0.3; map.pad = below ? { right: 0, bottom: (r.bottom - sr.top + 8) * dpr } : { right: (r.right - sr.left + 8) * dpr, bottom: 0 }; map.draw(cv, { full: true }); };
        fit();
        const pick = (e) => { const r = cv.getBoundingClientRect(), k = cv.width / r.width, m = map.hit((e.clientX - r.left) * k, (e.clientY - r.top) * k, 26 * k);
            if (m !== map.sel) { map.sel = m; map.draw(cv, { full: true }); }
            if (m) { tip.textContent = m.name || m.label; tip.style.left = (m._sx / k) + 'px'; tip.style.top = (m._sy / k) + 'px'; tip.style.display = 'block'; } else tip.style.display = 'none'; };
        const go = target => {
            if (!navigate || !target) return;
            const result = navigate.set(target), status = p.querySelector('.sp-nav-status');
            status.textContent = result.message;
            map.draw(cv, { full: true });
            // (a long route is searched in slices while the map stays open: the outcome replaces the message)
            result.later?.then((message) => { if (!status.isConnected) return; status.textContent = message; map.draw(cv, { full: true }); });
        };
        cv.onpointermove = pick;
        cv.onpointerdown = e => { pick(e); const r = cv.getBoundingClientRect(), k = cv.width / r.width; go(map.sel || map.worldAt((e.clientX-r.left)*k,(e.clientY-r.top)*k)); };
        p.querySelectorAll('.sp-legend button').forEach((b) => { b.onclick = () => { const k = b.dataset.kind; if (map.hidden.has(k)) map.hidden.delete(k); else map.hidden.add(k); b.setAttribute('aria-pressed', String(!map.hidden.has(k))); map.draw(cv, { full: true }); }; });
        p.querySelectorAll('li[data-i]').forEach((li) => { li.tabIndex = 0; li.setAttribute('role','button'); li.onclick = () => { const it = items[+li.dataset.i]; map.sel = it.marker || it.members?.[0] || null; map.focus = it.members || null; p.querySelectorAll('li').forEach((x) => x.classList.toggle('sel', x === li)); go(map.sel); map.draw(cv, { full: true }); }; li.onkeydown = e => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopPropagation(); li.click(); } }; });
        const clear = p.querySelector('[data-clear-waypoint]');
        if (clear) clear.onclick = () => { navigate.clear(); p.querySelector('.sp-nav-status').textContent='Waypoint cleared.'; map.draw(cv,{full:true}); };
        const onResize = () => fit(); window.addEventListener('resize', onResize);
        return new Promise((res) => {
            let keyTimer = null;
            const swallowUp = (e) => { e.preventDefault(); e.stopPropagation(); window.removeEventListener('keyup', swallowUp, true); };
            const close = (e) => { clearTimeout(keyTimer); window.removeEventListener('keydown', key, true); window.removeEventListener('resize', onResize); if (this._closePanel !== close) return; p.classList.remove('show'); if (e?.type === 'keydown') window.addEventListener('keyup', swallowUp, true); document.activeElement?.blur?.(); p.innerHTML = ''; map.sel = null; map.focus = null; map.pad = null; this._closePanel = null; res(); };
            const key = (e) => { if (e.target?.closest?.('button,li[data-i]') && ['Enter','Space'].includes(e.code)) return; if (this._closePanel === close && p.classList.contains('show') && ['Escape', 'KeyM', 'KeyE', 'Enter'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); close(e); } };
            p.querySelector('[data-close]').onclick = () => close();
            const tb = p.querySelector('[data-tour]'); if (tb) tb.onclick = () => { close(); tour.run(); };
            p.onclick = (e) => { if (e.target === p) close(); };
            keyTimer = setTimeout(() => { if (this._closePanel === close) window.addEventListener('keydown', key, true); }, 120);
            this._closePanel = close;
        });
    }

    update(camera) { this.bubbles.update(camera); }
    dispose() { this.setActivityActive(false); this.closePanel(); this._toastLayoutObserver.disconnect();this._toastLayoutObserver=null;window.removeEventListener('resize',this._layoutToasts);this.el.remove(); }
}
/** map marker kinds: [kind, icon, legend name] */
const MAP_KINDS = [['hero', '⭐', 'Landmark'], ['plaque', '📜', 'Plaque'], ['postcard', '📷', 'Postcard photo'], ['activity', '🎯', 'Activity'], ['bike', '🚲', 'Bikes'], ['entrance', '🚪', 'Entrance'], ['view', '👁', 'Viewpoint'], ['guide', '🚩', 'Tour guide'], ['waypoint', '📍', 'Waypoint'], ['you', '➤', 'You']];
const ICON = Object.fromEntries(MAP_KINDS.map(([k, i]) => [k, i]));
/**
 * Spot map: a top-down image of the scene's ground (the terrain painter: streets, paths, lawns, water, footprints)
 * with objective markers, the tour route and the player. Minimap (north-up, ~160 m around the player) in the UI
 * corner; draw(canvas, { full }) renders the whole scene for the map panel.
 */
export class SpotMap {
    constructor(ui, { image, bounds }) {
        this.ui = ui; this.img = image; this.b = bounds; this.markers = []; this.guide = null; this.player = { x: 0, z: 0, heading: 0 }; this.t = 0;
        this.mini = ui.$('.sp-mini canvas'); this.span = 160; this.sel = null; this.focus = null;
        this.hidden = new Set(['plaque', 'postcard']); // (owner, 2026-11-15: "clean this up") signs and postcards: off until shown with the legend
    }
    setMarkers(list) { this.markers = list; this._dirty = true; }
    /** the marker drawn nearest to canvas pixel (px, py) within r (full map), or null */
    hit(px, py, r) { let best = null, bd = r; for (const m of this.markers) { if (m._sx === undefined || this.hidden.has(m.kind)) continue; const d = Math.hypot(m._sx - px, m._sy - py); if (d < bd) { bd = d; best = m; } } return best; }
    setWaypoint(marker) { this.waypoint = marker ? {...marker,kind:'waypoint',icon:'📍',cur:true} : null; }
    worldAt(px,py) {
        const t=this._full; if(!t || px<0 || py<0 || px>t.AW || py>t.AH)return null;
        const x=(px-t.W/2)/t.k+t.cx,z=(py-t.H/2)/t.k+t.cz,b=this.b;
        return x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1 ? {x,z,label:'Custom waypoint'} : null;
    }
    update(dt, player) { this.player = player; this.t -= dt; if (this.t > 0) return; this.t = 0.15; this.draw(this.mini, { full: false }); }
    draw(cv, { full }) {
        const c = cv.getContext('2d'), W = cv.width, H = cv.height, b = this.b, p = this.player;
        const pd = (full && this.pad) || { right: 0, bottom: 0 }, AW = W - pd.right, AH = H - pd.bottom; // the side panel's area stays clear
        const span = full ? Math.max(b.x1 - b.x0, b.z1 - b.z0) : this.span, cx0 = full ? (b.x0 + b.x1) / 2 : p.x, cz0 = full ? (b.z0 + b.z1) / 2 : p.z, k = (full ? Math.min(AW, AH) * 1.1 : W) / span;
        const cx = cx0 + (full ? pd.right / 2 / k : 0), cz = cz0 + (full ? pd.bottom / 2 / k : 0);
        if(full)this._full={W,H,AW,AH,cx,cz,k};
        const T = (x, z) => [(x - cx) * k + W / 2, (z - cz) * k + H / 2];
        c.fillStyle = '#20262b'; c.fillRect(0, 0, W, H);
        if (this.img?.width > 0 && this.img.height > 0) { const iw = this.img.width / (b.x1 - b.x0), [ox, oy] = T(b.x0, b.z0); c.globalAlpha = 0.95; c.drawImage(this.img, ox, oy, (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); c.globalAlpha = 1; void iw; }
        // the guiding path (guide-path.js): what is left of the route from where the player stands, and how far it is
        const G = this.guide;
        if (G?.shown) { const R = G.track, q = R.pointAt(R.s, this._q || (this._q = [0, 0])); c.save(); c.lineJoin = c.lineCap = 'round'; c.beginPath(); { const [u, v] = T(q[0], q[1]); c.moveTo(u, v); }
            for (let i = R.seg + 1; i < R.n; i++) { const [u, v] = T(R.x[i], R.z[i]); c.lineTo(u, v); }
            c.strokeStyle = 'rgba(8,12,18,.85)'; c.lineWidth = Math.max(5, W / 130); c.stroke(); c.strokeStyle = G.colour; c.lineWidth = Math.max(3, W / 210); c.stroke(); c.restore(); }
        // icons only; a label only for the selected / hovered marker, the next tour stop and the entrances, never overlapping
        const fs = full ? Math.max(15, Math.round(W / 60)) : 15, rects = []; c.textAlign = 'center'; c.textBaseline = 'middle';
        const icon = (m, u, v) => { c.globalAlpha = m.done ? 0.5 : 1; const hl = m.cur || m === this.sel || this.focus?.includes(m);
            c.fillStyle = m.kind === 'waypoint' ? 'rgba(14,116,144,.96)' : hl ? 'rgba(251,191,36,.95)' : 'rgba(15,18,22,.72)'; c.beginPath(); c.arc(u, v, fs * 0.72, 0, 7); c.fill();
            c.font = `${fs}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`; c.fillStyle = '#fff'; c.fillText(m.icon || ICON[m.kind] || '•', u, v + 1); c.globalAlpha = 1; rects.push([u - fs * 0.75, v - fs * 0.75, u + fs * 0.75, v + fs * 0.75]); };
        const label = (m, u, v) => { const t = (m === this.sel ? m.name || m.label : m.short || m.label || '').slice(0, 40); if (!t) return; c.font = `600 ${Math.round(fs * 0.62)}px system-ui`; const w = c.measureText(t).width + 10, h = fs * 0.95;
            for (const dy of [fs * 1.25, -fs * 1.25, fs * 2.3]) { const r = [u - w / 2, v + dy - h / 2, u + w / 2, v + dy + h / 2]; if (rects.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) continue;
                rects.push(r); c.fillStyle = 'rgba(15,18,22,.85)'; c.fillRect(r[0], r[1], w, h); c.fillStyle = m === this.sel || m.cur ? '#fde68a' : '#fff'; c.fillText(t, u, v + dy + 1); return; } };
        const vis = [];
        const displayMarkers=this.markers.filter(m=>!this.waypoint||Math.hypot(m.x-this.waypoint.x,m.z-this.waypoint.z)>.1);
        if(this.waypoint)displayMarkers.push(this.waypoint);
        for (const m of displayMarkers) {
            m._sx = undefined; if (this.hidden.has(m.kind)) continue;
            let [u, v] = T(m.x, m.z); const off = u < 0 || v < 0 || u > W || v > H; if (off && full) continue;
            if (off) { if (!m.cur) continue; u = clamp(u, 10, W - 10); v = clamp(v, 10, H - 10); } // the current tour stop stays on the minimap edge
            m._sx = u; m._sy = v; vis.push(m);
        }
        const order = (m) => (m === this.sel ? 3 : m.cur ? 2 : this.focus?.includes(m) ? 1 : 0);
        vis.sort((a, b) => order(a) - order(b)); for (const m of vis) icon(m, m._sx, m._sy);
        if (full) for (const m of [...vis].sort((a, b) => order(b) - order(a))) if (order(m) > 0 || m.kind === 'entrance') label(m, m._sx, m._sy);
        // the player: arrow pointing along the heading (heading 0 = north = −z)
        const [u, v] = T(p.x, p.z), a = -(p.heading || 0), r = full ? 16 : 9;
        c.save(); c.translate(u, v); c.rotate(a); c.fillStyle = '#38bdf8'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.7, r * 0.8); c.lineTo(0, r * 0.4); c.lineTo(-r * 0.7, r * 0.8); c.closePath(); c.fill(); c.stroke(); c.restore();
        if (!full && G?.goal && G.state !== 'arrived' && G.state !== 'off') { // the minimap: metres left along the route (or "no route")
            const t = G.state === 'routed' ? `${Math.round(G.remaining)} m` : G.state === 'planning' ? '…' : 'no route'; c.font = '700 14px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
            const w = c.measureText(t).width + 14; c.fillStyle = 'rgba(8,12,18,.82)'; c.fillRect(W / 2 - w / 2, H - 24, w, 20); c.fillStyle = G.colour; c.fillText(t, W / 2, H - 13); }
        if (full) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(W - 120, H - 34, 108, 24); const L = 50 * k; c.fillStyle = '#fff'; c.fillRect(W - 112, H - 18, L, 3); c.font = '12px system-ui'; c.textAlign = 'left'; c.fillText('50 m', W - 108 + L, H - 20); }
    }
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function esc(s) { return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

/** chat bubbles anchored to {x, y, z} targets (getters allowed), scaled by distance, hidden off-screen */
export class BubbleLayer {
    constructor(el) { this.el = el; this.list = []; this.v = new THREE.Vector3(); this.cp = new THREE.Vector3(); }
    say(target, text, sub = '', cls = '', lang = '') {
        const b = document.createElement('div'); b.className = 'bubble ' + (cls || '');
        b.style.visibility = 'hidden'; // wait for the first projection
        const main = document.createElement('span'); main.textContent = text; if (lang) main.lang = lang; b.appendChild(main);
        if (sub) { const s = document.createElement('small'); s.textContent = sub; s.lang = 'en'; b.appendChild(s); }
        this.el.appendChild(b);
        const dur = 3200 + Math.min(4000, (text.length + sub.length) * 45);
        // A guide can replace a line before its timer expires. The old node
        // must not evict a live speaker or reserve space above the new line.
        if (this.list.length >= 5) this.list = this.list.filter(item => item.el.isConnected !== false);
        this.list.push({ target, el: b, until: performance.now() + dur });
        while (this.list.length > 5) this.list.shift().el.remove();
        return b;
    }
    update(camera) {
        const now = performance.now(), w = innerWidth, h = innerHeight;
        camera.getWorldPosition(this.cp);
        this.list = this.list.filter((b) => {
            if (b.el.isConnected === false) return false;
            if (now > b.until) { b.el.remove(); return false; }
            const t = b.target; this.v.set(t.x, t.y ?? 2.4, t.z).project(camera);
            const seen = this.v.z < 1 && Math.abs(this.v.x) < 1.1 && Math.abs(this.v.y) < 1.1;
            // the speaker the player is dealing with (data-prio: the guide, an activity's partner) is still read when he is
            // out of the picture: his bubble waits at the edge of the screen on his side (behind the camera: at the bottom)
            const pin = !seen && !!b.el.dataset.prio, vis = seen || pin;
            if (!vis) b.el.style.visibility = 'hidden';
            if (vis) {
                const d = Math.hypot(t.x - this.cp.x, (t.y ?? 0) - this.cp.y, t.z - this.cp.z), back = this.v.z >= 1;
                const nx = pin ? clamp(back ? -this.v.x : this.v.x, -1, 1) : this.v.x, ny = pin ? (back ? -1 : clamp(this.v.y, -1, 1)) : this.v.y;
                b.sx = (nx + 1) / 2 * w; b.sy = (1 - ny) / 2 * h; b.sc = pin ? 0.9 : Math.max(0.55, Math.min(1.05, 1.5 - d / 30)); b.d = d;
            }
            b.vis = vis; b.pin = pin; return true;
        });
        // notes 48/67: bubbles never overlap — the guide's (data-prio) first, then nearest speakers; at most 3 crowd bubbles;
        // a bubble that still collides after moving up is hidden; every bubble is clamped inside the viewport (never squeezed)
        const vis = this.list.filter((b) => b.vis).sort((a, b) => ((b.el.dataset.prio ? 1 : 0) - (a.el.dataset.prio ? 1 : 0)) || a.d - b.d), placed = []; let crowdN = 0;
        for (const b of vis) {
            const prio = !!b.el.dataset.prio; if (!prio && crowdN >= 3) { b.el.style.visibility = 'hidden'; continue; }
            const bw = (b.el.offsetWidth || 180) * b.sc, bh = ((b.el.offsetHeight || 40) + 8) * b.sc, x = Math.min(w - bw / 2 - 8, Math.max(bw / 2 + 8, b.sx)); let y = Math.min(h - 8, Math.max(bh + 8, b.sy)), ok = false;
            for (let k = 0; k < 6; k++) { const hit = placed.find((q) => Math.abs(q.x - x) < (q.w + bw) / 2 + 8 && y > q.y - q.h - 8 && y - bh < q.y + 8); if (!hit) { ok = true; break; } y = hit.y - hit.h - 8; if (y - bh < 4) break; }
            if (!ok) { b.el.style.visibility = 'hidden'; continue; }
            placed.push({ x, y, w: bw, h: bh }); if (!prio) crowdN++;
            // Translation must not change the available line width, or restart the entry animation.
            b.el.style.transform = `translate3d(${x}px,${y - 8 * b.sc}px,0) translate(-50%,-100%) scale(${b.sc})`;
            b.el.style.visibility = '';
            b.el.style.setProperty('--tx', (Math.max(-bw / 2 + 14, Math.min(bw / 2 - 14, b.sx - x)) / b.sc).toFixed(1) + 'px'); // the tail leans toward its speaker
        }
    }
    clear() { for (const b of this.list) b.el.remove(); this.list = []; }
}

/** a 3-D plaque: post + angled bronze board with the title and text (readable up close) */
export function plaqueMesh(pl, { style = 'bronze', w = 0.62, h = 0.42 } = {}) {
    const g = new THREE.Group(); g.name = 'plaque:' + pl.title;
    const c = canvas(512, 348), x = c.getContext('2d');
    const bg = style === 'bronze' ? ['#5a4627', '#3a2d17'] : style === 'park' ? ['#2f4a2e', '#1f331f'] : ['#2d3540', '#1b2129'];
    const gr = x.createLinearGradient(0, 0, 512, 348); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); x.fillStyle = gr; x.fillRect(0, 0, 512, 348);
    x.strokeStyle = style === 'bronze' ? '#b8975a' : '#c8d2c0'; x.lineWidth = 8; x.strokeRect(10, 10, 492, 328);
    const fg = style === 'bronze' ? '#f1dfb0' : '#eef2ea';
    fitDraw(x, pl.title.toUpperCase(), 30, 24, 452, 52, { font: (s) => `700 ${s}px Georgia, serif`, color: fg, max: 40 });
    fitDraw(x, pl.text, 34, 84, 444, 200, { font: (s) => `${s}px Georgia, serif`, color: fg, max: 26, min: 9, maxLines: 9, lineH: 1.25 });
    if (pl.credit) fitDraw(x, pl.credit, 34, 288, 444, 34, { font: (s) => `italic ${s}px Georgia, serif`, color: fg, max: 18, min: 8 });
    const t = canvasTexture(c);
    // (owner, 2026-11-15: "signs should not have text on both sides") the text is on the reading face only (+z, where the
    // reader stands); the back (−z) is the plain cast / painted plate like the edges. It used to carry the same texture,
    // which a box's −z face shows unmirrored, so every plaque read from behind as well.
    const face = new THREE.MeshStandardMaterial({ map: t, metalness: style === 'bronze' ? 0.45 : 0.1, roughness: 0.45 });
    const plate = new THREE.MeshStandardMaterial({ color: style === 'bronze' ? '#4a3b20' : '#2b2f2a', metalness: 0.7, roughness: 0.4 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), [...Array(4).fill(plate), face, plate]);
    board.position.set(0, style === 'bronze' ? 1.0 : 1.12, 0); board.rotation.x = style === 'bronze' ? -0.4 : -0.08; board.castShadow = true;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.95, 8), new THREE.MeshStandardMaterial({ color: '#2f3134', metalness: 0.6, roughness: 0.4 }));
    post.position.y = 0.47; post.castShadow = true;
    g.add(board, post);
    return g;
}
