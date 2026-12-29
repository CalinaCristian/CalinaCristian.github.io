// Finishes of mapped buildings, keyed by the same OSM identities as game/research/bucharest-<district>.json.
// Type and storeys are checks on identity, never corrections. A finish is an estimated colour and arrangement
// of trim, not an observation about a hidden face. Each one uses existing bays, storeys and atlas openings.
// No photographed pixels, address inference, extra geometry, window rows, shops or signage.
const low = (colour) => ({ type: 'apartments', levels: 4, colour, tile: 8, finish: 1 });
const dorm = (finish) => ({ type: 'dormitory', levels: 6, colour: '#e8c575', tile: 11, finish });
const civic = (colour) => ({ type: 'apartments', levels: 10, colour, tile: 2, finish: 5 });

export const BUCHAREST_FACADES = {
    // Low-rise ensemble on Calea Floreasca and the composer streets. The archive is a type reference (P+4),
    // the matched P+3 blocks retain their own four levels. Pale rendered walls and simple openings.
    // Keep each dossier's own plaster estimate. The Glinka pair shows changes over time. Neither reference
    // establishes the present enclosure, colour or exact window layout of any particular flat.
    // https://arhiva.uniuneaarhitectilor.ro/a-3197/ansamblul-de-locuinte-p4-cartier-floreasca-vedere-exterioara
    // https://www.costingheorghe.ro/thenow/cartierul-floreasca-str-m-i-glinka-bucuresti/
    floreasca: {
        w39348410: low('#cfc8b8'), w39348408: low('#e8e1d3'), // Calea Floreasca
        w39243562: low('#dad3c4'), w39348469: low('#dad3c4'), w39348420: low('#e8e1d3'), // Rahmaninov
        w39348921: low('#e8e1d3'), w245363382: low('#e8e1d3'), w159304999: low('#dad3c4'), w39348943: low('#dad3c4'), // Glinka
        w39348474: low('#e8e1d3'), w39348370: low('#dad3c4'), w39348365: low('#cfc8b8'), // Ceaikovski
        w39348928: low('#dad3c4'), w144177995: low('#cfc8b8'), w144177993: low('#e8e1d3'), w39348950: low('#cfc8b8'), // Bach, Chopin, Mozart
    },
    // Regie campus plan: https://www.international.upb.ro/on-campus/accommodation
    // The P25 and P26 photographs show ochre piers between red panels. P27 has a broader red field.
    // The colours, panel dimensions and repetition on unseen faces are approximations. These photos
    // do not date the current paint or support applying this finish to P24 or the riverside halls.
    grozavesti: {
        w153452104: dorm(2), // P25 https://wikimapia.org/61848/ro/P25
        w153452097: dorm(2), // P26 https://wikimapia.org/61851/ro/P26
        w153452089: dorm(3), // P27 https://wikimapia.org/61852/ro/P27
    },
    // Magheru 20. Narrow upright openings, fine piers, recessed panels under windows and pale stone-coloured render.
    // https://nottara.ro/contact/ and https://www.propertyindex.ro/residential/gheorghe-magheru-20
    romana: { w162494314: { type: 'apartments', levels: 7, colour: '#ded4bf', tile: 1, finish: 4 } },
    // A1–A3 and B2–B4 of the civic centre. The Unirii dossier describes cream and ochre walls with strong bands,
    // projecting cornices and dark joinery. Palette and trim spacing are district-level approximations.
    // Nearby balcony rows vary, so no particular unit is identified as glazed or enclosed here.
    // https://www.imopedia.ro/stiri-imobiliare/cartierul-unirea-construit-pentru-elita-comunista-folosit-de-elita-moderna-16508
    // https://www.anuntul.ro/anunt-vanzare-apartament-4-camere-unirii-bulevard-tribunal-kywx9G
    unirii: {
        w159238493: civic('#c9b99a'), w159238490: civic('#d2c4a6'), w246137437: civic('#c9b99a'),
        w177479738: civic('#d2c4a6'), w177479739: civic('#cbbfa6'), w177479736: civic('#d8cdb5'), w177480227: civic('#cbbfa6'),
    },
};

export function bucharestFacade(district, id, b, tags) {
    const row = BUCHAREST_FACADES[district]?.[id];
    if (!row || row.type !== b.type || row.levels !== b.levels || b.cv || b.sourceColour || b.reviewedColour ||
        b.material || b.reviewedHeight || b.spec?.flags & 4) return null;
    // A future pack may supply more source facts than today's. Do not apply a photographic estimate over them.
    if (tags && (tags['building:material'] || tags['building:colour'] || tags['building:color'] ||
        tags['building:facade'] || tags['facade:material'] || tags['facade:colour'] || tags['facade:color'])) return null;
    return row;
}

// Linear multipliers over the selected plaster colour. Reuse the atlas coordinate system so the reveals and
// windows remain in their actual places. An edge falls away before it is too fine to sample cleanly.
export const BUCHAREST_WALL_GLSL = /* glsl */`
vec3 bucharestFinish(vec3 c, float finish, vec2 cell, vec2 fw) {
    // Floreasca uses plain render and the regular window sill. No extra floor bands.
    if (finish == 1.0) return c;
    float nearDetail = 1.0 - smoothstep(0.045, 0.13, max(fw.x, fw.y));
    vec2 edge = abs(fract(cell + 0.5) - 0.5);
    if (finish == 2.0 || finish == 3.0) {
        // P25–26 have ochre piers continuing past the slab and red infill between rows of windows.
        // On P27 red continues across the piers. Retain an ochre margin at each window.
        bool broad = finish == 3.0;
        float strip = broad ? 0.25 : 0.18;
        float red = 1.0 - smoothstep(strip - fw.y, strip + fw.y, edge.y);
        float pier = 1.0 - smoothstep(0.14 - fw.x, 0.14 + fw.x, edge.x);
        float weight = broad ? max(red, pier) : red * (1.0 - pier);
        weight = mix(broad ? 0.80 : 0.34, weight, 1.0 - smoothstep(0.14, 0.45, max(fw.x, fw.y)));
        return c * mix(vec3(1.0), vec3(0.62, 0.18, 0.26), weight);
    }
    if (nearDetail <= 0.0) return c;
    // Magheru and Unirii: shadow beside a pilaster and light on its front. The theatre block's narrower
    // panels extend between windows. The boulevard fronts carry a stronger belt course at each slab.
    float width = finish == 4.0 ? 0.095 : 0.069;
    float pier = 1.0 - smoothstep(width - fw.x, width + fw.x, edge.x);
    float reveal = 1.0 - smoothstep(0.012, 0.029 + fw.x, abs(edge.x - width));
    float belt = fdJoint(cell.y, finish == 4.0 ? 0.017 : 0.038, fw.y, 0.53);
    float panel = smoothstep(0.25, 0.30, edge.x) * (1.0 - smoothstep(0.09, 0.14, edge.y));
    float tone = 0.15 * pier - 0.19 * reveal - 0.28 * belt - (finish == 4.0 ? 0.15 : 0.067) * panel;
    return c * (1.0 + tone * nearDetail);
}`;
