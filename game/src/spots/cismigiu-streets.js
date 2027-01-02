const cobalcescu=[[-304.3,-5],[-314.4,7.3],[-301.4,17.9],[-297.5,13.2],[-302.8,9],[-303.2,3.6],[-299.4,-1]];
const haret=[[-158.5,-428.6],[-149.3,-408.9],[-138.9,-413.7],[-148.1,-433.4]];
function rearCourt(b,ring) {
    return b.backdrop && !b.shop && !b.amenity && !b.name && !b.mat && !b.c && !b.holes?.length &&
        !b.estimatedRoof && b.estimatedLevels==null && !b.roof && !b.roofTags && b.roofH==null &&
        b.poly?.length===ring.length && ring.every(([x,z],i)=>b.poly[i]?.[0]===x && b.poly[i]?.[1]===z);
}

// ARCEN entries with no measured OSM height or floor count in the park.
// See research/cismigiu-streets.md for the addresses and floor conventions.
export const EFORIE_STREETS = {
    // ARCEN 2611 spans three ways. The final floor is recessed.
    w167231771: { h: 21, floors: 9, roofShape: 'hipped' },
    w167231777: { h: 21, floors: 9, roofShape: 'hipped' },
    w167231748: { h: 21, floors: 9, roofShape: 'hipped' },
    w1002317385: { k: 'apartments', h: 8, floors: 2, roofShape: 'hipped' }, // 8422
    w167231752: { h: 22, floors: 8, roofShape: 'hipped', office: true }, // 11080
    w1151081665: { k: 'apartments', h: 14, floors: 3, roofShape: 'hipped' }, // 2588
    w167231774: { h: 25, floors: 8, roofShape: 'hipped' }, // 2609
};

