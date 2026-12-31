// Street-facing edges in the Floreasca district. See research/barbu-bizet.md.
// The street side of 159 and 161 has an OSM node at the front door. Span
// both edges once and leave all the other edges to the normal wall builder.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const sites = {
    w438983853: { edges:[1], start:2, end:1, top:5.8, shape:'hipped', levels:2, draw:paired,
        points:[[391.05,-329.33],[407.30,-325.94],[398.50,-283.91],[386.31,-286.45],[393.48,-320.73],[389.43,-321.57]] },
    w39349666: { edges:[3,4,0], start:0, end:3, top:9.6, shape:'gabled', levels:3, draw:office,
        points:[[413.44,-335.19],[387.47,-341.20],[391.78,-359.81],[417.75,-353.80],[415.51,-344.14]] },
    w39349665: { edges:[0,1], start:2, end:0, top:6.4, shape:'gabled', levels:2, draw:stair,
        points:[[421.52,-376.99],[419.80,-369.38],[416.57,-355.07],[400.34,-358.72],[405.29,-380.65]] }
};

export function barbuFront(b) {
    const s=sites[b.sourceId];
    return s && !b.minH && !(b.flags&1) && !b.assembly && !b.overlapCut && !b.passages?.length &&
        !b.holes?.length && !b.sourceColour && b.levels===s.levels && b.roofProfile?.shape===s.shape &&
        Math.abs(b.roofProfile.eavesM-s.top)<.01 && b.ring.length===s.points.length &&
        s.points.every(([x,z],i)=>Math.hypot(b.ring[i][0]-x,b.ring[i][1]-z)<.025) ? s : null;
}

const stone=rgb('#908982'), pale=rgb('#e7e3d9'), iron=rgb('#323739'), green=rgb('#36564b');
const timber=rgb('#673e2c'), pane=rgb('#a3b6be'), zinc=rgb('#88877f'), dark=rgb('#36495a');
const plaster=TILE.plain+6*16;

// The horizontal coordinate increases to the viewer's right. Distance is
// positive out of the wall. Keep silhouettes in the solid mesh at every LOD.
function facade(mb,detail,a,b) {
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]), nx=(a[1]-b[1])/L, nz=(b[0]-a[0])/L;
    const yaw=Math.atan2(nx,nz);
    const at=(x,d)=>[a[0]+x*nz+d*nx,a[1]-x*nx+d*nz];
    const point=(x,y,d)=>{const [X,Z]=at(x,d);return [X,y,Z];};
    function panel(x,y,w,h,c,d=0,tile=-1,m=mb) {
        m.wall(...at(x-w/2,d),...at(x+w/2,d),y,y+h,nx,nz,c,0,w/4.2,0,h/3,tile);
    }
    function box(x,y,w,h,t,c,d=0,m=mb) {
        const [X,Z]=at(x,d+t/2);
        m.box(X,y,Z,w,h,t,yaw,c);
    }
    const trim=(x,y,w,h,t,c,d=0)=>box(x,y,w,h,t,c,d,detail);
    function window(x,y,w,h,frame,variant,d=0) {
        panel(x,y-.05,w+.14,h+.12,frame,d+.016);
        const u=(variant%4+.5)/4, v=(Math.floor(variant/4)%2+.5)/2;
        mb.wall(...at(x-w/2,d+.038),...at(x+w/2,d+.038),y,y+h,nx,nz,pane,
            u-.069,u+.069,v-.098,v+.098,11);
        trim(x,y-.089,w+.22,.069,.13,zinc,d+.006);
    }
    // Steps must start inside the building line. The OSM frontage of the
    // office is almost flush with the modelled street.
    function recess(x,w,y0,top,depth,steps,landing,c) {
        const l=x-w/2,r=x+w/2;
        for (const [u,sign] of [[l,1],[r,-1]]) {
            mb.face4(point(u,y0,0),point(u,top,0),point(u,top,-depth),point(u,y0,-depth),
                c,[sign*nz,0,-sign*nx]);
        }
        mb.face4(point(l,top,0),point(r,top,0),point(r,top,-depth),point(l,top,-depth),c,[0,-1,0]);
        panel(x,landing,w,top-landing,shadeRgb(c,.73),-depth);
        const rise=(landing-y0)/steps;
        for(let j=0;j<steps;j++) box(x,y0+j*rise,w,rise,depth-j*(depth-.41)/steps,stone,-depth);
    }
    return {mb,detail,L,nx,nz,point,panel,box,trim,window,recess};
}

