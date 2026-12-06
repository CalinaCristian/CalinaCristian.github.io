// Rachel the Piggy Bank (OSM n3559896932): rub the snout, then drop a coin. "Legend has it that if you rub Rachel's snout
// and make a donation, you'll have good luck" (pikeplacemarket.org, "Rachel the Piggy Bank"); the coins go to the Market
// Foundation. A small thing to do in passing: it is not listed as an activity and earns nothing.
import * as THREE from '../../../vendor/three.module.min.js';
import { activityFlow } from '../participation.js';

function handProp() {
    const root = new THREE.Group(); root.name = 'held-rubbing-hand'; root.visible = false;
    const M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: .7 }), add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.frustumCulled = false; root.add(o); return o; };
    const arm = add(new THREE.CylinderGeometry(.036, .046, .3, 12), M('#a87555'), .035, -.06, .17); arm.rotation.set(-1.25, 0, -.16); // forearm, in from the lower right
    add(new THREE.SphereGeometry(.05, 12, 8), M('#c38d68'), 0, 0, 0).scale.set(.85, 1.05, .4);                                  // the palm, flat on the bronze
    for (let i = 0; i < 4; i++) add(new THREE.CapsuleGeometry(.011, .045, 3, 8), M('#c38d68'), -.03 + i * .02, .068 - Math.abs(i - 1.5) * .008, -.004);
    return root;
}

/** (x, z): Rachel; snout: THREE.Vector3 (world); coin: the coinDrop helper that follows the rub */
export function addRachelLuck(ctx, { x, z, snout, coin }) {
    const flow = activityFlow(ctx), hand = handProp(), parking = new THREE.Group(); parking.name = 'rachel-hand-parking'; parking.visible = false; ctx.add(parking); parking.add(hand);
    const away = () => { hand.visible = false; parking.add(hand); };
    // stand in front of the snout, an arm's length away (the visitor walks round to it: no jump)
    const stand = { x: snout.x + (snout.x - x) / Math.hypot(snout.x - x, snout.z - z) * .78, z: snout.z + (snout.z - z) / Math.hypot(snout.x - x, snout.z - z) * .78 };
    const it = { kind: 'coin', offer: false, x: stand.x, z: stand.z, r: 1.7, source: 'n3559896932', label: 'Rub Rachel\'s snout for luck', cond: () => !flow.active,
        use: (s) => flow.begin(s, {
            title: '🐷 Rachel the Piggy Bank', action: 'Rub the snout (E)', focus: snout,
            help: 'Market legend: rub Rachel\'s snout and make a donation, and you will have good luck. Rub first, then the coin.',
            started(_s, r) { r.rub = false; r.near = false; r.t = 0; r.busy = true; r.status.textContent = 'You step round to her snout.'; s.camera.add(hand); hand.visible = false; },
            actioned(_s, r) { if (r.rub || !r.near) return; r.rub = true; r.t = 0; r.busy = true; r.status.textContent = 'Round and round. For luck.'; },
            update(dt, _s, r) {
                const c = s.ctl;
                if (!r.near) { // walk up to the snout and look at it
                    const dx = stand.x - c.x, dz = stand.z - c.z, d = Math.hypot(dx, dz), st = Math.min(d, 1.3 * dt); if (d > .03) { c.x += dx / d * st; c.z += dz / d * st; c.y = s.spot.ground.groundAt(c.x, c.z, c.y + .5); }
                    const want = Math.atan2(-(snout.x - c.x), -(snout.z - c.z)), a = Math.atan2(Math.sin(want - c.heading), Math.cos(want - c.heading)), pitch = Math.atan2(snout.y - c.y - 1.65, Math.hypot(snout.x - c.x, snout.z - c.z));
                    c.heading += a * Math.min(1, dt * 5); c.pitch += (pitch - c.pitch) * Math.min(1, dt * 5); c.place?.();
                    if (d <= .03 && Math.abs(a) < .05) { r.near = true; r.busy = false; hand.visible = true; hand.position.set(.16, -.3, -.42); hand.rotation.set(0, 0, 0); r.status.textContent = 'The snout is worn bright where a great many hands have been.'; }
                    return;
                }
                if (!r.rub) return;
                r.t += dt; const u = Math.min(1, r.t / 2), reach = Math.min(1, u * 4) * (u > .85 ? (1 - u) / .15 : 1), a = r.t * 8;
                hand.position.set(.16 - .13 * reach + Math.cos(a) * .035 * reach, -.3 + .2 * reach + Math.sin(a) * .03 * reach, -.42 - .28 * reach); hand.rotation.set(-.35 * reach, 0, 0);
                r.progress.value = u;
                if (u >= 1) flow.complete();
            },
            cancel: away,
            complete(s2) { away(); coin.start(s2); },
        }) };
    ctx.interactables.push(it);
    return it;
}
