import { angleDiff, clamp } from './util.js';

// Route directions can jump at a leg boundary, while a walker squeezing past
// someone may get a different escape direction every step. Keep that motion
// independent of the body's facing. Require an abrupt new direction to persist
// briefly, then turn the short way at no more than 4.5 radians/second.
export function pedestrianYaw(p, current, target, dt) {
    if (current == null || !(dt > 0)) {
        p.facingGoal = target;
        p.turnTime = 0;
        return target;
    }
    const goal = p.facingGoal ?? current;
    if (target !== goal && Math.abs(angleDiff(goal, target)) > .8) {
        if (!p.turnTime || Math.abs(angleDiff(p.turnCandidate, target)) > .6) {
            p.turnCandidate = target;
            p.turnTime = 0;
        }
        p.turnTime += dt;
        if (p.turnTime < .1) target = goal;
        else p.turnTime = 0;
    } else p.turnTime = 0;
    p.facingGoal = target;
    if (current === target) return current;
    const delta = angleDiff(current, target), step = Math.min(.4, 4.5 * dt);
    if (Math.abs(delta) < .001) return current + delta;
    return current + clamp(delta * Math.min(1, dt * 9), -step, step);
}
