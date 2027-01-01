// Surveyed surfaces on Albac and the bend approaching Episcop Timuș.
// See research/floreasca-albac.md. All offsets are relative to the mapped edge.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

export function matchesAlbacFace(b,{L,nx,nz}) {
    const near = n => Math.abs(L-n)<.055;
    switch (b.sourceId) {
    case 'w373440268':
        return b.ring.length===6 && (nx>.67 && nz>.67 && (near(8.9) || near(5.35)) ||
            nx>.67 && nz<-.67 && (near(15.58) || near(2.39)) || nx<-.67 && nz>.67 && near(17.97));
    case 'w373440238': return b.ring.length===4 && near(13.37) && nx>.66 && nz>.7;
    case 'w1441700094': return b.ring.length===5 && near(6.82) && nx<-.7 && nz>.66;
    case 'w472154352': return b.ring.length===7 && near(25.53) && nx>.99;
    default: return false;
    }
}

export function emitAlbac(id,{L,h,y0,nx},wall,pane,box) {
    const mid = L/2, dark = rgb('#383d42'), trim = rgb('#e5e2da'), glass = rgb('#495564');
    const window = (s,y,w,r,n,frame = trim) => {
        pane(s,y,w,r,frame,.023);
        pane(s,y+.078,w-.15,r-.16,glass,.045,TILE.glass);
        for (let i=1;i<n;i++) pane(s-w/2+i*w/n,y+.078,.055,r-.16,frame,.07);
    };
    if (id==='w373440268') {
        const front = L>8 && L<9, blind = nx<0;
        pane(mid,y0,L,h-y0,front || blind ? wall : trim);
        if (blind) {
            for(let i=0;i<10;i++) pane(mid,3.56+i*1.58,L,.027,shadeRgb(wall,.52),.024);
            pane(mid,19.4,L,h-19.4,trim,.022);
        } else if (front) {
            // The attic and lobby sit behind the four peach spandrels.
            pane(mid,y0,L,3.56-y0,trim,.022);
            pane(2.11,y0,3.8,3.38-y0,dark,.052);
            box(1.42,y0,.39,3.56-y0,.26,trim);
            pane(7,.87,3.08,2.42,glass,.052,TILE.glass);
            for (const s of [6.48,7.52]) pane(s,.87,.065,2.42,dark,.079);
            for (const s of [.24,L-.24]) box(s,3.56,.48,13.84,.205,trim);
            for (let i=0;i<4;i++) {
                const y = 5.45+i*3.4;
                window(mid,y,L-.96,1.51,6,dark);
                box(mid,y+1.51,L-.96,.11,.21,shadeRgb(wall,.86));
                for (let j=1;j<6;j++) pane(.48+(L-.96)*j/6,y-1.75,.021,1.75,shadeRgb(wall,.76),.024);
            }
            pane(mid,17.4,L,h-17.4,trim,.022);
            for (const s of [2.25,L-2.25]) {
                pane(s,17.56,4.01,1.37,glass,.05,TILE.glass);
                for (const t of [-.66,.66]) pane(s+t,17.56,.06,1.37,dark,.077);
            }
        } else if (L>15) {
            for (let i=0;i<4;i++) {
                const y = 5.45+i*3.4;
                for (const s of [3.85,11.8]) window(s,y,3.38,1.51,3,dark);
                box(mid,y-1.91,L,.16,.22,trim);
            }
            window(mid,17.56,L-.8,1.37,10,dark);
        }
        return true;
    }

    pane(mid,y0,L,h-y0,wall);
    if (id==='w373440238') {
        // Four distinct garage doors. The smooth white balcony fronts
        // stop short of the pipe at the right end of the row.
        pane(mid,y0,L,1.06-y0,shadeRgb(wall,.66),.021);
        for (let i=0;i<4;i++) {
            const s = 1.66+3.24*i;
            pane(s,y0,2.52,2.95-y0,rgb('#763e35'),.045);
            pane(s,2.51,2.52,.43,dark,.068);
            for (let j=-3;j<=3;j++) pane(s+.31*j,2.51,.043,.43,rgb('#aa8776'),.09);
            pane(s,y0,.036,2.31-y0,dark,.07);
            for (let j=0;j<3;j++) window(s,3.92+3.1*j,2.37,1.65,3);
        }
        for (const y of [6.24,9.34]) {
            box(5.06,y,10.08,.19,.92,wall);
            box(5.06,y+.19,10.08,.78,.12,wall,.84);
            for (const s of [.085,10.04]) box(s,y+.19,.11,.78,.78,wall,.39);
        }
        box(L-.14,y0,.12,h-y0,.14,dark);
    } else if (id==='w1441700094') {
        pane(mid,y0,L,3.28-y0,rgb('#433c38'),.021);
        for (let i=0;i<=18;i++) box(.16+i*(L-.32)/18,y0,.074,3.28-y0,.111,rgb('#935649'));
        box(mid,3.28,L,.43,.36,rgb('#dbb89c'));
        for (const s of [1.45,L-1.75]) for (const y of [4.32,7.44]) {
            window(s,y,1.46,1.64,2);
            box(s,y-.047,1.58,.086,.18,dark);
        }
        box(L-.14,3.71,.14,h-3.71,.17,dark);
        box(L-1.57,6.06,.81,.51,.33,shadeRgb(wall,.86));
        pane(L-1.57,6.12,.61,.39,rgb('#636363'),.337);
    } else {
        // Only the east wall is resolved in the oblique. Small punched
        // openings in pairs, without inferred balconies or signage.
        for (let i=0;i<4;i++) for (let j=0;j<5;j++)
            for (const side of [-1,1]) window((j+.5)*L/5+side*.95,1.04+3.2*i,1.12,1.58,1);
    }
    return true;
}
