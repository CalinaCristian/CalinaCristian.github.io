import * as THREE from '../vendor/three.module.min.js';
import { addPreRenderHook, getVehicleEnvMap } from './vehicles.js';

// ============================================================================
//  CROWD — instanced pedestrians (cockpit-ui / vehicles role).
//  One merged ~2.4k-tri person (near) + a ~120-tri person (far), every part tagged with an id; per instance: pose
//  matrix (height and build), clothes / skin / hair / accessory colours, walk phase + amplitude, outfit flags. The body
//  is a set of smooth skins over human cross-sections (trunk, head, upper / lower arms and legs, hands, feet); garments
//  are the same skins recoloured and stood off the body by the outfit flags, so an outfit costs no triangles. Walk cycle
//  (hips, knees, shoulders, elbows, counter-turning trunk) in the vertex shader. Culled per render (frustum + distance)
//  in the shared Scene pre-render hook of vehicles.js, so a whole crowd = 2 draw calls (+ shadow pass for the near one).
//  Local frame: feet at y = 0, faces −z (like the vehicles), 1.75 m at scale 1.
// ============================================================================

// part ids (aPart): colour + visibility rule in the shader
const P = { SKIN: 0, TOP: 1, BOTTOM: 2, SHOES: 3, HAIR: 4, COAT: 5, HAT: 6, UMBRELLA: 7, BAG: 8, HELMET: 10, POLE: 11, SLEEVE: 12, SKIRT: 13, PHONE: 14, CAMERA: 15, FLAGPOLE: 16, FLAGCLOTH: 17, GUITAR: 18, GUITARNECK: 19, SCREEN: 20, SCARF: 23, PAINT: 24, SELFIE: 25, SELFIESCR: 26, ARM: 27, LEG: 28, THIGH: 29, PELVIS: 30, SCARFEND: 31, LONGHAIR: 32, TIEDHAIR: 33 };
// limbs (aLimb): 0 none, 1/2 left/right leg, 3/4 left/right arm, 5/6 left/right hand (+ hand-held props), 7/8 left/right
// shoe. A limb bends smoothly over the ±6-7 cm around its knee / elbow (crowdPose), so each is one skin without a seam. Joints (rest pose, arms hanging): hip (±0.09, 0.90), knee (±0.09, 0.50),
// shoulder (±0.185, 1.43), elbow (±0.19, 1.13); the hand grips at (±0.19, 0.775).
const HIP_X = 0.09, HIP_Y = 0.9, KNEE_Y = 0.5, SHOULDER_X = 0.185, SHOULDER_Y = 1.43, ELBOW_X = 0.19, ELBOW_Y = 1.13, GRIP_Y = 0.775;
export const CROWD_FLAGS = { coat: 1, umbrella: 2, hat: 4, bag: 8, worker: 16, shortSleeves: 32, phone: 64, camera: 128, flag: 256, guitar: 512, fan: 1024,
    longCoat: 2048, skirt: 4096, shorts: 8192, longHair: 16384, tiedHair: 32768, buzzCut: 65536, scarf: 131072, tights: 262144 };
/** idle poses (crowd.set(i, { pose })): shader-driven, 'walk' = the walk cycle (amp), others hold / loop on their own */
const CROWD_POSES = { walk: 0, stand: 0, sit: 1, phone: 2, photo: 3, wave: 4, point: 5, flag: 6, talk: 7, guitar: 8, umbrella: 9, cheer: 10, play: 11, sitground: 12 }; // play: seated, the right hand out over a table (a board game); sitground: on the ground / a blanket, knees up, leaning on the hands
/** hand-held props (crowd.set(i, { prop })) → flag bits */
const PROP_BITS = { phone: 64, camera: 128, flag: 256, guitar: 512 };
const PROP_MASK = 64 | 128 | 256 | 512;

class PBatch {
    constructor() { this.pos = []; this.nor = []; this.part = []; this.limb = []; this.idx = []; this.n = 0; }
    /** part may be a function of the placed vertex (x, y, z) → part id (a sleeve hem, a waistband, a hairline) */
    add(geo, m, part, limb = 0) {
        const pa = geo.attributes.position, na = geo.attributes.normal;
        const nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3();
        for (let i = 0; i < pa.count; i++) {
            v.fromBufferAttribute(pa, i).applyMatrix4(m); this.pos.push(v.x, v.y, v.z);
            this.part.push(typeof part === 'function' ? part(v.x, v.y, v.z) : part); this.limb.push(limb);
            v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); this.nor.push(v.x, v.y, v.z);
        }
        if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(geo.index.getX(i) + this.n);
        else for (let i = 0; i < pa.count; i++) this.idx.push(i + this.n);
        this.n += pa.count; return this;
    }
    build() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
        g.setAttribute('aPart', new THREE.Float32BufferAttribute(this.part, 1));
        g.setAttribute('aLimb', new THREE.Float32BufferAttribute(this.limb, 1));
        g.setIndex(this.idx); g.computeBoundingSphere();
        return g;
    }
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const TM = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
const I4 = new THREE.Matrix4();
/** tapered cylinder between y0 (radius r0) and y1 (r1), elliptical (depth factor dz) */
const taper = (r0, r1, y0, y1, seg = 8, dz = 1, open = false) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1, open); g.translate(0, (y0 + y1) / 2, 0); g.scale(1, 1, dz); return g; };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/**
 * Smooth-shaded skin over cross-sections: rings [y, rx, rz = rx, cx = 0, cz = 0] in order along +y or −y, `seg` sides each
 * (angle 0 = +x, π/2 = +z, so the front of a person, −z, is at −π/2). capA / capB: y of a closing centre vertex before the
 * first / after the last ring; a0..a1: an open arc instead of a closed ring; e < 1: squarer section (superellipse);
 * warp(p, ring, angle): move a vertex (hairlines). Vertices are shared around and along, so limbs and bodies shade round.
 */
function loft(rings, seg, { capA, capB, a0 = 0, a1 = Math.PI * 2, e = 1, warp } = {}) {
    const closed = a1 - a0 > Math.PI * 2 - 1e-6, cols = closed ? seg : seg + 1, pos = [], idx = [];
    const flip = rings[rings.length - 1][0] < rings[0][0];
    const tri = (a, b, c) => { if (flip) idx.push(a, c, b); else idx.push(a, b, c); };
    rings.forEach(([y, rx, rz = rx, cx = 0, cz = 0], r) => {
        for (let i = 0; i < cols; i++) {
            const a = a0 + (a1 - a0) * i / seg, c = Math.cos(a), s = Math.sin(a);
            const p = [cx + rx * Math.sign(c) * Math.abs(c) ** e, y, cz + rz * Math.sign(s) * Math.abs(s) ** e];
            if (warp) warp(p, r, a);
            pos.push(p[0], p[1], p[2]);
        }
    });
    const at = (r, i) => r * cols + (closed ? i % cols : i);
    for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < seg; i++) { tri(at(r, i), at(r + 1, i), at(r, i + 1)); tri(at(r, i + 1), at(r + 1, i), at(r + 1, i + 1)); }
    const cap = (r, y, first) => { const [, , , cx = 0, cz = 0] = rings[r], c = pos.length / 3; pos.push(cx, y, cz); for (let i = 0; i < seg; i++) { if (first) tri(c, at(r, i), at(r, i + 1)); else tri(c, at(r, i + 1), at(r, i)); } };
    if (capA !== undefined) cap(0, capA, true);
    if (capB !== undefined) cap(rings.length - 1, capB, false);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
}
/** where a point of the right forearm / hand ends up in an arm pose (the same joint chain as the vertex shader: props held in a posed hand are placed with it) */
function armPoint(x, y, z, pitch, roll, elbow, yaw) {
    const S = new THREE.Vector3(SHOULDER_X, SHOULDER_Y, 0), E = new THREE.Vector3(ELBOW_X, ELBOW_Y, 0);
    const Rs = new THREE.Matrix4().makeRotationZ(roll).multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(new THREE.Matrix4().makeRotationX(pitch));
    return new THREE.Vector3(x, y, z).sub(E).applyMatrix4(new THREE.Matrix4().makeRotationX(elbow)).add(E).sub(S).applyMatrix4(Rs).add(S);
}
const ARM_UMBRELLA = [0.4, 0, 2.1, 0.6], ARM_SELFIE = [1.62, 0, 0.3, 0.12]; // (pitch, roll, elbow, yaw) of the right arm, shared with the shader

