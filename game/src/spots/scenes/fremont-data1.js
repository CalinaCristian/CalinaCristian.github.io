// DATA 1, 744 N 34th, Seattle. See research/fremont-data1.md.
import { GeoBatch } from '../kit.js';
import { polyCollider } from '../osm.js';

const office = 'w390099393', upper = 'r7296784', terrace = 'w497065170';
const outline = [[-23.8,139.4],[-23.9,102.7],[-75.3,91],[-85.4,88.7],[-95.2,86.5],[-98.2,99.5],
    [-98.9,99.4],[-100.4,106],[-99.1,106.3],[-101.6,117.7],[-89.7,120.4],[-90.5,124.3],
    [-64.1,130.3],[-64,129.7],[-60.7,130.4],[-60.5,129.2],[-58,129.8],[-55.5,130.4],[-55.9,132.2]];
const court = [[-62.1,117.4],[-60.1,108.4],[-81.3,103.6],[-83.4,112.6]];
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);

// Relation 7296784 v2 names way 497065170 as its inner ring. The extract
// retained the way as a one-storey part but lost its role in the relation.
// Hand off the first floor to the parent so the default office mass cannot
// extend through the courtyard. Both keep their original outer ground datum.
export function data1Courtyard(data) {
    if (data.id !== 'fremont-troll') return data;
    const find = id => data.buildings.find(b => b.id === id);
    const base = find(office), shell = find(upper), lower = find(terrace);
    if (!base?.hasParts || base.name !== 'Data1' || base.k !== 'office' || base.mat !== 'glass' ||
        base.h != null || base.lv != null || base.estimatedHeight || base.estimatedLevels ||
        !shell?.part || shell.mat !== 'glass' || shell.h !== 20.8 || shell.lv !== 5 ||
        !lower?.part || lower.h !== 5.2 || lower.lv !== 1 ||
        !same(base.poly,outline) || !same(shell.poly,outline) || !same(lower.poly,court) ||
        [base,shell,lower].some(b => b.holes?.length || b.minH != null || b.minLv != null ||
            b.roof || b.roofTags || b.roofH || b.rc || b.estimatedRoof)) return data;
    return { ...data, buildings: data.buildings.map(b => {
        if (b === shell) return { ...b, holes: [lower.poly], minH: lower.h };
        if (b === base) return { ...b, estimatedHeight: lower.h, rc: '#c1bfba' };
        if (b === lower) return { ...b, rc: '#c1bfba' };
        return b;
    }) };
}

// Backdrop at the south edge of the visit. One static batch for all the
// terrace fittings. The signed building plan owns walls, slab and collision.
export function data1Terrace(ctx) {
    const members = ctx.extras.buildings.sourceMembers;
    const rim = members.find(m => m.source === upper);
    const deck = members.find(m => m.source === terrace);
    if (!rim || !deck || !same(rim.holes,[court]) || Math.abs(rim.minHeight-deck.top) > .001) return;
    const batch = new GeoBatch(), white = '#e5e8e6', y = deck.top;
    const [a,b,c,d] = rim.holes[0];
    // The opposing sides differ by 10 cm. Interpolate each reveal on its
    // own wall instead of imposing a rectangular grid across the four edges.
    for (const [p,q] of [[a,b],[b,c],[c,d],[d,a]]) {
        const dx = q[0]-p[0], dz = q[1]-p[1], length = Math.hypot(dx,dz);
        const yaw = -Math.atan2(dz,dx), count = Math.round(length/1.6);
        for (let i=1; i<count; i++) {
            const t = i/count;
            batch.box(p[0]+t*dx,y,p[1]+t*dz,.065,rim.top-y,.11,white,'paint',yaw);
        }
        for (let i=1; i<=4; i++) {
            const h = y + i*(rim.top-y)/4;
            batch.box(p[0]+dx/2,h-.15,p[1]+dz/2,length-.02,.14,.14,white,'paint',yaw);
        }
    }
    const yaw = -Math.atan2(b[1]-c[1],b[0]-c[0]), co = Math.cos(yaw), si = Math.sin(yaw);
    const at = (u,v) => [c[0]+co*u+si*v,c[1]-si*u+co*v];
    const box = (u,v,h,w,t,l,col) => {
        const [x,z] = at(u,v);
        batch.box(x,y+h,z,w,t,l,col,'paint',yaw);
    };
    // The aerial places the white projecting bay at the eastern end. Its
    // underside sits above two rows of glazing in the courtyard photo.
    box(20.9,4.6,7.8,1.84,4.3,4.64,'#8193a0');
    box(20.89,4.6,7.78,1.86,.12,4.68,'#a68e76');
    for (const h of [7.8,11.69]) box(20.84,4.6,h,2,.42,4.78,white);
    for (const v of [2.38,6.82]) box(19.97,v,8.22,.26,3.47,.35,white);
    for (const v of [3.9,5.3]) box(19.96,v,8.22,.08,3.47,.072,'#c6d5dd');
    for (const h of [8.85,11.2]) box(19.92,4.6,h,.08,.066,4.1,'#d5dfe1');
    ctx.colliders.push({ ...polyCollider([at(19.84,2.21),at(21.8,2.21),at(21.8,6.99),at(19.84,6.99)],
        y+7.78,y+12.11), detail: 'data1-projecting-window', source: upper });
    // Joint lines in the rectangular paving. Avoid coplanar intersections.
    const seam = (u,v,w,d,h) => batch.flat([at(u,v),at(u+w,v),at(u+w,v+d),at(u,v+d)],y+h,'#908e88','paint');
    for (let i=1; i<22; i++) seam(i*.99,.08,.016,9.04,.012);
    for (let i=1; i<10; i++) seam(.08,i*.92,21.53,.016,.015);
    for (const [u,v,w,d] of [[4,6.55,1.6,3.25],[5.9,2,1.5,.85],[15.75,2.65,1.5,.85]]) {
        batch.flat([at(u-w/2,v-d/2),at(u+w/2,v-d/2),at(u+w/2,v+d/2),at(u-w/2,v+d/2)],y+.007,'#9c9c9a','paint');
    }
    // Long communal table and small seating group. Exact positions are
    // estimates from the architect's courtyard photographs.
    box(4,6.55,.73,1.12,.065,3.28,'#988f7e');
    for (const v of [5.25,7.85]) box(4,v,0,.86,.73,.08,'#585c5e');
    for (const [u,v] of [[5.9,2],[15.75,2.65]]) {
        box(u,v,.73,1.24,.055,.87,white);
        box(u,v,0,.14,.73,.14,'#6c7170');
    }
    const chair = (u,v,side) => {
        box(u,v,.42,.47,.07,.47,white);
        box(u+side*.21,v,.49,.058,.36,.47,white);
        for (const dz of [-.17,.17]) box(u,v+dz,0,.33,.42,.028,'#959d9e');
    };
    for (const side of [-1,1]) {
        for (const v of [5.55,6.55,7.55]) chair(4+side*.84,v,side);
        chair(5.9+side*.9,2,side);
        chair(15.75+side*.9,2.65,side);
    }
    for (const [u,v] of [[10,2.5],[14,7.7],[17.8,1.6]]) {
        box(u,v,0,.8,.53,2.4,'#404950');
        for (let i=0; i<4; i++) {
            const [x,z] = at(u,v+i*.55-.83);
            batch.sphere(x,y+(i===0?1.03:.59),z,.34,i===0?.65:.29,.35,i%2?'#759144':'#4f723d','paint',6,4);
        }
    }
    const group = batch.build('fremont-data1',{castShadow:false});
    group.userData.source = terrace;
    ctx.add(group);
}
