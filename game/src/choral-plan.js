// Templul Coral, Strada Sfânta Vineri 9. See research/templul-coral.md.
// The Old Town backdrop omits small parts. Both sources keep the same
// exterior vertices. Check the entire group before relying on their order.
import { signatureMatches } from './district-pack.js';

const parent='w1130933459';
const district='h1:176e9343b3392f', backdrop='h1:1fc7b218c8a425';

export function choralPlan(buildings,oldTown=false,tags={}) {
    const ids=[],members=[];
    let base;
    for (const b of buildings) {
        const id=oldTown?b.id:b.sourceId;
        if (id!==parent && !id?.startsWith('w658481'))continue;
        const main=id===parent;
        if(oldTown) {
            if(b.k!==(main?'yes':'part') || !!b.part===main || !!b.hasParts!==main || !b.backdrop ||
                b.h!=null || b.minH!=null || b.lv!=null || b.minLv!=null || b.c || b.rc || b.mat ||
                b.roof || b.roofH!=null || b.roofTags || b.estimatedHeight!=null || b.estimatedRoof ||
                b.estimatedLevels!=null || b.shop || (main ? b.name!=='Templul Coral' ||
                b.historic!=='synagogue' || b.religion!=='jewish' : b.name || b.amenity))return;
        } else {
            if(b.skip || b.minH!==0 || b.canopy || b.underground || b.passages?.length ||
                b.assembly || b.assemblyParts || b.derivedFrom!=null || b.sourceColour ||
                b.roofMaterial || b.heightSourceCode!==2 || tags[id] || b.levels!==(main?3:0) ||
                !!b.reviewedHeight!==main || Object.keys(b.roofProfile?.raw||{}).length ||
                Object.keys(b.roofProfile?.originalOSM||{}).length)return;
            const named=main || id==='w658481581';
            if(b.flags!==(main?6:named?2:0) || b.name!==(named?'Templul Coral':'') ||
                b.roof!==(main?'pyramid':'flat') ||
                b.h!==(main?22:(named || id==='w658481578')?12.8:6.4))return;
        }
        if (main)base=b;
        ids.push([id,oldTown?b.poly:b.ring,b.holes||[]]);
        members.push(b);
    }
    if (!base || members.length!==(oldTown?13:30))return;
    ids.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
    if(!signatureMatches(oldTown?backdrop:district,JSON.stringify(ids)))return;
    const byId=new Map(ids.map(([id,poly])=>[id,poly]));
    return {base,members,ring:byId.get(parent),west:byId.get('w658481578'),
        east:byId.get('w658481581'),rear:byId.get('w658481637')};
}

export function keepChoralTemple(buildings,tags) {
    const plan=choralPlan(buildings,false,tags);
    if (!plan)return;
    const {base,members,ring,west,east,rear}=plan;
    for (const b of members) if(b!==base) {
        b.enclosedBy=base.i;
        b.skip=true;
    }
    base.choralTemple={ring,west,east,rear};
}
