// These footprints occur in both driving packs. See research/floreasca-south.md
// and research/floreasca-albac.md for photographs and dimension estimates.
const rows = {
    w373440268: { h: 20.8, levels: 6, style: 'interwar', roof: 'flat', shopfront: false,
        sourceType: 'listing', unmeasuredRoof: true, note: 'ACTIV Albac 11. Office with a ground floor and five upper levels, including a pale attic band.' },
    w373440238: { h: 15, levels: 4, style: 'interwar', roofShape: 'hipped', riseM: 2.4, roofColour: '#ac7258', shopfront: false,
        sourceType: 'street', unmeasuredRoof: true, note: 'Four garage doors, one plain storey then two tiers of balconies. Mapillary 579060509753779 and ACTIV Albac 11 photo 1.' },
    w1441700094: { h: 11.7, levels: 3, style: 'interwar', shopfront: false,
        sourceType: 'street', unmeasuredRoof: true, note: 'Barred ground floor and two upper window rows at the bend. Mapillary 1069436373798999. Retain estimated roof.' },
    w472154352: { h: 15, levels: 4, style: 'interwar', roofShape: 'hipped', riseM: 2.2, roofColour: '#805e4c', shopfront: false,
        sourceType: 'oblique', unmeasuredRoof: true, note: 'Four apparent tiers on the light east wall of the L-shaped block. Esri World Imagery Wayback 42663, tile 19/189716/300154.' },
    w669019900: { h: 14.3, levels: 4, style: 'glass', roof: 'flat', shopfront: false,
        sourceType: 'street', unmeasuredRoof: true, note: 'Calea Floreasca 30. Three blue glazed bands above a glazed entrance. Mapillary 943621506483367.' },
    w547626902: { h: 11.4, levels: 3, style: 'interwar', roof: 'flat', shopfront: false,
        sourceType: 'street', unmeasuredRoof: true, note: 'Calea Floreasca 28. Raised ground floor plus two balconies. Mapillary 763320757881972.' },
    w1100942491: { h: 6.2, levels: 2, style: 'house', roof: 'flat', shopfront: false,
        sourceType: 'street', unmeasuredRoof: true, note: 'Between LIAL and Genin. One street opening. Small high windows on return. Mapillary 518711219284943 and 505145243952828.' },
};

export const FLOREASCA_SOUTH_REVIEW = {
    'bucharest-floreasca': rows,
    'bucharest-romana': rows,
};
