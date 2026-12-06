// ============================================================================
//  The player's own two hands for the Pike Place Fish catch: sleeved forearms and open palms held out under a sheet of
//  white butcher paper (the wrapper's catch). The arms are the game's shared first-person hands
//  (../first-person-hands.js: mitten hand with a thumb, wrist, cuff, sleeve, PLAYER_ARM colours), posed here palms up.
//  Camera space: add `group` to the camera. pose({ x, reach, clamp, toss, slip, t }) moves them; nothing here knows
//  about the game.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import { FirstPersonHands, handsMaterial } from '../first-person-hands.js';

const PAPER = '#efe4cc';
const _m = new THREE.Matrix4(), _e = new THREE.Euler();

export function createFishHands() {
    const group = new THREE.Group(); group.name = 'fish-catch-hands'; group.visible = false;
    const paperMat = new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.9, side: THREE.DoubleSide });
    const arms = new FirstPersonHands(handsMaterial(), { name: 'fish-catch-arms' }); group.add(arms.mesh);
    /** one hand palm up at (x, 0, 0) of the group, rolled `roll` towards the other and turned `yaw`, fingers towards −z */
    const place = (i, x, roll, yaw, curl) => {
        const q = arms.pose[i], side = i ? 1 : -1; _m.makeRotationFromEuler(_e.set(0, yaw, roll));
        q.x.set(-1, 0, 0).transformDirection(_m); q.y.set(0, -1, 0).transformDirection(_m); q.z.set(0, 0, 1).transformDirection(_m); // (the back of the hand faces down)
        q.o.set(x, 0, -0.05); q.curl = curl; q.tube = 0.05;
        q.elbow.set(x + side * 0.1, -0.22, 0.42); q.shoulder.set(side * 0.24, -0.3, 0.95);
    };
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
            place(0, -gap, -roll, -0.1, curl); place(1, gap, roll, 0.1, curl); arms.write();
        },
        dispose() { group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); arms.mesh.material.dispose(); paperMat.dispose(); group.removeFromParent(); },
    };
}
