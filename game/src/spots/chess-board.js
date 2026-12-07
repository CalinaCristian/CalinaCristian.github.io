// The chess set on the table at La Șahiști (Cișmigiu): a wooden board with a lettered frame laid on the concrete
// table, Staunton pieces, the markers of a move (cursor, selected piece, legal targets, captures, last move, check),
// the seated view that frames the board clear of the activity panel, and the square under a click or a tap.
// Squares are numbered as in chess-rules.js (a1 = 0, h8 = 63). The board draws what it is given; the rules and the
// flow of an activity live with the caller (chess-puzzle.js).
//
//   chessBoard(ctx, { x, y, z, lamp? }) (x, z: the table; y: its top; lamp: { x, z } a lantern post beside it)
//     → { root, at(i), draw(pieces, marks), fit(s, panel), pick(s, cx, cy, pieces), screenOf(s, i), setOrientation(whiteNear) }
import * as THREE from '../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture } from './kit.js';

export const SQ = 0.09;
const R = SQ * 0.33, FRAME = 0.034, HALF = 4 * SQ + FRAME, THICK = 0.012;
const KIND = { P: 'pawn', R: 'rook', N: 'knight', B: 'bishop', Q: 'queen', K: 'king' };
/** piece heights in metres (the tap test and the view fit use them) */
const HEIGHT = { pawn: 2.4 * R, rook: 2.85 * R, knight: 3.3 * R, bishop: 3.8 * R, queen: 3.8 * R, king: 4.6 * R };
/** how tall a piece is ('K', 'p', …), m */
export const pieceHeight = (p) => HEIGHT[KIND[p.toUpperCase()]];
export const BOARD_COLORS = { light: '#e3c995', dark: '#94603c', frame: '#4b3223', label: '#f1e3bf', white: '#efe6d0', black: '#231f1d' };

const BASE = [[0, 0], [1, 0], [1, 0.14], [0.88, 0.22], [0.92, 0.34], [0.7, 0.46]];
const PROFILE = {
    pawn: [[0.42, 0.75], [0.3, 1.25], [0.54, 1.36], [0.54, 1.44], [0.28, 1.5], [0, 1.6]],
    rook: [[0.6, 0.7], [0.52, 1.9], [0.8, 2.1], [0.8, 2.45], [0.5, 2.45], [0.5, 2.3], [0, 2.3]],
    knight: [[0.66, 0.62], [0.6, 0.8], [0, 0.8]],
    bishop: [[0.5, 0.72], [0.3, 1.9], [0.62, 2.02], [0.62, 2.12], [0.34, 2.2], [0.52, 2.55], [0.5, 2.9], [0.32, 3.3], [0.12, 3.52], [0, 3.54]],
    queen: [[0.55, 0.72], [0.32, 2.3], [0.66, 2.42], [0.66, 2.52], [0.36, 2.62], [0.4, 2.8], [0.72, 3.35], [0.52, 3.35], [0.3, 3.2], [0, 3.2]],
    king: [[0.58, 0.72], [0.34, 2.5], [0.7, 2.62], [0.7, 2.72], [0.4, 2.82], [0.44, 3.0], [0.72, 3.55], [0.72, 3.68], [0.4, 3.8], [0, 3.82]],
};
// the knight's head in profile (forward, up), in base radii: chest, throat, muzzle, forehead, ear, mane
const HORSE = [[-0.62, 0.7], [0.66, 0.7], [0.72, 1.15], [0.5, 1.55], [0.36, 1.84], [1.0, 1.62], [1.24, 1.8], [1.22, 2.12], [0.8, 2.56], [0.56, 2.86], [0.5, 3.34], [0.2, 3.0], [-0.1, 2.95], [-0.5, 2.6], [-0.78, 2.0], [-0.8, 1.3]];

