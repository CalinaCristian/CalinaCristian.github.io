// ============================================================================
//  BUILDING REVIEW — per-building appearance corrections from the street-level review of named businesses
//  (fidelity pass round 2, 2026-11-12; records in game/research/bucharest-otopeni.md / bucharest-romana.md; round 3 rows
//  for Floreasca, Grozăvești, Romană and SeaTac, 2026-11-13).
//
//  The district data gives a named building without OSM height / levels a default (e.g. 17.7 m, five storeys, apartment
//  'bloc' style) and estimated facade colours. Where the review found the real building visibly different (a one-storey
//  supermarket drawn as an eight-storey block, a white hotel drawn blue), a row below states what was seen. Rules:
//    - keyed by OSM id: footprint, position and identity always stay the district data's; nothing is added or moved;
//    - OSM tags win: a row never changes a height / storey count that comes from OSM `height` / `building:levels`
//      (buildingInfo height source 0), nor a roof shape tagged in OSM;
//    - storeys are counted from the street; `h` is an estimate from that count (about 3.3 m a storey, shop halls
//      6 - 8.5 m) and the roof profile says so (`heightSource: 'street-level review estimate'`);
//    - colours are a tone class seen on the facade, not a sampled pixel;
//    - no sign, name or shop is created here. `name` only replaces a sign the data build took from a tenant inside
//      the building with the building's own OSM name (the OSM object is cited in the note).
//  Row: 'w<id>' / 'r<id>': { h, levels, style, roof, colour, roofColour, name, shopfront: false, note }
//    shopfront: false removes a glazed shop ground floor where the real building has none (museum, church house).
//    shopFaceAt: [lat, lon] keeps the shop ground floor only on the face nearest that point (the mapped shop's OSM node).
//    roofShape: a drawable shape for an OSM roof:shape the roof builder cannot draw; dormers: 'oval' (reviewed-dormers.js).
//    style: district facade style: 'bloc' (apartment block, balconies), 'civic' (window grid behind a columned portico: institutions only),
//           'interwar' (plain plaster window grid), 'eclectic', 'glass' (curtain wall), 'shop' (glazed shop hall), 'plain' (windowless panels), 'house'.
// ============================================================================

import { LOOK_REVIEW } from './building-review-look.js'; // (r3: church / downtown Bellevue colour rows of lane `look`)
import { NORTH_REVIEW } from './building-review-north.js';
import { PIPERA_REVIEW } from './pipera-halls.js';
import { FLOREASCA_HOSPITAL } from './floreasca-hospital.js';
import { SEATTLE_REVIEW } from './building-review-seattle.js';
import { SEATAC_SECTIONS, seatacRoofFrame } from './building-review-seatac-sections.js';
import { REGISTER_REVIEW } from './building-review-register.js';
import { STREET_HEIGHTS } from './building-review-street-heights.js';
import { FLOREASCA_SOUTH_REVIEW } from './building-review-floreasca-south.js';
import { INVENTORY } from './bucharest-inventory.js';
import { SHARED_CENTRE } from './spots/shared-centre.js';
import { OLD_TOWN_PROFILES } from './spots/old-town-profiles.js';
import { restoreRomanianLevels } from './romanian-levels.js';
import { ESTATE_REVIEW } from './building-review-estates.js';
import { WA_EXTRA_REVIEW } from './building-review-wa-extra.js';
import { GROZAVESTI_REVIEW } from './building-review-grozavesti.js';
import { OTP_REVIEW } from './building-review-otopeni.js';
import { DN1_REVIEW } from './building-review-otopeni-dn1.js';
// rows of both tables per OSM id; this file's own row wins field by field; null when neither has the district
const mergeLook = (own, look) => { if (!own && !look) return null; const t = { ...(look || {}) }; for (const [id, r] of Object.entries(own || {})) t[id] = { ...(t[id] || {}), ...r }; return t; };

