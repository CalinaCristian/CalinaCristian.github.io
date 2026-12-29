import { OLD_TOWN_PROFILES } from './spots/old-town-profiles.js';

// Recover the ground floor omitted by a legacy first-number import.
// Only known Romanian expressions in the two extracts are eligible.
// Keep subsoil (S), cellar (D), service spaces and attic out of the
// regular window rows. Mz is a mezzanine and P is the ground floor.
const phrases = {
    'bucharest-romana': {
        w160265191:'S+P+3E', w1416156501:'S+P+3E+Ma',
    },
    'bucharest-unirii': {
        w229432024:'S+P+8E', w658267320:'S+P+9E', w658273535:'S+P+2E',
        w1448367604:'S+P+7E', w1473257050:'S+P+Mz+4E', w1524375502:'S+P+9E',
        w1544405222:'S+D+P+7E+Eth', w230288960:'S+P+4E+Pod',
    },
};

export function restoreRomanianLevels(key, byId, source, audit) {
    if (!phrases[key]) return;
    for (const [id, phrase] of Object.entries(phrases[key])) {
        const b = byId.get(id), p = b?.roofProfile;
        if (p?.heightSource!=='OSM building:levels estimate' || b.heightSourceCode!==0 ||
            b.minH>0 || p.raw?.['building:levels']!==phrase) continue;
        const upper = Number(phrase.match(/(\d+)E/)[1]);
        if (b.levels!==upper) continue; // Includes newer imports and a second pass.
        if ([p.raw,p.originalOSM,source?.[id]].some(t=>t && (
            t['building:levels']!=null && t['building:levels']!==phrase ||
            t['roof:shape']!=null && t['roof:shape']!==p.shape ||
            ['height','min_height','building:min_level','roof:height','roof:levels','roof:angle',
                'roof:direction','roof:orientation'].some(k=>t[k]!=null)))) continue;
        // A setback or technical floor may contribute to the surveyed
        // total without adding a window row on the main facade.
        const levels = upper+1+Number(phrase.includes('+Mz+'));
        // Brătianu has a survey of the total rather than an assumed
        // storey spacing. It can only be used to interpret this exact
        // legacy expression, never as a general district height override.
        const r = OLD_TOWN_PROFILES[id];
        const totalM = r ? r.h : p.eavesM*levels/upper+p.riseM;
        const shape = r?.roofShape ?? p.shape;
        // No. 35 alone has a pitched roof without a mapped shape.
        // The 4.18 m rise comes from the visit footprint.
        const riseM = id==='w1448367604' ? 4.18 : p.riseM;
        if (p.raw['roof:shape'] && shape!==p.shape) continue;
        b.levels = levels;
        b.h = totalM;
        b.roofProfile = { ...p, totalM, eavesM:totalM-riseM, shape, riseM,
            ...(r && { heightSource:'ARCEN inventory estimate' }),
            ...(shape!==p.shape && { shapeSource:'ARCEN inventory estimate', riseSource:'footprint estimate' }) };
        if (r) b.reviewedHeight = true;
        audit.applied.push(id);
    }
}
