// Westbound on Lt. Aviator Marcel Andreescu. The street sequence, Cornescu
// plan and unobserved surfaces are documented in research/andreescu.md.
import { streetFrame } from './mosilor-yard.js';
import { rgb } from './geobuild.js';
import { roofFromFaces } from './dinamo-north.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';

const white='#e0dfd7', stone='#b2a692', lead='#625b55', iron='#3c3b39', dark='#383a3b', pane='#474e53';
const sites={
    w547626913:{ring:[[-340.798,596.712],[-339.455,608.848],[-328.555,607.636],[-329.898,595.501]],
        h:10.35,eaves:8.63,shape:'hipped',front:3,draw:corner},
    w1068718910:{ring:[[-372.815,572.619],[-369.725,588.288],[-362.003,586.777],[-365.085,571.107]],
        h:7.78,eaves:6.15,shape:'gabled',front:1,draw:loggia},
    w547626908:{ring:[[-383.422,574.097],[-380.832,589.111],[-371.528,587.510],[-374.126,572.497]],
        h:16.95,eaves:16.95,shape:'flat',front:1,draw:brickHouse},
    w1068718911:{ring:[[-362.567,571.007],[-359.5,587.533],[-348.298,585.466],[-349.958,576.52],[-354.423,577.342],[-355.83,569.763]],
        h:8.7,eaves:8.7,shape:'flat',front:1,draw:garages},
    w373440256:{ring:[[-360.485,603.736],[-352.517,602.436],[-349.18,622.806],[-357.14,624.106]],
        h:11.7,eaves:11.7,shape:'flat',front:0,draw:peach,reverse:true}
};

function opening(f,x,y,w,h,frame=white,glass=pane,d=0,n=2) {
    f.panel(x,y,w+.12,h+.09,d+.023,iron);
    f.panel(x,y+.021,w,h+.04,d+.044,frame);
    const pitch=(w-.07)/n;
    for(let i=0;i<n;i++) f.panel(x+pitch*(i-(n-1)*.5),y+.084,pitch-.053,h-.09,d+.062,glass);
    f.box(x,y-.065,w+.23,.075,d+.126,.144,stone);
}
function base(f,x,y,w,h,d,c) {
    f.panel(x,y,w,h,d,c);
    f.box(x,y+h-.105,w+.073,.104,d+.096,.116,lead);
}

// A trapezoidal stack of windows, with glazed returns and continuous spandrels.
function bay(f,x,w,y,step,rows,d,trim,frame) {
    const path=[[-w*.5,0],[-w*.32,d],[w*.32,d],[w*.5,0]];
    function part(lo,hi,c) {
        for(let i=0;i<3;i++) {
            const [a,z]=path[i],[b,v]=path[i+1];
            const pt=(t,Y)=>f.p(x+a+(b-a)*t,Y,z+(v-z)*t);
            const len=Math.hypot(z-v,b-a);
            f.surface(pt(0,lo),pt(1,lo),pt(1,hi),pt(0,hi),c,(z-v)/len,0,(b-a)/len);
        }
    }
    for(let j=0;j<rows;j++) {
        const h=y+j*step;
        part(h,h+step*.32,trim);
        part(h+step*.32,h+step*.345,frame);
        part(h+step*.345,h+step*.97,pane);
        part(h+step*.97,h+step,frame);
        for(const [a,z]of [...path,[0,d]]) f.box(x+a,h+step*.32,.074,step*.68,z+.047,.1,frame);
    }
    const lid=h=>path.map(([a,z])=>f.p(x+a,h,z));
    f.surface(...lid(y),lead,0,-1,0);
    f.surface(...lid(y+rows*step),stone,0,1,0);
}
function grille(f,x,y) {
    // The black guards bow out over the sill.
    for(let i=-3;i<=3;i++) {
        let last;
        for(const [t,d] of [[0,.135],[.32,.296],[.63,.137],[1.45,.137]]) {
            const next=[f.p(x+i*.162-.017,y+t,d),f.p(x+i*.162+.017,y+t,d)];
            if(last)f.quad(last[0],last[1],next[1],next[0],iron);
            last=next;
        }
    }
    for(const [t,d]of [[.03,.147],[.32,.31],[1.42,.16]])f.panel(x,y+t,1.22,.044,d,iron);
}

