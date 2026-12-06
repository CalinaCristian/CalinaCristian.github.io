// Arcul de Triumf, the two things to do:
//  1. "Cum ajungi la Arc? Cu răbdare.": walk the mapped footway (OSM way 1186890185) from the park side to the island,
//     across the Prezan entry and the circular carriageway, each on its own pedestrian phase, with locals who wait and
//     cross beside you. Stepping off against the signal gets a horn, a driver's shout and a walk back to the kerb.
//  2. "Sus pe Arc": the attendant sends you up the stair (a dark climb, not a modelled interior) to the terrace, hands
//     you binoculars and names places to find against the clock. Every place is a named object of this scene's own
//     OSM data, aimed at by its coordinates.
// Estimates (no source): the signal timing, the pedestrian heads and their positions, where the attendant stands, the
// eye height on the terrace. The locals, the driver and the attendant are fictional.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, alongPolyline, polylineLength, distPolyline } from '../kit.js';
import { activityFlow } from '../participation.js';
import { bucActivity } from '../buc.js';
import { Crowd } from '../people.js';
import { castPeople, createVoice, panelLine, yawToward, fill } from '../spot-cast.js';
import { signalPlan, footwayStages, createCrossing, onStage } from '../crossing-signals.js';
import { aimAt, aimError, compassPoint, createSpotting } from '../spotting-game.js';

// [Romanian, English]; reviewed list: game/research/bucharest-spots.md
export const CROSSING_LINES = {
    start: ['La Arc se ajunge cu răbdare. Stați cu noi.', 'You get to the Arc with patience. Wait with us.'],
    chat: [['Stau aici de când era Arcul de lemn.', "I've been standing here since the Arc was made of wood."],
        ['Verdele vine. Nu azi, dar vine.', 'The green is coming. Not today, but it is coming.'],
        ['Nu vă uitați la semafor, că se rușinează și ține și mai mult.', "Don't stare at the light, it gets shy and takes even longer."],
        ['Dumneavoastră măcar sunteți în vizită. Eu trec pe-aici zilnic.', "You at least are visiting. I cross here every day."],
        ['Am plecat de-acasă tânăr.', 'I was young when I left home.']],
    green: ['Acum! Hai, că nu ține mult.', "Now! Come on, it doesn't last."],
    island: ['Jumătate de drum. Pe insulița asta se leagă prietenii.', 'Halfway. Friendships are made on this little island.'],
    driver: ['Unde te grăbești, șefu\'?!', "Where's the rush, boss?!"],
    back: ['Înapoi, înapoi! Semaforul le vede pe toate.', 'Back, back! The light sees everything.'],
    done: ['Ați ajuns. Acum știți de ce-i zice „de Triumf”.', "You made it. Now you know why it's called “of Triumph”."],
};
export const TERRACE_LINES = {
    up: ['Urcăm pe scară. Nu vă grăbiți, Arcul nu pleacă nicăieri.', "We take the stairs. No rush, the Arc isn't going anywhere."],
    pause: ['Respirați. Mai e.', "Breathe. There's more."],
    top: ['Gata, sus. Luați binoclul: eu spun ce, dumneavoastră găsiți.', 'There, the top. Take the binoculars: I say what, you find it.'],
    find: ['Găsiți-mi {name}.', 'Find me {name}.'],
    found: [['Acolo e. Bravo.', "That's it. Well done."], ['Ăsta e. Mai departe.', "That's the one. Next."]],
    timeout: ['A trecut timpul. Nu-i nimic, orașul stă pe loc.', "Time's up. Never mind, the city stays where it is."],
    done: ['Pe toate. De-aici, de sus, tot orașul pare că are răbdare.', 'All of them. From up here the whole city looks patient.'],
    down: ['La coborâre e mai ușor. Așa se zice.', "Going down is easier. So they say."],
};

const TOUCH = () => document.body.classList.contains('touch');

