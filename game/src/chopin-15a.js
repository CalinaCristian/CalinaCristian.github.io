// Chopin 15A, 30B and the view through to Mozart. See research/chopin-15a.md.
// Work in the packed drive projection. Every point must still match before
// applying the photographed features, including the small step at 15A.
import { streetFrame } from './mosilor-yard.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { rgb } from './geobuild.js';

const infill='w1499433869',terraces='w159308369',hip='w39348955';
const sites={
    [infill]:{levels:3,h:9.65,rise:0,ring:[[199.5006,-77.07],[197.1013,-65.9457],[222.604,-60.4669],
        [222.9694,-62.145],[228.499,-60.9559],[230.5408,-70.4132]]},
    [terraces]:{levels:4,h:13.2,rise:1.25,ring:[[243.5781,-68.8352],[263.8134,-64.2121],
        [260.8341,-51.2096],[240.5988,-55.8216]]},
    [hip]:{levels:2,h:7.95,rise:2,ring:[[284.6207,-51.9209],[281.705,-40.3076],
        [267.8573,-43.7638],[270.773,-55.3882]]}
};
const oldPlot=[[82.0693,-54.1769],[84.9691,-69.0352],[123.1595,-61.6116],[120.2597,-46.7532]];
const iron='#36373a',oak='#a17453',bronze='#695541',blue='#56697c';
function fits(b,ring,tags){
    return !b.skip && !b.minH && !b.material && !b.assembly && !b.overlapCut && !b.passages?.length &&
        !b.holes?.length && !b.sourceColour && !b.sourceRoofColour && b.heightSourceCode===2 &&
        ![tags,b.roofProfile?.raw,b.roofProfile?.originalOSM].some(t=>t&&Object.keys(t).some(k=>
            /^(?:height|min_height|building:|roof:|demolished|construction)/.test(k))) &&
        b.ring?.length===ring.length && ring.every(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.002);
}

// Pinul Alb. The old roof is gone by Oct 2025. No claim for a wall
// finish here. A low ground patch lets the existing paths remain on top.
export function pinulAlbPlot(mb,b,tags) {
    if(b.sourceId!=='w39348475'||b.flags!==16||b.levels||b.h!==11.6||b.type||b.name||
        b.reviewedHeight||b.roofProfile?.heightSource!=='style estimate'||!fits(b,oldPlot,tags))return false;
    const [a,q,c,d]=b.ring;
    // A continuous, unmarked surface fading into the verges, kept below
    // sidewalks and clear of the street. The footprint no longer collides.
    const base=mb.vc;
    for(let i=0;i<=20;i++)for(let j=0;j<=8;j++){
        const u=i/20,v=j/8;
        const coord=k=>(a[k]*(1-u)+d[k]*u)*(1-v)+(q[k]*(1-u)+c[k]*u)*v;
        const edge=Math.min(i,j,20-i,8-j),grain=(i*137+j*73+i*j*7)%11;
        const dirt=rgb(grain<3?'#a6906e':grain<7?'#bba57d':'#988663');
        mb.v(coord(0),.079,coord(1),0,1,0,0,0,edge===0||edge===1&&grain<6?rgb('#727445'):dirt);
        if(i&&j){
            const k=base+i*9+j;
            mb.tri(k-10,k-1,k);
            mb.tri(k-10,k,k-9);
        }
    }
    return true;
}

function window(f,x,y,w,h,n=2,depth=0) {
    f.panel(x,y,w,h,depth+.018,iron);
    const pitch=(w-.065)/n;
    for(let j=0;j<n;j++) f.panel(x+pitch*(j-(n-1)*.5),y+.07,pitch-.052,h-.14,
        depth+.032,j%2?'#526069':'#474e53');
}