const INDIVIDUAL = {
    'seattle-bellevue': {
        // The district has a level plaza. Use the greater exposed height in
        // the envelope, and interpolate down to the east in the roof mesh.
        w1214423753: { h:12, levels:2, sourceType:'operator', unmeasuredRoof:true,
            note:'555 Tower retail pavilion, two floors per Vulcan. Estimate includes 38 ft of clearance at the NW corner and fascia. See research/555-pavilion.md.' },
    },
    'bucharest-otopeni': {
        w219767593: { h: 8.5, levels: 2, style: 'plain', roof: 'flat', colour: '#2F6DB5', note: 'Romstal: blue panel showroom hall, two low storeys (data: 24.2 m block)' },
        w312547018: { h: 6, levels: 1, style: 'plain', roof: 'flat', colour: '#4A4D52', note: 'Mega Image: one-storey dark grey flat-roofed box, red entrance portal (data: 9 m gabled glazed shed)' },
        w259171763: { h: 11.5, levels: 3, style: 'interwar', roof: 'flat', colour: '#E6E6E3', note: 'Ferremo Trendy: three-storey furniture showroom, white / grey panels, dark red glazed centre bay (data: 17.7 m five-storey block)' },
        w259171686: { style: 'glass', note: 'Cris Garden Plaza: glazed garden-centre hall behind a fenced yard (OSM building:levels=3 kept)' },
        w259171710: { style: 'interwar', colour: '#C9CDD1', note: 'Ramada: silver-grey panels and glass, curved glazed corner (drawn as an ochre apartment block)' },
        w303678262: { style: 'interwar', colour: '#F1F0EC', note: 'Vienna House Easy: white six-storey hotel slab (drawn as a blue apartment block)' },
        w303678255: { style: 'house', colour: '#F0EDE4', roofColour: '#4A3B32', note: 'Casa Românească hotel: white walls with dark timber framing, dark shingle roof (drawn as a grey block)' },
        w495066823: { style: 'house', colour: '#F0EDE4', roofColour: '#4A3B32', note: 'Casa Românească restaurant: same white and dark timber house' },
        // (r3-builder-5, 2026-11-13) official panorama XiEkrn45SiO9mH88qzVfbA
        w303678268: { h: 11.5, levels: 3, style: 'interwar', colour: '#B23A33', note: 'Maxigel (DN1): red-panel showroom of about three storeys with a curved glazed corner (drawn as a 17.7 m five-storey block from a re-estimate; the curved glass corner is not modelled)' },
    },
    'bucharest-romana': {
        // See research/alexandrescu-court.md. Both pavilions have OSM storey counts.
        w559463175: { roofShape:'gabled', roofAcross:true, unmeasuredRoof:true, roofColour:'#8d6552', sourceType:'oblique', shopfront:false,
            note:'Grigore Alexandrescu, Anatomie Patologică. The north gable faces the ambulance court. Weathered metal ridge perpendicular to the arched entrance.' },
        w305136042: { roofColour:'#9e5146', shopfront:false,
            note:'Grigore Alexandrescu, laboratory beside the cylindrical tank. Intersecting red hipped roofs.' },
        w387467646: { levels:2, h:9.36, roofShape:'hipped', riseM:2.16, unmeasuredRoof:true, roofColour:'#813d40', sourceType:'oblique',
            note:'Iancu de Hunedoara. Two full floors under a dark red roof facing the hospital drive. The rear attic is included in the estimated rise.' },
        w372247951: { name:'ARTeeth Dental Clinic', levels:3, unmeasuredRoof:true, roofColour:'#444450', sourceType:'oblique', shopfront:false,
            note:'Iancu de Hunedoara 42A. Three window rows beneath a metal parapet. The existing height estimate is retained.' },
        w583612401: { style: 'glass', colour: '#79909A', frame: 'stone', note: 'The Landmark Corp C, pale stone divisions and recessed glazing. Same project reference as Corp B.' },
        w162494340: { colour: '#EDE9DF', note: 'Hotel Lido (Bd. Magheru): cream-white interwar hotel front (drawn saturated blue from a default hotel colour)' },
        r2552618: { colour: '#A65A44', shopfront: false, levels: 2, roofShape: 'hipped', riseM: 6, roofColour: '#7A3E2C', note: 'Muzeul Național al Țăranului Român: red-brick neo-Romanian museum behind trees, two tall storeys under steep tiled roofs, no shop windows on Șos. Kiseleff (drawn beige with a glazed shop ground floor, then a flat-roofed four-storey block). The 19.6 m total stays (not measurable from the street); the 6 m roof rise is an estimate; the entrance tower has no OSM part and is not drawn (round 4, r2-districts-view-10)' },
        w231445058: { style: 'eclectic', colour: '#E6D08A', note: 'Colecția Severeanu (Str. Henri Coandă 26): yellow one-storey eclectic house with white window surrounds (drawn tan)' },
        w29819032: { name: 'Sheraton', note: 'Sheraton Bucharest Hotel (OSM w29819032 name / brand): the building was signed with its ground-floor tenant Pizza Hut' },
        // (round 3, 2026-11-13) official panoramas 44.448503, 26.093125 heading 275 and 44.450278, 26.087635 heading 262
        w79139872: { h: 13, levels: 3, style: 'eclectic', colour: '#EFE7D6', note: 'Observatorul Urseanu (Bd. Lascăr Catargiu 21): cream three-storey villa with rounded corner bays and iron balconies (drawn as a 6.4 m two-storey box); the round east tower w1220336122 and its dome are the landmark urseanudome' },
        // (round 4, r3-look-12) official panorama Yv9RTMCoVSMxEoPO0dOE7g h245 shows the east front; Viggo n5602930826 (shop=clothes,
        // check_date 2026-06-15) lies 4.4 m inside the south-west face and 8 m from the west one, not at that front
        w171045146: { style: 'eclectic', colour: '#D9CAA8', shopFaceAt: [44.447466, 26.0962622], note: 'Casa Gheorghe Petrașcu: beige ornamented stone with barred ground-floor windows on the east front (drawn white with a glazed shop front all round); the Viggo shop front stays on the south-west face nearest its OSM node' },
        // (round 4, r3-landmarks-7) Storck collection n2634651933 (Str. Vasile Alecsandri 16; OSM tourism=artwork, in no outline):
        // the house of 1912-13 by Alexandru Clavel, Anglo-Norman neo-Gothic (cimec ghidul muzeelor / Muzeul Bucureștiului); its
        // Wikipedia coordinates 44.4509722, 26.0944917 lie 12 m from w546500256, the red-brick gabled house seen from pano
        // 44.450834, 26.094312 h 60, and 19 / 25 m from the other two outlines. Storeys from that view; heights are estimates
        w546500256: { h: 9, levels: 2, style: 'house', roofShape: 'gabled', colour: '#8A4334', roofColour: '#5A3A2E', shopfront: false, note: 'Muzeul Storck: red-brick two-storey gabled house (drawn as a cream 12.8 m four-storey block with a glazed shop floor)' },
        w546500238: { h: 4.5, levels: 1, style: 'house', colour: '#EDE3CC', shopfront: false, note: 'cream one-storey house beside the Storck museum (drawn as a 12.8 m four-storey block)' },
        w131269864: { style: 'eclectic', colour: '#E8DCC4', roofColour: '#4B5057', roofShape: 'mansard', dormers: 'oval', note:'Casa Filipescu-Cesianu (Calea Victoriei 151): cream two-storey eclectic palace under a dark slate mansard with oval dormers (OSM roof:shape=quadruple_saltbox and building:levels=2 kept; drawn plain with a light roof)' },
        // (r3-builder-5, 2026-11-13) official panorama 0IR_4oFjbwg7c8euMfNEkw; OSM building=retail, building:levels=8 and height kept
        w171045151: { style: 'interwar', colour: '#CBBFA8', note: 'Hotel Minerva: plastered grey-beige block with white window surrounds (drawn as a glazed shop block, default colour #5e7f8c)' },
    },
    // (round 3, 2026-11-13) official panoramas on Calea Floreasca: 44.460443, 26.101023 h 240; 44.461341, 26.101235 h 262;
    // 44.462811, 26.101521 h 265; 44.454184, 26.100804 h 40
    'bucharest-floreasca': {
        w245414410: { colour: '#e0d3b9', note: 'Calea Floreasca 88, cream block above moft. Street review in game/research/bucharest-floreasca.md. Retain mapped levels and roof.' },
        w245418765: { levels: 2, colour: '#E8B18D', shopfront: false, note: 'La Magie and Bun și Tot, Calea Floreasca 110. Raised ground floor and one upper storey in peach stucco. See floreasca-villa.js for the Bulugea frontage. Original height and roof retained.' },
        w34832556: { h: 9, levels: 2, style: 'glass', colour: '#c5cacc', note: 'Piața Floreasca / Agora (Calea Floreasca 111-113): two-storey light glass curtain-wall front with hedges and terraces (drawn as a dark slatted 7.4 m shop box); the lower single-storey Banul Antonache side is part of the same footprint and is not split' },
        w245407579: { h: 27.5, levels: 8, style: 'glass', note: 'Nusco Floreasca 1 (Calea Floreasca 131-137, OSM building=office): blue-grey reflective glass tower, about six glazed storeys over a tall dark ground floor and a set-back top storey (drawn as an 11.6 m four-storey block); storey count from the street' },
        w39348919: { h: 7.5, levels: 2, style: 'interwar', colour: '#F1EFEA', note: 'Souk (Calea Floreasca 131B): low white two-storey building with a red band and a dark roof edge (drawn as a 12.6 m four-storey block)' },
        w245345976: { style: 'glass', note: 'Spitalul Euroclinic (Calea Floreasca 14A): modern glass and pale grey panel block, seen only from about 40 m (drawn as a beige eclectic house; OSM building:levels=7 kept)' },
    },
    // Sources and dimension estimates in game/research/bucharest-central.md.
    'bucharest-unirii': {
        w309155252: { h:8, levels:1, sourceType:'arcen', roofShape:'hipped', riseM:2.6, roofColour:'#a6614b',
            note:'Vasile Lucaciu 49. ARCEN 20514, D+P+M, total estimate 8 m. Red cross-gable visible from the neighbouring construction site in ARCEN 20516.' },
        w1065602540: { h:7.4, levels:2, roof:'flat', style:'plain', unmeasuredRoof:true, shopfront:false,
            note:'Vasile Lucaciu 51. Replacement house in the August 2022 photographs, two levels with a flat parapet. Height estimated from the 5.3 m frontage.' },
        w649953603: { style: 'glass', colour: '#768A93', frame: 'day', note: 'Day Tower, K-Box. Reflective glazing with opaque vertical cladding above a horizontal ground floor.' },
        w82978172: { h: 9, levels: 1, roofShape: 'hipped', riseM: 2.6, style: 'eclectic', colour: '#EFEADF', shopfront: false,
            note: 'Casa Eliad, RAN 179132.89. One principal storey, raised basement and attic. Height and roof pitch estimated.' },
    },
    // (round 3, 2026-11-13) official panoramas on Calea Giulești 44.447216, 26.061955 heading 0 and 44.448422, 26.062576 heading 270
    'bucharest-grozavesti': {
        w661134295: { style: 'glass', colour: '#688796', frame: 'bridge', note: 'The Bridge 2, project glazing and dark framing from Forte Partners and Pavăl Holding.' },
        w799458253: { style: 'glass', colour: '#688796', frame: 'bridge', note: 'The Bridge 3, same project references as phase 2. Frame spacing estimated.' },
        w247015071: { style: 'plain', colour: '#E2E3E0', note: 'Brico Dépôt / Altex (Calea Giulești 1-3): long light-grey ribbed panel box with a red fascia band and a red Altex front at the south-east corner (drawn as a dark glass hall; OSM height=15 kept)' },
        w23557062: { style: 'plain', colour: '#ECEBE6', note: 'Centrul Comercial Orhideea has pale panels and red bands along the 8 m hall. Tall glazing wraps the south-west entrance under the red and orange canopy parts w1185174945 and w1185174946.' },
    },
    // (round 3, 2026-11-13) official panoramas 47.447515, -122.293784 heading 265 and 47.439912, -122.294810 heading 185
    'seattle-seatac': {
        w53199586: { colour: '#E4E6E6', note: 'Delta maintenance hangar. USGS 2021 LiDAR height estimate, white cladding and twin aircraft bays per the SeaTac photo and contractor references.' },
        w647567422: { h: 6.5, levels: 2, style: 'interwar', colour: '#D7642F', note: 'Rodeway Inn (S 176th St): two-storey orange motel with blue trim and a blue entrance canopy (drawn as a 4.2 m one-storey shop)' },
        w364221560: { h: 13, levels: 4, style: 'interwar', colour: '#D8CDB2', note: 'Red Lion Inn (International Blvd 18220): beige multi-storey wing with a brick-red end, three window rows visible above a 4 m hedge; the fourth (ground) storey is an estimate (drawn as a 4.2 m one-storey shop)' },
    },
};

