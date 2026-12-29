// These replacement homes postdate the 2021 laser survey. See
// research/fremont-permit-heights.md for permits, evidence and height basis.
// An existing ID on a revised footprint or a new use needs its own review.
function home(h, addr, ring) {
    return {
        h, floors: 3, roofShape: 'flat', home: true,
        matches: b => b.k === 'yes' && b.addr === addr && !b.part && !b.hasParts &&
            !b.holes?.length && !b.shop && !b.amenity && !b.roof && !b.roofTags &&
            b.roofH == null && b.minH == null && b.minLv == null && b.lv == null && b.h == null &&
            b.estimatedLevels == null && b.poly?.length === ring.length &&
            ring.every(([x, z], i) => b.poly[i][0] === x && b.poly[i][1] === z),
    };
}

const west = '916 North 35th Street', east = '918 North 35th Street';
const duplex = '1011 North 36th Street', whitman = '3630 Whitman Avenue North';

export const FREMONT_PERMIT_HEIGHTS = {
    // 6719942-CN. One roof across four touching OSM rings, on sloping ground.
    w1267615567: home(8.81, west, [[57.6,49.8],[53.6,49],[55.5,40.2],[59.4,41]]),
    w1267615568: home(8.94, west, [[61.5,50.6],[57.6,49.8],[59.4,41],[63.3,41.8]]),
    w1267615569: home(9.08, east, [[65.4,51.5],[61.5,50.6],[63.3,41.8],[67.3,42.6]]),
    w1267615570: home(9.23, east, [[69.3,52.3],[65.4,51.5],[67.3,42.6],[71.2,43.5]]),
    // 6866607-CN. Two families to the west, one in the middle and two to the east.
    w1267615573: home(9.3, undefined, [[-83.3,-96.6],[-93.1,-96.7],[-93.1,-106.8],[-83.2,-106.8]]),
    w1267615574: home(9.6, '3608 Linden Avenue North', [[-80.9,-96.5],[-80.8,-106.8],[-75.6,-106.7],[-75.7,-96.5]]),
    w1267615575: home(9.3, undefined, [[-73.8,-96.5],[-73.7,-106.6],[-63.9,-106.6],[-63.9,-96.4]]),
    // 6817373-CN. One north home and two south homes sharing a roof.
    w1267615540: home(9.6, duplex, [[127.8,11],[129.7,2.7],[135.8,4],[133.9,12.4]]),
    w1267615541: home(9.71, duplex, [[124.5,25.4],[125.8,19.5],[131.9,20.9],[130.6,26.8]]),
    w1343376901: home(9.6, duplex, [[125.8,19.5],[127.2,13.7],[133.3,15],[131.9,20.9]]),
    // 6735802-CN. Unit A stands on exposed concrete at the alley.
    w1343376895: home(11.1, whitman, [[123.1,-118],[123.1,-125.1],[131.6,-125.1],[131.6,-118]]),
    w1343376896: home(9.6, whitman, [[113.3,-118.3],[113.3,-125.1],[121.6,-125.1],[121.6,-118.3]]),
    w1343376897: home(9.6, whitman, [[103,-118.2],[103,-125],[111.7,-125],[111.7,-118.2]]),
};
