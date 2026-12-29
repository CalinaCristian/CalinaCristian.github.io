import * as THREE from '../vendor/three.module.min.js';
import { addPreRenderHook, getVehicleEnvMap } from './vehicles.js';
import { P, NEUTRAL, crowdTints } from './crowd-shading.js';
import { CROWD_FACE } from './crowd-face.js';
import { CROWD_FABRIC } from './crowd-fabric.js';

// ============================================================================
//  CROWD — instanced pedestrians (cockpit-ui / vehicles role).
//  One merged ~4.6k-tri person (near) + a ~120-tri person (far), every part tagged with an id; per instance: pose
//  matrix (height and build), clothes / skin / hair / accessory colours, walk phase + amplitude, outfit flags. The body
//  is a set of smooth skins over human cross-sections (trunk, head, upper / lower arms and legs, hands, feet); garments
//  are the same skins recoloured and stood off the body by the outfit flags, so an outfit costs no triangles. Walk cycle
//  (hips, knees, shoulders, elbows, counter-turning trunk) in the vertex shader. Culled per render (frustum + distance)
//  in the shared Scene pre-render hook of vehicles.js, so a whole crowd = 2 draw calls (+ shadow pass for the near one).
//  Local frame: feet at y = 0, faces −z (like the vehicles), 1.75 m at scale 1.
// ============================================================================

// limbs (aLimb): 0 none, 1/2 left/right leg, 3/4 left/right arm, 5/6 left/right hand (+ hand-held props), 7/8 left/right
// shoe. A limb bends smoothly over the ±6-7 cm around its knee / elbow (crowdPose), so each is one skin without a seam. Joints (rest pose, arms hanging): hip (±0.09, 0.90), knee (±0.09, 0.50),
// shoulder (±0.185, 1.43), elbow (±0.19, 1.13), wrist (±0.19, 0.872), knuckles 0.79. The hand hangs with the palm toward
// the thigh (−x for the right hand), the fingers down (−y) and the thumb to the front (−z); its fingers curl toward the
// palm about the knuckles (grip, rad) and a closed fist (grip 2.8) leaves a 3 cm tunnel along z at (±GRIP_X, GRIP_Y):
// a shaft held in the fist runs through it. Everything a hand holds is modelled in this rest frame of the right hand
// with limb id 6, so it follows the wrist, the elbow and the shoulder (and the shadow and normal passes) with the hand.
const HIP_X = 0.09, HIP_Y = 0.9, KNEE_Y = 0.5, SHOULDER_X = 0.185, SHOULDER_Y = 1.43, ELBOW_X = 0.19, ELBOW_Y = 1.13, WRIST_Y = 0.872, KNUCKLE_Y = 0.79, FINGERS = 0.094, GRIP_X = 0.156, GRIP_Y = 0.79, PALM_X = 0.171;
export const CROWD_FLAGS = { coat: 1, umbrella: 2, hat: 4, bag: 8, worker: 16, shortSleeves: 32, phone: 64, camera: 128, flag: 256, guitar: 512, fan: 1024,
    longCoat: 2048, skirt: 4096, shorts: 8192, longHair: 16384, tiedHair: 32768, buzzCut: 65536, scarf: 131072, tights: 262144,
    female: 524288 };
/** idle poses (crowd.set(i, { pose })): shader-driven, 'walk' = the walk cycle (amp), others hold / loop on their own */
const CROWD_POSES = { walk: 0, stand: 0, sit: 1, phone: 2, photo: 3, wave: 4, point: 5, flag: 6, talk: 7, guitar: 8, umbrella: 9, cheer: 10, play: 11, sitground: 12, toast: 13, ride: 14, skate: 15, reach: 16 }; // play: seated at a board game, the palms on the thighs, the head bowed over the board (thinking); reach: the same, leaning and rising as far as uCrowdReach says (crowdReachBody), the right arm folded away while the board arm (spots/board-hands.js crowdSeat) reaches from its shoulder; sitground: on the ground / a blanket, knees up, leaning on the hands; toast: seated, the right fist raised with a mug in it
/** hand-held props (crowd.set(i, { prop })) → flag bits */
/** the 'ride' pose against the rental bike of spots/bike.js (its frame: forward −z, ground y = 0; all in metres at
 *  scale 1): where the hips sit over the saddle, the crank (the pedal mesh turns about CRANK_Y / CRANK_Z, `phase` is its
 *  rotation.x; the ankle rides FOOT_Y above and FOOT_Z behind the pedal's axle, the shin is SHIN long from the knee to
 *  the ankle at ANKLE), the lean to the bar and the arm that puts the fist round the grip at (±0.225, 1.08, −0.40). */
export const RIDE = { HIP_Y: 0.96, HIP_Z: 0.2, CRANK_Y: 0.32, CRANK_Z: 0.02, CRANK_R: 0.14, SHIN: 0.42, ANKLE: 0.08, FOOT_Y: 0.1, FOOT_Z: 0.1, LEAN: 0.42, HEAD: 0.34, SPLAY: 0.2, KNEES: 0.09,
    ARM_PITCH: 0.924, ARM_ROLL: 0.018, ARM_ELBOW: 0.703, ARM_YAW: -0.054, ARM_WRIST: [-0.047, -1.602, -0.329] };
/** the 'skate' pose (15): `phase` is the stroke (one turn = a push of the right leg, then of the left), `amp` is
 *  style + stride: its whole part is what the arms do (SKATE_STYLE), its fraction (0 … 0.99) how hard the skater strides
 *  (0 = a two-foot glide, knees a little bent; 1 = full strokes, deep in the knees, the trunk well forward). The feet
 *  stand on blades BLADE high (the figure is lifted by it), in boots instead of shoes. */
