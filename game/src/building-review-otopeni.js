// DN1 street views and the basis for each estimate are in research/otopeni-scale.md.
// Otopeni Homes, middle row. Maxar WV03 (2023-06-30) shows the dark slopes and
// skylights. Vantor LG03 (2025-09-05) shows the stepped gable ends. Preserve
// both mapped storeys and the individual roof swatches from the district pack.
const homesAttic = {
    style: 'house', atticAboveLevels: true, roofShape: 'gabled', riseM: 2.6,
    sourceType: 'oblique', roofShapeSource: 'oblique image review', unmeasuredRoof: true,
};

// Match the photographed footprint before changing a Zborului roof. At
// no. 4 the building was redeveloped in the photo series. The outbuildings
// retain their silhouette estimates only while the source has no dimensions.
export function matchesZboruluiRoof(b, survey, extra) {
    const p = b.roofProfile, tags = p?.originalOSM;
    if (!p || b.holes?.length ||
        b.ring?.length !== survey.ring.length || !b.ring.every(([x,z], i) =>
            Math.hypot(x - survey.ring[i][0], z - survey.ring[i][1]) < .01)) return false;
    if (survey.fallback) {
        // The unmeasuredRoof check in applyBuildingReview also rejects
        // incoming explicit roof/height tags, even if the values agree.
        // The runtime rounds b.h to four decimals, unlike p.totalM.
        return p.shape === survey.fallback && p.heightSource === 'style estimate' &&
            b.heightSourceCode === 2 && !b.levels && !b.minH && !b.assembly &&
            Math.abs(b.h - survey.height) < .001 && Math.abs(p.totalM - b.h) < .001;
    }
    if (p.shape !== 'flat' || p.heightSource !== 'OSM height' || b.h !== survey.height ||
        p.totalM !== survey.height || b.levels !== survey.levels) return false;
    if (+tags?.height !== survey.height || +tags?.['building:levels'] !== survey.levels ||
        tags?.['roof:levels'] !== survey.roofLevels) return false;
    return ![tags, p.raw, extra].some(t => t && (
        (t.height != null && +t.height !== survey.height) ||
        (t['building:levels'] != null && +t['building:levels'] !== survey.levels) ||
        (t['roof:levels'] != null && String(t['roof:levels']) !== survey.roofLevels) ||
        ['roof:height','roof:angle','roof:shape','roof:orientation','roof:direction',
            'min_height','building:min_level'].some(k => t[k] != null)));
}

