// See research/robescu-corner.md for photo keys, roof evidence and uncertainties.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { roofFromFaces } from './dinamo-north.js';
import { robescuOutline, robescuPair } from './robescu-plan.js';

const chalk=rgb('#eee8dc'), trim=rgb('#d9d3c8'), dark=rgb('#302c2a'),
    oak=rgb('#603e30'), slate=rgb('#56595b'), brass=rgb('#a8936b'),
    iron=rgb('#434847'), pane=rgb('#414b50'), blue=rgb('#596769'),
    stone=rgb('#baad9a'), clay=rgb('#925438'), plaster=rgb('#dcd3c1');

function grille(f,x,y,w,h,n,frame,glass,offset=.044) {
    f.panel(x,y,w,h,frame,offset);
    for(let j=0;j<n;j++) {
        const s=x+w*((j+.5)/n-.5);
        f.panel(s,y+.049,w/n-.064,h*.71-.054,glass,offset+.018);
        f.panel(s,y+h*.71+.051,w/n-.064,h*.29-.093,shadeRgb(glass,1.17),offset+.018);
    }
}

// A glazed fan light and a separate projecting archivolt, both following
// the same ellipse. The outer edge overlaps the vertical trim at the spring.
function arch(f,x,y,r,h,t,c,glass,off=.085) {
    const pt=(i,a,b,d)=>[x+a*Math.cos(Math.PI*i/12),y+b*Math.sin(Math.PI*i/12),d];
    for(let j=0;j<12;j++){
        f.triangle([[x,y,off],pt(j,r,h,off),pt(j+1,r,h,off)],glass);
        f.surface([pt(j,r,h,off+.025),pt(j,r+t,h+t,off+.025),
            pt(j+1,r+t,h+t,off+.025),pt(j+1,r,h,off+.025)],c);
    }
}

function ac(f,x,y,d=0) {
    f.box(x,y,.72,.48,.31,trim,d);
    f.panel(x-.085,y+.04,.39,.4,slate,d+.322);
    for(let j=0;j<6;j++)f.panel(x-.085,y+.059+j*.063,.394,.016,stone,d+.333);
    f.panel(x+.228,y+.339,.119,.043,blue,d+.323);
}

function motif(f,x,y,w,h,c,d) {
    const a=w/2,b=h/2;
    f.surface([[x-a,y,d],[x,y+b,d],[x+a,y,d],[x,y-b,d]],c);
}

// The high centre opening is four lights wide. The two older casements
// on the Calomfirescu side retain their dark timber frames.
function blueWindow(f,x,timber,centre=false) {
    const w=centre?2.26:1.19, y=1.79, h=2.07;
    f.panel(x,y-.044,w+.224,h+.104,slate,.042);
    f.panel(x,y-.02,w+.171,h+.069,trim,.058);
    grille(f,x,y,w,h,centre?4:2,timber?oak:chalk,timber?pane:blue,.08);
    f.panel(x,1.19,w+.15,.52,trim,.036);
    f.panel(x,1.218,w+.093,.462,rgb('#c4ced9'),.052);
    f.box(x,1.704,w+.291,.082,.16,chalk);
    f.box(x,1.639,w+.171,.065,.114,trim);
    f.box(x,3.884,w+.348,.098,.153,trim);
    f.box(x,3.982,w+.439,.052,.202,chalk);
    for(const k of [-1,1]){
        const a=x+k*(w/2+.11);
        f.box(a,3.21,.117,.674,.117,chalk);
        f.box(a,3.122,.169,.105,.149,trim);
        motif(f,a,3.065,.135,.218,chalk,.155);
        for(let j=0;j<3;j++)motif(f,a,3.331+j*.2,.106,.177,stone,.124);
    }
    motif(f,x,4.045,centre?.53:.32,centre?.69:.5,trim,.219);
    motif(f,x,4.075,centre?.33:.222,centre?.43:.3,chalk,.234);
    if(!centre)return;
    f.panel(x,4.11,2.76,.641,trim,.046);
    f.panel(x,4.147,2.68,.567,rgb('#98a8b9'),.059);
    for(const k of [-1,1]){
        for(let j=0;j<5;j++){
            const s=x+k*(.321+.201*j);
            motif(f,s,4.39+.056*(j%2),.237,.252,chalk,.136);
        }
        f.box(x+k*1.603,1.09,.468,4.42,.033,rgb('#b1bfcd'));
        f.box(x+k*1.603,4.13,.29,1.24,.154,trim);
        for(const u of [-.075,.075])f.box(x+k*1.603+u,4.294,.056,.73,.036,chalk,.153);
        motif(f,x+k*1.603,5.163,.388,.455,chalk,.213);
    }
    motif(f,x,4.372,.477,.63,chalk,.179);
    f.box(x,4.848,2.8,.447,.094,trim);
    for(let j=-3;j<=3;j++){
        const a=x+j*.385;
        arch(f,a,4.884,.154,.169,.042,chalk,slate,.11);
        motif(f,a+.176,4.827,.098,.235,chalk,.152);
    }
}

