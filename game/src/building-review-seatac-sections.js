// Individual 2021 USGS sections, local grades and SeaTac footprint checks.
// See research/seatac-roof-sections.md. These apply only to unmeasured roofs.
import { makeRoofProfile } from './building-roofs.js';

const observed = { sourceType:'lidar', unmeasuredRoof:true };
const flat = { ...observed, roof:'flat' };
const gable = { ...observed, roofShape:'gabled' };

export const SEATAC_SECTIONS = {
    'seattle-seatac': {
        w1035290129: { ...observed, h:5.5, roofShape:'skillion', riseM:.3, roofFall:270, shopfront:false, style:'plain',
            note:'Hilton Cascade courtyard. Link to rooms 2131–2242. West eaves 5.21 m, east crest 5.46 m.' },
        w1036137850: { ...flat, h:2.7, style:'plain',
            note:'Mapped storage tank. A 0.65 m inset leaves 45 returns, with a low tail at one end.' },
        w1166103696: { ...flat, h:6.8, style:'plain',
            note:'Concourse B open stairs. The 6.8 m central frame steps down to two 5.5 m returns. See seatac-concourse-b.md.' },
        w1167169467: { ...flat, h:10.6, style:'plain',
            note:'Angled terminal projection. All four longitudinal medians are between 10.59 and 10.74 m.' },
        w1167133006: { ...flat, h:7.5, style:'glass',
            note:'A14 glazed stair link. North cap only, extrapolated along the obscured rear leg.' },
        w1276579146: { ...flat, h:2.8, style:'plain', shopfront:false,
            note:'Isolated low roof. Four quarter medians between 2.68 and 2.85 m.' },
        w314940622: { ...flat, h:9.5,
            note:'SureStay. Upper guest wing over its own base, one height across three city footprints.' },
        w433205177: { ...flat, h:5.3, levels:1,
            note:'16640 International. One floor per SeaTac 2895. The drive-through stays open.' },
        w433205180: { ...flat, h:4, levels:1,
            note:'76 car wash. One floor per SeaTac 9919. The vehicle passage stays open.' },
        w433205181: { ...flat, h:4.4,
            note:'MasterPark projecting frontage. The low roof repeats along the entire garage.' },
        w439265092: { ...flat, h:5.9, levels:1, style:'plain',
            note:'Washington Memorial Park mausoleum. High deck above the east lawn, one floor per SeaTac 16060.' },
        w479818870: { ...flat, h:14.4,
            note:'Hilton garage. Principal deck above the exposed west side, excluding the raised centre.' },
        w647216805: { ...gable, h:3.4, riseM:.3, levels:1,
            note:'Bow Lake. Transverse sections give a shallow ridge over one floor, beside the lower carport.' },
        w647216935: { ...flat, h:3.2, levels:1,
            note:'Bow Lake. Main roof, one floor per SeaTac 11185. City height rejected.' },
        w647567754: { ...flat, h:2.9, style:'plain', shopfront:false,
            note:'South of the paired structures behind the Skybridge hotel. Four sections around 2.9 m.' },
        w647567992: { ...flat, h:3.1, style:'plain', shopfront:false,
            note:'North of the paired structures behind the Skybridge hotel. Exclude the adjoining high roof.' },
        w647568473: { ...gable, h:10.7, riseM:2.4,
            note:'Windsor Heights. Exposed west side and long ridge corroborate SeaTac 16944.' },
        w647568623: { ...gable, h:5.6, riseM:1.8, roofAcross:true, levels:1,
            note:'Single-storey house per SeaTac 11296. Ridge runs parallel to the short side.' },
        w647568722: { ...gable, h:3.2, riseM:.6, levels:1, style:'plain',
            note:'Windsor Heights outbuilding. Both slopes appear across SeaTac 17225, east of the OSM ring.' },
        w647568914: { ...gable, h:7.9, riseM:2.2,
            note:'Windsor Heights. Median exposed crest across four stepped sections of SeaTac 16766.' },
        w647569525: { ...gable, h:9.8, riseM:2.3,
            note:'Windsor Heights. Median exposed crest across four stepped sections of SeaTac 16673.' },
        w647569640: { ...flat, h:6.4, levels:2, style:'interwar',
            note:'Washington Memorial service building. West garage wing above the parking area, two floors per SeaTac 15580.' },
        w647569641: { ...gable, h:4, riseM:.9, roofAcross:true, levels:1,
            note:'Five Star Espresso. Central ridge parallel to the short side, one floor per SeaTac 11822.' },
    },
};

// Recompute bounds in the transverse frame. Keep raw and original OSM
// dimensions untouched, including the absence of an orientation tag.
export function seatacRoofFrame(row, ring) {
    if ((!row.roofAcross && row.roofFall == null) || !ring || ring.length < 3) return {};
    const { axis, low, high } = makeRoofProfile({
        ring, shape:row.roofShape, height:row.h, heightIsTotal:true,
        tags:row.roofAcross ? { 'roof:orientation':'across' } : { 'roof:direction':row.roofFall },
    });
    return { axis, low, high };
}
