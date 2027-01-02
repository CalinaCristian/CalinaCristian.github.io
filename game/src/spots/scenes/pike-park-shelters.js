// Pike Place walking scene. Measured outlines, pavilion drawings and reference
// photographs in research/pike-park-shelters26.md. Neither shelter has walls.

const pavilion = 'w363244504', corner = 'w231357661';
const plans = {
    [pavilion]: [[-277.4,-97.7],[-276.9,-97],[-276.7,-96.1],[-276.9,-95.3],[-277.4,-94.6],[-278.1,-94.1],[-279,-93.9],[-279.8,-94.1],[-280.5,-94.6],
        [-286,-100.2],[-286.4,-100.9],[-286.6,-101.8],[-286.4,-102.6],[-285.9,-103.3],[-285.2,-103.8],[-284.4,-103.9],[-283.5,-103.7],[-282.8,-103.3]],
    [corner]: [[-265.6,-140],[-266.8,-140.1],[-271.1,-143.9],[-271.5,-145.3],[-270.9,-146.4],[-269.9,-146.9],[-268.8,-146.7],
        [-264.7,-143.1],[-264.2,-142.2],[-264.3,-141.1],[-264.8,-140.4]]
};
const steel = '#304137', trim = '#21332c';
const mix = (a,b,t=.5) => a.map((v,i)=>v+(b[i]-v)*t);
const at = ([x,z],y) => [x,y,z];

