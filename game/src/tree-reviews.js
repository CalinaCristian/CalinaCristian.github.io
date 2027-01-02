// Reviewed physical tree exclusions: a source crown (aerial measurement compiled into the district pack as `kind: 'osm'`
// without an OSM tree node) that a street-level review shows does not stand where it was measured. The source record stays
// in the pack; the generated tree is listed and left out after generation, like the basin / tram conflicts in world.js, so
// every retained tree keeps its rotation, colour and random stream. Each entry names its evidence (official panorama pose,
// looked at only; nothing stored or traced). Match: the nearest source crown within `radiusM` of the reviewed point.
// Moșilor 88, at the corner posts and parked vehicles. No trunk in
// ARCEN 3479 or Mapillary 168572035185036. Keep the tree at Botev 20.
export function mosilorCornerCrown(x,z,t,radius,taxon,circ,leaf) {
    return !taxon && !circ && leaf===37 && t===152 && radius===22 &&
        (x===-153.3 && z===-396 || x===-155.8 && z===-393.4);
}

// Strada Sfânta Vineri 9. The ARCEN 42472 gate photo and the district
// forecourt view show paving here. Only the two unlabelled aerial
// detections match, never the OSM Prunus at (-201.3,-119.6).
export function templeWalkCrown(x,z,t,radius,taxon,leaf) {
    if (taxon || leaf!==37) return false; // 32 aerial + 4 deciduous + 1 broadleaf
    return (x===-200.2 && z===-126 && t===336 && radius===62) ||
        (x===-207.8 && z===-122.6 && t===178 && radius===28);
}

// Seven unlabelled aerial returns on loading stacks and the paved lane.
// See research/grozavesti-orhideea-yard.md for the canopy checks.
export function orhideeaYardCrown(x,z,t,radius,taxon,leaf) {
    if (taxon || leaf!==37) return false;
    return (t===152 && radius===22 && (
        (x===161.2 && z===-704.7) || (x===168 && z===-708.1) ||
        (x===157.8 && z===-720.9) || (x===162.1 && z===-721.7) ||
        (x===162.1 && z===-746.5))) ||
        (t===336 && radius===62 && x===142.4 && z===-712.4) ||
        (t===178 && radius===28 && x===156.9 && z===-702.1);
}

// In the clear opening of the school drive in both the street sequence
// and aerial. See grozavesti-carol.md. Preserve every tree along the road.
export function carolGateCrown(x,z,t,radius,taxon,circ,leaf) {
    return x===114.3 && z===5.2 && t===184 && radius===29 && !taxon && !circ && leaf===37;
}

const REVIEWED_TREE_EXCLUSIONS = [
    // (r3-landmarks-4) Statuia Lascăr Catargiu, Bd. Lascăr Catargiu: the measured crown ≈ 11 m south-east of the statue stood on
    // the open paved island in front of it and hid the figure; the official panorama at 44.448932, 26.093057 heading 331 shows
    // the island open (no tree between the camera and the statue). The street trees along the island edges are kept.
    { district: 'romana', lat: 44.449049, lon: 26.093009, radiusM: 2, kind: 'osm', review: 'official panorama 44.448932, 26.093057 h331 (r3-landmarks-4)' },
];

/** the trees of treeList (objects with x, z, kind) that a reviewed exclusion removes, for district distId */
export function reviewedTreeExclusions(treeList, proj, distId) {
    const out = new Set();
    for (const r of REVIEWED_TREE_EXCLUSIONS) {
        if (r.district !== distId) continue;
        const p = proj(r.lat, r.lon); let best = null, bd = r.radiusM;
        for (const t of treeList) { if (r.kind && t.kind !== r.kind) continue; const d = Math.hypot(t.x - p.x, t.z - p.z); if (d <= bd) { bd = d; best = t; } }
        if (best) out.add(best);
    }
    return out;
}
