// Individual source checks and height estimates in research/grozavesti-sections.md.
// Only the present packed outline has been matched to C1 in the design sheet.
const carolMain=[[115.4116,-33.5841],[127.9375,-32.3616],[127.3573,-26.4272],[132.8572,-25.8938],
    [130.7033,-3.8896],[125.9107,-4.3564],[125.0603,4.3008],[111.8271,3.0117]];
export function matchesCarolMain(b) {
    return b?.sourceId==='w80036986' && !b.minH && !b.skip && !b.holes?.length && !b.assembly &&
        !b.overlapCut && !b.passages?.length && b.ring?.length===carolMain.length &&
        carolMain.every(([x,z],k)=>Math.hypot(x-b.ring[k][0],z-b.ring[k][1])<.001);
}

const afluentului = {
    w1453379409:[[577.7175,-612.5374],[579.5614,-610.1036],[577.4155,-608.481],
        [581.3099,-603.3467],[585.9754,-606.8696],[580.2449,-614.4377]],
    w1453379408:[[586.4284,-623.7617],[580.0303,-619.0608],[586.1502,-610.4258],
        [587.7,-611.6816],[589.1068,-609.8591],[593.8835,-613.5153]]
};
export function matchesAfluentului(b) {
    const plan=afluentului[b.sourceId];
    return !!plan && !b.minH && !b.skip && !b.holes?.length && !b.assembly && !b.overlapCut &&
        !b.passages?.length && b.ring?.length===plan.length &&
        plan.every(([x,z],k)=>Math.hypot(x-b.ring[k][0],z-b.ring[k][1])<.001);
}

