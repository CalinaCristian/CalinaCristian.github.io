// The 14 unmeasured building:part rings at Hanul Elias–Patria tile the
// inn exactly, leaving its one courtyard clear. They are subdivisions,
// not 14 taller buildings. See research/route-profiles.md, ARCEN 6936.
import { footprintCells, ringArea } from './building-parts.js';

export const PATRIA = 'r19804537';
export const PATRIA_PARTS = Array.from({length:14}, (_,i) => 'w'+(658281402+i));

export function keepPatriaCourtyard(buildings, tags) {
    const base = buildings.find(b => b.sourceId===PATRIA);
    if (!base?.reviewedHeight || base.h!==8 || base.levels!==2 || base.holes?.length!==1 ||
        base.skip || base.minH || base.assembly || base.assemblyParts) return;
    const parts = buildings.filter(b => PATRIA_PARTS.includes(b.sourceId));
    if (parts.length!==PATRIA_PARTS.length || new Set(parts.map(b=>b.sourceId)).size!==parts.length) return;
    for (const b of parts) {
        const p = b.roofProfile;
        if (b.skip || b.minH || b.levels || b.flags || b.name || b.holes?.length || b.canopy ||
            b.passages?.length || b.assembly || b.assemblyParts || b.reviewedHeight ||
            b.heightSourceCode!==2 || p?.heightSource!=='style estimate' ||
            Object.keys(p.originalOSM || {}).length || Object.keys(p.raw || {}).length ||
            tags?.[b.sourceId]) return;
    }
    // Every cell inside the outline must be covered exactly once by the
    // hole or one part. Equal total area also rules out a projecting wing.
    const pieces = [base.holes[0], ...parts.map(b=>b.ring)];
    const area = pieces.reduce((sum,r)=>sum+Math.abs(ringArea(r)),0);
    if (Math.abs(area-Math.abs(ringArea(base.ring)))>.001 ||
        footprintCells(base.ring,pieces).some(c=>c.covered.length!==1)) return;
    for (const b of parts) {
        b.skip = true;
        b.enclosedBy = base.i;
    }
}
