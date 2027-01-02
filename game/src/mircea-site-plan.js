// The October 2026 worksite is bounded by the Dacia and Marina footprints.
const outline=[[168.04,-138.5],[164.68,-128.15],[179.2,-127.05],[182.31,-128],[183.68,-129.91],[184.74,-138.31]];

export function mirceaSite(b,tags) {
    return b.sourceId==='w1576034831' && b.type==='construction' && !b.skip && !b.name &&
        !b.minH && !b.assembly && !b.overlapCut && !b.holes?.length && !b.passages?.length &&
        !b.passageSolids && !b.sourceColour && !b.sourceRoofColour && !b.canopy && !b.cv &&
        (tags?.building==null || tags.building==='construction') && !tags?.shop && !tags?.amenity &&
        !tags?.['building:colour'] && !tags?.['roof:colour'] &&
        b.ring?.length===outline.length && b.ring.every(([x,z],i)=>Math.hypot(x-outline[i][0],z-outline[i][1])<.04);
}
