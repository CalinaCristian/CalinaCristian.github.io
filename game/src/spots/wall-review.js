import { buildingColour } from '../building-colours.js';
import { WALL_TONES, SURVEY_FINISHES } from '../building-wall-tones.js';
import { SPOT_WALLS } from './survey-tones.js';
import { SEATTLE_VISIT_HEIGHTS } from './seattle-visit-heights.js';
import { FREMONT_PERMIT_HEIGHTS } from './fremont-permit-heights.js';
import { cismigiuFloors } from './reviewed-floors.js';
import { IZVOR_BLOCKS } from './izvor-blocks.js';
import { SABINELOR, SABINELOR_EIGHT } from './sabinelor-profiles.js';
import { JUSTITIEI_WEST, justitieiFootprint, justitieiTrees } from './justitiei-west.js';
import { CISMIGIU_STREETS, EFORIE_STREETS } from './cismigiu-streets.js';
import { PATRIA, PATRIA_PARTS } from '../patria-parts.js';
import { INVENTORY } from '../bucharest-inventory.js';
import { SHARED_CENTRE } from './shared-centre.js';
import { OLD_TOWN_PROFILES } from './old-town-profiles.js';
import { OLD_TOWN_STREET_HEIGHTS } from '../building-review-street-heights.js';

// Keep just the shared, reviewed measurements here so that a direct visit
// needn't import the district register. The cache test checks every value
// against its district counterpart. See research/venue-corners.md and
// research/venue-west.md for the observations and the visit-only exception.
const EFORIE = { h:22, floors:8, roofShape:'hipped' };
const SOUTH_OFFICES_AND_FLATS = {
    w1501527436: { h:16, floors:5, roofShape:'flat' },
    w232361474: { h:13, floors:4, roofShape:'flat' },
    // This block on Vigilenței falls outside both driving districts.
    w172051237: { h:13, floors:4, roofShape:'hipped' },
};
const VISIT_HEIGHTS = {
    ...SEATTLE_VISIT_HEIGHTS,
    'fremont-troll': { ...SEATTLE_VISIT_HEIGHTS['fremont-troll'], ...FREMONT_PERMIT_HEIGHTS },
    // ARCEN profiles, see research/spot-survey-kiseleff-dragalina.json.
    // Include occupied setbacks in total heights, excluding basements
    // and attic space from the rows rendered on the main wall.
    'arcul-de-triumf': {
        // North end of the rugby practice field. The three levels are
        // already mapped. See research/arcul-pitch.md for the roof.
        w274527431: { levels:3, roofShape:'hipped', roofColour:'#934741',
            matches:b=>b.backdrop && b.poly?.length===4 && b.poly[0][0]===-239.9 &&
                b.poly[0][1]===-459 && b.poly[1][0]===-232.9 && b.poly[1][1]===-439.9 &&
                b.poly[2][0]===-212.1 && b.poly[2][1]===-447.4 && b.poly[3][0]===-219.2 &&
                b.poly[3][1]===-466.5 && !b.holes?.length && !b.shop && !b.amenity },
        // Racotă 8, Bl. 76A. Sector 1 lift register, row 578.
        w203592791: { k:'apartments', h:31, floors:11, roofShape:'flat' },
        // At least eight visible tiers across the courtyard. See arc-homes.md.
        w488056483: { k:'apartments', h:23.5, floors:8, roofShape:'flat' },
        w384221118: { h:10, floors:3, roofShape:'hipped', home:true }, // Miciurin 3
        w162545101: { k:'residential', h:15, floors:5, roofShape:'flat' }, // Delavrancea 63
        w162545117: { k:'residential', h:15, floors:6, roofShape:'flat' },
        w384221135: { h:9, floors:2, roofShape:'hipped', home:true }, // Uruguay 11
        w496849768: { h:8, floors:2, roofShape:'hipped', home:true }, // Sănătescu 58
        w501046929: { h:15, floors:5, roofShape:'hipped', home:true }, // Șonțu 4
        // ARCEN 8473 describes one building at 8 and 10–12. The pin lies
        // in the northern ring only. See research/arcul-sontu.md.
        w533579295: { h:19, floors:6, roofShape:'flat', office:true,
            matches:b=>b.addr==='8 Strada Maior Gheorghe Șonțu' && b.estimatedLevels==null &&
                !b.estimatedRoof && !b.roof && !b.roofTags && b.roofH==null &&
                b.poly?.length===4 && b.poly[0][0]===307.9 && b.poly[0][1]===27.2 &&
                b.poly[1][0]===333.2 && b.poly[1][1]===26.8 &&
                b.poly[2][0]===333.7 && b.poly[2][1]===47.9 &&
                b.poly[3][0]===308.4 && b.poly[3][1]===48.2 },
        // ARCEN survey cards. The two joined houses use the street section
        // here and a separate rear section in arcul-homes.js.
        w162545115: { h:9, floors:3, roofShape:'flat', home:true },
        w496849738: { h:7, floors:2, roofShape:'hipped', home:true },
        w496849763: { h:10, floors:2, roofShape:'hipped', home:true },
        w496849765: { h:7, floors:2, roofShape:'hipped', home:true },
        w384221127: { h:9, floors:3, roofShape:'flat', home:true },
        w501046937: { h:6, floors:2, roofShape:'hipped', home:true },
        w1150146423: { h:12, floors:4, roofShape:'flat', home:true },
        w1150146422: { h:12, floors:4, roofShape:'flat', home:true },
        w389741982: { h:16, floors:5, roofShape:'hipped', home:true },
        w541467045: { h:6, floors:2, roofShape:'hipped', home:true },
        w162545131: { h:10, floors:3, roofShape:'flat', home:true },
        w162545102: { h:8, floors:2, roofShape:'hipped', home:true },
        w162545121: { h:10, floors:3, roofShape:'hipped', home:true },
        w497994453: { h:10, floors:3, roofShape:'hipped', home:true },
        w384221082: { h:10, floors:3, roofShape:'hipped', home:true },
        w384221080: { h:7, floors:2, roofShape:'hipped', home:true }, // ARCEN 12415, main house
        w162545125: { h:10, floors:3, roofShape:'flat', home:true },
        w384221086: { h:12, floors:3, roofShape:'hipped', home:true },
        w580708746: { h:9, floors:2, roofShape:'hipped', home:true },
    },
    'buc-old-town': {
        ...OLD_TOWN_PROFILES,
        ...EFORIE_STREETS,
        ...IZVOR_BLOCKS,
        ...SOUTH_OFFICES_AND_FLATS,
        w1410523444: { h:7, floors:2, roofShape:'hipped' },
        w1069684968: { h:22, floors:7, roofShape:'flat' },
        w1071303657: { h:17, floors:5, roofShape:'hipped' },
        w1071303658: { h:9, floors:2, roofShape:'hipped', roofColour:'#914d3d', home:true, pin:4081 },
        w1071303635: { h:10, floors:2, roofShape:'gabled' },
        w1071303634: { h:13, floors:4, roofShape:'mansard' },
        w1476369526: { h:10, floors:3, roofShape:'flat' },
        w1472869050: { h:8, floors:2, roofShape:'mansard', roofColour:'#a24b4c' },
        // ARCEN profiles, see research/central-offices.md.
        w1474722948: EFORIE,
        w1075487130: { h:18, floors:7, roofShape:'flat' },
        w658273515: { h:19, floors:6, roofShape:'hipped' },
        // Stelea Spătarul. Floors count visible wall tiers, excluding the attic.
        w1111615362: { k:'retail', h:4, floors:1, roofShape:'flat' },
        w1111615361: { h:7, floors:2, roofShape:'hipped' },
        w1111615360: { h:5, floors:1, roofShape:'hipped' },
        w1111615359: { h:4, floors:1, roofShape:'hipped' },
        w1111615366: { h:6, floors:2, roofShape:'hipped' },
        w1111615365: { h:7, floors:2, roofShape:'hipped' },
        w1111615332: { h:11, floors:3, roofShape:'hipped' },
        // ARCEN 3462 and the adjoining ministry outbuilding on Slănic.
        // See research/coltea.md for the shop and exposed gable.
        w1111615326: { k:'apartments', h:10, floors:3, roofShape:'gabled' },
        w1111615327: { k:'apartments', h:10, floors:3, roofShape:'gabled' },
        w198139730: { h:11, floors:2, roofShape:'gabled' },
        w1453038823: { h:4.2, floors:1, roofShape:'gabled' },
        // Street surveys at the Smârdan junction. See research/smardan-streets.md.
        w657982408: { h:13, floors:4, roofShape:'hipped' },
        w1456350533: { h:10, floors:3, roofShape:'hipped' },
        w657433976: { h:13, floors:4, roofShape:'hipped' },
        r19922310: { h:25, floors:8, roofShape:'hipped' },
        w1560544910: { h:12, floors:3, roofShape:'hipped' },
        w657436864: { h:10, floors:3, roofShape:'hipped' },
        w657436872: { h:13, floors:4, roofShape:'hipped' },
        w657568283: { h:5.8, floors:1, roofShape:'hipped' },
        w657568288: { h:6, floors:2, roofShape:'hipped' },
        w1560544903: { h:15, floors:4, roofShape:'hipped' },
        w657660977: { h:11, floors:3, roofShape:'hipped' },
        w1560544918: { h:12, floors:3, roofShape:'hipped' },
        w1560544913: { h:12, floors:3, roofShape:'hipped' },
        w1560544909: { h:10, floors:3, roofShape:'hipped' },
        w658009107: { h:11, floors:3, roofShape:'hipped' },
        w658009100: { h:8, floors:2, roofShape:'hipped' },
        w1560544914: { h:13, floors:4, roofShape:'hipped' },
        // Lipscani, Covaci and Franceză. See research/lipscani-profiles.md.
        w658009160: { h:10, floors:3, roofShape:'hipped' },
        w658009165: { h:5, floors:1, roofShape:'hipped' },
        w658009167: { h:5, floors:1, roofShape:'hipped' },
        w658009172: { h:13, floors:3, roofShape:'hipped' },
        w658204333: { h:11.35, floors:2, roofShape:'skillion' },
        w658220828: { h:3.75, floors:1, roofShape:'flat' },
        w657436897: { h:6, floors:2, roofShape:'hipped' },
        // The three adjoining wings at Coposu 1A–C share a total height and floor count in ARCEN.
        w658450489: { h:22, floors:7, roofShape:'hipped' },
        w658450464: { h:22, floors:7, roofShape:'hipped' },
        w658450458: { h:22, floors:7, roofShape:'hipped' },
        // Plan 15_A_1 and aerial estimates for the two low rear buildings, see route-profiles.md.
        w1448686786: { h:3.2, floors:1, roofShape:'skillion', roofColour:'#88675b' },
        w1448686787: { h:4, floors:1, roofShape:'hipped', roofColour:'#9c6e54' },
        w1448686790: { h:5, floors:1, roofShape:'hipped' },
        [PATRIA]: { h:8, floors:2, parts:PATRIA_PARTS },
        w658582909: { h:28, floors:9, roofShape:'flat', parts:Array.from({length:6},(_,i)=>'w'+(658582910+i)) },
        w206047787: { k:'apartments', h:32, floors:10 }, // Gemenii Center, 107A
        w1560544905: 7.4, w1560544908: 7.4, // Smârdan 33
        w1069679921: 26.1, w1069679922: 23.2,
        // AMCCRS register, Bărăției, Calea Moșilor, Baia de Fier and Colței.
        w658281427: 6.4, w658281440: 9.6, w658582890: 9.6, w1069684964: 6.4,
        // Shared with the Unirii drive. See research/unirii-baratia.md.
        w1078908531: {h:3.9,floors:1,roofShape:'flat'},
        w658582889: {h:4,floors:1,roofShape:'flat'},
        w1069684966: 6.4, w1069684978: 12.8, w1069684982: 6.4,
        w414194643: 6.5,
    },
    'buc-parliament': {
        w239902333: JUSTITIEI_WEST,
        // 11 Iunie 31, one storey behind the gate. The height allows for the vehicle doors.
        w1563442953: { h:3.6, floors:1, roofShape:'flat',
            matches:b=>b.backdrop && b.poly?.length===9 && b.poly[3][0]===471.8 && b.poly[3][1]===599.2 &&
                b.poly[4][0]===470 && b.poly[4][1]===586.3 && !b.holes?.length && !b.roof && !b.roofTags &&
                b.roofH==null && !b.estimatedRoof && b.estimatedLevels==null && !b.shop && !b.amenity },
        w563983986: { h:12.8, floors:4, roofShape:'flat', home:true,
            matches:b=>b.backdrop && b.poly?.length===7 && b.poly[3][0]===-1000.9 && b.poly[4][1]===499 &&
                !b.holes?.length && !b.roof && !b.roofTags && b.roofH==null && !b.estimatedRoof &&
                b.estimatedLevels==null && !b.shop && !b.amenity },
        ...SABINELOR,
        ...SABINELOR_EIGHT,
        ...IZVOR_BLOCKS,
        ...SOUTH_OFFICES_AND_FLATS,
        // ARCEN 11984 and 16327–28. The single shed ring spans two small outbuildings.
        w242111801: { h:6, floors:2, roofShape:'hipped', office:true },
        w242111827: { h:2, floors:1, roofShape:'hipped' },
        w206047787: { k:'apartments', h:32, floors:10 }, // Gemenii Center, 107A
        // Above-ground floor counts, not surveyed metres. See research/izvor-profiles.md.
        w372655099: { k:'office', h:32.4, floors:9 },
        w372655101: { k:'office', h:32.4, floors:9 },
        w406365428: { k:'detached', h:7.2, floors:2 },
        w393044133: { k:'guardhouse', h:4.8, floors:1 },
        w372655100: { k:'hotel', h:16, floors:5 },
        w154985901: { k:'hotel', h:29.6, floors:9 },
        w1216735990: { k:'apartments', h:22.4, floors:7 },
        w1485807905: { h:12.8, floors:4 },
        w563984002: { h:6.4, floors:1, roofShape:'hipped' },
        w1001645326: { h:5.8, floors:1, roofShape:'hipped' },
        w1001645327: { h:5.5, floors:1, roofShape:'hipped' },
        w239902364: 5.1, w420878381: 16.4, w425053312: 11.8, w1153352855: 6.3,
        // Keep the reviewed district silhouettes on these untagged houses. See research/mircea-vasilescu.md.
        w1458828726: { h: 6.4, roofShape: 'hipped' },
        w1458828736: { h: 5.2, roofShape: 'hipped' },
        w1458828735: { h: 9.3, roofShape: 'gabled' },
    },
    // The west Brezoianu frontage is tagged apartments. See research/center-profiles.md.
    cismigiu: {
        ...CISMIGIU_STREETS,
        // ARCEN 7529 and 7531 at Știrbei Vodă 63 and 65. See research/cismigiu-courts.md.
        w232502471: { h:13, floors:4, roofShape:'hipped', home:true, matches:b=>
            stirbeiCourt(b) && b.poly[6][0]===-420.6 && b.poly[7][1]===-325.5 },
        w232502547: { h:25, floors:8, roofShape:'flat', home:true, matches:b=>
            stirbeiCourt(b) && b.poly[7][0]===-420.6 && b.poly[8][1]===-330.2 },
        // Schitu Măgureanu 13, six levels in the completed courtyard elevation.
        w170814771: { h:19.1, floors:6, roofShape:'flat', home:true },
        // See research/perlea.md for the ARCEN survey and the 8-level height estimate.
        w163639740: { h:23.2, floors:8, roofShape:'flat' },
        w163639743: { h:12, floors:4, roofShape:'hipped' },
        w251681733: { h:21.5, floors:7, roofShape:'flat' },
        w163639751: { k:'apartments', h:22.3, floors:7, roofShape:'flat' },
        w1453040668: 22.4, w675050205: 17, w1474722948: EFORIE,
        // ARCEN profiles in research/cismigiu-west.md. Eliade 4B is outside the district extract.
        w753761837: { k:'apartments', h:8, floors:2, roofShape:'hipped' },
        w753761838: { h:10, floors:3, roofShape:'hipped' },
        w170814764: { h:6, floors:2, roofShape:'hipped' },
    },
};

