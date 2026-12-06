// Arcul de Triumf, the two things to do:
//  1. "Cum ajungi la Arc? Cu răbdare.": walk the mapped footway (OSM way 1186890185) from the park side to the island,
//     across the Prezan entry and the circular carriageway, each on its own pedestrian phase, with locals who wait and
//     cross beside you. Stepping off against the signal gets a horn, a driver's shout and a walk back to the kerb.
//     The card mirrors the head that counts (standing man / walking man, a word and the seconds), the guiding path
//     runs to the mark at the kerb and over the stages on green, and the guide of a tour crosses by the same lights.
//  2. "Sus pe Arc": the attendant sends you up the stair (a dark climb, not a modelled interior) to the terrace, hands
//     you binoculars and names places to find against the clock. Every place is a named object of OSM (this scene's
//     data and its far context), aimed at by its coordinates; the glass shows the way (compass tape, arrow, name, a
//     hint for a lost player) and an orientation table stands beside the visitor on the roof.
// Estimates (no source): the signal timing, the pedestrian heads (their form and positions), where the attendant stands, the
// eye height on the terrace, the orientation table (a prop of the game). The locals, the driver and the attendant are fictional.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, alongPolyline, polylineLength, distPolyline, canvas, canvasTexture } from '../kit.js';
import { activityFlow } from '../participation.js';
import { bucActivity } from '../buc.js';
import { Crowd } from '../people.js';
import { castPeople, createVoice, panelLine, yawToward, fill } from '../spot-cast.js';
import { signalPlan, footwayStages, createCrossing, onStage, enoughGreen, signalAdvice, crossingRoute, WALK_PACE } from '../crossing-signals.js';
import { aimAt, aimGuide, compassPoint, createHint, createSpotting, tapeAt } from '../spotting-game.js';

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
    missed: ['L-am pierdut. Nu-i nimic, vine altul.', 'We missed it. Never mind, another one comes.'],
    done: ['Ați ajuns. Acum știți de ce-i zice „de Triumf”.', "You made it. Now you know why it's called “of Triumph”."],
};
export const TERRACE_LINES = {
    up: ['Urcăm pe scară. Nu vă grăbiți, Arcul nu pleacă nicăieri.', "We take the stairs. No rush, the Arc isn't going anywhere."],
    pause: ['Respirați. Mai e.', "Breathe. There's more."],
    top: ['Gata, sus. Luați binoclul: eu spun ce, dumneavoastră găsiți.', 'There, the top. Take the binoculars: I say what, you find it.'],
    find: ['Găsiți-mi {name}: {ro}.', 'Find me {name}: {en}.'],
    lost: ['Nu acolo. Urmați săgeata de pe marginea lentilei.', 'Not there. Follow the arrow on the rim of the glass.'],
    ring: ['Vă arăt eu: e în cercul punctat.', "I'll show you: it is inside the dotted ring."],
    found: [['Acolo e. Bravo.', "That's it. Well done."], ['Ăsta e. Mai departe.', "That's the one. Next."]],
    timeout: ['A trecut timpul. Nu-i nimic, orașul stă pe loc.', "Time's up. Never mind, the city stays where it is."],
    done: ['Pe toate. De-aici, de sus, tot orașul pare că are răbdare.', 'All of them. From up here the whole city looks patient.'],
    down: ['La coborâre e mai ușor. Așa se zice.', "Going down is easier. So they say."],
};

const TOUCH = () => document.body.classList.contains('touch');
// the attendant's directions, Romanian for the English of compassPoint / turnWords
const RO_WAY = { north: 'nord', 'north-east': 'nord-est', east: 'est', 'south-east': 'sud-est', south: 'sud', 'south-west': 'sud-vest', west: 'vest', 'north-west': 'nord-vest',
    'behind you': 'în spatele dumneavoastră', 'far round to your left': 'mult spre stânga', 'far round to your right': 'mult spre dreapta', 'to your left': 'spre stânga', 'to your right': 'spre dreapta',
    'a little left': 'puțin la stânga', 'a little right': 'puțin la dreapta', 'a little higher': 'puțin mai sus', 'a little lower': 'puțin mai jos', 'right there': 'chiar acolo' };
const SHORT = { north: 'N', 'north-east': 'NE', east: 'E', 'south-east': 'SE', south: 'S', 'south-west': 'SW', west: 'W', 'north-west': 'NW' };

// ---------------------------------------------------------------------------------------------------- the crossing
/** what the guide of a tour says at the lights (written for the game) */
export const GUIDE_CROSSING = {
    red: 'Red man. We wait here together for the green.',
    short: 'Not enough green left to get across. We take the next one.',
    come: 'I am not crossing without you. Come to the kerb.',
    go: 'Green man. Step off now: I am right beside you.',
    cross: 'Across we go: stay with me.',
    behind: 'Wait for me there: I cross on the next green.',
    jaywalk: 'Not on red! Come back to the kerb.',
    missed: 'We missed that green. The next one is ours.',
    refuge: 'I am waiting for you here. Keep walking, straight to me.',
};
/** plan seconds per real second after dark: shorter waits, and still time to walk the longer stage on its green */
const NIGHT_RATE = 1.25;
const SIGNAL_CSS = `.sp-signal{display:flex;align-items:center;gap:12px;box-sizing:border-box;color:#fff;font:14px/1.25 system-ui}
.sp-signal .sg-head{flex:none;display:grid;gap:3px;padding:4px;border-radius:10px;background:#000;border:1px solid #555}
.sp-signal canvas{display:block;width:38px;height:38px;border-radius:50%;opacity:.14;filter:grayscale(1)}
.sp-signal[data-lamp=stop] canvas[data-stop],.sp-signal[data-lamp=go] canvas[data-go]{opacity:1;filter:none}
.sp-signal[data-flash] canvas[data-go]{animation:sg-flash .8s steps(2,jump-none) infinite}
@keyframes sg-flash{50%{opacity:.14}}
.sp-signal b{display:block;font:800 24px/1 system-ui;letter-spacing:.02em;text-transform:uppercase}
.sp-signal span{display:block;font-weight:600;margin-top:3px}
.sp-signal small{display:block;opacity:.85;margin-top:3px;font-size:12px}
@media(min-width:601px) and (min-height:501px){.sp-participation .sp-signal{position:fixed;top:14px;left:50%;transform:translateX(-50%);padding:8px 18px 8px 8px;border-radius:14px;background:#10161cf2;border:2px solid #cdb16b;min-width:300px;max-width:540px;pointer-events:none}}
@media(max-width:600px),(max-height:500px){.sp-participation.sp-crossing{padding:8px 10px}.sp-crossing h2{font-size:14px;margin:0 0 4px}.sp-crossing [data-help],.sp-crossing [data-line],.sp-crossing progress{display:none}.sp-crossing .sp-signal{margin:2px 0 4px}.sp-crossing [data-status]{margin:3px 0;font-size:13px}.sp-crossing nav{margin-top:6px}}`;

