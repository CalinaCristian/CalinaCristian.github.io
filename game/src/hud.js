import {inspectionEnabled} from './inspection.js';
import * as THREE from '../vendor/three.module.min.js';
import { ACHIEVEMENTS } from './data.js';
import { clamp } from './util.js';

const $ = (s) => document.querySelector(s);

/** DOM-based HUD: speed, street, objective, rage, ticker, toasts, bubbles, panels, prompts. */
export class HUD {
    constructor() {
        this.el = {
            speed: $('#speed'), unit: $('#speed-unit'), street: $('#street'), district: $('#district'),
            objective: $('#objective'), progress: $('#progress'), rage: $('#rage-fill'), rageWrap: $('#rage'),
            ticker: $('#ticker'), tickerText: $('#ticker span'), toasts: $('#toasts'), bubbles: $('#bubbles'),
            prompt: $('#prompt'), panel: $('#panel'), year: $('#year'), hint: $('#hint'), chapter: $('#chapter'),
            limit: $('#limit'), limitVal: $('#limit .val'), fuel: $('#fuel'), fuelFill: $('#fuel-fill'), fuelText: $('#fuel-text'),
            trip: $('#trip'), flash: $('#flash'), navline: $('#navline'), districtFlash: $('#district-flash'),
        };
        this._limitKey = '';
        this.bubbles = [];
        this.unlocked = new Set();
        this.rage = 0;
        this.tickerQueue = []; this.tickerTimer = 0;
        this._tmp = new THREE.Vector3();
    }
    setUnits(u) { this.units = u; this._speed = null; this.el.unit.textContent = u === 'mph' ? 'mph' : 'km/h'; }
    setSpeed(ms) { const v = this.units === 'mph' ? Math.round(Math.abs(ms) * 2.237) : Math.round(Math.abs(ms) * 3.6); if (v !== this._speed) { this._speed = v; this.el.speed.textContent = v; } }
    /** `place: false` = a caption that is not a district (the office address): no district announcement */
    setStreet(name, district, { place = true } = {}) {
        if (this._street !== name) { this._street = name; this.el.street.textContent = name || ''; }
        if (this._district !== district) { this._district = district; this.el.district.textContent = district || ''; }
        if (place && district && this._place !== district) { if (this._place !== undefined) this.flashDistrict(district); this._place = district; }
    }
    /** phones: the district name shows for a few seconds in the chapter line of the compact top-left card (desktop: the
     *  street / district caption at the top centre stays on) */
    flashDistrict(name) {
        const el = this.el.districtFlash, now = performance.now(); if (!el) return;
        if (now - ((this._flashed ||= new Map()).get(name) ?? -1e9) < 30000) return; // (no repeats while driving along a border)
        this._flashed.set(name, now);
        el.textContent = `📍 ${name}`; document.body.classList.add('district-flash');
        clearTimeout(this._districtT); this._districtT = setTimeout(() => document.body.classList.remove('district-flash'), 4000);
    }
    setObjective(text) { if (this._objective !== text) { this._objective = text; this.el.objective.innerHTML = text; } }
    setProgress(done, total, label = null) {
        this.el.progress.textContent = total == null ? String(done) : `${done}/${total}`;
        if (label) { const l = document.getElementById('progress-label'); if (l && l.textContent !== label) l.textContent = label; }
    }
    setYear(y) { this.el.year.textContent = y; }
    setChapter(t) { this.el.chapter.textContent = t; }
    setHint(t) { if (inspectionEnabled()) t += ' · F8 copy location · Places: jump between districts / visits'; if (this._hint !== t) { this._hint = t; this.el.hint.textContent = t; } }
    /** road sign with the current limit. value=null hides it. */
    setLimit(value, us, over) {
        const el = this.el.limit; if (!el) return;
        const key = value + ':' + us + ':' + over;
        if (key === this._limitKey) return; this._limitKey = key;
        el.classList.toggle('show', value != null);
        el.classList.toggle('us', !!us); el.classList.toggle('ro', !us);
        el.classList.toggle('over', !!over);
        if (value != null) this.el.limitVal.textContent = value;
    }
    setFuel(frac, text) {
        if (!this.el.fuel) return;
        const f = clamp(frac, 0, 1);
        const width = (f * 100).toFixed(1) + '%';
        if (width !== this._fuelWidth) {
            this._fuelWidth = width; this.el.fuelFill.style.width = width;
            this.el.fuel.classList.toggle('low', f < 0.15);
            this.el.fuel.classList.toggle('mid', f >= 0.15 && f < 0.3);
        }
        if (this._fuelText !== text) { this._fuelText = text; this.el.fuelText.textContent = text; }
    }
    setTrip(text) { if (this.el.trip && this._trip !== text) { this._trip = text; this.el.trip.innerText = text; } } // '\n' = line break
    setNavLine(html) { if (!this.el.navline) return; if (this._nav !== html) { this._nav = html; this.el.navline.innerHTML = html || ''; this.el.navline.classList.toggle('show', !!html); } }
    flash() { const f = this.el.flash; if (!f) return; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
    addRage(v, max = 100) { this.rage = clamp(this.rage + v, 0, max); return this.rage; }
    update(dt, camera, cityId, { bubbleFilter = null } = {}) {
        this.rage = Math.max(0, this.rage - dt * 1.5);
        const rage = Math.round(this.rage * 2) / 2; // DOM writes only when the bar actually changes
        if (rage !== this._rageShown) { this._rageShown = rage; this.el.rage.style.width = rage + '%'; this.el.rageWrap.classList.toggle('hot', rage > 70); }
        // bubbles follow their vehicle
        const now = performance.now();
        const w = window.innerWidth, h = window.innerHeight, shown = [], phone = document.body.classList.contains('touch') && Math.min(w, h) < 520;
        // The player's rig (including collision shake) has just moved. project() reads the
        // cached view matrix. Refresh the camera and its parents before the first projection.
        const cp = this.bubbles.length && camera.getWorldPosition(this._tmp2 || (this._tmp2 = new THREE.Vector3()));
        this.bubbles = this.bubbles.filter(b => {
            if (now > b.until) { b.el.remove(); return false; }
            // Excluded coordinate spaces expire normally without projecting their
            // world anchors through an unrelated office-local camera.
            if (bubbleFilter && !bubbleFilter(b)) { b.el.style.visibility = 'hidden'; return true; }
            this._tmp.set(b.v.x, b.v.bubbleY ?? 2.6, b.v.z).project(camera); // (pedestrians: just above the head; vehicles/crews: 2.6 m)
            const visible = this._tmp.z < 1 && Math.abs(this._tmp.x) < 1.2 && Math.abs(this._tmp.y) < 1.2;
            if (visible) {
                b.d = Math.hypot(b.v.x - cp.x, b.v.z - cp.z);
                b.x = (this._tmp.x + 1) / 2 * w; b.y = (1 - this._tmp.y) / 2 * h; b.s = clamp(1.6 - b.d / 40, phone ? 0.8 : 0.55, phone ? 1 : 1.1); // (phones: the font is already small)
                shown.push(b);
            } else b.el.style.visibility = 'hidden';
            return true;
        });
        this.placeBubbles(shown, w, h);
        // ticker
        this.tickerTimer -= dt;
        if (this.tickerTimer <= 0 && this.tickerQueue.length) {
            const t = this.tickerQueue.shift(); this.tickerQueue.push(t);
            this.el.tickerText.textContent = '📻 ' + t;
            this.el.ticker.classList.remove('show'); void this.el.ticker.offsetWidth; this.el.ticker.classList.add('show');
            this.tickerTimer = 14;
        }
    }
    /** speech bubbles: anchored over their speaker, kept inside the screen, never on top of each other or of the HUD
     *  panels (a bubble that collides moves up; one with no free place waits hidden) */
    placeBubbles(list, w, h) {
        if (!list.length) return;
        const now = performance.now();
        const resized = this._viewW !== w || this._viewH !== h;
        this._viewW = w; this._viewH = h;
        if (resized || !this._obst || now - this._obstT > 400) { // HUD panels to keep clear (re-read a few times a second)
            this._obstT = now; this._obst = [];
            for (const el of document.querySelectorAll('#hud .top-left, #hud .top-right, #hud .bottom-right, #hud > .bottom-left, #toasts > .toast, #ticker.show, #navline.show, #explore-bar, #pause-btn, #touch .pad.right, .tpedals, #prompt.show, #achv-toasts > .achv-toast, #story-chip')) {
                const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
                if (r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden') this._obst.push({ l: r.left, t: r.top, r: r.right, b: r.bottom });
            }
        }
        const placed = [...this._obst], gap = 4;
        list.sort((a, b) => a.d - b.d); // the nearest speaker keeps its place
        for (const b of list) {
            if (!b.w || b.viewW !== w || b.viewH !== h) {
                b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; b.viewW = w; b.viewH = h;
            }
            const bw = b.w * b.s, bh = (b.h + 8) * b.s; // (+ the tail)
            const x = clamp(b.x, bw / 2 + 6, w - bw / 2 - 6);
            const box = (y) => ({ l: x - bw / 2, r: x + bw / 2, t: y - bh, b: y });
            // Slide precisely above the blocker, keeping the existing maximum lift. Only
            // previously lifted bubbles need a small horizontal release margin at an edge.
            const pad = gap + (b.lifted ? 4 : 0), minY = Math.max(bh + gap, b.y - 9 * (bh / 3 + gap));
            let y = Math.min(b.y, h - gap);
            while (y >= minY) {
                const hit = placed.find(o => x - bw / 2 < o.r + pad && x + bw / 2 > o.l - pad &&
                    y - bh < o.b + gap && y > o.t - gap);
                if (!hit) break;
                y = hit.t - gap;
            }
            if (y < minY) { b.el.style.visibility = 'hidden'; continue; }
            b.lifted = y < Math.min(b.y, h - gap);
            placed.push(box(y));
            // Translate the tail tip to the anchor. One transform keeps placement and scale
            // on the same frame, independent of the opacity animation and layout rounding.
            b.el.style.transform = `translate3d(${x}px,${y - 8 * b.s}px,0) translate(-50%,-100%) scale(${b.s})`;
            b.el.style.visibility = '';
        }
    }
    setTicker(facts) { this.tickerQueue = [...facts]; this.tickerTimer = 3; }
    /** show a message in the radio ticker right away (traffic band changes…); the facts resume afterwards */
    tickerNow(text) {
        this.el.tickerText.textContent = '📻 ' + text;
        this.el.ticker.classList.remove('show'); void this.el.ticker.offsetWidth; this.el.ticker.classList.add('show');
        this.tickerTimer = 14; this.lastTickerNow = text;
    }
    /** a chat bubble with a given line over anything with {x, z} (roadworks crew, pedestrians); `sub` = translation */
    say(target, text, sub = '', cls = '') {
        const el = document.createElement('div');
        el.className = 'bubble ' + cls;
        el.style.visibility = 'hidden'; // a late utterance waits for its first projection
        el.textContent = text;
        if (sub) { const s = document.createElement('small'); s.textContent = sub; s.style.cssText = 'display:block;opacity:.75;font-size:.85em;margin-top:2px'; el.appendChild(s); }
        this.el.bubbles.appendChild(el);
        this.bubbles.push({ v: target, el, until: performance.now() + 4200 });
        if (this.bubbles.length > 14) { const b = this.bubbles.shift(); b.el.remove(); }
    }
    toast(title, body, cls = '') {
        const el = document.createElement('div');
        el.className = 'toast ' + cls;
        el.innerHTML = `<strong>${title}</strong>${body ? `<span>${body}</span>` : ''}`;
        this.el.toasts.appendChild(el);
        requestAnimationFrame(() => el.classList.add('show'));
        const phone = document.body.classList.contains('touch') && Math.min(innerWidth, innerHeight) < 520; // (phones: shorter, one line each, gone sooner)
        setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 500); }, phone ? 3200 : 4200);
    }
    achievement(id) {
        if (this.progression) return this.progression.unlock(id); // achievements.js (spec 23): persistence, queue, completion %
        if (this.unlocked.has(id)) return false;
        const a = ACHIEVEMENTS.find(x => x.id === id); if (!a) return false;
        this.unlocked.add(id);
        this.toast('🏆 ' + a.title, a.desc, 'achv');
        return true;
    }
    prompt(text, touchKey = 'Use') {
        const key = text && document.body.classList.contains('touch') ? touchKey : null;
        if (text === this._promptIn && key === this._promptKey) return;
        this._promptIn = text;
        this._promptKey = key;
        const useAction = !!text && /<kbd>(?:E|Enter)<\/kbd>/.test(text);
        document.body.classList.toggle('has-use-prompt', useAction);
        // Wide touch screens show the button name. Portrait puts the action right on that button.
        if (key) text = text.replace(/<kbd>E<\/kbd>/g, `<kbd>${key}</kbd>`).replace(/<kbd>Enter<\/kbd>/g, '<kbd>Car</kbd>');
        if (!text) { this.el.prompt.classList.remove('show'); return; }
        if (this.el.prompt.innerHTML !== text) this.el.prompt.innerHTML = text;
        if (useAction && this._touchPrompt !== text) {
            this._touchPrompt = text;
            const label = this.el.prompt.cloneNode(true); label.querySelectorAll('small,kbd').forEach(el => el.remove());
            const button = this._useButton ||= document.querySelector('#touch [data-btn=act]');
            if (button) {
                const action = label.textContent.trim().slice(0, 70) || 'Use';
                button.dataset.promptLabel = action;
                button.setAttribute('aria-label', action);
            }
        }
        this.el.prompt.classList.add('show');
    }
    /** full-screen panel; returns a promise resolved on close */
    panel(html, { closable = true } = {}) {
        const p = this.el.panel;
        p.innerHTML = `<div class="panel-inner">${html}${closable ? '<button class="btn close" data-close>Continue ▸</button>' : ''}</div>`;
        p.classList.add('show');
        return new Promise(res => {
            const close = () => { p.classList.remove('show'); window.removeEventListener('keydown', onKey); try { this.onPanelClose?.(); } catch { /* ignore */ } res(); };
            const onKey = (e) => { if (closable && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space')) { e.preventDefault(); close(); } };
            p.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
            setTimeout(() => window.addEventListener('keydown', onKey), 250);
            this._closePanel = close;
        });
    }
    closePanel() { if (this._closePanel) this._closePanel(); }
    get panelOpen() { return this.el.panel.classList.contains('show'); }
}