export function emitBarbuFront(mb,detail,b,s,k,wall,y0) {
    if (!s.edges.includes(k)) return false;
    if (k===s.edges[0]) s.draw(facade(mb,detail,b.ring[s.start],b.ring[s.end]),wall,s.top,y0);
    if (s.draw===office && k===0) {
        const {L,panel}=facade(mb,detail,b.ring[1],b.ring[0]);
        panel(L/2,y0,L,s.top-y0,wall);
        for (let j=0;j<3;j++) panel(L/2,1.36+3.1*j,L,1.43,pale,.019);
        for (const x of [L*.73,L*.75]) for(let j=0;j<12;j++)
            panel(x,.48+j*.72,.23,.41,zinc,.045,-1,detail);
    }
    return true;
}

function paired({L,panel,window,box,trim,detail},wall,h,y0) {
    // The two addresses share one L-shaped OSM way. The return on the
    // courtyard side sets the length of the ochre two-row section.
    const split=L-7.92, ochre=rgb('#cfb280');
    panel(L/2,y0,L,.51-y0,stone);
    panel(split/2,.51,split,h-.51,wall,0,plaster);
    panel((split+L)/2,.51,L-split,h-.51,ochre,0,plaster);
    for (let i=0;i<10;i++) {
        const x=(i+.5)*split/10, loggia=i===2 || i===7;
        window(x,.58,1.24,1.01,stone,i);
        if (i%3!==0) for (let j=-2;j<=2;j++) panel(x+j*.232,.56,.028,1.08,iron,.088,-1,detail);
        for (let row=0;row<2;row++) {
            const y=1.98+row*1.86, frame=(row+i)%4===0 ? timber : pale;
            if (!loggia) window(x,y+.22,1.53,1.13,frame,i+row*3);
            else {
                box(x,y,2.59,.16,.79,stone);
                box(x,y+.16,2.39,1.66,.68,shadeRgb(wall,.93));
                window(x,y+.49,2.19,1.21,row===0 ? pale : timber,i,.68);
                for (const off of [-.55,0,.55]) trim(x+off,y+.48,.045,1.23,.045,frame,.735);
                if (row===0) {
                    trim(x,y+.76,2.45,.052,.05,iron,.79);
                    for (let j=-6;j<=6;j++) panel(x+j*.19,y+.15,.026,.61,pale,.802,-1,detail);
                }
            }
        }
    }
    for (const x of [split+2.08,L-2.06]) for(const y of [1.14,3.83]) {
        window(x,y,2.05,1.33,timber,4);
        trim(x,y+1.36,2.28,.125,.105,timber);
    }
    for (const x of [split+.12,L-.22]) trim(x,.23,.094,h-.23,.11,timber);
    box((split+L)/2,3.36,L-split,.098,.073,shadeRgb(ochre,.76));
    box(L/2,h-.18,L,.18,.32,shadeRgb(wall,.63));
}

function stair({L,panel,window,box,trim,recess},wall,h,y0) {
    const centre=14.67;
    const side=1.22;
    for (const [a,b] of [[0,centre-side],[centre+side,L]]) {
        panel((a+b)/2,y0,b-a,.79-y0,stone);
        panel((a+b)/2,.79,b-a,h-.79,wall,0,plaster);
    }
    panel(centre,3.12,2*side,h-3.12,wall,0,plaster);
    for (let row=0;row<2;row++) {
        const y=1.27+2.79*row;
        for (const x of [1.84,4.02,11.5,17.66,19.76])
            window(x,y,x===11.5?1.05:1.41,1.52,pale,row*3+Math.floor(x));
        window(7.83,y,2.38,1.56,pale,row+2);
    }
    box(7.83,3.59,5.4,h-3.59,.69,shadeRgb(wall,1.07));
    window(7.83,4.06,2.86,1.54,pale,2,.69);
    for (const x of [4.02,11.5]) {
        box(x,3.66,1.8,.13,.75,stone);
        box(x,3.79,1.72,.79,.71,green);
        for(let i=-5;i<=5;i++) trim(x+i*.148,3.81,.029,.76,.046,shadeRgb(green,1.43),.71);
    }
    recess(centre,2*side,y0,3.12,1.25,4,.79,pale);
    box(centre,3.12,2.74,.16,.12,pale);
    for (const x of [centre-1.29,centre+1.29]) box(x,.79,.14,2.33,.12,pale);
    panel(centre,.79,2.14,2.14,timber,-1.22);
    for (const x of [centre-.5,centre+.5]) panel(x,1.04,.87,1.69,dark,-1.20);
    for(let i=-1;i<=1;i++) for(let j=0;j<5;j++)
        panel(centre+i*.53,3.56+j*.50,.27,.31,iron,.025);
    box(L/2,h-.17,L,.17,.27,zinc);
}