/** the pictograms of a pedestrian head: the standing man (stop) and the walking man (go), about `s` high around x, y */
function drawMan(g, x, y, s, walking) {
    const u = s / 10, line = (w, ...p) => { g.lineWidth = w * u; g.beginPath(); g.moveTo(x + p[0] * u, y + p[1] * u); for (let i = 2; i < p.length; i += 2) g.lineTo(x + p[i] * u, y + p[i + 1] * u); g.stroke(); };
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.arc(x + (walking ? .7 : 0) * u, y - 3.9 * u, 1.05 * u, 0, Math.PI * 2); g.fill();
    if (walking) { line(1.9, .5, -2, -.1, .5); line(1.25, -.1, .7, 1.2, 2.6, 2.1, 4.5); line(1.25, -.1, .7, -1.1, 2.4, -2.5, 4.3); line(1, .5, -1.9, 2, -.9, 2.6, .3); line(1, .4, -1.9, -1.3, -1, -2.1, .2); }
    else { line(2.1, 0, -2, 0, .4); line(1.3, -.7, .8, -.7, 4.5); line(1.3, .7, .8, .7, 4.5); line(1, -1.9, -2.1, -1.9, .7); line(1, 1.9, -2.1, 1.9, .7); }
}
function manCanvas(walking, colour, size = 128) {
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
    g.fillStyle = '#070707'; g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); g.fill();
    g.fillStyle = g.strokeStyle = colour; drawMan(g, size / 2, size / 2 + size * .02, size * .74, walking); return c;
}
const STOP_RED = '#ff3b30', GO_GREEN = '#35e06a';
/** the marks of the activity on the ground and at the light: what to stand on, where to get to, which head counts */
function crossingMarks(ctx) {
    const tex = (draw, size = 256) => { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const flat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...o });
    // the standing mark: a gold disc with two footprints, toes toward the road
    const pad = tex((g, s) => { const m = s / 2; g.fillStyle = 'rgba(251,191,36,.3)'; g.beginPath(); g.arc(m, m, m * .9, 0, 7); g.fill(); g.lineWidth = s * .05; g.strokeStyle = '#fbbf24'; g.beginPath(); g.arc(m, m, m * .86, 0, 7); g.stroke(); g.lineWidth = s * .012; g.strokeStyle = '#1b1405'; g.beginPath(); g.arc(m, m, m * .95, 0, 7); g.stroke();
        g.fillStyle = '#fff7d6'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(m + k * s * .14, m - s * .07, s * .085, s * .15, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(m + k * s * .14, m + s * .17, s * .07, s * .075, 0, 0, 7); g.fill(); } });
    // where to get to: two gold rings and an arrow head pointing in
    const ring = tex((g, s) => { const m = s / 2; g.strokeStyle = '#fbbf24'; g.lineWidth = s * .06; g.beginPath(); g.arc(m, m, m * .82, 0, 7); g.stroke(); g.lineWidth = s * .035; g.beginPath(); g.arc(m, m, m * .5, 0, 7); g.stroke(); g.fillStyle = '#fff7d6'; g.beginPath(); g.arc(m, m, m * .16, 0, 7); g.fill(); });
    // the stop bar at the edge of the carriageway: red with white bars (a shape, not only a colour)
    const bar = tex((g, s) => { g.fillStyle = STOP_RED; g.fillRect(0, s * .3, s, s * .4); g.fillStyle = '#fff'; for (let x = s * .06; x < s; x += s * .25) g.fillRect(x, s * .42, s * .13, s * .16); });
    // the ring round the head that counts
    const halo = tex((g, s) => { const m = s / 2; g.strokeStyle = '#fbbf24'; g.lineWidth = s * .05; g.setLineDash([s * .2, s * .09]); g.beginPath(); g.arc(m, m, m * .86, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = '#fbbf24'; g.beginPath(); g.moveTo(m - s * .09, s * .02); g.lineTo(m + s * .09, s * .02); g.lineTo(m, s * .16); g.fill(); });
    const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), group = new THREE.Group(); group.name = 'arc-crossing-marks'; group.visible = false; group.userData.noFloor = true; group.userData.noAudit = true;
    const mk = (map, w, d) => { const m = new THREE.Mesh(plane, flat(map)); m.scale.set(w, 1, d); m.renderOrder = 6; m.userData.noFloor = m.userData.noAudit = true; group.add(m); return m; };
    const m = { group, pad: mk(pad, 1.7, 1.7), ring: mk(ring, 2.2, 2.2), bar: mk(bar, 5.4, .9), head: new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false })) };
    m.head.renderOrder = 7; m.head.userData.noFloor = m.head.userData.noAudit = true; group.add(m.head); ctx.add(group);
    (ctx.extras.sceneCleanups ||= []).push(() => { for (const t of [pad, ring, bar, halo]) t.dispose(); plane.dispose(); group.removeFromParent(); });
    return m;
}

