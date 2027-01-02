import { rgb, shadeRgb } from './geobuild.js';
import { triangulate } from './triangulate.js';

// West to east on the north side of Calea Călărașilor. The survey markers
// here are offset by a frontage. See research/bucharest-unirii.md.
const entrance = 'w236368849', narrow = 'w236368856', ornate = 'w236368847';

function streetEdge(b) {
    if (!b || b.skip || b.minH || b.assembly || b.overlapCut || b.passages?.length ||
        b.canopy || b.holes?.length || b.cv || b.flags & 1) return null;
    // Each street edge joins the two southernmost vertices.
    const [a, c] = [...b.ring].sort((p,q) => q[1]-p[1]);
    if (!c) return null;
    const step = Math.abs(b.ring.indexOf(a)-b.ring.indexOf(c));
    if (step !== 1 && step !== b.ring.length-1) return null;
    return a[0] < c[0] ? [a,c] : [c,a];
}

// Origin at the west jamb, u to the east and v out to the pavement.
function span(mb, [ax,az], [bx,bz]) {
    const L = Math.hypot(bx-ax,bz-az), x = (bx-ax)/L, z = (bz-az)/L;
    const angle = Math.atan2(-z,x);
    const point = (u,v) => [ax+u*x-v*z, az+u*z+v*x];
    const box = (u,v,y,w,d,h,c) => {
        const [px,pz] = point(u,v);
        mb.box(px,y,pz,w,h,d,angle,c);
    };
    const body = (v,d,h) => {
        const [px,pz] = point(L/2,v);
        return {x:px,z:pz,hw:L/2,hd:d/2,r:Math.hypot(L,d)/2,h,angle};
    };
    return {L,box,body,point};
}

// ARCEN 3671/3673 and the Mapillary sequence show a single run of
// barriers across three adjacent source outlines. See calarasi-yards.md.
const yardEdges = {
    w236368853: {h:2.16, line:[[350.4,-371.82],[359.928,-373.214]],
        ring:[[358.47,-383.38],[359.55,-368.67],[349.95,-367.2],[350.59,-402.11],[355.28,-402.94]]},
    w236368845: {h:3,
        ring:[[373.83,-374.23],[373.4,-371.23],[359.55,-368.67],[358.47,-383.38],[361.68,-383.36],
            [361.68,-376.35],[364.66,-375.72],[365.52,-384.65],[368.28,-384.65],[368.71,-392.74],[373.83,-392.74]]},
    w236368849: {h:2.35, line:[[363.616,-373.894],[376.36,-376.05]],
        ring:[[376.42,-373.77],[376.45,-371.65],[373.4,-371.23],[373.83,-374.23]]},
};

export function calarasiYards(bRecs,data,onRibbon) {
    const byId = id=>bRecs.find(b=>b.sourceId===id);
    const west = byId('w236368860'), east = byId(narrow);
    const meets = (b,x,z)=>streetEdge(b)?.some(([u,v])=>Math.hypot(u-x,v-z)<.08);
    if (!meets(west,349.95,-367.2) || !meets(east,376.45,-371.65)) return null;
    const plan = new Map();
    for (const [id,s] of Object.entries(yardEdges)) {
        const b=byId(id), p=b?.roofProfile;
        if (!b || b.skip || b.h!==s.h || !b.reviewedHeight || b.minH || b.assembly || b.overlapCut ||
            b.passages?.length || b.passageSolids || b.canopy || b.holes?.length || b.cv || b.name ||
            b.flags&3 || b.type && b.type!=='yes' || b.sourceColour || b.sourceRoofColour ||
            p?.shape!=='flat' || b.ring.length!==s.ring.length ||
            b.ring.some(([x,z],i)=>Math.hypot(x-s.ring[i][0],z-s.ring[i][1])>.08)) return null;
        for (const t of [p.raw,p.originalOSM,data.buildingSourceTags?.[id],data.buildingOwnTags?.[id]]) {
            if (t && (t.building && t.building!=='yes' || t.height || t['building:levels'] ||
                t['roof:shape'] || t.shop || t.amenity || t['building:use'] || t.name)) return null;
        }
        // All three move together. A new road invalidates the entire layout.
        const line = s.line || [b.ring[2],b.ring[1]];
        const {point,L}=span(null,...line);
        for (let i=0;i<=24;i++) {
            if (s.line) {
                if (onRibbon(...point(L*i/24,0),.31)) return null;
            } else if (onRibbon(...point(1.1+3.95*i/24,-5.4),1.12)) return null;
        }
        plan.set(b,line);
    }
    return plan;
}

