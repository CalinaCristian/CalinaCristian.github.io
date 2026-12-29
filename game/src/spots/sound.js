// ============================================================================
//  Spot ambience (procedural WebAudio plus the busker recording): sources mixed
//  by distance — traffic drone, bridge expansion-joint thumps, crowd murmur,
//  water, wind, birds (crows / gulls / songbirds), market calls (bells). Hooks:
//  spot.sound.add(kind, x, z, radius, gain); spot.sound.play(kind) one-shots.
// ============================================================================
import { buskerAudio } from './busker-audio.js';

export class SpotSound {
    /** @param {{audio?: {ctx, master}, crowd?:object}} o  reuse the game's AudioContext when given */
    constructor(o = {}) {
        this.host = o.audio || null; this.sources = []; this.ctx = null; this.started = false; this.t = 0; this.muted = false;
        this.busker = buskerAudio(o.crowd);
        this._gesture = () => this.start();
        if (!this.host?.ctx) { addEventListener('pointerdown', this._gesture, { once: true }); addEventListener('keydown', this._gesture, { once: true }); }
        else this.start();
    }
    add(kind, x, z, radius = 60, gain = 1) { const s = { kind, x, z, radius, gain, node: null }; this.sources.push(s); if (this.started) this._make(s); return s; }
    start() {
        if (this.started) return;
        try {
            this.host?.init?.();
            if (this.host?.ctx) { this.ctx = this.host.ctx; this.out = this.ctx.createGain(); this.out.connect(this.host.master || this.ctx.destination); }
            else { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.ctx = new AC(); this.out = this.ctx.createGain(); this.out.connect(this.ctx.destination); }
            this.out.gain.value = this.muted ? 0 : 0.7;
            const n = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
            let b = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = w * 0.5 + b * 3.5; } // white + brown mix
            this.noise = buf; this.started = true;
            for (const s of this.sources) this._make(s);
            this.ctx.resume?.();
        } catch (e) { console.info('[spots] audio unavailable', e?.message || e); }
    }
    _noise(type, f, q) { const src = this.ctx.createBufferSource(); src.buffer = this.noise; src.loop = true; src.playbackRate.value = 0.8 + Math.random() * 0.4; const fl = this.ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; src.connect(fl); src.start(0, Math.random() * 1.5); return fl; }
    _make(s) {
        const c = this.ctx, g = c.createGain(); g.gain.value = 0; g.connect(this.out); s.node = g;
        if (s.kind === 'traffic') this._noise('lowpass', 260, 0.7).connect(g);
        else if (s.kind === 'crowd') { const a = this._noise('bandpass', 520, 0.9), b = this._noise('bandpass', 1150, 1.4), m = c.createGain(); m.gain.value = 0.6; a.connect(m); b.connect(m); const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.37; lg.gain.value = 0.25; lfo.connect(lg); lg.connect(m.gain); lfo.start(); m.connect(g); }
        else if (s.kind === 'water') { const a = this._noise('highpass', 1400, 0.5), b = this._noise('bandpass', 400, 0.6); a.connect(g); b.connect(g); }
        else if (s.kind === 'waterfall') { const a = this._noise('bandpass', 900, 0.4); a.connect(g); }
        else if (s.kind === 'wind') { const a = this._noise('bandpass', 300, 0.3); a.connect(g); const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.08; lg.gain.value = 120; lfo.connect(lg); lg.connect(a.frequency); lfo.start(); }
        else if (s.kind === 'hum') { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = 58; o.connect(g); o.start(); }
        // event kinds ('thump', 'crows', 'gulls', 'birds', 'bell', 'calls') are scheduled in update()
        s.next = 1 + Math.random() * 3;
    }
    /** listener position → per-source gains; schedules one-shot events */
    update(dt, x, z, camera, blocked = false) {
        if (!this.started || !this.ctx) return;
        if (this.busker) {
            if (blocked || this.muted || this.host?.muted || this.host?.volume === 0) this.busker.pause();
            else this.busker.update(this.ctx, this.out, camera);
        }
        this.t += dt;
        const now = this.ctx.currentTime;
        for (const s of this.sources) {
            const d = Math.hypot(x - s.x, z - s.z), k = s.radius > 0 ? Math.max(0, 1 - d / s.radius) : 1, v = s.gain * k * k;
            if (s.node && !['thump', 'crows', 'gulls', 'birds', 'bell', 'calls'].includes(s.kind)) s.node.gain.setTargetAtTime(v * ({ traffic: 0.5, crowd: 0.35, water: 0.25, waterfall: 0.45, wind: 0.2, hum: 0.05 }[s.kind] || 0.3), now, 0.4);
            else if (v > 0.02) { s.next -= dt; if (s.next <= 0) { s.next = ({ thump: 1.2 + Math.random() * 3, crows: 6 + Math.random() * 12, gulls: 5 + Math.random() * 10, birds: 2 + Math.random() * 5, bell: 15 + Math.random() * 20, calls: 7 + Math.random() * 9 }[s.kind] || 5); this.play(s.kind, v); } }
        }
    }
    /** one-shot procedural sounds: 'thump' 'crows' 'gulls' 'birds' 'bell' 'calls' 'coin' 'splat' 'whoosh' 'catch' 'chime' 'blade' 'scrape' 'signal-go' 'signal-stop',
     *  and the modelled ones of `_shot` (the Fremont Troll's), which take `o.pan` (−1 left … 1 right) from their source */
    play(kind, v = 1, o = null) {
        if (!this.started || !this.ctx || this.muted) return;
        if (SHOTS[kind]) { this._shot(kind, v, o || {}); return; }
        const c = this.ctx, t = c.currentTime, g = c.createGain(); g.connect(this.out);
        const env = (a, peak, dec) => { g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(peak * v, t + a + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
        const osc = (type, f0, f1, dur, a = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t + a); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + a + dur); o.connect(g); o.start(t + a); o.stop(t + a + dur + 0.05); return o; };
        if (kind === 'thump') { env(0, 0.5, 0.35); osc('sine', 70, 38, 0.3); env(0.12, 0.35, 0.3); }
        else if (kind === 'crows') { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 3; const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(520, t + i * 0.42); o.frequency.linearRampToValueAtTime(380, t + i * 0.42 + 0.25); const gg = c.createGain(); gg.gain.setValueAtTime(0, t + i * 0.42); gg.gain.linearRampToValueAtTime(0.12 * v, t + i * 0.42 + 0.03); gg.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.42 + 0.3); o.connect(f); f.connect(gg); gg.connect(this.out); o.start(t + i * 0.42); o.stop(t + i * 0.42 + 0.35); } }
        else if (kind === 'gulls') { for (let i = 0; i < 3; i++) { env(i * 0.28, 0.07, 0.25); osc('triangle', 1700 - i * 80, 1100, 0.24, i * 0.28); } }
        else if (kind === 'birds') { const n = 3 + Math.floor(Math.random() * 4), b = 2600 + Math.random() * 1500; for (let i = 0; i < n; i++) { env(i * 0.11, 0.035, 0.08); osc('sine', b, b * 1.35, 0.07, i * 0.11); } }
        else if (kind === 'bell') { env(0, 0.08, 1.6); osc('sine', 880, null, 1.6); osc('sine', 1320, null, 1.2); }
        else if (kind === 'calls') { // market voices: short formant-ish bursts (a call and its echo from the crew)
            for (const [a, f] of [[0, 220], [0.5, 240]]) { const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 800; fl.Q.value = 2; const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t + a); o.frequency.linearRampToValueAtTime(f * 1.3, t + a + 0.18); o.frequency.linearRampToValueAtTime(f * 0.9, t + a + 0.4); const gg = c.createGain(); gg.gain.setValueAtTime(0, t + a); gg.gain.linearRampToValueAtTime(0.05 * v, t + a + 0.05); gg.gain.exponentialRampToValueAtTime(0.0001, t + a + 0.45); o.connect(fl); fl.connect(gg); gg.connect(this.out); o.start(t + a); o.stop(t + a + 0.5); }
        }
        else if (kind === 'coin') { env(0, 0.18, 0.5); osc('triangle', 2400, 2200, 0.5); env(0.09, 0.12, 0.4); osc('triangle', 3100, 2900, 0.4, 0.09); }
        else if (kind === 'splat') { env(0, 0.25, 0.12); osc('square', 140, 60, 0.1); }
        else if (kind === 'whoosh') { const f = this._noise('bandpass', 700, 1.2); f.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25 * v, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); setTimeout(() => f.disconnect(), 900); }
        else if (kind === 'catch') { env(0, 0.3, 0.2); osc('square', 180, 90, 0.15); }
        // skates (skate-rink.js): a blade biting into a push, the long rasp of a snow-plough stop
        else if (kind === 'blade') { const f = this._noise('bandpass', 2600 + Math.random() * 900, 1.1); f.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11 * v, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42); setTimeout(() => f.disconnect(), 600); }
        else if (kind === 'scrape') { const f = this._noise('highpass', 3200, 0.7); f.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16 * v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); setTimeout(() => f.disconnect(), 500); }
        // a pedestrian signal (crossing-signals.js): two rising pips when the green man comes on, two low ones for "stop"
        else if (kind === 'signal-go') { env(0, 0.16, 0.16); osc('square', 880, null, 0.12); env(0.2, 0.16, 0.2); osc('square', 1320, null, 0.16, 0.2); }
        else if (kind === 'signal-stop') { env(0, 0.2, 0.2); osc('square', 330, null, 0.16); env(0.26, 0.2, 0.3); osc('square', 247, null, 0.24, 0.26); }
        else if (kind === 'chime') { env(0, 0.12, 0.9); osc('sine', 1046, null, 0.9); env(0.12, 0.1, 0.9); osc('sine', 1568, null, 0.9, 0.12); }
        setTimeout(() => g.disconnect(), 2500);
    }
    /**
     * A modelled one-shot (SHOTS): every voice fades in from silence and rings out to silence (no step in the signal),
     * its sources stop by themselves, and the whole shot sits at `o.pan` in the stereo picture.
     */
    _shot(kind, v, o) {
        const c = this.ctx, t = c.currentTime + 0.002, rnd = (a, b) => a + Math.random() * (b - a);
        let dst = this.out, pan = null;
        if (o.pan && c.createStereoPanner) { pan = c.createStereoPanner(); pan.pan.value = Math.max(-1, Math.min(1, o.pan)); pan.connect(this.out); dst = pan; }
        let end = 0; const live = [];
        const K = {
            v, o, rnd, t,
            /** a gain that opens at `at` s in `att` s to `peak` and rings out with time constant `tau` (−40 dB after 4.6 τ) */
            hit(at, att, peak, tau, to = dst) { const g = c.createGain(); g.gain.value = 0; g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(peak * v, t + at + att); g.gain.setTargetAtTime(0, t + at + att, tau); g.connect(to); g.end = at + att + tau * 7; end = Math.max(end, g.end); live.push(g); return g; },
            /** a gain that follows `curve` (0…1 values, evenly spaced, first and last 0) over `dur` s from `at` */
            shape(at, dur, peak, curve, to = dst) { const g = c.createGain(); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.setValueCurveAtTime(Float32Array.from(curve, (q) => q * peak * v), t + at, dur); g.connect(to); g.end = at + dur + 0.01; end = Math.max(end, g.end); live.push(g); return g; },
            /** an oscillator into `g`: `f` a frequency, [from, to] a glide over `glide` s, or a Float32Array curve over `glide` s */
            osc(g, type, f, glide = 0.1, at = 0) { const n = c.createOscillator(); n.type = type;
                if (f instanceof Float32Array) { n.frequency.setValueAtTime(f[0], t); n.frequency.setValueCurveAtTime(f, t + at, glide); }
                else if (Array.isArray(f)) { n.frequency.setValueAtTime(f[0], t + at); n.frequency.exponentialRampToValueAtTime(f[1], t + at + glide); } else n.frequency.value = f;
                n.connect(g); n.start(t + at); n.stop(t + (g.end ?? at + glide) + 0.02); live.push(n); return n; },
            /** the shared noise through a filter into `g` ([f0, f1]: the filter sweeps over `glide` s) */
            noise: (g, type, f, q = 0.7, glide = 0.2, at = 0) => { const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true; n.playbackRate.value = rnd(0.85, 1.15);
                const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q;
                if (Array.isArray(f)) { fl.frequency.setValueAtTime(f[0], t + at); fl.frequency.exponentialRampToValueAtTime(f[1], t + at + glide); } else fl.frequency.value = f;
                n.connect(fl); fl.connect(g); n.start(t + at, rnd(0, 1.5)); n.stop(t + (g.end ?? at + glide) + 0.02); live.push(n, fl); return fl; },
            filter(type, f, q, to = dst, gain = 0) { const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; fl.gain.value = gain; fl.connect(to); live.push(fl); return fl; },
            /** n + 1 evenly spaced values of fn(0…1) */
            curve: (n, fn) => Float32Array.from({ length: n + 1 }, (_, i) => fn(i / n)),
        };
        SHOTS[kind](K);
        setTimeout(() => { for (const n of live) n.disconnect(); pan?.disconnect(); }, (end + 0.3) * 1000);
    }
    setMuted(m) { this.muted = m; if (m) this.busker?.pause(); if (this.out) this.out.gain.value = m ? 0 : 0.7; }
    dispose() {
        this.busker?.dispose();
        removeEventListener('pointerdown', this._gesture); removeEventListener('keydown', this._gesture);
        for (const s of this.sources) s.node?.disconnect();
        this.out?.disconnect();
        if (this.ctx && !this.host?.ctx) this.ctx.close?.();
        this.sources = []; this.started = false;
    }
}