function arcCrossing(ctx, { floor, onRoad, traffic }) {
    const d = ctx.data, way = d.ways.find((w) => w.id === 'w1186890185');
    if (!way) throw Error('Missing the mapped footway to the Arc island');
    const pts = way.pts[0][0] > way.pts.at(-1)[0] ? way.pts : [...way.pts].reverse(); // (park side first: it lies east)
    const stages = footwayStages(pts, (x, z) => onRoad(x, z, 0)), plan = signalPlan({ n: stages.length, walk: 16 }), flow = activityFlow(ctx), L = polylineLength(pts);
    if (stages.length < 2) throw Error('The mapped footway crosses fewer carriageways than expected');
    let clock = 0, rate = 1;
    const g = ctx.ground, Y = (x, z) => g.heightAt(x, z), top = (x, z) => { const h = Y(x, z), t = g.groundAt(x, z, h + 1.2); return Number.isFinite(t) ? Math.max(h, t) : h; };
    // ---- pedestrian heads on both kerbs of each stage (estimated: two 300 mm lenses, the standing man over the walking
    // man, on a 2.3 m pole to the side of the walk; each faces the walker waiting on the opposite kerb)
    const heads = [];
    { const b = new GeoBatch(), lamps = new THREE.Group(); lamps.name = 'arc-pedestrian-lamps'; lamps.userData.noFloor = true;
        const texture = (walking, colour) => { const t = new THREE.CanvasTexture(manCanvas(walking, colour)); t.colorSpace = THREE.SRGBColorSpace; return t; };
        const tr = texture(false, STOP_RED), tg = texture(true, GO_GREEN), glowT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), gr = q.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.9)'); gr.addColorStop(.55, 'rgba(255,255,255,.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
        const red = new THREE.MeshBasicMaterial({ map: tr, toneMapped: false, fog: false }), green = new THREE.MeshBasicMaterial({ map: tg, toneMapped: false, fog: false }), off = new THREE.MeshBasicMaterial({ map: tr, color: '#3d3d3d' }), offG = new THREE.MeshBasicMaterial({ map: tg, color: '#3d3d3d' });
        const lens = new THREE.CircleGeometry(.15, 20);
        stages.forEach((st, i) => { for (const [at, toward] of [[st.from, st.to], [st.to, st.from]]) {
            const dx = toward.x - at.x, dz = toward.z - at.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
            // beside the walk, off the carriageway and clear of the footway itself
            const spot = [[2.4, .9], [-2.4, .9], [1.6, 1.2], [-1.6, 1.2], [2.4, 1.6], [-2.4, 1.6]].map(([side, back]) => ({ x: at.x - ux * back + uz * side, z: at.z - uz * back - ux * side })).find((q) => !onRoad(q.x, q.z, .5) && distPolyline(q.x, q.z, pts).d > 1.3) || { x: at.x - ux * 1.2 + uz * 2.4, z: at.z - uz * 1.2 - ux * 2.4 };
            const x = spot.x, z = spot.z, y = Y(x, z), yaw = Math.atan2(ux, uz);
            b.cyl(x, y, z, .055, 2.3, '#3b4046', 'metal', 8); b.box(x, y + 2.26, z, .42, .86, .2, '#16181b', 'metal', yaw);
            for (const hy of [2.9, 2.5]) b.box(x + ux * .16, y + hy + .15, z + uz * .16, .4, .03, .16, '#16181b', 'metal', yaw); // (the visors)
            const fx = ux * .106, fz = uz * .106, R = new THREE.Mesh(lens, off), G = new THREE.Mesh(lens, offG), glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
            R.position.set(x + fx, y + 2.9, z + fz); G.position.set(x + fx, y + 2.5, z + fz); R.rotation.y = G.rotation.y = yaw; glow.scale.setScalar(.8); glow.userData.noFloor = glow.userData.noAudit = true; lamps.add(R, G, glow);
            heads.push({ i, R, G, glow, x, z, y, fx, fz, ux, uz, end: at === st.from ? 0 : 1 }); ctx.circle(x, z, .09, 3);
        } });
        ctx.add(b.build('arc-pedestrian-signals')); ctx.add(lamps);
        // (the glare of the lit lens is what carries across a carriageway by day; only from in front of the head)
        ctx.onUpdate((_dt, s) => { const c = s.ctl; for (const h of heads) { const ph = plan.phase(h.i, clock), walk = ph.state === 'walk' || (ph.state === 'blink' && Math.floor(clock / rate * 2.5) % 2 === 0), stop = ph.state === 'wait';
            h.G.material = walk ? green : offG; h.R.material = stop ? red : off; h.glow.visible = (walk || stop) && (c.x - h.x) * h.ux + (c.z - h.z) * h.uz > .4 * Math.hypot(c.x - h.x, c.z - h.z);
            if (h.glow.visible) { h.glow.position.set(h.x + h.fx * 1.3, h.y + (stop ? 2.9 : 2.5), h.z + h.fz * 1.6); h.glow.material.color.set(stop ? STOP_RED : GO_GREEN); } } });
        (ctx.extras.sceneCleanups ||= []).push(() => { for (const t of [tr, tg, glowT]) t.dispose(); lens.dispose(); });
    }
    // ---- the cars of each stage's carriageway stop for its whole slot
    for (const lane of traffic?.lanes || []) for (const stop of lane.stops || []) { if (!stop.cross) continue;
        const i = stages.findIndex((st) => { const q = onStage(st, stop.cross.x, stop.cross.z); return q.u > 0 && q.u < 1 && q.lat < 9; }); stop.stage = i; if (i >= 0) stop.closed = () => plan.carsStopped(i, clock); }
    // ---- locals who walk the same footway to and fro, waiting at every kerb for their phase
    // (each keeps to the right of the walk, so the two directions pass each other and whoever walks down the middle)
    const defs = [[0, 1, .85, 'local_elder'], [0, 1, 1.5, 'local_young'], [0, 1, 2.1, 'local_parent'], [1, -1, .9, 'local_young'], [1, -1, 1.55, 'local_elder'], [0, 1, 2.65, 'local_young'], [1, -1, 2.2, 'local_parent']];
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
                    if (ahead >= -.05 && ahead < .5 && !enoughGreen(plan, st, i, clock, p.pace / rate)) v = 0; }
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
    // ---- routes and the guide of a tour (session.js): no route runs over these two carriageways beside the signalled
    // walk, and the guide steps onto a stage only on its green, with time to get over, and only when the visitor does
    const inRoad = (st, x, z) => { const q = onStage(st, x, z); return q.u > .06 && q.u < .94 && q.lat < 9; };
    ctx.extras.routeClosed = (x, z) => { for (const st of stages) { const q = onStage(st, x, z); if (q.u > .03 && q.u < .97 && q.lat > 6 && q.lat < 30 && onRoad(x, z, 0)) return true; } return false; };
    ctx.extras.tourGate = (s, a, b) => {
        const p = s.position, T = s.tour, stop = T?.stops[T.i], ahead = stop && Math.hypot(stop.tx - p.x, stop.tz - p.z) < Math.hypot(stop.tx - a.x, stop.tz - a.z);
        const i = stages.findIndex((st) => inRoad(st, b.x, b.z)), gi = stages.findIndex((st) => inRoad(st, a.x, a.z)), vi = stages.findIndex((st) => { const q = onStage(st, p.x, p.z); return q.u > .1 && q.u < .9 && q.lat < 9; });
        // over first, on the refuge or the island: the guide stands there until the visitor is off the carriageway
        if (vi >= 0 && gi < 0 && stop) { const st = stages[vi], to = Math.hypot(stop.tx - st.to.x, stop.tz - st.to.z) < Math.hypot(stop.tx - st.from.x, stop.tz - st.from.z), u = onStage(st, a.x, a.z).u;
            if ((to ? u > 1.03 : u < -.03) && Math.hypot(p.x - a.x, p.z - a.z) > 3) return { hold: true, text: plan.phase(vi, clock).state === 'wait' ? GUIDE_CROSSING.jaywalk : GUIDE_CROSSING.refuge }; }
        if (i < 0) return null;
        if (gi === i) return { hold: false, text: GUIDE_CROSSING.cross };
        if (!ahead && Math.hypot(p.x - a.x, p.z - a.z) > 5.5) return { hold: true, text: GUIDE_CROSSING.come };
        // the visitor already stepped off (or is over): the guide goes after them briskly while the green still allows it;
        // otherwise both stand at the kerb, and the guide steps off when the visitor does
        const ua = onStage(stages[i], a.x, a.z).u, up = onStage(stages[i], p.x, p.z).u, over = ua < .5 ? up >= .94 : up <= .06, on = inRoad(stages[i], p.x, p.z), off = over || on, red = plan.phase(i, clock).state === 'wait';
        if (!enoughGreen(plan, stages[i], i, clock, (off ? 2.4 : WALK_PACE) / rate)) return { hold: true, text: over ? GUIDE_CROSSING.behind : red ? (on ? GUIDE_CROSSING.jaywalk : GUIDE_CROSSING.red) : GUIDE_CROSSING.short };
        // (green, and the visitor stands right behind the guide: the guide makes room at the kerb instead of blocking it)
        return off ? { hold: false, text: GUIDE_CROSSING.cross } : { hold: true, text: GUIDE_CROSSING.go, aside: up < ua && Math.hypot(p.x - a.x, p.z - a.z) < 1.6 };
    };
    const voice = createVoice(), LOCAL = {}, DRIVER = {};
    const nearestLocal = (pos) => locals.peds.reduce((a, p) => (Math.hypot(p.x - pos.x, p.z - pos.z) < Math.hypot(a.x - pos.x, a.z - pos.z) ? p : a));
    const mouthOf = (p) => ({ get x() { return p.x; }, get y() { return p.y + 1.9; }, get z() { return p.z; } });
    const localSay = (s, line, now = true) => voice.say(s, LOCAL, mouthOf(nearestLocal(s.position)), line, { now });
    // the horn of the nearest moving car, and its driver's shout
    const horn = (s) => { const pos = s.position, cars = (traffic?.cars || []).filter((c) => c.v.visible); if (!cars.length) return null;
        const car = cars.reduce((a, c) => (Math.hypot(c.x - pos.x, c.z - pos.z) < Math.hypot(a.x - pos.x, a.z - pos.z) ? c : a)), dist = Math.hypot(car.x - pos.x, car.z - pos.z);
        s.sound?.host?.horn?.(0, Math.min(40, dist), 1, .7); return car; };
    // ---- what the walker is shown: the card's signal, the marks on the ground, the ring round the head that counts
    const marks = crossingMarks(ctx), island = stages.at(-1).to, guideEnd = (() => { const p = alongPolyline(pts, Math.min(L, stages.at(-1).s1 + 1.8)); return { x: p.x - p.tz * 1.3, z: p.z + p.tx * 1.3, radius: 1 }; })();
    let hud = null;
    const showHud = (r) => {
        if (!document.getElementById('sp-signal-css')) { const st = document.createElement('style'); st.id = 'sp-signal-css'; st.textContent = SIGNAL_CSS; document.head.append(st); }
        const el = document.createElement('div'); el.className = 'sp-signal'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
        el.innerHTML = '<div class="sg-head" aria-hidden="true"></div><div><b></b><span></span><small></small></div>';
        const stop = manCanvas(false, STOP_RED, 96), go = manCanvas(true, GO_GREEN, 96); stop.dataset.stop = ''; go.dataset.go = ''; el.firstChild.append(stop, go);
        r.ui.classList.add('sp-crossing'); r.ui.insertBefore(el, r.ui.querySelector('[data-help]'));
        hud = { el, word: el.querySelector('b'), detail: el.querySelector('span'), stage: el.querySelector('small'), last: '' };
    };
    const hideHud = () => { hud?.el.remove(); hud = null; marks.group.visible = false; };
    const setHud = (a, st) => { if (!hud) return; const stage = `Crossing ${Math.min(st.stage + 1, stages.length)} of ${stages.length}  ${stages.map((_, i) => (i < st.stage ? '●' : i === st.stage ? '◉' : '○')).join(' ')}`, key = a.lamp + a.flash + a.word + a.detail + stage;
        if (key === hud.last) return; hud.last = key; hud.el.dataset.lamp = a.lamp; if (a.flash) hud.el.dataset.flash = ''; else delete hud.el.dataset.flash; hud.el.dataset.key = a.key;
        hud.word.textContent = a.word; hud.detail.textContent = a.detail; hud.stage.textContent = stage; };
    const coach = (a, st, atKerb) => { const to = st.stage >= stages.length - 1 ? 'the island of the Arc' : 'the refuge in the middle';
        return a.key === 'back' ? 'You stepped off on red: back to the kerb.' : st.status === 'crossing' ? `Keep walking to ${to}.` : !atKerb ? 'Follow the gold line to the mark at the kerb.'
            : a.key === 'go' ? `Cross now along the green line to ${to}.` : a.key === 'wait' ? 'Wait on the mark. Your light is across the road, ringed in gold.' : 'Stay on the mark: too little green left to get across.'; };
    const placeMarks = (s, st, a) => {
        const stage = stages[Math.min(st.stage, stages.length - 1)], ux = (stage.to.x - stage.from.x) / stage.length, uz = (stage.to.z - stage.from.z) / stage.length, yaw = Math.atan2(-ux, -uz), waiting = st.status !== 'crossing';
        marks.group.visible = true;
        marks.pad.visible = waiting; marks.pad.position.set(stage.from.x, top(stage.from.x, stage.from.z) + .08, stage.from.z); marks.pad.rotation.y = yaw;
        const last = st.stage >= stages.length - 1, k = 1 + .08 * Math.sin(clock / rate * 4); // (the island itself carries the beacon of the guiding path)
        marks.ring.visible = !last; marks.ring.position.set(stage.to.x, top(stage.to.x, stage.to.z) + .08, stage.to.z); marks.ring.scale.set(2.2 * k, 1, 2.2 * k);
        const bx = stage.from.x + ux * 1.05, bz = stage.from.z + uz * 1.05; marks.bar.visible = waiting && a.key !== 'go'; marks.bar.position.set(bx, top(bx, bz) + .09, bz); marks.bar.rotation.y = yaw;
        // the head that counts: the one on the far kerb of this stage, facing the walker
        const h = heads.find((q) => q.i === Math.min(st.stage, stages.length - 1) && q.end === 1), c = s.ctl, dist = Math.hypot(h.x - c.x, h.z - c.z);
        marks.head.position.set(h.x + h.fx, h.y + 2.7, h.z + h.fz); marks.head.scale.setScalar(Math.max(1.4, dist * .1) * (1 + .06 * Math.sin(clock / rate * 5)));
    };
    let walk = null, run = null, chat = 0, lastHorn = -99, sendBack = null, goalKey = '', advice = null;
    const stopAuto = (s) => { if (sendBack) { sendBack = null; if (s.ctl.auto?.arcCrossing) s.ctl.auto = null; } };
    const leave = (s, r, stay = false) => { walk = null; stopAuto(s); hideHud(); goalKey = ''; if (s.activityGoal?.arcCrossing) s.activityGoal = null; if (!stay) s.escortTourStop?.(r?.tourStop, null); };
    const api = {
        stages, plan, source: way.id, locals, marks, heads: heads.map((h) => ({ stage: h.i, end: h.end, x: +h.x.toFixed(1), z: +h.z.toFixed(1), estimate: true })),
        get clock() { return clock; }, set clock(v) { clock = v; }, get rate() { return rate; },
        active: () => !!walk,
        debug: () => ({ clock, rate, phases: stages.map((_, i) => plan.phase(i, clock)), walk: walk && { ...walk.state }, sendBack: !!sendBack, advice: advice && { ...advice }, goal: goalKey,
            marks: marks.group.visible && { pad: marks.pad.visible, ring: marks.ring.visible, bar: marks.bar.visible } }),
        start(s) {
            if (walk) return false;
            const engine = createCrossing(stages, plan);
            return flow.begin(s, { title: '🚦 Cum ajungi la Arc? Cu răbdare.', lockWalker: false, action: TOUCH() ? 'Chat while you wait' : 'Chat while you wait (E)',
                help: `Cross to the island of the Arc: ${stages.length} crossings, each with its own pedestrian light. Step off only on the green man; on red you are sent back to the kerb.`,
                started(_s, r) { run = r; walk = engine; chat = 0; voice.onLine = panelLine(r); showHud(r); localSay(s, CROSSING_LINES.start); r.escorted = !!s.escortTourStop?.(r.tourStop, guideEnd); },
                actioned() { localSay(s, CROSSING_LINES.chat[chat++ % CROSSING_LINES.chat.length]); },
                update(dt, _s, r) {
                    if (!walk) return; const st = engine.state, pos = s.position, guided = r.escorted && s.tour;
                    for (const e of engine.step(dt, clock, pos)) {
                        if (e === 'green') { s.sound?.play?.('signal-go', .5); localSay(s, CROSSING_LINES.green); }
                        else if (e === 'missed') { localSay(s, CROSSING_LINES.missed); if (guided) s.tourSay(GUIDE_CROSSING.missed); }
                        else if (e === 'crossed') { s.sound?.play?.('chime', .12); localSay(s, CROSSING_LINES.island); }
                        else if (e === 'jaywalk') { const car = horn(s); lastHorn = clock; s.sound?.play?.('signal-stop', .5); if (car) voice.say(s, DRIVER, { x: car.x, y: Y(car.x, car.z) + 1.7, z: car.z }, CROSSING_LINES.driver, { now: true }); else localSay(s, CROSSING_LINES.back);
                            if (car) localSay(s, CROSSING_LINES.back, false); if (guided) s.tourSay(GUIDE_CROSSING.jaywalk); sendBack = { to: st.back, t: 0 }; }
                        else if (e === 'back') stopAuto(s);
                        else if (e === 'done') { localSay(s, CROSSING_LINES.done); bucActivity(s, 'arcul-de-triumf', 'arcul-crossing', '🚦 Cu răbdare', `You reached the island of the Arc on green${st.jaywalks ? `, after ${st.jaywalks} ${st.jaywalks === 1 ? 'try' : 'tries'} against the light` : ', every time'}.`); leave(s, r, true); flow.complete(); return; }
                    }
                    // sent back: the walker is walked to the kerb at walking pace, still facing the road (no snap, no
                    // turn of the view), then handed back
                    if (sendBack) { sendBack.t += dt; const dx = sendBack.to.x - pos.x, dz = sendBack.to.z - pos.z, dist = Math.hypot(dx, dz);
                        if (dist < .7 || sendBack.t > 9) stopAuto(s); else { const h = s.ctl.heading, fx = -Math.sin(h), fz = -Math.cos(h); s.ctl.auto = { fwd: (dx * fx + dz * fz) / dist, side: (dz * fx - dx * fz) / dist, arcCrossing: true }; } }
                    const stage = stages[st.stage], q = onStage(stage, pos.x, pos.z), atKerb = st.status === 'crossing' || (q.u > -.22 && q.u < .2 && q.lat < 7);
                    advice = signalAdvice(st, stages, plan, clock, { rate }); setHud(advice, st); placeMarks(s, st, advice);
                    // the guiding path: to the mark at the kerb, and over every stage to the island once it is time to walk
                    const go = st.status === 'crossing' || (advice.key === 'go' && atKerb), key = `${st.stage}|${st.status}|${go}`;
                    if (key !== goalKey || !s.activityGoal) { goalKey = key; const snap = { stage: st.stage, status: st.status };
                        s.activityGoal = { arcCrossing: true, x: island.x, z: island.z, radius: 1.2, floorY: top(island.x, island.z), label: 'The island of the Arc', short: 'The island',
                            colour: go ? '#34d399' : '#fbbf24', flow: go ? 1.4 : 1, route: (p) => crossingRoute(pts, stages, snap, p, go ? undefined : stage.s0) }; }
                    r.progress.value = (st.stage + (st.status === 'crossing' ? Math.max(0, Math.min(1, q.u)) : 0)) / stages.length;
                    const line = coach(advice, st, atKerb); if (r.status.textContent !== line) r.status.textContent = line;
                    const far = distPolyline(pos.x, pos.z, pts).d; if (far > 45) { s.ui.toast('🚦 The crossing is behind you', 'Come back to the footway by the park to try again.'); flow.cancel('left'); }
                },
                cancel() { leave(s, run); },
                complete() { },
            });
        },
    };
    ctx.onUpdate((dt, s) => {
        rate = s.nightK > .5 ? NIGHT_RATE : 1; clock += dt * rate; // (at night the phases turn over faster: shorter waits)
        stepLocals(Math.min(.1, dt), s.ctl?.active !== false ? s.position : null); voice.update(dt, s);
        // not in the activity: stepping off against the signal still gets the horn
        if (!walk && s.ctl?.active !== false && clock - lastHorn > 7) { const pos = s.position;
            for (let i = 0; i < stages.length; i++) { const q = onStage(stages[i], pos.x, pos.z); if (q.u > .12 && q.u < .88 && q.lat < 6 && plan.phase(i, clock).state === 'wait') { lastHorn = clock; const car = horn(s); if (car) voice.say(s, DRIVER, { x: car.x, y: Y(car.x, car.z) + 1.7, z: car.z }, CROSSING_LINES.driver, { now: true }); break; } } }
    });
    (ctx.extras.sceneCleanups ||= []).push(() => { hideHud(); locals.dispose(); locals.group.removeFromParent(); });
    const at = alongPolyline(pts, Math.max(0, stages[0].s0 - 1.6));
    ctx.interactables.push({ kind: 'activity', x: at.x, z: at.z, y: floor, r: 2.8, source: way.id, label: (s) => (s?.tour && s.tour.state !== 'done' ? 'Cross to the Arc with your guide' : 'Cross to the Arc with the locals'), tourActivityIds: ['arcul-crossing'], cond: () => !walk, use: (s) => api.start(s) });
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

