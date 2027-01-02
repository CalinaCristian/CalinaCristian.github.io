// See research/cretulescu-church.md for the two measured anchors and the
// obliques. The complete source remains available to the geometry audit.
import { footprintCoverage } from '../../building-parts.js';

const displaced=[[341.1,-94.3],[333.8,-87.3],[344.2,-88.1],[344.8,-88.4],[345.9,-86.1],
    [345.3,-85.8],[348.2,-79.9],[352.1,-81.7],[360.3,-85.7],[395.8,-102.8],
    [395,-104.4],[393,-108.4],[392.5,-108.1],[391.3,-110.5],[391.9,-110.7],
    [388.7,-117.3],[384,-115],[376.8,-111.5],[368.4,-107.5],[361.2,-104.1],
    [353.7,-100.4],[346.5,-96.9]];
const actual=[[401.1,-98.3],[396.4,-96],[389.2,-92.5],[385.3,-90.6],[380.8,-88.5],
    [373.6,-85],[369.3,-82.9],[366.1,-81.3],[358.9,-77.9],[353.5,-75.3],
    [356.5,-69],[357.2,-69.3],[358.3,-67],[357.7,-66.7],[360.6,-60.8],
    [364.5,-62.7],[368.8,-64.8],[372.7,-66.6],[376.3,-68.3],[383.6,-71.9],
    [384.3,-72.3],[392.4,-76.2],[399.2,-79.5],[408.1,-83.8],[407.4,-85.3],
    [405.4,-89.3],[404.9,-89.1],[403.7,-91.4],[404.3,-91.7]];
const matches=(b,ring)=>b?.backdrop && b.k==='part' && b.part && b.minH===31 && b.h===31.5 &&
    b.rc==='#c0c0c0' && !b.holes?.length && !b.hasParts && !b.c && !b.roof && !b.name &&
    !b.amenity && !b.shop && !b.mat && b.lv==null && b.minLv==null && !b.roofTags &&
    JSON.stringify(b.poly)===JSON.stringify(ring);

export function guardBlocEightRoof(ctx){
    if(ctx.data.id!=='cismigiu')return;
    const get=id=>ctx.data.buildings.find(b=>b.id===id);
    const copy=get('w1476833908'), roof=get('w125413595'), parent=get('r13375190');
    if(!matches(copy,displaced) || !matches(roof,actual) ||
        !parent?.hasParts || parent.k!=='apartments' || parent.lv!==10 || parent.name!=='Bl. 8' ||
        JSON.stringify(parent.poly)!==JSON.stringify(actual) ||
        [copy,roof,parent].some(b=>ctx.skipBuildings.has(b.id)))return;
    const check=footprintCoverage(roof.poly,[copy.poly.map(([x,z])=>[x+12.4,z+19])]);
    if(check.uncovered>check.area*.003 || check.outside>36)return;
    // A newly mapped support or revised standalone building at the current
    // site must be allowed back through the unmodified source planner.
    for(const b of ctx.data.buildings){
        if(b===copy || !b.poly?.length)continue;
        if(b.poly.every(([x])=>x>395.8) || b.poly.every(([x])=>x<333.8) ||
            b.poly.every(([,z])=>z> -79.9) || b.poly.every(([,z])=>z< -117.3))continue;
        const overlap=footprintCoverage(copy.poly,[b.poly]);
        if(overlap.area-overlap.uncovered>.01)return;
    }
    ctx.skipBuildings.add(copy.id);
}