let GEO = null;
function personGeometry() {
    if (GEO) return GEO;
    const b = new PBatch(), BOX = new THREE.BoxGeometry(1, 1, 1);
    // A 1.75 m adult, about 7.5 heads tall: crotch 0.80, hip joint 0.90, belt 1.00, shoulders 1.43 and 0.47 m across
    // with the arms, chin 1.52, crown 1.75; the fingertips reach mid-thigh.
    for (const s of [-1, 1]) {
        const R = s > 0, hx = s * HIP_X, ax = s * ELBOW_X;
        // shoe: one skin along the foot (heel → toe), rounded toe
        b.add(loft([[0, 0.027, 0.026, hx, 0.03], [0.03, 0.04, 0.043, hx, 0.045], [0.085, 0.044, 0.046, hx, 0.047], [0.135, 0.047, 0.037, hx, 0.038], [0.195, 0.049, 0.026, hx, 0.027], [0.245, 0.044, 0.02, hx, 0.021], [0.27, 0.029, 0.014, hx, 0.016]], 8, { capA: -0.008, capB: 0.282, e: 0.8 }),
            TM(0, 0, 0.072, 1, 1, 1, -Math.PI / 2), P.SHOES, R ? 8 : 7);
        // leg in one skin, ankle → calf → knee → thigh → hip (the shader bends it over the rings around the knee); the hem of
        // a pair of shorts is at 0.60
        b.add(loft([[0.068, 0.035, 0.037, hx, 0.004], [0.12, 0.035, 0.038, hx, 0.004], [0.26, 0.043, 0.047, hx, 0.008], [0.39, 0.051, 0.056, hx, 0.011], [0.45, 0.05, 0.054, hx, 0.006], [0.5, 0.053, 0.056, hx, 0.001], [0.55, 0.056, 0.059, hx, 0], [0.595, 0.058, 0.062, hx, 0], [0.605, 0.0585, 0.0625, hx, 0], [0.73, 0.073, 0.078, hx, 0.002], [0.85, 0.08, 0.09, hx, 0.004], [0.93, 0.078, 0.086, s * 0.086, 0.006]], 8, { capB: 0.945 }),
            I4, (x, y) => y > 0.6 ? P.THIGH : P.LEG, R ? 2 : 1);
        // arm in one skin, wrist → elbow → deltoid over the shoulder joint; a T-shirt sleeve ends at 1.28
        b.add(loft([[0.865, 0.024, 0.029, ax, -0.002], [0.95, 0.031, 0.034, ax], [1.04, 0.039, 0.041, ax], [1.09, 0.039, 0.041, ax], [1.13, 0.038, 0.04, ax], [1.17, 0.039, 0.041, ax], [1.22, 0.041, 0.044, ax], [1.27, 0.044, 0.047, s * 0.189], [1.28, 0.0445, 0.0475, s * 0.189], [1.385, 0.046, 0.052, s * 0.187], [1.43, 0.041, 0.049, s * 0.181], [1.447, 0.027, 0.034, s * 0.175]], 8, { capB: 1.455 }),
            I4, (x, y) => y > 1.275 ? P.SLEEVE : P.ARM, R ? 4 : 3);
        // hand: palm toward the thigh, fingers slightly curled forward, thumb along its front edge
        b.add(loft([[0.88, 0.02, 0.025, ax, -0.002], [0.84, 0.019, 0.038, ax, -0.006], [0.785, 0.019, 0.041, ax, -0.01], [0.74, 0.017, 0.036, ax - s * 0.004, -0.016], [0.708, 0.012, 0.024, ax - s * 0.008, -0.022]], 6, { capB: 0.696 }), I4, P.SKIN, R ? 6 : 5);
        b.add(taper(0.007, 0.01, -0.03, 0.03, 4), TM(ax - s * 0.006, 0.8, -0.05, 1, 1, 1, 0.22, 0, 0), P.SKIN, R ? 6 : 5);
    }
    // trunk in one skin: hips, waist, ribcage, shoulders sloping into the neck. Below the belt it is the trousers (or the
    // lower part of a jacket: P.PELVIS), above it the shirt; the crotch stays trousers.
    b.add(loft([[0.86, 0.13, 0.05, 0, 0.02], [0.875, 0.158, 0.076, 0, 0.014], [0.93, 0.161, 0.093, 0, 0.01], [0.995, 0.149, 0.098, 0, 0.006], [1.005, 0.149, 0.099, 0, 0.005], [1.1, 0.141, 0.096, 0, 0.002], [1.22, 0.156, 0.104, 0, -0.003], [1.33, 0.17, 0.111, 0, -0.006], [1.405, 0.176, 0.102, 0, 0], [1.45, 0.166, 0.09, 0, 0.004], [1.473, 0.112, 0.072, 0, 0.008], [1.485, 0.062, 0.058, 0, 0.01]], 12, { capA: 0.85, capB: 1.488, e: 0.86 }),
        I4, (x, y) => y < 0.87 ? P.BOTTOM : y < 1.0 ? P.PELVIS : P.TOP);
    b.add(loft([[1.44, 0.056, 0.056, 0, 0.013], [1.5, 0.05, 0.052, 0, 0.009], [1.575, 0.047, 0.05, 0, 0.002]], 8), I4, P.SKIN); // neck
    // head: chin, jaw, cheekbones, cranium in one skin (0.155 wide, 0.19 deep, 0.23 tall); the eyes, brows and mouth are
    // drawn on it by the fragment shader, the nose and ears are modelled
    b.add(loft([[1.528, 0.03, 0.032, 0, -0.04], [1.548, 0.054, 0.058, 0, -0.026], [1.578, 0.068, 0.078, 0, -0.014], [1.612, 0.074, 0.089, 0, -0.006], [1.65, 0.077, 0.095, 0, 0], [1.69, 0.0765, 0.097, 0, 0.004], [1.722, 0.067, 0.087, 0, 0.006], [1.743, 0.046, 0.06, 0, 0.006]], 12, { capA: 1.52, capB: 1.752 }), I4, P.SKIN);
    { const g = new THREE.BufferGeometry(); // nose: bridge → tip → wings
      g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.652, -0.092, 0, 1.606, -0.117, -0.015, 1.6, -0.09, 0.015, 1.6, -0.09, 0, 1.596, -0.092], 3)); g.setIndex([0, 1, 2, 0, 3, 1, 1, 4, 2, 1, 3, 4]); g.computeVertexNormals(); b.add(g, I4, P.SKIN); }
    for (const sx of [-1, 1]) b.add(new THREE.SphereGeometry(1, 5, 3), TM(sx * 0.078, 1.63, 0.01, 0.007, 0.027, 0.015, 0, 0, -sx * 0.12), P.SKIN); // ears
    // hair: a cap with a hairline (forehead and temples free, down the nape), + shoulder-length hair or a ponytail by flag
    const hairline = (p, r, a) => { const f = sstep(0.15, 0.8, -Math.sin(a)), back = sstep(0.1, 0.9, Math.sin(a)); if (r === 0) p[1] += 0.062 * f - 0.05 * back; if (r === 1) { p[1] += 0.04 * f; p[2] *= 1 - 0.05 * f; } };
    b.add(loft([[1.64, 0.0815, 0.1, 0, 0.008], [1.68, 0.083, 0.1025, 0, 0.009], [1.73, 0.072, 0.092, 0, 0.008], [1.753, 0.048, 0.063, 0, 0.007]], 12, { capB: 1.764, warp: hairline }), I4, P.HAIR);
    b.add(loft([[1.71, 0.086, 0.105, 0, 0.01], [1.62, 0.092, 0.109, 0, 0.014], [1.52, 0.1, 0.092, 0, 0.03], [1.42, 0.104, 0.078, 0, 0.046]], 8, { a0: -0.3, a1: Math.PI + 0.3 }), I4, P.LONGHAIR);
    b.add(loft([[1.71, 0.02, 0.02, 0, 0.1], [1.65, 0.03, 0.032, 0, 0.122], [1.55, 0.024, 0.026, 0, 0.128], [1.47, 0.009, 0.011, 0, 0.122]], 5, { capA: 1.72, capB: 1.46 }), I4, P.TIEDHAIR);
    // fan scarf / winter scarf around the neck, ends hanging down the front (fans); face-paint stripe (tricolour)
    b.add(loft([[1.465, 0.082, 0.08, 0, 0.01], [1.5, 0.088, 0.088, 0, 0.008], [1.537, 0.072, 0.074, 0, 0.006]], 8), I4, P.SCARF);
    for (const sx of [-1, 1]) b.add(BOX, TM(sx * 0.045, 1.33, -0.128, 0.065, 0.3, 0.012, 0.1, 0, 0), P.SCARFEND);
    b.add(BOX, TM(-0.047, 1.612, -0.079, 0.04, 0.013, 0.008, 0, 0.62, 0), P.PAINT);
    // outfit pieces (hidden unless their flag is set)
    b.add(loft([[0.52, 0.205, 0.17, 0, 0.006], [0.8, 0.186, 0.142, 0, 0.006], [0.955, 0.184, 0.134, 0, 0.006]], 12, { e: 0.9 }), I4, P.SKIRT); // knee-length hem: a long coat's skirt, or a skirt (not when sitting)
    b.add(loft([[1.452, 0.088, 0.08, 0, 0.012], [1.518, 0.067, 0.068, 0, 0.014]], 8), I4, P.COAT);  // coat collar
    const brim = (lift) => (p, r, a) => { if (r === 0) p[1] += lift * sstep(0.1, 0.8, -Math.sin(a)) - 0.02 * sstep(0.2, 0.9, Math.sin(a)); };
    b.add(loft([[1.662, 0.089, 0.109, 0, 0.009], [1.712, 0.091, 0.111, 0, 0.009], [1.752, 0.078, 0.095, 0, 0.008], [1.781, 0.045, 0.055, 0, 0.008]], 10, { capB: 1.792, warp: brim(0.036) }), I4, P.HAT); // knit beanie, pulled down over the ears and the nape
    b.add(loft([[1.03, 0.105, 0.05, 0, 0.165], [1.09, 0.13, 0.066, 0, 0.172], [1.3, 0.125, 0.064, 0, 0.168], [1.39, 0.09, 0.045, 0, 0.155]], 8, { capA: 1.02, capB: 1.4, e: 0.75 }), I4, P.BAG); // backpack
    // umbrella held in the right hand in front of the chest (pose 'umbrella'): the shaft runs through the fist
    { const f = armPoint(ELBOW_X, GRIP_Y, -0.012, ...ARM_UMBRELLA);
      b.add(loft([[1.9, 0.52, 0.52, f.x, f.z], [2.03, 0.37, 0.37, f.x, f.z], [2.11, 0.17, 0.17, f.x, f.z]], 10, { capB: 2.145 }), I4, P.UMBRELLA);
      b.add(taper(0.011, 0.011, f.y - 0.07, 2.13, 4), TM(f.x, 0, f.z), P.POLE); }
    b.add(loft([[1.7, 0.114, 0.137, 0, -0.006], [1.708, 0.094, 0.114, 0, 0.006], [1.76, 0.086, 0.104, 0, 0.006], [1.798, 0.05, 0.06, 0, 0.006]], 10, { capB: 1.81 }), I4, P.HELMET); // hard hat with a brim
    // hand-held props (right forearm; in the rest pose the hand hangs at (0.19, 0.775))
    b.add(BOX, TM(0.18, 0.74, -0.04, 0.012, 0.14, 0.07), P.PHONE, 6);                          // phone (screen faces the head when raised)
    b.add(BOX, TM(0.173, 0.74, -0.04, 0.002, 0.12, 0.058), P.SCREEN, 6);
    // phone photo: an upright phone at arm's length in front of the face, screen toward the person
    { const f = armPoint(ELBOW_X, GRIP_Y - 0.04, -0.012, ...ARM_SELFIE);
      b.add(BOX, TM(f.x, f.y + 0.05, f.z - 0.012, 0.075, 0.15, 0.012, 0.12, 0, 0), P.SELFIE);
      b.add(BOX, TM(f.x, f.y + 0.05, f.z - 0.005, 0.066, 0.135, 0.002, 0.12, 0, 0), P.SELFIESCR); }
    b.add(BOX, TM(0.115, 0.73, -0.064, 0.13, 0.085, 0.075), P.CAMERA, 6);                       // camera body
    b.add(taper(0.028, 0.028, -0.025, 0.025, 8), TM(0.115, 0.73, -0.114, 1, 1, 1, Math.PI / 2, 0, 0), P.CAMERA, 6); // lens
    b.add(taper(0.012, 0.012, -0.55, 0.9, 4), TM(ELBOW_X, 0, -0.012), P.FLAGPOLE, 6);            // guide flag pole (points along the forearm)
    b.add(BOX, TM(ELBOW_X, -0.38, 0.158, 0.008, 0.3, 0.34), P.FLAGCLOTH, 6);                     // flag cloth near the tip
    // guitar (on the body, strap over the shoulder): body + neck to the left hand
    b.add(taper(0.17, 0.15, -0.045, 0.045, 10), TM(0.04, 1.02, -0.165, 1, 1, 1.25, Math.PI / 2, 0, 0.45), P.GUITAR);
    b.add(BOX, TM(-0.2, 1.2, -0.175, 0.5, 0.045, 0.03, 0, 0, 0.45), P.GUITARNECK);
    const near = b.build();
    // far LOD (beyond OPTS.near): the same figure in four- and three-sided skins (smooth normals keep it round)
    const f = new PBatch(), Q = { a0: Math.PI / 4, a1: Math.PI * 2.25 }, S2 = Math.SQRT2;
    for (const s of [-1, 1]) {
        const hx = s * HIP_X, ax = s * ELBOW_X;
        f.add(loft([[0.5, 0.058 * S2, 0.062 * S2, hx], [0.92, 0.08 * S2, 0.088 * S2, hx]], 4, Q), I4, (x, y) => y > 0.6 ? P.THIGH : P.LEG, s < 0 ? 1 : 2);
        f.add(loft([[0, 0.05 * S2, 0.085 * S2, hx, -0.03], [0.5, 0.054 * S2, 0.058 * S2, hx]], 4, Q), I4, (x, y) => y < 0.1 ? P.SHOES : P.LEG, s < 0 ? 7 : 8);
        f.add(loft([[0.72, 0.034, 0.044, ax], [1.45, 0.058, 0.066, s * 0.172]], 3, { a0: Math.PI / 2, a1: Math.PI * 2.5 }), I4, (x, y) => y > 1.2 ? P.SLEEVE : P.ARM, s < 0 ? 3 : 4);
    }
    f.add(loft([[0.84, 0.15 * S2, 0.105 * S2], [1.0, 0.145 * S2, 0.1 * S2], [1.36, 0.165 * S2, 0.108 * S2], [1.47, 0.07 * S2, 0.06 * S2]], 4, Q), I4, (x, y) => y < 0.9 ? P.PELVIS : P.TOP);
    f.add(loft([[1.52, 0.052 * S2, 0.06 * S2, 0, -0.012], [1.6, 0.074 * S2, 0.09 * S2], [1.71, 0.074 * S2, 0.094 * S2, 0, 0.006]], 4, { ...Q, capB: 1.762 }), I4, (x, y) => y > 1.69 ? P.HAIR : P.SKIN);
    f.add(loft([[0.52, 0.205 * S2, 0.17 * S2], [0.955, 0.165 * S2, 0.118 * S2]], 4, Q), I4, P.SKIRT);
    { const u = armPoint(ELBOW_X, GRIP_Y, -0.012, ...ARM_UMBRELLA); f.add(new THREE.ConeGeometry(0.5, 0.26, 6, 1, true), TM(u.x, 2.02, u.z), P.UMBRELLA); }
    f.add(loft([[-0.55, 0.012, 0.012, ELBOW_X, -0.012], [0.9, 0.012, 0.012, ELBOW_X, -0.012]], 3), I4, P.FLAGPOLE, 6);
    f.add(BOX, TM(ELBOW_X, -0.38, 0.158, 0.01, 0.3, 0.34), P.FLAGCLOTH, 6);
    GEO = { near, far: f.build() };
    return GEO;
}

