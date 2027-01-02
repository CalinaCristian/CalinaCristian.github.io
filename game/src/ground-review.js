// ============================================================================
//  GROUND REVIEW — places where the street-level review found the ground paved although the aerial green raster
//  (data.green) marks grass cells there and OSM has no surface polygon (fidelity pass round 2, 2026-11-12).
//
//  A row is a ring (lat, lon) drawn round the open carriageway area of a square, between its outer kerbs. Inside it
//  the green raster's cells are not drawn; nothing else changes: OSM grass / park polygons, trees, roads and parking
//  areas inside the ring stay as the district data has them. Never used to remove a mapped green.
// ============================================================================

import { PEDESTRIAN_FRONTS } from './pedestrian-fronts.js';
import { PEDESTRIAN_PLAZAS } from './pedestrian-plazas.js';

// (Old Town, Unirii: panoramas at 44.430444, 26.102414 and 44.431796, 26.102087 show cobbled pedestrian streets wall to
// wall; the raster marked them as lawn) mapped OSM highway=pedestrian ways are paved: a band of this half-width round
// their centre line is kept free of raster grass. Mapped grass / park polygons are not affected.
const PEDESTRIAN_PAVED_HALF_M = 3.5;

// (r3-look-14, 2026-11-13) a mapped pedestrian plaza (highway=pedestrian|footway area=yes, area:highway, place=square;
// pedestrian-plazas.js, live OSM) is paved over its whole polygon: OSM's `surface` decides, and no surface tag counts as
// paved; only `surface=grass` keeps the raster's lawn. The 3.5 m band above covered only the plaza's outline, so the
// raster's green cells inside it stayed (Romană, Piața Revoluției). Mapped grass / park polygons inside are not affected.
const plazaPaved = (row) => row[1] !== 'grass';

const PAVED_REVIEW = {
    'bucharest-unirii': [
        { name: 'Moșilor 90–94', note: 'Paved thresholds along the shop windows and chamfer, ARCEN 3480, 3482 and 3484. Exclude the courtyards. See mosilor-corner.md.',
          ring: [[44.4336789,26.1074363],[44.4337987,26.1075298],[44.4338764,26.1075828],
            [44.4339885,26.1076741],[44.4339978,26.1077048],[44.4339875,26.1077483],
            [44.4338869,26.1079904],[44.4339101,26.1080085],[44.4340101,26.1077728],
            [44.4340255,26.1076988],[44.4340086,26.1076428],[44.4338922,26.1075488],
            [44.4338104,26.1074934],[44.4336852,26.1073983]] },
    ],
    'bucharest-grozavesti': [
        { name: 'Carol I · w80036986', note: 'School drive between the two yellow gates and the paved court, Mapillary 1192279057878099 and Wayback 64001. See grozavesti-carol.md.',
          ring: [[44.4411883,26.0604579],[44.4411883,26.0605461],[44.4411667,26.0608107],
            [44.4410992,26.0608107],[44.4411316,26.0604579]] },
        { name: 'Orhideea · w247015174', note: 'Hardstanding between the service room, loading bay and warehouse. Grozăvești aerial checks in grozavesti-orhideea-yard.md.',
          ring: [[44.4476925,26.0609302],[44.447727,26.0610965],[44.447771,26.0612467],
            [44.4478304,26.0611984],[44.4479147,26.0612065],[44.4479721,26.0614505],
            [44.4479166,26.0615686],[44.447794,26.0614747],[44.4475796,26.0615578],
            [44.4474723,26.0610884],[44.4475355,26.0610697],[44.4476255,26.0609463]] },
        // The current kerblines are estimates. Keep only the narrow strips up to the mapped front edges.
        { name: 'Bogdan Vodă · w539570247', note: 'Paved footway beside the glass blocks in Doamna Despina 12–14, images 7 and 8, Property INDEX. Keep the tree.',
          ring: [[44.4457452,26.0687917],[44.4458457,26.0689124],[44.44586094,26.06888758],[44.44576044,26.06876688]] },
        { name: 'Bogdan Vodă · w1453379396', note: 'Paved strip along the parked cars in Casa Ioan Pascu, photo 11, Property INDEX.',
          ring: [[44.4461011,26.0686934],[44.4460523,26.0687798],[44.44603606,26.06876186],[44.44608486,26.06867546]] },
        { name: 'Doamna Despina · w539570277', note: 'Paved crossing at the steel doors. Property INDEX, Doamna Despina 8 and adjoining 6.',
          ring: [[44.4455855,26.0685655],[44.4456418,26.0686322],[44.44565692,26.06860724],[44.44560062,26.06854054]] },
        { name: 'Borneanu · w312139188', note: 'Paved court east of the Borneanu footway, Mapillary 507021157390932 and Wayback 12718. Excludes the island. See grozavesti-cezarescu.md.',
          ring: [[44.4427215,26.0586181],[44.4427483,26.0587469],[44.4427196,26.0588193],
            [44.4425396,26.0589266],[44.442486,26.0588568],[44.4424936,26.058704],
            [44.4425741,26.0586315],[44.4426468,26.058594],[44.4426966,26.0585645]] },
    ],
    'bucharest-romana': [
        { name: 'Piața Victoriei', note: 'panorama at 44.452163, 26.085980: asphalt in every direction (carriageways and the car park), no lawn islands; the raster cells there are tree shade / markings',
          ring: [[44.453069, 26.084153], [44.453069, 26.086418], [44.452349, 26.086418], [44.452349, 26.086732], [44.451764, 26.086732], [44.451764, 26.084153]] },
    ],
};

// rings in world coordinates, in the shape the green raster's row mask takes ({ z0, z1, rings })
export function pavedReviewAreas(key, project) {
    const bands = [];
    for (const [id, ped, pts] of PEDESTRIAN_FRONTS[key] || []) {
        if (!ped) continue; const P = pts.map(([la, lo]) => { const q = project(la, lo); return [q.x, q.z]; });
        for (let i = 0; i + 1 < P.length; i++) {
            const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < .2) continue;
            const h = PEDESTRIAN_PAVED_HALF_M, ux = (bx - ax) / L * h, uz = (bz - az) / L * h, nx = -uz, nz = ux;
            const ring = [[ax - ux + nx, az - uz + nz], [bx + ux + nx, bz + uz + nz], [bx + ux - nx, bz + uz - nz], [ax - ux - nx, az - uz - nz]];
            bands.push({ kind: 'paved-pedestrian', sourceId: 'w' + id, rings: [ring], z0: Math.min(...ring.map(p => p[1])), z1: Math.max(...ring.map(p => p[1])) });
        }
    }
    for (const row of PEDESTRIAN_PLAZAS[key] || []) {
        if (!plazaPaved(row)) continue;
        const rings = row[4].map(r => r.map(([la, lo]) => { const q = project(la, lo); return [q.x, q.z]; })), zs = rings.flat().map(p => p[1]);
        bands.push({ kind: 'paved-plaza', sourceId: row[0], rings, z0: Math.min(...zs), z1: Math.max(...zs) });
    }
    return bands.concat((PAVED_REVIEW[key] || []).map(row => {
        const ring = row.ring.map(([lat, lon]) => { const q = project(lat, lon); return [q.x, q.z]; });
        return { kind: 'paved-review', name: row.name, rings: [ring], z0: Math.min(...ring.map(p => p[1])), z1: Math.max(...ring.map(p => p[1])) };
    }));
}