// Projecting eaves read from below street level as well as from above.
function canopy(f,l,x,r,y,high,front,rear,c) {
    for (const end of [l,r]) {
        const len=Math.hypot(end-x,high-y),nx=(end<x?-1:1)*(high-y)/len,ny=Math.abs(end-x)/len;
        const a=f.p(end,y,front),b=f.p(x,high,front);
        const z=f.p(end,y,rear),w=f.p(x,high,rear);
        f.surface(a,b,w,z,c,nx,ny,0);
        f.surface(a,b,w,z,'#5f5048',-nx,-ny,0);
        f.line(end,y-.059,x,high-.059,.128,front+.012,c);
        f.line(end,y-.14,x,high-.14,.056,front+.015,'#958172');
    }
}
function corner(f,col) {
    const w=f.w;
    base(f,w/2,.18,w,8.45,0,col);
    f.panel(w/2,.18,w,1.78,.013,'#8b7c70');
    bay(f,1.64,2.65,1.11,2.48,3,.7,'#968773',white);
    f.box(1.64,8.532,2.87,.085,.761,.777,lead);
    const a=f.p(.136,8.55,.726),b=f.p(3.135,8.55,.726),p=f.p(1.64,9.41,.726);
    f.quad(a,b,p,a,'#794b36');
    canopy(f,.136,1.64,3.135,8.55,9.41,.839,-1.36,iron);
    f.surface(f.p(.136,8.55,-1.36),f.p(3.135,8.55,-1.36),f.p(1.645,9.405,-1.36),f.p(1.635,9.405,-1.36),'#794b36',0,0,-1);
    const x=4.16;
    f.panel(x,.18,1.27,3.58,.037,iron);
    for(let i=0;i<12;i++) {
        const pt=t=>f.p(x+.635*Math.cos(t*Math.PI/12),3.76+.635*Math.sin(t*Math.PI/12),.037);
        const c=f.p(x,3.76,.037);
        f.quad(c,pt(i),pt(i+1),c,iron);
    }
    for(let i=-3;i<=3;i++)f.panel(x+i*.158,.28,.039,3.40+Math.sqrt(.40-(i*.158)**2),.065,'#68695f');
    for(const y of [1.42,3.57])f.panel(x,y,1.23,.073,.078,'#777369');
    for (const u of [6.45,9.15]) {
        f.panel(u,.18,2.57,2.07,.039,iron);
        f.panel(u,.23,2.41,1.91,.068,'#58473c');
        for(let j=-4;j<=4;j++)f.panel(u+j*.244,.23,.027,1.9,.09,iron);
    }
    f.band(7.8,2.25,5.64,.17,.26,lead);
    f.panel(7.8,2.42,5.64,.065,.018,'#9e8c76');
    for(const u of [5.96,7.81,9.66]) {
        opening(f,u,2.69,1.17,1.37,lead);
        grille(f,u,2.69);
    }
    for(const u of [7.47,9.22])opening(f,u,5.74,1.22,1.47);
    opening(f,4.72,5.09,1.54,2.11);
    f.band(4.67,4.94,3.04,.224,.68,stone);
    f.box(4.67,5.15,3.04,.63,.68,.133,col);
    for(const u of [3.21,6.13])f.box(u,5.15,.123,.63,.68,.681,col);
    for(const u of [3.21,4.67,6.13])f.box(u,5.77,.052,.395,.675,.063,iron);
    for(const u of [3.21,6.13])f.box(u,6.12,.055,.055,.67,.68,iron);
    f.box(4.67,6.12,3.01,.055,.68,.063,iron);
    for(const u of [3.03,w-.151])f.band(u,.22,.101,8.3,.18,lead);
}