export function emitCalarasiYard(b,line,mb,collision,obbPoly) {
    const {box,body,L,point}=span(mb,...line);
    const {pts,tris}=triangulate(b.ring,[]);
    mb.flatPoly(pts,tris,.025,rgb('#918b80'));
    let solid;
    if (b.sourceId==='w236368845') {
        const u=3.075, v=-5.4, [x,z]=point(u,v), w=3.75, d=2;
        const white=rgb('#d8d5c7'), steel=rgb('#5c5753'), edge=rgb('#373533');
        box(u,v,0,w,d,2.81,white);
        box(u,v,2.81,w+.2,d+.2,.19,steel);
        // Closed shutter and weathered fascia. No active tenant is known.
        box(u,v+1.036,.075,3.21,.064,2.14,steel);
        for (let i=0;i<17;i++) box(u,v+1.078,.13+i*.121,3.2,.028,.028,edge);
        for (const dx of [-1.64,1.64]) box(u+dx,v+1.05,.02,.08,.09,2.25,edge);
        box(u,v+1.042,2.27,3.66,.076,.47,rgb('#b7a880'));
        box(u,v-.99,.06,.97,.06,2.12,steel);
        box(u,v-1.03,1.15,.76,.04,.82,rgb('#536069'));
        solid={...body(v,d,b.h),x,z,hw:w/2,r:Math.hypot(w,d)/2};
    } else if (b.sourceId===entrance) {
        const steel=rgb('#584d46'), edge=rgb('#443930'), rib=rgb('#746760');
        const bays=5, pitch=L/bays;
        for (let i=0;i<bays;i++) {
            const u=(i+.5)*pitch;
            box(u,0,.045,pitch-.04,.08,2.17,steel);
            for (let j=1;j<16;j++) box(i*pitch+j*pitch/16,.047,.055,.038,.038,2.15,rib);
        }
        for (let i=0;i<=bays;i++) box(.045+(L-.09)*i/bays,0,0,.09,.17,b.h,edge);
        box(L/2,0,2.22,L,.14,.053,rib);
        solid=body(0,.18,b.h);
    } else {
        const stone=rgb('#968b7d'), iron=rgb('#523e36'), shadow=rgb('#342f2b');
        const posts=[.1,L*.265,L*.53,L*.765,L-.1];
        for (const u of posts) {
            box(u,0,0,.18,.18,2.06,iron);
            box(u,0,2.06,.2,.2,.1,shadow);
        }
        for (let i=0;i<posts.length-1;i++) {
            const a=posts[i], w=posts[i+1]-a, base=i<2?.44:.09;
            if (i<2) box(a+w/2,0,0,w,.16,base,stone);
            for (const y of [base,1.56,1.82]) box(a+w/2,0,y,w,.064,.052,shadow);
            const n=Math.round(w/.154);
            for (let j=1;j<n;j++) box(a+w*j/n,0,base,.034,.04,1.96-base,iron);
        }
        solid=body(0,.2,b.h);
    }
    collision.push({...solid,poly:obbPoly(solid),sourceId:b.sourceId,minH:0,y0:0,y1:b.h,holes:[]});
}