// Only the single-volume outlines checked in both extracts. A new
// roof tag, source level or separate part supersedes the whole estimate.
for (const [id, r] of Object.entries(OLD_TOWN_STREET_HEIGHTS)) {
    VISIT_HEIGHTS['buc-old-town'][id] ??= {
        h:r.h, floors:r.levels, roofShape:r.roofShape || r.roof,
        matches:b => b.estimatedLevels == null && !b.estimatedRoof && !b.roof && !b.roofTags && b.roofH == null,
    };
}

// The inventory is shared with the drive, but a survey pin can be used
// only in the extracts where it was checked. Prefer any individual model.
for (const [id,pin,scenes,,k,h,floors,rise,use] of INVENTORY) {
    if (!scenes) continue;
    for (const scene of scenes.split(',')) {
        VISIT_HEIGHTS[scene][id] ??= {pin,k,h,floors,roofShape:rise ? 'hipped' : 'flat',
            home:use==='home',office:use==='office'};
    }
}

// Apply before the scene builds, so facade details, shadows, and colliders
// all see the same profile. Never turn an estimate into a literal OSM tag.
export function spotHeightData(data) {
    const heights = VISIT_HEIGHTS[data.id];
    if (!heights) return data;
    let buildings, trees;
    for (const [i,b] of data.buildings.entries()) {
        const shared = SHARED_CENTRE[b.id];
        const review = heights[b.id] ?? (shared?.accepts(data.id,b) ? shared : null);
        if (!review) {
            if (data.id !== 'cismigiu') continue;
            const model = cismigiuFloors(b, data.buildings);
            if (!model) continue;
            buildings ??= data.buildings.slice();
            buildings[i] = model;
            continue;
        }
        if (review?.pin && (b.estimatedLevels!=null || b.estimatedRoof || b.roof || b.roofTags || b.roofH!=null)) continue;
        if (review?.matches && !review.matches(b)) continue;
        if (review.levels) {
            if (!b.estimatedRoof && matchesLevelRoof(b,review)) {
                buildings ??= data.buildings.slice();
                buildings[i] = { ...b, estimatedRoof:review.roofShape };
            }
            continue;
        }
        const height = typeof review === 'number' ? review : review?.h;
        if (!height || b.k !== (review.k ?? 'yes') || b.part || b.minH != null || b.minLv != null ||
            b.h != null || b.lv != null || b.estimatedHeight != null) continue;
        if (b.hasParts || review.parts) {
            // Apply only to an outline with its complete set of unmeasured
            // low parts. Preserve all individual source volumes in the visit.
            if (!b.hasParts || !review.parts || review.parts.some(id=>{
                const p = data.buildings.find(v=>v.id===id);
                return !p?.part || p.k!=='part' || p.h!=null || p.lv!=null || p.minH!=null ||
                    p.minLv!=null || p.estimatedHeight!=null || p.roofH!=null || p.roofTags || p.roof;
            })) continue;
        }
        let source = b;
        if (review === JUSTITIEI_WEST) {
            const poly = justitieiFootprint(data,b);
            if (!poly) continue;
            source = { ...b, poly };
            if (data.trees) trees = justitieiTrees(data.trees);
        }
        buildings ??= data.buildings.slice();
        buildings[i] = { ...source, estimatedHeight: height };
        if (review.pin) buildings[i].inventoryPin = review.pin;
        if (review.floors) buildings[i].reviewedFloors = review.floors;
        if (review.roofShape && !b.roof && !b.roofTags?.['roof:shape'] && !b.estimatedRoof)
            buildings[i].estimatedRoof = review.roofShape;
    }
    return buildings ? { ...data, buildings, ...(trees && { trees }) } : data;
}