/** near targets interleaved with the far ones (far context: Casa Presei Libere, Lacul Herăstrău, the tallest named tower) */
export function withFarTargets(near, far, from) {
    if (!far) return near; const out = [], add = (name, source, x, y, z, r) => out.push({ name, source, x, y, z, r, far: true, compass: compassPoint(from, { x, z }) });
    const cp = far.casaPresei; if (cp) add('Casa Presei Libere', 'r15922160', cp.x, cp.y + 55, cp.z, 75);
    const lake = far.area(/^Lacul Herăstrău$/); if (lake) { const q = lake.p.filter(([x, z]) => Math.hypot(x - from.x, z - from.z) < 1500), n = q.length; if (n > 2) add(lake.n, lake.id, q.reduce((a, c) => a + c[0] / n, 0), far.y ?? 0, q.reduce((a, c) => a + c[1] / n, 0), 110); }
    const tower = [...far.named].filter((t) => t.h > 80).sort((a, b) => b.h - a.h)[0]; if (tower) add(tower.name, tower.id, tower.x, (tower.y ?? (far.y ?? 0) + tower.h) - tower.h * .3, tower.z, 30);
    const mix = []; for (let i = 0; i < Math.max(near.length, out.length); i++) { if (near[i]) mix.push(near[i]); if (out[i]) mix.push(out[i]); }
    return mix;
}

