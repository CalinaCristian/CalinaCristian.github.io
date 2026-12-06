// The player's own body in first person: two arms with hands, a torso, two legs with shoes. The caller gives hand and
// foot targets in body space each frame (x right, y up from the floor, z back; the eyes look along -z), two-bone IK
// bends the elbows and knees. The arms and hands are the game's shared first-person hands (../first-person-hands.js:
// the fingered hand skin with its wrist, cuff and sleeve of PLAYER_ARM, one mesh for both), placed from this IK; the
// torso, legs and shoes are 8 meshes. Nothing is allocated per frame.
import * as THREE from '../../vendor/three.module.min.js';
import { FirstPersonHands, handsMaterial, PLAYER_ARM } from '../first-person-hands.js';

/** the wrist's distance behind the palm's middle of the shared hand; how far the open dance hand is curled */
const WRIST_Z = 0.096, OPEN_CURL = 0.22;

const UP = new THREE.Vector3(0, 1, 0);
export const BODY = { eye: 1.65, eyeForward: .08, shoulder: [.2, 1.42, .03], hip: [.1, .9, .08], upperArm: .29, foreArm: .26, thigh: .43, shin: .43, ankle: .09 };

function merged(parts) {
    let vertices = 0, indices = 0;
    for (const [g, m] of parts) { g.applyMatrix4(m); vertices += g.attributes.position.count; indices += g.index.count; }
    const position = new Float32Array(vertices * 3), normal = new Float32Array(vertices * 3), index = new Uint16Array(indices); let v = 0, i = 0;
    for (const [g] of parts) { position.set(g.attributes.position.array, v * 3); normal.set(g.attributes.normal.array, v * 3);
        for (let k = 0; k < g.index.count; k++) index[i++] = g.index.array[k] + v; v += g.attributes.position.count; g.dispose(); }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(position, 3)); out.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); out.setIndex(new THREE.BufferAttribute(index, 1));
    return out;
}
const at = (x, y, z, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(sx, sy, sz));

function shoeGeometry() {
    return merged([[new THREE.BoxGeometry(.104, .062, .22), at(0, .031, -.03)], [new THREE.CylinderGeometry(.052, .052, .062, 10), at(0, .031, -.14, 0, 0, 1, 1, 1.2)],
        [new THREE.BoxGeometry(.086, .035, .12), at(0, .075, .015)]]);
}

