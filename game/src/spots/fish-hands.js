// ============================================================================
//  The player's own two hands for the Pike Place Fish catch: forearms and open palms held out under a sheet of white
//  butcher paper (the wrapper's catch), in the look of the hand that holds the cup and the shaorma
//  (venue-activities.js: the same skin tones and cylinder fingers). Camera space: add `group` to the camera.
//  pose({ x, reach, clamp, toss, slip, t }) moves them; nothing here knows about the game.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';

const ARM = '#a87555', SKIN = '#c38d68', PAPER = '#efe4cc';
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

/** several primitives → one vertex-coloured geometry (one draw call) */
function merged(parts) {
    const pos = [], nor = [], col = [];
    for (const { geo, colour, at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } of parts) {
        const g = geo.index ? geo.toNonIndexed() : geo; _m.compose(_p.set(...at), _q.setFromEuler(_e.set(...rot)), _s.set(...scale)); g.applyMatrix4(_m); _c.set(colour);
        const P = g.attributes.position.array, N = g.attributes.normal.array;
        for (let i = 0; i < P.length; i += 3) { pos.push(P[i], P[i + 1], P[i + 2]); nor.push(N[i], N[i + 1], N[i + 2]); col.push(_c.r, _c.g, _c.b); }
        if (g !== geo) g.dispose(); geo.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return out;
}

/** one hand, palm up, fingers towards −z; s = −1 left, +1 right (the thumb is on the outside) */
function hand(s, mat) {
    const g = new THREE.Group(), mk = (geo) => { const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; return o; };
    // forearm from the wrist back, down and out to the elbow, and the palm
    const elbow = new THREE.Vector3(s * 0.1, -0.2, 0.46), wrist = new THREE.Vector3(0, -0.012, 0.05), mid = elbow.clone().add(wrist).multiplyScalar(0.5), dir = elbow.clone().sub(wrist);
    const armQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()), armE = new THREE.Euler().setFromQuaternion(armQ);
    g.add(mk(merged([
        { geo: new THREE.CylinderGeometry(0.056, 0.04, dir.length(), 10), colour: ARM, at: mid.toArray(), rot: [armE.x, armE.y, armE.z] },
        { geo: new THREE.SphereGeometry(0.06, 12, 8), colour: SKIN, scale: [0.86, 0.36, 1.08] },
        { geo: new THREE.CylinderGeometry(0.015, 0.018, 0.075, 6), colour: SKIN, at: [s * 0.062, 0.004, -0.02], rot: [-1.2, 0, -s * 0.75] }, // thumb
    ])));
    // fingers in two joints: the knuckles on the palm's front edge, then the tips
    const near = new THREE.Group(), far = new THREE.Group(), fingers = (len, r) => merged([-0.036, -0.012, 0.012, 0.036].map((x, i) => ({ geo: new THREE.CylinderGeometry(r * 0.9, r, len * (i === 0 || i === 3 ? 0.9 : 1), 6), colour: SKIN, at: [x, 0, -len * (i === 0 || i === 3 ? 0.45 : 0.5)], rot: [Math.PI / 2, 0, 0] })));
    near.position.set(0, 0, -0.056); near.add(mk(fingers(0.05, 0.0135))); far.position.set(0, 0, -0.048); far.add(mk(fingers(0.045, 0.012))); near.add(far); g.add(near);
    g.scale.setScalar(1.2);
    return { g, near, far };
}

export function createFishHands() {
    const group = new THREE.Group(); group.name = 'fish-catch-hands'; group.visible = false;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }), paperMat = new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.9, side: THREE.DoubleSide });
    const L = hand(-1, mat), R = hand(1, mat); group.add(L.g, R.g);
    // the sheet of paper lies from palm to palm, sagging between the hands; thumbs, fingers and the outer palms stay in sight
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.34, 6, 3), paperMat); sheet.frustumCulled = false; sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, 0.04, 0.02); group.add(sheet);
    { const P = sheet.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const x = Math.abs(P.getX(i)) / 0.135, y = P.getY(i) / 0.17; P.setZ(i, -0.045 * (1 - x * x) - 0.02 * y * y * (1 - x)); } sheet.geometry.computeVertexNormals(); }
    return {
        group,
        /**
         * @param x      hands' centre across the view (m, camera space)
         * @param reach  0…1 the arms stretch out and up to meet the fish
         * @param clamp  0…1 palms fold together around it, fingers curl
         * @param toss   −1 (wound back) … 0 … 1 (thrown): the throw back
         * @param slip   0…1 a slippery catch: the hands dip and grab again
         * @param t      seconds, for the idle sway
         * @param y, z   the rest position below / ahead of the eye
         */
        pose({ x = 0, reach = 0, clamp = 0, toss = 0, slip = 0, t = 0, y = -0.3, z = -0.78 }) {
            const sway = Math.sin(t * 1.7) * 0.006, dip = Math.sin(slip * Math.PI) * 0.07, back = Math.min(0, toss), fwd = Math.max(0, toss);
            group.position.set(x, y + reach * 0.07 + sway - dip + back * 0.06 + fwd * 0.14, z - reach * 0.12 - back * 0.14 - fwd * 0.26);
            group.rotation.x = -0.06 + reach * 0.05 - back * 0.35 + fwd * 0.3;
            const gap = 0.17 - clamp * 0.03, roll = 0.16 + clamp * 0.62, curl = 0.12 + clamp * 0.8;
            L.g.position.x = -gap; R.g.position.x = gap; L.g.rotation.z = -roll; R.g.rotation.z = roll; L.g.rotation.y = -0.1; R.g.rotation.y = 0.1;
            L.near.rotation.x = R.near.rotation.x = curl; L.far.rotation.x = R.far.rotation.x = curl * 0.9;
        },
        dispose() { group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); mat.dispose(); paperMat.dispose(); group.removeFromParent(); },
    };
}
