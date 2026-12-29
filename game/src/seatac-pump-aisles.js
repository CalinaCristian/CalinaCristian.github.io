// Shell, S 170th St. Opposite sides of the pumps have separate OSM
// centrelines. The generic 6 m bidirectional streets overlap each other.
// Keep access both ways along each aisle, with one vehicle at a time.
// See research/seattle-canopy-heights.md for the plan and assumptions.
const aisles = {
    w926139369: [[-791.51,-58.78],[-796.97,-58.58]],
    w926139370: [[-791.48,-64.52],[-797.18,-64.31]],
    w926139371: [[-816.32,-34.17],[-815.56,-38.69]],
    w926139373: [[-805.09,-64.01],[-809.70,-63.83]],
    w926139374: [[-797.18,-64.31],[-805.09,-64.01]],
    w926139375: [[-804.87,-58.30],[-809.63,-58.12]],
    w926139376: [[-796.97,-58.58],[-804.87,-58.30]],
    w926139377: [[-809.63,-58.12],[-812.49,-56.94],[-817.23,-54.97],[-818.58,-47.14]],
    w926139378: [[-818.58,-47.14],[-819.91,-39.42]],
    w926139379: [[-819.91,-39.42],[-820.92,-33.58]],
    w926139380: [[-815.56,-38.69],[-814.25,-46.46]],
    w926139381: [[-814.25,-46.46],[-812.49,-56.94]],
};
const covered = new Set(['w926139374','w926139376','w926139378','w926139380']);

// Include the directly connected approaches. Keeping a two-lane approach
// would flare both ends of the short covered aisle over its pump island.
export function seatacPumpAisles(data, nodes) {
    if (data.district?.id !== 'seatac' || !data.roadSourceGeometry ||
        !['w647566814','w647569414'].every(id=>data.buildingCanopies?.[data.buildingIds?.indexOf(id)])) return;
    const result = new Map();
    for (const [i,r] of data.roads.entries()) {
        const src = data.roadSourceGeometry[i], plan = aisles[src?.sourceId];
        if (!plan) continue;
        const t = src.tags;
        if (data.sharedLanes?.[i] || data.roadWidths?.[i] || data.classes[r[1]] !== 'service' ||
            r[2] !== 1 || r[3] !== 1 || r[4] || r[5] !== 30 || r[8] || r[9] ||
            t?.highway !== 'service' || Object.keys(t).some(k=>!['highway','covered','maxheight'].includes(k)) ||
            covered.has(src.sourceId) !== (t.covered === 'yes') || src.projected?.length !== plan.length ||
            r.length !== 10+plan.length || plan.some(([x,z],j) => {
                const node = nodes[r[10+j]], [u,v] = src.projected[j];
                return !node || !(Math.hypot(u-x,v-z)<.08 && Math.hypot(node.x-x,node.z-z)<.08);
            })) return;
        result.set(i,{sourceId:src.sourceId, widthM:3, pumpAisle:true, source:'estimate:paired service aisles at S 170th St'});
    }
    if (result.size === Object.keys(aisles).length) return result;
}

// The west bay's two ways are only 4.4 m apart. Centre the smaller
// island between those exact ways and keep the renderer’s obstacle test.
export function westPumpCentre(st) {
    if (st.review?.id !== 'w647566814' || !st.lanes?.length ||
        !['w926139378','w926139380'].every(id=>st.pumpAisles?.includes(id))) return;
    const pair = ['w926139378','w926139380'].map(id => st.lanes.find(line => line.length === 2 && line.every(([x,z],i) =>
        Math.hypot(x-aisles[id][i][0],z-aisles[id][i][1]) < .08)));
    if (pair.every(Boolean)) return [0,1].map(i=>pair.flat().reduce((sum,p)=>sum+p[i],0)/4);
}
