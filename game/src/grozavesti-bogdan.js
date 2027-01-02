// Street sections from Property INDEX, 28 October 2024. The sections on
// either side of the corner are separate addresses. See grozavesti-bogdan.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const sections={
    w539570247: [4.72,3.72,'hipped',0,[[762.3394,-505.1172],[771.9325,-516.2859],[780.7309,-508.7623],[771.1377,-497.5824]]],
    w1453379396: [5.1,4,'hipped',1,[[773.689,-568.8291],[754.5266,-544.669],[761.3936,-539.2458],[771.0106,-551.3592],[767.9188,-553.8041],[777.4643,-565.8397]]],
    w539570277: [3.3,3.3,'flat',3,[[749.6625,-493.6261],[764.2628,-481.2794],[758.9616,-475.0337],[744.3612,-487.3694]]]
};
export function bogdanFront(b) {
    const site=sections[b.sourceId], p=b.roofProfile;
    if (!site || !b.reviewedHeight || !b.reviewedNoShopfront || b.style!=='plain' || b.levels!==1 ||
        b.sourceColour || b.sourceRoofColour || b.skip || b.overlapCut || b.passages?.length ||
        b.holes?.length || b.minH || b.assembly) return false;
    const [h,eaves,shape,,ring]=site;
    return b.h===h && p?.totalM===h && p.shape===shape && p.eavesM===eaves &&
        b.ring.length===ring.length && ring.every(([x,z],i)=>Math.abs(b.ring[i][0]-x)<.0001 && Math.abs(b.ring[i][1]-z)<.0001);
}