export const SKATE_STYLE = { swing: 0, behind: 1, rail: 2, handLeft: 3, handRight: 4, stumble: 5, plough: 6 };
export const SKATE_POSE = { BLADE: 0.05, RAIL_REACH: 0.62 };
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
        // Two byte ids and three tint bytes occupy less than the two original floats.
        g.setAttribute('aPart', new THREE.Uint8BufferAttribute(this.part, 1));
        g.setAttribute('aLimb', new THREE.Uint8BufferAttribute(this.limb, 1));
        g.setAttribute('color', crowdTints(this));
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
const GUITAR = [0.07, 1.0, -0.185], GUITAR_TILT = 0.437;   // guitar body centre; the neck rises to the player's left at this angle
let GEO = null;
// A separate batch for nearby performers keeps this detail off every other
// pedestrian. The neck runs down local -X, with the soundboard facing -Z.
// 25.4" scale, nut to saddle, with a 14th fret neck joint.
let guitarMesh;
function acousticGuitar() {
    if (guitarMesh) return guitarMesh;
    const b=new PBatch(), box=new THREE.BoxGeometry(1,1,1);
    const root=TM(...GUITAR,1,1,1,0,0,-GUITAR_TILT);
    const add=(g,m,part)=>b.add(g,root.clone().multiply(m),part);
    const block=(x,y,z,w,h,d,part=P.GUITARNECK)=>add(box,TM(x,y,z,w,h,d),part);
    const shape=new THREE.Shape();
    shape.moveTo(-.238,0);
    shape.bezierCurveTo(-.247,.167,-.124,.18,-.053,.141);
    shape.bezierCurveTo(.03,.104,.047,.196,.144,.188);
    shape.bezierCurveTo(.24,.179,.263,.117,.263,0);
    shape.bezierCurveTo(.263,-.117,.24,-.179,.144,-.188);
    shape.bezierCurveTo(.047,-.196,.03,-.104,-.053,-.141);
    shape.bezierCurveTo(-.124,-.18,-.247,-.167,-.238,0);
    const hole=new THREE.Path();
    hole.absarc(-.052,0,.051,0,2*Math.PI,false);
    shape.holes.push(hole);
    const shell=new THREE.ExtrudeGeometry(shape,{depth:.098,curveSegments:8,bevelEnabled:false});
    add(shell,TM(0,0,-.046),(_x,_y,z)=>z<GUITAR[2]-.045 ? P.GUITAR : P.GUITARNECK);
    add(new THREE.CircleGeometry(.075,32),TM(-.052,0,-.029,1,1,1,0,Math.PI),P.SOUNDHOLE);
    for(const [inner,outer,part] of [[.051,.055,P.BINDING],[.055,.059,P.GUITARNECK],[.059,.061,P.BINDING]]) {
        add(new THREE.RingGeometry(inner,outer,40),TM(-.052,0,-.0467,1,1,1,0,Math.PI),part);
    }
    block(.132,0,-.050,.032,.146,.009);
    block(.124,0,-.056,.004,.069,.004,P.BINDING);
    block(-.38,0,-.034,.29,.048,.028);
    block(-.312,0,-.049,.419,.053,.005);
    block(-.521,0,-.054,.005,.045,.006,P.BINDING);
    block(-.59,0,-.036,.14,.069,.021);
    for (let i=1;i<=20;i++) {
        const x=.124-.645*Math.pow(2,-i/12);
        block(x,0,-.052,.0016,.052,.0015,P.FRET);
        if ([3,5,7,9,12,15,17].includes(i)) block(x-.008,0,-.052,.004,.004,.001,P.BINDING);
    }
    const line=(x,y,x1,y1,d,part)=>{
        add(box,TM((x+x1)/2,(y+y1)/2,-.058,Math.hypot(x1-x,y1-y),d,d,0,0,Math.atan2(y1-y,x1-x)),part);
    };
    for (let i=0;i<6;i++) {
        const y=(i-2.5)*.0076, s=i<3?-1:1;
        const x=-.559-(i<3?i:5-i)*.037;
        block(x,s*.031,-.043,.009,.025,.009,P.FRET);
        block(x,s*.044,-.043,.017,.009,.01,P.BINDING);
        block(x,s*.022,-.052,.009,.009,.015,P.FRET);
        line(x,s*.022,-.521,y,.0014,P.FRET);
        // Slightly exaggerated gauge for subpixel visibility in the market.
        line(-.521,y,.132,(i-2.5)*.011,.00165+i*.00017,P.STRING);
    }
    return guitarMesh=b.build();
}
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
        // a skate's blade under the shoe (pose 'skate' only): the runner and its two stanchions
        b.add(BOX, TM(hx, -0.036, -0.062, 0.007, 0.028, 0.3), P.BLADE, R ? 8 : 7);
        for (const bz of [0.03, -0.13]) b.add(BOX, TM(hx, -0.012, bz, 0.016, 0.03, 0.05), P.BLADE, R ? 8 : 7);
        // leg in one skin, ankle → calf → knee → thigh → hip (the shader bends it over the rings around the knee); the hem of
        // a pair of shorts is at 0.60
        b.add(loft([[0.068, 0.035, 0.037, hx, 0.004], [0.12, 0.035, 0.038, hx, 0.004], [0.26, 0.043, 0.047, hx, 0.008], [0.39, 0.051, 0.056, hx, 0.011], [0.45, 0.05, 0.054, hx, 0.006], [0.5, 0.053, 0.056, hx, 0.001], [0.55, 0.056, 0.059, hx, 0], [0.595, 0.058, 0.062, hx, 0], [0.605, 0.0585, 0.0625, hx, 0], [0.73, 0.073, 0.078, hx, 0.002], [0.85, 0.08, 0.09, hx, 0.004], [0.93, 0.078, 0.086, s * 0.086, 0.006]], 8, { capB: 0.945 }),
            I4, (x, y) => y > 0.6 ? P.THIGH : P.LEG, R ? 2 : 1);
        // arm in one skin, wrist → elbow → deltoid over the shoulder joint; a T-shirt sleeve ends at 1.28
        b.add(loft([[0.865, 0.024, 0.029, ax, -0.002], [0.91, .029, .032, ax], [.931, .034, .036, ax], [0.96, .033, .035, ax], [1.04, 0.039, 0.041, ax], [1.09, 0.039, 0.041, ax], [1.13, 0.038, 0.04, ax], [1.17, 0.039, 0.041, ax], [1.22, 0.041, 0.044, ax], [1.27, 0.044, 0.047, s * 0.189], [1.28, 0.0445, 0.0475, s * 0.189], [1.364, .05, .067, s * .184], [1.397, .053, .07, s * .180], [1.422, .049, .062, s * .174], [1.439, .04, .052, s * .162]], 10, { capB: 1.448 }),
            I4, (x, y) => y > 1.275 ? P.SLEEVE : P.ARM, R ? 4 : 3);
        // Resting fingers taper individually and keep the shared knuckle
        // pivot so the phone, guitar, camera and handlebars still fit.
        const hand = R ? 6 : 5;
        b.add(loft([[.88,.02,.025,ax,-.002], [.841,.021,.036,ax,-.006],
            [.803,.019,.042,ax,-.01], [.777,.015,.038,ax,-.011]], 8,
            { capB: .771 }), I4, P.SKIN, hand);
        for (let i = 0; i < 4; i++) {
            const z = -.04 + i * .0194, tip = [.710,.699,.707,.725][i];
            b.add(loft([[.789,.014,.011,ax,z], [.749,.01,.009,ax-s*.003,z-.003],
                [tip,.007,.007,ax-s*.01,z-.004]], 5, { capB: tip-.005 }), I4, P.SKIN, hand);
        }
        b.add(loft([[.846,.011,.012,ax,-.03], [.811,.014,.014,ax-s*.009,-.046],
            [.778,.009,.009,ax-s*.014,-.057]], 6, { capB: .769 }), I4, P.THUMB, hand);
    }
    // trunk in one skin: hips, waist, ribcage, shoulders sloping into the neck. Below the belt it is the trousers (or the
    // lower part of a jacket: P.PELVIS), above it the shirt; the crotch stays trousers.
    b.add(loft([[0.86, 0.13, 0.05, 0, 0.02], [0.875, 0.158, 0.076, 0, 0.014], [0.93, 0.161, 0.093, 0, 0.01], [0.995, 0.149, 0.098, 0, 0.006], [1.005, 0.16, 0.107, 0, 0.005], [1.048, .164, .11, 0, .004], [1.078, .155, .101, 0, .004], [1.116, 0.153, 0.1, 0, 0.002], [1.22, 0.156, 0.104, 0, -0.003], [1.33, 0.17, 0.111, 0, -0.006], [1.405, 0.179, 0.109, 0, 0], [1.448, 0.169, 0.084, 0, 0.004], [1.469, 0.104, 0.071, 0, 0.008], [1.491, 0.063, 0.062, 0, 0.01]], 12, { capA: 0.85, capB: 1.493, e: 0.86 }),
        I4, (x, y) => y < 0.87 ? P.BOTTOM : y < 1.0 ? P.PELVIS : P.TOP);
    // A single surface from the collar to the crown. Every ring gives
    // height, width radius, centre depth, nape and five frontal depths in
    // millimetres. Extra sections round the chin, lips and underside of the
    // nose. The rear of the jaw rises into the nape with no exposed join.
    const profile = [
        [1440,101, 12, 78,54,54,53,49,39],
        [1481, 66, 10, 70,50,50,49,45,36],
        [1503, 54,  8, 65,49,48,46,43,35],
        [1515, 52,  7, 63,53,53,51,46,36],
        [1521, 52,  5, 62,73,72,69,56,40],
        [1525, 53,  3, 62,88,87,82,66,43],
        [1532, 55,  1, 63,94,93,90,77,51],
        [1541, 57, -1, 64,95,94,91,79,57],
        [1553, 61, -5, 67,92,92,91,81,63],
        [1560, 63, -6, 70,95,95,93,84,68],
        [1567, 65, -7, 73,99,98,96,86,72],
        [1574, 66, -8, 76,97,97,96,87,74],
        [1580, 67, -8, 79,101,100,97,88,76],
        [1587, 69, -8, 82,98,98,96,89,78],
        [1597, 71, -7, 85,97,97,95,90,80],
        [1601, 72, -7, 86,104,106,99,90,80],
        [1605, 73, -7, 87,114,110,99,90,80],
        [1610, 74, -6, 89,116,109,98,90,80],
        [1616, 75, -5, 91,113,105,96,89,80],
        [1627, 76, -3, 94,105,99,93,89,79],
        [1643, 77,  0, 98,96,93,88,85,76],
        [1651, 77,  1,100,95,94,92,88,78],
        [1662, 77,  2,101,98,97,95,91,80],
        [1680, 76,  3,101,96,95,93,89,78],
        [1697, 74,  4, 98,90,89,87,84,73],
        [1727, 63,  6, 89,77,76,75,69,59],
    ];
    const angles = [0, 6, 12, 24, 40, 56, 73, 90, 114, 145, 180].map(a => a * Math.PI / 180);
    const head = loft(profile.map(([y, w]) => [y / 1000, w / 1000]), 20, { capB: 1.752, warp(p, r, a) {
        const i = Math.round(a * 10 / Math.PI), col = Math.min(i, 20 - i), theta = angles[col];
        const row = profile[r], [y, width, centre, rear] = row;
        p[0] = width * Math.sin(theta) * (i > 10 ? -1 : 1) / 1000;
        p[2] = (col < 5 ? -row[4 + col] : centre - (rear - centre) * Math.cos(theta)) / 1000;
        p[1] += .012 * sstep(1499, 1536, y) * (1 - sstep(1537, 1602, y)) * sstep(.6, 1.95, theta);
        if (r === 15 && !col) p[1] -= .002;
    } });
    // Mirror paired normals across the sagittal plane so fine ridges
    // shade symmetrically, including the near-horizontal nostril base.
    const normal = head.attributes.normal;
    for (let r = 0; r < profile.length; r++) for (let k = 0; k <= 9; k++) {
        const i = r * 20 + k, j = r * 20 + (20 - k) % 20;
        const nose = r >= 15 && r <= 19 && k <= 1;
        const n = new THREE.Vector3((normal.getX(i) - normal.getX(j)) * (nose ? .45 : 1),
            (normal.getY(i) + normal.getY(j)) * (nose ? .24 : 1), normal.getZ(i) + normal.getZ(j)).normalize();
        // Lip and cheek details already have fine shading in the albedo.
        // Smooth the coarse ring normals into the broader facial planes so
        // a side light doesn't draw horizontal stripes across the jaw.
        if (r >= 5 && r <= 23 && k <= 5) {
            const cheek = new THREE.Vector3(Math.sin(angles[k]), (profile[r][0] - 1628) / 240, -Math.cos(angles[k])).normalize();
            n.lerp(cheek, nose ? .38 : r < 7 ? .57 : .76).normalize();
        }
        normal.setXYZ(i, n.x, n.y, n.z); normal.setXYZ(j, -n.x, n.y, n.z);
    }
    b.add(head, I4, P.SKIN);
    for (const s of [-1, 1]) {
        const ear = loft([[1.59,.003,.006,s*.071,0], [1.6,.006,.011,s*.073,.002],
            [1.626,.008,.017,s*.075,.009], [1.641,.007,.016,s*.074,.012], [1.649,.005,.011,s*.074,.013]],
            9, { capA: 1.587, capB: 1.653 });
        // Relief is already present on the pinna. Soften its edge against
        // the temple to prevent a second dark outline around the ear.
        const en = ear.attributes.normal;
        for (let i = 0; i < en.count; i++) {
            const n = new THREE.Vector3(s, en.getY(i) * .28, en.getZ(i) * .32).normalize();
            en.setXYZ(i, n.x, n.y, n.z);
        }
        b.add(ear, I4, P.SKIN);
    }
    // Seat the roots inside the skull. The next row follows the curved
    // temples, leaving the ears exposed. Sweep the crest away from the part.
    const hairline = (p, r, a) => {
        const x = Math.cos(a), front = Math.max(0, -Math.sin(a)), back = Math.max(0, Math.sin(a));
        const part = Math.exp(-((x - .48) ** 2) * 42);
        const line = .049 * Math.sqrt(front) + front * (.004 * x + .005 * part)
            - .048 * back + .001 * Math.sin(a * 8);
        if (r < 5) {
            p[1] += line * [1, 1, .81, .54, .25][r];
            p[2] -= back * [.023, .016, .009, .004, .001][r];
        } else {
            p[1] += -.005 * x - front * part * .004 + .0013 * Math.sin(7 * a + r * .5);
            p[0] -= .003;
        }
    };
    const scalp = loft([[1.643,.073,.088,0,.005], [1.652,.077,.092,0,.006],
        [1.666,.079,.096,0,.006], [1.683,.080,.100,0,.007],
        [1.703,.079,.101,0,.007], [1.728,.073,.095,0,.006],
        [1.741,.063,.082,0,.005], [1.752,.049,.064,0,.004],
        [1.759,.029,.04,0,.004]], 30,
        { a0: -Math.PI / 2, a1: 1.5 * Math.PI, capB: 1.763, warp: hairline });
    // The roots meet the forehead at a grazing angle. Use the skull's normal
    // there, otherwise the inward-facing root row casts a dark band.
    const sn = scalp.attributes.normal, sp = scalp.attributes.position, n = new THREE.Vector3();
    for (let i = 0; i < 150; i++) {
        n.set(sp.getX(i) * 1.32, (sp.getY(i) - 1.661) * .79, sp.getZ(i) - .006).normalize();
        sn.setXYZ(i, n.x, n.y, n.z);
    }
    b.add(scalp, I4, P.HAIR);
    // Keep the ear and cheek clear. These locks sit behind the ear, then
    // sweep forward around the neck as they approach the shoulders.
    b.add(loft([[1.713,.071,.087,0,.01], [1.657,.078,.102,0,.013],
        [1.609,.083,.104,0,.017], [1.546,.087,.102,0,.02],
        [1.477,.097,.103,0,.025], [1.41,.112,.106,0,.027]], 22,
        { a0: 0, a1: Math.PI, warp(p, r, a) {
            const edge = Math.abs(Math.cos(a)) ** 5, taper = (r / 5) ** 3;
            p[1] += taper * (.025 * Math.sin(18 * a) + .018 * Math.cos(5 * a) + edge * .057);
            p[0] *= 1 + .027 * Math.sin(15 * a + r * .5) - edge * [.06,.15,.14,.085,.09,.31][r];
            p[2] += edge * [.012,.022,.016,.002,-.014,-.022][r];
        } }), I4, P.LONGHAIR);
    b.add(loft([[1.71, 0.02, 0.02, 0, 0.1], [1.65, 0.03, 0.032, 0, 0.122], [1.55, 0.024, 0.026, 0, 0.128], [1.47, 0.009, 0.011, 0, 0.122]], 5, { capA: 1.72, capB: 1.46 }), I4, P.TIEDHAIR);
    // fan scarf / winter scarf around the neck, ends hanging down the front (fans); face-paint stripe (tricolour)
    b.add(loft([[1.465, 0.082, 0.08, 0, 0.01], [1.5, 0.088, 0.088, 0, 0.008], [1.537, 0.072, 0.074, 0, 0.006]], 8), I4, P.SCARF);
    for (const sx of [-1, 1]) b.add(BOX, TM(sx * 0.045, sx > 0 ? 1.33 : 1.355, -0.128, 0.065, sx > 0 ? 0.3 : 0.25, 0.012, 0.1, 0, 0), P.SCARFEND);   // (one end a little longer)
    b.add(BOX, TM(-0.047, 1.612, -0.079, 0.04, 0.013, 0.008, 0, 0.62, 0), P.PAINT);
    // outfit pieces (hidden unless their flag is set)
    b.add(loft([[.52,.205,.17,0,.006], [.62,.198,.157,0,.006], [.8,.186,.142,0,.006], [.955,.184,.134,0,.006]],
        24, { e: .9, warp(p, r, a) {
            const pleat = (1 - r / 3) * Math.sin(a * 9 + r * .2);
            p[2] *= 1 + .05 * pleat; p[1] += .006 * pleat;
        } }), I4, P.SKIRT);
    b.add(loft([[1.452, 0.088, 0.08, 0, 0.012], [1.518, 0.067, 0.068, 0, 0.014]], 8), I4, P.COAT);  // coat collar
    const brim = (lift) => (p, r, a) => { if (r === 0) p[1] += lift * sstep(0.1, 0.8, -Math.sin(a)) - 0.02 * sstep(0.2, 0.9, Math.sin(a)); };
    b.add(loft([[1.662, 0.089, 0.109, 0, 0.009], [1.712, 0.091, 0.111, 0, 0.009], [1.752, 0.078, 0.095, 0, 0.008], [1.781, 0.045, 0.055, 0, 0.008]], 10, { capB: 1.792, warp: brim(0.036) }), I4, P.HAT); // knit beanie, pulled down over the ears and the nape
    b.add(loft([[1.03, 0.105, 0.05, 0, 0.165], [1.09, 0.13, 0.066, 0, 0.172], [1.3, 0.125, 0.064, 0, 0.168], [1.39, 0.09, 0.045, 0, 0.155]], 8, { capA: 1.02, capB: 1.4, e: 0.75 }), I4, P.BAG); // backpack
    // umbrella: the shaft through the right fist, the canopy 0.68 m above it (toward the thumb, which is up in the pose)
    b.add(loft([[0.68, 0.52], [0.81, 0.37], [0.89, 0.17]], 10, { capB: 0.925 }), TM(GRIP_X, GRIP_Y, -0.01, 1, 1, 1, -Math.PI / 2), P.UMBRELLA, 6);
    b.add(taper(0.012, 0.012, -0.1, 0.91, 4), TM(GRIP_X, GRIP_Y, -0.01, 1, 1, 1, -Math.PI / 2), P.POLE, 6);
    b.add(loft([[1.7, 0.114, 0.137, 0, -0.006], [1.708, 0.094, 0.114, 0, 0.006], [1.76, 0.086, 0.104, 0, 0.006], [1.798, 0.05, 0.06, 0, 0.006]], 10, { capB: 1.81 }), I4, P.HELMET); // hard hat with a brim
    // phone: lying in the right palm, its lower end at the heel of the hand, the fingers behind it and the screen out of the palm
    b.add(BOX, TM(PALM_X - 0.0065, 0.8, -0.012, 0.009, 0.145, 0.07), P.PHONE, 6);
    b.add(BOX, TM(PALM_X - 0.012, 0.8, -0.012, 0.002, 0.128, 0.06), P.SCREEN, 6);
    // camera between the palms (pose 'photo': the hands upright at the face, so its top is −y here and its lens +z)
    b.add(BOX, TM(PALM_X - 0.065, 0.812, 0, 0.13, 0.085, 0.075), P.CAMERA, 6);
    b.add(taper(0.028, 0.028, -0.025, 0.025, 8), TM(PALM_X - 0.065, 0.812, 0.0625, 1, 1, 1, Math.PI / 2, 0, 0), P.CAMERA, 6);
    // guide flag: the pole through the right fist, the cloth at its top
    b.add(taper(0.012, 0.012, -0.22, 1.25, 4), TM(GRIP_X, GRIP_Y, -0.01, 1, 1, 1, -Math.PI / 2), P.FLAGPOLE, 6);
    b.add(BOX, TM(GRIP_X + 0.182, GRIP_Y, -1.1, 0.34, 0.008, 0.3), P.FLAGCLOTH, 6);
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
    f.add(new THREE.ConeGeometry(0.5, 0.26, 6, 1, true), TM(GRIP_X, GRIP_Y, -0.78, 1, 1, 1, -Math.PI / 2), P.UMBRELLA, 6);   // (held like the near one)
    f.add(loft([[-0.22, 0.012], [1.25, 0.012]], 3), TM(GRIP_X, GRIP_Y, -0.01, 1, 1, 1, -Math.PI / 2), P.FLAGPOLE, 6);
    for (const d of [-1, 1]) f.add(new THREE.PlaneGeometry(0.34, 0.3), TM(GRIP_X + 0.182, GRIP_Y, -1.1, 1, 1, 1, d * Math.PI / 2), P.FLAGCLOTH, 6);   // (two quads back to back; the triangles saved are the phone's)
    for (const d of [-1, 1]) f.add(new THREE.PlaneGeometry(0.07, 0.145), TM(PALM_X - 0.0065, 0.8, -0.012, 1, 1, 1, 0, d * Math.PI / 2), P.PHONE, 6);
    GEO = { near, far: f.build() };
    return GEO;
}