function frieze(f,front) {
    const x=f.L/2;
    f.box(x,5.47,f.L+.25,.144,.324,trim);
    f.box(x,5.614,f.L+.376,.088,.429,slate);
    f.box(x,5.702,f.L+.451,.118,.484,iron);
    f.box(x,4.855,f.L,.048,.096,chalk);
    f.box(x,5.312,f.L,.058,.115,chalk);
    const n=Math.round(f.L/.54);
    for(let j=0;j<n;j++)f.box((j+.5)*f.L/n,5.36,.097,.14,.314,chalk);
    const count=front?9:7;
    for(let i=0;i<count;i++){
        if(front && i===4)continue;
        const s=f.L*(i+.5)/count, w=f.L/count-.047;
        f.panel(s,4.902,w,.41,trim,.041);
        f.panel(s,4.938,w-.119,.339,i%2?dark:rgb('#819087'),.058);
        if(i%2){
            for(const k of [-1,1]){
                const a=s+k*w*.225, l=w*.197;
                for(const v of [-1,1]){
                    const b=5.107-v*.169,c=5.107+v*.169;
                    f.surface([[a-l-.062,b,.076],[a-l+.062,b,.076],[a+l+.062,c,.076],[a+l-.062,c,.076]],chalk);
                }
            }
        }else{
            for(const k of [-1,0,1])motif(f,s+k*w*.266,5.103,.295,.263,k?brass:stone,.075);
        }
    }
}

// Small terracotta pots sit on the steps, clear of the central route.
function planter(f,x,y,d) {
    const leaves=rgb('#586338'), pot=rgb('#9c593d');
    f.box(x,y,.178,.148,.182,pot,d-.091);
    f.box(x,y+.133,.209,.044,.214,clay,d-.107);
    for(const k of [-1,0,1]) {
        f.triangle([[x-.051,y+.155,d],[x+.048,y+.155,d],[x+k*.167,y+.349-.049*Math.abs(k),d-.011]],leaves);
        f.triangle([[x,y+.155,d-.051],[x,y+.155,d+.051],[x-.024,y+.348-.042*Math.abs(k),d+k*.162]],leaves);
    }
}

