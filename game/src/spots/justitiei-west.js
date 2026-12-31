// Strada Justiției 57, garden wing. See research/parliament-south.md.
// The way is still v1. All four constituent nodes moved in changeset
// 192391607 after our 7 November extract. Preserve the raw source.
const november7=[[158.9,252.6],[190.2,246.6],[192.8,260.1],[161.5,266.1]];
const november24=[
    [26.0924941,44.4251570], // 2476749252 v2
    [26.0926858,44.4251543], // 2476749253 v2
    [26.0928328,44.4249166], // 2476749250 v2
    [26.0926737,44.4248664], // 2476749249 v2
];

export const JUSTITIEI_WEST={h:18,floors:6,roofShape:'flat',home:true};

// The same edit deleted exactly these four trees from inside the revised
// footprint. Keep the neighbouring trees, including those on the lawn.
const removed=[
    [174.4,273,'22'], // 3453168413 v4
    [178.3,271.3,'23'], // 3453168447 v4
    [179.9,262.5,'11'], // 3453168655 v4
    [168.5,245.5,'25'], // 3453169328 v4
];
export function justitieiTrees(trees) {
    return trees.filter(([x,z,,,height])=>!removed.some(([X,Z,h])=>X===x && Z===z && h===height));
}

export function justitieiFootprint(data,b) {
    if(data.id!=='buc-parliament' || data.built!=='2026-11-07T03:11:20.466Z' ||
        data.origin?.lon!==26.0905 || data.origin?.lat!==44.42735 ||
        data.projection?.mLon!==79628.31 || data.projection?.mLat!==111120.59 ||
        b.id!=='w239902333' || b.k!=='yes' || Object.keys(b).length!==3 ||
        b.poly?.length!==november7.length || november7.some(([x,z],i)=>
            b.poly[i]?.[0]!==x || b.poly[i][1]!==z || b.poly[i].length!==2))return null;
    const metres=v=>Math.round(v*10)/10;
    return november24.map(([lon,lat])=>[
        metres((lon-data.origin.lon)*data.projection.mLon),
        metres((data.origin.lat-lat)*data.projection.mLat),
    ]);
}
