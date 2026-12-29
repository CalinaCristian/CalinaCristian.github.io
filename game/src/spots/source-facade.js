// Where the facade drawn on a source building actually sits, for scene details that must line up with it (balconies,
// string courses). Mirrors buildBuildings in osm.js: a shop ground floor up to datum + 4.3 m (shop style), then the
// building style's storeys and window bays from there (or from the datum without a shop floor). Each wall carries
// max(1, round(L / bay)) equal bays with a window centred in each. osm.js is not changed for this: it is hashed into the
// Seattle source-context cache. game/dev/source-facade.test.mjs checks that the shop-floor rule here still matches it.
import { facadeStyle, buildingStyle } from './osm.js';
import { sourceBuildingHeight } from './source-buildings.js';

// The cached builder tests amenity for truthiness. Keep civic buildings out of
// that fallback, including churches recorded as building=yes. Only the near
// renderer sees the substitute tags. The plan, dimensions and OSM stay intact.
const CIVIC_KIND = /^(church|chapel|cathedral|monastery|synagogue|mosque|temple|religious|parking|school|hospital|government|university|kindergarten)$/;
const CIVIC_USE = /^(place_of_worship|parking|parking_space|courthouse|hospital|police|townhall|public_building|school|university|kindergarten|library|shelter|fuel|social_facility|fire_station)$/;
export function civicBuilding(b) {
    return !b.shop && (CIVIC_KIND.test(b.k) || CIVIC_USE.test(b.amenity));
}

export function civicWallData(data) {
    let buildings;
    for (const [i,b] of data.buildings.entries()) {
        if (!civicBuilding(b)) continue;
        const k = b.amenity === 'parking' ? 'parking' : /commercial|retail|mixed|yes/.test(b.k) ? 'building' : b.k;
        if (!b.amenity && k === b.k) continue;
        buildings ??= data.buildings.slice();
        buildings[i] = { ...b, k, amenity: undefined, ...(k !== b.k && { estimatedHeight: sourceBuildingHeight(b) }) };
    }
    return buildings ? { ...data, buildings } : data;
}

export const SHOP_FLOOR_M = 4.3;
/** does buildBuildings give this source building a shopfront ground floor? (r: its sourceRecord) */
function sourceHasShopFloor(b, r, style, urban = true) {
    if (civicBuilding(b)) return false;
    return !!(urban && r.minHeight === 0 && r.height > 7 && (b.shop || b.amenity || style === 'mall' || /commercial|retail|mixed|yes/.test(b.k)) && style !== 'house' && style !== 'industrial');
}
/** the drawn upper-floor facade of a source building: its style's bay and storey (S) and where its first upper storey starts */
export function sourceFacadeFrame(b, r, { style = null, urban = true } = {}) {
    const st = style || buildingStyle(b, urban), S = facadeStyle(st), shop = sourceHasShopFloor(b, r, st, urban);
    return { style: st, S, shop, upperBase: shop ? Math.min(r.datum + r.height, r.datum + SHOP_FLOOR_M) : r.datum, datum: r.datum };
}
