// ============================================================================
//  Pike Place Fish Market (86 Pike St, OSM n2397497121): the flying fish, at the market's main entrance under the
//  PUBLIC MARKET CENTER clock. How the real toss goes, the schedule and the opening hours: ../fish-toss.js.
//   • the iced display is the fish stall row under the canopy in front of the Main Arcade (pike-place.js buildArcade);
//     salmon are laid out on it;
//   • the crew: two fishmongers out front on the customers' side of the ice, a far man behind them, and the wrapper
//     behind the counter. While the stall is open and you are within sight they throw to one another all day: a fish
//     comes up off the ice, the order is called and echoed, the wind-up, the catch, the wrap, now and then a fumble;
//   • "Catch with the crew" (pike-fish-catch.js): they wave you into the catcher's place and throw you five.
//  Only while Pike Place Fish is open (daily 7 am – 5 pm, in-game local hour); closed, the mongers are gone.
//  Not from a source: the totes at the mongers' feet, the far man's place and the wrapping counter's size.
// ============================================================================
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, alongPolyline, distPolyline } from '../kit.js';
import { activityBlocked } from '../participation.js';
import { createFishShow, fishOpen, arcPoint, FISH_HOURS, CAST, SHOW } from '../fish-toss.js';
import { salmonKit, createSalmon, FISH_SCALE } from '../fish-model.js';
import { fishAtlas, fishDisplay } from './pike-fish-display.js';
import { addFishCatch } from './pike-fish-catch.js';

