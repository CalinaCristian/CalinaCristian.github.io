// Four adjoining properties, with duplicate inventory pins at the street.
// Recheck the outlines and occupants before applying the surveyed profiles.
const site = {
    w414198187: { name:'', ring:[[-90.46,-174.14],[-100.47,-170.52],[-96,-158.07],[-87.48,-161.11],[-86.51,-158.71],[-79.73,-161.46],[-78.41,-158.17],[-68.85,-162.2],[-71.48,-169.14],[-78.94,-165.94],[-80.86,-171.17],[-73.08,-174.35],[-75.32,-180.06],[-84.59,-176.59],[-83.42,-173.5],[-89.5,-171.17]] },
    w414198181: { name:'X Hostel', ring:[[-100.07,-153.82],[-110.77,-148.96],[-106.2,-138.96],[-95.51,-143.82]] },
    w197737744: { name:'', ring:[[-126.01,-154.56],[-113.73,-158.64],[-111.14,-152.4],[-114.66,-150.72],[-123.42,-147.61]] },
    w197737745: { name:'Central Guesthouse Bucharest', ring:[[-115.34,-162.56],[-105.33,-166.24],[-101.36,-156.64],[-111.14,-152.4],[-113.73,-158.64]] },
    w197737746: { name:'', ring:[[-114.66,-150.72],[-123.42,-147.61],[-127.23,-146.25],[-126.6,-144.12],[-122.1,-135.4],[-119.97,-132.21],[-116.15,-134.11],[-117.15,-136.18],[-110.06,-138.89],[-111.03,-141.14],[-109.38,-141.98]] },
    w851521883: { name:'Piata Uniri Cozy Inn', ring:[[-111.75,-181.96],[-108.17,-171],[-120.08,-167.58],[-118.9,-162.79],[-132.29,-158.22],[-137.81,-173.98]] },
};

export function matchesBalcesti(b, profileOnly=false) {
    const s=site[b.sourceId];
    // Geometry-only callers omit the occupant field. A present but
    // empty name still invalidates a previously named elevation.
    return !!s && (profileOnly && b.name===undefined || (b.name || '')===s.name) && !b.skip && !b.minH && !b.passageSolids && !b.passages?.length &&
        !b.holes?.length && !b.sourceSurface && !b.overlapCut && !b.assembly && !b.sourceColour && !b.sourceRoofColour &&
        !b.material && !(b.flags&1) && b.ring?.length===s.ring.length &&
        b.ring.every(([x,z],i)=>Math.hypot(x-s.ring[i][0],z-s.ring[i][1])<.035);
}
