// MasterPark Lot B. OSM preserves the full L-shaped roof over two access
// lanes. See research/seatac-parking.md for the section and photo references.
import { rgb } from './geobuild.js';

const trim = '#242833', gold = '#ffda76';

// The columns avoid both through lanes and the cross-drive at z=-49.
// The caller also tests the complete footprint of each post against the
// built road ribbons and other structures before emitting a collider.
export function valetPosts() {
    const points = [];
    for (const x of [-760,-745,-731,-723,-714]) for (const z of [-52.8,-40]) points.push([x,z]);
    for (const x of [-727,-714]) for (const z of [-27,-14,-1]) points.push([x,z]);
    return points;
}

// The office occupies only a bay at the east end, off the through lanes.
// Use the same obstruction tests as the columns. Its plan is an estimate.
export function valetOffice(b, mb, ground, obbPoly, onRoad, propColl) {
    const body = { x:-718.5, z:-43.9, hw:4.1, hd:3.45, angle:0 };
    const poly = obbPoly(body);
    if (onRoad(poly)) return;
    const {x,z,hw,hd} = body, charcoal = rgb('#363431'), sill = ground+.53;
    const glass = rgb('#43545a'), lintel = rgb('#d7ba82');
    mb.box(x,ground,z,hw*2,.53,hd*2,0,charcoal);
    mb.box(x,sill,z,hw*2-.1,2.23,hd*2-.1,0,glass);
    mb.box(x,sill+2.23,z,hw*2,b.minH-sill-2.23,hd*2,0,lintel);
    for (const s of [-1,1]) {
        for (let j=-3;j<=3;j++) mb.box(x+j*(hw-.04)/3,sill,z+s*(hd-.04),.08,2.23,.08,0,charcoal);
        for (let j=-1;j<=1;j++) mb.box(x+s*(hw-.04),sill,z+j*(hd-.04)/2,.08,2.23,.08,0,charcoal);
    }
    mb.box(x,sill+1.7,z,hw*2,.06,hd*2,0,charcoal);
    mb.box(x,sill+2.29,z,hw*2+.12,.11,hd*2+.12,0,charcoal);
    // Door facing the drop-off, with a narrow push bar.
    mb.box(x-hw-.015,ground,z,.07,2.26,1.49,0,charcoal);
    mb.box(x-hw-.055,ground+.1,z,.024,2.05,1.32,0,glass);
    mb.box(x-hw-.09,ground+.98,z,.07,.05,.96,0,lintel);
    propColl.push({ ...body, poly, r:Math.hypot(hw,hd), h:b.minH, prop:true,
        kind:'canopy-support', office:true, sourceId:b.sourceId, estimated:true });
}

export function valetDetails(b, walls, cell, signs, addSignQuad) {
    const mb = cell.solid, y = b.minH;
    for (const {vertices: [a,d,c,e], normal: n} of walls) {
        const offset = ([x,,z], h) => [x+n[0]*.012, h, z+n[2]*.012];
        mb.face4(a,d,c,e,rgb(trim),n);
        mb.face4(offset(a,y+.025),offset(d,y+.025),offset(d,y+.16),offset(a,y+.16),rgb('#e5ad22'),n);
        if (n[2] > -.99) continue;
        // North face. The lettering is at the west end over the entrance.
        const west = a[0] < d[0] ? a : d, angle = Math.atan2(n[0],n[2]);
        for (const [label, distance, width] of [['Lot B',2.55,3.35],['MasterPark',7.96,6.5]]) {
            const title = signs.get(label, trim, gold);
            if (title) addSignQuad(cell, west[0]-n[2]*distance, west[2]+n[0]*distance, angle, 1,
                width, .93, y+.65, title, .036);
        }
    }
    // Recessed fittings in the two soffits. All share the solid batch.
    const frame = rgb('#787b7a'), diffuser = rgb('#fff4da');
    for (let i=0; i<8; i++) for (let j=0; j<(i < 5 ? 2 : 8); j++) {
        const x = -760.8 + i*6.7, z = -50.8 + j*6.62;
        mb.box(x,y-.045,z,.56,.05,.46,0,frame);
        mb.box(x,y-.065,z,.43,.025,.33,0,diffuser);
    }
}
