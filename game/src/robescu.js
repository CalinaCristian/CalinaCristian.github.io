// The two OSM street walls in research/bucharest-inventory.md. The survey
// supplies total height. Trim dimensions fit the photo below estimated eaves.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const timber = rgb('#493733'), reveal = rgb('#2e2a29'), iron = rgb('#535052');
const glass = [rgb('#514747'),rgb('#44434a'),rgb('#484340')];

export function emitRobescu(wall, detail, id, {ax,az,bx,bz,L,nx,nz,y0,h}, colour) {
    const long = id === 'w187078740';
    if ((!long && id !== 'w309155265') || Math.abs(y0) > .2 ||
        Math.abs(h - (long ? 3.75 : 3)) > .02 ||
        Math.abs(L - (long ? 27.12 : 12.59)) > .06 ||
        (long ? nx > -.98 : nz < .99) ||
        Math.hypot((ax+bx)/2 - (long ? 1.415 : 111.257), (az+bz)/2 - (long ? -308.408 : -310.686)) > .12) return false;

    // u grows to the right when seen from the opposite pavement.
    const left = (bx-ax)*nz - (bz-az)*nx > 0;
    const [x,z] = left ? [ax,az] : [bx,bz];
    const p = (u,y,d) => [x+nz*u+nx*d,y,z-nx*u+nz*d];
    const yaw = Math.atan2(nz,-nx);
    const panel = (u,y,w,height,d,col,mb=detail) => {
        const [a,,b] = p(u-w/2,0,d), [c,,e] = p(u+w/2,0,d);
        mb.wall(a,b,c,e,y,y+height,nx,nz,col);
    };
    const box = (u,y,w,height,d,col) => {
        const [a,,b] = p(u,y,d/2-.004);
        detail.box(a,y,b,d,height,w,yaw,col);
    };
    const band = (y,rise,d,col) => box(L/2,y,L,rise,d,col);
    const dark = shadeRgb(colour,.66), light = shadeRgb(colour,1.12);
    const stone = shadeRgb(colour,.87);
    const sill = long ? 1.13 : .74, top = long ? 2.98 : 1.97;
    const bays = long ? [.063,.132,.252,.386,.454,.596,.711,.89] : [.232,.421,.568,.706,.859];
    const w = long ? 1.15 : 1.22;
    const plinth = long ? .69 : .24;
    wall.wall(ax,az,bx,bz,y0,plinth,nx,nz,dark,0,L/3,0,.3,TILE.plain+16*7);
    wall.wall(ax,az,bx,bz,plinth,h,nx,nz,colour,0,L/3,0,(h-plinth)/3,TILE.plain+16*6);
    band(plinth,.073,.116,stone);
    band(sill-.085,.085,.144,light);
    band(h-.22,.067,.096,stone);
    band(h-.153,.097,.14,light);
    band(h-.056,.056,.174,dark);

    for (const [i,t] of bays.entries()) {
        const u = L*t, blind = long ? i<2 : i===2;
        // Keep openings in the distant building batch. Only the relief falls
        // away when the detail cells are culled.
        panel(u,sill,w,top-sill,.013,blind ? stone : reveal,wall);
        for (const side of [-1,1]) {
            box(u+side*(w/2+.064),sill,.128,top-sill,.081,light);
            if (long) box(u+side*(w/2+.098),top-.11,.143,.235,.135,stone);
        }
        if (!blind) {
            panel(u,sill+.04,w-.08,top-sill-.08,.024,timber);
            const rail = top-(long ? .435 : .32);
            for (const s of [-1,1]) {
                panel(u+s*.236*w,sill+.082,w*.435,rail-sill-.119,.037,glass[i%3]);
                panel(u+s*.236*w,rail+.028,w*.435,top-rail-.12,.043,rgb('#57565b'));
            }
        }
        box(u,top,w+.23,.069,.1,light);
        if (long) {
            // Paired triangular pediments and their recessed tympana.
            const v = top+.143, r = w*.77;
            const triangle = (y,span,height,d,col) =>
                detail.face3(p(u-span,y,d),p(u+span,y,d),p(u,y+height,d),col,[nx,0,nz]);
            box(u,v-.067,r*2,.067,.157,stone);
            triangle(v,r,.341,.09,light);
            triangle(v+.021,r*.78,.218,.1,dark);
            triangle(v+.035,r*.56,.135,.11,stone);
            for (const s of [-1,1]) box(u+s*.72,sill-.342,.167,.248,.087,stone);
        } else {
            for (const s of [-1,1]) box(u+s*.66,top+.069,.106,.177,.106,light);
            box(u,top+.246,1.64,.077,.146,light);
            panel(u,top+.094,1.17,.115,.019,stone);
        }
    }
    if (long) {
        for (const t of [.48,.63,.87,.96]) {
            const u = t*L;
            panel(u,.24,.67,.344,.021,reveal,wall);
            for (let j=-2;j<=2;j++) panel(u+.115*j,.24,.024,.344,.042,iron);
        }
        for (const t of [.188,.775]) box(t*L,.155,.078,h-.177,.185,iron);
    } else {
        // The frieze is a shallow run of round arches under a dentil course.
        const step = (L-.48)/24;
        for (let j=0;j<24;j++) {
            const u = .24+(j+.5)*step, r = step*.5;
            const a = h-.535;
            for (let s=0;s<6;s++) {
                const sample = i => p(u-r*Math.cos(i*Math.PI/6),a+.127*Math.sin(i*Math.PI/6),.056);
                const q = sample(s), b = sample(s+1);
                detail.face4(q,b,[b[0],h-.233,b[2]],[q[0],h-.233,q[2]],light,[nx,0,nz]);
            }
            box(u-r,a-.046,.058,.076,.065,stone);
            for (const t of [-.25,.25]) box(u+step*t,h-.307,.068,.079,.097,light);
        }
        box(.558,.16,.076,h-.19,.17,iron);
    }
    return true;
}
