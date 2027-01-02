// Two ARCEN records share a single OSM outline. See research/patrichi-villas.md.
const outline=[
    [-113.5062,-174.4884],[-125.0531,-170.4876],[-126.0703,-173.4104],
    [-142.3377,-167.776],[-140.9549,-163.7863],[-144.7376,-162.475],
    [-143.0926,-157.7296],[-146.486,-156.5628],[-143.1006,-146.8165],
    [-138.849,-148.2834],[-136.2741,-140.8709],[-121.3657,-146.0386],
    [-123.2014,-151.3173],[-107.3632,-156.7961]
];

export function matchesPatrichi(b,tags) {
    if (b.sourceId!=='w437256701' || b.sourceColour || b.sourceRoofColour || b.minH || b.heightSourceCode===0 ||
        b.skip || b.flags&1 || b.passages?.length || b.holes?.length || b.overlapCut || b.assembly ||
        b.ring?.length!==outline.length || !b.roofProfile || b.roofProfile.heightSource?.startsWith('OSM')) return false;
    return ![tags,b.roofProfile.raw,b.roofProfile.originalOSM].some(t=>t&&Object.keys(t).some(k=>
        /^(?:height|min_height|building:(?:min_level|levels|colour|material)|roof:)/.test(k))) &&
        outline.every(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.01);
}