/** one white geometry per kind (coloured per instance); every piece is drawn as the seated player sees it in a diagram: the knight faces left */
function pieceGeometry(kind) {
    const b = new GeoBatch(), W = '#ffffff', add = (g, m = null, c = W) => { b.add(g, 'paint', m, c); g.dispose(); };
    add(new THREE.LatheGeometry([...BASE, ...PROFILE[kind]].map(([r, y]) => new THREE.Vector2(r * R, y * R)), 20));
    const box = (x, y, z, w, h, d, ry = 0, rx = 0, c = W) => b.box(x * R, y * R, z * R, w * R, h * R, d * R, c, 'paint', ry, rx);
    const ball = (x, y, z, r, ry = r) => b.sphere(x * R, y * R, z * R, r * R, ry * R, r * R, W, 'paint', 10, 7);
    if (kind === 'pawn') ball(0, 1.92, 0, 0.47);
    else if (kind === 'rook') for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; box(Math.cos(a) * 0.65, 2.42, Math.sin(a) * 0.65, 0.3, 0.42, 0.34, -a); }
    else if (kind === 'knight') {
        const s = new THREE.Shape(); HORSE.forEach(([u, v], i) => (i ? s.lineTo(u * R, v * R) : s.moveTo(u * R, v * R)));
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.46 * R, bevelEnabled: true, bevelSize: 0.08 * R, bevelThickness: 0.08 * R, bevelSegments: 1, steps: 1 });
        g.translate(0, 0, -0.23 * R); g.rotateY(-Math.PI / 2); add(g); // (forward → +z: the player's left)
    } else if (kind === 'bishop') { ball(0, 3.66, 0, 0.15); b.cyl(0, 2.9 * R, 0, 0.57 * R, 0.09 * R, '#3c3c3c', 'paint', 14, 1, 0.72); } // (the mitre's cut, slanting as the player sees it)
    else if (kind === 'queen') { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ball(Math.cos(a) * 0.66, 3.42, Math.sin(a) * 0.66, 0.14); } ball(0, 3.26, 0, 0.34, 0.3); ball(0, 3.64, 0, 0.14); }
    else if (kind === 'king') { box(0, 3.78, 0, 0.2, 0.82, 0.2); box(0, 4.12, 0, 0.2, 0.2, 0.66); box(0, 4.12, 0, 0.66, 0.2, 0.2); } // (a cross from the front and from above)
    return b.build('chess-piece').children[0].geometry;
}

/** the same shape pushed out along its (position-averaged) normals: drawn back faces only, it is the piece's outline */
function hullGeometry(geo, t) {
    const P = geo.attributes.position, N = geo.attributes.normal, sum = new Map(), key = (i) => `${Math.round(P.getX(i) * 2e4)},${Math.round(P.getY(i) * 2e4)},${Math.round(P.getZ(i) * 2e4)}`;
    for (let i = 0; i < P.count; i++) { const k = key(i), s = sum.get(k) || [0, 0, 0]; s[0] += N.getX(i); s[1] += N.getY(i); s[2] += N.getZ(i); sum.set(k, s); }
    const pos = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const s = sum.get(key(i)), L = Math.hypot(...s) || 1; pos[i * 3] = P.getX(i) + s[0] / L * t; pos[i * 3 + 1] = P.getY(i) + s[1] / L * t; pos[i * 3 + 2] = P.getZ(i) + s[2] / L * t; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(geo.index); return g;
}