export const GROZAVESTI_REVIEW = {
    'bucharest-grozavesti': {
        // ACTIV Property Services, Business Garden drone 8. Limits and samples in grozavesti-afluentului.md.
        w1453379409: { afluentului:true, h:3.74, levels:1, style:'plain', roofShape:'gabled', roofAcross:true,
            riseM:.95, roofColour:'#8a4c5a', sourceType:'oblique', unmeasuredRoof:true, shopfront:false,
            note:'Afluentului. One low pair of bays under a red gable. Height, slope and shorter return estimated. Only a small part of the courtyard elevation is sampled.' },
        w1453379408: { afluentului:true, roofShape:'flat', roofColour:'#ccd7e0', sourceType:'oblique',
            unmeasuredRoof:true, shopfront:false,
            note:'Afluentului. Pale roof with southwest strip. Separation estimated. Keep the existing 6.4 m style estimate, no wall sample.' },
        // Details, OSM passage and limits of the photo matches in grozavesti-brico.md.
        w1559923422: { roofColour:'#565b68', sourceType:'oblique', shopfront:false,
            note:'Rose office by Brico Dépôt. Slate-grey gable above the yard arch in ACTIV Property Services, The Bridge 3 drone photo 4. Keep OSM 14 m, two storeys and roof level.' },
        w553088731: { h:22, levels:7, style:'plain', roofShape:'gabled', riseM:1.7, roofColour:'#c97554',
            sourceType:'oblique', unmeasuredRoof:true, shopfront:false,
            note:'Ghercu, west of the former club. Orange-red ridge and curved south galleries in The Bridge 3 drone photo 5. Seven levels, eaves and rise estimated by parallax against w553089031 in Wayback 12718.' },
        // Aerial profiles only. Retain the three OSM heights and one level of the hall.
        w1331454040: { roofShape:'flat', roofColour:'#ba6552', sourceType:'oblique', shopfront:false,
            note:'Orhideea west. Round rust-red lid and radial strip. Esri 239, 4905 and 63116. Retain rectangular OSM envelope. See grozavesti-orhideea-yard.md.' },
        w1331454039: { roofShape:'flat', roofColour:'#c67156', sourceType:'oblique', shopfront:false,
            note:'Orhideea east. Round red cap over the upper arc in Wayback 4905. Keep OSM height and the full collision rectangle.' },
        w247015174: { roofShape:'flat', roofColour:'#595d57', sourceType:'oblique', shopfront:false,
            note:'Orhideea service room. Dark shallow roof with narrow light strip in Wayback 239 and 56102. Wall obscured.' },
        w314810189: { roofShape:'gabled', riseM:.45, roofColour:'#e1e1d9', sourceType:'oblique',
            unmeasuredRoof:true, shopfront:false,
            note:'Low industrial roof north of Cărămidarii de Sus. Two groups of dark panels on the southern pitch, Wayback 56102 and 63116. Pitch estimated, wall obscured.' },
        // Historical number plates and street elevations in grozavesti-fluviului.md.
        w458458368: { h:6.1, levels:1, style:'plain', roofShape:'hipped', riseM:1.75,
            roofColour:'#885642', unmeasuredRoof:true, shopfront:false,
            note:'Fluviului 5. One storey, four windows and central door below a continuous frieze. July 2014 via HotNews. Height and rear hip estimated.' },
        w458458375: { h:6.84, levels:1, style:'plain', roofShape:'gabled', riseM:2.30,
            roofColour:'#a34839', unmeasuredRoof:true, shopfront:false,
            note:'Fluviului 9. Cream end with a habitable attic in the 2019 plan of No. 7. July 2014 via HotNews and six dark details on the red roof in 2017 and 2023. Height and pitch estimated.' },
        w539570313: { roofShape:'hipped', riseM:1.14, sourceType:'oblique', roofColour:'#737f7f',
            unmeasuredRoof:true, shopfront:false,
            note:'Barierei by the gate at No. 14. Grey hip with a pale southwest side. Keep total and estimate the rise. See grozavesti-barierei.md.' },
        w539570304: { h:8.15, levels:2, style:'plain', roofShape:'gabled', riseM:1.1, roofColour:'#774c41',
            sourceType:'oblique', unmeasuredRoof:true, shopfront:false,
            note:'White rear wall behind the office at Plevnei 202. Brown roof with small upper window. Aerial view 3 and oblique comparison in grozavesti-despina.md.' },
        // Former 11.6 m block behind Plevnei 204. See grozavesti-despina.md.
        w539570308: { h:4.4, levels:1, style:'plain', roofShape:'flat', roofColour:'#626064',
            sourceType:'oblique', unmeasuredRoof:true, shopfront:false,
            note:'Low roof on Doamna Despina. Two adjacent windows and a red downpipe on the short end. ACTIV Property Services, Plevnei 202, aerial views 3 and 4.' },
        // Calea Plevnei, Autogara Augustina. Evidence and limits in grozavesti-augustina.md.
        w539570118: { h:5.1, levels:1, style:'plain', roofShape:'gabled', riseM:1.05, roofColour:'#76584e',
            sourceType:'oblique', unmeasuredRoof:true, shopfront:false,
            note:'Brown gabled hall. Esri Wayback 56102, 64001 and 63116, tile 19/189731/300103. One hall volume, eave and pitch estimated from oblique views.' },
        w387598294: { h:4, levels:1, style:'plain', roofShape:'flat', roofColour:'#d2d1cb',
            sourceType:'oblique', unmeasuredRoof:true, shopfront:false,
            note:'Low white and grey yard roof. Relative shadow lengths on 3 May 2017 and 30 June 2023 support an estimated single shed volume. No wall sample.' },
        w313782056: { roofShape:'gabled', riseM:1.87, roofAcross:true, atticAboveLevels:true, roofColour:'#ac403c',
            sourceType:'oblique', roofShapeSource:'street and oblique image review', unmeasuredRoof:true, shopfront:false,
            note:'Calea Plevnei beside the depot, red roof with a hipped end and a stepped rear wing. Two OSM floors plus estimated roof above. Mapillary 460648371902325 and 531969227816351.' },
        w387598421: { style:'plain', roofColour:'#d1d1cd', unmeasuredRoof:true,
            note:'Blue bay adjoining the OSKAR shop, white metal roof beyond. Esri Wayback 239, 64001 and 63116.' },
        // November 2021 floor plans and street photos in grozavesti-comana.md.
        w1465185449: { h:12.36, levels:4, style:'plain', roofShape:'flat', year:2021, sourceType:'listing',
            unmeasuredRoof:true, shopfront:false, note:'Comana 3. ACTIV Property Services, P+2E+M. Passage in the right bay and setback upper terrace. Heights estimated.' },
        w1465185448: { h:10.06, levels:3, style:'plain', roofShape:'gabled', riseM:.59,
            unmeasuredRoof:true, shopfront:false, note:'Comana 3A. ACTIV Property Services, exterior 3 of Comana 3. Three windows, shallow end gable. Height and pitch estimated.' },
        // The two hip planes are visible above the fence. Keep the original
        // footprint estimate for the rise and the mapped single storey.
        w1453379411: { roofShape:'hipped', unmeasuredRoof:true, shopfront:false,
            note:'Calea Plevnei 230 beside CREDITCOOP. Mapillary 315265856704529 and 938300040279965. Roof outline in grozavesti-plevnei-infill.md.' },
        // Side walls only. Keep all three unmeasured totals and eave heights.
        // See research/grozavesti-bogdan-upper.md for the opposing views.
        w1453379397: { roofShape:'hipped', roofColour:'#a94438', shopfront:false, sourceType:'oblique', unmeasuredRoof:true,
            note:'Bogdan Vodă 11. Red hips behind the exposed flue in Property INDEX images 11 and 12 of Casa Ioan Pascu and Wayback 12718.' },
        w539570255: { roofShape:'hipped', roofColour:'#885f4e', shopfront:false, sourceType:'oblique', unmeasuredRoof:true,
            note:'Bogdan Vodă 21. Brown roof with diagonal junctions and a blank grey northwest side, Esri Wayback 239, 64001 and 63116.' },
        w539570254: { roofShape:'flat', roofColour:'#57575b', shopfront:false, sourceType:'oblique', unmeasuredRoof:true,
            note:'Bogdan Vodă 23. Light bands across the dark flat roof and a pale upper side, Esri Wayback 239, 4905 and 63116.' },
        // Partial street elevations. See research/grozavesti-bogdan.md.
        w539570247: { h:4.72, levels:1, style:'plain', roofShape:'hipped', riseM:1, roofColour:'#806355',
            unmeasuredRoof:true, shopfront:false, note:'Bogdan Vodă 12. Glass blocks and plate left of the corner in Property INDEX Doamna Despina 12–14, image 8. Total and roof pitch estimated.' },
        w1453379396: { h:5.1, levels:1, style:'plain', roofShape:'hipped', riseM:1.1, roofColour:'#78645b',
            unmeasuredRoof:true, shopfront:false, note:'Bogdan Vodă 13. One raised window below the low eave beside the gate on Property INDEX Casa Ioan Pascu photos 11 and 15. Height and roof estimated from the street end.' },
        w539570277: { h:3.3, levels:1, style:'plain', roof:'flat', roofColour:'#696361',
            unmeasuredRoof:true, shopfront:false, note:'Doamna Despina 8. One low roof edge above two steel leaves and a barred opening in Property INDEX photos of 6 and 8. Estimated height, rear shape uncertain.' },
        // Street sections and limits in research/grozavesti-cezarescu.md.
        w312139188: { h:4.1, levels:1, style:'plain', roof:'flat', roofColour:'#858887',
            unmeasuredRoof:true, shopfront:false, note:'Court by Borneanu. Four pairs of high lights above one low plinth, Mapillary 507021157390932. Height estimated against the west wall.' },
        w678756212: { h:4.42, levels:1, style:'plain', roofShape:'hipped', riseM:1.20, roofColour:'#855047',
            unmeasuredRoof:true, note:'Economu Cezărescu, low frontage west of the gate numbered 16. One row of doors under an awning beside the café. Mapillary 821901515087530 and 1894136330762185. Height and pitch estimated.' },
        w678756226: { h:5.68, levels:1, style:'plain', roofShape:'hipped', riseM:.80, roofColour:'#775248',
            unmeasuredRoof:true, shopfront:false, note:'Economu Cezărescu 12. A single raised street window with a low vent beneath it, detached from the hotel. Mapillary 299983501633252 and 315565633277230. Height and shallow roof estimated.' },
        w678756228: { h:6.34, levels:2, style:'plain', roofShape:'gabled', riseM:.54, roofColour:'#cecfc7',
            unmeasuredRoof:true, shopfront:false, note:'Economu Cezărescu, dark second storey over timber screening between 20 and 24. Mapillary 2956631447890087 and 3942885365764903. Estimated low roof.' },
        // Source photographs and vertical sections in grozavesti-nursery.md.
        w678756208: { h:6.94, levels:2, roofShape:'hipped', riseM:1.03, roofColour:'#8b4c4c',
            unmeasuredRoof:true, shopfront:false, note:'Economu Cezărescu 28. One upper level behind the corner terrace in Mapillary 162403129061044 and 135221715212553. Height and setback estimated.' },
        w678756219: { h:4.48, levels:1, roofShape:'gabled', riseM:1.05, roofColour:'#985747',
            unmeasuredRoof:true, shopfront:false, note:'Economu Cezărescu 24. Low street unit with green overhang next to the numbered gate. Mapillary 795954217741197, 188898649750482 and 504489130679008. The height and pitch are estimates.' },
        w1453379644: { h:4.68, levels:1, roofShape:'hipped', riseM:.92, roofColour:'#847f7c',
            unmeasuredRoof:true, shopfront:false, note:'Strada Bihor, ochre house with two roller blinds in Mapillary 484110266236909. One street level. Estimated roof profile follows the historic aerial.' },
        w678815523: { h:6.67, levels:2, roofShape:'hipped', riseM:.75, roofColour:'#8c8a86',
            unmeasuredRoof:true, shopfront:false, note:'Strada Barierei 24. Glazed upper bay above the left window and separate chamfered door at the corner in Mapillary 147188727421137 and 318418013024320. Upper storey extents and total estimated.' },
        w360811529: { roofShape:'hipped', riseM:.82, roofColour:'#a83c31', unmeasuredRoof:true, shopfront:false,
            note:'Calea Plevnei, yellow corner house. Red folded hip above the two OSM levels in Mapillary 520308659345376. Estimated pitch within the existing total. See grozavesti-small-shops.md.' },
        // The four low retail units sit in front of the separate seven-level
        // office. See grozavesti-apaca.md for the common parapet estimate.
        w779735499: { h:4.65, levels:1, style:'shop', roof:'flat', unmeasuredRoof:true,
            note:'Apaca, west shop by the exchange. One white shopfront and red sign under the flat parapet. Mapillary 189256653688021.' },
        w779735500: { h:4.65, levels:1, style:'shop', roof:'flat', unmeasuredRoof:true,
            note:'Apaca, middle shop row. One glazed storey beneath the magenta and red fascias. Mapillary 545309410822022.' },
        w779735501: { h:4.65, levels:1, style:'shop', roof:'flat', unmeasuredRoof:true,
            note:'Apaca, curved Fabrica de Ciorbe and TREEVI corner. Single tier of glazing, level fascia and no pitched roof. Mapillary 858200132054662 and 184093244289335.' },
        w779735502: { h:4.65, levels:1, style:'shop', roof:'flat', unmeasuredRoof:true,
            note:'Apaca, bank row on General Paul Teodorescu. One low return under the billboard, distinct from the office behind. Mapillary 684928863096925.' },
        w905217306: { roofColour:'#886d5f', note:'Northern tank, weathered metal cap in Esri Wayback 4905. Retain OSM 10 m.' },
        w188107474: { roofColour:'#916f5e', note:'Southern tank, weathered cap with dark radial ribs in Esri Wayback 4905. Retain OSM 10 m.' },
        w905217288: { roofShape:'gabled', roofAcross:true, riseM:.78, unmeasuredRoof:true, shopfront:false,
            note:'West face of the northern service hall under a shallow red-edged gable. Mapillary 474435730516200 and 253020216573741. Rise estimated inside the existing one-storey total.' },
        w458458364: { h:6.35, levels:1, style:'plain', roofShape:'hipped', riseM:1.75, roofColour:'#984f41',
            unmeasuredRoof:true, shopfront:false, note:'Calea Plevnei, corner by the wash yard. Single row of openings below a shallow hip and curved parapet in Mapillary 168746821831230. Roof colour from Esri Wayback 12718. Dimensions estimated in grozavesti-plevnei.md.' },
        // Address and photo checks, including uncertainty, in grozavesti-yards.md.
        w156816288: { h:34.8, levels:12, style:'bloc', roof:'flat', year:1976,
            unmeasuredRoof:true, sourceType:'plan', note:'Bloc 20, Titulescu 163. Ministry inventory row 1726 lists S+P+11E for the block. The lower flank is unresolved.' },
        w80036986: { h:14.95, levels:2, style:'civic', roofShape:'mansard', riseM:5.4, roofColour:'#983937',
            unmeasuredRoof:true, carol:true, sourceType:'design', roofShapeSource:'street-level review',
            shopfront:false, note:'Carol I, Grozăvești 9. Project 082/S6 lists C1 at 14.95 m above the road. The eave and mansard rise are estimates. See grozavesti-carol.md.' },
        w312139189: { h:7.55, levels:1, style:'plain', roofShape:'hipped', riseM:2.65, roofColour:'#a6453f',
            unmeasuredRoof:true, sourceType:'oblique', shopfront:false, note:'Carol I, detached workshop behind the school. One level in OSM version 3 and a red hip in Esri Wayback 4905.' },
        w458458371: { h:6.75, levels:1, style:'interwar', roofShape:'hipped', riseM:2.95, roofColour:'#9b4141',
            unmeasuredRoof:true, shopfront:false, note:'Low pavilion south of the school. One row of paired openings under a red hip, Mapillary 947124992791342.' },
        w458458373: { h:5.35, levels:1, style:'plain', roofShape:'gabled', riseM:1.65, roofColour:'#a0443f',
            unmeasuredRoof:true, sourceType:'oblique', shopfront:false, note:'Narrow shed east of the pavilion. Low red ridge below the adjoining hip, Esri Wayback 6049 and 64001.' },
        w553088730: { h:8.05, levels:1, style:'plain', roof:'flat', roofColour:'#909491',
            unmeasuredRoof:true, shopfront:false, note:'Former Princess Club, Sergent Constantin Ghercu 14. One high dark frontage with screened lower openings. Mapillary 1299555714956502 and 2943752492463422.' },
        w553088724: { h:8.15, levels:2, style:'glass', roof:'flat', roofColour:'#9a4c3c',
            unmeasuredRoof:true, shopfront:false, note:'Two glazed tiers in rust steel framing to the west of the club. Mapillary 1145430354112749, Esri Wayback 64001.' },
        w553088722: { h:18.8, levels:5, style:'glass', roof:'flat', roofColour:'#737675',
            unmeasuredRoof:true, shopfront:false, note:'Raised entry and blue glazing immediately east of the club. Floor subdivisions estimated from Mapillary 2943752492463422.' },
        w256807103: { h:15.4, levels:3, style:'eclectic', roofShape:'hipped', riseM:3.1, roofColour:'#894d43',
            unmeasuredRoof:true, shopfront:false, note:'Calea Giulești 2–4, Direcția Poliției Transporturi. Three tiers above raised basement, red arch surrounds and three dormers, Mapillary 878770036457393 and Esri Wayback 4905.' },
        w1558940801: { h:5.3, levels:1, style:'plain', roofShape:'gabled', roofAcross:true, riseM:1.65, roofColour:'#9e4337',
            unmeasuredRoof:true, shopfront:false, note:'Small outbuilding south of the police station. Mapillary 687355706392379 shows the south gable. The red drip edge runs parallel to Calea Giulești in 115242674638212.' },
        w1331434735: { h:15, levels:1, style:'plain', roof:'flat', roofColour:'#9e9fa5', shopfront:false,
            note:'Belvedere water tower link. OSM version 3 records min_height 12 and max_height 15. Level parapet and four coloured portholes in Okyanus project photo.' },
        w247015076: { roofColour:'#ad9070', note:'Belvedere, long eastern warehouse. Weathered tan hip in the December 2026 Esri Wayback release. Retain OSM 15 m.' },
        w247015090: { roofShape:'hipped', riseM:2.5, roofColour:'#a38a70', roofShapeSource:'oblique image review', sourceType:'oblique',
            note:'Belvedere, detached two-storey body between the long eastern warehouse and the central court. Four slopes visible in Wayback 6049. Retain OSM 10 m.' },
        w247015128: { roofShape:'gabled', riseM:1.25, roofColour:'#915447', roofShapeSource:'oblique image review', sourceType:'oblique',
            note:'Small courtyard shed north of the kindergarten. Low red ridge in Esri Wayback 4905. Retain OSM 6 m.' },
        r18257359: { roofShape:'hipped', riseM:1.85, roofColour:'#a2acac', roofShapeSource:'oblique image review', sourceType:'oblique',
            note:'Grădinița 168, light grey hipped roof around an open courtyard. Retain OSM 7 m and courtyard, Esri Wayback 4905 and 64001.' },
        w170952560: { h:8.2, levels:2, style:'interwar', roofShape:'hipped', riseM:1.55, roofColour:'#665d59',
            unmeasuredRoof:true, shopfront:false, note:'Salmon service house beside the gate, two stacked tiers under the low hip. Mapillary 467161592249922.' },
        w170952566: { h:7, levels:1, style:'interwar', roofShape:'hipped', riseM:1.1, roofColour:'#5e5a58',
            unmeasuredRoof:true, shopfront:false, note:'Eastern raised service pavilion. Raised base with a single opening above, Mapillary 686988429623623.' },
        w170952568: { h:7, levels:1, style:'interwar', roofShape:'hipped', riseM:1.1, roofColour:'#605a58',
            unmeasuredRoof:true, shopfront:false, note:'Western raised service pavilion. Paired openings above a basement vent, Mapillary 1583678268745905.' },
        w28240564: { h:10.6, levels:1, style:'plain', roof:'flat', roofColour:'#d7d2c3',
            unmeasuredRoof:true, sourceType:'oblique', note:'Sala Sport, one high span north of the outdoor courts. The flat upper roof shades the low west strip. No inferred shop.', shopfront:false },
        // Politehnica campus. The two tall workshop halls and the classroom
        // spine have different floor heights and different facade rhythms.
        w191048842: { h:4.55, levels:1, style:'plain', roof:'flat', roofColour:'#cb745e',
            unmeasuredRoof:true, sourceType:'oblique', shopfront:false,
            note:'Low annex between JL and JD. Two red roof sections with a pale strip between them. The single tier and height are estimated from Wayback 48376 and 4905. See grozavesti-orhideea-yard.md.' },
        w1217713450: { h:13.2, levels:2, style:'civic', roof:'flat', roofColour:'#65676a',
            unmeasuredRoof:true, sourceType:'oblique', note:'Corp AN, raised upper plate above the low perimeter. Sector 6 aerial, May 2022.' },
        w1217774934: { h:9.65, levels:1, style:'plain', roof:'flat', roofColour:'#696d6b',
            unmeasuredRoof:true, sourceType:'oblique', note:'Hala JG, deep opaque fascia above a tall glazed band. UPB International campus photograph.' },
        w191047731: { h:10.2, levels:1, style:'plain', roof:'flat', roofColour:'#626561',
            unmeasuredRoof:true, sourceType:'oblique', note:'Corp JD, paired roof lights and one high hall off the east car park. Esri World Imagery and Wayback 4905.' },
        w191047730: { h:7.35, levels:2, style:'civic', roof:'flat', roofColour:'#6b6b6b',
            unmeasuredRoof:true, note:'Corp JH, two horizontal tiers above a low base. Mapillary 1101858417002220 and 955931068484941.' },
        w1217774935: { h:12.65, levels:3, style:'civic', roof:'flat', roofColour:'#706f6c',
            unmeasuredRoof:true, sourceType:'oblique', note:'Corp JE, west-facing spine. UPB confirms a second floor. Tall fins at the lawn, Esri World Imagery.' },
        // The OSM address nodes, drone views and roof measurements are listed
        // in grozavesti-sections.md. Roof colours are visual estimates.
        w458458369: { style:'interwar', roofColour:'#973c40', note:'Plevnei 210, retain the OSM mansard and levels.' },
        w529355520: { h:10.35, levels:3, style:'interwar', roofShape:'hipped', riseM:1.14, roofColour:'#664943',
            unmeasuredRoof:true, note:'Plevnei 206, high central bay and brown hip. ACTIV photo 4 and street photo 1721243958596807.' },
        w539570307: { h:4.65, levels:1, style:'house', roof:'flat', roofColour:'#787772',
            unmeasuredRoof:true, note:'Plevnei 204, one level at the crossing. Mapillary 195795009056527.' },
        w529355527: { h:17.8, levels:5, style:'glass', roof:'flat', roofColour:'#777772', sourceType:'listing',
            unmeasuredRoof:true, note:'Plevnei 202. D+P+4, ACTIV Property Services, 2011 completion. Recessed top level.' },
        w529355529: { h:9.1, levels:2, style:'interwar', roofShape:'hipped', riseM:2.13, roofColour:'#a64946',
            unmeasuredRoof:true, note:'Plevnei 198–200, two pale levels and a red metal hip. Mapillary 174139671282587.' },
        w784590439: { h:5.35, levels:1, style:'eclectic', roof:'flat', roofColour:'#857d70',
            unmeasuredRoof:true, note:'Former telephone exchange. One tall row below the stepped parapet. Mapillary 323655069158564.' },
        w529355536: { h:15.2, levels:4, style:'plain', roofShape:'gabled', riseM:2.85, roofColour:'#8a979d',
            unmeasuredRoof:true, note:'Flour silo, three stacked bays and a vent tier above the loading platform. Mapillary 305968370905810 and 504593970725681.' },
        w529355542: { h:8.35, levels:1, style:'plain', roofShape:'hipped', riseM:2.34, roofColour:'#96a1a4',
            unmeasuredRoof:true, note:'Manutanța, parallel hipped wing. Upper wall between the foreground roof and silo eaves. The interior level count is unknown.' },
        w529355522: { h:5.95, levels:1, style:'plain', roofShape:'hipped', riseM:1.34, roofColour:'#816051',
            unmeasuredRoof:true, note:'Plevnei 143, low street return. Keep the taller two-storey ochre wing at 143A separate. Mapillary 643533862057794.' },
        w399596702: { h:11.45, levels:2, style:'eclectic', roofShape:'hipped', riseM:3.15, roofColour:'#81543f',
            unmeasuredRoof:true, note:'Plevnei 143A, two rows and a tall tiled hip pierced by chimneys. Mapillary 249233986981887 and 1283126462463352.' },
        w277295266: {
            underground: { version: 15, building: 'train_station', name: 'Politehnica', location: 'underground', layer: '-1' },
            note: 'Metrorex Politehnica. OSM way 277295266 v15 maps the underground station. Street entrances have separate POIs.',
        },
        w1523961376: {
            h: 44, levels: 11, style: 'glass', sourceType: 'permit',
            note: 'The ARC at Șoseaua Orhideelor 27–29. Ground and ten occupied upper floors, including two set back. Height excludes the partial plant floor.',
        },
    },
};