// ---------------------------------------------------------------------------
//  Material: MeshStandard + per-instance colours / anim / flags; skeleton-free poses in the vertex shader
// ---------------------------------------------------------------------------
let MAT = null, DEPTH = null;
const UTIME = { value: 0 };
const GLSL_HEAD = `
    attribute float aPart; attribute float aLimb; attribute vec4 aAnim;
    uniform float uCrowdTime;
    float flagOn(float flags, float bit) { return mod(floor(flags / bit), 2.0); }
    mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
    mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
    mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
    // joints: arm = (shoulder pitch [+ forward], shoulder roll [+ outward], elbow [+ forearm forward]); leg = (hip pitch, knee)
    float cIs(float p, float id) { return 1.0 - step(0.5, abs(p - id)); }
    float cSit(float p) { return max(cIs(p, 1.0), cIs(p, 11.0)); }
    float cGround(float p) { return cIs(p, 12.0); }
    void armJoints(float side, out float pitch, out float roll, out float elbow, out float yaw) {
        float pose = aAnim.w, fl = aAnim.z, t = uCrowdTime + aAnim.x * 0.37, sw = sin(aAnim.x) * aAnim.y, R = step(0.0, side);
        float umb = max(flagOn(fl, 2.0), cIs(pose, 9.0));
        float idle = 1.0 - min(1.0, aAnim.y * 4.0);
        // relaxed: arms along the body, slight sway; walking: each arm swings against its own leg and its elbow bends as it comes forward
        pitch = 0.03 - side * sw * 0.34 + idle * sin(t * 1.3 + side) * 0.035; roll = 0.05 - 0.02 * idle; elbow = 0.2 + aAnim.y * (0.1 + 0.3 * max(0.0, -side * sin(aAnim.x + 0.5))) + idle * 0.05; yaw = 0.0;
        if (cIs(pose, 10.0) > 0.5) { pitch = 2.75 + sin(t * 6.0 + side) * 0.12; roll = 0.35; elbow = 0.25 + max(0.0, sin(t * 6.0)) * 0.3; }       // cheer: both arms up
        if (umb > 0.5 && R > 0.5) { pitch = 0.4; roll = 0.0; elbow = 2.1; yaw = 0.6; }                          // umbrella: fist on the shaft (ARM_UMBRELLA)
        if (cIs(pose, 1.0) > 0.5) { pitch = -0.05; roll = 0.0; elbow = 1.2; yaw = 0.25; }                       // sit: hands on the thighs
        if (cGround(pose) > 0.5) { pitch = -0.62; roll = 0.12; elbow = 0.05; yaw = 0.0; }                       // sit on the ground: leaning back on the hands
        if (cIs(pose, 11.0) > 0.5) { if (R > 0.5) { pitch = 1.02 + sin(t * 5.0) * 0.05; roll = 0.0; elbow = 0.32; yaw = -0.22; } else { pitch = -0.05; roll = 0.0; elbow = 1.2; yaw = 0.25; } } // play: the right hand reaches over the board
        if (cIs(pose, 2.0) > 0.5) { if (R > 0.5) { pitch = 0.3; roll = 0.0; elbow = 1.85; yaw = 0.55; } else { pitch = 0.2; roll = 0.0; elbow = 1.55; yaw = 0.5; } } // phone
        if (cIs(pose, 3.0) > 0.5) { if (flagOn(fl, 64.0) > 0.5 && flagOn(fl, 128.0) < 0.5) { if (R > 0.5) { pitch = 1.62; roll = 0.0; elbow = 0.3; yaw = 0.12; } } // phone photo: right arm out to the phone held in front of the face (ARM_SELFIE)
            else { pitch = 1.0; roll = 0.0; elbow = 2.0; yaw = 0.62; } }                                         // camera photo: both hands at the face
        if (cIs(pose, 4.0) > 0.5 && R > 0.5) { pitch = 0.2; roll = 2.45 + sin(t * 7.0) * 0.28; elbow = 0.5; yaw = 0.0; } // wave
        if (cIs(pose, 5.0) > 0.5 && R > 0.5) { pitch = 1.45; roll = 0.1; elbow = 0.08; yaw = -0.15; }           // point
        if (cIs(pose, 6.0) > 0.5 && R > 0.5) { pitch = 2.75 + sin(t * 0.9) * 0.08; roll = 0.12; elbow = 0.1; yaw = 0.0; } // guide flag held up
        if (cIs(pose, 7.0) > 0.5) {                                                                            // talk: the left arm hangs, the right hand comes up for a phrase, moves a little and settles again
            float g = smoothstep(0.15, 0.75, sin(t * 0.8) * 0.5 + 0.5) * R;
            pitch = mix(0.03 + sin(t * 1.1 + side) * 0.02, 0.2 + sin(t * 1.7) * 0.05, g); roll = 0.05; elbow = mix(0.28, 1.3 + sin(t * 2.3) * 0.12, g); yaw = 0.28 * g; }
        if (cIs(pose, 8.0) > 0.5) { if (R > 0.5) { pitch = -0.25; roll = 0.0; elbow = 1.5 + sin(t * 9.0) * 0.1; yaw = 0.5; } else { pitch = -0.45; roll = 0.0; elbow = 2.1; yaw = -0.4; } } // guitar
    }
    void legJoints(float side, out float hip, out float knee) {
        float pose = aAnim.w, fl = aAnim.z, hem = max(flagOn(fl, 1.0) * flagOn(fl, 2048.0), flagOn(fl, 4096.0));
        // walk: the thigh swings ±0.36 rad about the hip (a 0.6 m step at the 0.9 m leg, so the feet do not slide); the knee
        // folds as the leg leaves the ground and swings through, and is almost straight from heel strike through stance
        float ph = aAnim.x + (side < 0.0 ? 3.14159265 : 0.0), kf = max(0.0, cos(ph + 0.45));
        hip = aAnim.y * (0.04 + 0.36 * sin(ph)) * (1.0 - 0.3 * hem); knee = -aAnim.y * (0.07 + 0.85 * kf * sqrt(kf)) * (1.0 - 0.3 * hem);
        if (cSit(pose) > 0.5) { hip = 1.5; knee = -1.5; }                                                       // sit
        if (cGround(pose) > 0.5) { hip = 2.2; knee = -1.6; }                                                     // sit on the ground: knees up, feet flat in front
    }
    // 1 on the parts of the trunk that turn with the shoulders (0 at the hips and above the collar)
    float crowdTwist() {
        float tr = max(max(cIs(aPart, 1.0), cIs(aPart, 30.0)), max(max(cIs(aPart, 5.0), cIs(aPart, 8.0)), max(cIs(aPart, 23.0), cIs(aPart, 31.0))));
        return tr * smoothstep(0.92, 1.36, position.y) * (1.0 - smoothstep(1.47, 1.55, position.y));
    }
    // pose a rest-pose point (and normal): returns the transformed point; n is rotated in place
    vec3 crowdPose(vec3 p, inout vec3 n) {
        float lb = aLimb, tw = 0.0;
        if (lb > 0.5) {
            float side = (mod(lb, 2.0) > 0.5) ? -1.0 : 1.0;   // odd ids = left
            if (lb < 2.5 || lb > 6.5) {                         // legs
                float hip, knee; legJoints(side, hip, knee);
                vec3 H = vec3(side * ${HIP_X.toFixed(3)}, ${HIP_Y.toFixed(2)}, 0.0), K = vec3(side * ${HIP_X.toFixed(3)}, ${KNEE_Y.toFixed(2)}, 0.0);
                mat3 Rh = rotX(hip);
                mat3 Rk = rotX(knee * (1.0 - smoothstep(${(KNEE_Y - 0.07).toFixed(2)}, ${(KNEE_Y + 0.07).toFixed(2)}, p.y))); p = Rk * (p - K) + K; n = Rk * n;
                p = Rh * (p - H) + H; n = Rh * n;
            } else {                                             // arms
                float pitch, roll, elbow, yaw; armJoints(side, pitch, roll, elbow, yaw);
                vec3 S = vec3(side * ${SHOULDER_X.toFixed(3)}, ${SHOULDER_Y.toFixed(2)}, 0.0), E = vec3(side * ${ELBOW_X.toFixed(3)}, ${ELBOW_Y.toFixed(2)}, 0.0);
                mat3 Rs = rotZ(side * roll) * rotY(side * yaw) * rotX(pitch);
                mat3 Re = rotX(elbow * (1.0 - smoothstep(${(ELBOW_Y - 0.06).toFixed(2)}, ${(ELBOW_Y + 0.06).toFixed(2)}, p.y))); p = Re * (p - E) + E; n = Re * n;
                p = Rs * (p - S) + S; n = Rs * n;
                tw = 1.0;
            }
        } else tw = crowdTwist();
        // walking: the shoulders turn against the hips (not under an umbrella: its shaft stays in the fist)
        if (tw * aAnim.y > 0.001) { mat3 Rt = rotY(-0.1 * sin(aAnim.x) * aAnim.y * tw * (1.0 - max(flagOn(aAnim.z, 2.0), cIs(aAnim.w, 9.0)))); p = Rt * p; n = Rt * n; }
        // head turn (crowd.set head): the fraction of the pose value, ±0.4 = ±1.2 rad; the neck takes it up over a few centimetres
        float hy = (aAnim.w - floor(aAnim.w + 0.5)) * 3.0;
        if (aLimb < 0.5 && abs(hy) > 0.01) { mat3 Rhd = rotY(hy * smoothstep(1.46, 1.54, p.y)); p = Rhd * p; n = Rhd * n; }
        return p;
    }
    // clothes stand off the body: sleeves and trouser legs a little, a jacket or coat more (bare arms and legs not at all)
    float crowdPuff() {
        float fl = aAnim.z, coat = flagOn(fl, 1.0), bare = max(flagOn(fl, 4096.0), flagOn(fl, 8192.0));
        if (aPart > 0.5 && aPart < 1.5) return coat * 0.02;
        if (aPart > 1.5 && aPart < 2.5) return 0.011;
        if (aPart > 11.5 && aPart < 12.5) return 0.004 + coat * 0.014;
        if (aPart > 12.5 && aPart < 13.5) return coat * flagOn(fl, 2048.0) > 0.5 ? 0.004 : -0.014;   // a skirt sits under the top, a coat's skirt continues it
        if (aPart > 26.5 && aPart < 27.5) return (1.0 - flagOn(fl, 32.0)) * (0.004 + coat * 0.014);
        if (aPart > 27.5 && aPart < 28.5) return (1.0 - bare) * 0.013;
        if (aPart > 28.5 && aPart < 29.5) return 0.011;
        if (aPart > 29.5 && aPart < 30.5) return 0.011 + coat * (0.009 + 0.021 * (1.0 - flagOn(fl, 2048.0)) * smoothstep(1.0, 0.9, position.y));   // a jacket flares to its hem, over the thighs
        return 0.0;
    }
    float crowdShow() {
        float fl = aAnim.z, pose = aAnim.w, sit = max(cSit(pose), cGround(pose)), coat = flagOn(fl, 1.0), umb = max(flagOn(fl, 2.0), cIs(pose, 9.0)), hat = flagOn(fl, 4.0), bag = flagOn(fl, 8.0), wk = flagOn(fl, 16.0);
        if (aPart < 4.5) return 1.0;
        if (aPart < 5.5) return coat;
        if (aPart < 6.5) return hat * (1.0 - wk);
        if (aPart < 7.5) return umb;
        if (aPart < 8.5) return bag * (1.0 - sit);
        if (aPart < 10.5) return wk;
        if (aPart < 11.5) return umb;
        if (aPart < 12.5) return 1.0;
        if (aPart < 13.5) return max(coat * flagOn(fl, 2048.0), flagOn(fl, 4096.0)) * (1.0 - sit);
        float selfie = cIs(pose, 3.0) * flagOn(fl, 64.0) * (1.0 - flagOn(fl, 128.0));
        if (aPart < 14.5 || (aPart > 19.5 && aPart < 20.5)) return flagOn(fl, 64.0) * (1.0 - flagOn(fl, 128.0)) * (1.0 - selfie); // (the arm phone hides while the selfie phone shows)
        if (aPart < 15.5) return flagOn(fl, 128.0);
        if (aPart < 17.5) return flagOn(fl, 256.0);
        if (aPart < 19.5) return flagOn(fl, 512.0);
        if (aPart < 23.5) return max(flagOn(fl, 1024.0), flagOn(fl, 131072.0) * coat);   // scarf: supporters, or with a winter coat
        if (aPart < 24.5) return flagOn(fl, 1024.0);
        if (aPart < 26.5) return selfie;
        if (aPart < 30.5) return 1.0;
        if (aPart < 31.5) return flagOn(fl, 1024.0);
        if (aPart < 32.5) return flagOn(fl, 16384.0);
        return flagOn(fl, 32768.0);
    }`;