function entrance(f) {
    const x=f.L-2.357;
    f.panel(x,.946,3.722,2.383,slate,.07);
    grille(f,x,.978,3.475,2.34,8,iron,blue,.097);
    arch(f,x,3.318,1.741,1.079,.167,trim,blue,.106);
    f.panel(x,3.811,3.075,.044,iron,.134);
    for(let i=-3;i<=3;i++) {
        const a=i*.429;
        f.panel(x+a,3.31,.039,1.078*Math.sqrt(1-(a/1.74)**2),iron,.143);
    }
    f.box(x,3.25,3.53,.074,.151,iron);
    for(const k of [-1,1]){
        f.box(x+k*1.842,.96,.22,2.351,.249,chalk);
        f.box(x+k*1.842,3.175,.31,.193,.31,trim);
        f.box(x+k*1.303,.016,1.144,1.707,.302,trim);
        f.panel(x+k*1.303,1.075,.963,.537,rgb('#c3cbd2'),.317);
        f.box(x+k*1.303,1.72,1.176,.083,.367,chalk);
        f.panel(x+k*.096,1.85,.036,.224,brass,.145);
        for(let j=0;j<3;j++)motif(f,x+k*(.34+.249*j),4.57-.037*j,.286,.242,chalk,.142);
    }
    motif(f,x,4.607,.416,.453,trim,.161);
    planter(f,x-.959,.593,1.031);
    planter(f,x+.93,.403,1.316);
    planter(f,x+.952,1.804,.161);
    for(let j=0;j<5;j++) {
        f.box(x,.017+j*.19,2.416-j*.138,.19,1.685-j*.283,stone);
        f.box(x,.168+j*.19,2.497-j*.138,.045,1.743-j*.283,trim);
    }
}

function house(f,i,c) {
    const x=f.L/2;
    f.panel(x,0,f.L,1.052,shadeRgb(c,.78),.013);
    f.box(x,.997,f.L,.064,.103,slate);
    f.box(x,1.063,f.L,.069,.119,trim);
    if(i!==1 && i!==2){
        f.box(x,5.626,f.L,.189,.205,slate);
        return;
    }
    frieze(f,i===1);
    if(i===2){
        blueWindow(f,3.481,false);
        entrance(f);
        // Paving from the iron gate along the east elevation. Leave the
        // planting strip against the wall and stop short of the rear wing.
        const paving=rgb('#a69e93'), joint=rgb('#726d65');
        f.box(5.78,-.019,11.56,.063,1.63,joint,.618);
        for(let j=0;j<17;j++)for(const k of [0,1]){
            f.box(.34+j*.68,.043,.671,.011,.805,shadeRgb(paving,1-.033*((j+2*k)%3)),.623+.814*k);
        }
        return;
    }
    for(const k of [-1,1]){
        for(const d of [3.785,6.32]){
            const s=x+k*d;
            blueWindow(f,s,k<0);
            f.panel(s,.326,.791,.48,slate,.047);
            grille(f,s,.371,.621,.384,4,iron,dark,.064);
        }
        f.box(x+k*(x-.216),.164,.086,5.333,.111,slate);
    }
    blueWindow(f,x,false,true);
    for(const y of [2.442,3.041])ac(f,x+1.591,y);
    f.panel(f.L-.693,1.904,.329,.217,slate,.06);
}

function balcony(f,x,w,n) {
    f.box(x,3.844,w+.122,.239,1.116,stone);
    f.box(x,4.083,w,.742,.204,trim,.867);
    f.box(x,4.825,w+.051,.063,.278,stone,.83);
    for(const k of [-1,1]){
        f.box(x+k*(w/2-.102),4.083,.204,.741,.866,trim);
        f.box(x+k*(w/2-.102),4.824,.263,.063,.83,stone);
    }
    for(let j=0;j<n;j++){
        const a=x+w*((j+.5)/n-.5), l=w/n-.432;
        f.panel(a,4.274,l,.393,dark,1.084);
        for(let v=0;v<4;v++){
            const s=a+l*((v+.5)/4-.5);
            motif(f,s,4.467,l/4,.36,stone,1.095);
            motif(f,s,4.467,l/4-.13,.229,dark,1.103);
        }
        for(const k of [-1,1]){
            const b=a+k*l*.454;
            f.box(b,3.639,.233,.206,.951,stone);
            f.box(b,3.457,.222,.182,.568,stone);
        }
    }
}