function office({L,point,panel,box,trim,nx,nz,mb,recess},wall,h,y0) {
    const glass=rgb('#497da0'), joint=rgb('#273d51');
    const left=3.64,right=L-1.07,width=right-left;
    const entry=9.20, l=entry-2.59,r=entry+2.59;
    panel(l/2,y0,l,h-y0,wall);
    panel((r+L)/2,y0,L-r,h-y0,wall);
    panel(entry,3.08,r-l,h-3.08,wall);
    for(let j=0;j<8;j++) {
        const w=width/8, a=left+j*w+.034,b=a+w-.068;
        const c=shadeRgb(glass,.86+.073*(j%4));
        panel((a+b)/2,3.08,b-a,2.13,c,.038);
        for (const [u,v] of [[a,Math.min(l,b)],[Math.max(r,a),b]])
            if(v>u) panel((u+v)/2,.84,v-u,2.24,c,.038);
    }
    for(const y of [3.08,3.76,5.12]) box((left+right)/2,y,width,.072,.104,joint);
    for(let j=0;j<8;j++) panel(left/2,1.02+j, left,.038,zinc,.022);
    for(const x of [1.12,2.38]) panel(x,y0,.043,h-y0,zinc,.025);
    // Bowed curtain wall above the doors. Close the soffit and upper
    // return of every segment all the way back to the source wall.
    const depth=t=>.13+1.31*4*t*(1-t);
    for(let i=0;i<12;i++) {
        const a=i/12,b=(i+1)/12,p=left+width*a,q=left+width*b;
        const z=depth(a),w=depth(b),bottom=5.21;
        const face=(lo,hi,col,d)=>mb.face4(point(p,lo,z+d),point(q,lo,w+d),
            point(q,hi,w+d),point(p,hi,z+d),col,[nx,0,nz]);
        face(bottom,h,shadeRgb(glass,1.02+.21*Math.cos((a-.24)*6)),0);
        for(const y of [bottom,7.49,h-.11]) face(y,y+.10,joint,.023);
        box(p,bottom,.057,h-bottom,.085,joint,z-.02);
        for(const y of [bottom,h]) mb.face4(point(p,y,0),point(q,y,0),point(q,y,w),point(p,y,z),
            y===h ? wall : zinc,[0,y===h?1:-1,0]);
    }
    for (const x of [left,right]) box(x,.83,.32,h-.83,.32,wall);
    recess(entry,r-l,y0,3.08,1.73,5,.84,wall);
    box(entry,.84,4.37,2.22,.144,joint,-1.72);
    for(const x of [entry-1.04,entry+1.04]) {
        panel(x,.92,1.93,1.99,dark,-1.55);
        trim(x+Math.sign(entry-x)*.83,1.48,.06,.84,.12,pale,-1.54);
    }
    for(const x of [entry-2.36,entry+2.36]) {
        for(let i=0;i<3;i++) trim(x,.26+.27*i,.048,.96,.048,pale,-.16-i*.61);
        for(let j=0;j<2;j++) mb.face4(point(x,1.22-.28*j,-.09),point(x,1.76-.28*j,-1.35),
            point(x,1.81-.28*j,-1.35),point(x,1.27-.28*j,-.09),pale,[-Math.sign(x-entry)*nz,0,Math.sign(x-entry)*nx]);
    }
}
