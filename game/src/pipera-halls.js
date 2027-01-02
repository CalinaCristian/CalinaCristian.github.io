// Heights and limits of the two oblique matches in research/pipera-halls.md.
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { rgb } from './geobuild.js';
import { PIPERA_COURT } from './pipera-court.js';
import { PIPERA_EAST } from './pipera-east.js';
import { PIPERA_COURTYARD_ROOFS } from './pipera-courtyard-roofs.js';
import { LACULET, laculetRoof } from './pipera-laculet.js';

export const PIPERA_REVIEW = {
    'bucharest-pipera': {
        ...PIPERA_COURT,
        ...PIPERA_EAST,
        ...PIPERA_COURTYARD_ROOFS,
        ...LACULET,
        w256525668: {
            h: 11.1, levels: 3, roof: 'flat', unmeasuredRoof: true, sourceType: 'operator', style: 'interwar',
            note: 'Constantin Brâncuși, U-shaped teaching wing beside the road. Three levels above grade.'
        },
        w256525670: {
            h: 14.5, levels: 4, roof: 'flat', unmeasuredRoof: true, sourceType: 'operator', style: 'interwar',
            note: 'Constantin Brâncuși, detached north wing. Four levels with paired classroom windows.'
        },
        w256525669: {
            h: 6, levels: 1, roofShape: 'gabled', riseM: .9, unmeasuredRoof: true,
            sourceType: 'oblique', style: 'plain', roofColour: '#686c6b',
            note: 'Constantin Brâncuși workshop. Low hall under a shallow longitudinal ridge west of the classroom court.'
        },
        w1454614349: {
            h: 8, levels: 1, roofShape: 'round', riseM: 3, unmeasuredRoof: true,
            sourceType: 'oblique', style: 'plain',
            note: 'Paired halls west of the aircraft display. The eastern bay has a light curved roof beside the longer flat western bay.'
        }
    }
};

// Both bays occupy one OSM outline. The south notch fixes the western end
// of the vault. Carry that joint north along the long axis of the walls.
// The two roof meshes share one eaves height and one collision callback.
export function piperaHallRoof(b) {
    if (b.sourceId === 'w547396700') return laculetRoof(b);
    if (b.sourceId !== 'w1454614349' || !b.reviewedHeight || b.assembly || b.overlapCut ||
        b.minH || b.holes?.length || b.passages?.length || b.ring.length !== 8) return null;
    const p = b.roofProfile;
    if (p?.heightSource !== 'oblique image review estimate' || p.shape !== 'round') return null;
    const [nw, ne, se, joint, notch, ...tail] = b.ring;
    const q = ([x,z]) => x * p.axis[0] + z * p.axis[1];
    const low = Math.min(q(joint), q(notch)), high = Math.max(q(ne), q(se));
    if (Math.abs(high - low - 15.89) > .15 || Math.abs(low - q(nw) - 19.32) > .15 ||
        Math.abs(q(ne) - q(se)) > .03 || Math.abs(q(joint) - q(notch)) > .03 ||
        tail.some(v => q(v) > low)) return null;
    const t = (low - q(nw)) / (q(ne) - q(nw));
    const mid = nw.map((v,i) => v + t * (ne[i] - v));
    // Follow the return into the notch on the vault side. Appending that
    // return to the west ring folds the flat roof back across its own edge.
    const barrel = roofMesh([mid, ne, se, joint, notch], [], { ...p, low, high }, triangulate);
    const flat = roofMesh([nw, mid, notch, ...tail], [], {
        ...p, shape: 'flat', high: low, riseM: 0, totalM: p.eavesM
    }, triangulate);
    return {
        faces: [...flat.faces, ...barrel.faces], walls: barrel.walls, wallNormals: barrel.wallNormals,
        colours: b.sourceRoofColour ? undefined : [
            ...flat.faces.map(() => rgb('#8b8983')), ...barrel.faces.map(() => rgb('#b9bec2'))
        ],
        heightAt(x, z, radius) {
            return barrel.heightAt(x, z, radius) ?? flat.heightAt(x, z, radius);
        }
    };
}