// Top windows have two pitched shoulders. The ground-floor arches are round.
function upright(f,x,base,balustrade=false,sash=oak) {
    const w=1.121;
    f.panel(x,4.073,1.476,4.706,stone,.031);
    for(const k of [-1,1]){
        for(let j=0;j<6;j++)f.panel(x+k*.771,4.21+j*.766,.118,.333,stone,.032);
    }
    const sill=balustrade?4.12:4.532;
    grille(f,x,sill,w,6.214-sill,2,sash,pane,.06);
    f.box(x,sill-.095,1.336,.093,.141,stone);
    f.box(x,6.325,1.366,.092,.148,trim);
    for(const k of [-1,0,1]){
        motif(f,x+k*.341,6.651,.292,.26,trim,.074);
        motif(f,x+k*.341,6.651,.158,.155,stone,.084);
    }
    f.box(x,6.856,1.282,.092,.123,trim);
    grille(f,x,6.95,w,1.342,2,sash,blue,.063);
    for(const k of [-1,1]){
        f.surface([[x,8.543,.078],[x+k*.561,8.286,.078],[x+k*.561,8.407,.078],[x,8.672,.078]],dark);
        f.triangle([[x,8.543,.082],[x+k*.559,8.286,.082],[x,8.286,.082]],blue);
    }
    if(!base)return;
    f.panel(x,1.51,1.624,1.321,stone,.048);
    grille(f,x,1.56,w,1.266,2,oak,pane,.066);
    arch(f,x,2.82,.558,.539,.192,stone,pane,.102);
    f.box(x,1.477,1.33,.085,.137,trim);
    f.box(x,.964,1.363,.097,.177,stone);
    grille(f,x,.364,1.012,.597,4,iron,dark);
}

function doorway(f,x) {
    f.panel(x,.158,1.398,2.633,dark,.065);
    for(const k of [-1,1]){
        f.panel(x+k*.304,.248,.571,1.974,oak,.091);
        f.panel(x+k*.304,.385,.44,1.671,dark,.109);
        f.panel(x+k*.304,2.278,.55,.309,pane,.092);
        f.box(x+k*.864,2.224,.102,.582,.451,oak);
    }
    f.box(x,.012,1.543,.16,.34,stone);
    f.box(x,2.733,2.472,.071,.978,oak);
    f.surface([[x-1.242,2.804,.978],[x+1.242,2.804,.978],[x+.779,3.475,0],[x-.779,3.475,0]],clay,[0,1,0]);
    for(const k of [-1,1])f.triangle([[x+k*1.242,2.804,.978],[x+k*1.242,2.804,0],[x+k*.779,3.475,0]],clay);
    for(let j=1;j<6;j++)f.box(x,2.798+j*.111,2.462-j*.155,.037,.058,oak,.949-j*.163);
}

function dormer(f,x) {
    // The street slope reaches 10.1 m just behind the gutter.
    f.box(x,9.896,1.396,.773,1.749,oak,-2.743);
    f.panel(x,10.084,1.247,.527,trim,-.981);
    for(const k of [-1,1])f.panel(x+k*.297,10.128,.509,.424,pane,-.961);
    f.box(x,10.657,1.756,.079,2.229,dark,-2.901);
    f.box(x,10.736,1.789,.052,2.286,clay,-2.932);
}