/** file letters and rank numbers as the seated player reads them (white near: a…h left to right, 1 nearest) */
function paintBoard(c, whiteNear) {
    const g = c.getContext('2d'), S = c.width, f = FRAME / (2 * HALF) * S, q = SQ / (2 * HALF) * S, C = BOARD_COLORS;
    g.fillStyle = C.frame; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${i % 2 ? '255,220,170' : '0,0,0'},${0.03 + (i * 37 % 10) / 250})`; g.fillRect(0, (i * 197 % S), S, 1 + i % 3); } // (grain)
    for (let r = 0; r < 8; r++) for (let col = 0; col < 8; col++) {
        const file = whiteNear ? col : 7 - col, rank = whiteNear ? 7 - r : r, dark = (file + rank) % 2 === 0, x = f + col * q, y = f + r * q;
        g.fillStyle = dark ? C.dark : C.light; g.fillRect(x, y, q + 0.5, q + 0.5);
        for (let k = 0; k < 5; k++) { const h = (file * 31 + rank * 17 + k * 13) % 23 / 23; g.fillStyle = dark ? `rgba(40,20,8,${0.05 + h * 0.07})` : `rgba(120,80,30,${0.04 + h * 0.06})`; g.fillRect(x, y + ((h * 7 + k * 0.19) % 1) * q, q, 1.5 + h * 2); }
    }
    g.strokeStyle = C.label; g.lineWidth = 3; g.strokeRect(f - 5, f - 5, 8 * q + 10, 8 * q + 10);
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 2; g.strokeRect(f - 1, f - 1, 8 * q + 2, 8 * q + 2);
    g.fillStyle = C.label; g.font = `700 ${Math.round(f * 0.8)}px Helvetica, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let k = 0; k < 8; k++) {
        const letter = 'abcdefgh'[whiteNear ? k : 7 - k], number = String(whiteNear ? 8 - k : k + 1), m = f + (k + 0.5) * q;
        g.fillText(letter, m, S - f * 0.5 + 1); g.fillText(letter, m, f * 0.5 - 1); g.fillText(number, f * 0.5 - 1, m + 2); g.fillText(number, S - f * 0.5 + 1, m + 2);
    }
}