const cream=rgb('#d6d1bc'), brown=rgb('#755036'), steel=rgb('#929598'), dark=rgb('#413837');
function cornice({box,detail},left,right,h) {
    const x=(left+right)/2;
    box(x,h-.14,right-left,.10,.42,dark,.177);
    box(x,h-.086,right-left,.083,.083,steel,.37);
    for (let p=left+.28;p<right-.08;p+=.72) box(p,h-.214,.082,.076,.346,brown,.153,detail);
}
function twelve({box,panel,detail},{y0,h,L},letter) {
    // Measured along the face from the party wall with Doamna Despina 12–14.
    panel(0,L,y0,.59,rgb('#554031'),.014,TILE.plain);
    const x=2.2;
    box(x,1.42,2,.17,.22,rgb('#a79476'));
    box(x,2.91,1.84,.12,.168,cream);
    panel(x-.8,x+.8,1.58,2.91,dark,.035);
    // The translucent blocks have dark mortar joints and a ridged centre.
    for (let i=0;i<5;i++) for (let j=0;j<5;j++) {
        const u=x-.787+i*.315, y=1.6+j*.259;
        const tone=shadeRgb(rgb('#777876'),.93+.045*((2*i+j)%4));
        panel(u,u+.295,y,y+.24,tone,.061);
        panel(u+.028,u+.267,y+.028,y+.21,shadeRgb(tone,.68),.078);
        box(u+.15,y+.033,.023,.168,.024,tone,.087,detail);
    }
    box(.16,y0,.135,h-y0-.16,.14,steel,.116);
    box(.16,h-.29,.141,.117,.345,steel,.19);
    box(4.48,2.57,.56,.214,.07,rgb('#19273e'));
    letter?.('12',4.48,2.677,.499,.208,.093,'#19273e','#ffffff');
    // Part of a low meter box is visible immediately below the enamel plate.
    box(3.82,.70,.92,.82,.18,steel);
    box(3.82,.77,.83,.69,.04,cream,.191);
    for (let i=0;i<7;i++) box(3.54+i*.09,1.358,.04,.06,.028,dark,.228,detail);
}
function thirteen({box,panel,detail},{y0,h,L},letter) {
    const end=L-1.27, x=end-1.68, pipe=end-.26;
    panel(0,L,y0,.69,rgb('#845136'),.016,TILE.plain);
    panel(x-.81,x+.81,1.19,2.79,brown,.045);
    panel(x-.64,x+.64,1.37,2.59,dark,.069);
    panel(x-.556,x+.556,1.43,2.50,steel,.083,TILE.glass);
    for (const u of [x-.55,x+.075,x+.55]) box(u,1.39,.056,1.18,.047,cream,.096);
    for (let i=0;i<7;i++) box(x-.46+i*.15,1.39,.014,1.18,.028,dark,.127,detail);
    box(x,1.32,1.34,.076,.186,cream,.09);
    box(pipe,y0+.26,.10,h-y0-.45,.113,steel,.131);
    box(pipe,h-.37,.103,.095,.338,steel,.207);
    box(pipe-.208,1.74,.19,.19,.062,cream);
    letter?.('13',pipe-.208,1.835,.184,.18,.078,'#f7f6ee','#192734');
    // Two-part service cabinet and conduit beside the gate.
    box(pipe-.57,.57,.403,.952,.225,steel);
    for (const y of [.60,1.058]) {
        box(pipe-.57,y,.364,.427,.04,cream,.23);
        box(pipe-.57,y+.195,.082,.087,.024,rgb('#b39b4d'),.26,detail);
    }
    const ochre=rgb('#956932');
    for (const u of [pipe-.055,pipe-.29]) box(u,1.074,.033,.91,.036,ochre,.075);
    box(pipe+.15,1.983,.91,.034,.039,ochre,.077);
    box(pipe-.164,1.061,.29,.034,.039,ochre,.077);
    const mid=(end+L)/2;
    panel(end,L,y0,1.91,dark,.041);
    for (let i=0;i<13;i++) box(end+.048+i*.098,y0,.084,1.85-y0,.050,rgb('#68403c'),.075);
    for (const y of [1.80,1.963]) box(mid,y,L-end,.05,.065,dark,.121);
    for (let j=0;j<5;j++) box(end+.102+j*.242,1.93,.027,.18,.04,dark,.114,detail);
}
function despina({box,panel,detail,mb},{y0,L,ax,az,bx,bz,nx,nz}) {
    // Edge 3 runs right to left as seen from the street. The rusted leaves
    // occupy only the left half. The adjoining dark bay carries the grille.
    const start=.464*L, end=L-.107, mid=(start+end)/2;
    panel(start,end,y0,3.08,dark,.039);
    const rust=rgb('#95674d');
    const pt=(u,y,d)=>[ax+(bx-ax)*u/L+nx*d, y, az+(bz-az)*u/L+nz*d];
    for (const u of [start,mid]) {
        const width=mid-start;
        // Vertex colour blends the darker oxidized areas beside the seam
        // into the upper leaves, and the faded paint at the bottom.
        let prev=[];
        for (let j=0;j<=10;j++) {
            const row=[];
            for (let i=0;i<=8;i++) {
                const x=u+.019+(width-.038)*i/8, y=y0+.027+(3.02-y0)*j/10;
                const dist=Math.abs(x-mid), noise=Math.sin(37*x+11*y)*Math.cos(13*x-21*y);
                const burn=Math.exp(-((dist-.47)**2/.104+(y-2.31)**2/.269));
                const tone=shadeRgb(rust,Math.max(.25,.61+.183*y-.74*burn+noise*(y>1.86 ? .45 : .192)));
                row.push(mb.v(...pt(x,y,.061),nx,0,nz,x/5,y/4,tone,TILE.plain));
                if (i && j) {
                    mb.tri(prev[i-1],row[i-1],row[i]);
                    mb.tri(row[i],prev[i],prev[i-1]);
                }
            }
            prev=row;
        }
        const hinge=u===start ? u+.12 : end-.12;
        for (const y of [.54,2.55]) box(hinge,y,.177,.08,.069,dark,.108,detail);
    }
    panel(end-.94,end-.09,.71,1.84,rgb('#bcb4aa'),.098,TILE.plain);
    panel(start+.52,start+1.04,.65,1.12,rgb('#aa8978'),.098,TILE.plain);
    panel(start+1.04,start+1.41,.78,1.16,rgb('#93503a'),.098,TILE.plain);
    panel(start-.76,start-.11,.83,1.43,rgb('#78645e'),.059,TILE.plain);
    panel(mid+.18,mid+.37,1.52,1.79,cream,.113);
    const rim=(a,r,d)=>pt(mid+r*Math.cos(a),1.32+r*Math.sin(a),d);
    for (let j=0;j<12;j++) {
        const a=j*Math.PI/6,b=(j+1)*Math.PI/6;
        mb.face4(rim(a,.074,.134),rim(b,.074,.134),rim(b,.096,.134),rim(a,.096,.134),steel,[nx,0,nz]);
        mb.face3(rim(a,.081,.122),rim(b,.081,.122),pt(mid,1.32,.122),rgb('#191716'),[nx,0,nz]);
    }
    box(start/2,1.98,start,.021,.036,dark,.033,detail);
    // Recessed glazing under the sheet edge with a continuous metal screen.
    panel(.127,1.90,2.02,2.944,dark,.034);
    for (let i=0;i<4;i++) panel(.174+.43*i,.54+.43*i,2.079,2.90,rgb('#8e7e61'),.063);
    for (let i=0;i<20;i++) box(.17+i*.088,2.05,.016,.873,.029,dark,.089,detail);
    for (let i=0;i<8;i++) box(1.01,2.117+i*.102,1.708,.017,.028,dark,.099,detail);
    const stone=rgb('#91877e');
    box(1.24,y0,2.28,.438,.36,stone,.178);
    box(1.24,y0+.41,2.29,.045,.37,dark,.18);
    box(1.24,y0+.44,2.31,.11,.079,stone,.327);
    box(.897,y0+.46,.30,.89,.301,stone,.164);
}
export function emitBogdan(b,tools,edge,col,letter) {
    const {L,y0,h,k}=edge;
    tools.panel(0,L,y0,h,col,0,TILE.plain);
    if (k!==sections[b.sourceId][3]) return;
    cornice(tools,0,L,h);
    if (b.sourceId==='w539570247') twelve(tools,edge,letter);
    else if (b.sourceId==='w1453379396') thirteen(tools,edge,letter);
    else despina(tools,edge);
}