// ---- modelled one-shots: the Fremont Troll (scenes/troll-activities.js). Levels are set against the game's own horn
// (audio.js); nothing here lives only below 150 Hz, which a phone's speaker does not play.
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
/** lumpy 0…1 loudness of something heavy grinding: slow irregular swells, never silent in the middle */
const grind = (K, n, low = 0.35) => { let a = 0.7; return K.curve(n, (k) => { a += (K.rnd(low, 1) - a) * 0.6; return a * smooth(k / 0.16) * smooth((1 - k) / 0.3); }); };
/** stick-slip: a slow, uneven train of slips (the sawtooth's edges) ringing a few resonances of the metal */
const creak = (K, at, dur, peak, f0, f1, tones) => {
    const env = K.shape(at, dur, peak, K.curve(40, (k) => smooth(k / 0.12) * smooth((1 - k) / 0.25) * K.rnd(0.75, 1)));
    const drive = env.context.createGain(); drive.gain.value = 1; let w = 1;
    K.osc(Object.assign(drive, { end: at + dur }), 'sawtooth', K.curve(36, (k) => { w += (K.rnd(0.45, 1.6) - w) * 0.8; return (f0 + (f1 - f0) * k) * w; }), dur, at);
    for (const [f, q, g] of tones) { const fl = K.filter('bandpass', f * K.rnd(0.97, 1.03), q, env); const a = env.context.createGain(); a.gain.value = g; drive.connect(a); a.connect(fl); }
};
const SHOTS = {
    // the dead Beetle's horn: one thin, buzzy electric tone near 370 Hz that cannot hold its pitch, stutters and dies
    'beetle-horn'(K) {
        const dur = K.rnd(0.4, 0.46), f = K.rnd(355, 385), cut = [K.rnd(0.3, 0.4), K.rnd(0.58, 0.68)];
        const amp = K.curve(96, (k) => { let a = smooth(k / 0.035) * (k < 0.62 ? 1 : 1 - 0.85 * smooth((k - 0.62) / 0.38)) * smooth((1 - k) / 0.08); for (const q of cut) a *= 1 - 0.7 * Math.max(0, 1 - Math.abs(k - q) / 0.035); return a * K.rnd(0.9, 1); });
        const env = K.shape(0, dur, 0.17, amp), body = K.filter('highpass', 300, 0.7, K.filter('lowpass', 3600, 0.7, env)), horn = K.filter('peaking', 1900, 2.2, body, 13);
        const pitch = (m) => K.curve(64, (k) => f * m * (0.94 + 0.06 * smooth(k / 0.07)) * (1 - 0.17 * smooth((k - 0.5) / 0.5)) * (1 + K.rnd(-0.012, 0.012)));
        const mix = env.context.createGain(); mix.gain.value = 0.5; mix.connect(horn); mix.end = dur;
        K.osc(mix, 'sawtooth', pitch(1), dur); K.osc(mix, 'square', pitch(1.006), dur);
    },
    // a concrete fingertip on the Beetle's bonnet: a dull knock, the short ring of the sheet metal, never twice the same
    'bonnet-tap'(K) {
        const m = K.rnd(0.92, 1.08);
        K.osc(K.hit(0, 0.003, 0.24, 0.024), 'sine', [190 * m, 118 * m], 0.07);
        K.osc(K.hit(0, 0.003, 0.3, 0.018), 'triangle', [350 * m, 230 * m], 0.05);
        for (const [f, a, tau] of [[1180, 0.3, 0.024], [1790, 0.2, 0.018], [2710, 0.1, 0.012]]) K.osc(K.hit(0, 0.002, a * K.rnd(0.7, 1.2), tau), 'sine', f * K.rnd(0.95, 1.05));
        K.noise(K.hit(0, 0.002, 0.14, 0.006), 'bandpass', 2400 * m, 0.9);
    },
    // his voice: stone grinding on stone, very low and slow, with enough grit above it to be heard on small speakers
    'troll-rumble'(K) {
        const dur = K.o.dur || 1.9, n = Math.round(dur * 11);
        K.noise(K.shape(0, dur, 0.13, grind(K, n)), 'lowpass', 130, 0.8);
        K.noise(K.shape(0, dur, 1.45, grind(K, n, 0.15)), 'bandpass', [K.rnd(250, 290), K.rnd(190, 220)], 1.6, dur);
        K.noise(K.shape(0, dur, 0.42, grind(K, n * 2, 0.05)), 'bandpass', 620, 1.2);
        const hum = K.curve(24, (k) => smooth(k / 0.2) * smooth((1 - k) / 0.4));
        K.osc(K.shape(0, dur, 0.11, hum), 'sine', [43, 35], dur); K.osc(K.shape(0, dur, 0.07, hum), 'sine', [86, 71], dur);
    },
    // the car's old sheet metal under his fingers (o.pitch: 1 the roof, higher for a small hinge; o.dur seconds)
    'metal-creak'(K) { const p = K.o.pitch || 1, dur = K.o.dur || 0.9; creak(K, 0, dur, 1.6, 17 * p, 46 * p, [[520 * p, 9, 1], [1310 * p, 13, 0.55], [2380 * p, 10, 0.22]]); },
    // his eyelid: a short scrape of stone that ends shut
    'stone-lid'(K) {
        K.noise(K.shape(0, 0.34, 1.1, grind(K, 9, 0.3)), 'bandpass', [560, 250], 1.6, 0.34); K.noise(K.shape(0, 0.34, 0.25, grind(K, 12, 0.1)), 'bandpass', 1500, 1.2);
        K.osc(K.hit(0.3, 0.006, 0.18, 0.035), 'sine', [125, 72], 0.1, 0.3); K.osc(K.hit(0.3, 0.006, 0.12, 0.02), 'triangle', [250, 170], 0.06, 0.3);
    },
    // a puff of dust blown in the face: soft air, no tone
    'dust-puff'(K) { K.noise(K.hit(0, 0.05, 0.3, 0.13), 'bandpass', [3200, 700], 0.5, 0.5); K.noise(K.hit(0, 0.03, 0.12, 0.08), 'highpass', 2500, 0.5); },
    // the Beetle set back on its wheels: the thud, the springs and the loose metal settling
    'car-thud'(K) {
        K.osc(K.hit(0, 0.004, 0.42, 0.065), 'sine', [105, 52], 0.18); K.osc(K.hit(0, 0.004, 0.3, 0.035), 'triangle', [215, 130], 0.1);
        K.noise(K.hit(0, 0.004, 0.22, 0.05), 'lowpass', 420, 0.7);
        for (const at of [0.01, K.rnd(0.09, 0.12), K.rnd(0.19, 0.24)]) K.noise(K.hit(at, 0.003, 0.14 / (1 + at * 12), 0.022), 'bandpass', K.rnd(1200, 1900), 2.5);
        creak(K, 0.08, 0.42, 0.5, 30, 16, [[430, 8, 1], [1150, 12, 0.5]]);
    },
    // landing on your seat in his concrete palm
    'land'(K) { K.osc(K.hit(0, 0.004, 0.3, 0.05), 'sine', [130, 68], 0.14); K.osc(K.hit(0, 0.004, 0.32, 0.035), 'triangle', [260, 160], 0.08); K.noise(K.hit(0, 0.004, 1.3, 0.03), 'bandpass', 520, 0.7); },
    // the hubcap turning on its bolt: a metallic whirr whose beat slows as it runs down
    'hubcap-spin'(K) {
        const dur = 0.75, beat = K.curve(120, (k) => smooth(k / 0.04) * (1 - k) ** 1.4 * (0.45 + 0.55 * Math.cos(2 * Math.PI * (26 * k - 10 * k * k) * dur) ** 2));
        const env = K.shape(0, dur, 1.2, beat); K.noise(env, 'bandpass', 3100, 5); K.noise(env, 'bandpass', 1750, 7);
        K.osc(K.hit(0, 0.004, 0.05, 0.12), 'sine', K.rnd(2050, 2200));
    },
    // a hand slipping off the concrete: grit under the palm, then the catch
    'grit-slip'(K) {
        K.noise(K.shape(0, 0.34, 0.75, K.curve(34, (k) => smooth(k / 0.06) * (1 - k) ** 1.2 * K.rnd(0.35, 1))), 'bandpass', [2700, 1300], 0.9, 0.34);
        K.osc(K.hit(0.03, 0.004, 0.16, 0.03), 'triangle', [240, 150], 0.08, 0.03);
    },
    // a palm closing on a hold
    'hand-pat'(K) { const m = K.rnd(0.9, 1.1); K.osc(K.hit(0, 0.003, 0.3, 0.018), 'triangle', [290 * m, 180 * m], 0.05); K.noise(K.hit(0, 0.003, 1.6, 0.011), 'bandpass', 1300 * m, 1); },
    // the photo: a shutter's two clicks
    'shutter'(K) { for (const [at, a] of [[0, 0.4], [0.075, 0.3]]) { K.noise(K.hit(at, 0.001, a, 0.005), 'highpass', 2600, 0.7); K.osc(K.hit(at, 0.001, a * 0.2, 0.008), 'triangle', K.rnd(1500, 1900)); } },
};
