// See research/lipscani-profiles.md. The protective screen at no. 61
// conceals the street side. Only the exposed west wall gives a paint colour.
import { GeoBatch } from '../kit.js';
import { sourceBuildingProfile } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

export function lipscaniCovered(b) {
    if (b.id!=='w658009172' || b.estimatedHeight!==13 || b.reviewedFloors!==3 ||
        b.h!=null || b.lv!=null || b.hasParts || b.part || b.estimatedRoof!=='hipped') return false;
    const anchors = [[192.6,-57.7],[196.7,-57.5],[193.7,-77.3]];
    return b.poly.length===7 && anchors.every(([x,z],i) => {
        const p = b.poly[i===2 ? 6 : i];
        return Math.hypot(x-p[0],z-p[1])<.06;
    });
}

// The first two source vertices run from west to east along Lipscani.
// Keep all signs in the scene's atlas and all trim in a single batch.
function panels(batch,x,z,nx,nz,base) {
    const yaw = Math.atan2(nx,nz);
    return (u,y,w,h,d,depth,colour) => batch.box(
        x+u*nz+d*nx, base+y, z-u*nx+d*nz, w,h,depth,colour,'concrete',yaw);
}

function protectiveScreen(batch,b,member) {
    const [a,c] = b.poly, end = b.poly.at(-1);
    const {profile} = sourceBuildingProfile(b);
    const base = member.top-profile.totalM, lo = member.minHeight-base, h = profile.eavesM;
    const w = Math.hypot(c[0]-a[0],c[1]-a[1]), nx = (a[1]-c[1])/w, nz = (c[0]-a[0])/w;
    const face = panels(batch,a[0],a[1],nx,nz,base);
    // Exposed party wall alongside the low shops. Its bottom is tucked
    // behind their eave. No windows face the roof of the neighbouring shop.
    const length = Math.hypot(end[0]-a[0],end[1]-a[1]);
    const flank = panels(batch,a[0],a[1],(end[1]-a[1])/length,(a[0]-end[0])/length,base);
    flank(-length/2,3.8,length,h-3.8,.034,.086,spotWallColour(b));
    flank(-length/2,h-.13,length,.14,.058,.15,'#574b43');
    const iron = '#413d3b';
    // Both outdoor units are fixed on the exposed return, above the
    // right-hand jamb of Caly. Keep the fans clear of the hanging sheet.
    for (const y of [2.04,3.45]) {
        face(.28,y,.66,.46,.201,.38,'#aaa8a0');
        for (let i=0;i<7;i++) {
            const v = (i-3)*.051;
            face(.23,y+.219+v,2*Math.sqrt(.0324-v*v),.036,.394,.012,'#55504a');
        }
    }
    face(.04,1.92,.036,2.56,.132,.055,iron);
    for (const u of [.06,w-.06]) face(u,lo,.091,h+.18-lo,.10,.13,iron);
    face(w/2,h-.12,w,.1,.11,.12,iron);
    // Taut fabric with shallow vertical folds. The bottom hangs behind
    // the solid roadside hoarding. The painted print is omitted.
    const pt = (i,j) => {
        const u = .08+(w-.16)*i/24, t = j/8;
        const y = base+1.94+t*(h-2.08)-.06*Math.sin(i*Math.PI/24);
        const d = .164+.025*Math.sin(i*2.5+t*3)+.068*Math.sin(t*Math.PI)*Math.sin(i*.48);
        return [a[0]+u*nz+d*nx,y,a[1]-u*nx+d*nz];
    };
    for (let i=0;i<24;i++) for (let j=0;j<8;j++)
        batch.quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),'#c6b99f','concrete');
    for (const u of [.14,w-.14]) for (let i=0;i<7;i++)
        face(u,2.37+i*(h-2.9)/6,.036,.054,.184,.091,iron);
    for (let i=0;i<4;i++) face((i+.5)*w/4,lo,w/4-.012,2.04-lo,.21,.096,i%2?'#87837b':'#908d82');
    face(w/2,2.01,w,.065,.242,.10,iron);
    face(w/2,.08,w,.135,.26,.14,iron);
    for (const u of [.42,w-.42]) face(u,lo,.56,.41-lo,.37,.46,'#ada698');
}

export function lipscaniShopTrim(ctx,signs) {
    const batch = new GeoBatch();
    const covered = ctx.data.buildings.find(lipscaniCovered);
    const member = covered && ctx.extras.buildings?.sourceMembers?.find(m=>m.source===covered.id);
    if (member) protectiveScreen(batch,covered,member);
    let count = 0;
    for (const [id,source,caly] of [
        ['n10775260919','w658009165',false], ['n10775260920','w658009167',true],
    ]) {
        const o = ctx.extras.mixedShops.find(v=>v.id===id && v.source===source);
        const sign = signs.find(s=>s.source===id);
        if (!o || !sign || o.width<5.9 || o.width>6.2 || o.nz<.99) continue;
        const panel = panels(batch,o.x,o.z,o.nx,o.nz,o.base);
        const half = o.width*.5, top = o.height, frame = caly?'#e4e5df':'#ceaa4d';
        const w = o.width-.48, y = top-.35;
        Object.assign(sign,{ x:o.x+.174*o.nx, z:o.z+.174*o.nz, y:o.base+y,
            yaw:Math.atan2(o.nx,o.nz), w, h:.61, border:false,
            bg:caly?'#e3e3e6':'#dab650', fg:caly?'#353560':'#582f29' });
        if (caly) sign.font = q=>'italic 800 '+q+'px Georgia, serif';
        panel(0,y-.325,w+.04,.65,.102,.12,frame);
        panel(0,top,o.width,.43,.035,.094,'#d7cdbb');
        panel(0,top+.39,o.width,.135,.075,.18,'#4d332d');
        for (const u of [-half+.11,half-.11]) panel(u,0,.21,top,.065,.15,frame);
        panel(0,0,o.width,.19,.052,.109,caly?'#394b89':'#784c39');
        if (caly) {
            panel(0,.19,.11,top-.85,.067,.11,frame);
            for (const u of [-1.5,1.5]) panel(u,.19,.058,top-.85,.067,.10,frame);
            panel(0,top*.55,w,.06,.078,.118,frame);
        }
        count++;
    }
    if (count || member) ctx.add(batch.build('lipscani-shop-trim'));
}