// The school gallery shows the long courtyard elevation. Leave the
// other faces on the normal window grid and never transfer the decoration.
export function emitPiperaClassroom(wall, detail, b, { ax, az, bx, bz, L, nx, nz, y0, h }, colour) {
    if (b.sourceId !== 'w256525670' || b.roofProfile?.heightSource !== 'operator floor count estimate' ||
        b.levels !== 4 || b.sourceColour || b.passages?.length || b.assembly || b.overlapCut ||
        Math.abs(L - 40.76) > .05 || Math.abs(h - 14.5) > .01 || y0 > .2 ||
        Math.hypot((ax+bx)/2 + 477.20, (az+bz)/2 - 73.31) > .08 || nx < .6 || nz < .7) return false;
    const [x, z] = ax < bx ? [ax, az] : [bx, bz];
    function panel(u, y, w, height, d, paint, mb = detail) {
        const a = u - w/2, c = u + w/2;
        mb.wall(x + nz*a + nx*d, z - nx*a + nz*d, x + nz*c + nx*d, z - nx*c + nz*d,
            y, y+height, nx, nz, paint);
    }
    const yaw = Math.atan2(nz, -nx);
    const at = (u,y,d) => [x + nz*u + nx*d, y, z - nx*u + nz*d];
    const normal = [nx,0,nz];
    function disc(u, y, r, d, paint) {
        let a = at(u+r, y, d);
        for (let i=1; i<=10; i++) {
            const angle = i*Math.PI/5, b = at(u+r*Math.cos(angle), y+r*Math.sin(angle), d);
            detail.face3(at(u,y,d),a,b,paint,normal);
            a = b;
        }
    }
    function stripe(u, y, w, dy, height, d, paint) {
        detail.face4(at(u,y,d), at(u+w,y+dy,d), at(u+w,y+dy+height,d), at(u,y+height,d), paint, normal);
    }
    function slab(u, y, w, height, d, paint) {
        detail.box(x + nz*u + nx*d/2, y, z - nx*u + nz*d/2, d, height, w, yaw, paint);
    }
    const trim = rgb('#888c93'), glass = rgb('#3f5064'), frame = rgb('#282a30');
    const heads = ['#b74768','#3c8191','#be4b3e','#486694','#457861','#dea62e'].map(rgb);
    function window(u, y, w, accent) {
        panel(u, y, w, 1.76, .018, frame, wall);
        panel(u, y+.075, w-.15, 1.61, .036, w > 1.4 ? glass : rgb('#333b46'));
        panel(u, y+.08, .061, 1.6, .051, frame);
        panel(u, y+1.23, w-.14, .064, .056, frame);
        panel(u, y-.45, w, .45, .019, trim);
        panel(u, y+1.76, w, .175, .019, accent, wall);
        slab(u, y-.055, w+.08, .055, .117, trim);
    }
    wall.wall(ax, az, bx, bz, y0, h, nx, nz, colour);
    panel(L/2, y0, L, .72, .015, frame, wall);
    panel(L/2, h-.16, L, .16, .015, frame, wall);
    // Coloured markings on the blank end pier beside the stair.
    disc(2.1, 2.3, .48, .025, heads[0]);
    detail.face3(at(.55,2.05,.023),at(.55,2.85,.023),at(1.36,2.45,.023),heads[5],normal);
    stripe(1.6, 3.09, 1.38, 1.47, .38, .027, heads[3]);
    stripe(1.39, 6.22, 1.6, -1.38, .4, .025, heads[3]);
    stripe(.76, 8.55, 1.93, 1.18, .35, .025, heads[2]);
    stripe(1.37, 12.22, 1.23, 1.76, .47, .025, heads[3]);
    stripe(.56, 13.94, 2.33, -.97, .3, .029, heads[2]);
    for (let row=0; row<4; row++) {
        const y = 1.51 + row*3.46;
        for (let j=0; j<6; j++) {
            const u = 11.16 + j*5.01, flip = (j+row)%2;
            window(u, y, flip ? 1.78 : 1.17, heads[(2*j+row+2)%6]);
            window(u + 1.92, y, flip ? 1.17 : 1.78, heads[(2*j+row+5)%6]);
            slab(u - 1.37, y+.31, .73, .52, .31, rgb('#d7d4cf'));
            disc(u - 1.46, y+.57, .19, .321, trim);
        }
        if (row) {
            panel(6.18, y, 4.54, 1.72, .02, glass, wall);
            for (let j=1; j<5; j++) panel(3.91 + j*.908, y, .067, 1.72, .044, frame);
            panel(6.18, y+1.21, 4.54, .066, .046, frame);
            slab(6.18, y-.42, 5.24, .43, .38, trim);
        }
    }
    panel(6.18, .9, 5.28, 2.76, .035, trim, wall);
    panel(6.18, .9, 2.08, 2.62, .049, frame, wall);
    for (const side of [-1,1]) panel(6.18+side*.47, 1.04, .85, 2.18, .062, glass);
    slab(6.18, 3.62, 5.54, .24, .76, colour);
    // Shallow relief for the raised threshold within the wall trim.
    for (let i=0; i<5; i++) {
        slab(6.18, .18 + i*.144, 4.85, .144, .29-i*.045, rgb('#c1b8ac'));
        panel(6.18, .295 + i*.144, 4.85, .027, .303-i*.045, trim);
    }
    const rail = rgb('#a9b1b8');
    detail.face3(at(8.61,.18,.236), at(17.76,.18,.236), at(8.61,.86,.236), trim, normal);
    stripe(8.61,.86,9.15,-.68,.13,.265,rail);
    for (let i=0;i<=9;i++) panel(8.65+i, .9-.075*i, .058, .91, .285,rail);
    for (let i=0;i<3;i++) stripe(8.61,1.31+i*.23,9.15,-.68,.055,.291,rail);
    return true;
}
