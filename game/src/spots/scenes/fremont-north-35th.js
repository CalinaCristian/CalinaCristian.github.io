// The 2018 outline at 926 predates demolition. The newer OSM way covers
// the south home only. See research/fremont-north-35th.md for the north home.
import { footprintCoverage } from '../../building-parts.js';
import { polyBox } from '../kit.js';
import { buildBuildings, COL } from '../osm.js';

const former = 'w234934554', south = 'w1267615566';
const oldRing = [[83.1,42.9],[85.2,34.8],[86.5,35.1],[87.2,32.6],[93.6,34.2],[92.2,39.6],
    [93.6,39.9],[92.3,44.9],[90.2,44.3],[89.5,47.1],[83.4,45.5],[84.1,43.1]];
const currentRing = [[86.854,33.255],[92.799,34.510],[90.658,44.881],[84.461,43.475]];
const garage = 'w234934639';
const garageRing = [[98.4,37.2],[99.5,31.4],[103.3,32.2],[102.2,37.9]];

function occupied(data, old, ring) {
    const box = polyBox(ring);
    for (const b of data.buildings) {
        if (b === old || !b.poly?.length) continue;
        const p = polyBox(b.poly);
        if (p.x1 < box.x0 || p.x0 > box.x1 || p.z1 < box.z0 || p.z0 > box.z1) continue;
        const { area, uncovered } = footprintCoverage(ring, [b.poly]);
        if (area - uncovered > .001) return true;
    }
    return false;
}

// At 930 the detached garage is gone in the 2025 county orthophoto.
// Accept only this exact snapshot and the runtime bounds memo.
export function north35Apron(data) {
    if (data.id !== 'fremont-troll') return;
    const old = data.buildings.find(b => b.id === garage);
    if (!old || !old.backdrop || old.k !== 'yes' ||
        Object.keys(old).some(k => !['id', 'poly', 'k', 'backdrop', '_bb'].includes(k)) ||
        JSON.stringify(old.poly) !== JSON.stringify(garageRing) || occupied(data, old, garageRing)) return;
    return old;
}

// Only retire this exact obsolete, untagged-height record. An updated OSM
// outline, a mapped replacement or a part on this site invalidates the review.
export function north35Home(data) {
    if (data.id !== 'fremont-troll') return;
    const old = data.buildings.find(b => b.id === former);
    if (!old || old.addr !== '926 North 35th Street' || old.k !== 'yes' || old.part || old.hasParts ||
        old.holes?.length || old.shop || old.amenity || old.h || old.lv || old.minH || old.minLv ||
        old.roof || old.roofTags || old.c || JSON.stringify(old.poly) !== JSON.stringify(oldRing)) return;
    if (!data.buildings.some(b => b.id === south && b.addr === old.addr && !b.part)) return;
    if (occupied(data, old, currentRing)) return;
    return { id: 'seattle-2023:1270261431', addr: '928 North 35th Street', k: 'house',
        poly: currentRing.map(p => [...p]), estimatedHeight: 8.55, estimatedRoof: 'flat', backdrop: true };
}

export function north35Backdrop(ctx, options) {
    const home = north35Home(ctx.data), apron = north35Apron(ctx.data);
    if (!home && !apron) return ctx.osmBackdrop(options);
    // The signed plan still owns the OSM rows. Retire only the obsolete
    // standalone volumes at emission and keep both maps consistent.
    const retired = ctx.retiredSourceIds ??= new Set();
    if (home) retired.add(former);
    if (apron) retired.add(garage);
    ctx.osmBackdrop(options);
    if (apron) ctx.painter.poly(apron.poly, COL.concreteRoad, 'slab');
    ctx.extras.mapBuildings = ctx.data.buildings.filter(b => b !== apron)
        .map(b => home && b.id === former ? home : b);
    if (!home) return;
    const building = buildBuildings({ buildings: [home] }, ctx.ground);
    building.group.name = 'fremont-928';
    ctx.add(building.group);
    ctx.colliders.push(...building.colliders);
    ctx.painter.poly(home.poly, COL.building, 'none');
}