export const OTP_REVIEW = {
    'bucharest-otopeni': {
        // The north car park and Strada Zborului are documented in research/otopeni-parking.md.
        w1506836375: {
            h: 5, levels: 1, style: 'house', roofShape: 'hipped', riseM: 1.8, roofColour: '#8e7366',
            shopfront: false, sourceType: 'oblique', unmeasuredRoof: true,
            note: 'Low building against the trees on the east edge of the car park. Brown pitched roof with hips at both ends. One principal ridge approximates the shorter return under the trees.',
        },
        // See research/otopeni-zborului.md for the relative scale and
        // source dates. Keep all four OSM polygons separate.
        w312546977: {
            style: 'house', roofShape: 'hipped', riseM: .55, roofColour: '#b8b9b4', sourceType: 'oblique',
            zborului: { height: 3, levels: 1, ring: [[-540.3898,670.8928],[-531.864,671.0372],
                [-532.0781,683.384],[-540.596,683.2395]] },
            note: 'Zborului 2A. Two pale hips and a central ridge within the mapped one-storey, three-metre envelope.',
        },
        w1322339468: {
            h: 4.35, levels: 1, style: 'plain', roofShape: 'gabled', riseM: 1.25, roofColour: '#9ca69e',
            sourceType: 'oblique', unmeasuredRoof: true, shopfront: false,
            zborului: { fallback: 'flat', height: 11.6, ring: [[-541.8016,688.8739],[-529.8415,688.8739],
                [-529.8415,704.3102],[-541.8016,704.3102]] },
            note: 'Behind Zborului 2A. Low grey gable with two shallow planes and a short pale exposed west face. One tier estimated from the eave displacement.',
        },
        w312546971: {
            h: 3.8, levels: 1, style: 'plain', roofShape: 'gabled', riseM: .8, roofColour: '#f6f6f0',
            sourceType: 'oblique', unmeasuredRoof: true, shopfront: false,
            zborului: { fallback: 'flat', height: 11.6, ring: [[-513.0436,702.4654],[-500.0129,702.6654],
                [-500.2587,718.9351],[-513.2894,718.7351]] },
            note: 'Behind Zborului 2B. Broad white shallow gable with a north–south seam and a short shadow. One estimated low tier.',
        },
        w545777385: {
            h: 4.65, levels: 1, style: 'house', roofShape: 'hipped', riseM: 1.5, roofColour: '#7b8b92',
            sourceType: 'oblique', unmeasuredRoof: true, shopfront: false,
            zborului: { fallback: 'gabled', height: 7.4788, ring: [[-471.128,667.8366],[-464.9656,667.9922],
                [-465.1797,676.6939],[-471.3421,676.5494]] },
            note: 'East of Zborului 4. Small grey hip visible in the 2017 and 2023 views. Estimated low tier, heavily obstructed in 2025.',
        },
        w312546945: {
            style: 'house', roofShape: 'hipped', riseM: .45, roofColour: '#f6f6eb', sourceType: 'oblique',
            zborului: { height: 3, levels: 1, ring: [[-510.0853,670.8039],[-499.7908,670.8372],
                [-499.8701,696.7754],[-504.2322,696.7643],[-504.2163,691.8078],[-510.1567,691.7856]] },
            note: 'Zborului 2B. White roof with shallow slopes to each end, including a narrow southern return. The estimated rise fits inside the mapped three metres.',
        },
        w545777386: {
            style: 'house', roofShape: 'hipped', riseM: 1.8, roofColour: '#3c4245', sourceType: 'oblique',
            zborului: { height: 7, levels: 2, roofLevels: '1', ring: [[-491.4394,672.5153],
                [-480.677,672.7709],[-481.1766,693.1192],[-491.9391,692.8525]] },
            note: 'Zborului 4. Long ridge with dark slopes and a hip at the south end. The northern notch is simplified. Two floors and a roof level share the seven-metre OSM envelope.',
        },
        // The two roofs just east of the timber gable on DN1. See research/otopeni-parking.md.
        w312547049: {
            h: 8.4, levels: 2, style: 'house', roofShape: 'gabled', roofAcross: true, riseM: 3.1,
            roofColour: '#88745f', shopfront: false, unmeasuredRoof: true,
            note: 'Mărășești. West gable with an upper opening and a chimney on the long south slope. One lower tier and an upper tier reaching the eaves.',
        },
        w312547035: {
            h: 6.9, levels: 1, style: 'plain', roofShape: 'skillion', riseM: 3.55,
            roofColour: '#cd6f65', shopfront: false, unmeasuredRoof: true,
            note: 'Mărășești. The low white frontage under a red lean-to meets a raised L-shaped section across the west and north. The ground tier and upper roof walls share one footprint.',
        },
        w918040941: {
            ...homesAttic,
            note: 'Otopeni Homes 19–20. North pair beside the crossing. A north–south ridge approximates the dark roof with skylights on the west slope.',
        },
        w918040940: {
            ...homesAttic, roofAcross: true,
            note: 'Otopeni Homes 21–22. The centre footprint is slightly wider than it is long. The ridge still runs north–south like both adjoining pairs.',
        },
        w918040939: {
            ...homesAttic,
            note: 'Otopeni Homes 23–24. North–south ridge and a short south gable above the bend. The stepped pitches share one estimated rise.',
        },
        w312546989: {
            style: 'house', roofShape: 'gabled', roofAcross: true, riseM: 2.4, roofColour: '#b2564f',
            sourceType: 'oblique', unmeasuredRoof: true,
            note: 'Detached house along the trees west of DN1. The cream west gable and opposing east end place the red ridge along the shorter east–west dimension. Estimated rise within the existing total.',
        },
        // Street views and corresponding aerials in research/otopeni-gardens.md.
        w1097438888: {
            h: 4.85, levels: 1, style: 'house', roofShape: 'gabled', riseM: 1.8, roofColour: '#664f45',
            shopfront: false, unmeasuredRoof: true,
            note: 'Garden house west of the metal garage. One window row and a small square loft light. Two linked ridges follow the L-shaped outline.',
        },
        w546176726: {
            h: 9.05, levels: 2, style: 'house', roofShape: 'hipped', riseM: 2.75, roofColour: '#95564a',
            shopfront: false, unmeasuredRoof: true,
            note: 'Set back behind the tall DN1 hedge. A short ivory upper wall under the steep red eave. One hipped roof approximates the stepped slopes. Lower wall screened.',
        },
        w1097438887: {
            h: 4.65, levels: 1, style: 'house', roofShape: 'hipped', riseM: 1.82, roofColour: '#975143',
            shopfront: false, unmeasuredRoof: true,
            note: 'Low house at the red double gate east of 3A. The shallow red roof rises just above the porch and gate. The vines obscure the exterior finish.',
        },
        w259171745: {
            h: 5.2, levels: 1, style: 'house', roofShape: 'hipped', riseM: 2.1, roofColour: '#ae634d',
            shopfront: false, sourceType: 'oblique', unmeasuredRoof: true,
            note: 'Red roof behind the DN1 gate. A short shadow and the ridge above the gate suggest one wall tier. The model keeps the street-facing west hip and simplifies the east end above the lower extension.',
        },
        w312547044: {
            h: 4.95, levels: 1, style: 'house', roofShape: 'hipped', riseM: 1.9, roofColour: '#adaea4',
            shopfront: false, sourceType: 'oblique', unmeasuredRoof: true,
            note: 'Light grey hipped roof immediately north of the red one. One tier estimated from the short shadow, with the road end screened by a solid partition.',
        },
        w545777364: {
            h: 4.9, levels: 1, style: 'plain', roofShape: 'hipped', riseM: 1.8,
            shopfront: false, sourceType: 'oblique', unmeasuredRoof: true,
            note: 'Long narrow wing extending east behind the salmon gable. The shallow roof includes both grey and red areas. A short shadow suggests a single tier.',
        },
        w545777365: {
            h: 4.45, levels: 1, style: 'plain', roofShape: 'gabled', riseM: 1.52,
            shopfront: false, sourceType: 'oblique', unmeasuredRoof: true,
            note: 'Narrow rear strip south of the long wing. Modelled as one low tier with a shallow ridge. Foliage obscures the east end and the finish.',
        },
        // Roofline and shadow estimates. See research/otopeni-yard.md.
        w545777374: {
            h: 4.6, levels: 1, style: 'plain', roofShape: 'hipped', riseM: 1.4, roofColour: '#969ea0', shopfront: false,
            note: 'Grey hipped roof immediately south of the concrete frame. One low tier estimated from the corner visible over the partition. The wall is screened.',
        },
        w1506649803: {
            h: 3.5, levels: 1, style: 'plain', roof: 'flat', shopfront: false,
            note: 'Light square roof in the enclosed DN1 yard. Low profile estimated from its short shadow across the open ground. The separate rusty covering is farther east.',
        },
        w1506649802: {
            h: 3.1, levels: 1, style: 'plain', roof: 'flat', shopfront: false,
            note: 'Pale western roof of a narrow pair along the enclosure. The single tier is an estimate from the short north shadow, partly obscured by a perimeter wall.',
        },
        w1506649801: {
            h: 3.1, levels: 1, style: 'plain', roof: 'flat', shopfront: false,
            note: 'Eastern strip of the enclosed yard, pale and rust-coloured above. Very shallow profile approximated as flat. The single tier is an estimate from the short north shadow beside a wall.',
        },
        w1506649798: {
            h: 8, levels: 2, style: 'plain', roof: 'flat', shopfront: false,
            note: 'Long pale main roof beside the yard. The north shadow ends inside the narrow court. A low envelope and two visual tiers approximate its scale, with no verified floor count.',
        },
        w413830324: {
            h: 9, levels: 2, style: 'plain', roof: 'flat', shopfront: false,
            note: 'Exposed concrete frame with two open storeys on a raised deck. The top estimate includes the beams above the upper slab.',
        },
        w259171725: {
            h: 10.5, levels: 3, style: 'house', roofShape: 'gabled', riseM: 2.3,
            note: 'The salmon house beside the frame has a low base level and two paired window rows under a red street-facing gable.',
        },
        w546176715: {
            h: 4, levels: 1, style: 'plain', roofShape: 'gabled', riseM: 1.2, shopfront: false,
            note: 'The narrow shed north of the salmon house has one low timber gable visible just above the red gate.',
        },
        w546176720: {
            h: 4.8, levels: 1, style: 'plain', roofShape: 'gabled', riseM: 1.35, roofColour: '#888986',
            note: 'Long single-storey shed south of Maxigel. Shallow grey sheet roof with a gable behind the billboard.',
        },
        w1097438892: {
            h: 3.5, levels: 1, style: 'interwar', roof: 'flat',
            note: 'Tyre workshop under the Pinum billboard. A steel door and two high window strips fit in a single low storey.',
        },
        w545777375: {
            h: 4.4, levels: 1, style: 'plain', roofShape: 'hipped', riseM: 1.25,
            note: 'Low shed inside the red gates north of the tyre workshop, with a shallow hipped roof over one doorway-height wall.',
        },
        w312546946: {
            h: 8.4, levels: 2, style: 'house', roofShape: 'gabled', riseM: 2,
            note: 'Peach house on the south side of the cross street. One upper window row, west gable and a small separate entry hood.',
        },
        // Two opposing aerial views of the house behind the salmon corner.
        // Reuse the Zborului guard for this unmeasured Otopeni footprint.
        w312546982: {
            h: 8.35, levels: 2, style: 'house', roofShape: 'gabled', riseM: 2.05, roofColour: '#b0705e',
            shopfront: false, sourceType: 'oblique', unmeasuredRoof: true,
            zborului: { fallback: 'hipped', height: 8.175, ring: [[-584.8909,843.1029],[-568.3071,843.7364],
                [-568.6957,853.8716],[-585.2875,853.2382]] },
            note: 'Behind Mărăști. Two red ridges run in from the exposed ends and fall to a common valley. Two tiers, openings and dimensions are estimates. See otopeni-marasti-hips.md.',
        },
        w312547004: {
            h: 10.2, levels: 2, style: 'house', roofShape: 'hipped', riseM: 2.95, roofColour: '#915044',
            shopfront: false, unmeasuredRoof: true,
            note: 'Salmon corner house with two full floors and a recessed loft under deep eaves. The estimate includes the loft in the roof.',
        },
        w312547013: {
            h: 7.5, levels: 2, style: 'house', roofShape: 'gabled', riseM: 1.2,
            note: 'Two-storey roadside building with a projecting FAST sign. The pitched red roof has a gable on the north end.',
        },
        w433374753: {
            style: 'interwar',
            note: 'Hotel behind the FAST sign. The long flat-roofed wing has a plain light north wall and a dark screen at the road end.',
        },
        w703958634: {
            h: 3.6, levels: 1, style: 'plain', roof: 'flat', roofColour: '#545958', shopfront: false,
            note: 'The checked airport building has two doors in a single wall tier under a shallow dark roof.',
        },
    },
};