// Combine evidence by field. A reviewed facade can share a footprint with
// an elevation survey. A single-site correction takes priority on a tie.
export const BUILDING_REVIEW = {};
// The same street elevations also occur in Unirii. Keep the measured
// envelope and estimate the roof rise from the corresponding visit ring.
const centreRise = {
    w1151081656:1.25, w79427454:1.75, w167231773:0, w172051640:2.5, w172051642:3,
    w197738361:2.5, w594739463:1.81, w594739465:1.68, w594739467:1.25,
    w1151081657:1.17, w1151081658:.83, w1151081660:4.5, w1151081661:2.1,
    w1151081662:2.52, w1151081663:2.4, w1151081664:1.72, w1153352862:.75, w1474146132:2.08,
};
for (const [id,riseM] of Object.entries(centreRise)) {
    const {h,floors,catalogue,roofShape} = SHARED_CENTRE[id];
    const rows = BUILDING_REVIEW['bucharest-unirii'] ??= {};
    rows[id] = { sourceType:'arcen', h, levels:floors, note:'Catalog București, ARCEN '+catalogue,
        ...(riseM ? {roofShape,riseM} : {roof:'flat'}) };
}
// See research/old-town-inventory.md. Match the rise of the visit roof
// without importing Three or the visit renderer into district loading.
const oldTownRise = {
    w657648664:1.5, w657642920:.97, w1456412452:1.5,
    w658220784:2.5, w658204355:2.22,
    w658220781:1, w658220790:1.17, w658204352:1.48, w1456412455:5.29, w657593275:4.7,
    w1370908329:0, w1456390110:4.32, w1456390102:4.5,
    w32335381:4.25, w1473273642:2, r14317768:4.5, w1069684979:0.85, w1069684980:0.8,
    w1069684981:0.97, w1069684983:0.84, w1069679905:1.54, w1069679911:1.3, w1069679912:2.25,
    w1111615334:1.96, w1111615337:2, w1111615338:1.5, w657441143:4.75, w1069684984:0.9,
    w1069684998:1.68, w658281423:1.11, w658281424:0.95,
    w657430477:1.37, w657430483:1.81, w657568241:4.75, w657642897:2.34, w658171517:0.8,
    w658171537:0.8, w1069685020:0, w1069685022:0, w1151202082:1.54, w1435257674:1.81,
    w1449376513:2, w1449376520:2.73, w1456790590:3.25, w1456790593:1.9, w1456808468:0,
    w1456911902:0.8, w1475160884:2.46, w1475160889:2.16, w1475160890:1.55, w1476369523:1.17,
    w1480458918:2.85, r13411665:4.75, r19817073:4.12, r19924322:4.5, r19931887:2.75,
    r19931924:2.08, w1069684963:0, w1069684985:1.42, w1069684994:1.69, w1071303636:1,
    w1173133005:1.47, w1448367606:0, w1524459263:2.5, w1524459266:0.95,
};
for (const [id,riseM] of Object.entries(oldTownRise)) {
    const {h,floors,catalogue,roofShape} = OLD_TOWN_PROFILES[id];
    const row = { sourceType:'arcen', h, levels:floors, note:'Catalog București, ARCEN '+catalogue,
        ...(riseM ? {roofShape,riseM} : {roof:'flat'}) };
    if (id==='w657642920' || id==='w1456412452') row.shopfront=false;
    BUILDING_REVIEW['bucharest-unirii'][id] = row;
    if (id==='r14317768') (BUILDING_REVIEW['bucharest-romana'] ??= {})[id] = row;
}
for (const [id,pin,,districts,,h,levels,riseM] of INVENTORY) {
    if (!districts) continue;
    for (const district of districts.split(',')) {
        const rows = BUILDING_REVIEW['bucharest-'+district] ??= {};
        rows[id] = { sourceType:'arcen', h, levels, note:'Catalog București, ARCEN '+pin,
            ...(riseM ? {roofShape:'hipped',riseM} : {roof:'flat'}) };
    }
}
for (const source of [STREET_HEIGHTS, FLOREASCA_SOUTH_REVIEW, ESTATE_REVIEW, REGISTER_REVIEW, WA_EXTRA_REVIEW, SEATAC_SECTIONS,
    SEATTLE_REVIEW, NORTH_REVIEW, PIPERA_REVIEW, FLOREASCA_HOSPITAL, GROZAVESTI_REVIEW, OTP_REVIEW, DN1_REVIEW, INDIVIDUAL]) {
    for (const [key, rows] of Object.entries(source)) {
        BUILDING_REVIEW[key] = mergeLook(rows, BUILDING_REVIEW[key]);
    }
}
// The two packs overlap on Calea Floreasca. Keep one fact per OSM way
// across both copies, including buildings visible only in the distance.
const romana = BUILDING_REVIEW['bucharest-romana'], floreasca = BUILDING_REVIEW['bucharest-floreasca'];
for (const id of ['w546500238','w546500256','w583612401','w1183964550','w387467646','w372247951']) floreasca[id] = romana[id];
romana.w245345976 = floreasca.w245345976;