function corner(f,i,c) {
    const x=f.L/2;
    f.panel(x,0,f.L,1.534,shadeRgb(c,.88),.016);
    f.box(x,1.402,f.L,.098,.102,stone);
    f.box(x,3.592,f.L,.102,.119,stone);
    f.box(x,9.066,f.L+.065,.148,.208,stone);
    f.box(x,9.217,f.L+.164,.128,.297,trim);
    f.box(x,9.37,f.L+.365,.135,.533,dark);
    f.box(x,9.506,f.L+.574,.094,.63,oak);
    if(i>3)return;
    const n=Math.round(f.L/.68);
    for(let j=0;j<n;j++)f.box(f.L*(j+.5)/n,9.255,.098,.144,.48,oak);
    for(const s of [.32,f.L-.32])f.box(s,.163,.088,9.227,.094,oak,.116);
    if(i===2){
        f.box(x,1.512,4.73,7.803,.018,plaster);
        for(const k of [-1,1]){
            f.box(x+k*2.272,1.521,.248,7.819,.177,stone);
            upright(f,x+k*.96,false,false,iron);
            f.box(x+k*1.599,3.056,.412,.957,.339,stone);
        }
        f.box(x,3.933,3.889,.266,.403,stone);
        grille(f,x,1.636,2.039,1.119,4,oak,pane);
        arch(f,x,2.75,1.02,.745,.22,stone,pane,.099);
        f.box(x,1.557,2.4,.088,.281,trim);
        grille(f,x,.26,2.067,.725,5,iron,dark);
        for(let k=-2;k<=2;k++)arch(f,x+k*.707,8.873,.21,.226,.099,stone,dark,.074);
        ac(f,x,3.857,.416);
        ac(f,x-.96,6.688);
    }else if(i===3){
        const entry=2.417;
        upright(f,entry,false);
        doorway(f,entry);
        for(let j=0;j<3;j++){
            const u=6.73+4.923*j;
            dormer(f,u);
            for(const k of [-1,1])upright(f,u+k*.897,true,true,j===0?trim:oak);
            balcony(f,u,3.805,2);
            if(j===2)continue;
            ac(f,u+2.442,2.238,.129);
            if(j===0)ac(f,u+2.442,5.701,.129);
            f.box(u+2.386,.052,.101,9.327,.124,oak);
        }
    }else if(i===1){
        upright(f,2.21,true);
        const a=f.L-4.098;
        for(const k of [-1,0,1])upright(f,a+k*1.981,true,true);
        balcony(f,a,5.982,3);
        ac(f,2.21,4.045);
    }else{
        upright(f,f.L-2.202,true,true);
        balcony(f,f.L-2.202,2.003,1);
    }
}

function yard(f,i) {
    f.box(f.L/2,2.689,f.L+.12,.163,.222,slate);
    if(i!==1)return;
    for(const a of [f.L-7.027,f.L-4.736]){
        f.panel(a,.781,1.477,1.323,trim);
        grille(f,a,.87,1.313,1.142,2,iron,pane,.059);
        f.box(a,.769,1.607,.102,.162,trim);
    }
    f.panel(f.L-9.131,.068,1.289,2.065,iron,.032);
    f.box(f.L-9.131,2.212,1.98,.115,.666,oak);
}

// Each plan vertex drains from one point on the ridge. A change between
// consecutive vertices forms a quadrilateral roof plane, split once.
function pitched(b,points,sources) {
    const {eavesM,totalM}=b.roofProfile;
    const ridge=points.map(([x,z])=>[x,totalM,z]), faces=[];
    const e=b.ring.map(([x,z])=>[x,eavesM,z]);
    for(let i=0;i<e.length;i++){
        const j=(i+1)%e.length,a=ridge[sources[i]],d=ridge[sources[j]];
        faces.push([e[i],e[j],a]);
        if(a!==d)faces.push([e[j],d,a]);
    }
    return roofFromFaces(faces,[],[],5);
}

