// Calea Floreasca, both driving packs. See research/floreasca-south.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { FLOREASCA_SOUTH_REVIEW } from './building-review-floreasca-south.js';
import { emitAlbac, matchesAlbacFace } from './floreasca-albac.js';

const rows = FLOREASCA_SOUTH_REVIEW['bucharest-floreasca'];

export function emitFloreascaSouth(mb, detail, b, f, wall) {
    const id = b.sourceId, row = rows[id];
    if (!row || !b.reviewedHeight || b.sourceColour || b.minH || b.assembly || b.overlapCut ||
        b.passages?.length || b.holes?.length || b.levels !== row.levels ||
        !b.roofProfile || Math.abs(row.h - b.roofProfile.totalM) > .01 ||
        Math.abs(b.roofProfile.eavesM - f.h) > .01 ||
        b.roofProfile.shape !== (row.roofShape || row.roof || 'gabled')) return false;
    const {ax,az,bx,bz,L,nx,nz,y0,h} = f;
    const office = id === 'w669019900', flats = id === 'w547626902';
    if (office) {
        if (b.ring.length !== 14 || Math.abs(Math.hypot(b.ring[1][0]-b.ring[0][0],
            b.ring[1][1]-b.ring[0][1])-19.6) > .06) return false;
    } else if (flats) {
        if (b.ring.length !== 6 || nx > -.99 || Math.abs(L - 11.64) > .06) return false;
    } else if (id === 'w1100942491') {
        if (b.ring.length !== 4 || nx < .99 || Math.abs(L - 5.39) > .06) return false;
    } else if (!matchesAlbacFace(b,f)) return false;

    // Horizontal dimension measured from the left as seen from the pavement.
    const ux = nz, uz = -nx, yaw = Math.atan2(ux,uz);
    const reverse = (bx-ax)*ux + (bz-az)*uz < 0;
    const x = reverse ? bx : ax, z = reverse ? bz : az;
    const box = (s,y,w,r,d,col,offset = d*.48) =>
        detail.box(x+s*ux+offset*nx,y,z+s*uz+offset*nz,d,r,w,yaw,col);
    const pane = (s,y,w,r,col,d = 0,tile = -1) => mb.wall(
        x+(s-w/2)*ux+d*nx,z+(s-w/2)*uz+d*nz,
        x+(s+w/2)*ux+d*nx,z+(s+w/2)*uz+d*nz,y,y+r,nx,nz,col,
        .03,.21,.05,.43,tile);
    if (!office && !flats && id !== 'w1100942491') return emitAlbac(id,f,wall,pane,box);
    const trim = rgb('#c6c6c3'), dark = rgb('#373a41'), mid = L/2;
    if (office) {
        // Every arc segment shares the same sill heights. Stack the spandrels
        // between the panes rather than layering a second skin over the glass.
        const silver = rgb('#c5c9ce');
        const bays = Math.max(1,Math.round(L/1.32)), width = L/bays;
        for (let j=0; j<bays; j++) pane(j*width+.021,y0,.042,h-y0,dark);
        for (let i=0; i<4; i++) {
            const bottom = i ? 3.55*i : y0, top = i === 3 ? h : 3.55*(i+1);
            const sill = top - (i === 3 ? .84 : .68);
            const glass = i ? shadeRgb(wall,i === 1 ? 1.17 : i === 2 ? .91 : 1) : rgb('#415458');
            for (let j=0; j<bays; j++) {
                pane((j+.5)*width+.021,bottom,width-.042,sill-bottom,glass);
                pane((j+.5)*width+.021,sill+.055,width-.042,top-sill-.055,silver);
                pane((j+.5)*width+.021,sill,width-.042,.055,dark);
            }
        }
        // The white entrance frame sits at the north end of the bow,
        // immediately beside the low house in the reverse-angle view.
        if (nx < -.97 && nz < -.13 && Math.abs(L-2) < .06) {
            for (const s of [.08,mid,L-.08]) box(s,y0,.082,2.57-y0,.11,trim);
            for (const y of [.32,1.12,2.53]) box(mid,y,L-.22,.07,.09,trim);
            box(mid,2.61,L,.23,.14,silver);
        }
        // Deep folded silver fin at the south tip of the street bow.
        if (nz > .79 && Math.abs(L-1.33) < .06)
            box(.31,3.36,.57,h-3.36,.31,silver);
        return true;
    }

    pane(mid,y0,L,h-y0,wall);
    const light = shadeRgb(wall,1.23);
    if (flats) {
        const glass = rgb('#596069');
        function window(s,y,w,r) {
            pane(s,y,w,r,trim,.025);
            pane(s,y+.083,w-.16,r-.17,glass,.052,TILE.glass);
            pane(s,y+.083,.058,r-.17,trim,.078);
            box(s,y-.046,w+.08,.084,.155,light);
        }
        pane(mid,y0,L,1.08-y0,shadeRgb(wall,.57),.022);
        pane(1.23,y0,1.28,1.98-y0,dark,.047);
        box(1.23,1.99,1.76,.14,.49,wall);
        for (let i=0; i<3; i++) {
            const floor = 1.16+3.25*i;
            window(1.26,floor+1.01,.96,.47);
            window(8.97,floor+.67,2.56,1.85);
            window(4.61,floor+(i ? .06 : .62),2.86,i ? 2.44 : 1.9);
            if (!i) continue;
            box(4.61,floor-.16,4.26,.19,1.12,wall);
            box(4.61,floor+.03,4.26,.78,.14,wall,1);
            box(4.61,floor+.81,4.3,.065,.17,light,1);
            for (const side of [-1,1]) box(4.61+side*2.06,floor+.03,.14,.78,.94,wall,.46);
        }
        box(4.61,10.56,4.32,.14,1.15,wall);
        box(mid,h-.18,L,.16,.19,light);
    } else {
        // The tall street end has no upper window. The roller shutter
        // closes behind a separate pale security grille.
        const s = .59*L, w = 2.65;
        pane(mid,y0,L,.46-y0,shadeRgb(wall,.54),.021);
        box(mid,h-.21,L,.2,.27,rgb('#443a38'));
        pane(s,.97,w,1.87,dark,.026);
        pane(s,1.04,w-.1,1.56,rgb('#90959e'),.049);
        for (let i=0; i<11; i++) pane(s,1.1+.136*i,w-.12,.021,trim,.07);
        for (let i=-5; i<=5; i++) pane(s+i*.232,1.03,.031,1.74,light,.1);
        for (const y of [1.04,1.67,2.59,2.74]) pane(s,y,w-.05,.04,light,.125);
        box(s,.9,w+.13,.08,.17,light);
    }
    return true;
}
