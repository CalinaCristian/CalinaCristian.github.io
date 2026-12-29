// Game methods: menus — the big map and its navigation list, the pause panel (items, views, actions,
// settings) and units. Installed on Game.prototype by main.js (mixin).
import { chapterSelectHtml } from './chapters.js';
import { AIRPORTS } from './data.js';
import * as MINIMAP from './minimap.js';
import { mapPlaceActions } from './map-place-actions.js';
import { roadName, fmtDist } from './nav.js';
import { clamp } from './util.js';
import { save } from './save.js';
import { $, CAR_EXIT_SPEED, CITIES, fkey, mapFilter, money } from './game-common.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class MenuMethods {

    // ---------------------------------------------------------------------------------- big map + nav panel
    toggleMap(open) {
        if (open) this.basketball?.cancel('map');
        if (open) { this._ftT = 0; this._ftRing?.classList.remove('on'); }
        if (open) { const h = document.getElementById('map-route-hint'); if (h) h.textContent = ''; }
        if (open && this.explore?.active) { this.explore.openWorldMap(); return; } // M while roaming: the hub (its "Here" tab is the local map); in the story M is this district map
        const was = this.mapOpen; this.mapOpen = open;
        $('#bigmap-wrap').classList.toggle('show', open);
        if (was && !open) this.returnFocus();
        if (open) {
            const c = $('#bigmap');
            const narrow = window.innerWidth <= 900 && !(window.innerHeight <= 520 && window.innerWidth >= 600);
            const cssW = narrow ? window.innerWidth - 24 : Math.min(window.innerWidth - 330, 1100);
            const cssH = narrow ? Math.min(window.innerHeight * 0.42, 600) : Math.min(window.innerHeight - 106, 760);
            c.width = cssW * devicePixelRatio; c.height = cssH * devicePixelRatio;
            c.style.width = cssW + 'px'; c.style.height = cssH + 'px';
            if (!this.mapView || this.mapView.city !== this.city.id) {
                const b = this.world.bounds; const pad = 60;
                const fit = Math.min(c.width / (b.maxX - b.minX - pad * 2), c.height / (b.maxZ - b.minZ - pad * 2)) * 0.98;
                // start zoomed around the player for big (OSM) cities
                const scale = Math.max(fit, Math.min(0.35 * devicePixelRatio, c.width / 9000));
                this.mapView = { city: this.city.id, cx: scale > fit * 1.01 ? this.player.x : (b.minX + b.maxX) / 2, cz: scale > fit * 1.01 ? this.player.z : (b.minZ + b.maxZ) / 2, scale, fit };
            }
            this.redrawMap();
            this.buildNavList();
            if (!this._wheelBound) {
                this._wheelBound = true;
                $('#map-fast-travel').textContent = 'Fast travel';
                $('#map-world').textContent = 'World map';
                $('#map-close').textContent = 'Close';
                $('#bigmap-wrap .map-desktop-help').textContent = 'Click to mark a waypoint · Drag to pan · Scroll to zoom';
                c.addEventListener('wheel', (e) => { e.preventDefault(); const mv = this.mapView; mv.scale = clamp(mv.scale * (e.deltaY < 0 ? 1.2 : 1 / 1.2), mv.fit * 0.8, 3 * devicePixelRatio); this.redrawMap(); }, { passive: false });
            }
        }
    }
    redrawMap() {
        const c = $('#bigmap'); const mv = this.mapView;
        this.bigmap.draw({ cx: mv.cx, cz: mv.cz, scale: mv.scale, heading: null, player: this.player, pois: this.world.pois, objective: this.objective, full: true, vehicles: this.traffic.vehicles });
        const ctx = this.bigmap.ctx;
        this.drawRouteOverlay(ctx, c, { cx: mv.cx, cz: mv.cz, scale: mv.scale });
        // stations (fallback ones are not world POIs)
        ctx.save(); ctx.translate(c.width / 2, c.height / 2); ctx.scale(mv.scale, mv.scale); ctx.translate(-mv.cx, -mv.cz);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        // (place pins: drawn by MiniMap only — one renderer, filtered by the shared map filter)
        ctx.restore();
    }
    onMapClick(e) {
        const c = $('#bigmap'); const r = c.getBoundingClientRect(); const mv = this.mapView; if (!mv) return;
        const px = (e.clientX - r.left) * (c.width / r.width), py = (e.clientY - r.top) * (c.height / r.height);
        const x = (px - c.width / 2) / mv.scale + mv.cx, z = (py - c.height / 2) / mv.scale + mv.cz;
        if (e.shiftKey) { mv.cx = x; mv.cz = z; this.redrawMap(); return; }
        const ne = this.nav.index.nearest(x, z, 400);
        const hitR = 18 * (c.width / r.width) / mv.scale;
        const place = (this.navItems || []).filter(p => (!p.cat || MINIMAP.filterOn?.(p.cat) !== false) && Math.hypot(p.x - x, p.z - z) < hitR).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
        this.setNavDest(place ? { x: place.nx ?? place.x, z: place.nz ?? place.z, label: place.label, station: place.group === 'Gas stations' } : { x, z, label: ne ? `Waypoint · ${roadName(ne.edge)}` : 'Waypoint' }, true);
        if (this.nav.route && this.hud.achievement('navigator')) this.audio.chime();
        this.audio.blip(880, 0.06, 0.08);
        this.redrawMap(); this.buildNavList();
    }
    buildNavList() {
        const ft = $('#map-fast-travel'), status = this.fastTravelStatus(); if (ft) { ft.disabled = status.disabled; ft.title = status.note; }
        const wb = $('#map-world'); if (wb) wb.hidden = !this.explore?.openWorldMap;
        const p = this.player; const items = this.navItems = [];
        const dist = (x, z) => fmtDist(Math.hypot(x - p.x, z - p.z), this.city.units);
        const add = (group, icon, label, x, z, cat = null, q = null) => { if (x === undefined || z === undefined) return; items.push({ group, icon, label, x, z, cat, nx: q?.nx ?? null, nz: q?.nz ?? null, walk: q?.walk || 0 }); };
        const n = this.nextStop;
        if (n && n.poiRef) add('Next objective', n.icon, `Next: ${n.short}`, n.poiRef.doorX ?? n.poiRef.x, n.poiRef.doorZ ?? n.poiRef.z);
        for (const s of this.stops) if (s.poiRef && s !== n) add('Offices', s.icon, `${s.short}${this.visited.has(s.id) ? ' ✓' : ''}`, s.poiRef.doorX ?? s.poiRef.x, s.poiRef.doorZ ?? s.poiRef.z, 'cv');
        if (this.airport) add('Travel', '✈️', AIRPORTS[this.city.id].name, this.airport.doorX ?? this.airport.x, this.airport.doorZ ?? this.airport.z);
        const st = [...this.stations].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).filter(s => this.stationOffered(s)).slice(0, 6);
        for (const s of st) add('Gas stations', '⛽', `${s.brand} · ${this.city.units === 'mph' ? '$' + s.price.toFixed(2) + '/gal' : s.price.toFixed(2) + ' RON/L'}`, s.x, s.z, 'fuel');
        if (this.places?.length) {
            // every reachable place of the district by category (world-data places.json): nearest first, long lists capped
            const order = ['landmark', 'spot', 'park', 'transit', 'business'], cap = { business: 60, transit: 20 }; // (CV stops: "Offices" above; fuel: "Gas stations")
            const groupName = { landmark: 'Landmarks', spot: 'Tourist spots', park: 'Parks', transit: 'Transit', business: 'Shops' };
            for (const cat of order) {
                const L = this.places.filter(q => q.cat === cat).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, cap[cat] || 40);
                for (const q of L) add(groupName[cat] || q.label, q.icon, q.name, q.x, q.z, cat, q);
            }
        } else {
            const lms = (this.bigmap.landmarks || []).slice(0, 12);
            for (const l of lms) add('Landmarks', '📍', l.label || l.name || l.id, l.x, l.z, 'landmark');
        }
        let html = '', replay = '';
        if (this.foot?.active && this.carBody?.parent) html += `<div class="nav-item active"><span>Your car <small>${fmtDist(Math.hypot(this.player.x - this.foot.x, this.player.z - this.foot.z), this.city.units)}</small></span><button data-car="route">Walk there</button><button data-car="call" title="Call the car to you">Call</button></div>`;
        if (this.ch) {
            const next = this.chapters[this.chapterIdx + 1];
            if (this.chapterDone && next) html += `<div class="nav-item active"><span>Next chapter · ${esc(next.title)}</span><button data-chapter="${this.chapterIdx + 1}">Go</button></div>`;
            replay = chapterSelectHtml(this.chapters, this.progress, this.chapterIdx).replace('<h4>Chapters</h4>', '');
        }
        if (this.explore?.destination?.remote) html += `<div class="nav-item active"><span>${esc(this.explore.destination.label)} <small>Another area · hold F to travel</small></span><button data-nav="-1">Clear</button></div>`;
        if (this.navManual) html += `<div class="nav-item active"><span>${esc(this.nav.dest?.label || 'Waypoint')}</span><button data-nav="-1">Clear</button></div>`;
        const spotsHere = (this.spotsMod?.SPOTS || []).filter(sp => sp.city === this.city.id);
        // collapsible groups (owner note 81: the full list was overwhelming): the essentials open, the long lists closed with a
        // count; a group's checkbox is the same category toggle as the map legend (minimap.js MAP_FILTER, shared)
        const OPEN = new Set(['Next objective']);
        const F = mapFilter(), open = this._navOpen || (this._navOpen = {});
        const groups = []; items.forEach((it, i) => { let gr = groups[groups.length - 1]; if (!gr || gr.name !== it.group) groups.push(gr = { name: it.group, cat: it.cat, rows: [] }); gr.rows.push(i); });
        for (const gr of groups) {
            const isOpen = open[gr.name] ?? (OPEN.has(gr.name) && (!gr.cat || MINIMAP.filterOn?.(gr.cat) !== false)), cb = gr.cat && fkey(gr.cat) in F ? `<input type="checkbox" data-filter="${gr.cat}" title="Show on the map" aria-label="Show ${gr.name} on map"${F[fkey(gr.cat)] ? ' checked' : ''}>` : '';
            html += `<details class="nav-group" data-group="${gr.name}"${isOpen ? ' open' : ''}><summary><span>${gr.name}</span><small>${gr.rows.length}${isOpen ? '' : ' ›'}</small>${cb}</summary>`;
            for (const i of gr.rows) { const it = items[i]; html += `<div class="nav-item"><span class="nav-place-name">${esc(it.label)} <small>${dist(it.x, it.z)}${it.walk ? ` · walk the last ${fmtDist(it.walk, this.city.units)}` : ''}</small></span>${mapPlaceActions(i, it.label)}</div>`; }
            html += '</details>';
        }
        const section = (label, contents) => `<details class="nav-group" data-group="${label}"${open[label] ? ' open' : ''}><summary><span>${label}</span><small>${open[label] ? '' : ' ›'}</small></summary>${contents}</details>`;
        if (replay) html += section('Replay a chapter', replay);
        if (spotsHere.length) html += section('Visit a location', this.spotGroupsHtml(spotsHere, { heading: 'h4', button: 'Visit' }));
        html += '<div class="nav-item"><span>Time, weather &amp; season</span><button data-cond="1">Open</button></div>';
        $('#navlist').innerHTML = html;
    }

    // ---------------------------------------------------------------------------------- pause menu (note 72)
    pauseItems() {
        const st = this.state, inGame = ['drive', 'foot', 'office'].includes(st) && !!this.world;
        const ex = this.explore, droneOn = !!ex?.drone?.active;
        const items = [['resume', 'Resume']];
        if (ex?.active && this.chapters?.length) { const i = this.chapters.findIndex((c) => !this.progress?.done?.has(c.id)); if (i >= 0) items.push(['resume-story', 'Resume story']); }
        if (droneOn) items.push(['drone-land', 'Land drone']);
        if (st === 'spot') {
            const e = this.spotEntry || {}, same = (this.spotsMod?.SPOTS || []).filter(x => x.scene && x.scene === e.scene && x.id !== this.spotId && this.spot?.spot?.spawns?.[x.id]);
            for (const x of same) items.push(['tp:' + x.id, `Walk to ${x.name}`]);
            items.push(['leave-spot', 'Leave tourist spot']);
        }
        if (inGame && st !== 'office' && !ex?.active || st === 'spot' && this.spot?.openMap) items.push(['map', 'Map']);
        if (['drive', 'foot', 'spot'].includes(st)) { const ft = this.fastTravelStatus(); items.push(['fast-travel', 'Fast travel', ft.note, ft.disabled]); }
        if (st === 'drive' || st === 'foot') items.push(['reset-position', 'Reset position', st === 'drive' ? 'Move to the nearest road' : 'Move to the nearest sidewalk', droneOn || !!this.refuel || (st === 'drive' && Math.abs(this.player?.speed || 0) >= 6)]);
        if (st === 'drive' && !droneOn) {
            const blocked = this.refuel ? 'Finish refuelling first' : Math.abs(this.player?.speed || 0) > CAR_EXIT_SPEED ? 'Stop the car first' : '';
            items.push(['car-exit', 'Get out of the car', blocked, !!blocked]);
        }
        if (st === 'drive' && !droneOn) items.push(['headlights', 'Headlights', this.headlightsOn ? 'On' : 'Off']);
        if (ex?.openWorldMap) items.push(['worldmap', 'World map']);
        if (this.clamp && !this.clamp.paid && (st === 'drive' || st === 'foot')) items.push(['pay-clamp', 'Pay fine', `wheel clamp${this.clamp.amount ? ' · ' + money(this.clamp.cur, this.clamp.amount) : ''}`]);
        if (st === 'foot' && this.carBody?.parent) items.push(['car-route', 'Walk back to the car'], ['car-return', 'Return to the car'], ['car-call', 'Call the car']);
        if (this.chapters) items.push(['chapters', 'Chapters']);
        if (this.spotsMod?.SPOTS?.length) items.push(['spots', 'Tourist spots']);
        if (['drive', 'foot', 'spot'].includes(st)) items.push(['conditions', 'Time, weather & season']);
        if (this.achievements?.open) { let pct = null; try { pct = this.achievements.completion?.().pct; } catch { /* ignore */ } items.push(['achievements', `Achievements${pct != null ? ` · ${pct} %` : ''}`]); }
        if (ex && !droneOn && (st === 'foot' || st === 'spot')) items.push(['drone', 'Deploy drone']);
        if (this.photo && st !== 'drive') items.push(['photo', 'Photo mode']);
        if (this.save?.openGallery || save?.openGallery) items.push(['gallery', 'Photo gallery']);
        if (document.getElementById('controls-dialog')) items.push(['controls', 'Controls']);
        items.push(['settings', 'Settings']);
        items.push(['main-menu', 'Main menu']);
        return items;
    }
    buildPause() {
        if (document.getElementById('pause-menu')) return;
        const btn = document.createElement('button'); btn.id = 'pause-btn'; btn.title = this.touch ? 'Menu & pause (Esc)' : 'Pause (Esc)'; btn.setAttribute('aria-label',btn.title); btn.textContent = this.touch ? '☰' : '⏸';
        btn.addEventListener('click', (e) => { e.preventDefault(); this.togglePause(); });
        document.body.appendChild(btn);
        const el = document.createElement('div'); el.id = 'pause-menu'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'pause-title'); el.setAttribute('aria-modal', 'true');
        document.body.appendChild(el);
        el.addEventListener('click', (e) => { const b = e.target.closest('[data-pa]'); if (b && !b.disabled) this.pauseAction(b.dataset.pa, b); else if (e.target === el) this.togglePause(false); });
        el.addEventListener('input', (e) => this.pauseSetting(e.target));
        el.addEventListener('change', (e) => this.pauseSetting(e.target));
        el.addEventListener('keydown', (e) => {
            // Keep menu keys out of the driving input listener on window.
            e.stopPropagation();
            if (e.key === 'Escape') {
                e.preventDefault();
                const section = el.querySelector('details[open]');
                if (section) { section.open = false; section.querySelector('summary').focus(); }
                else if (this._pauseView !== 'main' && this.state !== 'menu') this.pauseAction('back');
                else this.togglePause(false);
                return;
            }
            if (e.code === 'KeyM' && !e.repeat && this._pauseView === 'main' && this.state !== 'office') el.querySelector('[data-pa=map], [data-pa=worldmap]')?.click();
            if (e.key !== 'Tab') return;
            const controls = [...el.querySelectorAll('button:enabled, summary, input, select')].filter(b => b.getClientRects().length);
            const first = controls[0], last = controls.at(-1);
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        });
    }
    get pauseOpen() { return !!this._pauseOpen; }
    togglePause(open = !this._pauseOpen, view = 'main') {
        this.buildPause();
        const el = document.getElementById('pause-menu');
        if (open && !['drive', 'foot', 'office', 'spot'].includes(this.state) && !(this.state === 'menu' && view === 'settings')) return;
        if (open) {
            if (typeof this.spot?.cancelActivities === 'function') this.spot.cancelActivities('pause');
            else this.spot?.spot?.ctx?.extras?.venueActivities?.cancel('pause');
            this.basketball?.cancel('pause');
            if (this.photo?.active) this.photo.close();
            if (this.mapOpen) this.toggleMap(false);
            if (this.condOpen) this.toggleConditions(false);
            this.input.releaseLock(); this.input.lookAllowed = false; this.input.flush();
            this._pauseOpen = true; this.renderPause(view); el.classList.add('show'); document.body.classList.add('paused');
            if (this.state === 'menu') $('#menu').inert = true;
            this.audio.stopEngine?.();
            (el.querySelector('.pm-nav [data-pa=resume]') || el.querySelector('[data-pa]'))?.focus({ preventScroll: true });
        } else if (this._pauseOpen) {
            this._pauseOpen = false; el.classList.remove('show'); document.body.classList.remove('paused');
            if (this.state === 'menu') { $('#menu').inert = false; $('#menu-settings')?.focus({ preventScroll: true }); this.input.flush(); }
            else this.returnFocus();
        }
    }
    renderPause(view = 'main') {
        const el = document.getElementById('pause-menu'); if (!el) return;
        const where = this.state === 'spot' ? (this.spotEntry?.name || 'Tourist spot') : this.state === 'office' ? (this.office?.stop?.company || 'Office')
            : this.state === 'menu' ? 'Drive My CV' : this.freeRoam ? `Free roam · ${this.city?.districts?.[this.district]?.name || ''}` : this.ch ? `Chapter ${this.chapterIdx + 1}/${this.chapters.length} · ${this.ch.title}` : (this.city?.name || '');
        let body = '';
        if (view === 'main') {
            const primary = [], actions = [], destinations = [], options = [], quick = [];
            // These describe the gameplay keys, including the hold action.
            // M is routed to exactly one map for each mode.
            const roaming = this.explore?.active && ['drive', 'foot'].includes(this.state);
            const keys = {
                resume: 'Esc', map: 'M', worldmap: roaming ? 'M' : '',
                'fast-travel': 'Hold F', 'reset-position': 'R', 'car-exit': 'E / Enter',
                headlights: 'L', conditions: 'K', 'car-return': 'V',
                'car-call': this.explore?.drone?.active ? '' : 'T',
                drone: 'G', 'drone-land': 'G', photo: 'P',
            };
            const shortcuts = { 'fast-travel': 'Fast travel', 'reset-position': 'Reset position', headlights: 'Headlights', conditions: 'Time & weather', drone: 'Drone', photo: 'Photo mode' };
            for (const [id, label, note, disabled] of this.pauseItems()) {
                const compact = this.touch && shortcuts[id];
                const target = compact ? quick
                    : ['resume', 'resume-story', 'drone-land', 'leave-spot', 'map', 'worldmap', 'pay-clamp'].includes(id) ? primary
                    : ['chapters', 'spots', 'achievements'].includes(id) || id.startsWith('tp:') ? destinations
                    : ['controls', 'settings', 'main-menu'].includes(id) ? options : actions;
                const hint = compact ? (id === 'headlights' ? note : '') : note;
                const key = !this.touch && keys[id];
                target.push(`<button data-pa="${esc(id)}"${disabled ? ' disabled' : ''}${note ? ` title="${esc(note)}"` : ''}><span>${esc(compact || label)}${hint ? `<small>${esc(hint)}</small>` : ''}</span>${key ? `<kbd>${key}</kbd>` : ''}</button>`);
            }
            const group = (label, items) => !items.length ? '' : items.length === 1 ? items[0]
                : `<details name="pause-tools"><summary>${label}</summary><div class="pm-tools">${items.join('')}</div></details>`;
            body = `<div class="pm-nav">${primary.join('')}${group(this.state === 'drive' ? 'Car &amp; actions' : 'Actions', actions)}${group('Story &amp; places', destinations)}${options.join('')}</div>`;
            if (quick.length) body += `<div class="pm-quick">${quick.join('')}</div>`;
        } else if (view === 'chapters') body = `<div class="pm-list">${this.chapters.map((c, i) => {
            const ok = this.progress.reached.has(c.id) || i === 0;
            const location = this.city?.districts?.[c.district]?.name || CITIES[c.city]?.districts?.[c.district]?.name || c.district;
            return `<button data-pa="chapter:${i}"${ok ? '' : ' disabled'}><span>${esc(c.year)} · ${esc(c.title)}<small>${esc(location)}${this.progress.done.has(c.id) ? ' · Completed' : !ok ? ' · Locked' : ''}</small></span></button>`;
        }).join('')}</div>`;
        else if (view === 'spots') body = `<div class="pm-list">${(this.spotsMod?.SPOTS || []).map(sp => `<button data-pa="spot:${esc(sp.id)}"><span>${esc(sp.name)}<small>${sp.city === 'bucharest' ? 'Bucharest' : sp.area === 'bellevue' ? 'Bellevue' : 'Seattle'}</small></span></button>`).join('')}</div>`;
        else if (view === 'settings') {
            const q = this.quality, u = this.loadStr('units', 'auto'), sens = this.input.sens ?? 1, vol = this.audio.volume ?? 1;
            body = `<div class="pm-set">
${['menu', 'drive', 'foot', 'spot'].includes(this.state) ? '<button class="btn" data-pa="conditions">Time, weather &amp; season</button>' : ''}
<label>Graphics quality <select data-set="quality">${['auto', 'ultra', 'high', 'medium', 'low'].map(x => `<option value="${x}"${x === q ? ' selected' : ''}>${x[0].toUpperCase() + x.slice(1)}</option>`).join('')}</select></label>
<label>Mouse / touch look sensitivity <input type="range" data-set="sens" min="0.3" max="2.5" step="0.05" value="${sens}"></label>
<label class="cb"><input type="checkbox" data-set="invert"${this.input.invertY ? ' checked' : ''}> Invert vertical look</label>
<label>Mouse look <select data-set="look">${[['lock', 'Pointer lock (click the view)'], ['hold', 'Hold right button'], ['off', 'Off']].map(([v, l]) => `<option value="${v}"${v === this.input.lookMode ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
<label>Volume <input type="range" data-set="volume" min="0" max="1" step="0.05" value="${vol}"></label>
<label class="cb"><input type="checkbox" data-set="mute"${this.audio.muted ? ' checked' : ''}> Mute</label>
<label class="cb"><input type="checkbox" data-set="minimap"${this.opts.minimap ? ' checked' : ''}> Mini-map</label>
<label class="cb"><input type="checkbox" data-set="hud"${this.opts.hudOff ? '' : ' checked'}> HUD</label>
<label>Units <select data-set="units">${[['auto', 'Local (km/h in Bucharest, mph in Seattle)'], ['kmh', 'km/h'], ['mph', 'mph']].map(([v, l]) => `<option value="${v}"${v === u ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>`;
        }
        const back = view === 'main' || this.state === 'menu' ? '' : '<button class="pm-back" data-pa="back">← Back</button>';
        const title = { main: 'Paused', chapters: 'Chapters', spots: 'Tourist spots', settings: 'Settings' }[view] || 'Paused';
        el.innerHTML = `<div class="pm-card" data-view="${view}"><div class="pm-head"><div><div class="pm-eyebrow">${esc(where)}</div><h2 id="pause-title">${title}</h2></div><button class="pm-x" data-pa="resume" aria-label="${this.state === 'menu' ? 'Close settings' : 'Resume game'}">×</button></div>${back}${body}</div>`;
        this._pauseView = view;
        if (el.classList.contains('show')) (el.querySelector('.pm-back') || el.querySelector('.pm-nav button') || el.querySelector('.pm-x')).focus({ preventScroll: true });
    }
    pauseAction(a, b) {
        const [k, arg] = a.split(/:(.*)/s);
        if (k === 'resume') return this.togglePause(false);
        if (k === 'controls') return document.querySelector('#controls-dialog')?.showModal();
        if (k === 'back') {
            const previous = this._pauseView;
            this.renderPause('main');
            const opener = document.querySelector(`#pause-menu [data-pa="${previous}"]`);
            const group = opener?.closest('details');
            if (group) group.open = true;
            opener?.focus();
            return;
        }
        if (['chapters', 'spots', 'settings'].includes(k)) return this.renderPause(k);
        if (k === 'fast-travel' && this.fastTravelStatus().disabled) return;
        const ex = this.explore;
        if (ex) { // explore.js API: world map, drone, back to the story; a place-changing action lands the drone first
            if (k === 'worldmap') { ex.openWorldMap(); return; }
            if (k === 'drone') { this.togglePause(false); setTimeout(() => ex.deployDrone(), 60); return; }
            if (k === 'drone-land') { this.togglePause(false); ex.landDrone(); return; }
            if (k === 'resume-story') { this.togglePause(false); ex.resumeStory(); return; }
            if (ex.drone?.active && !['photo', 'achievements'].includes(k)) ex.hooks?.abortDrone?.();
        }
        this.togglePause(false);
        if (k === 'car-exit') this.exitCar();
        else if (k === 'map') this.state === 'spot' ? this.spot.openMap() : this.toggleMap(true);
        else if (k === 'fast-travel') this.fastTravelToObjective();
        else if (k === 'reset-position') this.resetPosition();
        else if (k === 'headlights') { this.headlights = !this.headlightsOn; this.hud.toast(this.headlights ? '💡 Headlights on' : '💡 Headlights off', ''); }
        else if (k === 'conditions') { this.buildConditions(); this.toggleConditions(true, { any: true }); }
        else if (k === 'achievements') this.achievements?.open?.();
        else if (k === 'photo') { if (this.state === 'drive') this.hud.toast('Get out first', this.touch ? 'Stop and tap Get out.' : 'Stop and press E to get out.', 'warn'); else this.photo?.open?.(); }
        else if (k === 'gallery') (this.save || save)?.openGallery?.();
        else if (k === 'car-route') this.routeToCar();
        else if (k === 'car-return') this.backToCar();
        else if (k === 'car-call') this.callCar();
        else if (k === 'pay-clamp') this.payClamp();
        else if (k === 'main-menu') { this.toMainMenu(); }
        else if (k === 'leave-spot') this.leaveSpot();
        else if (k === 'tp' && this.spot) { this.spot.teleport(arg); this.spotId = arg; this.spotEntry = this.spotsMod?.SPOTS?.find(x => x.id === arg) || this.spotEntry; }
        else if (k === 'chapter') { if (this.state === 'spot') this.leaveSpot(); if (this.started) this.goToChapter(+arg); else this.start(+arg); }
        else if (k === 'spot') this.enterSpot(arg);
    }
    pauseSetting(t) {
        const k = t?.dataset?.set; if (!k) return;
        if (k === 'quality') { this.setQuality(t.value); const q = $('#quality'); if (q) q.value = t.value; }
        else if (k === 'sens') { this.input.sens = +t.value; this.saveStr('sens', t.value); }
        else if (k === 'invert') { this.input.invertY = t.checked; this.saveOpt('invertY', t.checked); }
        else if (k === 'look') { this.opts.look = t.value; this.saveStr('look', t.value); this.input.setLookMode(t.value); this.applyOpts(); }
        else if (k === 'volume') { this.audio.setVolume?.(+t.value); this.saveStr('volume', t.value); }
        else if (k === 'mute') { this.audio.setMuted(t.checked); const m = $('#mute'); if (m) m.textContent = t.checked ? 'Sound off' : 'Sound on'; }
        else if (k === 'minimap') { this.opts.minimap = t.checked; this.saveOpt('minimap', t.checked); this.applyOpts(); }
        else if (k === 'hud') { this.opts.hudOff = !t.checked; this.saveOpt('hudOff', this.opts.hudOff); document.body.classList.toggle('hud-off', this.opts.hudOff); }
        else if (k === 'units') { this.saveStr('units', t.value); this.applyUnits(); }
    }
    /** units preference: 'auto' = the city's own, else km/h or mph everywhere */
    applyUnits() {
        if (!this.city) return;
        if (this.city._units0 === undefined) this.city._units0 = this.city.units;
        const u = this.loadStr('units', 'auto'); this.city.units = u === 'auto' ? this.city._units0 : u;
        this.hud.setUnits(this.city.units); this._closeCarScreen = true;
    }
}