// ---- marker pictures (128 px, one square): each differs in shape as well as colour
const MARKS = {
    shadow(g) { const d = g.createRadialGradient(64, 64, 8, 64, 64, 62); d.addColorStop(0, 'rgba(0,0,0,.62)'); d.addColorStop(0.55, 'rgba(0,0,0,.45)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); },
    last(g) { g.fillStyle = 'rgba(255,221,64,.58)'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(120,80,0,.5)'; g.lineWidth = 4; for (let k = -128; k < 128; k += 26) { g.beginPath(); g.moveTo(k, 128); g.lineTo(k + 128, 0); g.stroke(); } },
    selected(g) { g.fillStyle = 'rgba(255,170,0,.38)'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#1c1300'; g.lineWidth = 20; g.strokeRect(8, 8, 112, 112); g.strokeStyle = '#ffb81f'; g.lineWidth = 13; g.strokeRect(9, 9, 110, 110); },
    cursor(g) { for (const [w, c] of [[20, '#101010'], [11, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'square'; for (const [x, y, sx, sy] of [[12, 12, 1, 1], [116, 12, -1, 1], [12, 116, 1, -1], [116, 116, -1, -1]]) { g.beginPath(); g.moveTo(x + sx * 34, y); g.lineTo(x, y); g.lineTo(x, y + sy * 34); g.stroke(); } } },
    target(g) { g.beginPath(); g.arc(64, 64, 27, 0, 7); g.fillStyle = '#0b2545'; g.fill(); g.beginPath(); g.arc(64, 64, 22, 0, 7); g.fillStyle = '#ffffff'; g.fill(); g.beginPath(); g.arc(64, 64, 16, 0, 7); g.fillStyle = '#1f7ae0'; g.fill(); },
    capture(g) { for (const [x, y, sx, sy] of [[0, 0, 1, 1], [128, 0, -1, 1], [0, 128, 1, -1], [128, 128, -1, -1]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + sx * 50, y); g.lineTo(x, y + sy * 50); g.closePath(); g.fillStyle = '#ff5a1f'; g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + sx * 50, y); g.lineTo(x, y + sy * 50); g.stroke(); } g.strokeStyle = '#ff5a1f'; g.lineWidth = 8; g.strokeRect(4, 4, 120, 120); },
    check(g) { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 44 : 63; g[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.fillStyle = '#e11d1d'; g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.stroke(); },
};
const LAYER = ['shadow', 'last', 'check', 'selected', 'capture', 'target', 'cursor'];

export function chessBoard(ctx, { x, y, z, lamp = null }) {
    const root = new THREE.Group(); root.name = 'cismigiu-chess-board'; root.userData.noFloor = true; root.position.set(x, y, z); ctx.add(root);
    let whiteNear = true;
    /** the centre of square i on the board (local: +x toward the seat, +z the player's left) */
    const at = (i) => { const k = whiteNear ? 1 : -1; return { x: (3.5 - (i >> 3)) * SQ * k, z: (3.5 - (i & 7)) * SQ * k }; };
    // ---- the board: a slab with one painted top
    const face = canvas(1024, 1024); paintBoard(face, whiteNear);
    const faceTex = canvasTexture(face, { aniso: 16 }), slab = new GeoBatch(); slab.box(0, 0.0006, 0, 2 * HALF, THICK - 0.0012, 2 * HALF, '#3a271b', 'wood');
    root.add(slab.build('chess-board-slab', { castShadow: false }));
    { const g = new THREE.BufferGeometry(), H = HALF;
        g.setAttribute('position', new THREE.Float32BufferAttribute([H, THICK, H, H, THICK, -H, -H, THICK, -H, -H, THICK, H], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
        const top = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.62, metalness: 0 })); top.name = 'chess-board-top'; top.receiveShadow = true; root.add(top); }
    // ---- pieces (one instanced mesh per kind) and their outlines: dark round the white ones, pale round the black ones
    const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0 }); wood.name = 'chess-piece';
    const line = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false }); line.name = 'chess-piece-outline';
    const pools = {}, tint = { true: new THREE.Color(BOARD_COLORS.white), false: new THREE.Color(BOARD_COLORS.black) }, edge = { true: new THREE.Color('#2b1c10'), false: new THREE.Color('#d9c8a0'), sel: new THREE.Color('#ffb81f') };
    for (const kind of Object.values(KIND)) {
        const geo = pieceGeometry(kind), room = kind === KIND.P ? 16 : 10, im = new THREE.InstancedMesh(geo, wood, room), out = new THREE.InstancedMesh(hullGeometry(geo, 0.0021), line, room); // (a full set, and promoted pieces)
        im.name = 'chess-' + kind; out.name = 'chess-' + kind + '-outline'; out.instanceMatrix = im.instanceMatrix; out.userData.noAudit = true; out.userData.skipNormalPrepass = true;
        for (const m of [im, out]) { m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = m === im; root.add(m); }
        pools[kind] = { im, out };
    }
    // ---- markers and contact shadows: flat on the board, unlit, so they read the same at noon and at night
    const flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
    const marks = {}; LAYER.forEach((name, k) => {
        const c = canvas(128, 128); MARKS[name](c.getContext('2d'));
        const m = new THREE.InstancedMesh(flat, new THREE.MeshBasicMaterial({ map: canvasTexture(c), transparent: true, depthWrite: false, toneMapped: name === 'shadow', fog: false }), name === 'shadow' ? 34 : name === 'target' ? 30 : 8);
        m.name = 'chess-mark-' + name; m.count = 0; m.frustumCulled = false; m.userData.noAudit = true; m.renderOrder = 2 + k; m.userData.y = THICK + 0.0004 * (k + 1); root.add(m); marks[name] = m;
    });
    const mx = new THREE.Matrix4(), put = (m, list, size = SQ) => { m.count = Math.min(list.length, m.instanceMatrix.count); for (let k = 0; k < m.count; k++) { const p = list[k]; m.setMatrixAt(k, mx.makeScale(size, 1, size).setPosition(p.x, m.userData.y, p.z)); } m.instanceMatrix.needsUpdate = true; };
    /**
     * pieces: [{ p: 'K' | 'k' | …, sq, x, z (board-local), lift, gone }] · marks: { cursor, selected, targets[], captures[], last: [from, to] | null, check }
     */
    function draw(pieces, mk = {}) {
        const n = {}; for (const { im, out } of Object.values(pools)) im.count = out.count = 0;
        const blobs = [];
        for (const q of pieces) { if (q.gone) continue; const kind = KIND[q.p.toUpperCase()], { im, out } = pools[kind], k = (n[kind] = (n[kind] || 0) + 1) - 1; if (k >= im.instanceMatrix.count) continue;
            const white = q.p === q.p.toUpperCase(); im.setMatrixAt(k, mx.makeTranslation(q.x, THICK + (q.lift || 0), q.z)); im.setColorAt(k, tint[white]); out.setColorAt(k, mk.selected === q.sq && mk.selected >= 0 ? edge.sel : edge[white]); im.count = out.count = k + 1; blobs.push(q); }
        for (const { im, out } of Object.values(pools)) { im.instanceMatrix.needsUpdate = true; for (const m of [im, out]) if (m.instanceColor) m.instanceColor.needsUpdate = true; }
        put(marks.shadow, blobs, R * 3.1);
        const sq = (list) => list.filter((i) => i >= 0 && i < 64).map(at);
        put(marks.last, sq(mk.last || [])); put(marks.check, sq([mk.check ?? -1])); put(marks.selected, sq([mk.selected ?? -1])); put(marks.cursor, sq([mk.cursor ?? -1]));
        put(marks.target, sq(mk.targets || [])); put(marks.capture, sq(mk.captures || []));
    }
    function setOrientation(near) { if (near === whiteNear) return; whiteNear = near; paintBoard(face, whiteNear); faceTex.needsUpdate = true; }

    // ---- a lantern beside the tables: by night its light falls on the board
    if (lamp) {
        const b = new GeoBatch(), ly = ctx.ground?.heightAt?.(lamp.x, lamp.z) ?? y - 0.8, lx = lamp.x - x, lz = lamp.z - z, h0 = ly - y;
        b.cyl(lx, h0, lz, 0.07, 0.5, '#22262a', 'metal', 8); b.cyl(lx, h0 + 0.5, lz, 0.045, 2.75, '#22262a', 'metal', 8); b.box(lx, h0 + 3.25, lz, 0.3, 0.04, 0.3, '#22262a', 'metal'); b.cyl(lx, h0 + 3.63, lz, 0.2, 0.12, '#22262a', 'metal', 6, 0.2);
        root.add(b.build('chess-table-lantern'));
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.24), new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd9a0', emissiveIntensity: 0, roughness: 0.4 }));
        glass.material.userData.dayGlow = 0; glass.material.userData.nightGlow = 3; glass.position.set(lx, h0 + 3.46, lz); glass.name = 'chess-table-lantern-glass'; root.add(glass);
        const L = new THREE.SpotLight('#ffe2b4', 0, 9, 0.62, 0.7, 1.6); L.position.set(lx, h0 + 3.4, lz); L.target.position.set(0, 0, 0); L.castShadow = false; root.add(L, L.target);
        ctx.onNight((k) => { L.intensity = 16 * k; }); ctx.circle(lamp.x, lamp.z, 0.09, 3.6); // (the light stays in the scene by day at 0: the light count never changes)
    }

    // ---- the seated view
    const probe = new THREE.PerspectiveCamera(), v3 = new THREE.Vector3(), view = { key: '', fit: null, fov: 44 };
    const canvasOf = (s) => s.r3d?.renderer?.domElement || document.querySelector('canvas');
    /** the largest screen rectangle clear of the panel, the minimap and the other HUD corners (canvas pixels) */
    const freeRect = (s, panel) => {
        const cr = canvasOf(s).getBoundingClientRect(), W = cr.width, H = cr.height; let r = { l: 3, t: 3, r: W - 3, b: H - 3 };
        const blocks = [panel, ...(document.querySelectorAll('#spot-ui .sp-mini, #spot-ui .sp-card, .photo-open'))];
        for (const el of blocks) { const q = el?.getBoundingClientRect?.(); if (!q || !(q.width > 0 && q.height > 0)) continue;
            const o = { l: q.left - cr.left - 6, t: q.top - cr.top - 6, r: q.right - cr.left + 6, b: q.bottom - cr.top + 6 }; if (o.r <= r.l || o.l >= r.r || o.b <= r.t || o.t >= r.b) continue;
            const cuts = [{ ...r, r: o.l }, { ...r, l: o.r }, { ...r, b: o.t }, { ...r, t: o.b }], area = (c) => Math.max(0, c.r - c.l) * Math.max(0, c.b - c.t), ar = (c) => Math.min(c.r - c.l, (c.b - c.t) * 1.08); // (the board is about square on screen)
            r = cuts.reduce((best, c) => (ar(c) > ar(best) || (ar(c) === ar(best) && area(c) > area(best)) ? c : best)); }
        return { ...r, W, H };
    };
    // (what has to stay in the picture: the frame's corners, and the heads of the tallest pieces on the edge squares)
    const corners = []; for (const sz of [-1, 1]) { for (const lx of [HALF, -HALF]) corners.push(new THREE.Vector3(lx, THICK, sz * HALF)); for (const lx of [-3.5 * SQ, 0, 3.5 * SQ]) corners.push(new THREE.Vector3(lx, THICK + HEIGHT.king, sz * 3.5 * SQ)); }
    // (the board is slid sideways in the picture with a lens shift, not by moving the eye: its sides stay symmetric)
    const poseProbe = (cam, e, d, ox, adj, F) => { probe.fov = view.fov; probe.aspect = cam.aspect; probe.near = 0.05; probe.far = 50; probe.setViewOffset(F.W, F.H, ox, 0, F.W, F.H); probe.rotation.order = 'YXZ';
        probe.position.set(x + Math.cos(e) * d, y + Math.sin(e) * d, z); probe.rotation.set(-e + adj, Math.PI / 2, 0); probe.updateMatrixWorld(true); probe.matrixWorldInverse.copy(probe.matrixWorld).invert(); };
    const bounds = () => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9, ok = true; for (const c of corners) { v3.copy(c).add(root.position).project(probe); if (v3.z > 1) ok = false; x0 = Math.min(x0, v3.x); x1 = Math.max(x1, v3.x); y0 = Math.min(y0, v3.y); y1 = Math.max(y1, v3.y); } return { x0, x1, y0, y1, ok }; };
    /**
     * Where the seated player's eye goes: over the near edge, looking down steeply, the board as large as the free part
     * of the screen allows. A touch screen needs squares about a fingertip wide, so a small screen is looked at more
     * steeply (less of the board is lost to perspective). → { pos, pitch, yaw, fov, shift (lens shift in pixels of W × H), e, px (smallest square, pixels) }
     */
    function fit(s, panel) {
        const cam = s.camera, F = freeRect(s, panel), key = [F.l, F.t, F.r, F.b, F.W, F.H].map((v) => Math.round(v)).join(); if (key === view.key && view.fit) return view.fit; view.key = key;
        view.fov = cam.aspect < 0.8 ? 48 : 44; // (a long lens: the pieces at the back and at the front are seen from nearly the same angle)
        const X0 = 2 * F.l / F.W - 1, X1 = 2 * F.r / F.W - 1, Y1 = 1 - 2 * F.t / F.H, Y0 = 1 - 2 * F.b / F.H;
        const solve = (e) => {
            for (let d = 0.42; d < 3.2; d += 0.02) {
                let ox = 0, adj = 0, b = null;
                for (let it = 0; it < 3; it++) { // (shift sideways and tilt until the board's picture is centred in the free rectangle)
                    poseProbe(cam, e, d, ox, adj, F); b = bounds(); if (!b.ok) break;
                    poseProbe(cam, e, d, ox, adj + 0.03, F); const by = bounds(), sy = ((by.y0 + by.y1) - (b.y0 + b.y1)) / 2 / 0.03; if (!sy) break;
                    ox -= ((X0 + X1) / 2 - (b.x0 + b.x1) / 2) * F.W / 2; adj = Math.max(-0.5, Math.min(0.5, adj + ((Y0 + Y1) / 2 - (b.y0 + b.y1) / 2) / sy));
                }
                poseProbe(cam, e, d, ox, adj, F); b = bounds();
                if (b.ok && b.x0 >= X0 && b.x1 <= X1 && b.y0 >= Y0 && b.y1 <= Y1) {
                    const P = (i, dx, dz) => { const p = at(i); v3.set(x + p.x + dx, y + THICK, z + p.z + dz).project(probe); return [v3.x * F.W / 2, v3.y * F.H / 2]; };
                    let px = 1e9; for (const i of [56, 63, 0, 7]) { const a = P(i, 0, -SQ / 2), c = P(i, 0, SQ / 2), u = P(i, -SQ / 2, 0), w = P(i, SQ / 2, 0); px = Math.min(px, Math.hypot(a[0] - c[0], a[1] - c[1]), Math.hypot(u[0] - w[0], u[1] - w[1])); }
                    return { pos: probe.position.clone(), pitch: -e + adj, yaw: Math.PI / 2, fov: view.fov, shift: ox, W: F.W, H: F.H, e, d, px };
                }
            }
            return null;
        };
        let best = null; const cands = []; for (const e of [1.08, 1.2, 1.32]) { const c = solve(e); if (!c) continue; cands.push({ e, px: Math.round(c.px) }); if (!best || (best.px < 26 && c.px > best.px)) best = c; } // (steeper only when the squares would be too small to tell apart)
        if (best) best.cands = cands;
        view.fit = best || { pos: new THREE.Vector3(x + 0.55, y + 1.0, z), pitch: -1.05, yaw: Math.PI / 2, fov: view.fov, shift: 0, W: F.W, H: F.H, e: 1.08, d: 1.1, px: 0 };
        return view.fit;
    }
    const aim = (s) => { const cam = s.camera; s.ctl.rig?.updateMatrixWorld(true); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); return canvasOf(s).getBoundingClientRect(); };
    /** where square i is on the screen (client pixels); h: metres above the board; far: squares toward the far edge */
    function screenOf(s, i, h = 0, far = 0) { const rect = aim(s), p = at(i); v3.set(x + p.x - far * SQ, y + THICK + h, z + p.z).project(s.camera); return { x: rect.left + (v3.x + 1) / 2 * rect.width, y: rect.top + (1 - v3.y) / 2 * rect.height }; }
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), o = new THREE.Vector3(), dir = new THREE.Vector3();
    /**
     * What is under a screen position: { square: the board square on the ray (−1 off the board), piece: the square of
     * the piece the ray passes through first (−1 none) }. A tall piece is drawn over the squares behind it, so a tap on
     * its body means the piece, not the square its head covers.
     */
    function pick(s, cx, cy, pieces = []) {
        const rect = aim(s); ndc.set((cx - rect.left) / rect.width * 2 - 1, 1 - (cy - rect.top) / rect.height * 2); ray.setFromCamera(ndc, s.camera);
        o.copy(ray.ray.origin).sub(root.position); dir.copy(ray.ray.direction); let square = -1, piece = -1;
        if (dir.y < -1e-4) { const t = (THICK - o.y) / dir.y, lx = o.x + dir.x * t, lz = o.z + dir.z * t, k = whiteNear ? 1 : -1, m = SQ * 0.3;
            if (Math.abs(lx) < 4 * SQ + m && Math.abs(lz) < 4 * SQ + m) { const rank = Math.max(0, Math.min(7, Math.floor(4 - lx * k / SQ))), file = Math.max(0, Math.min(7, Math.floor(4 - lz * k / SQ))); square = file + 8 * rank; } }
        let bt = Infinity;
        for (const q of pieces) { if (q.gone) continue; const h = HEIGHT[KIND[q.p.toUpperCase()]];
            for (let j = 0; j <= 6; j++) { const py = THICK + h * j / 6, t = (q.x - o.x) * dir.x + (py - o.y) * dir.y + (q.z - o.z) * dir.z; if (t <= 0) continue;
                if (Math.hypot(o.x + dir.x * t - q.x, o.y + dir.y * t - py, o.z + dir.z * t - q.z) < R * (1.05 - 0.07 * j) && t < bt) { bt = t; piece = q.sq; } } } // (slimmer toward the head, as the pieces are)
        return { square, piece };
    }
    return { root, at, draw, fit, pick, screenOf, setOrientation, canvasOf, get whiteNear() { return whiteNear; }, top: THICK, marks, pools };
}