// Fallback if the adjacent properties are revised independently.
// The small standalone outline is the gate immediately to the west of 65.
// Replace the default house and its deep collider together. Keep the paving
// inside the original outline, including the two oblique returns.
export function emitCalarasiEntrance(b, mb, collision, obbPoly) {
    if (b.sourceId !== entrance || !b.reviewedHeight || b.h !== 2.35 || b.sourceColour ||
        b.ring.length !== 4 || b.roofProfile?.shape !== 'flat') return false;
    const edge = streetEdge(b);
    if (!edge || edge[1][0]-edge[0][0] < 2.9 || edge[1][0]-edge[0][0] > 3.2) return false;
    const {L,box,body} = span(mb,...edge);
    const steel = rgb('#504039'), rib = rgb('#735c50');
    mb.flatFan(b.ring,.025,rgb('#998f82'));
    for (const u of [.09,L-.09]) box(u,-.18,.01,.13,.21,b.h-.01,steel);
    for (const side of [-1,1]) {
        const u = L/2+side*(L-.30)/4;
        box(u,-.16,.09,(L-.34)/2,.06,2.1,steel);
        for (let i=-5; i<=5; i++) box(u+i*.12,-.11,.09,.037,.045,2.1,rib);
    }
    const gate = {...body(-.165,.24,b.h),sourceId:entrance,minH:0,y0:0,y1:b.h,holes:[]};
    collision.push({...gate,poly:obbPoly(gate)});
    return true;
}

// The second gate occupies the actual gap between 65 and 67. It has its
// own narrow barrier rather than an extension of either building's solid.
export function calarasiFence(bRecs,cellOf,propColl,obbPoly,onRibbon) {
    const west = bRecs.find(b=>b.sourceId===narrow);
    const east = bRecs.find(b=>b.sourceId===ornate);
    if (!west?.reviewedHeight || west.h !== 7.2 || east?.levels !== 1) return;
    const a = streetEdge(west)?.[1], b = streetEdge(east)?.[0];
    if (!a || !b || b[0]-a[0]<6 || b[0]-a[0]>6.4 || Math.abs(b[1]-a[1])>1.4) return;
    const {solid} = cellOf((a[0]+b[0])/2,(a[1]+b[1])/2);
    const {L,box,body,point} = span(solid,a,b);
    for (let i=0; i<=8; i++) if (onRibbon(...point(L*i/8,-.16),.18)) return;
    const iron = rgb('#302f2d'), plaster = rgb('#e2d9ca'), stone = rgb('#898579');
    const posts = [.2,L*.46,L-.2];
    for (const u of posts) {
        box(u,-.16,0,.30,.30,.55,stone);
        box(u,-.16,.55,.26,.26,1.47,plaster);
        box(u,-.16,2.02,.34,.32,.08,plaster);
        box(u,-.16,2.10,.24,.24,.06,plaster);
    }
    for (let i=0; i<2; i++) {
        const mid = (posts[i]+posts[i+1])/2, width = posts[i+1]-posts[i]-.26;
        const base = i===0 ? .52 : .12, count=Math.round(width/.14);
        if (!i) box(mid,-.16,0,width,.22,base,stone);
        for (const y of [base,1.58,1.77]) box(mid,-.16,y,width,.056,.052,iron);
        for (let k=1; k<count; k++) box(mid+width*(k/count-.5),-.16,base,.033,.038,1.90-base,iron);
    }
    const gate = {...body(-.16,.30,2.16),prop:true,kind:'gate'};
    propColl.push({...gate,poly:obbPoly(gate)});
}

