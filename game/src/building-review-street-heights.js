// Street elevations in research/bucharest-street-heights.md. Levels refer
// to full rows on the main wall. Dormers live within the total roof height.
// Keep the two Floreasca packs and the Old Town visit on the same estimates.
function profile(levels, h, style, roofShape='flat', riseM=0, roofColour) {
    return {
        levels, h, style, sourceType:'street', unmeasuredRoof:true,
        note:'Property INDEX street review. See research/bucharest-street-heights.md by OSM ID.',
        ...(riseM ? { roofShape, riseM } : { roof:'flat' }),
        ...(roofColour ? { roofColour } : {}),
    };
}

export const OLD_TOWN_STREET_HEIGHTS = {
    w452227438: { ...profile(1,3.2,'eclectic'), shopfront:false, note:'Slănic 11 guardhouse, Mapillary 133786828783775' },
    w174965587: { ...profile(1,3.6,'eclectic'), shopfront:false, note:'Slănic 11 utility house, Mapillary 1343581999370409' },
    w658281422: profile(2, 7, 'eclectic'),
    w1078908511: profile(8, 27.8, 'glass'),
    w1071303637: profile(3, 10.8, 'interwar'),
    w1071303638: profile(2, 8.9, 'eclectic', 'hipped', 1.2),
    w1078908507: { ...profile(1, 6.4, 'eclectic', 'hipped', 1.15), openNormal:[.41,-.91] },
    w1071303644: { ...profile(1, 6.2, 'eclectic', 'hipped', 1.1), openNormal:[-.41,.91] },
    w1078908499: profile(2, 8.9, 'eclectic'),
    w658180895: profile(5, 17.6, 'interwar'),
    w1069685026: profile(2, 8.6, 'eclectic'),
};

const unirii = {
    w1480407691: { ...profile(2,10.2,'eclectic','hipped',1.6,'#805449'), shopfront:false, note:'Călărașilor 106, one street window under wide eaves and a higher rear room. Two views by Nicubunu on Commons.' },
    w1480407692: { ...profile(1,6.6,'eclectic','hipped',1.1,'#805449'), shopfront:false, note:'Călărașilor 108, two unequal tall arched windows, same eaves as 106. Nicubunu on Commons.' },
    // Calea Călărașilor. See research/calarasi107.md for the garage and the rear house.
    w1464553528: { ...profile(2,11.9,'eclectic','hipped',1.3,'#934738'), shopfront:false, note:'No. 107, tall upper rooms and basement grilles below the ochre front, Nicubunu on Commons.' },
    w1464553529: { ...profile(1,4.7,'house','skillion',1.75,'#56413e'), shopfront:false, note:'Low garage with a west-high roof at 109, Nicubunu on Commons.' },
    w245117723: { ...profile(2,10.8,'eclectic','mansard',2.1,'#b3b7b9'), shopfront:false, note:'No. 109, pale house behind garage and four dormers, Nicubunu on Commons.' },
    // Calea Șerban Vodă. Street evidence, estimated rises and the split at 39 are in research/serban-voda.md.
    w772667104: { ...profile(9,26.4,'interwar'), shopfront:false, note:'No. 39, nine street levels and a lower court wing. HotNews, March 2022.' },
    w295281366: { ...profile(3,10.7,'eclectic'), shopfront:false, note:'No. 35, raised old front, glass strip and projecting upper box. Mapillary and HotNews.' },
    w772667111: { ...profile(1,6.5,'eclectic','hipped',2,'#696860'), shopfront:false, note:'No. 33, Casă de târgoveț, four tall street openings over a cellar. Mapillary and Commons.' },
    w1111615339: profile(2, 8.1, 'eclectic'),
    w245117656: profile(1, 5.4, 'eclectic', 'hipped', 1.35),
    w541428917: profile(1, 6.4, 'eclectic', 'hipped', 1.1),
    w162570176: profile(2, 9.2, 'eclectic'),
    w263312825: { ...profile(1, 5.8, 'eclectic'), openNormal:[.16,-.99] },
    w187032307: profile(1, 5.8, 'eclectic', 'hipped', 1.1),
    w187032296: profile(2, 9.5, 'eclectic', 'hipped', 1.4),
    w541428915: profile(1, 6.2, 'eclectic', 'hipped', 1.2),
    w1528258762: profile(1, 5.3, 'eclectic'),
};

const grozavesti = {
    w678815531: profile(2, 9.2, 'eclectic', 'hipped', 1.2),
    w539570246: profile(2, 8.2, 'interwar', 'hipped', 1.3),
    w539570305: profile(1, 4.6, 'eclectic', 'hipped', 0.8),
    w539570306: profile(1, 4.7, 'interwar', 'skillion', 1.1),
    w539570276: profile(1, 4.5, 'interwar', 'hipped', 0.8),
};

