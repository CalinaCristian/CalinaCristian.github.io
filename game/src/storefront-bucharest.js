// Approximate sign tones from chain and property photos. OSM identifies the shop,
// not its paint. Each ID is one example from the district pack or its matching
// game/research/businesses-bucharest-*.json. A chain can have several shopfits.
// Supply only colours so reviewBrands keeps the pack's lettering unchanged.
const luca = [['#202021', '#FFCE27', '#FFCE27'],
    'LUCA, yellow lettering on dark fascia, Cocor photo in https://lucatraditie.ro/locatii'];
const help = [['#D7540C', '#FFFFFF', '#00A65D'],
    'Help Net, orange fascia and green cross at Supernova Lujerului https://www.supernova-lujerului.ro/magazin/help-net/'];
const max = [['#008443', '#FFFFFF', '#E30613'],
    'Dr. Max, green fascia with white lettering at Galeriile Titan https://www.galeriiletitan.ro/magazin/drmax'];
const froo = [['#004A36', '#9FE342', '#9FE342'],
    'Froo, dark and light green sign treatment, Greenfield Plaza https://www.impactsa.ro/press-release/greenfield-plaza-completes-its-commercial-space-offer-by-opening-a-froo-store'];
const fornetti = [['#242325', '#FF8B2A', '#FF8B2A'],
    'Fornetti, orange on dark kiosk variant https://www.profit.ro/povesti-cu-profit/retail/fornetti-romania-afaceri-in-scadere-datorii-in-crestere-si-presiuni-pe-profit-foto-22116399 and https://www.fornetti.ro/en/about-us/history-of-the-company'];
const dona = [['#1B9AA0', '#FFFFFF', '#FFFFFF'],
    'Dona, teal and white as on the reviewed Floreasca shop and https://www.businessmagazin.ro/actualitate/farmacia-dona-investitie-de-1-mil-euro-intr-un-program-de-training-23053785'];

// add allows a missing palette for an existing POI. It does not create a shop.
function sign([colours, photo], osm) {
    return { colours, add: true, evidence: `OSM ${osm}. ${photo}` };
}

export const BUCHAREST_SIGNS = {
    'bucharest-romana': {
        'help net': sign(help, 'node/11172363183'),
        'dr. max': sign(max, 'node/11361456713'),
        'farmacia dona': sign(dona, 'node/2637716251'),
        luca: sign(luca, 'node/9726046117'),
        froo: sign(froo, 'node/10951615127'),
        fornetti: sign(fornetti, 'node/8513025042'),
    },
    'bucharest-grozavesti': {
        'help net': sign(help, 'node/12319355969'),
        luca: sign(luca, 'node/5431039851'),
        froo: sign(froo, 'node/5431041179'),
    },
    'bucharest-floreasca': {
        'help net': sign(help, 'node/2637394284'),
        'dr. max': sign(max, 'node/4564413803'),
        luca: sign(luca, 'node/13427923360'),
        fornetti: sign(fornetti, 'node/12284960249'),
    },
    'bucharest-unirii': {
        'help net': sign(help, 'node/6228250431'),
        'dr. max': sign(max, 'node/6939657700'),
        'farmacia dona': sign(dona, 'node/10539907931'),
        luca: sign(luca, 'node/4073525677'),
        froo: sign(froo, 'node/7106580120'),
        fornetti: sign(fornetti, 'node/9159258049'),
    },
    'bucharest-pipera': {
        'help net': sign(help, 'node/2637716318'),
        'dr. max': sign(max, 'node/408137777'),
        luca: sign(luca, 'node/6435803578'),
        froo: sign(froo, 'node/13017327490'),
        fornetti: sign(fornetti, 'node/10113539352'),
    },
    'bucharest-otopeni': {
        fornetti: sign(fornetti, 'way/1360360981'),
    },
};