// Angled views show the wood soffit with three downlights. The rails
// use a single row of dark, reflective glass with a thin metal cap.
function balcony(f,left,right,y,depth,fascia,thick,lights) {
    const x=(left+right)/2,w=right-left;
    f.band(x,y,w,thick,depth,fascia);
    const {p,surface}=f;
    surface(p(left+.02,y-.01,.01),p(right-.02,y-.01,.01),
        p(right-.02,y-.01,depth-.025),p(left+.02,y-.01,depth-.025),lights?oak:fascia,0,-1,0);
    for(let j=0;j<3;j++){
        const m=left+w*(j+.5)/3;
        const light=(r,z,c)=>surface(p(m-r,z,depth*.52-r),p(m+r,z,depth*.52-r),
            p(m+r,z,depth*.52+r),p(m-r,z,depth*.52+r),c,0,-1,0);
        light(.104,y-.027,iron);
        light(.075,y-.045,'#f4e2be');
    }
}
function rail(f,left,right,y,d) {
    const x=(left+right)*.5,w=right-left;
    f.panel(x,y,w,.76,d,'#586671');
    f.panel(x,y+.61,w,.135,d+.015,'#889aa7');
    const panes=Math.max(3,Math.round(w/1.59));
    for(let j=1;j<panes;j++)f.panel(left+j*w/panes,y,.029,.77,d+.024,'#37495b');
    f.box(x,y+.76,w,.04,d+.03,.065,'#b3bdba');
    for(const end of [left,right])f.surface(f.p(end,y,.01),f.p(end,y,d),
        f.p(end,y+.77,d),f.p(end,y+.77,.01),blue,end===left?-1:1,0,0);
}

function entrance15(f,colour){
    const {w,H}=f, left=1.1,right=w-.53;
    f.panel(w/2,.18,w,H-.18,0,colour);
    for(let i=0;i<3;i++){
        const y=.31+i*3.01;
        f.panel((w-.47)/2,y,w-.47,2.18,.017,'#a2aeb6');
        for(let j=1;j<11;j++)f.panel((w-.47)/2,y+j*.198,w-.47,.025,.037,'#59636c');
        for(const x of [2.51,4.28,5.94,7.66]){
            const slim=x>4&&x<6;
            window(f,x,y+.093,slim?.53:1.36,2.03,slim?1:2,.042);
        }
        if(i===2)continue;
        balcony(f,left,right,y+2.76,1.27,iron,.27,true);
        rail(f,left+.134,right-.15,y+3.03,1.169);
        if(i)f.box(5.27,y+2.734,1.29,1.47,1.31,.22,colour);
        else{
            // Muted silhouette of the external AC behind the tinted rail.
            f.panel(5.26,y+3.099,1.04,.55,1.201,'#9ba4a6');
            for(let j=0;j<5;j++)f.panel(5.13,y+3.135+j*.096,.61,.044,1.214,'#647779');
        }
    }
    // Upper fascia continues down the north return. Upper canopy has a
    // light underside, unlike the two timber-lined balconies below it.
    f.band(w-.235,2.95,.47,H-2.95,1.375,colour);
    f.band(w-.235,.18,.47,2.77,.24,colour);
    balcony(f,.96,w,H-.38,1.415,colour,.35,false);
    f.box((w+.96)/2,H-.03,w-.96,.03,1.429,1.45,iron);
    f.band(w/2,.18,w,1.28,.255,'#dbd8d1');
    f.panel(w/2,.20,w-.06,.24,.27,'#9d9689');
    f.panel(.29,.20,.53,1.24,.281,iron);
    for(let j=0;j<10;j++)f.panel(.29,.21+j*.124,.47,.08,.31,'#808480');
    f.panel(2.17,1.14,.74,.26,.288,'#b7b7af');
    f.panel(2.17,1.18,.67,.20,.31,'#f0ebe2');
    f.panel(5.74,.186,5.74,.33,.304,'#514b45');
    f.panel(5.81,.186,5.56,.256,.32,'#958b7f');
    f.box(w/2,1.46,w,.053,.293,.37,iron);
    for(let i=0;i<2;i++)for(let j=0;j<4;j++)f.panel(.94+i*.51,.83+.16*j,.37,.083,.278,iron);
}

