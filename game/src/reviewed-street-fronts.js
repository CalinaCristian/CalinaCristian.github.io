// Property INDEX street views in research/bucharest-street-heights.md.
// Select the exact photographed edge by midpoint and length. The drive
// packs for Floreasca and Romană have different local coordinate origins.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

// Eave height, edge length, expected midpoints.
const fronts = {
    w183889459: [10.4, 8.59, [[-378.64,894.45],[622.57,-894.78]]],
    w183889458: [6.95, 9.28, [[-367.61,885.38],[633.60,-903.84]]],
    w183889447: [8.7, 12, [[-358.93,879.24],[642.29,-909.98]]],
    w659661212: [5.1, 8.98, [[410.2,355.4]]],
    w1078908507: [5.25, 7.25, [[-198.2,-426.1]]],
    w1071303644: [5.1, 7.32, [[-206.4,-439.4]]],
};
const reveal = rgb('#373434'), iron = rgb('#4c4440'), zinc = rgb('#756d68');
const glass = ['#65788a','#7b8b98','#555457','#685e58'].map(c=>rgb(c));
const oak = rgb('#563c2a'), white = rgb('#eee5d7');

export function emitStreetFront(wall, detail, id, {ax,az,bx,bz,L,nx,nz,y0,h}, colour) {
    const front = fronts[id];
    if (!front || Math.abs(y0)>.2 || Math.abs(h-front[0])>.015 || Math.abs(L-front[1])>.05 ||
        !front[2].some(([x,z])=>Math.hypot((ax+bx)/2-x,(az+bz)/2-z)<.09)) return false;

    const forward = (bx-ax)*nz-(bz-az)*nx>0;
    const [x,z] = forward ? [ax,az] : [bx,bz];
    const at = (u,y,d) => [x+nz*u+nx*d, y, z-nx*u+nz*d];
    const yaw = Math.atan2(nz,-nx), normal = [nx,0,nz];
    const dark = shadeRgb(colour,.62), stone = shadeRgb(colour,.81), light = shadeRgb(colour,1.14);
    function panel(u,y,w,H,d,col,mb=detail) {
        const [a,,b]=at(u-w/2,0,d), [c,,e]=at(u+w/2,0,d);
        mb.wall(a,b,c,e,y,y+H,nx,nz,col);
    }
    function box(u,y,w,H,d,col,back=-.003) {
        const [a,,b]=at(u,y,(back+d)/2);
        detail.box(a,y,b,d-back,H,w,yaw,col);
    }
    function band(y,H,d,col) { box(L/2,y,L,H,d,col); }
    // Keep dark openings in the base mesh as the close trim is culled.
    function window(u,y,w,H,count,trim,topLight=false,depth=0) {
        const gap=.055, width=(w-.11-(count-1)*gap)/count;
        panel(u,y,w+.08,H+.08,.012,reveal,wall);
        panel(u,y+.022,w,H,.03+depth,trim);
        const transom=topLight ? .25*H : 0;
        for (let j=0;j<count;j++) {
            const cx=u+(j-(count-1)/2)*(width+gap);
            panel(cx,y+.073,width,H-.11-transom,.04+depth,glass[(j+count)%4]);
            if (topLight) panel(cx,y+H-transom+.025,width,transom-.067,.043+depth,glass[j%2]);
            // Sheers leave the head light clear and stop at the lower sash.
            if (count===2 && (j===0 || u>L*.5)) {
                const cloth=shadeRgb(colour,j===0 ? .58 : .68);
                panel(cx-width*.33,y+.085,width*.33,H-.14-transom,.053+depth,cloth);
                panel(cx-width*.235,y+.085,.02,H-.14-transom,.055+depth,light);
            }
        }
        box(u,y-.045,w+.19,.095,.155+depth,stone);
        for (const sign of [-1,1]) box(u+sign*(w/2+.054),y,.09,H+.11,.083+depth,light);
        box(u,y+H+.05,w+.202,.118,.095+depth,light);
    }
    function pipe(u,y,H) { box(u,y,.065,H,.136,zinc,.064); }
    function condenser(u,y) {
        box(u,y,.78,.49,.306,white);
        panel(u-.075,y+.039,.418,.412,.318,zinc);
        for (let i=0;i<7;i++) panel(u-.075,y+.072+i*.052,.416,.009,.326,white);
        for (const side of [-1,1]) box(u+.255*side,y-.043,.035,.043,.292,iron);
    }

    wall.wall(ax,az,bx,bz,y0,h,nx,nz,colour,0,L/3,0,(h-y0)/3,TILE.plain+16*6);
    band(h-.112,.11,.28,zinc);
    band(h-.214,.1,.225,light);

    if (id==='w183889459') { // Naum Râmniceanu 16
        band(0,.54,.055,stone);
        band(.54,.113,.09,light);
        box(L*.54,.65,.15,h-.89,.12,stone);
        box(L*.54,.65,.08,h-.89,.135,light);
        // Projecting first-floor bay below the line of the upper shutters.
        const u=L*.254;
        box(u,3.47,3.76,2.65,.37,colour);
        box(u,3.385,3.85,.085,.44,stone);
        for (let floor=0;floor<3;floor++) {
            const y=.97+floor*3;
            window(u,y,2.71,1.69,3,iron,false,floor===1 ? .371 : 0);
            window(L*.733,y,1.94,1.69,2,iron);
            if (floor!==1) {
                panel(u,y+1.39,2.62,.29,.071,oak);
                for (let i=0;i<6;i++) panel(u,y+1.4+i*.046,2.62,.01,.076,iron);
            }
        }
        condenser(L*.713,.33);
        condenser(L*.74,3.28);
        condenser(L*.75,6.23);
        condenser(L*.453,6.23);
        for (const t of [.254,.733]) {
            const w=t===.254?3.27:2.48;
            box(t*L,9.41,w,.081,.093,stone);
            for (const side of [-1,1]) box(t*L+side*w/2,7.14,.07,2.33,.079,stone);
        }
        band(h-.41,.194,.17,stone);
        pipe(L*.92,.57,h-.79);
    } else if (id==='w183889458') { // Naum Râmniceanu 18
        band(0,.52,.085,stone);
        band(5.53,1.20,.025,rgb('#743d35'));
        band(5.44,.09,.135,white);
        for (const u of [.255*L,.74*L]) {
            window(u,.94,1.92,1.52,2,oak);
            window(u,3.68,1.92,1.44,2,white);
            window(u,5.76,1.47,.68,3,white,false,.028);
            box(u,5.23,2.15,.082,.21,rgb('#9a5337'));
        }
        for (const u of [.21,L-.22]) pipe(u,.28,h-.5);
    } else if (id==='w183889447') { // Naum Râmniceanu 20
        band(0,1.18,.066,rgb('#924e41'));
        band(1.18,.113,.15,light);
        const u=L*.34;
        for (const c of [u,L*.733]) window(c,.28,1.24,.62,2,iron,false,.072);
        window(u,1.48,1.92,2.4,2,oak,true);
        window(u,4.81,1.92,2.37,2,white,true);
        for (const y of [2.09,5.45]) window(L*.733,y,2.84,1.64,2,y>4?white:iron);
        box(L*.532,1.3,.18,h-1.53,.13,stone);
        box(L*.792,8.2,L*.416,.22,.49,light);
        // The balcony has a solid curved parapet over an open floor.
        const section = (s,y,inset=0) => {
            const a=Math.PI*(s/10-.5);
            return at(u+(1.89-inset)*Math.sin(a),y,(.97-inset)*Math.cos(a));
        };
        for (let j=0;j<10;j++) {
            for (const [y,H,col] of [[4.24,.16,stone],[4.4,.76,colour],[5.16,.09,light]]) {
                detail.face4(section(j,y),section(j+1,y),section(j+1,y+H),section(j,y+H),col,normal);
            }
            detail.face4(section(j,5.25),section(j+1,5.25),section(j+1,5.25,.13),section(j,5.25,.13),light,[0,1,0]);
            detail.face4(section(j,4.4,.13),section(j,5.25,.13),section(j+1,5.25,.13),section(j+1,4.4,.13),dark,[-nx,0,-nz]);
            for (const [y,sign] of [[4.24,-1],[4.4,1]]) {
                detail.face3(at(u,y,0),section(j,y),section(j+1,y),stone,[0,sign,0]);
            }
        }
        pipe(L*.558,1.31,h-1.55);
    } else {
        // Mendeleev 31 has three bays and a broad stepped parapet.
        // Both Florescu houses have two windows with individual pediments.
        const three=id==='w659661212', blue=id==='w1078908507';
        const sill=three ? .96 : blue ? 1.24 : 1.1, top=three ? 3.63 : 3.61;
        const plinth=three ? .69 : blue ? 1.09 : .91;
        band(y0,plinth-y0,.058,stone);
        band(plinth,.094,.112,light);
        band(plinth-.09,.065,.074,dark);
        for (let j=1;j<7;j++) panel(L*j/7,y0,.018,plinth-y0-.09,.063,dark);
        if (!three && !blue) panel(L*.30,.24,.77,.37,.086,reveal);
        for (const u of (three?[.202,.5,.798]:[.29,.71])) {
            const c=L*u,w=three?1.47:1.37;
            window(c,sill,w,top-sill,2,blue?rgb('#314a63'):three?oak:iron,true);
            box(c,top+.16,w+.53,.096,.165,light);
            if (!three) {
                for (const [width,H,d,col] of [[2.14,.438,.095,dark],[1.96,.374,.107,light],[1.43,.251,.124,stone]]) {
                    detail.face3(at(c-width/2,top+.255,d),at(c+width/2,top+.255,d),at(c,top+.255+H,d),col,normal);
                }
                for (const sign of [-1,1]) box(c+sign*(w/2+.137),sill-.09,.115,top-sill+.29,.147,light);
                box(c,sill-.145,w+.47,.088,.203,light);
                box(c,sill-.212,w+.37,.067,.169,stone);
                for (const sign of [-1,1]) box(c+sign*.61,sill-.35,.124,.142,.12,stone);
            } else {
                box(c,top+.298,w+.72,.09,.134,stone);
                box(c,top+.394,w+.35,.081,.151,light);
            }
        }
        for (let j=0;j<3;j++) band(h-.575+j*.124,.074,.092+j*.032,j===1?stone:light);
        for (const u of [.24,L-.24]) box(u,plinth+.098,.24,h-plinth-.68,.109,light);
        for (let i=0;i<Math.floor(L/.235);i++) box(.14+i*.235,h-.63,.068,.07,.145,light);
        if (blue) for (let i=0;i<9;i++) band(1.39+i*.344,.017,.006,stone);
        if (three) for (const u of [.49,L-.49]) pipe(u,.1,h-.34);
    }
    return true;
}