function arcTerrace(ctx, { floor, arch, local, blocked }) {
    const flow = activityFlow(ctx), g = ctx.ground;
    // the attendant by the eastern pier, inside the passage if it is free, else at the south face (position estimated)
    const spots = [local(4.3, 0), local(-4.3, 0), local(9.5, 8.2), local(-9.5, 8.2)], stand = spots.find((p) => !blocked(p.x, p.z, .45)) || spots[2];
    const visitor = (() => { const dx = stand.x - arch.x, dz = stand.z - arch.z, l = Math.hypot(dx, dz) || 1; const cands = [{ x: stand.x, z: stand.z + 1.5 }, { x: stand.x, z: stand.z - 1.5 }, { x: stand.x + dx / l * 1.5, z: stand.z + dz / l * 1.5 }]; return cands.find((p) => !blocked(p.x, p.z, .4)) || cands[0]; })();
    const cast = castPeople(ctx, [{ x: stand.x, y: floor, z: stand.z, yaw: yawToward(stand, visitor), pose: 'stand', dress: { top: '#27364a', bottom: '#20242b', skin: '#d6ab8a', hair: '#5a5a5a', acc: '#c9a227' } }], { name: 'arc-terrace-attendant-fictional' });
    const voice = createVoice(), ATT = {}, mouth = cast.mouth(0);
    const eye = { x: arch.x - 2.5, y: floor + 27 + 1.65, z: arch.z - 3.5 }; // (north-west of the mapped flagpole, which stands mid-roof)
    // what the round asks for: the named places of the visit's own data, then what the far context maps beyond it
    const targets = withFarTargets(terraceTargets(ctx.data, eye, (x, z) => g.heightAt(x, z)), ctx.extras.farContext, eye);
    // The orientation table on the roof, a step from where the visitor stands towards the middle of the roof (a prop
    // of the game: no such table is documented on the real terrace): a disc with north up as the city lies, a ray to
    // each place the round can ask for and its name.
    const table = (() => { const dx = arch.x - eye.x, dz = arch.z - eye.z, l = Math.hypot(dx, dz) || 1; return { x: eye.x + dx / l * 1.3, y: floor + 27, z: eye.z + dz / l * 1.3 }; })();
    { const c = canvas(1024, 1024), k = c.getContext('2d'), short = (n) => n.replace(/ \(.*\)$/, '').replace('Parcul Regele Mihai I Al României', 'Parcul Herăstrău').replace('Muzeul Național al Satului Dimitrie Gusti', 'Muzeul Satului');
        k.fillStyle = '#8a6f43'; k.beginPath(); k.arc(512, 512, 512, 0, 7); k.fill(); k.fillStyle = '#c9b182'; k.beginPath(); k.arc(512, 512, 486, 0, 7); k.fill();
        k.strokeStyle = '#3b2d18'; k.fillStyle = '#2a2012'; k.lineWidth = 5; k.beginPath(); k.arc(512, 512, 470, 0, 7); k.stroke(); k.textAlign = 'center'; k.textBaseline = 'middle';
        ['N', 'E', 'S', 'V'].forEach((n, i) => { const a = i * Math.PI / 2; k.font = '700 58px Georgia,serif'; k.fillText(n, 512 + Math.sin(a) * 425, 512 - Math.cos(a) * 425); });
        // (places on almost one bearing: their names sit at different distances along their rays)
        const rays = targets.map((t) => ({ t, a: Math.atan2(t.x - table.x, -(t.z - table.z)) })).sort((p, q) => p.a - q.a);
        for (const [i, { t, a }] of rays.entries()) { const flip = Math.sin(a) < 0, at = [150, 290, 220][i % 3];
            k.lineWidth = 6; k.beginPath(); k.moveTo(512 + Math.sin(a) * 60, 512 - Math.cos(a) * 60); k.lineTo(512 + Math.sin(a) * 385, 512 - Math.cos(a) * 385); k.stroke();
            k.beginPath(); k.arc(512 + Math.sin(a) * 385, 512 - Math.cos(a) * 385, 11, 0, 7); k.fill();
            k.save(); k.translate(512 + Math.sin(a) * at, 512 - Math.cos(a) * at); k.rotate(a - Math.PI / 2 + (flip ? Math.PI : 0)); k.font = '600 26px Georgia,serif'; k.fillText(short(t.name), 0, -20); k.restore(); }
        k.beginPath(); k.arc(512, 512, 26, 0, 7); k.fill();
        const top = new THREE.Mesh(new THREE.CircleGeometry(.62, 40), new THREE.MeshLambertMaterial({ map: canvasTexture(c) })); top.rotation.x = -Math.PI / 2; top.position.set(table.x, table.y + .93, table.z); top.name = 'arc-orientation-table';
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(.62, .3, .93, 20, 1, true), new THREE.MeshLambertMaterial({ color: '#b9ad94' })); foot.position.set(table.x, table.y + .465, table.z); foot.name = 'arc-orientation-table-foot';
        ctx.add(top); ctx.add(foot); }
    // The glass: a round view with a cross, the name of what is in it, a compass tape along the top (the target's
    // bearing marked on it, or an arrow with the degrees when it is off the tape), an arrow from the middle towards
    // the target that closes in as the aim does, and a dotted ring on the target for a player who stays lost.
    // Everything is white on dark with a shape of its own: nothing is told by colour alone.
    let mask = null; const R = 'min(34vw,34vh)', SPAN = Math.PI / 2, POINT = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const showMask = (on) => { if (on && !mask) { mask = document.createElement('div'); mask.className = 'arc-binoculars';
            mask.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:3;background:radial-gradient(circle at 50% 50%,transparent 0,transparent ${R},rgba(0,0,0,.93) calc(${R} + 6px))`;
            // (held upright the panel of the activity covers the top of the glass: the tape goes under the glass)
            mask.innerHTML = `<style>@keyframes arc-bino-pulse{50%{opacity:.45}}.arc-binoculars [data-arrow].big svg{animation:arc-bino-pulse .9s infinite}@media (orientation:portrait){.arc-binoculars [data-tape]{top:calc(50% + ${R} + 12px)!important}}</style>`
                + `<div data-tape style="position:absolute;left:50%;top:calc(50% - ${R} * .78);width:calc(${R} * 1.2);height:26px;transform:translateX(-50%);overflow:hidden;border-bottom:2px solid #fffd;color:#fff;font:700 12px system-ui;text-shadow:0 0 3px #000,0 1px 2px #000">`
                + POINT.map((n) => `<span data-p style="position:absolute;top:2px;transform:translateX(-50%)">${n}</span>`).join('') + '<span data-mark style="position:absolute;top:9px;transform:translateX(-50%);font-size:15px">▼</span><span data-off style="position:absolute;top:8px;font-size:12px;white-space:nowrap;background:#000a;border-radius:6px;padding:0 5px"></span></div>'
                + '<div data-ring style="position:absolute;left:50%;top:50%;box-sizing:border-box;border:3px dashed #fff;border-radius:50%;box-shadow:0 0 0 2px #000a,inset 0 0 0 2px #000a;display:none"></div>'
                + '<div data-arrow style="position:absolute;left:50%;top:50%;width:0;height:0;display:none"><svg viewBox="-20 -20 40 40" style="position:absolute;left:-20px;top:-20px;width:40px;height:40px;overflow:visible"><path d="M0 -17 L13 6 L4 3 L4 16 L-4 16 L-4 3 L-13 6 Z" fill="#fff" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/></svg></div>'
                + '<i style="position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border:2px solid #fff9;border-radius:50%;box-sizing:border-box"></i>'
                + `<b style="position:absolute;left:0;right:0;top:calc(50% + ${R} - 46px);text-align:center;color:#fff;font:600 15px system-ui;text-shadow:0 1px 3px #000"></b>`;
            document.body.append(mask); } else if (!on && mask) { mask.remove(); mask = null; } };
    /** draws the guidance for the aim: G = aimGuide(...) of the target (null: none asked), level = the hint's step */
    const drawGlass = (yaw, G, level, fov) => { if (!mask) return null;
        const rpx = Math.min(innerWidth, innerHeight) * .34, ppr = innerHeight / 2 / Math.tan(fov * Math.PI / 360), tape = mask.querySelector('[data-tape]');
        // (a point name is hidden near the ends of the tape, where it would be cut in half)
        tape.querySelectorAll('[data-p]').forEach((el, i) => { const v = tapeAt(yaw, -i * Math.PI / 4, SPAN); el.style.display = Math.abs(v) > .9 ? 'none' : ''; el.style.left = (50 + v * 50) + '%'; });
        const mark = tape.querySelector('[data-mark]'), off = tape.querySelector('[data-off]'), arrow = mask.querySelector('[data-arrow]'), ring = mask.querySelector('[data-ring]');
        if (!G) { mark.style.display = off.style.display = arrow.style.display = ring.style.display = 'none'; return { arrow: false, ring: false, mark: false }; }
        const v = -G.turn / (SPAN / 2), on = Math.abs(v) <= 1, deg = Math.round(Math.abs(G.turn) * 180 / Math.PI);
        mark.style.display = on ? '' : 'none'; mark.style.left = (50 + v * 50) + '%';
        off.style.display = on ? 'none' : ''; off.textContent = G.turn > 0 ? `◀ ${deg}°` : `${deg}° ▶`; off.style.left = G.turn > 0 ? '0' : 'auto'; off.style.right = G.turn > 0 ? 'auto' : '0';
        // the arrow: on the rim while the target is out of the glass, then just short of it; none once it is in the middle
        const sx = -G.turn * ppr, sy = -G.tilt * ppr, d = Math.hypot(sx, sy) || 1, show = !G.inside && d > 46, big = level >= 1, rad = Math.min(rpx - (big ? 40 : 30), Math.max(40, d - 34));
        arrow.style.display = show ? '' : 'none'; arrow.classList.toggle('big', big);
        arrow.style.transform = `translate(${sx / d * rad}px,${sy / d * rad}px) rotate(${Math.atan2(sx, -sy)}rad) scale(${big ? 1.7 : 1})`;
        const ringOn = level >= 2 && d < rpx - 10, rr = Math.max(30, Math.min(rpx * .6, G.allow * ppr));
        ring.style.display = ringOn ? '' : 'none'; ring.style.width = ring.style.height = rr * 2 + 'px'; ring.style.margin = `${sy - rr}px 0 0 ${sx - rr}px`;
        return { arrow: show, big, ring: ringOn, mark: on, off: on ? '' : off.textContent, rad };
    };
    let dark = null;
    const showDark = (k) => { if (k > 0 && !dark) { dark = document.createElement('div'); dark.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;background:#0b0a09'; document.body.append(dark); } if (dark) { dark.style.opacity = String(k); if (k <= 0) { dark.remove(); dark = null; } } };
    let ride = null, round = 0;
    const fov0 = { v: null };
    const setFov = (s, v) => { if (fov0.v == null) fov0.v = s.camera.fov; if (s.camera.fov !== v) { s.camera.fov = v; s.camera.updateProjectionMatrix(); } };
    const end = (s) => { if (!ride) return; const back = ride.back; ride = null; showMask(false); showDark(0); if (fov0.v != null) { setFov(s, fov0.v); fov0.v = null; } s.ctl.active = true; s.ctl.teleport(back.x, back.z, back.heading); s.ctl.place?.(); };
    const newRound = () => { const n = targets.length, order = targets.map((_, i) => (i + round * 3) % n); round++; return createSpotting(eye, targets, { order, ask: Math.min(3, n), time: 75 }); };
    const hint = createHint();
    // the attendant names the place and the way to it from where the glass looks now, in plain words
    const way = (t) => { const G = aimGuide({ yaw: ride.yaw, pitch: ride.pitch }, eye, t), en = `to the ${t.compass}, ${G.words}`; return { name: t.name, en, ro: `spre ${RO_WAY[t.compass]}, ${RO_WAY[G.words]}` }; };
    const ask = (s, now = true) => { const t = ride.game.current; hint.reset(); ride.hinted = 0; if (t) voice.say(s, ATT, ride.mouth, fill(TERRACE_LINES.find, way(t)), now ? { now: true } : undefined); };
    const api = {
        targets, eye, table: { estimate: true, ...table }, attendant: { fictional: true, ...stand }, visitor,
        active: () => !!ride,
        debug: () => ride && { glass: ride.glass || null, hint: { level: ride.level || 0, lost: +hint.lost.toFixed(1), trend: hint.trend }, phase: ride.phase, climb: ride.climb, yaw: ride.yaw, pitch: ride.pitch, game: ride.game && { ...ride.game.state, seen: ride.game.state.seen?.name || null, found: ride.game.state.found.map((t) => t.name), current: ride.game.current?.name || null, want: ride.game.current && aimAt(eye, ride.game.current), guide: ride.game.current && aimGuide({ yaw: ride.yaw, pitch: ride.pitch }, eye, ride.game.current) } },
        /** dev / checks: turn the view on the terrace (not while climbing) */
        look(yaw, pitch) { if (ride && ride.phase !== 'climb') { ride.yaw = yaw; ride.pitch = pitch; } },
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
                    // look: mouse / touch drag, or the keys. Through the binoculars the glass turns fast far from the
                    // place asked for and slowly near it (half a turn takes about 3 s by keys or stick)
                    const zoom = ride.phase === 'spot', lk = inp.takeLook?.() || { dx: 0, dy: 0 };
                    if (zoom) { const cur0 = ride.game.current, G0 = cur0 && aimGuide({ yaw: ride.yaw, pitch: ride.pitch }, eye, cur0), pace = G0 ? Math.max(.16, Math.min(1, (G0.error - G0.allow * .5) * 1.5)) : 1, drag = .0005 + .0017 * pace;
                        ride.yaw += -lk.dx * drag + steer * -1.3 * pace * dt; ride.pitch = Math.max(-1.1, Math.min(.6, ride.pitch + -lk.dy * drag + thr * .6 * Math.max(.25, pace) * dt)); }
                    else { ride.yaw += -lk.dx * .0024 + steer * -1.1 * dt; ride.pitch = Math.max(-1.1, Math.min(.6, ride.pitch + -lk.dy * .0024 + thr * .8 * dt)); }
                    setFov(s, zoom ? 13 : fov0.v ?? s.camera.fov);
                    s.ctl.rig.position.set(eye.x, eye.y, eye.z); s.ctl.rig.rotation.set(ride.pitch, ride.yaw, 0, 'YXZ'); s.ctl.x = eye.x; s.ctl.z = eye.z;
                    if (ride.phase === 'top') r.status.textContent = 'On the terrace of the Arc, 27 m up. The table at your feet shows what lies where; look around, then raise the binoculars.';
                    if (ride.phase !== 'spot') return;
                    const gm = ride.game, st = gm.state, events = gm.step(dt, { yaw: ride.yaw, pitch: ride.pitch }), cur = gm.current;
                    if (mask) mask.lastChild.textContent = st.seen ? st.seen.name : '';
                    r.progress.value = st.left / 75;
                    if (cur) { const G = aimGuide({ yaw: ride.yaw, pitch: ride.pitch }, eye, cur), level = hint.step(dt, G.error); ride.level = level; ride.glass = drawGlass(ride.yaw, G, level, 13);
                        if (level > (ride.hinted || 0)) { ride.hinted = level; s.sound?.play?.('chime', .05); voice.say(s, ATT, ride.mouth, level === 1 ? TERRACE_LINES.lost : TERRACE_LINES.ring, { now: true }); }
                        r.status.textContent = `${st.index + 1} of ${gm.list.length} · ${Math.ceil(st.left)} s · ${cur.name}: ${SHORT[cur.compass]}, ${G.inside ? 'hold it there' : G.words}${G.inside || !hint.trend ? '' : ' · ' + hint.trend}${G.inside || G.heat === 'far' ? '' : ' · ' + G.heat}`; }
                    else ride.glass = drawGlass(ride.yaw, null, 0, 13);
                    for (const ev of events) {
                        if (ev === 'found' && gm.current) { s.sound?.play?.('chime', .12); voice.say(s, ATT, ride.mouth, TERRACE_LINES.found[st.index % 2], { now: true }); ask(s, false); }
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