export function emitCalarasiWall(mb,detail,b,edge,wall) {
    const {ax,az,bx,bz,L,nx,nz,y0,h} = edge;
    // The short return west of the chamfered corner is blank above the
    // parked car in two January 2019 views, unlike the two flanking houses.
    if (b.sourceId==='w178837519' && b.ring.length===8 && !b.sourceColour && !b.minH && nz<-.99 &&
        Math.hypot(ax-569.007,az+561.306,bx-564.842,bz+561.005)<.03 && h===6.4){
        mb.wall(ax,az,bx,bz,y0,h,nx,nz,wall);
        return true;
    }
    // The buff wall in the image of 63 is the exposed east side of 61.
    if (b.sourceId==='w236368860' && !b.sourceColour && nx>.99 && L>34.8 && L<35.1 &&
        Math.abs(ax-350.59)<.1 && Math.abs(bx-349.95)<.1) {
        mb.wall(ax,az,bx,bz,y0,h,nx,nz,rgb('#bbaa90'));
        return true;
    }
    const white = b.sourceId===ornate && b.levels===1 && nz>.98 && L>15 && L<15.4;
    const grey = b.sourceId===narrow && b.reviewedHeight && b.h===7.2;
    const front = grey && nz>.98 && L>7.8 && L<8.1;
    const side = grey && nx>.99 && L>9.4 && L<9.8;
    if ((!white && !front && !side) || b.sourceColour || b.minH || h-y0<2.8) return false;
    const ux=(bx-ax)/L, uz=(bz-az)/L, rot=Math.atan2(-uz,ux);
    const colour = side ? rgb('#b7aa95') : wall;
    const frame = rgb(white ? '#53332a' : '#e0dfd8'), glass = rgb('#354048');
    const ledge = shadeRgb(colour,1.13), shade = shadeRgb(colour,.66);
    const panel = (a,end,bot,top,c) => mb.wall(ax+a*ux,az+a*uz,ax+end*ux,az+end*uz,bot,top,nx,nz,c);
    const point = (u,y,d) => [ax+u*ux+d*nx,y,az+u*uz+d*nz];
    const trim = (u,w,y,ht,depth,c) => detail.box(...point(u,y,depth/2),w,ht,depth,rot,c);
    const sill=white ? .75 : 3.34, head=white ? h-.46 : 4.93;
    const width=white ? 1.40 : front ? 2.63 : .69;
    const centres=white ? [.119,.278,.507,.715,.872].map(f=>(ux<0?1-f:f)*L).sort((a,b)=>a-b) :
        [front ? L*.5 : (uz>0?.25:.75)*L];
    // The street bollards come right up to the front wall. Separate the
    // bands in the wall plane so they don't protrude through a post.
    if (white) {
        panel(0,L,y0,.45,shade);
        panel(0,L,.45,.55,ledge);
        panel(0,L,.55,sill,colour);
    } else panel(0,L,y0,sill,colour);
    panel(0,L,head,h,colour);
    let start=0;
    for (const mid of centres) {
        const left=mid-width/2,right=mid+width/2;
        panel(start,left,sill,head,colour);
        panel(left,right,sill,head,glass);
        start=right;
        for (const u of [left,right]) trim(u,.09,sill,head-sill,.093,frame);
        for (let n=1; n<(front ? 4 : 2); n++) trim(left+n*width/(front ? 4 : 2),.043,sill,head-sill,.065,frame);
        trim(mid,width,head-.39,.065,.078,frame);
        trim(mid,width+.24,sill-.09,.09,.15,ledge);
        trim(mid,width+.14,head,.08,.09,ledge);
        if (white) {
            // Each moulded pediment casts a small shadow above its lintel.
            const arc=(t,r)=>point(mid+.924*r*Math.cos(t),head+.17+.513*r*Math.sin(t),.13);
            const normal=[nx,0,nz];
            for(let j=0; j<10; j++) {
                const a=Math.PI*j/10,end=Math.PI*(j+1)/10;
                detail.face4(arc(a,1),arc(end,1),arc(end,.76),arc(a,.76),ledge,normal);
                detail.face3(arc(a,.76),arc(end,.76),point(mid,head+.17,.05),shade,normal);
            }
            trim(mid,1.92,head+.09,.074,.17,ledge);
            trim(mid,.145,head+.16,.47,.145,ledge);
        }
    }
    panel(start,L,sill,head,colour);
    if (white) {
        // A moulded parapet above the one-storey wall keeps the mapped
        // storey count and roof profile. Do not create a false upper row.
        mb.box(...point(L/2,h,-.115),L,.47,.23,rot,colour);
        trim(L/2,L,h+.30,.09,.16,shade);
        trim(L/2,L,h+.39,.09,.24,ledge);
        for (let i=0; i<48; i++) trim((i+.5)*L/48,.11,h+.23,.07,.16,ledge);
    } else if (front) {
        trim(L/2,L,h-.095,.09,.15,rgb('#813c36'));
        trim(L-.15,.078,y0,h-y0,.10,rgb('#783c39'));
    }
    return true;
}