const SIGHT = 40, EARSHOT = 14; // the show runs within sight; its calls are bubbles only this close
const UP = new THREE.Vector3(0, 1, 0), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const smooth = (v) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * @param ctx scene context
 * @param {{ line:number[][], seaActivity:Function }} o  line: the Pike Place centreline (the stall's frontage)
 * @returns {{ throwers:{x,z,yaw}[], catcher:{x,z}, crew:{x,z,yaw}, poi:{x,z}, s0:number }}  throwers: front-left, front-right, far man
 */
export function buildFishToss(ctx, { line, seaActivity }) {
    const g = ctx.ground, poi = ctx.data.pois.find((p) => p.name === 'Pike Place Fish Market') || { x: -64.6, z: 37.6 };
    // the stall's station along Pike Place, and points across the frontage (d > 0: towards the market)
    const q = distPolyline(poi.x, poi.z, line); let s0 = 0; for (let i = 1; i <= q.i; i++) s0 += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); s0 += Math.hypot(q.cx - line[q.i][0], q.cz - line[q.i][1]);
    const at = (s, d) => { const p = alongPolyline(line, s); return { x: p.x + p.tz * d, z: p.z - p.tx * d, tx: p.tx, tz: p.tz }; };
    const face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
    // (the catcher's place is centred on the display just north of the canopy post at the stall's address, 1.3 m on:
    // the post stood in the middle of the catcher's view)
    const sc = s0 + 1.3, catcher = at(sc, 8.4), crew = at(sc + 2.4, 8.5), wrap = at(sc, 9.75), front = [at(sc - 1.2, 4.8), at(sc + 1.2, 4.8)];
    // the catcher looks out over the ice: fwd, and right = the catcher's right hand
    const mid = { x: (front[0].x + front[1].x) / 2, z: (front[0].z + front[1].z) / 2 }, fl = Math.hypot(mid.x - catcher.x, mid.z - catcher.z), fwd = { x: (mid.x - catcher.x) / fl, z: (mid.z - catcher.z) / fl }, right = { x: -fwd.z, z: fwd.x };
    const lat = (p) => (p.x - catcher.x) * right.x + (p.z - catcher.z) * right.z;
    front.sort((a, b) => lat(a) - lat(b));
    const far = { x: catcher.x + fwd.x * 5.8, z: catcher.z + fwd.z * 5.8, tx: catcher.tx, tz: catcher.tz };
    const throwers = [front[0], front[1], far].map((p) => ({ ...p, yaw: face(p, catcher) }));
    crew.yaw = face(crew, throwers[CAST.left]);
    const yAt = (p) => g.heightAt(p.x, p.z);
    // where each of the crew takes a fish from and puts one down: a tote of ice at the feet out front, the paper on the wrapping counter
    const sideOf = [-0.62, 0.62, 0.62], stow = throwers.map((p, i) => ({ x: p.x + right.x * sideOf[i], z: p.z + right.z * sideOf[i], y: 0 }));
    { const p = at(sc + 1.45, 9.6); stow.push({ x: p.x, z: p.z, y: 0 }); }
    stow.forEach((p, i) => { p.y = yAt(p) + (i === CAST.wrapper ? 1.0 : 0.36); });

    // ---- one static batch: the wrapping counter against the back wall (white paper, the scale, a roll of paper, three
    //      wrapped parcels), the totes, and the salmon laid out on the ice (shingled, heads to the customers)
    const kit = salmonKit(fishAtlas()), stalls = ctx.extras.fishStalls || [];
    // The 3.6 m work surface runs along the arcade, under the scale, paper and parcels.
    { const b = new GeoBatch(), yaw = Math.atan2(wrap.tx, wrap.tz), y = yAt(wrap);
        b.box(wrap.x, y, wrap.z, 0.8, 0.92, 3.6, '#d9d6cf', 'steel', yaw); b.box(wrap.x, y + 0.92, wrap.z, 0.82, 0.03, 3.62, '#f4f1e8', 'paint', yaw);
        b.box(wrap.x - wrap.tx * 0.9, y + 0.95, wrap.z - wrap.tz * 0.9, 0.35, 0.25, 0.35, '#c9ccce', 'metal', yaw);
        b.box(wrap.x - wrap.tx * 0.9, y + 1.2, wrap.z - wrap.tz * 0.9, 0.41, 0.025, 0.42, '#727b7f', 'steel', yaw);
        for (const side of [-1, 1]) b.box(wrap.x - wrap.tx * 1.55 + fwd.x * 0.26 * side, y + 0.95, wrap.z - wrap.tz * 1.55 + fwd.z * 0.26 * side, 0.018, 0.11, 0.07, '#525a60', 'steel', yaw);
        b.rod([wrap.x - wrap.tx * 1.55 + fwd.x * 0.25, y + 1.03, wrap.z - wrap.tz * 1.55 + fwd.z * 0.25], [wrap.x - wrap.tx * 1.55 - fwd.x * 0.25, y + 1.03, wrap.z - wrap.tz * 1.55 - fwd.z * 0.25], 0.075, '#f4f1e8', 'paint', 10);
        for (let i = 0; i < 3; i++) b.box(wrap.x + wrap.tx * (0.25 + i * 0.42) - fwd.x * 0.05 * i, y + 0.95, wrap.z + wrap.tz * (0.25 + i * 0.42) - fwd.z * 0.05 * i, 0.17, 0.085, 0.46, '#efe4cc', 'paint', yaw + 0.3 - i * 0.25);
        ctx.box(wrap.x, wrap.z, 0.4, 1.8, yaw, { prop: true, h: 0.95 });
        const ty = Math.atan2(fwd.x, fwd.z);
        for (let i = 0; i < 3; i++) { const p = stow[i], y0 = yAt(p); b.box(p.x, y0, p.z, 0.62, 0.3, 0.42, '#5d6a72', 'plastic', ty); b.box(p.x, y0 + 0.3, p.z, 0.56, 0.035, 0.36, '#eef4f7', 'plastic', ty); ctx.box(p.x, p.z, 0.31, 0.21, ty, { prop: true, h: 0.34 }); }
        // Jack's display shares the salmon kit and batch. Toss positions
        // and interaction limits belong to Pike Place Fish alone.
        const tray = ctx.extras.facades?.sanitary?.tray;
        fishDisplay(b, tray ? [...stalls,tray] : stalls, kit);
        ctx.add(b.build('fish-wrap-counter', { matOverrides: { fish: kit.material } })); }

    // ---- the fish that move: three that fly, slots for the ones that end up lying where they were dropped, flecks of ice water
    const SPARE = 8, display = new THREE.InstancedMesh(kit.whole, kit.material, SPARE); display.name = 'fish-dropped'; display.frustumCulled = false; display.count = 0; ctx.add(display);
    const pool = [0, 1, 2].map(() => { const f = createSalmon(kit); f.group.visible = false; f.group.scale.setScalar(FISH_SCALE); ctx.add(f.group); return f; });
    const FL = 14, flecks = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.014), new THREE.MeshBasicMaterial({ color: '#eaf6ff' }), FL); flecks.name = 'fish-flecks'; flecks.frustumCulled = false; flecks.count = 0; ctx.add(flecks);
    const burst = { t: 9, x: 0, y: 0, z: 0, n: 0 };
    ctx.extras.sceneCleanups ||= []; ctx.extras.sceneCleanups.push(() => { kit.dispose(); flecks.geometry.dispose(); flecks.material.dispose(); });

    // ---- the crew (crowd people the scene drives: yaw, pose) and the audience
    const cast = [...throwers, crew].map((p, i) => ({ i, x: p.x, z: p.z, home: p.yaw, yawT: p.yaw, ped: null }));
    const spoken = cast.map(() => null); // each one's bubble still on screen
    let watchers = null, open = true, hourT = 0, game = null, restN = 0, near = 0, sess = null;
    const findCast = (s) => { const c = s.spot.crowd; if (!c) return false; const free = c.peds.filter((m) => m.persona === 'fishmonger');
        for (const k of cast) { let b = -1, bd = 2.5; free.forEach((m, j) => { const d = Math.hypot(m.x - k.x, m.z - k.z); if (d < bd) { bd = d; b = j; } }); k.ped = b < 0 ? null : free.splice(b, 1)[0]; if (k.ped) { k.ped.driven = true; k.ped.scripted = true; k.ped._fishHidden = !!k.ped.hidden; } }
        watchers = c.peds.filter((m) => m.persona !== 'fishmonger' && (m.base === 'watch' || m.base === 'photo') && Math.hypot(m.x - mid.x, m.z - mid.z) < 13);
        return true; };
    const stage = {
        cast, catcher, fwd, right, kit, pool, stow, mid, throwers, iceY: stalls.length ? stalls[0].y + 1.02 : yAt(catcher) + 1.02,
        groundY: (p) => (sess ? sess.spot.ground.groundAt(p.x, p.z, 10) : yAt(p)),
        /** where cast member i holds a fish: in front of the chest (lift: raised overhead to call for it) */
        hold(i, out, lift = 0) { const k = cast[i], yaw = k.ped ? k.ped.yaw : k.home; out.x = k.x + Math.sin(yaw) * 0.42; out.z = k.z + Math.cos(yaw) * 0.42; out.y = (k.ped ? k.ped.y : yAt(k)) + 1.26 + lift; return out; },
        /** turn cast member i towards (x, z); wind: radians of wind-up away from it */
        face(i, x, z, wind = 0) { const k = cast[i]; k.yawT = Math.atan2(x - k.x, z - k.z) + wind; },
        home(i) { cast[i].yawT = cast[i].home; },
        pose(i, name, t) { const m = cast[i].ped; if (m) { m.pose = name; m.poseT = t; } },
        /** cast member i says a line; it replaces what he was still saying */
        say(i, text, cls = 'friendly') { const m = cast[i].ped, c = sess?.spot.crowd; if (!(m && c && !m.hidden && (game || near < EARSHOT))) return;
            stage.hush(i); spoken[i] = sess.ui.bubbles.say(c._headRef(m), text, '', cls); },
        /** drop what the crew are still saying (one of them, or all: a new call starts on a clear air) */
        hush(i = -1) { const L = sess?.ui.bubbles.list; if (!L) return; for (let k = 0; k < spoken.length; k++) if ((i < 0 || k === i) && spoken[k]) { const b = L.find((q) => q.el === spoken[k]); if (b) b.until = 0; spoken[k] = null; } },
        /** a fish carried by cast member i, across the body */
        carry(f, i, lift, t) { const k = cast[i], yaw = k.ped ? k.ped.yaw : k.home; stage.hold(i, f.group.position, lift); f.group.quaternion.setFromAxisAngle(UP, yaw + Math.PI / 2); f.flex(Math.sin(t * 5) * 0.06); f.group.visible = true; },
        /** a fish in the air: broadside to its path, tumbling `turns` times about it, the tail flopping */
        fly(f, from, to, k, arc, turns, t) {
            arcPoint(from, to, k, arc, f.group.position); const dx = to.x - from.x, dz = to.z - from.z, L = Math.hypot(dx, dz) || 1;
            _q1.setFromAxisAngle(UP, Math.atan2(-dz, dx)); _q2.setFromAxisAngle(_v.set(dx / L, 0, dz / L), k * turns * Math.PI * 2); f.group.quaternion.copy(_q2).multiply(_q1);
            f.flex(Math.sin(t * 17) * 0.34); f.group.visible = true;
        },
        /** a fish going from point a to cast member i's tote / paper (k 0…1), sinking out of sight at the end */
        stowTo(f, a, i, k) { const p = stow[i], e = smooth(k); f.group.position.set(a.x + (p.x - a.x) * e, a.y + (p.y - a.y) * e + Math.sin(e * Math.PI) * 0.12 - Math.max(0, k - 0.8) * 1.2, a.z + (p.z - a.z) * e); f.flex(0); f.group.scale.setScalar(FISH_SCALE * (1 - Math.max(0, k - 0.8) * 2.5)); },
        hideFish() { for (const f of pool) { f.group.visible = false; f.group.scale.setScalar(FISH_SCALE); } },
        /** leave a dropped fish lying where it is (an instance; the flying mesh is freed) */
        rest(f) { f.group.updateMatrix(); display.setMatrixAt(restN % SPARE, f.group.matrix); display.instanceMatrix.needsUpdate = true; restN++; display.count = Math.min(SPARE, restN); f.group.visible = false; },
        clearRest() { restN = 0; display.count = 0; },
        /** flecks of ice water off a catch */
        splash(p, n = FL) { burst.t = 0; burst.x = p.x; burst.y = p.y; burst.z = p.z; burst.n = Math.min(FL, n); },
        /** the audience: 'phones' up for a throw, 'cheer', 'ooh' (pointing), 'laugh' */
        react(kind) { if (!watchers) return; for (let i = 0; i < watchers.length; i++) { const m = watchers[i];
            if (kind === 'phones') { if (i % 3 === 0) { m.pose = 'photo'; m.poseT = 3 + (i % 4) * 0.3; } }
            else if (kind === 'cheer') { if (i % 5 !== 2) { m.pose = 'cheer'; m.poseT = 1.1 + (i % 3) * 0.3; } }
            else if (kind === 'ooh') { if (i % 2 === 0) { m.pose = 'point'; m.poseT = 1.2; } }
            else if (kind === 'laugh') { if (i % 2 === 1) { m.pose = 'talk'; m.poseT = 1.6; } } } },
        /** one of the audience says something (only heard close by) */
        heckle(text, n = 0) { const m = watchers?.[n % (watchers.length || 1)], c = sess?.spot.crowd; if (m && c && !m.hidden && (game || near < EARSHOT)) sess.ui.bubbles.say(c._headRef(m), text, '', ''); },
        sound(kind, v = 1) { if (sess) fishSound(sess.sound, kind, v * (game ? 1 : Math.max(0, 1 - near / SIGHT))); },
    };

    // ---- the catch round
    const round = addFishCatch(ctx, stage, { seaActivity, isOpen: () => open, onStart(s) { sess = s; game = round; show.rest(2.5); stage.hideFish(); stage.clearRest(); }, onEnd() { game = null; show.rest(2.5); stage.hideFish(); for (const k of cast) k.yawT = k.home; } });
    const inter = { kind: 'fish', x: mid.x + fwd.x * 1.1, z: mid.z + fwd.z * 1.1, r: 4.2, source: poi.id,
        tourActivityIds: ['fish', 'fish-crew'], tourAvailable: () => open,
        label: () => (open ? 'Catch with the Pike Place Fish crew' : `Pike Place Fish · closed · open daily ${FISH_HOURS.open} am–${FISH_HOURS.close - 12} pm`),
        use: (s) => { if (activityBlocked(s)) return; if (!open) { s.ui.toast('🐟 Pike Place Fish is closed', `Open daily ${FISH_HOURS.open} am – ${FISH_HOURS.close - 12} pm. Come back in the daytime to catch a salmon.`); return; } round.begin(s); } };
    ctx.interactables.push(inter);

    // ---- the everyday show
    const show = createFishShow(), sf = pool[0], from = { x: 0, y: 0, z: 0 }, to = { x: 0, y: 0, z: 0 }, lie = { x: 0, y: 0, z: 0 };
    let clock = 0, landed = false;
    const playShow = (dt) => {
        const ev = show.tick(dt), v = show.snapshot(), F = cast[v.from], R = cast[v.to];
        for (let n = 0; n < ev.length; n++) { const e = ev[n];
            if (e === 'call') { stage.hush(); stage.say(v.from, `One ${v.order}, flyin'!`); stage.pose(v.from, 'point', SHOW.call + 0.1); stage.sound('calls', 0.8); }
            else if (e === 'echo') { stage.say(v.to, `${v.order.toUpperCase()}, FLYIN'!`); stage.pose(v.to, 'cheer', SHOW.call * 0.5 + v.dur); }
            else if (e === 'throw') { stage.hold(v.from, from, 0.3); stage.hold(v.to, to, 0.1); stage.pose(v.from, 'cheer', 0.55); stage.sound('whoosh', 0.7); stage.react('phones'); }
            else if (e === 'catch') { stage.pose(v.to, 'point', SHOW.hold + 0.3); stage.sound('slap', 0.8); stage.splash(to, 8); stage.react('cheer'); if (v.n % 3 === 1) stage.sound('cheer', 0.5); }
            else if (e === 'fumble') { landed = false; lie.x = R.x + (F.x - R.x) / Math.hypot(F.x - R.x, F.z - R.z) * 0.75; lie.z = R.z + (F.z - R.z) / Math.hypot(F.x - R.x, F.z - R.z) * 0.75; lie.y = stage.groundY(lie) + 0.07;
                stage.pose(v.to, 'wave', 1.6); stage.say(v.to, 'Slippery one! That\'s the fish\'s fault.'); stage.sound('slap', 0.5); stage.react('ooh'); }
            else if (e === 'recover') { stage.react('laugh'); stage.sound('laugh', 0.5); stage.heckle('He dropped it!', v.n); }
            else if (e === 'stow') { stage.hold(v.to, from); if (v.to === CAST.wrapper) stage.pose(v.to, 'talk', SHOW.stow); }
        }
        const q = show.snapshot();
        if (q.state === 'idle') { sf.group.visible = false; sf.group.scale.setScalar(FISH_SCALE); for (const k of cast) k.yawT = k.home; return; }
        const Fq = cast[q.from], Rq = cast[q.to], u = q.time;
        if (q.state === 'pick') { stage.face(q.from, Rq.x, Rq.z); stage.face(q.to, Fq.x, Fq.z); stage.carry(sf, q.from, 0, clock); const p = stow[q.from], e = smooth(u / SHOW.pick), h = sf.group.position; h.set(p.x + (h.x - p.x) * e, p.y - 0.2 + (h.y - p.y + 0.2) * e, p.z + (h.z - p.z) * e); sf.group.scale.setScalar(FISH_SCALE * Math.min(1, 0.4 + e)); }
        else if (q.state === 'call') { const w = u / SHOW.call; stage.face(q.from, Rq.x, Rq.z, -0.9 * smooth(w / 0.35) * (1 - smooth((w - 0.72) / 0.28))); stage.face(q.to, Fq.x, Fq.z); stage.carry(sf, q.from, 0.3 * smooth((w - 0.7) / 0.3), clock); }
        else if (q.state === 'flight') stage.fly(sf, from, to, q.k, q.arc, q.type === 'flat' ? 0.5 : 1, clock);
        else if (q.state === 'hold') stage.carry(sf, q.to, 0.1, clock);
        else if (q.state === 'fumble') { // off the hands, onto the ground, a beat, picked up again
            if (u < 0.55) { stage.fly(sf, to, lie, u / 0.55, 0.35, 0.75, clock); } else if (u < SHOW.recover) { if (!landed) { landed = true; stage.sound('slap', 0.9); sf.group.position.set(lie.x, lie.y, lie.z); sf.group.quaternion.setFromEuler(_e.set(0, Rq.home + 1.1, Math.PI / 2)); sf.flex(0.25); } }
            else { const e = smooth((u - SHOW.recover) / (SHOW.fumble - SHOW.recover)), h = stage.hold(q.to, _v, 0.1); sf.group.position.set(lie.x + (h.x - lie.x) * e, lie.y + (h.y - lie.y) * e, lie.z + (h.z - lie.z) * e); sf.group.quaternion.slerp(_q1.setFromAxisAngle(UP, (Rq.ped ? Rq.ped.yaw : Rq.home) + Math.PI / 2), e); sf.flex(0); } }
        else if (q.state === 'stow') { const k = u / SHOW.stow; stage.face(q.to, stow[q.to].x, stow[q.to].z); stage.stowTo(sf, from, q.to, k); }
    };

    ctx.onUpdate((dt, s) => {
        sess = s; clock += dt;
        if (!watchers && !findCast(s)) return;
        hourT -= dt; if (hourT <= 0) { hourT = 1; const h = s._conditions?.().hour, was = open; open = h === undefined ? true : fishOpen(h);
            for (const k of cast) if (k.ped) k.ped.hidden = k.ped._fishHidden || !open;
            if (was && !open) { show.rest(2.5); stage.hideFish(); } }
        const p = s.position; near = Math.hypot(p.x - mid.x, p.z - mid.z);
        if (open && !game && (near < SIGHT || !show.idle)) playShow(Math.min(dt, 0.1));
        // the crew turn on the spot at a person's pace
        for (const k of cast) { const m = k.ped; if (!m) continue; const d = turn(k.yawT - m.yaw), lim = dt * 7; m.yaw += Math.max(-lim, Math.min(lim, d)); m.tyaw = m.yaw; m.speed = 0; }
        if (burst.t < 0.6) { burst.t += dt; const a = burst.t; flecks.count = burst.t < 0.6 ? burst.n : 0;
            for (let i = 0; i < burst.n; i++) { const ang = i * 2.399, sp = 0.9 + (i % 4) * 0.35; _m.compose(_v.set(burst.x + Math.cos(ang) * sp * a, burst.y + (1.6 + (i % 3) * 0.5) * a - 4.9 * a * a, burst.z + Math.sin(ang) * sp * a), _q1.identity(), _s.setScalar(Math.max(0.05, 1 - a / 0.6) * (1 + (i % 3) * 0.5))); flecks.setMatrixAt(i, _m); }
            flecks.instanceMatrix.needsUpdate = true; }
    });
    ctx.extras.fishToss = { get open() { return open; }, get game() { return round.snapshot(); }, get show() { return show.snapshot(); }, round, stage, throwers, catcher, crew, poi, s0, interactable: inter };
    return { throwers, catcher, crew, poi, s0 };
}