const GLSL_POSE = `
    transformed += normal * crowdPuff();
    { vec3 nDummy = vec3(0.0, 1.0, 0.0); transformed = crowdPose(transformed, nDummy); }
    { float crTh = 0.36 * sin(aAnim.x) * aAnim.y; transformed.y -= 0.42 * crTh * crTh; }   // walking: the hips drop as the legs spread, rise over the standing leg
    transformed.y -= 0.45 * cSit(aAnim.w) + 0.78 * cGround(aAnim.w);   // sit: hips at ~0.45 m; on the ground: at ~0.12 m
    transformed.y += cIs(aAnim.w, 10.0) * abs(sin((uCrowdTime + aAnim.x * 0.37) * 6.0)) * 0.07; // cheer: short bounce
    transformed *= crowdShow();`;
function crowdMaterial() {
    if (MAT) return MAT;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
    m.onBeforeCompile = (sh) => {
        sh.uniforms.uCrowdTime = UTIME;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_HEAD + `
            attribute vec3 aTop; attribute vec3 aBottom; attribute vec3 aSkin; attribute vec3 aHair; attribute vec3 aAcc;
            varying float vRough; varying float vEmis; varying float vDet; varying vec3 vCrP;`)
            .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ vec3 pDummy = crowdPose(position, objectNormal); }')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + GLSL_POSE)
            .replace('#include <color_vertex>', `#include <color_vertex>
            float fl = aAnim.z, crCoat = flagOn(fl, 1.0), crBare = max(flagOn(fl, 4096.0), flagOn(fl, 8192.0)); vec3 cc = aTop; vRough = 0.85; vEmis = 0.0; vDet = 0.0;
            if (aPart < 0.5) { cc = aSkin; vRough = 0.6; vDet = 1.0; }
            else if (aPart < 1.5) { cc = aTop; vDet = flagOn(fl, 16.0) > 0.5 ? 3.0 : crCoat > 0.5 ? 2.0 : 0.0; }
            else if (aPart < 2.5) cc = aBottom;
            else if (aPart < 3.5) { cc = aBottom * 0.25 + vec3(0.012); vRough = 0.5; }
            else if (aPart < 4.5) cc = mix(aHair, mix(aSkin, aHair, 0.45) * 0.8, flagOn(fl, 65536.0));   // hair (a buzz cut lets the scalp through)
            else if (aPart < 5.5) cc = aTop * 0.86;                                 // coat collar
            else if (aPart < 6.5) { cc = mix(aAcc, vec3(0.16, 0.15, 0.15), 0.45); vRough = 0.95; }     // knit hat: muted
            else if (aPart < 7.5) { cc = aAcc; vRough = 0.45; }
            else if (aPart < 8.5) cc = aAcc * 0.8;
            else if (aPart < 10.5) { cc = vec3(0.95, 0.72, 0.02); vRough = 0.35; }
            else if (aPart < 11.5) cc = vec3(0.05);
            else if (aPart < 12.5) cc = aTop;                                       // sleeve down to a T-shirt's hem
            else if (aPart < 13.5) cc = crCoat * flagOn(fl, 2048.0) > 0.5 ? aTop : aBottom; // a long coat's skirt, or a skirt
            else if (aPart < 14.5) { cc = vec3(0.02); vRough = 0.3; }              // phone
            else if (aPart < 15.5) { cc = vec3(0.015); vRough = 0.35; }            // camera
            else if (aPart < 16.5) { cc = vec3(0.55); vRough = 0.4; }              // flag pole
            else if (aPart < 17.5) cc = aAcc;                                       // flag cloth (accessory colour)
            else if (aPart < 18.5) { cc = vec3(0.42, 0.2, 0.07); vRough = 0.35; }  // guitar body
            else if (aPart < 19.5) cc = vec3(0.08, 0.05, 0.03);                     // guitar neck
            else if (aPart < 20.5) { cc = vec3(0.25, 0.45, 0.8); vEmis = 0.9; }      // phone screen
            else if (aPart < 24.5 || (aPart > 30.5 && aPart < 31.5)) {              // scarf, its ends, face paint: tricolour on a supporter (blue / yellow / red), else the accessory colour
                float tx = aPart > 23.5 && aPart < 24.5 ? (position.x + 0.047) / 0.02 : position.x / 0.08;
                cc = flagOn(fl, 1024.0) < 0.5 ? aAcc : tx < -0.33 ? vec3(0.0, 0.12, 0.5) : tx < 0.33 ? vec3(0.95, 0.75, 0.0) : vec3(0.7, 0.03, 0.06); }
            else if (aPart < 25.5) { cc = vec3(0.02); vRough = 0.3; }             // selfie phone body
            else if (aPart < 26.5) { cc = vec3(0.3, 0.5, 0.85); vEmis = 0.9; }   // selfie phone screen
            else if (aPart < 27.5) cc = mix(aTop, aSkin, flagOn(fl, 32.0));        // arm below a T-shirt's hem (bit 32 = short sleeves)
            else if (aPart < 28.5) { cc = mix(aBottom, mix(aSkin, vec3(0.05, 0.05, 0.06), 0.9 * flagOn(fl, 262144.0)), crBare); vRough = mix(0.85, 0.6, crBare); } // leg below the hem of shorts / a skirt: skin or tights
            else if (aPart < 29.5) cc = aBottom;                                    // thigh
            else if (aPart < 30.5) cc = mix(aBottom, aTop, crCoat);                 // hips: trousers, or the lower part of a jacket
            else cc = aHair;                                                        // long hair, ponytail
            // soft contact shading from the rest pose: faces turned toward the body (inner legs, inner arms, flanks under
            // the arms) and faces turned down (under the chin, hems, soles) sit in the figure's own shade; a little darker toward the feet
            if (vEmis < 0.5) cc *= (1.0 - (aLimb > 2.5 && aLimb < 6.5 ? 0.3 : 0.08) * clamp(-normal.x * sign(position.x), 0.0, 1.0) * step(0.03, abs(position.x)) - 0.3 * clamp(-normal.y, 0.0, 1.0) * step(aLimb, 0.5) * (1.0 - max(cIs(aPart, 2.0), cIs(aPart, 30.0)))) * mix(0.86, 1.04, smoothstep(0.0, 1.6, position.y));
            vCrP = position;
            vColor.rgb = cc;`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRough; varying float vEmis; varying float vDet; varying vec3 vCrP;')
            // cloth weave on matte parts (11 mm cells, ±8 %), fading out once a cell is smaller than a pixel
            .replace('#include <color_fragment>', `#include <color_fragment>
            { vec3 crQ = vCrP * 90.0; float crFw = max(fwidth(crQ.x), max(fwidth(crQ.y), fwidth(crQ.z)));
              float crN = fract(sin(dot(floor(crQ), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
              diffuseColor.rgb *= 1.0 + (crN - 0.5) * 0.16 * step(0.8, vRough) * (1.0 - smoothstep(0.5, 1.5, crFw));
              // details drawn on the rest-pose surface (vCrP, metres), softened by the pixel size and gone when far too small
              float crPx = crFw / 90.0;
              if (vDet > 0.5 && vDet < 1.5 && vCrP.z < -0.06 && vCrP.y > 1.55 && vCrP.y < 1.7) {         // face: brows, eyes, mouth
                  vec2 q = vec2(abs(vCrP.x), vCrP.y); float crA = max(crPx, 0.0006), crFade = 1.0 - smoothstep(0.006, 0.02, crPx);
                  float brow = 1.0 - smoothstep(1.0 - crA / 0.0029, 1.0 + crA / 0.0029, length((q - vec2(0.033, 1.6625)) / vec2(0.0155, 0.0029)));
                  float eye = 1.0 - smoothstep(1.0 - crA / 0.0058, 1.0 + crA / 0.0058, length((q - vec2(0.0315, 1.643)) / vec2(0.0125, 0.0058)));
                  float iris = 1.0 - smoothstep(0.0052 - crA, 0.0052 + crA, length(q - vec2(0.031, 1.6432)));
                  float lid = eye * smoothstep(1.6457, 1.6482, q.y);
                  float mouth = 1.0 - smoothstep(1.0 - crA / 0.0042, 1.0 + crA / 0.0042, length((vCrP.xy - vec2(0.0, 1.5775)) / vec2(0.021, 0.0042)));
                  vec3 crSkin = diffuseColor.rgb;
                  diffuseColor.rgb = mix(diffuseColor.rgb, crSkin * vec3(0.7, 0.47, 0.46), mouth * crFade);
                  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.8, 0.77), eye * crFade);
                  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.045, 0.035), max(iris * eye, lid) * crFade);
                  diffuseColor.rgb = mix(diffuseColor.rgb, crSkin * 0.32, brow * crFade * 0.9);
              } else if (vDet > 1.5 && vDet < 2.5) {                                                       // jacket / coat: front closure
                  diffuseColor.rgb *= 1.0 - 0.5 * step(vCrP.z, 0.0) * (1.0 - smoothstep(0.003, 0.003 + max(crPx, 0.001), abs(vCrP.x))) * (1.0 - smoothstep(0.004, 0.012, crPx));
              } else if (vDet > 2.5) {                                                                     // hi-vis vest: two reflective bands
                  float band = max(1.0 - smoothstep(0.022, 0.026, abs(vCrP.y - 1.12)), 1.0 - smoothstep(0.022, 0.026, abs(vCrP.y - 1.3)));
                  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85, 0.87, 0.82), band);
              } }`)
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRough;')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vEmis;');
    };
    m.customProgramCacheKey = () => 'crowd10';
    const env = getVehicleEnvMap?.(); if (env) { m.envMap = env; m.envMapIntensity = 0.35; }
    return (MAT = m);
}
/** shadow-pass material with the same poses / outfit visibility */
function crowdDepthMaterial() {
    if (DEPTH) return DEPTH;
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.onBeforeCompile = (sh) => { sh.uniforms.uCrowdTime = UTIME; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + GLSL_POSE); };
    m.customProgramCacheKey = () => 'crowdDepth8';
    return (DEPTH = m);
}

