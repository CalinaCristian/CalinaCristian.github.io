// Strada Constantin F. Robescu 18 and 16. Both share one OSM outline.
// Proportions, materials and limits in research/robescu-18.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const plaster = rgb('#c2c1be'), limestone = rgb('#e2ded2'), white = rgb('#f6f4ed');
const stone = rgb('#695c55'), weathered = rgb('#ada99e'), shade = rgb('#8e8880');
const reveal = rgb('#2b2320'), joinery = rgb('#4d2c20'), zinc = rgb('#889ba4');
const iron = rgb('#56646a'), sky = rgb('#87939b'), panes = ['#514941','#73665d','#484847'].map(rgb);
const reflected = ['#75665a','#9a8c7e','#646564'].map(rgb);

export function emitRobescu18(wall, detail, id, {ax,az,bx,bz,L,nx,nz,y0,h}, colour) {
    if (id !== 'w263312825' || Math.abs(h-5.8) > .02 || y0 < 0 || y0 > .2) return false;
    const front = nz < -.98 && nx > .14 && nx < .18;
    const side = nx > .98 && nz > .10 && nz < .14;
    if ((!front && !side) || Math.abs(L-(front ? 20.55 : 9.78)) > .04 ||
        Math.hypot((ax+bx)/2-(front ? 74.964 : 84.527),(az+bz)/2-(front ? -305.013 : -298.523)) > .08)
        return false;

    // Zero is on the viewer's left irrespective of the polygon winding.
    const [x,z] = (bx-ax)*nz > (bz-az)*nx ? [ax,az] : [bx,bz];
    const point = (u,y,d) => [x+nz*u+nx*d,y,z-nx*u+nz*d];
    const yaw = Math.atan2(nz,-nx);
    const end = front ? .697*L : L;
    function panel(u,y,w,rise,d,col,mb=detail,tile=-1) {
        const [a,,b] = point(u-w/2,0,d), [c,,e] = point(u+w/2,0,d);
        mb.wall(a,b,c,e,y,y+rise,nx,nz,col,0,w/3,0,rise/3,tile);
    }
    function ledge(u,y,w,rise,depth,col) {
        const [a,,b] = point(u,0,depth/2-.002);
        detail.box(a,y,b,depth,rise,w,yaw,col);
    }
    function strip(u,y,w,rise,d,col) {
        panel(u,y,w,rise,d,col,wall);
    }

    // Retain the recessed window silhouettes, contrasting plinth and the two
    // plaster finishes when the near-detail mesh is outside the view radius.
    panel(end/2,y0,end,.94-y0,0,stone,wall,TILE.plain+16*7);
    panel(end/2,.94,end,h-.94,0,colour,wall,TILE.plain+16*6);
    const groove = shadeRgb(colour,.49), lip = shadeRgb(colour,1.12);
    for (let k=0;k<6;k++) {
        const y = 1.47+k*.536;
        panel(end/2,y,end,.017,.009,groove);
        panel(end/2,y+.017,end,.009,.009,lip);
    }
    if (front) for (const t of [.327,.69]) panel(end*t,.94,.045,3.73,.009,groove);

    const course = (y,rise,d,col) => ledge(end/2,y,end,rise,d,col);
    course(.926,.034,.043,shadeRgb(stone,1.19));
    course(4.59,.07,.065,limestone);
    course(4.66,.115,.098,white);
    course(4.775,.04,.123,limestone);
    course(5.19,.058,.072,limestone);
    course(5.248,.115,.114,white);
    course(5.363,.077,.154,limestone);
    course(5.44,.052,.19,white);
    strip(end/2,5.492,end,h-5.492,.003,zinc);
    course(h-.073,.073,.136,iron);
    course(h-.054,.028,.147,zinc);
    for (let u=.45;u<end;u+=.85) panel(u,5.495,.022,h-5.57,.016,iron);
    for (let u=.085;u<end-.03;u+=.17) panel(u,5.19,.055,.055,.079,weathered);

    function opening(u,w,bars,index,grey=false) {
        const bottom = grey ? 1.95 : 1.74, top = grey ? 3.91 : 3.83;
        const surround = grey ? limestone : white, frame = grey ? white : joinery;
        const rail = grey ? 3.43 : 3.12;
        strip(u,bottom,w,top-bottom,.018,reveal);
        strip(u,bottom+.04,w-.115,top-bottom-.11,.028,frame);
        const step = (w-.184)/bars;
        for (let j=0;j<bars;j++) {
            const centre = u+step*(j-(bars-1)/2), tint = (index+j)%3;
            panel(centre,bottom+.108,step-.063,rail-bottom-.156,.042,panes[tint]);
            panel(centre,rail+.047,step-.063,top-rail-.188,.042,shadeRgb(sky,.57+.08*((index+j)%3)));
            // A soft reflection of the opposite wall across the lower panes.
            const l = centre-step/2+.034, r = centre+step/2-.034;
            const y = rail-.29-.075*(centre-u);
            detail.face4(point(l,y,.048),point(r,y-.075*(r-l),.048),
                point(r,rail-.051,.048),point(l,rail-.051,.048),reflected[tint],[nx,0,nz]);
            if (tint===1) panel(l+.06,bottom+.115,.069,rail-bottom-.165,.055,rgb('#827468'));
        }
        // Raised apron and rectangular head tablet between the two corbels.
        for (const s of [-1,1]) {
            ledge(u+s*(w/2+.071),bottom,.142,top-bottom+.04,.083,surround);
            panel(u+s*(w/2+.03),bottom,.023,top-bottom,.089,grey ? weathered : limestone);
        }
        ledge(u,bottom-.143,w+.29,.076,.099,grey ? weathered : limestone);
        ledge(u,bottom-.067,w+.42,.067,.165,surround);
        ledge(u,top,w+.3,.126,.107,surround);
        if (grey) {
            ledge(u,top+.24,w+.33,.072,.075,weathered);
            ledge(u,top+.312,w+.49,.075,.129,limestone);
            return;
        }
        strip(u,1.02,w+.24,.58,.022,limestone);
        panel(u,1.104,w+.112,.429,.042,groove);
        panel(u,1.131,w+.112,.392,.051,colour);
        for (const s of [-1,1]) {
            const a = u+s*(w/2+.042);
            ledge(a,top+.126,.178,.39,.075,limestone);
            ledge(a,top+.365,.196,.124,.129,white);
        }
        ledge(u,4.346,w+.28,.126,.092,white);
        ledge(u,4.472,w+.39,.063,.124,limestone);
        ledge(u,4.535,w+.48,.055,.153,white);
    }
    if (front) {
        opening(end*.185,1.54,3,0);
        opening(end*.43,1.09,2,1);
        opening(end*.572,1.09,2,2);
        opening(end*.827,1.54,3,3);
        for (const t of [.185,.827]) {
            strip(end*t,.335,.79,.235,.013,reveal);
            for (let j=-3;j<=3;j++) panel(end*t+j*.103,.335,.022,.235,.025,iron);
        }
    } else {
        opening(end*.315,1.21,2,0);
        opening(end*.657,1.21,2,1);
    }
    // The offset at the head follows the projecting cornice back to the gutter.
    for (const t of front ? [.303,.735] : [.486]) {
        const u = end*t;
        ledge(u,y0,.094,4.76-y0,.145,iron);
        panel(u+.012,y0,.037,4.76-y0,.147,zinc);
        for (const y of [.99,2.96,4.66]) ledge(u,y,.129,.043,.166,zinc);
        const n = [nx,0,nz];
        for (const [width,d,col] of [[.099,.199,iron],[.042,.203,zinc]]) {
            const a = u-width/2, b = u+width/2, base = d-.055;
            detail.face4(point(a,4.76,base),point(b,4.76,base),point(b,5.32,d),point(a,5.32,d),col,n);
            panel(u,5.32,width,h-5.32,d,col);
        }
    }

    if (front) {
        // No. 16 shares the roof footprint. Its weathered grey frieze and
        // simpler light sash windows stop at the boundary pier.
        const span = L-end, mid = end+span/2;
        panel(mid,y0,span,1.18-y0,0,weathered,wall,TILE.plain+16*7);
        panel(mid,1.18,span,h-1.18,0,plaster,wall,TILE.plain+16*6);
        ledge(mid,1.15,span,.083,.062,shade);
        ledge(mid,4.51,span,.08,.071,limestone);
        ledge(mid,4.835,span,.136,.117,limestone);
        ledge(mid,4.971,span,.07,.148,shade);
        ledge(mid,h-.068,span,.068,.079,weathered);
        ledge(end+.153,y0,.306,4.86-y0,.116,limestone);
        for (let j=0;j<5;j++) panel(end+.063+j*.045,1.21,.014,3.42,.12,weathered);
        ledge(end+.153,4.64,.37,.095,.143,weathered);
        ledge(end+.153,4.735,.43,.102,.172,limestone);
        for (let j=0;j<18;j++) {
            const u = end+.34+(j+.5)*(span-.34)/18;
            for (const s of [-1,1]) {
                const a = u+s*.076;
                detail.face4(point(u,4.71,.021),point(a,4.64,.021),point(u+s*.147,4.71,.021),
                    point(a,4.78,.021),shade,[nx,0,nz]);
                panel(a,4.693,.044,.034,.03,plaster);
            }
            panel(u,4.628,.023,.164,.025,limestone);
        }
        opening(end+span*.301,1.32,1,0,true);
        opening(end+span*.718,1.32,1,1,true);
    }
    return true;
}