/** the stall's own one-shots through the spot's audio (procedural, like sound.js): 'slap' 'cheer' 'ooh' 'groan' 'laugh';
 *  anything else is one of sound.js's own. Silent when the spot's sound is muted or not started. */
export function fishSound(snd, kind, v = 1) {
    if (!snd || v <= 0.02) return;
    if (!['slap', 'cheer', 'ooh', 'groan', 'laugh'].includes(kind)) { snd.play?.(kind, v); return; }
    const c = snd.ctx; if (!snd.started || !c || snd.muted || !snd.noise || !snd.out) return;
    const t = c.currentTime, noise = (type, f, q, a, peak, dur, rise = 0.02) => { const src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); src.buffer = snd.noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
        g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(peak * v, t + a + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur); src.connect(fl); fl.connect(g); g.connect(snd.out); src.start(t + a, (a * 7.3) % 1.5); src.stop(t + a + dur + 0.05); return fl; };
    const voice = (f0, f1, a, dur, peak) => { const o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t + a); o.frequency.exponentialRampToValueAtTime(f1, t + a + dur); fl.type = 'bandpass'; fl.frequency.value = 700; fl.Q.value = 1.5;
        g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(peak * v, t + a + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur); o.connect(fl); fl.connect(g); g.connect(snd.out); o.start(t + a); o.stop(t + a + dur + 0.05); };
    if (kind === 'slap') { noise('lowpass', 1500, 0.7, 0, 0.5, 0.11, 0.004); noise('bandpass', 320, 1.2, 0.01, 0.35, 0.16, 0.004); }
    else if (kind === 'cheer') { noise('bandpass', 1300, 0.8, 0, 0.16, 1.2, 0.15); noise('bandpass', 2300, 1.2, 0.08, 0.08, 1.0, 0.2); voice(330, 520, 0.02, 0.5, 0.03); voice(420, 640, 0.1, 0.5, 0.025); }
    else if (kind === 'ooh') { const f = noise('bandpass', 480, 2.2, 0, 0.14, 0.8, 0.25); f.frequency.linearRampToValueAtTime(760, t + 0.7); voice(190, 260, 0.02, 0.6, 0.03); }
    else if (kind === 'groan') { voice(210, 120, 0, 0.6, 0.05); voice(160, 95, 0.06, 0.6, 0.04); noise('bandpass', 420, 1.6, 0, 0.07, 0.6, 0.1); }
    else if (kind === 'laugh') { for (let i = 0; i < 5; i++) { voice(300 - i * 14, 250 - i * 12, i * 0.13, 0.1, 0.045); voice(390 - i * 10, 330 - i * 10, 0.05 + i * 0.14, 0.09, 0.03); } }
}