/** ambient-occlusion normal prepass material with the same poses / outfit visibility (render.js draws the crowd into
 *  that prepass with it). (owner, 2026-11-15: "people are seethrough?") Left out of the prepass, a person had no depth
 *  there, and the occlusion of the chairs, tables and walls behind was painted over them: a seated visitor right in
 *  front of the camera showed the terrace through their body. */
let NORMAL = null;
export function crowdNormalMaterial() {
    if (NORMAL) return NORMAL;
    const m = new THREE.MeshNormalMaterial(); m.blending = THREE.NoBlending;
    m.onBeforeCompile = (sh) => { sh.uniforms.uCrowdTime = UTIME; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_HEAD)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ vec3 pDummy = crowdPose(position, objectNormal); }')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + GLSL_POSE); };
    m.customProgramCacheKey = () => 'crowdNormal8';
    return (NORMAL = m);
}

// ---------------------------------------------------------------------------
//  Outfits per city / season / weather (real-world-ish shares)
// ---------------------------------------------------------------------------
const SKIN_BUC = [['#f1cfb4', 0.32], ['#e8bc9a', 0.3], ['#d9a27c', 0.2], ['#c58c66', 0.1], ['#a8704d', 0.05], ['#7a4a30', 0.03]];
const SKIN_SEA = [['#f1cfb4', 0.26], ['#e5b896', 0.2], ['#d6a27c', 0.14], ['#c08a62', 0.12], ['#9a6644', 0.1], ['#6e452c', 0.1], ['#4a2e1e', 0.08]];
const HAIR = [['#1a1410', 0.3], ['#3b2a1e', 0.3], ['#5a4030', 0.15], ['#8a6a48', 0.08], ['#b8a07a', 0.06], ['#9a9a96', 0.08], ['#d8d6d0', 0.03]];
const BOTTOMS = [['#2c3e5c', 0.34], ['#1c1d21', 0.24], ['#3a3d44', 0.14], ['#4a5568', 0.08], ['#6b5d4a', 0.07], ['#8a8f96', 0.06], ['#d8cfc0', 0.04], ['#5b3a29', 0.03]];
const COATS_BUC = [['#18191c', 0.3], ['#2f3237', 0.17], ['#1f2a44', 0.14], ['#9a7652', 0.1], ['#4b5320', 0.07], ['#5a1f2b', 0.06], ['#6b6e72', 0.08], ['#c9c2b5', 0.04], ['#a33a2a', 0.04]];
const COATS_SEA = [['#16181c', 0.26], ['#1f2a44', 0.18], ['#2f3237', 0.12], ['#1f6f78', 0.1], ['#4b5320', 0.1], ['#9b2226', 0.07], ['#6b6e72', 0.08], ['#d9a62e', 0.04], ['#3a5a8a', 0.05]];
const TOPS_SUMMER = [['#f2f2ef', 0.2], ['#1c1d21', 0.16], ['#1f2a44', 0.1], ['#8fb3d9', 0.09], ['#b3262b', 0.06], ['#c9c2b5', 0.08], ['#6b6e72', 0.08], ['#e7a6b8', 0.05], ['#3f7a4a', 0.05], ['#e9c46a', 0.05], ['#5b3a8c', 0.04], ['#2a9d8f', 0.04]];
const TOPS_MID = [['#1c1d21', 0.2], ['#2f3237', 0.14], ['#1f2a44', 0.14], ['#6b6e72', 0.12], ['#9a7652', 0.08], ['#4b5320', 0.08], ['#f2f2ef', 0.08], ['#7a1f2b', 0.06], ['#3a5a8a', 0.06], ['#c9c2b5', 0.04]];
const ACC = [['#111214', 0.35], ['#1f2a44', 0.15], ['#7a1f2b', 0.1], ['#3a3d44', 0.12], ['#c9c2b5', 0.06], ['#2a9d8f', 0.06], ['#d9a62e', 0.06], ['#b3262b', 0.1]];
const pickW = (list, r) => { let t = 0; for (const [, w] of list) t += w; let x = r() * t; for (const [k, w] of list) if ((x -= w) <= 0) return k; return list[list.length - 1][0]; };
/** 'winter' | 'spring' | 'summer' | 'autumn' for a date (northern hemisphere) */
export function seasonOf(date = new Date()) { const m = date.getMonth(); return m === 11 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn'; }
/** an outfit: { top, bottom, skin, hair, acc, flags, build } (hex colours, CROWD_FLAGS bits, build = [width, depth] factors of the body) for a pedestrian in this city / season / weather */
/** kind: 'adult' | 'worker' | 'fan' (tricolour supporter: jersey, scarf, face paint; pair with pose 'cheer') */
export function dressFor(cityId, season = seasonOf(), weather = null, rng = Math.random, kind = 'adult') {
    const sea = cityId === 'seattle', r = rng;
    const o = { skin: pickW(sea ? SKIN_SEA : SKIN_BUC, r), hair: pickW(HAIR, r), bottom: pickW(BOTTOMS, r), acc: pickW(ACC, r), flags: 0, top: '#2f3237' };
    const cold = season === 'winter' ? 1 : season === 'autumn' ? 0.6 : season === 'spring' ? 0.35 : 0;
    if (r() < cold * (sea ? 0.75 : 0.85)) { o.flags |= CROWD_FLAGS.coat; o.top = pickW(sea ? COATS_SEA : COATS_BUC, r); }
    else o.top = pickW(season === 'summer' ? TOPS_SUMMER : TOPS_MID, r);
    if (season === 'summer' && !(o.flags & CROWD_FLAGS.coat) && r() < 0.7) o.flags |= 32; // short sleeves
    if (r() < cold * (sea ? 0.32 : 0.3)) o.flags |= CROWD_FLAGS.hat;
    if (r() < (sea ? 0.3 : 0.16)) o.flags |= CROWD_FLAGS.bag;
    if ((weather === 'rain' || weather === 'snow') && r() < (sea ? 0.18 : 0.55)) o.flags |= CROWD_FLAGS.umbrella;
    // hair, cut of the clothes and build (rolled after the colours, so those stay as they were per seed)
    const fem = r() < 0.5, h = r(), g = r(), warm = season === 'summer' ? 1 : season === 'spring' ? 0.4 : season === 'autumn' ? 0.15 : 0, F = CROWD_FLAGS;
    if (fem) o.flags |= h < 0.5 ? F.longHair : h < 0.78 ? F.tiedHair : 0; else o.flags |= h < 0.13 ? F.buzzCut : h < 0.19 ? F.longHair : 0;
    if (o.flags & F.coat) { if (r() < (season === 'winter' ? 0.45 : 0.3)) o.flags |= F.longCoat; if (r() < cold * 0.4) o.flags |= F.scarf; }
    if (!(o.flags & F.longCoat)) {
        if (fem && g < 0.1 + 0.3 * warm) o.flags |= F.skirt | (warm < 0.3 ? F.tights : 0);
        else if (season === 'summer' && g > 0.68) o.flags |= F.shorts;
    }
    o.build = [(fem ? 0.9 : 0.97) + r() * (fem ? 0.12 : 0.13), 0.92 + r() * 0.2];
    if (kind === 'worker') { o.flags = CROWD_FLAGS.worker | (o.flags & (CROWD_FLAGS.longHair | CROWD_FLAGS.tiedHair | CROWD_FLAGS.buzzCut)); o.top = '#f97316'; o.bottom = '#1f2937'; }
    if (kind === 'fan') { o.flags = (o.flags & ~(CROWD_FLAGS.coat | CROWD_FLAGS.longCoat | CROWD_FLAGS.scarf | CROWD_FLAGS.umbrella)) | CROWD_FLAGS.fan | (r() < 0.5 ? CROWD_FLAGS.shortSleeves : 0); o.top = r() < 0.75 ? '#f5d000' : (r() < 0.5 ? '#0b2a7a' : '#b01020'); } // Romanian supporters: tricolour jersey + scarf + face paint
    return o;
}

// ---------------------------------------------------------------------------
//  makeCrowd
// ---------------------------------------------------------------------------
const OPTS = { near: 45, far: 260, margin: 3 };
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere(), _cp = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _c = new THREE.Color();
/**
 * Instanced crowd. makeCrowd({ max, city, season?, weather?, rng?, castShadow? }) → crowd:
 *   crowd.object (Group to add to the scene), crowd.count (live instances 0..max),
 *   crowd.set(i, { x, y, z, yaw, phase, amp (0 standing … 1 walking), scale, down?, fallDir?, head? (rad, the head turned from the body, ≤ 1.2) }) per frame,
 *   crowd.dress(i, outfit | null) (null = a random dressFor(city, season, weather)), crowd.setWeather(kind) (re-rolls umbrellas),
 *   crowd.stats { near, far, culled, ms }, crowd.dispose().
 */
export function makeCrowd({ max = 256, city = 'bucharest', season = seasonOf(), weather = null, rng = Math.random, castShadow = true } = {}) {
    const G = personGeometry(), mat = crowdMaterial();
    const N = Math.max(1, max);
    const poses = new Float32Array(N), mats = new Float32Array(N * 16), anim = new Float32Array(N * 2), cols = new Float32Array(N * 15), flags = new Float32Array(N), live = new Uint8Array(N), rad = new Float32Array(N), wantUmb = new Uint8Array(N), build = new Float32Array(N * 2).fill(1);
    const outfits = new Array(N);
    const object = new THREE.Group(); object.name = 'crowd';
    const mk = (geo, cast) => {
        const g = new THREE.BufferGeometry();
        for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
        g.setIndex(geo.index);
        const at = {};
        for (const [k, n] of [['aTop', 3], ['aBottom', 3], ['aSkin', 3], ['aHair', 3], ['aAcc', 3], ['aAnim', 4]]) { at[k] = new THREE.InstancedBufferAttribute(new Float32Array(N * n), n); at[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at[k]); }
        const mesh = new THREE.InstancedMesh(g, mat, N); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.customDepthMaterial = crowdDepthMaterial();
        mesh.frustumCulled = false; mesh.castShadow = cast; mesh.receiveShadow = true; mesh.count = 0; mesh.userData.shared = true; mesh.userData.skipNormalPrepass = true; mesh.userData.prepassMaterial = crowdNormalMaterial(); // (its shape is in its vertex shader: see the ambient-occlusion prepass in render.js)
        object.add(mesh);
        return { mesh, at };
    };
    const near = mk(G.near, castShadow), far = mk(G.far, false);
    near.mesh.name = 'crowd-near'; far.mesh.name = 'crowd-far';
    const crowd = {
        object, max: N, count: 0, city, season, weather, stats: { near: 0, far: 0, culled: 0, ms: 0 },
        set(i, { x = 0, y = 0, z = 0, yaw = 0, phase = 0, amp = 0, scale = 1, down = false, fallDir = 0, pose = 0, prop, indoor, head = 0 } = {}) {
            if (i >= N) return;
            // (2026-11-12) indoor (under a declared roof): the umbrella is closed; outside again it opens if the weather gave one
            if (indoor !== undefined) flags[i] = (flags[i] & ~CROWD_FLAGS.umbrella) | (wantUmb[i] && !indoor ? CROWD_FLAGS.umbrella : 0);
            _s.set(scale * build[i * 2], scale, scale * build[i * 2 + 1]);   // (height from the caller, build from the outfit)
            if (down) _m4.compose(_p.set(x, y + 0.12 * scale, z), _q.setFromEuler(_e.set(-Math.PI / 2, fallDir, 0, 'YXZ')), _s);
            else _m4.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, yaw, 0)), _s);
            _m4.toArray(mats, i * 16); anim[i * 2] = phase; anim[i * 2 + 1] = down ? 0 : amp; live[i] = 1; rad[i] = 1.2 * scale;
            poses[i] = down ? 0 : (typeof pose === 'number' ? pose : (CROWD_POSES[pose] ?? 0)) + Math.max(-1.2, Math.min(1.2, head || 0)) / 3; // (head: radians the head is turned from the body, + = to their left)
            if (prop !== undefined) flags[i] = (flags[i] & ~PROP_MASK) | (prop ? (PROP_BITS[prop] || 0) : 0);
        },
        hide(i) { if (i < N) live[i] = 0; },
        /** (2026-11-08, owner: "people with objects in hand should account for the objects") how far this person's body +
         *  what they carry reaches from their centre (m): an open umbrella's canopy, a guitar, a flag, a bag, a phone held out */
        reach(i) {
            const f = flags[i] || 0, F = CROWD_FLAGS;
            return f & F.umbrella ? 0.55 : f & F.guitar ? 0.5 : f & F.flag ? 0.45 : f & F.bag ? 0.38 : f & (F.phone | F.camera) ? 0.34 : 0.3;
        },
        dress(i, o = null) {
            if (i >= N) return;
            o = o || dressFor(city, crowd.season, crowd.weather, rng);
            outfits[i] = o; build[i * 2] = o.build?.[0] || 1; build[i * 2 + 1] = o.build?.[1] || 1;
            ['top', 'bottom', 'skin', 'hair', 'acc'].forEach((k, j) => { _c.set(o[k]); cols[i * 15 + j * 3] = _c.r; cols[i * 15 + j * 3 + 1] = _c.g; cols[i * 15 + j * 3 + 2] = _c.b; });
            flags[i] = (o.flags || 0) | (flags[i] & PROP_MASK); wantUmb[i] = flags[i] & CROWD_FLAGS.umbrella ? 1 : 0;
        },
        setWeather(w) {
            if (w === crowd.weather) return; crowd.weather = w;
            const wet = w === 'rain' || w === 'snow';
            for (let i = 0; i < N; i++) {
                if (!outfits[i] || (flags[i] & CROWD_FLAGS.worker)) continue;
                const u = wet && rng() < (city === 'seattle' ? 0.18 : 0.55);
                flags[i] = (flags[i] & ~CROWD_FLAGS.umbrella) | (u ? CROWD_FLAGS.umbrella : 0); wantUmb[i] = u ? 1 : 0;
            }
        },
        dispose() { removePre(); object.parent?.remove(object); for (const x of [near, far]) { for (const k in x.at) x.mesh.geometry.deleteAttribute(k); x.mesh.geometry.dispose(); x.mesh.dispose?.(); } },
    };
    for (let i = 0; i < N; i++) crowd.dress(i);
    const write = (dst, j, i) => {
        dst.mesh.instanceMatrix.array.set(mats.subarray(i * 16, i * 16 + 16), j * 16);
        const a = dst.at;
        a.aTop.array.set(cols.subarray(i * 15, i * 15 + 3), j * 3); a.aBottom.array.set(cols.subarray(i * 15 + 3, i * 15 + 6), j * 3);
        a.aSkin.array.set(cols.subarray(i * 15 + 6, i * 15 + 9), j * 3); a.aHair.array.set(cols.subarray(i * 15 + 9, i * 15 + 12), j * 3);
        a.aAcc.array.set(cols.subarray(i * 15 + 12, i * 15 + 15), j * 3);
        a.aAnim.array[j * 4] = anim[i * 2]; a.aAnim.array[j * 4 + 1] = anim[i * 2 + 1]; a.aAnim.array[j * 4 + 2] = flags[i]; a.aAnim.array[j * 4 + 3] = poses[i];
    };
    const removePre = addPreRenderHook((renderer, scene, camera) => {
        let o = object, vis = true; while (o.parent) { if (!o.visible) { vis = false; break; } o = o.parent; }
        if (o !== scene || !vis || !object.visible) return;
        const t0 = performance.now(); UTIME.value = (t0 / 1000) % 3600;
        _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
        _cp.setFromMatrixPosition(camera.matrixWorld);
        const pw = object.matrixWorld, ident = pw.equals(_IDENT);
        let nn = 0, nf = 0, nc = 0;
        const lim = Math.min(N, crowd.count || N);
        for (let i = 0; i < lim; i++) {
            if (!live[i]) continue;
            _sp.center.set(mats[i * 16 + 12], mats[i * 16 + 13] + 0.9, mats[i * 16 + 14]); if (!ident) _sp.center.applyMatrix4(pw);
            _sp.radius = rad[i] + OPTS.margin;
            const d = _sp.center.distanceTo(_cp);
            if (d > OPTS.far || !_fr.intersectsSphere(_sp)) { nc++; continue; }
            if (d < OPTS.near) write(near, nn++, i); else write(far, nf++, i);
        }
        for (const [x, n] of [[near, nn], [far, nf]]) {
            // (owner, 2026-11-12: "shadows for people (texture like they are just standing that are transparent)") this hook also
            // runs inside the ambient-occlusion prepass, which parks the crowd (its override material cannot pose it); turning
            // the mesh visible again there drew everyone in the rest pose into that pass: light standing silhouettes in the AO
            x.mesh.count = n; x.mesh.visible = n > 0 && !x.mesh.userData.prepassParked;
            if (n) { x.mesh.instanceMatrix.needsUpdate = true; for (const k in x.at) x.at[k].needsUpdate = true; }
        }
        crowd.stats = { near: nn, far: nf, culled: nc, ms: Math.round((performance.now() - t0) * 100) / 100 };
    });
    return crowd;
}
const _IDENT = new THREE.Matrix4();
/** LOD / cull distances for all crowds: { near (m, detailed model), far (m, culled beyond), margin } */
export function setCrowdOptions(o = {}) { Object.assign(OPTS, o); }
/** triangles of the near / far person model */
export function crowdTriangles() { const G = personGeometry(); return { near: G.near.index.count / 3, far: G.far.index.count / 3 }; }
