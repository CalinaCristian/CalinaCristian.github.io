// ETTI Leu A, one OSM outline with a high bar across the lower teaching wings.
// Aerial position, floor count and scale in research/grozavesti-sections.md.
import { makeRoofProfile } from '../building-roofs.js';
import { pointInPolygon } from '../util.js';
import { centroid, polysCross, signedArea } from '../world-shared.js';

const id = 'w170952561';

export function addLeuUpperFloors(key, data, bRecs) {
    if (key !== 'bucharest-grozavesti') return;
    const i = data.buildingIds?.indexOf(id), base = bRecs[i];
    if (!base || base.skip || base.sourceId !== id || base.type !== 'university' ||
        base.assembly || base.assemblyParts || data.buildingAssemblies?.[i] || base.holes.length || base.passages?.length ||
        base.minH !== 0 || base.h !== 14.5 || base.heightSourceCode === 0 || base.levels ||
        base.roofProfile?.shape !== 'flat' || base.roofProfile.heightSource !== 'style estimate') return;

    // District metres. Only the spine rises above the podium. Keep the cross wings exposed.
    const ring = [[-166.8, 808], [-76.4, 806.3], [-76.1, 821], [-166.5, 822.7]];
    if (!ring.every(([x, z]) => pointInPolygon(x, z, base.ring)) || polysCross(ring, base.ring)) return;
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), h = 33.5, minH = base.h;
    const roofProfile = makeRoofProfile({ ring, height: h, minHeight: minH, heightIsTotal: true,
        heightSource: 'UPB floor count estimate' });
    // Use the district's normal roof queries, surface collision and source identity.
    // The ground building retains the faculty name and all POIs.
    bRecs.push({ ...base, i: bRecs.length, derivedFrom: i, ring, c: centroid(ring), area: Math.abs(signedArea(ring)),
        x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs),
        h, minH, levels: 5, roofProfile, name: '', flags: 0, style: 'interwar' });
}