function loggia(f,col) {
    const x=f.w/2;
    base(f,x,.18,f.w,5.97,0,col);
    f.panel(x,.18,f.w,.51,.018,'#977b68');
    for(const u of [1.67,4.07]) {
        f.panel(u,1.05,1.98,2.04,.035,'#dec7a9');
        opening(f,u,1.16,1.58,1.7,dark,'#353435',.033,1);
        for(let j=0;j<14;j++)f.panel(u,1.23+j*.117,1.5,.023,.113,'#494441');
    }
    opening(f,6.35,.27,1.12,2.58,lead,dark);
    f.band(x,3.39,5.9,.88,.52,col);
    f.band(x,4.25,5.95,.13,.56,stone);
    f.panel(x,4.36,5.82,1.78,.027,iron);
    for(const u of [x-1.38,x+1.38])opening(f,u,4.38,2.27,1.625,'#4b4138',pane,.037);
    for(const u of [x-2.79,x,x+2.79])f.band(u,4.37,.2,1.79,.48,col);
    const a=f.p(.034,6.136,.48),p=f.p(x,7.767,.48);
    f.quad(a,f.p(f.w-.034,6.136,.48),p,a,col);
    f.box(x,6.04,5.74,.105,.477,.49,lead);
    canopy(f,-.12,x,f.w+.12,6.1,7.78,.72,.002,'#64443a');
    f.band(f.w-.175,.2,.113,5.93,.18,lead);
}

function garages(f,col) {
    base(f,f.w/2,.18,f.w,8.52,0,col);
    f.panel(f.w/2,.18,f.w,.59,.013,lead);
    for(const x of [1.73,4.8]) {
        f.panel(x,.18,2.82,2.32,.029,iron);
        f.panel(x,.22,2.66,2.15,.049,'#aaa79e');
        for(let i=1;i<=7;i++)f.panel(x,.22+.27*i,2.66,.027,.074,lead);
    }
    opening(f,7.21,.26,1.11,2.33,lead,dark);
    opening(f,9.51,1.09,1.68,1.15);
    for (const y of [3.49,6.2]) {
        for(const x of [1.51,3.58,5.64])opening(f,x,y,1.46,1.52,white,'#92918c');
        f.panel(8.8,y-.35,4.48,2.33,.018,'#a49e94');
        opening(f,8.74,y-.23,2.74,1.97,'#635649');
        f.band(8.8,y-.49,4.55,.149,.769,stone);
        f.box(8.8,y-.34,4.55,.57,.75,.15,col);
        for(const x of [6.6,10.99])f.box(x,y-.34,.155,.57,.75,.73,col);
    }
}

function peach(f,col) {
    base(f,f.w/2,.18,f.w,11.52,0,col);
    f.panel(f.w/2,.18,f.w,.99,.015,lead);
    const buff='#cdaf88';
    bay(f,2.01,3.56,1.41,3.04,2,.64,buff,iron);
    bay(f,6.04,3.56,1.41,3.04,2,.64,buff,iron);
    for(const x of [2.01,6.04]) opening(f,x,8.52,2.68,1.92,iron);
    f.band(f.w/2,7.41,f.w+.02,.238,.71,buff);
    f.box(f.w/2,7.64,f.w,.78,.71,.16,col);
    f.box(f.w/2,10.93,f.w+.32,.71,.91,.946,buff);
    for (const u of [.2,4.03,f.w-.2])f.band(u,8.4,.28,2.54,.69,buff);
}