// ---------------------------------------------------------------------------------------------------- the crossing
function arcCrossing(ctx, { floor, onRoad, traffic }) {
    const d = ctx.data, way = d.ways.find((w) => w.id === 'w1186890185');
    if (!way) throw Error('Missing the mapped footway to the Arc island');
    const pts = way.pts[0][0] > way.pts.at(-1)[0] ? way.pts : [...way.pts].reverse(); // (park side first: it lies east)
    const stages = footwayStages(pts, (x, z) => onRoad(x, z, 0)), plan = signalPlan({ n: stages.length, walk: 16 }), flow = activityFlow(ctx), L = polylineLength(pts);
    if (stages.length < 2) throw Error('The mapped footway crosses fewer carriageways than expected');
    let clock = 0;
    const g = ctx.ground, Y = (x, z) => g.heightAt(x, z);
    // ---- pedestrian heads on both kerbs of each stage (estimated: two-lamp heads on short poles, right of the walk)
    const heads = [];
    { const b = new GeoBatch(), lamps = new THREE.Group(); lamps.name = 'arc-pedestrian-lamps'; lamps.userData.noFloor = true;
        const red = new THREE.MeshBasicMaterial({ color: '#ff3b30' }), green = new THREE.MeshBasicMaterial({ color: '#30d158' }), off = new THREE.MeshBasicMaterial({ color: '#2a1512' }), offG = new THREE.MeshBasicMaterial({ color: '#12261a' });
        const geo = new THREE.BoxGeometry(.2, .2, .03);
        stages.forEach((st, i) => { for (const [at, toward] of [[st.from, st.to], [st.to, st.from]]) {
            const dx = toward.x - at.x, dz = toward.z - at.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
            // beside the walk, off the carriageway and clear of the footway itself
            const spot = [[2.4, .9], [-2.4, .9], [1.6, 1.2], [-1.6, 1.2], [2.4, 1.6], [-2.4, 1.6]].map(([side, back]) => ({ x: at.x - ux * back + uz * side, z: at.z - uz * back - ux * side })).find((q) => !onRoad(q.x, q.z, .5) && distPolyline(q.x, q.z, pts).d > 1.3) || { x: at.x - ux * 1.2 + uz * 2.4, z: at.z - uz * 1.2 - ux * 2.4 };
            const x = spot.x, z = spot.z, y = Y(x, z), yaw = Math.atan2(-ux, -uz);
            // (the lamps face the walker waiting on the opposite kerb)
            b.cyl(x, y, z, .05, 2.5, '#3b4046', 'metal', 8); b.box(x, y + 2.46, z, .3, .58, .2, '#1d2024', 'metal', yaw);
            const fx = ux * .11, fz = uz * .11, R = new THREE.Mesh(geo, off), G = new THREE.Mesh(geo, offG);
            R.position.set(x + fx, y + 2.89, z + fz); G.position.set(x + fx, y + 2.62, z + fz); R.rotation.y = G.rotation.y = Math.atan2(ux, uz); lamps.add(R, G);
            heads.push({ i, R, G, x, z }); ctx.circle(x, z, .09, 3);
        } });
        ctx.add(b.build('arc-pedestrian-signals')); ctx.add(lamps);
        ctx.onUpdate(() => { for (const h of heads) { const ph = plan.phase(h.i, clock), walk = ph.state === 'walk' || (ph.state === 'blink' && Math.floor(clock * 2.5) % 2 === 0); h.G.material = walk ? green : offG; h.R.material = ph.state === 'wait' ? red : off; } });
    }
    // ---- the cars of each stage's carriageway stop for its whole slot
    for (const lane of traffic?.lanes || []) for (const stop of lane.stops || []) { if (!stop.cross) continue;
        const i = stages.findIndex((st) => { const q = onStage(st, stop.cross.x, stop.cross.z); return q.u > 0 && q.u < 1 && q.lat < 9; }); stop.stage = i; if (i >= 0) stop.closed = () => plan.carsStopped(i, clock); }
    // ---- locals who walk the same footway to and fro, waiting at every kerb for their phase
    // (each keeps to the right of the walk, so the two directions pass each other and whoever walks down the middle)
    const defs = [[0, 1, .85, 'local_elder'], [0, 1, 1.5, 'local_young'], [0, 1, 2.1, 'local_parent'], [1, -1, .9, 'local_young'], [1, -1, 1.55, 'local_elder']];
    const ends = [Math.max(0, stages[0].s0 - 2.2), Math.min(L, stages.at(-1).s1 + 2.2)];
    const locals = new Crowd({ ground: g, city: 'bucharest', walkers: 0, paths: [], seed: 1936, personas: { local_young: 1 },
        groups: defs.map(([end, dir, lat, persona]) => { const p = alongPolyline(pts, ends[end]); lat *= dir; return { x: p.x - p.tz * lat, z: p.z + p.tx * lat, r: 0, n: 1, act: 'watch', y: Y(p.x, p.z), personas: [persona], fixedYaw: true, yaw: Math.atan2(p.tx, p.tz) }; }) });
    locals.group.name = 'arc-crossing-locals-fictional'; ctx.add(locals.group);
    locals.peds.forEach((p, i) => { p.driven = true; p.pose = null; p.s = ends[defs[i][0]]; p.dir = defs[i][1]; p.side = defs[i][2]; p.lat = p.side * p.dir; p.pace = 1.15 + (i % 3) * .12; p.rest = 2 + i * 1.7; p.speed = 0; });
    const stepLocals = (dt, me) => {
        for (const p of locals.peds) {
            let v = p.pace;
            // someone in the way (the visitor): wait, never push through
            if (me) { const a = alongPolyline(pts, p.s), tx = a.tx * p.dir, tz = a.tz * p.dir, ax = me.x - p.x, az = me.z - p.z, along = ax * tx + az * tz; if (along > 0 && along < 1.2 && Math.abs(ax * tz - az * tx) < .6) v = 0; }
            if (p.rest > 0) { p.rest -= dt; v = 0; }
            else {
                // the next kerb in the walking direction: wait there unless its stage is on walk with time to get over
                for (let i = 0; i < stages.length; i++) { const st = stages[i], kerb = p.dir > 0 ? st.s0 : st.s1, ahead = (kerb - p.s) * p.dir;
                    if (ahead >= -.05 && ahead < .5) { const ph = plan.phase(i, clock); if (!(ph.state === 'walk' && ph.left > (st.s1 - st.s0) / p.pace - plan.blink)) v = 0; } }
                if ((p.dir > 0 && p.s >= ends[1]) || (p.dir < 0 && p.s <= ends[0])) { p.dir = -p.dir; p.rest = 5 + (p.pace * 37 % 6); v = 0; }
            }
            p.speed += Math.max(-4 * dt, Math.min(2.5 * dt, v - p.speed)); p.s = Math.max(ends[0], Math.min(ends[1], p.s + p.speed * p.dir * dt));
            p.lat += Math.max(-.7 * dt, Math.min(.7 * dt, p.side * p.dir - p.lat)); // (changing sides after turning round: a slow side step)
            const at = alongPolyline(pts, p.s), tx = at.tx * p.dir, tz = at.tz * p.dir; p.x = at.x - at.tz * p.lat; p.z = at.z + at.tx * p.lat; p.y = Y(p.x, p.z);
            p.tyaw = Math.atan2(tx, tz); p.yaw += Math.atan2(Math.sin(p.tyaw - p.yaw), Math.cos(p.tyaw - p.yaw)) * Math.min(1, dt * 5); if (p.speed > .1) p.phase += dt * p.speed * 4.2;
        }
        locals.update(dt, null, null);
    };
    const previous = ctx.extras.obstacles;
    ctx.extras.obstacles = () => [...(previous?.() || []), ...locals.peds.map((p) => ({ x: p.x, z: p.z, y: p.y, fx: Math.sin(p.yaw), fz: Math.cos(p.yaw), length: .34, width: .5, ped: p }))];
    const voice = createVoice(), LOCAL = {}, DRIVER = {};
    const nearestLocal = (pos) => locals.peds.reduce((a, p) => (Math.hypot(p.x - pos.x, p.z - pos.z) < Math.hypot(a.x - pos.x, a.z - pos.z) ? p : a));
    const mouthOf = (p) => ({ get x() { return p.x; }, get y() { return p.y + 1.9; }, get z() { return p.z; } });
    const localSay = (s, line, now = true) => voice.say(s, LOCAL, mouthOf(nearestLocal(s.position)), line, { now });
    // the horn of the nearest moving car, and its driver's shout
    const horn = (s) => { const pos = s.position, cars = (traffic?.cars || []).filter((c) => c.v.visible); if (!cars.length) return null;
        const car = cars.reduce((a, c) => (Math.hypot(c.x - pos.x, c.z - pos.z) < Math.hypot(a.x - pos.x, a.z - pos.z) ? c : a)), dist = Math.hypot(car.x - pos.x, car.z - pos.z);
        s.sound?.host?.horn?.(0, Math.min(40, dist), 1, .7); return car; };
    let walk = null, chat = 0, lastHorn = -99, sendBack = null;
    const stopAuto = (s) => { if (sendBack) { sendBack = null; if (s.ctl.auto?.arcCrossing) s.ctl.auto = null; } };
    const signalWord = (st) => (st.signal === 'walk' ? `green, ${Math.ceil(st.left)} s` : st.signal === 'blink' ? 'green flashing: do not start' : `red, about ${Math.ceil(st.left)} s`);
    const api = {
        stages, plan, source: way.id, locals, heads: heads.map((h) => ({ stage: h.i, x: +h.x.toFixed(1), z: +h.z.toFixed(1), estimate: true })),
        get clock() { return clock; }, set clock(v) { clock = v; },
        active: () => !!walk,
        debug: () => ({ clock, phases: stages.map((_, i) => plan.phase(i, clock)), walk: walk && { ...walk.state }, sendBack: !!sendBack }),
        start(s) {
            if (walk) return false;
            const engine = createCrossing(stages, plan);
            return flow.begin(s, { title: '🚦 Cum ajungi la Arc? Cu răbdare.', lockWalker: false, action: TOUCH() ? 'Chat while you wait' : 'Chat while you wait (E)',
                help: `Walk to the island of the Arc on the mapped footway: ${stages.length} carriageways, each with its own green. Wait at the kerb with the locals and cross on green; stepping off on red gets you a horn and a walk back.`,
                started(_s, r) { walk = engine; chat = 0; voice.onLine = panelLine(r); localSay(s, CROSSING_LINES.start); },
                actioned() { localSay(s, CROSSING_LINES.chat[chat++ % CROSSING_LINES.chat.length]); },
                update(dt, _s, r) {
                    if (!walk) return; const st = engine.state, pos = s.position;
                    for (const e of engine.step(dt, clock, pos)) {
                        if (e === 'green') localSay(s, CROSSING_LINES.green);
                        else if (e === 'crossed') { s.sound?.play?.('chime', .12); localSay(s, CROSSING_LINES.island); }
                        else if (e === 'jaywalk') { const car = horn(s); lastHorn = clock; if (car) voice.say(s, DRIVER, { x: car.x, y: Y(car.x, car.z) + 1.7, z: car.z }, CROSSING_LINES.driver, { now: true }); else localSay(s, CROSSING_LINES.back);
                            if (car) localSay(s, CROSSING_LINES.back, false); sendBack = { to: st.back, t: 0 }; }
                        else if (e === 'back') stopAuto(s);
                        else if (e === 'done') { localSay(s, CROSSING_LINES.done); bucActivity(s, 'arcul-de-triumf', 'arcul-crossing', '🚦 Cu răbdare', `You reached the island of the Arc on green${st.jaywalks ? `, after ${st.jaywalks} ${st.jaywalks === 1 ? 'try' : 'tries'} against the light` : ', every time'}.`); walk = null; stopAuto(s); flow.complete(); return; }
                    }
                    // sent back: the walker is walked to the kerb at walking pace (no snap), then handed back
                    if (sendBack) { sendBack.t += dt; const dx = sendBack.to.x - pos.x, dz = sendBack.to.z - pos.z;
                        if (Math.hypot(dx, dz) < .7 || sendBack.t > 9) stopAuto(s); else s.ctl.auto = { fwd: 1, heading: Math.atan2(-dx, -dz), arcCrossing: true }; }
                    r.progress.value = (st.stage + (st.status === 'crossing' ? Math.max(0, Math.min(1, onStage(stages[st.stage], pos.x, pos.z).u)) : 0)) / stages.length;
                    r.status.textContent = sendBack ? 'Back to the kerb…' : st.status === 'crossing' ? `Crossing ${st.stage + 1} of ${stages.length} · ${signalWord(st)}` : `Crossing ${st.stage + 1} of ${stages.length} · ${signalWord(st)} · ${st.signal === 'walk' ? 'go' : 'wait at the kerb'}`;
                    const far = distPolyline(pos.x, pos.z, pts).d; if (far > 45) { s.ui.toast('🚦 The crossing is behind you', 'Come back to the footway by the park to try again.'); flow.cancel('left'); }
                },
                cancel() { walk = null; stopAuto(s); },
                complete() { walk = null; stopAuto(s); },
            });
        },
    };
    ctx.onUpdate((dt, s) => {
        clock += dt * (s.nightK > .5 ? 1.6 : 1); // (at night the phases turn over faster: shorter waits)
        stepLocals(Math.min(.1, dt), s.ctl?.active !== false ? s.position : null); voice.update(dt, s);
        // not in the activity: stepping off against the signal still gets the horn
        if (!walk && s.ctl?.active !== false && clock - lastHorn > 7) { const pos = s.position;
            for (let i = 0; i < stages.length; i++) { const q = onStage(stages[i], pos.x, pos.z); if (q.u > .12 && q.u < .88 && q.lat < 6 && plan.phase(i, clock).state === 'wait') { lastHorn = clock; const car = horn(s); if (car) voice.say(s, DRIVER, { x: car.x, y: Y(car.x, car.z) + 1.7, z: car.z }, CROSSING_LINES.driver, { now: true }); break; } } }
    });
    (ctx.extras.sceneCleanups ||= []).push(() => { locals.dispose(); locals.group.removeFromParent(); });
    const at = alongPolyline(pts, Math.max(0, stages[0].s0 - 1.6));
    ctx.interactables.push({ kind: 'activity', x: at.x, z: at.z, y: floor, r: 2.8, source: way.id, label: 'Cross to the Arc with the locals', tourActivityIds: ['arcul-crossing'], cond: () => !walk, use: (s) => api.start(s) });
    api.startPoint = { x: at.x, z: at.z };
    return api;
}

