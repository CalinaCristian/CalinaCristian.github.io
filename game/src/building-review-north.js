// Source matches and limits of each observation: game/research/building-review-north.md.
// A shared finish covers only the listed OSM buildings of that project.
// All colours are approximate wall tones. Keep tagged dimensions, materials,
// ground-floor tenants and the individual building's roof and openings.
const ensemble = (ids, colour, note) => Object.fromEntries(ids.map(id => [id, { colour, note }]));

export const NORTH_REVIEW = {
    'bucharest-floreasca': {
        w245407585: { style:'glass', colour:'#C8C8C4', note:'Nusco Floreasca II, Calea Floreasca 141–143. Silver aluminium panels and glazing above the shops.' },
        w872211888: { colour:'#6F8A94', note:'One Tower office, Calea Floreasca. Blue-grey curtain wall, separate from the nearby residential towers.' },
        ...ensemble(['w872211891','w872211890','w872211889'], '#737F85',
            'One Mircea Eliade, T1–T3. Dark grey frames and recessed glazing with projecting terrace edges. Retain residential bays.'),
        w1110058209: { colour:'#758993', note:'One Verdi Park, Barbu Văcărescu 164. Corp A, reflective grey-blue office glazing.' },
        w1110058208: { colour:'#B4B2AE', note:'One Verdi Park, Barbu Văcărescu 164. Corp B, pale balcony edges against darker glazing.' },
        w28240283: { style:'interwar', colour:'#E5AD78', note:'Școala Gimnazială Maria Rosetti, Garibaldi 3. Apricot render, regular pale-framed classrooms. Separate school from C.A. Rosetti.' },
        w39348402: { style:'interwar', colour:'#E4D6C3', note:'Hotel Johann Strauss at number 1. Warm pale frontage, horizontal window bands. The mapped height remains unchanged.' },
        w38238761: { colour:'#78929C', note:'Eliade Tower, Bd. Mircea Eliade 18. Reflective blue-grey office glazing behind pale horizontal bands.' },
        w232855063: { colour:'#7D939A', note:'Euro Tower. Silvery blue reflective facade and dark mullions.' },
    },
    'bucharest-pipera': {
        ...ensemble(['w1132411170','w1132411169','w1132411168','w1132411167','w938553614','w938553613',
            'w938553612','w938553611','w938553616','w938553617','w938553618','w938553619','w938553620'], '#E6E4DE',
            'Belvedere Residences, Fabrica de Glucoză 6–8. Blocks 1–13, light wall planes and dark recessed balconies.'),
        ...ensemble(['w938553607','w764534291','w938553608','w938553609'], '#D4D4D1',
            'Belvedere Residences, Fabrica de Glucoză 6–8. G8–G11 low frontage between towers, pale walls above shop openings.'),
        ...ensemble(['w1298623465','w1102707756','w1298623466','w1102707754','w1298623467','w1102707757',
            'w1298623468','w1102707755'], '#DBD9D2',
            'Nusco City I, Șos. Pipera 48A, blocks A–H. Light warm-grey walls behind glazed balcony rails. Retain mapped plaster.'),
        ...ensemble(['w865406553','w865406552','w865406551','w865406550'], '#DADCDD',
            'Cloud 9 Residence, Șos. Pipera 61. Blocks 1–4, white and charcoal cladding, neutral glazing.'),
        ...ensemble(['w1289605669','w1289605668'], '#C9C5BE',
            'One Floreasca Towers at Gara Herăstrău 2A, A and B. Warm pale frames around tall glazed openings, from the project design.'),
        ...ensemble(['w206551289','w206551697'], '#D8D5CC',
            'Upground residential pair B and C facing Fabrica de Glucoză. Light slab edges and darker bands of recessed balconies.'),
        ...ensemble(['w1289605665','w1289605666','w1289605667'], '#E4E4E0',
            'Aviației Tower II, Bd. Dimitrie Pompeiu 2E. White frames around dark terrace recesses on the three residential wings.'),
        ...ensemble(['w564191986','w725165285','w823202266'], '#69818B',
            'Globalworth Campus, Bd. Dimitrie Pompeiu 4–6. Three office buildings A–C with cool reflective glazing and horizontal bands.'),
        w766842568: { colour:'#667780', note:'Globalworth Square at Gara Herăstrău 6. Dark grey glass under the contrasting metal grid.' },
        w237911115: { colour:'#7794A1', note:'AFI Lakeview, Barbu Văcărescu 301–311. Blue-grey glass with pale horizontal bands.' },
    },
    'bucharest-otopeni': {
        w918040921: { style:'interwar', colour:'#B6B9BA', note:'Ibis Styles, Calea Bucureștilor 222. Grey hotel box with regular windows, no residential balconies.' },
        w756554173: { style:'interwar', colour:'#C9C4B9', note:'Hilton Garden Inn Bucharest Airport, Bd. Aeroportului 13. Warm light panels, dark repeated window bays.' },
        w336933042: { style:'interwar', colour:'#D3C2AB', note:'RIN Airport Hotel, Calea Bucureștilor 255A. Warm cream room wings surrounding the glazed entrance.' },
        w413830137: { style:'interwar', colour:'#E7DCBD', note:'Hotel Otopeni, Calea Bucureștilor 255. Low pale yellow hotel separate from RIN at 255A.' },
        w703060988: { style:'plain', colour:'#BDC1C3', note:'Allianz Țiriac Arena, Drumul Gării Odăii 7. Light metal-clad rink hall with a contrasting trim panel.' },
        w703960191: { style:'glass', colour:'#828789', note:'Țiriac Collection, Calea Bucureștilor 289. Glazed gallery entrance under grey panelling on the curved facade.' },
    },
};
