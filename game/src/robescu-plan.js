// Ordered street corners, including the short returns into the two yards.
// The two street buildings share one edge in opposite directions.
const outlines = {
    w263459432:[[-101.85,-348],[-100.82,-338.77],[-84.17,-340.64],[-85.49,-352.34],[-99.02,-350.82],[-98.74,-348.34]],
    w263459435:[[-121.09,-355.66],[-130.87,-354.4],[-128.79,-342.16],[-120.94,-336.8],[-100.82,-338.77],[-101.85,-348],[-103.87,-347.91],[-104.09,-350.47],[-114.24,-350.05],[-114.36,-352.22],[-117.82,-354.23],[-120.69,-353.59]],
    w1465245681:[[-107.37,-367.81],[-104.16,-354.09],[-79.14,-360.51],[-80.78,-367.6],[-99.85,-363.17],[-101.01,-369.18]],
};

export function robescuOutline(b) {
    const outline=outlines[b?.sourceId];
    if (!outline || b.skip || b.minH || b.holes?.length || b.assembly || b.overlapCut || b.passages?.length ||
        b.passageSolids || b.flags & 1 || b.ring?.length!==outline.length ||
        !b.ring.every(([x,z],i)=>Math.hypot(x-outline[i][0],z-outline[i][1])<.04)) return false;
    if (!b.sourceSurface) return true;
    const seam=b.sourceId==='w263459432' ? 0 : 4;
    const walls=b.sourceSurface.walls;
    return b.sourceId!=='w1465245681' && walls?.length===outline.length &&
        walls.every((runs,i)=>i===seam || (runs.length===1 && runs[0].t0===0 && runs[0].t1===1 &&
            runs[0].y0<=.2 && runs[0].y1>=b.roofProfile.eavesM-.001));
}

export function robescuPair(house,corner) {
    return house?.sourceId==='w263459432' && corner?.sourceId==='w263459435' &&
        robescuOutline(house) && robescuOutline(corner) &&
        house.ring.slice(0,2).every(([x,z],i)=>x===corner.ring[5-i][0] && z===corner.ring[5-i][1]);
}
