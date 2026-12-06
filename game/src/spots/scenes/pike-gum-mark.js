// Leave your mark on the Gum Wall (Post Alley, OSM n2443738130): a heart or an initial in eight pieces of gum. Visitors
// arrange their pieces into small works of art and declarations of love (Wikipedia, "Gum Wall"; sources in
// game/research/activities.md). Aim at the brick and press E: a faint chalk guide of the chosen shape appears on the wall
// in front of you (a game aid, not a marking on the real wall); each piece that lands on an open guide point fills it,
// any other piece sticks where it lands as a stray. Eight on the guide complete the mark. Pieces stay for the session.
// Shapes and the hit test: ../gum-mark.js.
import * as THREE from '../../../vendor/three.module.min.js';
import { activityFlow } from '../participation.js';
import { MARK_PIECES, MARK_LETTERS, markOffsets, markHit } from '../gum-mark.js';

const MAX = 300, COLOURS = ['#ff4f9a', '#4fc3f7', '#aed581', '#fff176', '#ffffff', '#ba68c8'];

export function addGumMark(ctx, { gumWalls, at, seaActivity }) {
    const flow = activityFlow(ctx);
    const blobs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.4 }), MAX);
    blobs.count = 0; blobs.frustumCulled = false; blobs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); blobs.name = 'gum-pieces'; ctx.add(blobs);
    // the chalk guide: eight thin rings on the wall plane
    const guide = new THREE.Group(); guide.name = 'virtual-gum-guide'; guide.visible = false; guide.userData.noFloor = true; ctx.add(guide);
    const ringGeo = new THREE.RingGeometry(.026, .036, 20), ringMat = new THREE.MeshBasicMaterial({ color: '#fdfbf2', transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide });
    const rings = Array.from({ length: MARK_PIECES }, () => { const m = new THREE.Mesh(ringGeo, ringMat); m.renderOrder = 4; guide.add(m); return m; });
    const ray = new THREE.Raycaster(), m4 = new THREE.Matrix4(), col = new THREE.Color(), Z = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0);
    let stuck = 0;
    const stick = (point, normal, colour, size = 1) => {
        m4.compose(point.clone().addScaledVector(normal, 0.006), new THREE.Quaternion().setFromUnitVectors(Z, normal), new THREE.Vector3((1 + Math.random() * 0.6) * size, (0.8 + Math.random() * 0.5) * size, 0.45 * size));
        const i = blobs.count < MAX ? blobs.count++ : stuck % MAX; // a full wall: the oldest piece gives way
        blobs.setMatrixAt(i, m4); blobs.setColorAt(i, col.set(colour)); blobs.instanceMatrix.needsUpdate = true; blobs.instanceColor.needsUpdate = true; stuck++;
    };
    const aim = (s) => { ray.setFromCamera(new THREE.Vector2(0, 0), s.camera); ray.far = 3.5; const hit = ray.intersectObjects(gumWalls, false)[0]; if (!hit) return null;
        const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld); n.y = 0; n.normalize(); return { point: hit.point, n }; };
    const shapeName = (k) => (k === 'heart' ? 'a heart' : `the letter ${k}`);

    function begin(s) {
        const first = aim(s);
        if (!first) { s.ui.toast('🫧 Get closer', 'Walk up to the wall and aim at the brick.'); return; }
        // the guide's frame on the wall: centred where you aim, at chest height, upright, facing you
        const eye = s.camera.getWorldPosition(new THREE.Vector3()), right = new THREE.Vector3(first.n.z, 0, -first.n.x), centre = first.point.clone(); centre.y = eye.y - .12;
        guide.position.copy(centre).addScaledVector(first.n, .012); guide.quaternion.setFromUnitVectors(Z, first.n);
        let shape = 'heart', letter = 0, offsets = [], filled = [], extra = [];
        const set = (r, k) => { shape = k; offsets = markOffsets(k); filled = offsets.map(() => false);
            offsets.forEach(([a, b], i) => { rings[i].position.set(a, b, 0); rings[i].visible = true; });
            // (the guide group's +x is the visitor's right: its z axis is the wall normal, y is up)
            r.status.textContent = `Chalk guide: ${shapeName(k)}. Put a piece on each of the ${MARK_PIECES} rings.`; r.progress.value = 0; };
        flow.begin(s, {
            title: '🫧 Gum Wall · leave your mark', action: 'Stick a piece (E)',
            help: 'Everybody leaves something here: a heart, or your initial, in eight pieces of gum. Aim the crosshair at a chalk ring and stick a piece (the button, or E). Pick the shape with the buttons (or 1 for the heart, 2 for the next letter). Pieces that miss the rings still stick.',
            key(e, r) {
                if (e.type !== 'keydown' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return false;
                if (e.code === 'Digit1' || e.code === 'Numpad1') { r.heart.click(); return true; }
                if (e.code === 'Digit2' || e.code === 'Numpad2') { r.next.click(); return true; }
                return false;
            },
            started(_s, r) {
                r.progress.max = MARK_PIECES; guide.visible = true; s.ui.crosshair(true);
                r.heart = document.createElement('button'); r.heart.type = 'button'; r.heart.textContent = '♥ Heart'; r.heart.dataset.shape = 'heart'; r.heart.onclick = () => set(r, 'heart');
                r.next = document.createElement('button'); r.next.type = 'button'; r.next.dataset.shape = 'letter'; r.next.textContent = `Initial: ${MARK_LETTERS[letter]} ▸`;
                r.next.onclick = () => { if (shape !== 'heart') letter = (letter + 1) % MARK_LETTERS.length; r.next.textContent = `Initial: ${MARK_LETTERS[letter]} ▸`; set(r, MARK_LETTERS[letter]); };
                r.button.after(r.heart, r.next); extra = [r.heart, r.next];
                set(r, 'heart');
            },
            actioned(_s, r) {
                const hit = aim(s);
                if (!hit) { r.status.textContent = 'That is not the wall. Aim at the brick.'; return; }
                const d = hit.point.clone().sub(centre), i = Math.abs(d.dot(first.n)) < .25 ? markHit(offsets, filled, d.dot(right), d.dot(UP)) : -1;
                s.sound.play('splat'); s.progress.gum = (s.progress.gum || 0) + 1;
                if (i < 0) { stick(hit.point, hit.n, COLOURS[stuck % COLOURS.length]); r.status.textContent = `A stray piece: it joins about 180 pieces per brick, but not your ${shape === 'heart' ? 'heart' : 'letter'}. ${filled.filter(Boolean).length}/${MARK_PIECES} on the guide.`; return; }
                filled[i] = true; rings[i].visible = false;
                stick(centre.clone().addScaledVector(right, offsets[i][0]).addScaledVector(UP, offsets[i][1]), first.n, shape === 'heart' ? '#ff3f8f' : '#f4f9ff', 2.4); // one fresh colour and bigger pieces: the mark has to read against a wall of gum
                const n = filled.filter(Boolean).length; r.progress.value = n; r.status.textContent = `${n}/${MARK_PIECES} · ${n === MARK_PIECES - 1 ? 'one more' : 'keep going'}`;
                if (n === MARK_PIECES) flow.complete();
            },
            update() { s.ui.crosshair(true); },
            cancel() { guide.visible = false; s.ui.crosshair(false); for (const b of extra) b.remove(); },
            complete(s2) {
                guide.visible = false; s2.ui.crosshair(false); for (const b of extra) b.remove();
                seaActivity(s2, 'lm-gum-wall', 'pike-place', '💗 Your mark is on the Gum Wall', `Eight pieces in the shape of ${shapeName(shape)}. It stays until the next steam-clean; the wall was scrubbed in 2015, 2018 and 2024, and the gum came straight back.`);
                const c = s2.spot.crowd, near = c?.peds.filter((p) => !p.hidden && Math.abs((p.y ?? 0) - s2.position.y) < 2).sort((a, b) => Math.hypot(a.x - centre.x, a.z - centre.z) - Math.hypot(b.x - centre.x, b.z - centre.z))[0];
                if (near && Math.hypot(near.x - centre.x, near.z - centre.z) < 9) s2.ui.bubbles?.say(c._headRef(near), 'Ew. I love it.', '', 'friendly');
            },
        });
    }
    const it = { kind: 'gum', aim: true, x: at.x, z: at.z, r: 13, source: 'n2443738130', activity: 'gum-wall', tourActivityIds: ['gum-wall'], label: 'Stick your mark on the Gum Wall', cond: () => !flow.active, use: (s) => begin(s) };
    ctx.interactables.push(it);
    ctx.extras.gumMark = { get pieces() { return blobs.count; }, get guide() { return guide.visible ? { position: guide.position.toArray(), rings: rings.map((m) => ({ visible: m.visible, world: m.getWorldPosition(new THREE.Vector3()).toArray() })) } : null; }, interactable: it };
    return it;
}