function corner30(f,k,colour){
    const {w,H}=f,street=k===3;
    f.panel(w/2,.18,w,H-.18,0,'#dedcd4');
    const span=street?w:6.92,hi=street?w+1.156:span;
    for(let i=0;i<4;i++){
        const y=.18+i*2.895;
        f.panel(span/2,y,span,2.85,.016,bronze);
        for(let j=1;j<10;j++)f.panel(span/2,y+j*.272,span,.025,.029,'#564638');
        for(let n=0;n<(street?4:2);n++)window(f,1.68+3.128*n,y+.23,2.3,2.51,2,.038);
        const x=street&&i<2?4.3:0;
        balcony(f,x,hi,y+2.42,1.156,colour,.46,false);
        if(i<3)rail(f,x+.042,hi-.045,y+2.9,1.067);
        if(street&&i<2)f.band(2.16,y+2.403,4.32,.527,.235,colour);
    }
    f.band(street?w-.121:.121,.18,.242,H-.18,.087,bronze);
    if(!street){
        windows(f,w-span,4,H-.18,span);
        return;
    }
    // Entry steps, dark rail and lower garage in the street photograph.
    f.band(.255,.18,.51,H-.18,.25,colour);
    f.panel(8.91,.71,1.94,1.86,.10,'#242222');
    for(const x of [8.46,9.34])f.panel(x,.815,.79,1.72,.123,'#586671');
    f.panel(8.91,.785,.06,1.74,.14,iron);
    f.box(9.13,1.09,.036,.64,.173,.089,'#bbb7ac');
    f.band(1.89,.18,3.78,1.67,.145,iron);
    for(let j=0;j<7;j++)f.panel(1.89,.26+.205*j,3.51,.14,.16,'#60615e');
    for(let j=0;j<4;j++)f.band(8.9,.18+j*.156,1.93,.156,.73-j*.152,'#b4aea4');
    for(let j=0;j<4;j++)f.box(4.39+j*.93,.18,.063,1.36,.517,.06,iron);
    for(let j=0;j<7;j++)f.panel(5.8,.31+j*.193,2.85,.041,.53,iron);
    f.band(10.29,.18,.51,1.78,.24,colour);
    // The intercom and separate red fire alarm beside the entrance.
    f.panel(10.29,1.1,.15,.4,.269,iron);
    f.panel(10.29,1.65,.164,.194,.267,'#ad3029');
}
function windows(f,w,n,H,start=0,d=0) {
    if(w<3)return;
    const count=Math.max(1,Math.floor(w/3.76));
    for(let j=0;j<n;j++)for(let i=0;i<count;i++)
        window(f,start+(i+.5)*w/count,.18+(j+.29)*H/n,1.54,1.55,2,d);
}

export function chopinHouse(mb,b,tone,y0,tags){
    const id=b.sourceId,site=sites[id],p=b.roofProfile;
    if(!site || !tone || y0!==.18 || !fits(b,site.ring,tags) || b.levels!==site.levels || b.h!==site.h ||
        p?.heightSource!=='street-level review estimate'||p.shape!==(site.rise?'hipped':'flat')||
        p.riseM!==site.rise || Math.abs(p.eavesM+site.rise-site.h)>.0001)return null;
    const roof=roofMesh(b.ring,[],p,triangulate);
    if(!roof?.faces?.length)return null;
    for(let k=0;k<b.ring.length;k++){
        const a=b.ring[k],q=b.ring[(k+1)%b.ring.length];
        const f=id===infill?streetFrame(mb,a,q,y0,0,p.eavesM):streetFrame(mb,q,a,y0,0,p.eavesM);
        const {w,H}=f;
        if(id===infill&&k===4)entrance15(f,tone);
        else if(id===terraces&&(k===2||k===3))corner30(f,k,tone);
        else {
            // Retain estimated secondary elevations. Only the upper west
            // strip behind the 30B gate has an observed ochre finish.
            f.panel(w/2,y0,w,H-y0,0,id===hip?'#d5c8af':'#d5d3cc');
            if(id===hip&&k===2)f.panel(w/2,3.18,w,H-3.18,.021,tone);
            if(id===infill&&k===3){
                for(let j=0;j<3;j++){
                    const y=.31+j*3.01;
                    f.panel(w/2,y,w,2.18,.012,'#a2aeb6');
                    for(let t=1;t<11;t++)f.panel(w/2,y+t*.198,w,.025,.034,'#59636c');
                    window(f,w*.44,y+.093,1.09,2.03,1,.043);
                }
            }else windows(f,w,site.levels,H-y0,0,id===hip&&k===2?.022:0);
        }
    }
    return roof;
}
