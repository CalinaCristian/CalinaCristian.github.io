// Stewart Street, uphill from Beecher's. See research/pike-triangle.md.
import { lerp, smooth } from '../kit.js';
import { shopPane } from '../shop-pane.js';
import { profile, SURVEY } from './pike-place-streets.js';

const FRAME = '#203431', METAL = '#292c2d';
const same = (a,b) => a && b && a[0] === b[0] && a[1] === b[1];
const stewart = profile(SURVEY.stewart);

export function gardenPlan(data) {
    if (data.id !== 'pike-place') return;
    const get = id => data.buildings.find(b => b.id === id);
    const parent = get('w231360587'), lower = get('w396819738'), store = get('w396819729');
    const upper = get('w396819732'), canopy = get('w396819740');
    if (!parent?.hasParts || canopy?.k !== 'roof' || canopy.layer !== 1 ||
        ![lower,store,upper].every(b => b?.part && b.mat === 'concrete' && !b.minH &&
            b.lv === (b === upper ? 2 : 1) && b.h === (b === upper ? 7.6 : 4.3))) return;
    // Select the three matching north walls. Neither the Pine Street shop
    // nor the opposite arm of the L-shaped canopy is part of this treatment.
    const [a,b,c,d] = store.poly, corner = lower.poly[1];
    if (store.poly.length !== 4 || !same(corner,[-159.5,-75.1]) || !same(a,[-150.1,-86.1]) ||
        !same(d,[-142,-95.7]) || !same(a,lower.poly[0]) || !same(b,upper.poly[3]) ||
        !same(c,upper.poly[4]) || !same(corner,canopy.poly.at(-1)) ||
        ![corner,a,d].every(q => parent.poly.some(p => same(q,p)))) return;
    const threshold = stewart.at((a[0]+d[0])/2,(a[1]+d[1])/2).y;
    const shop = data.pois?.find(p => p.id === 'n2397485955' && p.name === 'Sur La Table' && p.shop === 'kitchenware');
    return { lower, store, upper, canopy, threshold, shop, corner };
}

export function gardenFace(plan, src, f) {
    if (!plan) return;
    if (src === plan.lower && f.A === src.poly[1] && f.B === src.poly[0]) return 'brick';
    if (src === plan.upper && f.A === src.poly[3] && f.B === src.poly[4]) return 'upper';
    if (src === plan.store && f.A === src.poly[0] && f.B === src.poly[3]) return 'store';
    if (src === plan.store && f.A === src.poly[3] && f.B === src.poly[2]) return 'return';
}

// On this side of the lot the Post Alley band formerly rose through the
// upper windowsills. Stop the cross grade behind the Stewart Street wall.
export function gradeGarden(g, plan) {
    const [x0,z0] = plan.corner, [x1,z1] = plan.store.poly[3];
    const dx = x1-x0, dz = z1-z0, len = Math.hypot(dx,dz);
    g.mod((x,z,h) => {
        if (x<x0-5 || z<z1-5 || x>x1+4 || z>z0+4) return h;
        const s = ((x-x0)*dx+(z-z0)*dz)/len, n = ((x-x0)*dz-(z-z0)*dx)/len;
        if (n< -3 || n>4.5 || s<2 || s>len+1.7) return h;
        const t = smooth(2,6,s)*(1-smooth(len-.5,len+1.7,s))*smooth(-3,-1.2,n)*(1-smooth(2.8,4.5,n));
        return lerp(h,stewart.at(x,z).y,t);
    });
}

// Shallow dark metal waves on the coping run across each parapet separately.
function coping(b,at,L,y) {
    const count = Math.round(L/.96)*2;
    for (let i=0; i<count; ++i) {
        const u = i*L/count, v = (i+1)*L/count;
        const a = y-(i%2)*.098, c = y-((i+1)%2)*.098;
        b.quad(at(v,c-.05,.078),at(u,a-.05,.078),at(u,a+.035,.078),at(v,c+.035,.078),FRAME,'paint');
        b.quad(at(v,c+.035,.078),at(u,a+.035,.078),at(u,a+.035,.004),at(v,c+.035,.004),FRAME,'paint');
    }
}