/**
 * Apply one district's review rows to the freshly decoded building records (world.js, after the occupant-sign pass and
 * before the height sanity pass). Mutates `bRecs` only. A reviewed height replaces an estimated roof profile by one at
 * the reviewed height (flat when the row says so, otherwise the same shape scaled); prepared surfaces of that building
 * then fail their signature check and the live geometry is used.
 * Returns { applied: [ids], missing: [ids not in this district's data], osmKept: [ids whose OSM-tagged height stayed] }.
 */
export function applyBuildingReview({ key, bRecs, buildingSourceTags }) {
    const table = mergeLook(BUILDING_REVIEW[key], LOOK_REVIEW[key]), audit = { applied: [], missing: [], osmKept: [] };
    if (!table) return audit;
    const byId = new Map(); for (const b of bRecs) if (b.sourceId && !byId.has(b.sourceId)) byId.set(b.sourceId, b);
    restoreRomanianLevels(key, byId, buildingSourceTags, audit);
    for (const [id, r] of Object.entries(table)) {
        const b = byId.get(id); if (!b) { audit.missing.push(id); continue; }
        if (r.underground) {
            // The old district pack lacks these tags. Keep the record for its station and entrance POIs.
            // A later source conflict or a different occupant must invalidate the recorded classification.
            const t = buildingSourceTags?.[id], u = r.underground;
            if (b.type !== u.building || b.name !== u.name || b.minH > 0 ||
                ['building', 'name', 'location', 'layer'].some(k => t?.[k] != null && String(t[k]) !== u[k])) continue;
            b.underground = u;
            b.skip = true;
            audit.applied.push(id);
            continue;
        }
        const p = b.roofProfile, osmHeight = b.heightSourceCode === 0 || /^OSM/.test(p?.heightSource || '');
        const osmRoof = !!(p && (p.originalOSM?.['roof:shape'] || p.raw?.['roof:shape']));
        // The Garibaldi evidence describes the silhouette of these unmeasured
        // roofs. A single mapped component supersedes the combined estimate.
        if (r.unmeasuredRoof && [p?.originalOSM,p?.raw,buildingSourceTags?.[id]].some(tags =>
            tags && ['roof:shape','roof:height','roof:levels','roof:angle','roof:direction',
                'roof:orientation','height','min_height','building:min_level',...(r.h ? ['building:levels'] : [])]
                .some(k => tags[k] != null))) {
            audit.osmKept.push(id);
            continue;
        }
        // Inventory figures describe a complete mass. Never combine one with
        // a mapped component or measurement from a newer district extract.
        const keepGeometry = r.sourceType === 'arcen' && (osmHeight ||
            [p?.originalOSM, p?.raw, buildingSourceTags?.[id]].some(tags => tags &&
                ['height','building:levels','min_height','building:min_level','roof:shape',
                    'roof:height','roof:levels','roof:angle','roof:direction','roof:orientation'].some(key => tags[key] != null)));
        const evidence = r.sourceType === 'arcen' ? 'ARCEN inventory' :
            r.sourceType === 'lidar' ? 'LiDAR' : r.sourceType === 'register' ? 'AMCCRS floor count' :
            r.sourceType === 'permit' ? 'building permit floor count' :
            r.sourceType === 'plan' ? 'municipal plan floor count' :
            r.sourceType === 'adjoining' ? 'adjoining roof' :
            r.sourceType === 'oblique' ? 'oblique image review' :
            r.sourceType === 'operator' ? 'operator floor count' :
            r.sourceType === 'listing' ? 'building listing floor count' : 'street-level review';
        const heightSource = evidence + ' estimate';
        if (r.h && osmHeight) audit.osmKept.push(id);
        else if (r.h && !keepGeometry) {
            const flat = (r.roof === 'flat' && !osmRoof) || !p || p.shape === 'flat', k = p && p.totalM > 0 ? r.h / p.totalM : 1;
            b.h = r.h; if (r.levels) b.levels = r.levels; b.reviewedHeight = true;
            if (p) b.roofProfile = flat ? { ...p, shape: 'flat', totalM: r.h, eavesM: r.h, riseM: 0, riseSource: 'flat',
                shapeSource: r.roof === 'flat' && !osmRoof ? heightSource : p.shapeSource, heightSource }
                : { ...p, totalM: r.h, eavesM: +(p.eavesM * k).toFixed(2), riseM: +(p.riseM * k).toFixed(2), heightSource };
            if (flat) b.roof = 'flat';
        }
        if (r.roof && !b.roofProfile && !osmRoof && !keepGeometry) b.roof = r.roof;
        // (r3-landmarks-3) an OSM roof:shape the roof builder cannot draw (e.g. quadruple_saltbox) falls back to 'hipped'; a
        // reviewed row may name the drawable shape the panorama shows instead (the OSM tag itself is kept in the profile)
        // (a profile whose shape is the builder's estimate, no OSM roof:shape, takes the reviewed shape as well)
        if (r.atticAboveLevels) {
            // A level count describes the occupied floors. If the source profile
            // already includes a roof or a total height, defer to it entirely.
            const measured = [p?.originalOSM,p?.raw].some(tags=>tags && ['height','roof:height','roof:levels']
                .some(k=>tags[k]!=null));
            if (!osmRoof && !measured && p?.shape==='flat' && !p.riseM && p.heightSource==='OSM building:levels estimate' &&
                r.riseM>0 && r.roofShape) {
                b.h=+(p.eavesM+r.riseM).toFixed(2);
                b.roofProfile={...p, shape:r.roofShape, totalM:b.h, riseM:r.riseM,
                    riseSource:'adjoining roof estimate',shapeSource:r.roofShapeSource+' estimate'};
            }
        } else if (r.roofShape && b.roofProfile && !keepGeometry &&
            (!osmRoof || b.roofProfile.issues?.some(s => /^unsupported roof:shape/.test(s)))) {
            const q = b.roofProfile, rise = r.riseM > 0 && r.riseM < q.totalM ? r.riseM : q.riseM; // (riseM: a reviewed roof rise inside the unchanged total height)
            const shapeSource = r.roofShapeSource || evidence;
            b.roofProfile = { ...q, ...seatacRoofFrame(r,b.ring), shape: r.roofShape, riseM: rise, eavesM: +(q.totalM - rise).toFixed(2), riseSource: r.riseM > 0 ? heightSource : q.riseSource, shapeSource: osmRoof ? shapeSource + ' (OSM roof:shape not drawable)' : shapeSource + ' estimate' };
        }
        if (r.levels && !r.h && !osmHeight) b.levels = r.levels; // (a storey count seen from the street, height unchanged)
        if (r.dormers) b.dormers = r.dormers;
        if (r.shopFaceAt) b.shopFaceAt = r.shopFaceAt;
        if (r.style) b.style = r.style;
        if (r.material && !b.material) b.material = r.material;
        if (r.year && !b.year) b.year = r.year;
        if (r.construction) b.construction = r.construction;
        if (r.brickStonePct) b.brickStonePct = r.brickStonePct;
        if (r.frame) b.reviewedFrame = r.frame;
        if (r.openSouth) b.reviewedOpenSouth = true;
        if (r.openNormal) b.reviewedOpenNormal = r.openNormal;
        if (r.colour && !b.sourceColour) { b.colour = r.colour; b.reviewedColour = true; }
        if (r.roofColour && !b.sourceRoofColour) b.roofColour = r.roofColour;
        if (r.name) { b.name = r.name; b.flags |= 2; }
        if (r.shopfront === false) { b.flags &= ~1; b.reviewedNoShopfront = true; } // (the flag kept: a later part / overlap merge may OR a tenant's shop bit back in)
        audit.applied.push(id);
    }
    return audit;
}