// ------------------------------------------------------------------------------------------------- up on the Arc
/** the named places of this scene's data that the terrace looks at: [{ name, x, y, z, r, source, compass }] */
export function terraceTargets(data, from, heightAt) {
    const centre = (poly) => poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0]);
    const radius = (poly, c) => Math.max(...poly.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])));
    const out = [], add = (name, id, c, r, up) => { const y = heightAt(c[0], c[1]) + up; out.push({ name, source: id, x: c[0], y, z: c[1], r, compass: compassPoint(from, { x: c[0], z: c[1] }) }); };
    for (const [id, up] of [['w860306171', 6], ['w88337000', 4], ['w29701978', 4]]) { const a = data.areas.find((q) => q.id === id); if (a?.name) { const c = centre(a.poly), dist = Math.hypot(c[0] - from.x, c[1] - from.z); add(a.name, id, c, Math.min(radius(a.poly, c) * .6, dist * .16), up); } }
    for (const id of ['w88120970']) { const b = data.buildings.find((q) => q.id === id); if (b?.name) { const c = centre(b.poly); add(b.name, id, c, Math.max(14, radius(b.poly, c)), 9); } }
    return out;
}

function arcTerrace(ctx, { floor, arch, local, blocked }) {
    const flow = activityFlow(ctx), g = ctx.ground;
    // the attendant by the eastern pier, inside the passage if it is free, else at the south face (position estimated)
    const spots = [local(4.3, 0), local(-4.3, 0), local(9.5, 8.2), local(-9.5, 8.2)], stand = spots.find((p) => !blocked(p.x, p.z, .45)) || spots[2];
    const visitor = (() => { const dx = stand.x - arch.x, dz = stand.z - arch.z, l = Math.hypot(dx, dz) || 1; const cands = [{ x: stand.x, z: stand.z + 1.5 }, { x: stand.x, z: stand.z - 1.5 }, { x: stand.x + dx / l * 1.5, z: stand.z + dz / l * 1.5 }]; return cands.find((p) => !blocked(p.x, p.z, .4)) || cands[0]; })();
    const cast = castPeople(ctx, [{ x: stand.x, y: floor, z: stand.z, yaw: yawToward(stand, visitor), pose: 'stand', dress: { top: '#27364a', bottom: '#20242b', skin: '#d6ab8a', hair: '#5a5a5a', acc: '#c9a227' } }], { name: 'arc-terrace-attendant-fictional' });
    const voice = createVoice(), ATT = {}, mouth = cast.mouth(0);
    const eye = { x: arch.x - 2.5, y: floor + 27 + 1.65, z: arch.z - 3.5 }; // (north-west of the mapped flagpole, which stands mid-roof)
    const targets = terraceTargets(ctx.data, eye, (x, z) => g.heightAt(x, z));
    // the binocular mask: a round glass with a cross and the name of what is in it
    let mask = null;
    const showMask = (on) => { if (on && !mask) { mask = document.createElement('div'); mask.className = 'arc-binoculars';
            mask.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;background:radial-gradient(circle at 50% 50%,transparent 0,transparent min(34vw,34vh),rgba(0,0,0,.93) calc(min(34vw,34vh) + 6px))';
            mask.innerHTML = '<i style="position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border:2px solid #fff9;border-radius:50%;box-sizing:border-box"></i><b style="position:absolute;left:0;right:0;top:calc(50% + min(34vw,34vh) - 46px);text-align:center;color:#fff;font:600 15px system-ui;text-shadow:0 1px 3px #000"></b>';
            document.body.append(mask); } else if (!on && mask) { mask.remove(); mask = null; } };
    let dark = null;
    const showDark = (k) => { if (k > 0 && !dark) { dark = document.createElement('div'); dark.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;background:#0b0a09'; document.body.append(dark); } if (dark) { dark.style.opacity = String(k); if (k <= 0) { dark.remove(); dark = null; } } };
    let ride = null, round = 0;
    const fov0 = { v: null };
    const setFov = (s, v) => { if (fov0.v == null) fov0.v = s.camera.fov; if (s.camera.fov !== v) { s.camera.fov = v; s.camera.updateProjectionMatrix(); } };
    const end = (s) => { if (!ride) return; const back = ride.back; ride = null; showMask(false); showDark(0); if (fov0.v != null) { setFov(s, fov0.v); fov0.v = null; } s.ctl.active = true; s.ctl.teleport(back.x, back.z, back.heading); s.ctl.place?.(); };
    const newRound = () => { const n = targets.length, order = targets.map((_, i) => (i + round) % n); round++; return createSpotting(eye, targets, { order, ask: Math.min(3, n), time: 60 }); };
    const ask = (s) => { const t = ride.game.current; if (t) voice.say(s, ATT, ride.mouth, fill(TERRACE_LINES.find, { name: t.name }), { now: true }); };
    const api = {
        targets, eye, attendant: { fictional: true, ...stand }, visitor,
        active: () => !!ride,
        debug: () => ride && { phase: ride.phase, climb: ride.climb, yaw: ride.yaw, pitch: ride.pitch, game: ride.game && { ...ride.game.state, seen: ride.game.state.seen?.name || null, found: ride.game.state.found.map((t) => t.name), current: ride.game.current?.name || null, want: ride.game.current && aimAt(eye, ride.game.current) } },
        start(s) {
            if (ride || targets.length < 3) return false;
            const E = TOUCH() ? '' : ' (E)';
            return flow.begin(s, { title: '🔭 Sus pe Arc', cameraRide: true, action: 'Climbing…',
                help: TOUCH() ? 'Hold the stick up to climb the stair. On the terrace: drag to look, raise the binoculars and find what the attendant names before the time runs out.' : 'Hold W / ↑ to climb the stair. On the terrace: mouse or A / D / W / S to look, raise the binoculars and find what the attendant names before the time runs out.',
                started(_s, r) { const p = s.position; ride = { phase: 'climb', climb: 0, idle: 0, said: false, yaw: s.ctl.heading, pitch: 0, t: 0, game: null, mouth: mouth, back: { x: p.x, z: p.z, heading: s.ctl.heading } };
                    s.ctl.active = false; r.busy = true; voice.onLine = panelLine(r); voice.say(s, ATT, mouth, TERRACE_LINES.up, { now: true }); },
                actioned(_s, r) {
                    if (ride.phase === 'top' || ride.phase === 'timeout' || ride.phase === 'done') { if (ride.phase === 'done' && r.button.dataset.down) { r.busy = true; ride.phase = 'down'; ride.t = 0; voice.say(s, ATT, ride.mouth, TERRACE_LINES.down, { now: true }); return; }
                        ride.phase = 'spot'; ride.game = newRound(); showMask(true); ask(s); r.button.textContent = 'Lower the binoculars' + E; delete r.button.dataset.down; }
                    else if (ride.phase === 'spot') { ride.phase = 'top'; ride.game = null; showMask(false); r.button.textContent = 'Raise the binoculars' + E; }
                },
                update(dt, _s, r) {
                    if (!ride) return; ride.t += dt; voice.update(dt, s); const inp = s.input || {}, thr = Math.max(-1, Math.min(1, inp.throttle || 0)), steer = Math.max(-1, Math.min(1, inp.steer || 0));
                    if (ride.phase === 'climb') { // the stair: only climbing moves you; standing still gets a word from below
                        inp.takeLook?.(); const k0 = ride.climb; if (thr > .2) { ride.climb = Math.min(1, ride.climb + dt / 13 * thr); ride.idle = 0; } else ride.idle += dt;
                        if (ride.idle > 2.5 && ride.climb > .15 && !ride.said) { ride.said = true; voice.say(s, ATT, mouth, TERRACE_LINES.pause, { now: true }); }
                        showDark(Math.min(.97, ride.t * 2.5)); r.progress.value = ride.climb; const bob = Math.sin(ride.climb * 110) * .04;
                        s.ctl.rig.position.set(ride.back.x + (eye.x - ride.back.x) * ride.climb, floor + 1.65 + 27 * ride.climb + bob, ride.back.z + (eye.z - ride.back.z) * ride.climb);
                        r.status.textContent = ride.climb < 1 ? `The stair inside the pier · ${Math.round(ride.climb * 100)}% of the way up${thr > .2 ? '' : TOUCH() ? ' · hold the stick up' : ' · hold W'}` : '';
                        if (ride.climb >= 1 && k0 < 1) { ride.phase = 'arrive'; ride.t = 0; }
                        return; }
                    if (ride.phase === 'arrive') { showDark(Math.max(0, .97 - ride.t * 1.6)); if (ride.t > .7) { showDark(0); ride.phase = 'top'; ride.pitch = -.06; r.busy = false; r.button.textContent = 'Raise the binoculars' + E; r.progress.value = 0;
                        ride.mouth = { x: eye.x + Math.sin(ride.yaw) * 1.2, y: eye.y, z: eye.z + Math.cos(ride.yaw) * 1.2 }; voice.say(s, ATT, ride.mouth, TERRACE_LINES.top, { now: true }); } }
                    if (ride.phase === 'down') { showMask(false); showDark(Math.min(.97, ride.t * 2.5)); if (ride.t > 1.6) flow.complete(); return; }
                    // look: mouse / touch drag, or the keys; slower through the binoculars
                    const zoom = ride.phase === 'spot', lk = inp.takeLook?.() || { dx: 0, dy: 0 }, sens = zoom ? .22 : 1;
                    ride.yaw += (-lk.dx * .0024 + steer * -1.1 * dt) * sens; ride.pitch = Math.max(-1.1, Math.min(.6, ride.pitch + (-lk.dy * .0024 + thr * .8 * dt) * sens));
                    setFov(s, zoom ? 13 : fov0.v ?? s.camera.fov);
                    s.ctl.rig.position.set(eye.x, eye.y, eye.z); s.ctl.rig.rotation.set(ride.pitch, ride.yaw, 0, 'YXZ'); s.ctl.x = eye.x; s.ctl.z = eye.z;
                    if (ride.phase === 'top') r.status.textContent = 'On the terrace of the Arc. Look around, then raise the binoculars.';
                    if (ride.phase !== 'spot') return;
                    const gm = ride.game, st = gm.state, events = gm.step(dt, { yaw: ride.yaw, pitch: ride.pitch }), cur = gm.current;
                    if (mask) mask.lastChild.textContent = st.seen ? st.seen.name : '';
                    r.progress.value = st.left / 60;
                    if (cur) { const e = aimError({ yaw: ride.yaw, pitch: ride.pitch }, eye, cur), turn = Math.atan2(Math.sin(e.yaw - ride.yaw), Math.cos(e.yaw - ride.yaw));
                        r.status.textContent = `${st.index + 1} of ${gm.list.length} · ${Math.ceil(st.left)} s · ${cur.name}: to the ${cur.compass}${Math.abs(turn) < .05 ? (ride.pitch - e.pitch > .03 ? ' · a little higher' : ride.pitch - e.pitch < -.03 ? ' · a little lower' : '') : turn > 0 ? ' · turn left' : ' · turn right'}`; }
                    for (const ev of events) {
                        if (ev === 'found' && gm.current) { s.sound?.play?.('chime', .12); voice.say(s, ATT, ride.mouth, TERRACE_LINES.found[st.index % 2], { now: true }); voice.say(s, ATT, ride.mouth, fill(TERRACE_LINES.find, { name: gm.current.name })); }
                        else if (ev === 'timeout') { ride.phase = 'timeout'; showMask(false); voice.say(s, ATT, ride.mouth, TERRACE_LINES.timeout, { now: true }); r.button.textContent = 'Try again' + E; r.status.textContent = `Time ran out with ${st.found.length} of ${gm.list.length} found. Try again, or go back down.`; }
                        else if (ev === 'done') { ride.phase = 'done'; showMask(false); s.sound?.play?.('chime', .2); voice.say(s, ATT, ride.mouth, TERRACE_LINES.done, { now: true });
                            bucActivity(s, 'arcul-de-triumf', 'arc-terrace-view', '🔭 Sus pe Arc', `Climbed to the terrace and found ${gm.list.map((t) => t.name).join(', ')} through the binoculars with ${Math.ceil(st.left)} s to spare.`);
                            r.button.textContent = 'Go back down' + E; r.button.dataset.down = '1'; r.status.textContent = 'All found. Look around as long as you like, then go back down.'; }
                    }
                },
                cancel() { end(s); },
                complete() { end(s); },
            });
        },
    };
    ctx.onUpdate((dt, s) => { if (!ride) voice.update(dt, s); });
    (ctx.extras.sceneCleanups ||= []).push(() => { showMask(false); showDark(0); });
    ctx.interactables.push({ kind: 'activity', x: visitor.x, z: visitor.z, y: floor, r: 2.4, label: 'Climb to the terrace of the Arc', tourActivityIds: ['arc-terrace-view'], cond: () => !ride, use: (s) => api.start(s) });
    return api;
}

export function createArcActivities(ctx, { floor, arch, local, onRoad, blocked, traffic }) {
    const api = { arch, crossing: arcCrossing(ctx, { floor, onRoad, traffic }), terrace: arcTerrace(ctx, { floor, arch, local, blocked }) };
    ctx.extras.arcActivities = api; return api;
}