export function dressGarden({ctx, b, f, at, box, face, roofY, garden, letters, stats, wall}) {
    if (face === 'return') return;
    const L = f.L, y = garden.threshold;
    coping(b,at,L,roofY);
    if (face === 'brick') {
        // Sheet A4.2. Only the first 2.8 m return of the corner is glazed.
        // The remainder is the blank, painted brick side of the dairy.
        const base = roofY-5;
        box(1.35,base-.5,.018,2.7,4.96,.044,wall);
        box(1.43,base+.65,.06,2.21,2.22,.05,'#fff','pp-win');
        for (const u of [.29,1.43,2.57]) box(u,base+.56,.105,.09,2.39,.085,FRAME);
        for (const h of [.56,2.86]) box(1.43,base+h,.105,2.37,.09,.085,FRAME);
        box(1.43,base+3.85,.053,2.22,.52,.05,'#fff','pp-win');
        for (const h of [3.8,4.35]) box(1.43,base+h,.095,2.37,.065,.08,FRAME);
        for (let k=0; k<=6; ++k) box(.29+k*.38,base+3.82,.094,.042,.57,.07,FRAME);
        for (const u of [.042,.14,.225]) box(u,base+.2,.08,.048,4.66,.05,'#c7a69b');
        // Ties to the actual north end of roof w396819740.
        b.rod(at(.16,roofY-.13,.10),at(1.97,base+3.54,1.84),.022,METAL,'paint',6);
        stats.windows += 2;
        return;
    }
    if (face === 'upper') {
        // Three dark windows behind the low roof. The footprint in front
        // hides the ground floor only.
        for (let i=0; i<3; ++i) {
            const u = (.17+i*.33)*L, bottom = roofY-2.98;
            box(u,bottom,.034,1.64,1.53,.06,'#52646a');
            for (const dx of [-.82,0,.82]) box(u+dx,bottom,.08,.067,1.53,.055,FRAME);
            for (const h of [0,.82,1.53]) box(u,bottom+h,.08,1.7,.06,.055,FRAME);
            box(u,bottom-.065,.095,1.8,.08,.2,wall);
        }
        stats.windows += 3;
        return;
    }
    // Each display is backed by real 3-D kitchenware. A shared horizontal
    // head and a higher sill on the uphill side follow the measured section.
    const door = L*.53, left = door-1.02, right = door+1.02, edge = .44;
    for (const [start,end,sill] of [[edge,left,.22],[right,L-edge,.92]]) {
        const mid = (start+end)/2, width = end-start;
        shopPane(ctx,b,...at(mid,y+sill,.055),f.yaw,width,2.12-sill,garden.shop ? 7 : 9);
        for (const u of [start,mid,end]) box(u,y+sill,.095,.07,2.16-sill,.08,FRAME);
        box(mid,y+sill-.07,.096,width+.07,.08,.085,FRAME);
        stats.shopBays++;
    }
    box(door,y-.12,.04,2.04,2.25,.065,FRAME);
    for (const side of [-1,1]) {
        box(door+side*.51,y+.53,.09,.84,1.44,.044,'#fff','pp-win');
        box(door+side*.11,y+.76,.145,.035,.51,.077,'#b6a076');
    }
    // Flush basement grille below the downhill window.
    box(1.63,y-.44,.046,2.12,.43,.058,'#172024');
    for (let i=0; i<6; i++) box(1.63,y-.405+i*.067,.08,2.07,.023,.04,'#364140');
    box(L/2,y+2.16,.047,L-2*edge,.7,.052,'#4f6268');
    for (let i=0; i<=6; ++i) box(edge+(L-2*edge)*i/6,y+2.13,.094,.064,.71,.08,FRAME);
    for (const h of [2.1,2.82]) box(L/2,y+h,.097,L-2*edge+.08,.078,.085,FRAME);
    // Keep the Pine Street entrance sign. The second street has its own
    // wall letters above the door, as shown in both street panoramas.
    if (garden.shop) {
        const lettering = { text:garden.shop.name, color:FRAME, h:.78, fromTop:.83,
            font:s=>'italic 700 '+s+'px "Segoe Script", Georgia, serif' };
        letters.push({ S:{lettering}, f, roofY, u:door });
    }
    for (const h of [.12,.51]) box(L/2,roofY+h,-.21,L-.24,.046,.048,METAL);
    for (let k=0; k<=12; k++) box(.14+(L-.28)*k/12,roofY-.065,-.21,.035,.62,.035,METAL);
}
