// Bd. Corneliu Coposu 1D. One courtyard house with 34 overlapping,
// untagged subdivisions, nine below the Old Town importer’s threshold.
// Both signatures include the address, every component and the courtyard
// in source order. The mesh uses the loaded rings in each projection.
import { signatureMatches } from './district-pack.js';

const parent='r19810317';
const omitted=new Set([414,428,429,431,433,445,447,448,450]);
const frontage=new Set([397,398,400,403,417,421,454]);
const parts=[397,398,400,402,403,405,407,408,410,412,414,415,417,419,421,422,424,
    426,428,429,431,433,436,437,439,441,443,445,447,448,450,452,454,456];

// Guard both projections, source tags and the roof review. If the input
// changes let the regular building system take over the whole group.
export function coposuPlan(records,oldTown=false,sourceTags={}) {
    const ids=new Map([[parent,0],...parts.map(k=>['w658450'+k,k])]);
    const selected=new Map();
    for (const b of records) {
        const id=oldTown?b.id:b.sourceId;
        if(!ids.has(id)) continue;
        const k=ids.get(id);
        if (selected.has(k))return;
        if (oldTown) {
            if (omitted.has(k) || b.k!==(k?'part':'yes') || !!b.part!==!!k || !!b.hasParts===!!k ||
                b.h!=null || b.minH!=null || b.lv!=null || b.minLv!=null || b.roof || b.roofH!=null ||
                b.roofTags || b.estimatedHeight!=null || b.estimatedRoof || b.estimatedLevels!=null ||
                b.c || b.rc || b.mat || b.shop || b.amenity || b.name) return;
        } else {
            const reviewed=!k || frontage.has(k);
            if (b.skip || b.minH!==0 || b.canopy || b.underground || b.assembly || b.assemblyParts ||
                b.passages?.length || b.derivedFrom!=null || b.sourceColour || b.roofMaterial ||
                b.heightSourceCode!==2 || b.roof!=='flat' || b.levels!==(reviewed?5:0) ||
                b.h!==(k===454?15.2:reviewed?13:16) || !!b.reviewedHeight!==reviewed ||
                Object.keys(b.roofProfile?.originalOSM||{}).length || Object.keys(b.roofProfile?.raw||{}).length ||
                (k && (b.name || b.flags || sourceTags[id]))) return;
        }
        selected.set(k,b);
    }
    if (selected.size!==ids.size-(oldTown?omitted.size:0))return;
    const rings=[];
    for (const [id,k] of ids) {
        const b=selected.get(k);
        if (b) rings.push([id,oldTown?b.poly:b.ring,b.holes||[]]);
    }
    if (!signatureMatches(oldTown?'h1:0c0acaaed592b6':'h1:19ae35d688c137',JSON.stringify(rings)))return;
    const base=selected.get(0);
    return {base,ring:oldTown?base.poly:base.ring,holes:base.holes,
        drum:oldTown?selected.get(454).poly:selected.get(454).ring,
        crown:oldTown?selected.get(456).poly:selected.get(456).ring,
        members:[...selected.values()]};
}

// Avoid cutting up the 13 m house against the 16 m generic part estimates
// before the facade can see its original walls, shops and light well.
export function keepCoposuCourt(buildings,tags) {
    const plan=coposuPlan(buildings,false,tags);
    if (!plan)return;
    for (const b of plan.members) if (b!==plan.base) {
        b.enclosedBy=plan.base.i;
        b.skip=true;
    }
    plan.base.coposuDrum=plan.drum;
    plan.base.coposuCrown=plan.crown;
}
