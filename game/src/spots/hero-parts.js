// Source building parts that belong to a building a scene model replaces (ctx.skipBuildings).
// buildBuildings already leaves out the parts that lie exactly inside a replaced outline (sourceHeroMembers). Scene
// coordinates are stored on a 0.1 m grid, so a part that traces its outline with other vertices (a wall ring, an eaves
// band) leaves rounding slivers outside it, fails that exact test and was drawn as a generic wall in the model's own
// walls: two shells in one place, which flicker. Such a part belongs to the replaced building too.
import { footprintCoverage, ringArea } from '../building-parts.js';

const GRID = 0.1;          // coordinate step of the scene data, metres
const SLIVER_WIDTH = 0.01; // mean overhang along the part's perimeter that is still rounding, metres
const boundsOf = (ring) => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of ring) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return [x0, z0, x1, z1]; };
const perimeter = (ring) => ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + Math.hypot(p[0] - q[0], p[1] - q[1]); }, 0);

/**
 * The declared ids plus every part whose footprint lies in exactly one declared outline except for a rounding sliver
 * (at most one grid step beyond its bounds, and on average under 1 cm along the part's perimeter; a real one-step
 * overhang along a tenth of the perimeter is more than that and stays). Parts in a courtyard hole are not members.
 */
export function replacedBuildingParts(buildings, declared) {
    const ids = new Set(declared);
    const parents = buildings.filter((b) => ids.has(b.id) && !b.part && b.poly?.length >= 3).map((b) => ({ b, bb: boundsOf(b.poly) }));
    if (!parents.length) return ids;
    for (const part of buildings) {
        if (!part.part || ids.has(part.id) || !(part.poly?.length >= 3)) continue;
        const pb = boundsOf(part.poly), area = Math.abs(ringArea(part.poly)), sliver = Math.max(0.001, perimeter(part.poly) * SLIVER_WIDTH);
        const owners = parents.filter(({ b, bb }) => pb[0] >= bb[0] - GRID && pb[1] >= bb[1] - GRID && pb[2] <= bb[2] + GRID && pb[3] <= bb[3] + GRID
            && footprintCoverage(b.poly, [part.poly]).outside <= sliver
            && (!b.holes?.length || footprintCoverage(part.poly, b.holes).uncovered >= area - sliver));
        if (owners.length === 1) ids.add(part.id);
    }
    return ids;
}