function shelter(ctx, batch, bd) {
    const south = bd.id === pavilion, p = bd.poly;
    // The ridge joins the centres of the two curved ends. Keep every corner
    // of the surveyed eaves, including the asymmetry at Western Avenue.
    const end = south ? 8 : 1, start = south ? 9 : 2, last = south ? 17 : 6;
    const a = mix(p[start], p[last]), b = mix(p[end], p[(last+1)%p.length]);
    const L = Math.hypot(b[0]-a[0], b[1]-a[1]), dx = (b[0]-a[0])/L, dz = (b[1]-a[1])/L;
    const pos = (s, t=0) => [a[0]+dx*s-dz*t, a[1]+dz*s+dx*t];
    const angle = Math.atan2(-dz,dx), ground = (pt) => ctx.ground.heightAt(...pt);
    const base = ground(pos(.5*L)), eave = base + (south ? 2.60 : 2.83);
    const ridge = base + (south ? 3.96 : 3.78);
    const paint = south ? '#53705f' : '#c2c6ad', seam = south ? '#263f3a' : '#7d8a78';
    const rod = (A,B,r,c=steel) => batch.rod(A,B,r,c,'metal',5);
    // Vertex tint shares one non-metal finish between timber, concrete and
    // the pale roof liner. Keep the roof and the steel on separate materials.
    const box = (s,t,y,w,h,d,c,key='paint') => {
        const [x,z] = pos(s,t);
        batch.box(x,y,z,w,h,d,c,key,angle);
    };
    const apex = i => i >= start && i <= last ? a : b;
    // Standing seam roof with a light soffit. The two fans close with a
    // triangular face per station (GeoBatch drops the collapsed half).
    for (let i=0; i<p.length; i++) {
        const j = (i+1)%p.length, u = p[i], v = p[j], U = apex(i), V = apex(j);
        const A = at(u,eave), B = at(v,eave), R = at(U,ridge), S = at(V,ridge);
        batch.quad(A,R,S,B,paint,'roofs');
        batch.quad(at(u,eave-.075),at(v,eave-.075),at(V,ridge-.075),at(U,ridge-.075),'#d7d2b2','paint');
        batch.quad(A,B,at(v,eave-.075),at(u,eave-.075),steel,'metal');
        rod(A,B,.037);
        const bays = U === V ? 1 : south ? 16 : 12;
        for (let k=0; k<bays; k++) rod(mix(A,B,k/bays),mix(R,S,k/bays),.018,seam);
    }
    rod(at(a,ridge), at(b,ridge), .042);
    // The Seattle Parks section shows two main posts with intermediate
    // cross ties. The separate street shelter has paired posts instead.
    const span = south ? 2.11 : 1.62;
    const frames = south ? 6 : 4;
    for (let i=0; i<=frames; i++) {
        const s = i*L/frames, mid = at(pos(s),ridge-.13);
        const left = at(pos(s,-span),eave-.11), right = at(pos(s,span),eave-.11);
        rod(left,right,.044); rod(left,mid,.041); rod(right,mid,.041);
        rod(at(pos(s),eave-.11),mid,.03);
        if (south) {
            for (const tip of [left,right]) rod(mix(tip,mid),at(pos(s),eave-.11),.029);
            if (i%2===1) {
                const [x,z] = pos(s);
                batch.cyl(x,eave-.36,z,.055,.2,'#ede3ca','paint',8);
                for (const y of [eave-.36,eave-.18]) batch.cyl(x,y,z,.069,.026,steel,'metal',8);
            }
        }
    }
    box(L/2,0,eave-.155,L,.09,.084,steel,'metal');
    box(L/2,0,ridge-.167,L,.112,.094,steel,'metal');
    for (const side of [-1,1]) box(L/2,side*span,eave-.15,L,.092,.07,steel,'metal');
    for (const s of [0,L]) for (const t of south ? [0] : [-1.03,1.03]) {
        const [x,z] = pos(s,t), foot = ground([x,z]), shaft = south ? .31 : .108;
        const h = eave-.08-foot;
        box(s,t,foot-.05,shaft,h+.05,shaft,trim,'metal');
        ctx.box(x,z,shaft/2,shaft/2,angle,{ y:foot,h,prop:true });
        if (!south) continue;
        // Simplified cedar glimpses through the perforated outer wrap.
        // Do not reproduce the artists' motifs or invent lettering.
        box(s,0,foot+.14,.325,h-.19,.325,'#202528','paint');
        for (const side of [-1,1]) {
            const point = (offset,y) => at(pos(s+side*.166,side*offset),y);
            const leaf = (t,y,r) => batch.quad(point(t,y),point(t-r,y+1.5*r),
                point(t,y+3*r),point(t+r,y+1.5*r),'#d4a363','paint');
            for (let j=0; j<9; j++) {
                const t0 = Math.sin(j*2.5)*.057, y = foot+.29+j*.235;
                leaf(t0,y,.043);
                leaf(t0-.065,y+.104,.026);
                leaf(t0+.064,y+.127,.023);
            }
        }
        const drain = pos(s,.202);
        rod(at(drain,foot),at(drain,eave-.1),.032);
    }
    if (!south) return;
    // Approximate the south plaza between the grass break and the bay rail.
    // Draw on the terrain, so the grade and the OSM footway remain intact.
    ctx.painter.poly([pos(-7.4,-4.65),pos(16.75,-4.65),pos(17.45,7.1),pos(-7.4,7.1)],'#baa996','slab');
    // Two inward-set seats, with an aisle between the ends. Face the bay.
    for (const s of [.258*L,.742*L]) {
        const w = .38*L, t = -1.28, pt = pos(s,t), y = ground(pt);
        box(s,t,y-.035,w,.405,.62,'#c1b9ab');
        box(s,t-.255,y+.37,w,.42,.11,'#bfb8ad');
        for (let j=0; j<3; j++) box(s,t-.117+.164*j,y+.37,w-.08,.067,.154,'#ac7649');
        for (let j=0; j<2; j++) box(s,t-.16,y+.45+j*.17,w-.08,.16,.089,'#996039');
        ctx.box(...pt,w/2,.31,angle,{ y,h:.79,prop:true });
    }
    // Small concrete picnic sets at either end of the waterside aisle.
    for (const s of [-3.9,L+4.2]) {
        const t = 3.9, pt = pos(s,t), y = ground(pt);
        box(s,t,y-.04,.51,.72,.51,'#a79783');
        for(let j=-2;j<=2;j++) box(s,t+j*.196,y+.68,1.08,.074,.187,'#9f8265');
        ctx.box(...pt,.54,.49,angle,{ y,h:.754,prop:true });
        for (const side of [-1,1]) {
            const v = t+side*.91;
            box(s,v,y-.04,.37,.42,.37,'#b5aa95');
            box(s,v,y+.38,.45,.068,.45,'#99795b');
            ctx.box(...pos(s,v),.225,.225,angle,{ y,h:.448,prop:true });
        }
    }
}

// Replace only the two exact source records. A re-survey, enclosure or level
// change keeps the standard roof and its automatically positioned supports.
export function prepareParkShelters(ctx) {
    const selected = [];
    const park = ctx.data.areas?.find(a=>a.id==='w14026690');
    if (!park) return () => {};
    for (const [id, plan] of Object.entries(plans)) {
        const bd = ctx.data.buildings.find(b=>b.id===id);
        if (!bd || bd.part || bd.k !== 'roof' || bd.layer !== (id===corner ? 1 : undefined) ||
            bd.h !== (id===corner ? 4.3 : undefined) || bd.lv !== (id===corner ? 1 : undefined) ||
            bd.roof !== (id===corner ? 'hipped' : undefined) || (id===pavilion && bd.amenity!=='shelter') ||
            JSON.stringify(bd.poly)!==JSON.stringify(plan) || ctx.skipBuildings.has(id)) continue;
        selected.push(bd);
        ctx.skipBuildings.add(id);
    }
    // Called once, after terrain paint, into the existing park geometry.
    return batch => { for (const bd of selected) shelter(ctx,batch,bd); };
}