// Photo 06 fixes the start at the blue corner. Stop after the driveway,
// leaving access east of it. The far boundary of the property is unknown.
export function robescuYard(b,mb,collision,onRibbon,detail) {
    if(b.sourceId!=='w263459432' || !robescuOutline(b) || !fitted(b,1,7.48,1.66) || !onRibbon)return;
    const [x,z]=b.ring[2], [a,c]=b.ring[3], len=Math.hypot(a-x,c-z);
    const dx=(z-c)/len,dz=(a-x)/len,yaw=Math.atan2(-dz,dx);
    const point=(s,d)=>[x+dx*s+dz*d,z+dz*s-dx*d];
    const band=(s,l,d,w,h)=>{
        const [x,z]=point(s,d),hw=(l*Math.abs(dx)+w*Math.abs(dz))/2,hd=(l*Math.abs(dz)+w*Math.abs(dx))/2;
        const poly=[point(s-l/2,d-w/2),point(s+l/2,d-w/2),point(s+l/2,d+w/2),point(s-l/2,d+w/2)];
        collision.push({x,z,hw,hd,poly,h,angle:0,minH:0,estimated:true,r:Math.hypot(hw,hd)});
    };
    // Match each visible tread, including the narrowing towards the door.
    for(let j=0;j<5;j++){
        const d=1.743-j*.283;
        band(d/2,d,len-2.357,2.497-j*.138,.213+j*.19);
    }
    const L=7.08;
    for(let i=0;i<=15;i++)if(onRibbon(...point(L*i/15,.367),.221))return;
    const box=(s,y,w,h,d,tone,out=0)=>{
        const [x,z]=point(s,.367-out);
        mb.box(x,y,z,w,h,d,yaw,tone);
    };
    const pale=rgb('#aba497'), bars=rgb('#3e4040');
    const strip=(s,y,w,h,tone,out)=>{
        const [x,z]=point(s-w/2,.367-out),[a,b]=point(s+w/2,.367-out);
        for(const k of [-1,1])detail.wall(x,z,a,b,y,y+h,-dz*k,dx*k,tone);
    };
    for(const [l,r,gate] of [[0,1.067,false],[1.067,2.172,true],[2.172,3.732,false],[3.732,5.406,true],[5.406,L,true]]){
        const w=r-l, n=Math.round(w/.17);
        if(!gate)box(l+w/2,0,w,.427,.27,pale);
        else box(l+w/2,.162,w-.079,.29,.082,slate);
        box(l+.016,.038,.061,1.858,.087,bars);
        for(let j=1;j<n;j++)strip(l+j*w/n,.402,.028,1.337+(j%2)*.101,bars,0);
        for(const y of [.45,.77,1.55,1.645])strip(l+w/2,y,w,.026,iron,.029);
    }
    box(L-.038,.038,.081,1.877,.092,bars);
    box(.429,.44,.51,.526,.258,trim,.086);
    box(.417,.772,.216,.042,.027,slate,.224);
    band(L/2,L,.367,.27,1.91);
}

function fitted(b,levels,h,rise) {
    const p=b?.roofProfile;
    return b?.levels===levels && (levels===3 || b.reviewedHeight) && !b.sourceColour &&
        p?.shape==='hipped' && Math.abs(p.totalM-h)<.001 && Math.abs(b.h-h)<.001 &&
        Math.abs(p.riseM-rise)<.001 && !p.raw?.['roof:shape'] && !p.originalOSM?.['roof:shape'];
}

export function emitRobescuCorner(b,side,colour,buildings) {
    const id=b.sourceId, back=id==='w1465245681', low=id==='w263459432';
    if(!back && !low && id!=='w263459435')return null;
    if(back){
        if(!robescuOutline(b) || !fitted(b,1,4.25,1.38))return null;
    }else{
        const a=low?b:buildings?.find(r=>r.sourceId==='w263459432');
        const c=low?buildings?.find(r=>r.sourceId==='w263459435'):b;
        if(!robescuPair(a,c) || !fitted(a,1,7.48,1.66) || !fitted(c,3,12.8871,3.2871))return null;
    }
    const r=b.ring;
    for(let i=0;i<r.length;i++){
        if(low && !i)continue;
        // No wall below the eaves on the common segment. The higher wing
        // owns the exposed wall above the hip of the adjoining blue house.
        const shared=!low && !back && i===4;
        const f=side(r[i],r[(i+1)%r.length],b.roofProfile.eavesM,shared?5.82:0,TILE.plain+16*6);
        if(!shared)(back?yard:low?house:corner)(f,i,colour);
    }
    if(back)return pitched(b,[[-103.57,-365.61],[-101.66,-359.59],[-83.56,-363.21]],[0,1,2,2,1,0]);
    if(low)return pitched(b,[[-96.51,-344.27],[-89.9,-345.52]],[0,0,1,1,0,0]);
    return pitched(b,[[-125.2,-349.3],[-120,-344.48],[-106.8,-343.7]],[0,0,0,1,2,2,2,2,1,1,0,0]);
}
