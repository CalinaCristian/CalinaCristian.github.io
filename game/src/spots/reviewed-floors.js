// Cișmigiu floor counts without a surveyed height. See research/cismigiu-floors.md.
import { replacedBuildingParts } from './hero-parts.js';

const FLOORS = {
    w1158251739: {
        levels: 7, // Ostașilor 8, including three recessed levels
        ring: [[-476.6,-48.4],[-475.5,-50.2],[-475.6,-51.9],[-477.3,-54],[-489.3,-66.5],
            [-503.4,-58.3],[-500.7,-53.4],[-508.2,-50.7],[-503.5,-40],[-501.2,-37],
            [-496.8,-34.4],[-491.9,-44.5],[-486.6,-42.1]],
    },
    w163639742: {
        levels: 8, mansard: true, name: 'Volo Hotel', addr: '6 Bulevardul Schitu Măgureanu',
        ring: [[-107,321.1],[-108.1,324.7],[-108.9,328.9],[-107.3,333.3],[-103.5,335.1],
            [-95.9,337],[-93.4,327.6],[-97.6,327.4],[-99.9,326],[-99.1,323]],
    },
    w170814776: {
        levels: 6, mansard: true, name: 'Hotel Venezia', addr: '2 Strada Pompiliu Eliade',
        ring: [[-238,220.3],[-244,233.5],[-244.3,234.8],[-244.6,236],[-244.7,237.3],
            [-244.5,238.4],[-244,239.6],[-243.3,241],[-232.5,247.2],[-226.7,238.4],
            [-228.4,237.2],[-230.2,233.5],[-229.2,231.1],[-226,231.3],[-225.1,225.5],[-226.8,224.8]],
    },
};

export function cismigiuFloors(b, buildings) {
    const site = FLOORS[b.id];
    if (!site || b.k !== 'yes' || b.addr !== site.addr || b.name !== site.name ||
        b.tourism !== (site.name ? 'hotel' : undefined) || b.shop || b.amenity ||
        b.h != null || b.lv != null || b.minH != null || b.minLv != null ||
        b.roof || b.roofTags || b.roofH != null || b.estimatedRoof || b.estimatedHeight != null ||
        b.estimatedLevels != null || b.reviewedFloors != null || b.part || b.hasParts || b.holes?.length ||
        b.poly?.length !== site.ring.length ||
        !site.ring.every(([x,z],i) => b.poly[i][0] === x && b.poly[i][1] === z)) return;
    // Even one small mapped part can invalidate the count for this outline.
    if (replacedBuildingParts(buildings, [b.id]).size > 1) return;

    // The existing scene estimator needs the occupied roof level for the
    // silhouette. The façade counts only the storeys below the cornice.
    return { ...b, estimatedLevels: site.levels, reviewedFloors: site.levels - (site.mansard ? 1 : 0),
        ...(site.mansard && { estimatedRoof: 'mansard' }) };
}