function stirbeiCourt(b) {
    return b.backdrop && b.poly?.length===9 && !b.hasParts && !b.roof && !b.roofTags &&
        b.roofH==null && !b.estimatedRoof && b.estimatedLevels==null && !b.shop && !b.amenity && !b.name;
}

function matchesLevelRoof(b,profile) {
    return b.lv===profile.levels && b.k==='yes' && b.h==null && !b.part &&
        !b.hasParts && b.minH==null && b.minLv==null && b.estimatedHeight==null &&
        b.estimatedLevels==null && !b.roof && !b.roofTags && b.roofH==null;
}

export function spotWallColour(b) {
    if (b.c) return buildingColour({ 'building:colour': b.c }, 'building') || b.c;
    return SPOT_WALLS[b.id]?.colour || WALL_TONES[b.id];
}

// Only decorate the input to the near-wall builder. The source volume planner,
// hero replacement sets and subsequent readers keep their original records.
// The Seattle background uses a separate pass after cache validation.
// A building part needs its own evidence, even within a relation.
export function spotWallData(data) {
    let records;
    for (const [i, b] of data.buildings.entries()) {
        const review = SPOT_WALLS[b.id];
        const c = spotWallColour(b);
        const mat = b.mat || review?.material || SURVEY_FINISHES[b.id];
        const shared = SHARED_CENTRE[b.id];
        const profile = VISIT_HEIGHTS[data.id]?.[b.id] ??
            (shared && (data.id==='buc-old-town' || data.id===shared.other) ? shared : null);
        let rc = b.rc && buildingColour({ 'roof:colour': b.rc }, 'roof');
        if (profile?.roofColour && !b.rc && !b.roofTags?.['roof:colour'] &&
            b.estimatedRoof===profile.roofShape && (profile.levels
                ? matchesLevelRoof(b,profile) && profile.matches(b)
                : b.estimatedHeight===profile.h)) rc = profile.roofColour;
        // Generic building=yes would put strip retail on all four sides of
        // surveyed homes and offices. Only the renderer sees the facade type.
        const use = b.k === 'yes' && !b.shop && !b.amenity && b.estimatedHeight === profile?.h &&
            (profile?.home ? 'residential' : profile?.office ? 'office' : null);
        if (!use && (!c || c === b.c) && (!rc || rc === b.rc) && (!mat || mat === b.mat)) continue;
        records ??= data.buildings.slice();
        records[i] = { ...b, ...(use && { k: use }), ...(c && { c }), ...(mat && { mat }), ...(rc && { rc }) };
    }
    return records ? { ...data, buildings: records } : data;
}
