import { makeHeldHands } from '../first-person-hands.js';

// A parked prop needs no hands. Keep one rig ready per visit and move it
// with the active prop. An overlapping activity must never steal a visible
// pair, and a disposed activity must not leave a dead buffer in the pool.
const visits = new WeakMap();

export function propHands(ctx, root) {
    let rigs = visits.get(ctx);
    if (!rigs) visits.set(ctx, rigs = new Set());
    function create() {
        const rig = makeHeldHands();
        rigs.add(rig);
        rig.mesh.geometry.addEventListener('dispose', () => rigs.delete(rig));
        root.add(rig.mesh);
        return rig;
    }
    let current = rigs.size ? null : create();
    function active() {
        if (current?.mesh.parent === root && rigs.has(current)) return current;
        for (const rig of rigs) {
            if (rig.mesh.parent?.visible) continue;
            root.add(rig.mesh);
            rig.rest(0);
            rig.rest(1);
            current = rig;
            return current;
        }
        current = create();
        return current;
    }
    return {
        hold(side, item, grip) { active().hold(side, item, grip); },
        rest(side) { active().rest(side); },
        get hands() { return active().hands; },
        write() { active().write(); },
    };
}
