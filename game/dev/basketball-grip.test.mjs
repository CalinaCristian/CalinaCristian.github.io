import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { ballOffset, cupBasketball } from '../src/basketball-grip.js';
import { BASKETBALL_RADIUS as R } from '../src/basketball.js';
import { makeWalkBody } from '../src/first-person-walk.js';

test('both hands stay on the ball with bent elbows during a sprint and a downward glance', () => {
    const body = makeWalkBody(), centre = new THREE.Vector3(), wrist = new THREE.Vector3();
    const f = { x:0, y:0, z:0, jumpY:0, heading:0, pitch:0, vx:0, vz:0, vel:0,
        carryPose(hands, fig, eyeY, pitch, run, angle) {
            ballOffset(centre,pitch,run,angle);
            cupBasketball(hands,fig,eyeY,centre,R);
            centre.y += eyeY;
        } };
    for (let i=0;i<180;i++) {
        f.pitch = -1.3 * Math.sin(i * Math.PI / 180);
        f.vel = i < 10 || i >= 160 ? 0 : 4.6; f.vz = -f.vel;
        body.step(1/60,f,1.65);
        for (const [side,q] of body.hands.pose.entries()) {
            body.hands.wrist(q,wrist,side);
            assert.ok(Math.abs(q.o.distanceTo(centre)-R) < .002);
            assert.ok(Math.abs(q.elbow.distanceTo(wrist)-.27) < .001);
            assert.ok(Math.abs(q.elbow.distanceTo(q.shoulder)-.33) < .001);
            assert.ok(q.z.angleTo(q.elbow.clone().sub(wrist)) < Math.PI/4, 'wrist flexion');
            if (i % 15 === 0) {
                // Check the rendered pads, not just the palm pivots. The two
                // thumb phalanges use bones 14 and 15 in the shared hand skin.
                const { skin, posAttr, SIDE } = body.hands;
                let tip = Infinity;
                for (let v = 0; v < skin.pos.length / 3; v++) {
                    const bone = skin.bone[v * 4];
                    if (bone !== 14 && bone !== 15) continue;
                    const gap = wrist.fromBufferAttribute(posAttr, side * SIDE + v).distanceTo(centre) - R;
                    assert.ok(gap > -0.001, 'thumb stays outside the ball');
                    if (bone === 15) tip = Math.min(tip, gap);
                }
                assert.ok(tip < 0.002, 'thumb reaches the ball');
            }
        }
    }
});