export const CISMIGIU_STREETS = {
    ...EFORIE_STREETS,
    w359182229: { k: 'apartments', h: 31, floors: 10, roofShape: 'flat' }, // 8481
    w1329316370: { k: 'apartments', h: 22, floors: 9, roofShape: 'flat' }, // 9666
    w179319632: { k: 'apartments', h: 19, floors: 7, roofShape: 'flat' }, // 9405
    w236194032: { k: 'apartments', h: 16, floors: 5, roofShape: 'hipped' }, // 8511
    w179319657: { k: 'apartments', h: 16, floors: 5, roofShape: 'hipped' }, // 8512
    w1453040670: { h: 12, floors: 4, roofShape: 'hipped', home: true }, // 9493
    w1453040669: { h: 19, floors: 7, roofShape: 'flat', home: true }, // 9502
    w267947583: { h: 9, floors: 2, roofShape: 'hipped', home: true }, // 12435
    w179319646: { k: 'apartments', h: 10, floors: 2, roofShape: 'hipped' }, // 8516
    w179319674: { k: 'apartments', h: 10, floors: 2, roofShape: 'hipped' }, // 8515
    w170814774: { h: 7, floors: 2, roofShape: 'hipped' }, // 10729
    w1478732472: { h: 11, floors: 3, roofShape: 'hipped', home: true }, // 12436
    w179319639: { k: 'apartments', h: 7, floors: 2, roofShape: 'hipped' }, // 9404
    w1453040671: { h: 12, floors: 4, roofShape: 'hipped', home: true }, // 9492
    w699948449: { k: 'government', h: 9, floors: 2, roofShape: 'hipped' }, // 10770
    w39249526: { h: 13, floors: 4, roofShape: 'hipped', home: true }, // 10285
    w39249533: { h: 16, floors: 5, roofShape: 'hipped' }, // 10286
    w163639755: { h: 21, floors: 7, roofShape: 'flat' }, // 10848
    w168740308: { h: 12, floors: 3, roofShape: 'hipped', home: true }, // 21042
    w228430112: { k: 'apartments', h: 20, floors: 6, roofShape: 'hipped' }, // 6271
    w232502253: { k: 'apartments', h: 6, floors: 1, roofShape: 'hipped' }, // 7401
    w174990102: { k: 'apartments', h: 11, floors: 2, roofShape: 'hipped' }, // 8438
    w39340464: { h: 10, floors: 3, roofShape: 'hipped', home: true }, // 2457
    w163639739: { h: 7, floors: 2, roofShape: 'hipped' }, // 2542
    w39258621: { h: 10, floors: 3, roofShape: 'hipped', home: true }, // 10420
    w236193983: { k: 'apartments', h: 25, floors: 8, roofShape: 'hipped' }, // 8490
    w705081769: { h: 4, floors: 1, roofShape: 'hipped' }, // 7412
    w169867030: { h: 13, floors: 4, roofShape: 'hipped', office: true }, // 2539
    w753761836: { h: 6, floors: 2, roofShape: 'hipped' }, // 8878
    w39258607: { h: 15, floors: 5, roofShape: 'hipped', home: true }, // 10407
    w1488954011: { h: 11, floors: 3, roofShape: 'hipped', home: true }, // 10404
    w39258611: { h: 11, floors: 3, roofShape: 'hipped', home: true }, // 10405
    w39258606: { h: 8, floors: 2, roofShape: 'hipped', home: true }, // 10406
    w39258604: { h: 16, floors: 5, roofShape: 'hipped', home: true }, // 10411
    w39258610: { h: 7, floors: 2, roofShape: 'hipped' }, // 10408
    w1488954009: { h: 8, floors: 2, roofShape: 'hipped', home: true }, // 10394
    w39340325: { h: 5, floors: 1, roofShape: 'hipped' }, // 10142
    w313527212: { h: 16, floors: 4, roofShape: 'flat', office: true }, // 10166
    w39253030: { h: 13, floors: 4, roofShape: 'flat', home: true }, // 10203
    w39253034: { h: 16, floors: 5, roofShape: 'hipped', home: true }, // 10200
    w1488953744: { h: 7, floors: 2, roofShape: 'hipped' }, // 20924
    w232501970: { k: 'apartments', h: 25, floors: 8, roofShape: 'hipped' }, // 8510
    w236194064: { k: 'apartments', h: 28, floors: 9, roofShape: 'hipped' }, // 8484
    w170814763: { h: 10, floors: 3, roofShape: 'flat', home: true }, // 2535
    w674730676: { h: 6, floors: 2, roofShape: 'hipped' }, // 10772
    w170814760: { h: 6, floors: 2, roofShape: 'hipped' }, // 10714
    w163639762: { h: 15, floors: 6, roofShape: 'flat', home: true }, // 2627
    w186600912: { h: 5, floors: 1, roofShape: 'hipped' }, // 20845
    w267947594: { h: 10, floors: 2, roofShape: 'hipped', home: true }, // 10705
    w699948451: { k: 'apartments', h: 7, floors: 2, roofShape: 'hipped' }, // 10730
    w1476773340: { h: 4, floors: 1, roofShape: 'hipped' }, // 7122
    w247329313: { h: 7, floors: 2, roofShape: 'hipped' }, // 21177
    w551584062: { h: 4, floors: 1, roofShape: 'hipped' }, // 20851
    w39258622: { h: 6, floors: 2, roofShape: 'hipped' }, // 10421
    w692628998: { h: 7, floors: 2, roofShape: 'hipped' }, // 10199
    w236194000: { k: 'apartments', h: 9, floors: 3, roofShape: 'hipped' }, // 10356
    w247329277: { h: 6, floors: 2, roofShape: 'hipped' }, // 21046
    w1167509720: { h: 4, floors: 1, roofShape: 'hipped' }, // 10427
    w247329307: { h: 10, floors: 3, roofShape: 'hipped', home: true }, // 21023
    w247329292: { h: 13, floors: 4, roofShape: 'hipped', home: true }, // 21024
    w247329283: { h: 6, floors: 1, roofShape: 'hipped', home: true }, // 21021
    w1478732847: { h: 6, floors: 2, roofShape: 'hipped' }, // 10169
    w465801006: { h: 6, floors: 2, roofShape: 'hipped' }, // 7121
    // ARCEN 12467 and 21482 label the parcels. Match the rear outlines
    // separately from the gate houses. See research/cismigiu-rear.md.
    w1478732470: { h:7, floors:1, roofShape:'hipped', roofColour:'#9c5746', home:true,
        matches:b=>rearCourt(b, cobalcescu) },
    w678558193: { h:7, floors:2, roofShape:'hipped', roofColour:'#985b44',
        matches:b=>rearCourt(b, haret) },
};