// Brick facing on the street end only. Set the pale upper floors back in two
// stages. The terraces and main cap form the same surface used by collision.
function brickHouse(mb,b,col) {
    const [nw,sw,se,ne]=b.ring, faces=[], colours=[];
    const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    function tier(low,high,start,end,finish) {
        const a=mix(sw,nw,start),z=mix(se,ne,start);
        const near=[a[0],high,a[1]],far=[z[0],high,z[1]];
        const u=mix(sw,nw,end),v=mix(se,ne,end);
        const left=[u[0],high,u[1]],right=[v[0],high,v[1]];
        faces.push([near,left,right],[near,right,far]);
        colours.push(rgb(lead),rgb(lead));
        const f=streetFrame(mb,a,z,.18,0,high);
        const side=(a,z)=>{
            const s=streetFrame(mb,a,z,.18,0,high);
            s.panel(s.w/2,low,s.w,high-low,0,finish);
            for(let y=low+1;y<high-1.55;y+=3.06)
                for(const u of [.24,.63])opening(s,s.w*u,y,1.57,1.37);
        };
        side(nw,a);
        side(z,ne);
        return f;
    }
    const buff='#cec3b1',f=tier(.18,9.36,0,.125,buff);
    const x=f.w/2;
    f.panel(x,.18,f.w,3.04,0,'#604a3c');
    for(const u of [1.69,4.72,7.74])opening(f,u,.26,2.54,2.64,iron,pane);
    for(const u of [.269,3.21,6.22,9.15])f.band(u,.18,.47,3.04,.62,buff);
    f.band(x,3.22,f.w,6.14,.662,col);
    // Shallow mortar courses are behind the openings and stop at the brick returns.
    for(let i=1;i<58;i++)f.panel(x,3.22+i*.105,f.w-.055,.014,.672,'#ac836c');
    for(const y of [4.17,7.21])
        for(const u of [1.47,3.65,5.83,8.01])opening(f,u,y,1.41,1.52,white,'#586671',.666);
    const middle=tier(9.36,12.42,.125,.218,buff);
    base(middle,x,9.36,middle.w,3.06,0,buff);
    for(let i=0;i<8;i++)opening(middle,.66+1.16*i,9.84,.995,1.49,white,'#75676b',0,1);
    const top=tier(12.42,b.h,.218,1,buff);
    base(top,x,12.42,top.w,b.h-12.42,0,buff);
    for(const u of [1.57,4.68,7.83])opening(top,u,13.03,2.01,1.67);
    top.band(x,15.12,top.w,.16,.302,stone);
    for(const u of [2.13,7.19])opening(top,u,15.68,1.34,.739);
    f.box(x,9.36,f.w,.122,.687,.755,stone);
    const rear=streetFrame(mb,ne,nw,.18,0,b.h);
    base(rear,rear.w/2,.18,rear.w,b.h-.18,0,buff);
    for(let y=1.12;y<14;y+=3.02)
        for(const u of [1.69,4.72,7.74])opening(rear,u,y,1.36,1.42);
    return {...roofFromFaces(faces,[],[],0),colours};
}

export function andreescuHouse(mb,b,col,y0) {
    const site=sites[b.sourceId];
    if (!site || y0!==.18 || b.minH || b.assembly || b.sourceColour || b.sourceRoofColour ||
        b.holes?.length || b.overlapCut || b.passages?.length || b.h!==site.h || b.heightSourceCode===0 ||
        b.roofProfile?.shape!==site.shape || b.roofProfile.eavesM!==site.eaves ||
        b.ring?.length!==site.ring.length || site.ring.some(([x,z],i)=>
            Math.hypot(b.ring[i][0]-x,b.ring[i][1]-z)>.002))return null;
    if (site.draw===brickHouse)return brickHouse(mb,b,col);
    const roof=roofMesh(b.ring,[],b.roofProfile,triangulate);
    if (!roof?.faces?.length) return null;
    const h=site.eaves;
    for (let k=0;k<b.ring.length;k++) {
        const a=b.ring[k],z=b.ring[(k+1)%b.ring.length];
        const f=streetFrame(mb,site.reverse?z:a,site.reverse?a:z,.18,0,h);
        if(k===site.front) {site.draw(f,col);continue;}
        base(f,f.w/2,.18,f.w,h-.18,0,col);
        if (site.draw===corner && k===2) {
            for(let y=2.68;y<7;y+=3.06) {
                for(const x of [1.82,4.71,7.61])opening(f,x,y,1.49,1.59);
                f.band(7.08,y-.68,5.74,.19,.73,stone);
                f.box(7.08,y-.49,5.74,.72,.733,.16,col);
            }
            f.panel(f.w/2,.18,f.w,1.78,.013,'#8b7c70');
        } else if (site.draw===peach && k===1) {
            for(const y of [1.98,5.02,8.55]) {
                for(const x of [3.34,9.72,15.18])opening(f,x,y,1.48,1.72,iron);
                f.band(3.34,y-.59,4.65,.17,.64,stone);
                f.box(3.34,y-.42,4.65,.705,.64,.165,'#cdaf88');
                for(const x of [1.085,5.595]) f.box(x,y-.42,.142,.705,.64,.655,'#cdaf88');
            }
        } else {
            // The west and rear openings are estimates. Keep the short
            // internal returns of the L-shaped house and the gable flank solid.
            if(f.w<5 || (site.draw===loggia && k!==3) || (site.draw===garages && k===2))continue;
            const pitch=f.w/Math.max(1,Math.floor(f.w/3.7));
            for(let y=1.14;y<h-1.42;y+=3.07)
                for(let x=pitch/2;x<f.w;x+=pitch)opening(f,x,y,1.48,1.3);
        }
    }
    return roof;
}