// ---------------------------------------------------------------------------
//  Material: MeshStandard + per-instance colours / anim / flags; skeleton-free poses in the vertex shader
// ---------------------------------------------------------------------------
let DEPTH = null;
const crowdMaterials = new Map();
const UTIME = { value: 0 }, UREACH = { value: new THREE.Vector4(0, 1.5, 0.45, 0) }; // (the figure in pose 'reach': lean, hip angle, hip drop, slide; crowdReachBody)
// The same joints drive colour, normal and shadow passes. Only active
// impacts lease a row. Regular walkers keep their cheap procedural poses.
const fallPalette = { value: null }, freeRows = [];
let nextRow = 0;
function writeFall(row, bones) {
    if (row == null) row = freeRows.pop() ?? nextRow++;
    const old=fallPalette.value;
    if (!old || row>=old.image.height) {
        const height=old ? old.image.height*2 : 16;
        const data=new Float32Array(height*80);
        if (old) { data.set(old.image.data); old.dispose(); }
        fallPalette.value=new THREE.DataTexture(data,20,height,THREE.RGBAFormat,THREE.FloatType);
    }
    fallPalette.value.image.data.set(bones,row*80);
    fallPalette.value.needsUpdate=true;
    return row;
}
const GLSL_HEAD = `
${Object.entries(RIDE).map(([k, v]) => `    #define RIDE_${k} ${Array.isArray(v) ? `vec3(${v.map((n) => n.toFixed(3)).join(', ')})` : v.toFixed(3)}`).join('\n')}
    attribute float aPart; attribute float aLimb; attribute vec4 aAnim;
    uniform float uCrowdTime; uniform vec4 uCrowdReach;
    uniform highp sampler2D uFall;
    vec3 crRotate(vec4 q, vec3 v) {
        return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v);
    }
    vec3 fallPose(vec3 p, inout vec3 n) {
        int row=int(-aAnim.y-.5);
        bool leg=aLimb<2.5 || aLimb>6.5;
        int a=aLimb<.5 ? 0 : (leg ? 2 : 6) + (mod(aLimb,2.)<.5 ? 2 : 0);
        float t=a==0 ? smoothstep(1.47,1.54,p.y) :
            (1.-(leg ? smoothstep(.43,.57,p.y) : smoothstep(1.07,1.19,p.y)));
        vec4 qa=texelFetch(uFall,ivec2(2*a,row),0);
        vec4 qb=texelFetch(uFall,ivec2(2*a+2,row),0);
        vec3 va=texelFetch(uFall,ivec2(2*a+1,row),0).xyz;
        vec3 vb=texelFetch(uFall,ivec2(2*a+3,row),0).xyz;
        n=mix(crRotate(qa,n),crRotate(qb,n),t);
        return mix(crRotate(qa,p)+va,crRotate(qb,p)+vb,t);
    }
    float flagOn(float flags, float bit) { return mod(floor(flags / bit), 2.0); }
    mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
    mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
    mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
    // joints: arm = (shoulder pitch [+ forward], shoulder roll [+ outward], elbow [+ forearm forward]); leg = (hip pitch, knee)
    float cIs(float p, float id) { return 1.0 - step(0.5, abs(p - id)); }
    float cSit(float p) { return max(max(max(cIs(p, 1.0), cIs(p, 11.0)), cIs(p, 13.0)), cIs(p, 16.0)); }
    float cGround(float p) { return cIs(p, 12.0); }
    // ride (pose 14): on a bike's saddle, hands on the grips, feet on the pedals. Its amplitude is not a walk: 0 → 1 eases
    // from standing beside the bike into the riding pose (mounting / dismounting), 1 → 2 puts the left foot down (stopped);
    // the phase is the crank angle (the bike's pedal mesh: rotation.x), so the feet turn with the pedals
    float crRide() { return cIs(aAnim.w, 14.0) * clamp(aAnim.y, 0.0, 1.0); }
    float crFootDown() { return cIs(aAnim.w, 14.0) * clamp(aAnim.y - 1.0, 0.0, 1.0); }
    // skate (pose 15): amp = style + stride (see SKATE_STYLE); the phase is the stroke
    float crSkate() { return cIs(aAnim.w, 15.0); }
    float skStyle() { return floor(aAnim.y + 0.0005); }
    float skK() { return crSkate() * clamp((aAnim.y - skStyle()) * 1.0101, 0.0, 1.0); }
    float skLean() { float st = skStyle(); return crSkate() * (0.1 + 0.3 * skK() + 0.14 * cIs(st, 1.0) - 0.12 * cIs(st, 5.0)) * (1.0 - 0.55 * cIs(st, 2.0)); }
    // one leg of the stroke: it pushes out to the side and back while sin(phase) > 0 for it and carries the skater, deeper in the knee, while the other pushes
    void skLeg(float side, out float hip, out float knee, out float splay, out float toe, out float ankle) {
        float k = skK(), st = skStyle(), ph = aAnim.x + (side < 0.0 ? 3.14159265 : 0.0), sn = sin(ph);
        float e = max(0.0, sn); e = e * e * (3.0 - 2.0 * e); float eo = max(0.0, -sn); eo = eo * eo * (3.0 - 2.0 * eo);
        float rec = max(0.0, sn) * max(0.0, -cos(ph)) * 2.0;
        hip = 0.3 + 0.25 * k + 0.2 * k * eo; knee = -(0.5 + 0.35 * k + 0.35 * k * eo);
        hip = mix(hip, -0.25, k * e) + 0.1 * k * rec; knee = mix(knee, -0.15, k * e) - 0.5 * k * rec;
        splay = 0.02 + 0.48 * k * e; toe = 0.5 * k * e;
        if (cIs(st, 6.0) > 0.5) { hip = 0.5; knee = -0.75; splay = 0.3; toe = -0.42; }                           // the snow-plough: feet wide, toes in, on the inside edges
        if (cIs(st, 5.0) > 0.5) { hip = 0.1 + 0.3 * step(0.0, side); knee = -0.3 - 0.4 * step(side, 0.0); splay = 0.2; toe = 0.0; } // a stumble: the feet apart, one ahead
        ankle = -(hip + knee) * (1.0 - 0.6 * k * e);
    }
    float skReach(float hip, float knee, float splay) { return (0.4 * cos(hip) + 0.5 * cos(hip + knee)) * cos(splay); }
    // how far the hips come down so that the lower foot stays on the ice
    float skDrop() { float h, kn, sp, t, a; skLeg(-1.0, h, kn, sp, t, a); float l = skReach(h, kn, sp); skLeg(1.0, h, kn, sp, t, a); return 0.9 - max(l, skReach(h, kn, sp)); }
    float crAmp() { return max(0.,aAnim.y) * (1.0 - cIs(aAnim.w, 14.0)) * (1.0 - cIs(aAnim.w, 15.0)); }
    // what the right hand is busy with: a camera, a flag, a guitar or a phone being used (poses 'phone' / 'photo') keep the
    // umbrella closed, and so do both hands on a bike's bar; under an open umbrella a phone stays in the pocket; otherwise a phone in the hand is read
    // (standing, walking or sitting)
    float crUmb() { float fl = aAnim.z, pose = aAnim.w; return (1.0 - cIs(pose, 14.0)) * (1.0 - cIs(pose, 15.0)) * max(flagOn(fl, 2.0), cIs(pose, 9.0)) * (1.0 - max(max(flagOn(fl, 128.0), flagOn(fl, 256.0)), max(flagOn(fl, 512.0), flagOn(fl, 64.0) * max(cIs(pose, 2.0), cIs(pose, 3.0))))); }
    float crPhone() { float pose = aAnim.w; return flagOn(aAnim.z, 64.0) * (1.0 - flagOn(aAnim.z, 128.0)) * (1.0 - crUmb()) * max(max(cIs(pose, 0.0), cIs(pose, 1.0)), max(cIs(pose, 2.0), cIs(pose, 3.0))); }
    float crRead() { float pose = aAnim.w; return max(cIs(pose, 2.0), crPhone() * max(cIs(pose, 0.0), cIs(pose, 1.0))); }
    float crFlag() { return max(cIs(aAnim.w, 6.0), flagOn(aAnim.z, 256.0) * cIs(aAnim.w, 0.0)); }
    // the head bows to what the hands are doing (rad): a phone being read, a board game, the strings
    float crHeadPitch() { float pose = aAnim.w; return -RIDE_HEAD * crRide() - 0.8 * skLean() + crRead() * (0.3 + 0.12 * cIs(pose, 2.0)) + 0.2 * cIs(pose, 3.0) * crPhone() + 0.3 * (cIs(pose, 11.0) + cIs(pose, 16.0)) + 0.14 * cIs(pose, 8.0); }
    // arm = shoulder (pitch [+ forward], roll [+ outward], yaw [+ inward, about the hanging arm]), elbow [+ forearm forward],
    // wrist wr = (tilt toward the thumb side [same sense as the elbow], supination [+ palm up / forward], flexion [+ toward the palm]),
    // grip = how far the fingers are curled (0 flat … 2.8 a fist)
    void armJoints(float side, out float pitch, out float roll, out float elbow, out float yaw, out vec3 wr, out float grip) {
        float pose = aAnim.w, fl = aAnim.z, t = uCrowdTime + aAnim.x * 0.37, sw = sin(aAnim.x) * crAmp(), R = step(0.0, side);
        float idle = 1.0 - min(1.0, crAmp() * 4.0);
        // relaxed: arms along the body, slight sway; walking: each arm swings against its own leg and its elbow bends as it comes forward
        pitch = 0.03 - side * sw * 0.34 + idle * sin(t * 1.3 + side) * 0.035; roll = 0.05 - 0.02 * idle; elbow = 0.2 + crAmp() * (0.1 + 0.3 * max(0.0, -side * sin(aAnim.x + 0.5))) + idle * 0.05; yaw = 0.0;
        wr = vec3(0.0); grip = 0.45;
        if (cIs(pose, 10.0) > 0.5) { pitch = 2.7 + sin(t * 6.0 + side) * 0.12; roll = -0.32; elbow = 0.3 + max(0.0, sin(t * 6.0)) * 0.3; grip = 2.6; } // cheer: both fists up, the arms in a V
        if (crUmb() > 0.5 && R > 0.5) { pitch = -0.15; roll = 0.0; elbow = 2.0; yaw = 0.3; wr = vec3(-0.17, 0.0, 0.0); grip = 2.8; } // umbrella: the fist at the chest, the shaft upright in it, leaning a little to the shoulder (pitch + elbow + tilt = 90° upright)
        if (cIs(pose, 1.0) > 0.5) { pitch = -0.05; roll = 0.0; elbow = 1.2; yaw = 0.25; wr = vec3(0.0, -1.2, 0.0); grip = 0.6; } // sit: the palms on the thighs
        if (cGround(pose) > 0.5) { pitch = -0.62; roll = 0.12; elbow = 0.05; yaw = 0.0; }                       // sit on the ground: leaning back on the hands
        if (cIs(pose, 11.0) > 0.5) { pitch = -0.05; roll = 0.0; elbow = 1.2; yaw = 0.25; wr = vec3(0.0, -1.2, 0.0); grip = 0.6; } // play: the palms on the thighs, as sitting (a hand out over the board went into the tabletop)
        if (cIs(pose, 16.0) > 0.5) { pitch = -0.05; roll = 0.0; elbow = 1.2; yaw = 0.25; wr = vec3(0.0, -1.2, 0.0); grip = 0.6; } // reach: the left palm stays on the thigh (the right arm is folded away below)
        if (cIs(pose, 13.0) > 0.5) { if (R > 0.5) { pitch = 2.4 + sin(t * 2.2) * 0.03; roll = 0.1; elbow = 0.5; yaw = 0.0; wr = vec3(0.0); grip = 2.6; } else { pitch = -0.05; roll = 0.0; elbow = 1.2; yaw = 0.25; wr = vec3(0.0, -1.2, 0.0); grip = 0.6; } } // toast: the right fist raised above the head, a mug in it
        if (crRead() > 0.5 && R > 0.5) {                                                                        // reading a phone: the forearm up across the chest, the palm and the screen turned to the eyes
            if (cIs(pose, 2.0) > 0.5) { pitch = 0.18; elbow = 1.86; yaw = 0.44; wr = vec3(0.44, 1.37, -0.14); } else { pitch = 0.15 + sw * 0.03; elbow = 1.69; yaw = 0.4; wr = vec3(0.5, 1.41, -0.06); }
            roll = 0.0; grip = 0.5; }
        if (cIs(pose, 3.0) > 0.5) {
            if (crPhone() > 0.5) { if (R > 0.5) { pitch = 0.46; roll = 0.12; elbow = 1.8; yaw = 0.36; wr = vec3(0.0, -0.14, -0.35); grip = 1.0; } } // phone photo: the phone upright below the chin, 0.35 m ahead, held by its right edge (the hand edge-on to whoever is photographed, the fingers behind its lower part, the thumb in front)
            else { pitch = 1.39; roll = 0.27; elbow = 2.23; yaw = 0.36; wr = vec3(-0.48, -0.36, -0.27); grip = 1.5; } } // camera photo: both palms on the sides of the camera at the eye, the fingers over its top
        if (cIs(pose, 4.0) > 0.5 && R > 0.5) { pitch = 0.1; roll = 1.35; yaw = -1.4; elbow = 1.55 + sin(t * 7.0) * 0.3; grip = 0.15; } // wave: the upper arm out, the forearm up and swinging, the palm forward
        if (cIs(pose, 5.0) > 0.5 && R > 0.5) { pitch = 1.4; roll = 0.1; elbow = 0.15; yaw = -0.15; wr = vec3(0.0, -1.2, 0.0); grip = 0.2; } // point
        if (crFlag() > 0.5 && R > 0.5) { pitch = 0.1; roll = 0.0; elbow = 1.85; yaw = 0.2; wr = vec3(-0.38 + sin(t * 0.9) * 0.04, 0.0, 0.0); grip = 2.8; } // guide flag: the fist at the chest, the pole upright in it (swaying a little), the cloth above the head
        if (cIs(pose, 7.0) > 0.5) {                                                                            // talk: the left arm hangs, the right hand comes up for a phrase, moves a little and settles again
            float g = smoothstep(0.15, 0.75, sin(t * 0.8) * 0.5 + 0.5) * R;
            pitch = mix(0.03 + sin(t * 1.1 + side) * 0.02, 0.2 + sin(t * 1.7) * 0.05, g); roll = 0.05; elbow = mix(0.28, 1.3 + sin(t * 2.3) * 0.12, g); yaw = 0.28 * g; wr = vec3(0.0, 0.9 * g, 0.0); grip = 0.45; }
        if (cIs(pose, 14.0) > 0.5) {                                                                           // ride: both fists round the handlebar grips, palms down
            float k = crRide(); pitch = mix(pitch, RIDE_ARM_PITCH, k); roll = mix(roll, RIDE_ARM_ROLL, k); elbow = mix(elbow, RIDE_ARM_ELBOW, k); yaw = mix(yaw, RIDE_ARM_YAW, k); wr = mix(wr, RIDE_ARM_WRIST, k); grip = mix(grip, 2.6, k); }
        if (cIs(pose, 15.0) > 0.5) {                                                                           // skate: the arms swing across against the pushing leg, or do what the style says
            float k = skK(), st = skStyle(), sk = sin(aAnim.x), fw = -side * sk;
            pitch = 0.12 + 0.6 * k * fw; roll = 0.16 + 0.1 * k * max(0.0, -fw); elbow = 0.3 + 0.35 * k * max(0.0, fw); yaw = 0.45 * k * max(0.0, fw); wr = vec3(0.0); grip = 0.6;
            if (cIs(st, 1.0) > 0.5) { pitch = -0.22; roll = 0.0; elbow = 1.42; yaw = 2.3; grip = 1.2; }                              // the hands on the small of the back
            if (cIs(st, 2.0) > 0.5) { if (R > 0.5) { pitch = 0.1; roll = 0.92; elbow = 0.18; yaw = 0.0; wr = vec3(0.0, -1.2, 0.5); grip = 1.9; } else { pitch = 0.25; roll = 0.6 + 0.08 * sin(t * 2.3); elbow = 0.35; } }   // the right hand on the rail, the left out for balance
            if ((cIs(st, 3.0) > 0.5 && R < 0.5) || (cIs(st, 4.0) > 0.5 && R > 0.5)) { pitch = 0.08; roll = 0.52; elbow = 0.3; yaw = 0.0; wr = vec3(0.0); grip = 1.7; }   // a hand held out to a partner
            if (cIs(st, 5.0) > 0.5) { pitch = 0.5 + 0.3 * sin(t * 11.0 + side); roll = 1.15 + 0.25 * sin(t * 9.0); elbow = 0.5; yaw = 0.0; grip = 0.1; } // a stumble: the arms out and wheeling
            if (cIs(st, 6.0) > 0.5) { pitch = 0.3; roll = 0.5; elbow = 0.45; yaw = 0.0; } }
        if (cIs(pose, 8.0) > 0.5) {                                                                            // guitar: the left fist around the neck, the right hand strumming over the strings
            if (R > 0.5) { pitch = 0.75; roll = 1.05; elbow = 1.37 + sin(t * 9.0) * 0.09; yaw = 0.97; wr = vec3(-0.63, 0.14, 0.4); grip = 0.7; }
            else { pitch = -0.135; roll = 0.42; elbow = 1.38; yaw = 0.0; wr = vec3(0.45, 1.55, 0.91); grip = 2.25; } }
    }
    void legJoints(float side, out float hip, out float knee, out float ankle, out float splay, out float toe) {
        if (crSkate() > 0.5) {
            skLeg(side, hip, knee, splay, toe, ankle);
            return;
        }
        toe = 0.0;
        splay = crRide() * RIDE_KNEES + crFootDown() * step(side, 0.0) * RIDE_SPLAY;
        float pose = aAnim.w, fl = aAnim.z, hem = max(flagOn(fl, 1.0) * flagOn(fl, 2048.0), flagOn(fl, 4096.0));
        // walk: the thigh swings ±0.36 rad about the hip (a 0.6 m step at the 0.9 m leg, so the feet do not slide); the knee
        // folds as the leg leaves the ground and swings through, and is almost straight from heel strike through stance
        float ph = aAnim.x + (side < 0.0 ? 3.14159265 : 0.0), kf = max(0.0, cos(ph + 0.45)); ankle = 0.0;
        hip = crAmp() * (0.04 + 0.36 * sin(ph)) * (1.0 - 0.3 * hem); knee = -crAmp() * (0.07 + 0.85 * kf * sqrt(kf)) * (1.0 - 0.3 * hem);
        if (cSit(pose) > 0.5) { hip = 1.5; knee = -1.5; }                                                       // sit
        if (cIs(pose, 16.0) > 0.5) { hip = uCrowdReach.y; knee = -uCrowdReach.y; }                              // reach: rising off the seat over planted feet (the shins upright)
        if (cGround(pose) > 0.5) { hip = 2.2; knee = -1.6; }                                                     // sit on the ground: knees up, feet flat in front
        if (cIs(pose, 14.0) > 0.5) {                                                                            // ride: the ball of the foot on its pedal (a two-bone reach from the hip to the ankle), or the left foot down on the ground
            float k = crRide(), fd = crFootDown() * step(side, 0.0);
            // the ankle's place for a nearly level foot on the pedal: FOOT_Z behind the pedal's axle, FOOT_Y above it; (y, z) in the bike's frame
            vec2 T = vec2(RIDE_CRANK_Y + side * RIDE_CRANK_R * cos(aAnim.x) + RIDE_FOOT_Y, RIDE_CRANK_Z + side * RIDE_CRANK_R * sin(aAnim.x) + RIDE_FOOT_Z) - vec2(RIDE_HIP_Y, RIDE_HIP_Z);
            float L = min(length(T), 0.4 + RIDE_SHIN - 0.004), a = atan(-T.y, -T.x);                      // a: the reach's angle from straight down, + forward
            float h1 = a + acos(clamp((0.16 + L * L - RIDE_SHIN * RIDE_SHIN) / (0.8 * L), -1.0, 1.0));
            float h2 = a - acos(clamp((RIDE_SHIN * RIDE_SHIN + L * L - 0.16) / (2.0 * RIDE_SHIN * L), -1.0, 1.0));   // the shin's own angle
            h1 = mix(h1, 0.16, fd); h2 = mix(h2, 0.02, fd);
            hip = mix(0.0, h1, k); knee = mix(0.0, h2 - h1, k); ankle = -0.75 * h2 * k * (1.0 - fd); }                // (the foot stays nearly level as the shin swings)
    }
    // 1 on the parts of the trunk that turn with the shoulders (0 at the hips and above the collar)
    float crowdTwist() {
        float tr = max(max(cIs(aPart, 1.0), cIs(aPart, 30.0)), max(max(cIs(aPart, 5.0), cIs(aPart, 8.0)), max(cIs(aPart, 23.0), cIs(aPart, 31.0))));
        return tr * smoothstep(0.92, 1.36, position.y) * (1.0 - smoothstep(1.47, 1.55, position.y));
    }
    // pose a rest-pose point (and normal): returns the transformed point; n is rotated in place
    vec3 crowdPose(vec3 p, inout vec3 n) {
        // Keep the hair, ears and hats on the same rounder head. Portrait UVs
        // remain in unposed coordinates, so the faces follow the new silhouette.
        if (aLimb < .5 && p.y > 1.47 && length(instanceMatrix[1].xyz) < .89) {
            float young = smoothstep(1.47, 1.56, p.y);
            p.xz *= vec2(1.) + vec2(.18, .10) * young;
            // Shorter lower face, fuller cheeks and a less prominent bridge.
            p.y += .095 * young * (p.y - 1.5) + .018 * young * (1.-smoothstep(1.52,1.64,p.y));
            p.z += .009 * smoothstep(.086,.109,-p.z) * (1.-smoothstep(.016,.043,abs(p.y - 1.62)));
        }
        if (aAnim.y < -.5) return fallPose(p,n);
        float lb = aLimb, tw = 0.0;
        if (lb > 0.5) {
            float side = (mod(lb, 2.0) > 0.5) ? -1.0 : 1.0;   // odd ids = left
            if (lb < 2.5 || lb > 6.5) {                         // legs
                float hip, knee, ankle, sp, toe;
                legJoints(side, hip, knee, ankle, sp, toe);
                if (lb > 6.5 && p.y < 0.15 && toe != 0.0) { vec3 A0 = vec3(side * ${HIP_X.toFixed(3)}, 0.0, 0.0); mat3 Rt0 = rotY(-side * toe); p = Rt0 * (p - A0) + A0; n = Rt0 * n; }   // a skate turns out for the push (in for the plough)
                if (lb > 6.5 && p.y < 0.15 && abs(ankle) > 0.001) { vec3 A = vec3(side * ${HIP_X.toFixed(3)}, RIDE_ANKLE, 0.0); mat3 Ra = rotX(ankle); p = Ra * (p - A) + A; n = Ra * n; }   // a shoe turns about its ankle
                vec3 H = vec3(side * ${HIP_X.toFixed(3)}, ${HIP_Y.toFixed(2)}, 0.0), K = vec3(side * ${HIP_X.toFixed(3)}, ${KNEE_Y.toFixed(2)}, 0.0);
                mat3 Rh = rotX(hip);
                mat3 Rk = rotX(knee * (1.0 - smoothstep(${(KNEE_Y - 0.07).toFixed(2)}, ${(KNEE_Y + 0.07).toFixed(2)}, p.y))); p = Rk * (p - K) + K; n = Rk * n;
                p = Rh * (p - H) + H; n = Rh * n;
                if (sp > 0.001) { mat3 Rsp = rotZ(side * sp); p = Rsp * (p - H) + H; n = Rsp * n; }
                p.x += side * 0.02 * crRide();
            } else {                                             // arms
                float pitch, roll, elbow, yaw, grip; vec3 wr; armJoints(side, pitch, roll, elbow, yaw, wr, grip);
                if (lb > 4.5) {                                  // hand and what it holds: fingers and thumb close, then the wrist
                    float hx = side * ${ELBOW_X.toFixed(3)}, fd = ${KNUCKLE_Y.toFixed(3)} - p.y;
                    if (aPart < 0.5 && fd > 0.0) { float fk = max(grip, 0.01) / ${FINGERS.toFixed(3)}, fa = fk * fd, ft = -side * (p.x - hx);   // an arc of the finger length about the knuckles
                        p.x = hx - side * ((1.0 - cos(fa)) / fk + ft * cos(fa)); p.y = ${KNUCKLE_Y.toFixed(3)} - (sin(fa) / fk - ft * sin(fa)); n = rotZ(-side * fa) * n; }
                    if (cIs(aAnim.w, 3.0) > 0.5 && (cIs(aPart, 14.0) > 0.5 || cIs(aPart, 20.0) > 0.5)) {   // phone photo: the phone stands across the palm instead of lying in it (upright in the pose, the screen to the face)
                        p = mat3(0.0, -0.765, 0.644, 0.0, -0.644, -0.765, 1.0, 0.0, 0.0) * (p - vec3(${(PALM_X - 0.0065).toFixed(4)}, 0.8, -0.012)) + vec3(${(PALM_X - 0.039).toFixed(4)}, 0.781, -0.035);
                        n = mat3(0.0, -0.765, 0.644, 0.0, -0.644, -0.765, 1.0, 0.0, 0.0) * n; }
                    if (aPart > 33.5) { vec3 T = vec3(hx - side * 0.006, 0.83, -0.05); mat3 Rt = rotZ(-side * grip * 0.45); p = Rt * (p - T) + T; n = Rt * n; }
                    vec3 W = vec3(hx, ${WRIST_Y.toFixed(3)}, 0.0); mat3 Rw = rotX(wr.x) * rotY(-side * wr.y) * rotZ(-side * wr.z); p = Rw * (p - W) + W; n = Rw * n;
                }
                vec3 S = vec3(side * ${SHOULDER_X.toFixed(3)}, ${SHOULDER_Y.toFixed(2)}, 0.0), E = vec3(side * ${ELBOW_X.toFixed(3)}, ${ELBOW_Y.toFixed(2)}, 0.0);
                mat3 Rs = rotZ(side * roll) * rotY(side * yaw) * rotX(pitch);
                mat3 Re = rotX(elbow * (lb > 4.5 ? 1.0 : 1.0 - smoothstep(${(ELBOW_Y - 0.06).toFixed(2)}, ${(ELBOW_Y + 0.06).toFixed(2)}, p.y))); p = Re * (p - E) + E; n = Re * n;   // (a hand and what it holds are all below the elbow, however far the thing reaches)
                p = Rs * (p - S) + S; n = Rs * n;
                if (cIs(aAnim.w, 16.0) > 0.5 && side > 0.0) p = S - vec3(0.06, 0.03, 0.0);   // reach: his right arm is the board hand (spots/board-hands.js), drawn from this shoulder; his own folds away under the deltoid
                tw = 1.0;
            }
        } else tw = crowdTwist();
        // walking: the shoulders turn against the hips (not under an umbrella: its shaft stays in the fist)
        if (tw * crAmp() > 0.001) { mat3 Rt = rotY(-0.1 * sin(aAnim.x) * crAmp() * tw * (1.0 - crUmb())); p = Rt * p; n = Rt * n; }
        if (tw * skK() > 0.001) { mat3 Rt = rotY(-0.16 * sin(aAnim.x) * skK() * tw * (1.0 - cIs(skStyle(), 2.0))); p = Rt * p; n = Rt * n; }
        // the head bows over the neck (crHeadPitch), then turns
        float hp = crHeadPitch();
        if (aLimb < 0.5 && abs(hp) > 0.001) { vec3 Nk = vec3(0.0, 1.5, 0.01); mat3 Rhp = rotX(-hp * smoothstep(1.47, 1.57, p.y)); p = Rhp * (p - Nk) + Nk; n = Rhp * n; }
        // head turn (crowd.set head): the fraction of the pose value, ±0.4 = ±1.2 rad; the neck takes it up over a few centimetres
        float hy = (aAnim.w - floor(aAnim.w + 0.5)) * 3.0;
        if (aLimb < 0.5 && abs(hy) > 0.01) { mat3 Rhd = rotY(hy * smoothstep(1.46, 1.54, p.y)); p = Rhd * p; n = Rhd * n; }
        // ride: the trunk, the head and the arms lean forward over the hips to the handlebar
        float rk = crRide();
        if (rk > 0.001 && !(lb > 0.5 && (lb < 2.5 || lb > 6.5))) { vec3 Hp = vec3(0.0, ${HIP_Y.toFixed(2)}, 0.0); mat3 Rl = rotX(-RIDE_LEAN * rk); p = Rl * (p - Hp) + Hp; n = Rl * n; }
        float rl = cIs(aAnim.w, 16.0) * uCrowdReach.x;   // reach: the trunk, the head and the arms lean over the table from the hips
        if (rl > 0.001 && !(lb > 0.5 && (lb < 2.5 || lb > 6.5))) { vec3 Hp = vec3(0.0, ${HIP_Y.toFixed(2)}, 0.0); mat3 Rl = rotX(-rl); p = Rl * (p - Hp) + Hp; n = Rl * n; }
        float sl = skLean();
        if (sl > 0.001 && !(lb > 0.5 && (lb < 2.5 || lb > 6.5))) { vec3 Hp = vec3(0.0, ${HIP_Y.toFixed(2)}, 0.0); mat3 Rl = rotX(-sl); p = Rl * (p - Hp) + Hp; n = Rl * n; }
        return p;
    }
    // clothes stand off the body: sleeves and trouser legs a little, a jacket or coat more (bare arms and legs not at all)
    float crowdPuff() {
        float fl = aAnim.z, coat = flagOn(fl, 1.0), bare = max(flagOn(fl, 4096.0), flagOn(fl, 8192.0));
        // IDs are unnormalised bytes. Independent assignments keep the driver
        // from inlining a long chain of nested exits into every pose pass.
        float puff = 0.;
        if (aPart == ${P.TOP}.) puff = coat * 0.02;
        if (aPart == ${P.BOTTOM}.) puff = 0.011;
        if (aPart == ${P.SLEEVE}.) puff = 0.004 + coat * 0.014;
        if (aPart == ${P.SKIRT}.) puff = coat * flagOn(fl, 2048.0) > 0.5 ? 0.004 : -0.014;
        if (aPart == ${P.ARM}.) puff = (1.0 - flagOn(fl, 32.0)) * (0.004 + coat * 0.014);
        if (aPart == ${P.LEG}.) puff = (1.0 - bare) * 0.013;
        if (aPart == ${P.THIGH}.) puff = 0.011;
        if (aPart == ${P.PELVIS}.) puff = 0.011 + coat * (0.009 + 0.027 * (1.0 - flagOn(fl, 2048.0)) * (1.0 - smoothstep(.9, 1., position.y)));
        return puff;
    }
    float crowdShow() {
        float fl = aAnim.z, pose = aAnim.w, sit = max(cSit(pose), cGround(pose)), coat = flagOn(fl, 1.0);
        float wk = flagOn(fl, 16.0), supporter = flagOn(fl, 1024.0);
        float show = 1.;
        if (aPart == ${P.COAT}.) show = coat;
        if (aPart == ${P.HAT}.) show = flagOn(fl, 4.0) * (1.0 - wk);
        if (aPart == ${P.UMBRELLA}. || aPart == ${P.POLE}.) show = crUmb();
        if (aPart == ${P.BAG}.) show = flagOn(fl, 8.0) * (1.0 - sit);
        if (aPart == ${P.HELMET}.) show = wk;
        if (aPart == ${P.SKIRT}.) show = max(coat * flagOn(fl, 2048.0), flagOn(fl, 4096.0)) * (1.0 - sit);
        if (aPart == ${P.PHONE}. || aPart == ${P.SCREEN}.) show = crPhone();
        if (aPart == ${P.CAMERA}.) show = flagOn(fl, 128.0) * cIs(pose, 3.0);
        if (aPart == ${P.FLAGPOLE}. || aPart == ${P.FLAGCLOTH}.) show = flagOn(fl, 256.0);
        if (aPart == ${P.GUITAR}. || aPart == ${P.GUITARNECK}. || aPart >= ${P.STRING}.) show = flagOn(fl, 512.0);
        if (aPart == ${P.SCARF}.) show = max(supporter, flagOn(fl, 131072.0) * coat);
        if (aPart == ${P.PAINT}. || aPart == ${P.SCARFEND}.) show = supporter;
        if (aPart == ${P.LONGHAIR}.) show = flagOn(fl, 16384.0);
        if (aPart == ${P.TIEDHAIR}.) show = flagOn(fl, 32768.0);
        if (aPart == ${P.BLADE}.) show = cIs(pose, 15.0);
        return show;
    }
    // The same joint rotations determine the position and the normal.
    // Evaluate them once, including the actual jacket and trouser offsets.
    vec3 posedVertex(inout vec3 n) {
    vec3 transformed = position;
    transformed += normal * crowdPuff();
    // Ease the top of the thigh under a short coat during the forward step.
    if (cIs(aPart,29.) > .5 && flagOn(aAnim.z,1.) > .5) {
        float hem = smoothstep(.795,.88,position.y) * (1. - max(cSit(aAnim.w), crRide()));
        transformed.z *= 1. - .29 * hem;
    }
    transformed = crowdPose(transformed, n);
    { float crTh = 0.36 * sin(aAnim.x) * crAmp(); transformed.y -= 0.42 * crTh * crTh; }   // walking: the hips drop as the legs spread, rise over the standing leg
    transformed.y -= 0.45 * cSit(aAnim.w) + 0.78 * cGround(aAnim.w) + cIs(aAnim.w, 16.0) * (uCrowdReach.z - 0.45);
    transformed.z -= cIs(aAnim.w, 16.0) * uCrowdReach.w;   // reach: the hips come forward as he rises (the feet stay where they were)
    transformed.yz += vec2(RIDE_HIP_Y - ${HIP_Y.toFixed(2)}, RIDE_HIP_Z) * crRide();   // ride: the hips over the saddle   // sit: hips at ~0.45 m; on the ground: at ~0.12 m
    if (crSkate() > 0.5) { transformed.y += ${SKATE_POSE.BLADE.toFixed(3)} - skDrop(); transformed.x -= 0.07 * skK() * sin(aAnim.x); }   // skate: on the blades, the hips down over the bent knee and over the carrying leg
    transformed.y += cIs(aAnim.w, 10.0) * abs(sin((uCrowdTime + aAnim.x * 0.37) * 6.0)) * 0.07; // cheer: short bounce
    return transformed * crowdShow();
    }`;
const GLSL_NORMAL_POSE = '#include <beginnormal_vertex>\nvec3 posed = posedVertex(objectNormal);';
const GLSL_POSITION = '#include <begin_vertex>\ntransformed = posed;';
const GLSL_POSE = 'vec3 crN = normal;\ntransformed = posedVertex(crN);';
const clothes = { value: null }, clothesLoaded = { value: 0 };
const hairTexture = { value: null }, hairLoaded = { value: 0 };
const profiles = { value: null }, profileLoaded = { value: 0 };
const youth = { value: null }, youthLoaded = { value: 0 };
let clothesReady;
// Keep references to the shader uniforms. A missing atlas stays null and
// uses the same procedural fallback as the live crowd.
const portraitSets = new WeakMap();
export function initCrowdTextures(renderer, material) {
    for (const {value} of portraitSets.get(material) || []) {
        if (value) renderer.initTexture(value);
    }
}
export function crowdMaterial(city) {
    const district = city === 'seattle' ? 'seattle' : 'bucharest';
    if (crowdMaterials.has(district)) return crowdMaterials.get(district);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
    const portraits = { value: null }, available = { value: 0 };
    // Static atlases are shared for the material lifetime. A failed fetch
    // leaves the vertex colours and procedural face usable.
    if (typeof document !== 'undefined' && document.createElementNS) {
        const load = (name, target, ready, srgb) => new Promise(resolve => {
            new THREE.TextureLoader().load(new URL('../assets/pedestrian-' + name + '.webp', import.meta.url).href, async tex => {
                // Decode the six city and shared atlases off the render path.
                // WebGL ignores UNPACK_FLIP_Y_WEBGL for an ImageBitmap, so
                // perform the flip here. Keep the original image on failure.
                if (typeof createImageBitmap === 'function') {
                    try {
                        tex.image = await createImageBitmap(tex.image, {
                            imageOrientation:'flipY', premultiplyAlpha:'none', colorSpaceConversion:'none'
                        });
                        tex.flipY = false;
                    } catch { /* fall back to the HTML image */ }
                }
                if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
                target.value = tex; ready.value = 1; resolve(true);
            }, undefined, () => resolve(false));
        });
        clothesReady ??= Promise.all([
            load('clothes', clothes, clothesLoaded, false),
            load('hair', hairTexture, hairLoaded, false),
            load('profile', profiles, profileLoaded, false),
            load('youth', youth, youthLoaded, true),
        ]);
        portraitSets.set(m, [clothes, hairTexture, profiles, youth, portraits]);
        m.userData.portraitsReady = Promise.all([load(district, portraits, available, true), clothesReady]);
    }
    m.onBeforeCompile = (sh) => {
        sh.uniforms.uPortrait = portraits; sh.uniforms.uPortraitLoaded = available;
        sh.uniforms.uYouth = youth; sh.uniforms.uYouthLoaded = youthLoaded;
        sh.uniforms.uClothes = clothes; sh.uniforms.uClothesLoaded = clothesLoaded;
        sh.uniforms.uHair = hairTexture; sh.uniforms.uHairLoaded = hairLoaded;
        sh.uniforms.uProfile = profiles; sh.uniforms.uProfileLoaded = profileLoaded;
        sh.uniforms.uSeattle = { value: district === 'seattle' ? 1 : 0 };
        sh.uniforms.uFall = fallPalette; sh.uniforms.uCrowdTime = UTIME; sh.uniforms.uCrowdReach = UREACH;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_HEAD + `
            attribute vec3 aTop; attribute vec3 aBottom; attribute vec3 aSkin; attribute vec3 aHair; attribute vec3 aAcc;
            varying vec3 vHair; varying vec3 vSkin;
            varying float vRough; varying float vEmis; varying float vDet; varying float vCrId; varying vec3 vCrP; varying float vGarment;`)
            .replace('#include <beginnormal_vertex>', GLSL_NORMAL_POSE)
            .replace('#include <begin_vertex>', GLSL_POSITION)
            .replace('#include <color_vertex>', `#include <color_vertex>
            float fl = aAnim.z, crCoat = flagOn(fl, 1.0), crBare = max(flagOn(fl, 4096.0), flagOn(fl, 8192.0)); vec3 cc = aTop; vRough = 0.85; vEmis = 0.0; vDet = 0.0;
            vGarment = 0.;
            if (aPart == ${P.SKIN}.) { cc = aSkin; vRough = 0.6; vDet = 1.0; }
            if (aPart == ${P.TOP}.) { cc = aTop; vDet = (flagOn(fl, 16.0) > 0.5 ? 3.0 : crCoat > 0.5 ? 2.0 : 0.0) + 4.0 * flagOn(fl, 8.0) * (1.0 - max(cSit(aAnim.w), cGround(aAnim.w))); }   // (+ 4: backpack straps)
            if (aPart == ${P.BOTTOM}.) cc = aBottom;
            if (aPart == ${P.SHOES}.) {
                vRough = .5;
                if (crSkate() > .5) cc = dot(aAcc, vec3(.333)) > .2 ? vec3(.82, .82, .8) : vec3(.03, .03, .035);
                else {
                    // Pick a matching pair from the outfit, independent of pose and instance order.
                    float pair = fract(dot(aTop, vec3(3.37,7.19,2.91)) + dot(aAcc, vec3(4.1,2.8,9.1)));
                    if (pair < .6 && flagOn(fl,16.) < .5) {
                        cc = pair < .28 ? vec3(.38,.35,.30) : vec3(.068,.093,.125);
                        vRough = .76; vGarment = 5.25;
                    } else {
                        cc = pair < .82 ? vec3(.126,.052,.025) : vec3(.045,.039,.038);
                        vGarment = 5.;
                    }
                }
            }
            if (aPart == ${P.HAIR}.) { cc = mix(aHair, mix(aSkin, aHair, 0.45) * 0.8, flagOn(fl, 65536.0)); vDet = -1.0; vRough = 0.73; }
            if (aPart == ${P.COAT}.) cc = aTop * 0.86;                                 // coat collar
            if (aPart == ${P.HAT}.) { cc = mix(aAcc, vec3(0.16, 0.15, 0.15), 0.45); vRough = 0.95; }     // knit hat: muted
            if (aPart == ${P.UMBRELLA}.) { cc = aAcc; vRough = 0.45; }
            if (aPart == ${P.BAG}.) cc = aAcc * 0.8;
            if (aPart == ${P.HELMET}.) { cc = vec3(0.95, 0.72, 0.02); vRough = 0.35; }
            if (aPart == ${P.POLE}.) cc = vec3(0.05);
            if (aPart == ${P.SLEEVE}.) cc = aTop;                                       // sleeve down to a T-shirt's hem
            if (aPart == ${P.SKIRT}.) cc = crCoat * flagOn(fl, 2048.0) > 0.5 ? aTop : aBottom; // a long coat's skirt, or a skirt
            if (aPart == ${P.PHONE}.) { cc = vec3(0.02); vRough = 0.3; vDet = 9.0; }  // phone (detail 5 + 4: a lens on its back)
            if (aPart == ${P.CAMERA}.) { cc = vec3(0.015); vRough = 0.35; }            // camera
            if (aPart == ${P.FLAGPOLE}.) { cc = vec3(0.55); vRough = 0.4; }              // flag pole
            if (aPart == ${P.FLAGCLOTH}.) cc = aAcc;                                       // flag cloth (accessory colour)
            if (aPart == ${P.GUITAR}.) { cc = vec3(0.68, 0.34, 0.10); vRough = 0.35; vDet=-3.; }  // guitar body
            if (aPart == ${P.GUITARNECK}.) cc = vec3(0.08, 0.05, 0.03);                     // guitar neck
            if (aPart == ${P.SCREEN}.) { cc = vec3(0.25, 0.45, 0.8); vEmis = 0.9; }      // phone screen
            if (aPart == ${P.SCARF}. || aPart == ${P.PAINT}. || aPart == ${P.SCARFEND}.) {              // scarf, its ends, face paint: tricolour on a supporter (blue / yellow / red), else the accessory colour
                float tx = aPart > 23.5 && aPart < 24.5 ? (position.x + 0.047) / 0.02 : position.x / 0.08;
                cc = flagOn(fl, 1024.0) < 0.5 ? aAcc : tx < -0.33 ? vec3(0.0, 0.12, 0.5) : tx < 0.33 ? vec3(0.95, 0.75, 0.0) : vec3(0.7, 0.03, 0.06); }
            if (aPart == ${P.ARM}.) cc = mix(aTop, aSkin, flagOn(fl, 32.0));        // arm below a T-shirt's hem (bit 32 = short sleeves)
            if (aPart == ${P.LEG}.) { cc = mix(aBottom, mix(aSkin, vec3(0.05, 0.05, 0.06), 0.9 * flagOn(fl, 262144.0)), crBare); vRough = mix(0.85, 0.6, crBare); } // leg below the hem of shorts / a skirt: skin or tights
            if (aPart == ${P.THIGH}.) cc = aBottom;                                    // thigh
            if (aPart == ${P.PELVIS}.) cc = mix(aBottom, aTop, crCoat);                 // hips: trousers, or the lower part of a jacket
            if (aPart == ${P.LONGHAIR}. || aPart == ${P.TIEDHAIR}.) { cc = aHair; vDet = -2.0; vRough = 0.73; }        // long hair, ponytail
            if (aPart == ${P.THUMB}.) { cc = aSkin; vRough = 0.6; }                    // thumb
            if (aPart == ${P.STRING}.) { cc = vec3(.92,.8,.59); vRough=.21; vEmis=.29; }
            if (aPart == ${P.SOUNDHOLE}.) cc = vec3(.006,.003,.001);
            if (aPart == ${P.BINDING}.) cc = vec3(.88,.8,.61);
            if (aPart == ${P.BLADE}. || aPart == ${P.FRET}.) { cc = vec3(0.72, 0.74, 0.78); vRough = 0.25; }                    // skate blade and frets
            vCrP = position;
            if (cIs(aPart, 1.) > .5 || cIs(aPart, 5.) > .5 || (cIs(aPart, 30.) * crCoat > .5)) vGarment = 1. + crCoat;
            else if (cIs(aPart, 12.) > .5 || (cIs(aPart, 27.) > .5 && flagOn(fl,32.) < .5)) vGarment = 3.;
            else if (cIs(aPart, 2.) + cIs(aPart, 29.) + cIs(aPart,30.) + cIs(aPart,28.) * (1. - crBare) > .5) vGarment = 4.;
            else if (cIs(aPart,13.) > .5) vGarment = 6.;
            else if (cIs(aPart,8.) + cIs(aPart,23.) + cIs(aPart,31.) + cIs(aPart,6.) > .5) vGarment = 7.;
            // Stable for an outfit across pose, time, LOD and instance reordering.
            vHair = mix(aHair, mix(aSkin, aHair, .45) * .8, flagOn(fl, 65536.));
            vSkin = aSkin; vCrId = 0.0;
            if (position.y > 1.43 || vDet < -.5) {
                vCrId = fract(dot(aHair, vec3(7.17, 4.03, 19.41)) + dot(aTop, vec3(1.67, 3.37, 2.29)) + aSkin.r * 9.83);
                // All three portrait atlases use the same column order. The
                // outfit's character preset survives hats, hair and pose changes.
                if (flagOn(fl, ${CROWD_FLAGS.female}.0) > 0.5) vCrId = -max(vCrId, .0001);
                if (length(instanceMatrix[1].xyz) < 0.89) {
                    vCrId += vCrId < 0. ? -2. : 2.;
                    if (vDet < -.5 || dot(vHair, vec3(.333)) > .2) {
                        vHair = min(vHair, vec3(.14,.075,.034));
                        if (vDet < -.5) cc = vHair;
                    }
                }
            }
            vColor.rgb *= cc / ${NEUTRAL}.0;`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRough; varying float vEmis; varying float vDet; varying float vCrId; varying vec3 vCrP; varying float vGarment;\n' + CROWD_FACE + CROWD_FABRIC)
            .replace('#include <color_fragment>', `#include <color_fragment>
            { vec3 crFw = fwidth(vCrP);
              float crPx = max(0.00001, max(crFw.x, max(crFw.y, crFw.z)));
              float crBag = step(3.5, vDet), crDet = vDet - 4.0 * crBag;
              if (crDet < -2.5 && crPx < .012) {
                  vec2 d=vCrP.xy-vec2(.07,1.);
                  float grain=dot(d,vec2(.4232,.9061))+.001*sin(d.x*18.);
                  float lines=.048*sin(grain*1100.)+.026*sin(grain*713.);
                  diffuseColor.rgb*=1.+.054*sin(grain*94.)+lines*(1.-smoothstep(.001,.004,crPx));
              }
              bool shoe = vGarment >= 4.99 && vGarment < 5.5 && vCrP.y < .105;
              if (vGarment > .5 && crPx < .026) {
                  float layer = 1.;
                  if (shoe) {
                      // Reinforced toe and heel, with a recessed tongue underneath the existing laces.
                      float side = abs(abs(vCrP.x) - ${HIP_X.toFixed(3)});
                      float toe = smoothstep(.133,.141,-vCrP.z + .55 * side);
                      float heel = smoothstep(.033,.042,vCrP.z + .58 * vCrP.y);
                      float tongue = smoothstep(.05,.06,vCrP.y) * (1. - smoothstep(.018,.024,side)) * smoothstep(.02,.04,-vCrP.z);
                      layer = 1. - .36 * toe - .43 * heel - .64 * tongue;
                  }
                  vec3 cloth = crFabric(diffuseColor.rgb * layer, vCrP, vGarment, crPx);
                  diffuseColor.rgb = mix(cloth, diffuseColor.rgb, smoothstep(.012, .026, crPx));
              }
              // Use the vertical footprint for the sole. Looking along the toes, the
              // fore/aft derivative is large even when the sole is several pixels tall.
              if (shoe && vCrP.y < .05 && crFw.y < .04) {
                  float trainer = step(5.125, vGarment);
                  float rim = .014 + trainer * .008 + .008 * smoothstep(.15,.21,-vCrP.z);
                  float aa = clamp(.6 * crFw.y, .001, .011);
                  float sole = 1. - smoothstep(rim-aa, rim+aa, vCrP.y);
                  vec3 trim = mix(vec3(.105,.066,.043),vec3(.64,.61,.54),trainer);
                  trim = mix(vec3(.022,.019,.018), trim, smoothstep(.005-aa,.005+aa,vCrP.y));
                  diffuseColor.rgb = mix(diffuseColor.rgb, trim, sole * (1. - smoothstep(.014,.04,crFw.y)));
              }
              if (crDet > .5 && crDet < 1.5 && vCrP.y > 1.46 && vCrP.y < 1.565) {
                  float throat = smoothstep(-.066, -.041, vCrP.z) * (1. - smoothstep(.034, .067, abs(vCrP.x)));
                  diffuseColor.rgb *= 1.0 - .48 * throat * (1. - smoothstep(.0,.052,abs(vCrP.y - 1.531)));
              }
              if (crDet > 0.5 && crDet < 1.5 && crPx < 0.021 && vCrP.y > 1.52 && vCrP.y < 1.745 && vCrP.z < 0.03) {
                  diffuseColor.rgb = crFace(diffuseColor.rgb, (vCrP - vec3(0.0, 1.643, 0.0)) * 1000.0, crPx * 1000.0, vCrId);
                  if (vCrP.y > 1.639 && crPx < .006) diffuseColor.rgb = crHairline(diffuseColor.rgb, vCrP, crPx * 1000., false, false);
              } else if (crDet > -2.5 && crDet < -0.5 && crPx < 0.006) {
                  diffuseColor.rgb = crHairline(diffuseColor.rgb, vCrP, crPx * 1000., true, crDet < -1.5);
              } else if (crDet > 1.5 && crDet < 2.5 && uClothesLoaded < .5) {                                                       // jacket / coat: front closure
                  diffuseColor.rgb *= 1.0 - 0.5 * step(vCrP.z, 0.0) * (1.0 - smoothstep(0.003, 0.003 + max(crPx, 0.001), abs(vCrP.x))) * (1.0 - smoothstep(0.004, 0.012, crPx));
              } else if (crDet > 2.5) {                                                                    // hi-vis vest: two reflective bands
                  float band = max(1.0 - smoothstep(0.022, 0.026, abs(vCrP.y - 1.12)), 1.0 - smoothstep(0.022, 0.026, abs(vCrP.y - 1.3)));
                  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85, 0.87, 0.82), band);
              }
              if (crDet > -1.5 && crPx < .012 && vCrP.y > 1.487 && vCrP.z > -.076 && (crDet < -.5 || (crDet > .5 && crDet < 1.5))) {
                  diffuseColor.rgb = crProfile(diffuseColor.rgb,vCrP,crPx*1000.,crDet < -.5);
              }
              if (crDet > 4.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.32, 0.36), step(${(PALM_X - 0.0065).toFixed(4)}, vCrP.x) * (1.0 - smoothstep(0.009, 0.009 + max(crPx, 0.001), length(vCrP.yz - vec2(0.848, -0.03)))) * (1.0 - smoothstep(0.004, 0.012, crPx)));   // phone: the camera lens
              else if (crBag > 0.5 && vCrP.y > 1.17 && (vCrP.z < 0.0 || vCrP.y > 1.37)) {                         // backpack: two straps over the shoulders and down the chest
                  float crSx = mix(0.116, 0.094, clamp((vCrP.y - 1.17) / 0.28, 0.0, 1.0)), crSa = max(crPx, 0.0015);
                  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.045, 0.05), (1.0 - smoothstep(0.015 - crSa, 0.015 + crSa, abs(abs(vCrP.x) - crSx))) * smoothstep(1.17, 1.19, vCrP.y) * (1.0 - smoothstep(0.012, 0.03, crPx)));
              } }`)
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRough;')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vEmis;');
    };
    m.customProgramCacheKey = () => 'crowd26';
    const env = getVehicleEnvMap?.(); if (env) { m.envMap = env; m.envMapIntensity = 0.35; }
    crowdMaterials.set(district, m);
    return m;
}
/** shadow-pass material with the same poses / outfit visibility */
export function crowdDepthMaterial() {
    if (DEPTH) return DEPTH;
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.onBeforeCompile = (sh) => { sh.uniforms.uFall = fallPalette; sh.uniforms.uCrowdTime = UTIME; sh.uniforms.uCrowdReach = UREACH; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + GLSL_POSE); };
    m.customProgramCacheKey = () => 'crowdDepth15';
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
    m.onBeforeCompile = (sh) => { sh.uniforms.uFall = fallPalette; sh.uniforms.uCrowdTime = UTIME; sh.uniforms.uCrowdReach = UREACH; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_HEAD)
        .replace('#include <beginnormal_vertex>', GLSL_NORMAL_POSE)
        .replace('#include <begin_vertex>', GLSL_POSITION); };
    m.customProgramCacheKey = () => 'crowdNormal15';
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
    if (fem) o.flags |= F.female;
    return o;
}

// Mirror legJoints and the hip drop in GLSL_POSE for the district walkers.
// In a walking pose all shoe vertices rotate rigidly about knee then hip.
// The lowest point must lie on the lower hull of the shoe's loft rings
// (height and fore/aft position in metres). This is independent of yaw.
function soleY(amount, swing, fold) {
    const thigh = amount * (.04 + swing);
    const shin = thigh - amount * (.07 + .85 * fold * Math.sqrt(fold));
    const c = Math.cos(shin), s = Math.sin(shin);
    return HIP_Y - (HIP_Y - KNEE_Y) * Math.cos(thigh) - KNEE_Y * c +
        Math.min(.03*c - .08*s, .004*c - .072*s, .002*c - .042*s, .001*c + .013*s,
            .001*c + .173*s, .002*c + .198*s, .016*c + .21*s);
}

// Fore/aft position and lower edge of each shoe ring, plus the end caps.
// At a step the low end may still be over the road. Only the part above
// the kerb needs clearance, otherwise the planted shoe can float.
const shoeSide = Math.SQRT1_2 ** .8; // 45° vertices of the eight-sided loft
const SHOE_EDGE = [-.08,.03, -.072,.03-.026*shoeSide, -.072,.004, -.042,.002,
    .013,.001, .063,.001, .123,.001, .173,.001, .198,.002, .198,.016-.014*shoeSide, .21,.016];
function splitSole(low, surface, px, pz, sn, cs, floor, scale, depth, reach, thigh, s, c) {
    const y = HIP_Y - (HIP_Y-KNEE_Y)*Math.cos(thigh) - KNEE_Y*c;
    for (let j=0; j<SHOE_EDGE.length; j+=2) {
        const f = SHOE_EDGE[j], h = SHOE_EDGE[j+1], d = (reach+f*c-h*s)*depth;
        const top = surface(px-d*sn,pz-d*cs,floor);
        if (top != null && top > floor && top-floor < .27)
            low = Math.min(low,y+h*c+f*s-(top-floor)/scale);
    }
    return low;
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
    const G = personGeometry(), mat = crowdMaterial(city);
    const N = Math.max(1, max);
    const poses = new Float32Array(N), anim = new Float32Array(N * 2), cols = new Float32Array(N * 15), flags = new Float32Array(N), wantUmb = new Uint8Array(N), build = new Float32Array(N * 2).fill(1);
    let mats = new Float32Array(N * 16), live = new Uint8Array(N), rad = new Float32Array(N);
    let kernel = null, disposed = false;
    // A separate Wasm heap is disproportionate for a pilot or a seated pair.
    if (N >= 32 && globalThis.location?.search && new URLSearchParams(globalThis.location.search).get('blood') === '1') {
        import('./crowd-cull.js').then(mod => mod.loadCrowdCull(N)).then(shared => {
            if (disposed) return;
            // Transfer existing poses once. Subsequent set/hide calls write directly to Wasm.
            shared.mats.set(mats); shared.live.set(live); shared.rad.set(rad);
            mats = shared.mats; live = shared.live; rad = shared.rad; kernel = shared;
        }).catch(error => console.warn('[crowd] Blood unavailable, using JavaScript', error));
    }
    const outfits = new Array(N);
    const rows = new Map();
    function releaseFall(i) {
        if (rows.has(i)) { freeRows.push(rows.get(i)); rows.delete(i); }
    }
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
    let guitars=null, guitarCount=0;
    near.mesh.name = 'crowd-near'; far.mesh.name = 'crowd-far';
    const crowd = {
        object, max: N, count: 0, city, season, weather, stats: { near: 0, far: 0, culled: 0, ms: 0 },
        get cullBackend() { return kernel ? 'blood' : 'js'; },
        /** Local height correction that plants the lower of the two animated soles. */
        walkLift(i, phase, amp, surface, x, z, yaw, scale, floor) {
            if (!amp && !surface) return 0;
            const f = flags[i], F = CROWD_FLAGS;
            const hem = (f & F.skirt) || ((f & F.coat) && (f & F.longCoat));
            const amount = amp * (hem ? .7 : 1), swing = .36 * Math.sin(phase), fold = Math.cos(phase + .45);
            let right = soleY(amount, swing, Math.max(0, fold)), left = soleY(amount, -swing, Math.max(0, -fold));
            if (surface) {
                // Match legJoints in the vertex shader. A swinging shoe can
                // reach the next kerb a third of a metre ahead of the pelvis.
                const sn = Math.sin(yaw), cs = Math.cos(yaw);
                const width = scale * build[i*2], depth = scale * build[i*2+1];
                for (let side=-1; side<=1; side+=2) {
                    const thigh = amount*(.04+side*swing), k=Math.max(0,side*fold);
                    const shin = thigh - amount*(.07+.85*k*Math.sqrt(k));
                    // A kerb can pass between the shoe centre and either end.
                    // Transform the heel and toe caps, including outfit scale.
                    const s = Math.sin(shin), c = Math.cos(shin);
                    const reach = (HIP_Y-KNEE_Y)*Math.sin(thigh)+KNEE_Y*s;
                    const toe = (reach+Math.max(.21*c-.016*s,.198*c-.002*s))*depth;
                    const heel = (reach+Math.min(-.08*c-.03*s,-.072*c-.004*s))*depth;
                    const r = side * HIP_X * width, px = x+r*cs, pz = z-r*sn;
                    const a = surface(px-toe*sn,pz-toe*cs,floor) ?? floor;
                    const b = surface(px-heel*sn,pz-heel*cs,floor) ?? floor;
                    const step = Math.max(0, a-floor < .27 ? a-floor : 0, b-floor < .27 ? b-floor : 0);
                    if (!step) continue;
                    const low = side>0 ? right : left;
                    const planted = Math.abs(a-b) < .005 ? low-step/scale :
                        splitSole(low,surface,px,pz,sn,cs,floor,scale,depth,reach,thigh,s,c);
                    if (side>0) right = planted;
                    else left = planted;
                }
            }
            const low = Math.min(left,right);
            return .42 * swing * swing * amp * amp - low;
        },
        set(i, { x = 0, y = 0, z = 0, yaw = 0, phase = 0, amp = 0, scale = 1, down = false, bones, fallDir = 0, pose = 0, prop, indoor, head = 0, pitch = 0, roll = 0 } = {}) {
            if (i >= N) return;
            // (2026-11-12) indoor (under a declared roof): the umbrella is closed; outside again it opens if the weather gave one
            if (indoor !== undefined) flags[i] = (flags[i] & ~CROWD_FLAGS.umbrella) | (wantUmb[i] && !indoor ? CROWD_FLAGS.umbrella : 0);
            _s.set(scale * build[i * 2], scale, scale * build[i * 2 + 1]);   // (height from the caller, build from the outfit)
            if (bones) {
                const row = writeFall(rows.get(i), bones);
                rows.set(i,row);
                _m4.makeScale(scale,scale,scale).setPosition(x,y,z);
                amp=-1-row;
            } else if (down) _m4.compose(_p.set(x, y + 0.12 * scale, z), _q.setFromEuler(_e.set(pitch - Math.PI / 2, fallDir, 0, 'YXZ')), _s);
            else _m4.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(pitch, yaw, roll, 'YXZ')), _s);   // (pitch / roll: a rider leaning with the bike, about the ground contact)
            if (!bones && rows.size) releaseFall(i);
            if (down) flags[i] &= ~PROP_MASK;   // (nothing in the hands of someone knocked down)
            _m4.toArray(mats, i * 16); anim[i * 2] = phase; anim[i * 2 + 1] = down && !bones ? 0 : amp; live[i] = 1; rad[i] = 1.2 * scale;
            poses[i] = down ? 0 : (typeof pose === 'number' ? pose : (CROWD_POSES[pose] ?? 0)) + Math.max(-1.2, Math.min(1.2, head || 0)) / 3; // (head: radians the head is turned from the body, + = to their left)
            if (prop !== undefined) flags[i] = (flags[i] & ~PROP_MASK) | (prop ? (PROP_BITS[prop] || 0) : 0);
            if (!guitars && (flags[i] & CROWD_FLAGS.guitar)) {
                guitars=mk(acousticGuitar(),castShadow);
                guitars.mesh.name='crowd-guitars';
            }
        },
        hide(i) { releaseFall(i); if (i < N) live[i] = 0; },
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
        dispose() { disposed = true; for (const i of rows.keys()) releaseFall(i); kernel = null; removePre(); object.parent?.remove(object); for (const x of guitars ? [near, far, guitars] : [near, far]) { for (const k in x.at) x.mesh.geometry.deleteAttribute(k); x.mesh.geometry.dispose(); x.mesh.dispose?.(); } },
    };
    for (let i = 0; i < N; i++) crowd.dress(i);
    const write = (dst, j, i) => {
        if (dst === near && guitars && (flags[i] & CROWD_FLAGS.guitar)) write(guitars,guitarCount++,i);
        dst.mesh.instanceMatrix.array.set(mats.subarray(i * 16, i * 16 + 16), j * 16);
        const a = dst.at;
        a.aTop.array.set(cols.subarray(i * 15, i * 15 + 3), j * 3); a.aBottom.array.set(cols.subarray(i * 15 + 3, i * 15 + 6), j * 3);
        a.aSkin.array.set(cols.subarray(i * 15 + 6, i * 15 + 9), j * 3); a.aHair.array.set(cols.subarray(i * 15 + 9, i * 15 + 12), j * 3);
        a.aAcc.array.set(cols.subarray(i * 15 + 12, i * 15 + 15), j * 3);
        a.aAnim.array[j * 4] = anim[i * 2]; a.aAnim.array[j * 4 + 1] = anim[i * 2 + 1]; a.aAnim.array[j * 4 + 2] = anim[i * 2 + 1] < 0 ? flags[i] & ~(CROWD_FLAGS.umbrella | CROWD_FLAGS.bag) : flags[i]; a.aAnim.array[j * 4 + 3] = poses[i];
    };
    const removePre = addPreRenderHook((renderer, scene, camera) => {
        let o = object, vis = true; while (o.parent) { if (!o.visible) { vis = false; break; } o = o.parent; }
        if (o !== scene || !vis || !object.visible) return;
        const t0 = performance.now(); UTIME.value = (t0 / 1000) % 3600;
        _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
        _cp.setFromMatrixPosition(camera.matrixWorld);
        const pw = object.matrixWorld, ident = pw.equals(_IDENT);
        let nn = 0, nf = 0, nc = 0;
        guitarCount=0;
        const lim = Math.min(N, crowd.count || N);
        let visible;
        if (kernel) {
            try { visible = kernel.run(lim, _fr.planes, _cp, ident ? null : pw, OPTS); }
            catch (error) { kernel = null; console.warn('[crowd] Blood failed, using JavaScript', error); }
        }
        if (visible) {
            nn = visible[0]; nf = visible[1]; nc = visible[2];
            for (let j = 0; j < nn; j++) write(near, j, visible[3 + j]);
            for (let j = 0; j < nf; j++) write(far, j, visible[3 + lim + j]);
        } else for (let i = 0; i < lim; i++) {
            if (!live[i]) continue;
            _sp.center.set(mats[i * 16 + 12], mats[i * 16 + 13] + 0.9, mats[i * 16 + 14]); if (!ident) _sp.center.applyMatrix4(pw);
            _sp.radius = rad[i] + OPTS.margin;
            const d = _sp.center.distanceTo(_cp);
            if (d > OPTS.far || !_fr.intersectsSphere(_sp)) { nc++; continue; }
            if (d < OPTS.near) write(near, nn++, i); else write(far, nf++, i);
        }
        const batches = [[near,nn],[far,nf]];
        if (guitars) batches.push([guitars,guitarCount]);
        for (const [x,n] of batches) {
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

// The underside of the clothed thigh in the chair pose lies .34 m above
// the model origin. Authored ground levels assume a .45 m seat.
export const seatedLift = scale => .45 - .34 * scale;

/** how a seated figure reaching over a table holds his body at effort e (0 sitting … 1 half risen and leaning far over):
 *  he leans from the hips first, then rises over his planted feet (the shins upright, the hips coming forward) and leans
 *  on. → { lean (rad), hip (rad, the thigh from hanging), drop (m, the hips below standing), slide (m, forward) } */
export function crowdReachBody(e = 0, lift = 0) {
    const k = Math.max(0, Math.min(1, e)), sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const r = sm(0.3, 1, k), hip = 1.5 - 1.4 * r;
    // Fade out the seated root correction as the figure stands on his feet.
    return { lean: 0.6 * Math.min(1, k / 0.35) + 0.6 * sm(0.35, 1, k), hip, drop: 0.4 - 0.4 * Math.cos(hip) + (0.05 + 0.4 * Math.cos(1.5)) * (1 - r) + lift * r,
        slide: 0.4 * (Math.sin(1.5) - Math.sin(hip)) };
}
/** the reaching body the shader is drawing now: [lean, hip, drop, slide] (for checks) */
export const crowdReachNow = () => UREACH.value.toArray();
/** the figure in pose 'reach' holds his body so (crowdReachBody; one reaching figure at a time) */
export function setCrowdReach(body) { const b = body || crowdReachBody(0); UREACH.value.set(b.lean, b.hip, b.drop, b.slide); }
/** a seated figure's right arm in the world, as the shader poses it ('sit' / 'play'; or reaching with `body`, crowdReachBody):
 *  { shoulder, elbow, wrist, palm } for a figure placed at { x, y, z, yaw, scale } (game/dev/crowd-arm.test.mjs) */
export function crowdArmPoints({ x = 0, y = 0, z = 0, yaw = 0, scale = 1 }, body = null) {
    const R = (ax, a) => new THREE.Matrix4()[`makeRotation${ax}`](a), S = new THREE.Vector3(SHOULDER_X, SHOULDER_Y, 0), E = new THREE.Vector3(ELBOW_X, ELBOW_Y, 0);
    const Rs = R('Z', 0).multiply(R('Y', 0.25)).multiply(R('X', -0.05)), Re = R('X', 1.2), Rw = R('Y', 1.2), W = new THREE.Vector3(ELBOW_X, WRIST_Y, 0); // (pose 1 'sit', right side: roll 0, yaw 0.25, pitch −0.05, elbow 1.2, wrist (0, −1.2, 0))
    const about = (p, m, c) => p.sub(c).applyMatrix4(m).add(c), arm = (p) => about(about(p, Re, E), Rs, S), b = body || { lean: 0, drop: 0.45, slide: 0 };
    const Hp = new THREE.Vector3(0, HIP_Y, 0), L = R('X', -Math.max(0, b.lean)), M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0, 'YXZ')), new THREE.Vector3(scale, scale, scale));
    const out = (p) => { about(p, L, Hp); p.y -= b.drop; p.z -= b.slide; return p.applyMatrix4(M); };
    return { shoulder: out(S.clone()), elbow: out(arm(E.clone())), wrist: out(arm(W.clone())), palm: out(arm(about(new THREE.Vector3(ELBOW_X, (WRIST_Y + KNUCKLE_Y) / 2, 0.01), Rw, W))) };
}
/** triangles of the near / far person model */
export function crowdTriangles() { const G = personGeometry(); return { near: G.near.index.count / 3, far: G.far.index.count / 3 }; }