export function firstPersonLimbs({ shirt = PLAYER_ARM.sleeve, trousers = '#243d61', shoes = '#f4f0e6' } = {}) {
    const root = new THREE.Group(); root.name = 'first-person-limbs'; root.visible = false;
    const material = (color) => new THREE.MeshStandardMaterial({ color, roughness: .82 });
    const M = { shirt: material(shirt), trousers: material(trousers), shoes: material(shoes) }, geometries = [];
    const arms = new FirstPersonHands(handsMaterial(), { name: 'dance-arms' }); root.add(arms.mesh);
    const mesh = (geometry, mat, name) => { const m = new THREE.Mesh(geometry, mat); m.name = name; m.frustumCulled = false; m.castShadow = false; root.add(m); geometries.push(geometry); return m; };
    const limb = (top, bottom, mat, name) => { const g = new THREE.CylinderGeometry(top, bottom, 1, 10); g.translate(0, .5, 0); return mesh(g, mat, name); };
    const torso = mesh(new THREE.CylinderGeometry(.165, .15, .54, 12), M.shirt, 'torso'); torso.scale.set(1.22, 1, .74); torso.position.set(0, 1.17, .1);
    const hips = mesh(new THREE.CylinderGeometry(.15, .15, .2, 12), M.trousers, 'hips'); hips.scale.set(1.2, 1, .76); hips.position.set(0, .86, .12);
    const sides = [-1, 1].map((side) => ({ side,
        thigh: limb(.062, .08, M.trousers, 'thigh'), shin: limb(.046, .06, M.trousers, 'shin'), shoe: mesh(shoeGeometry(), M.shoes, 'shoe'),
        shoulder: new THREE.Vector3(side * BODY.shoulder[0], BODY.shoulder[1], BODY.shoulder[2]), hip: new THREE.Vector3(side * BODY.hip[0], BODY.hip[1], BODY.hip[2]),
        elbowPole: new THREE.Vector3(side, -.7, .35).normalize(), kneePole: new THREE.Vector3(side * .12, 0, -1).normalize() }));
    const back = new THREE.Vector3(), BACK_OF_HAND = new THREE.Vector3(0, .45, 1).normalize(); // (the backs of the hands face the dancer's own eyes)
    const dir = new THREE.Vector3(), perp = new THREE.Vector3(), joint = new THREE.Vector3(), end = new THREE.Vector3(), target = new THREE.Vector3();
    const span = (m, a, b) => { dir.subVectors(b, a); const length = dir.length() || 1e-4; m.position.copy(a); m.quaternion.setFromUnitVectors(UP, dir.multiplyScalar(1 / length)); m.scale.set(1, length, 1); };
    /** bend a two-bone chain from `from` toward `target`: leaves the middle joint in `joint` and the reached end in `end` */
    const bend = (from, la, lb, pole) => {
        dir.subVectors(target, from); const far = dir.length() || 1e-4, reach = Math.max(Math.abs(la - lb) + .02, Math.min(la + lb - .004, far)); dir.multiplyScalar(1 / far);
        const along = (la * la - lb * lb + reach * reach) / (2 * reach), out = Math.sqrt(Math.max(0, la * la - along * along));
        perp.copy(pole).addScaledVector(dir, -pole.dot(dir)); if (perp.lengthSq() < 1e-6) perp.set(0, 0, 1); perp.normalize();
        joint.copy(from).addScaledVector(dir, along).addScaledVector(perp, out); end.copy(from).addScaledVector(dir, reach);
    };
    return {
        object: root, sides, arms, triangles: geometries.reduce((n, g) => n + g.index.count / 3, 0) + arms.triangles,
        /** stand the body at a floor point, facing `yaw` (a camera yaw: 0 looks along -z) */
        place(x, y, z, yaw) { root.position.set(x, y, z); root.rotation.y = yaw; },
        /** hands: wrist targets; feet: sole centres with a toe-out `yaw`. Index 0 left, 1 right. */
        pose(hands, feet) {
            for (let i = 0; i < 2; i++) { const s = sides[i], h = hands[i], f = feet[i];
                target.set(h.x, h.y, h.z); bend(s.shoulder, BODY.upperArm, BODY.foreArm, s.elbowPole);
                // the shared arm: its elbow and shoulder are this IK's, the hand runs on from the wrist along the forearm
                const q = arms.pose[i]; q.elbow.copy(joint); q.shoulder.copy(s.shoulder);
                dir.subVectors(end, joint).normalize(); q.z.copy(dir).negate();
                back.copy(BACK_OF_HAND).addScaledVector(q.z, -BACK_OF_HAND.dot(q.z)); if (back.lengthSq() < 1e-6) back.set(0, 1, 0); q.y.copy(back.normalize()); q.x.crossVectors(q.y, q.z);
                q.o.copy(end).addScaledVector(dir, WRIST_Z); q.curl = OPEN_CURL; q.tube = .03;
                target.set(f.x, f.y + BODY.ankle, f.z + .03); bend(s.hip, BODY.thigh, BODY.shin, s.kneePole);
                span(s.thigh, s.hip, joint); span(s.shin, joint, end);
                s.shoe.position.set(end.x, end.y - BODY.ankle, end.z - .03); s.shoe.rotation.set(0, f.yaw || 0, 0);
            }
            arms.write();
        },
        dispose() { root.removeFromParent(); arms.mesh.geometry.dispose(); arms.mesh.material.dispose(); for (const g of geometries) g.dispose(); for (const m of Object.values(M)) m.dispose(); },
    };
}