const romana = {
    w659661212: { ...profile(1, 5.1, 'eclectic'), openNormal:[1,-.09] },
    w206361382: profile(2, 10.8, 'eclectic', 'hipped', 2.8, '#a64938'),
    w437256702: profile(2, 12.8, 'eclectic', 'mansard', 3.2, '#716d69'),
    w387466251: profile(2, 11.3, 'eclectic', 'hipped', 1.7),
    w459102581: profile(6, 19.5, 'interwar'),
    w1449312971: profile(4, 14.7, 'interwar'),
    w206361381: profile(5, 19.2, 'interwar', 'gabled', 2.6),
    w245083679: profile(1, 5.8, 'eclectic', 'hipped', 1.1),
    w1449310950: profile(1, 5.4, 'interwar'),
    w245083620: profile(1, 5.8, 'eclectic', 'hipped', 1.1),
    w1441704684: profile(2, 14.4, 'eclectic', 'mansard', 4.4, '#b95043'),
    w583612423: profile(3, 11.8, 'interwar'),
    w78829958: profile(3, 11.9, 'interwar'),
    w1526338350: profile(2, 10.3, 'eclectic', 'mansard', 2.2, '#8e5645'),
    w206360977: profile(1, 5.9, 'eclectic', 'hipped', 1.1),
    w245083671: profile(1, 4.9, 'interwar', 'hipped', 1.05),
    w245083707: profile(1, 6.1, 'eclectic', 'hipped', 1.15),
    w583614923: profile(1, 8.7, 'eclectic', 'mansard', 3.1, '#595969'),
    w583614922: profile(1, 5.9, 'eclectic', 'hipped', 1.05),
};

const floreasca = {
    w159308369: profile(4, 13.2, 'interwar', 'hipped', 1.25, '#666c70'),
    w1189550035: profile(2, 8.2, 'interwar', 'hipped', 1.3),
    w1068718922: profile(1, 6.5, 'interwar', 'hipped', 2.4, '#994b36'),
    w1441700117: profile(1, 6.6, 'interwar', 'hipped', 2.35, '#964a37'),
    w1068718927: profile(4, 13.5, 'interwar'),
    w1441704037: profile(1, 4.9, 'interwar'),
    w1504303038: profile(4, 14, 'interwar'),
    w1189550049: profile(3, 11.2, 'interwar', 'hipped', 2),
    w1068718943: profile(2, 6.7, 'interwar'),
    w1504303037: profile(4, 13.6, 'interwar'),
    w203630315: profile(4, 13.8, 'interwar'),
    w230529752: profile(7, 23.5, 'interwar'),
    w1441700118: profile(1, 5.2, 'interwar', 'hipped', 1.7, '#9f5745'),
    w1449310897: profile(2, 7.4, 'interwar', 'hipped', 1.1),
    w533350849: profile(2, 9.6, 'interwar', 'mansard', 2.7, '#964747'),
    w1068718928: profile(1, 6.3, 'eclectic', 'hipped', 2.1, '#995a49'),
    w472154321: profile(3, 12.8, 'eclectic', 'mansard', 2.7, '#825450'),
};

const shared = {
    w245531551: profile(3, 10.7, 'interwar', 'gabled', 1.4, '#b45939'),
    w183889459: profile(3, 10.4, 'interwar'),
    w183889458: profile(2, 8.8, 'interwar', 'hipped', 1.85),
    w183889447: profile(2, 8.7, 'interwar'),
    w373440280: profile(3, 10.4, 'interwar'),
    w1449310955: profile(3, 11.4, 'interwar'),
    w1100942501: profile(1, 6.5, 'interwar', 'hipped', 2.5, '#9e4b37'),
    w373440323: profile(1, 6.6, 'eclectic', 'hipped', 1.25),
    w245531552: profile(2, 7.1, 'interwar'),
    w1449310907: profile(2, 8.3, 'interwar'),
    w1449310906: profile(3, 10.8, 'interwar'),
    w1449310951: profile(2, 11.6, 'eclectic', 'mansard', 3.5),
    w1463866301: profile(1, 5.1, 'eclectic', 'hipped', 1.1),
    w183889420: profile(2, 9.1, 'interwar', 'hipped', 1.45, '#805346'),
};

export const STREET_HEIGHTS = {
    'bucharest-unirii': { ...unirii, ...OLD_TOWN_STREET_HEIGHTS },
    'bucharest-grozavesti': grozavesti,
    'bucharest-romana': { ...romana, ...shared },
    'bucharest-floreasca': { ...floreasca, ...shared },
};
