// Templul Coral. Exterior reconstructed from the street, courtyard and
// Stelea Spătarul photographs in research/templul-coral.md. Metres above
// grade. One static vertex-colour mesh in both versions of Bucharest.
import { rgb, shadeRgb } from './geobuild.js';
import { WALL_TONES } from './building-wall-tones.js';
import { triangulate } from './triangulate.js';
import { at, face, mix, centre, scale, skirt, band, pyramid, tau } from './heritage-masonry.js';

const tone=id=>rgb(WALL_TONES['w658481'+id]);
const buff=rgb('#e2bb8c'), clay=rgb('#ad6548'), light=rgb('#ffe0ad'), dark=rgb('#723f31'),
    arch=rgb('#c59062'), stone=rgb('#b09f8f'), iron=rgb('#393536'), zinc=rgb('#797d84'),
    roof=rgb('#9198a0'), glass=rgb('#393740'), blue=rgb('#566375'), door=rgb('#543830'),
    reveal=rgb('#251f20'), plaster=rgb('#e5dace'), up=[0,1,0];

// The outline goes from the northwest flank round the street and back
// around the apse. Left normals in x,z are the external wall normals.
function side(m,a,b) {
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    return {len,...face(m,mix(a,b,.5),(a[1]-b[1])/len,(b[0]-a[0])/len)};
}
function lid(m,p,y,c) {
    const {pts,tris}=triangulate(p,[]);
    for(const t of tris)m.face3(...t.map(i=>at(pts[i],y)),c,up);
}
function volume(m,p,base,h,col) {
    for(let i=0;i<p.length;i++){
        const f=side(m,p[i],p[(i+1)%p.length]);
        f.panel(0,base,f.len,h-base,0,col);
    }
    lid(m,p,h,zinc);
}
function bar(m,f,x,y,u,v,w,d,col) {
    const h=w/(2*Math.hypot(x-u,y-v)),a=h*(v-y),b=h*(x-u);
    m.face4(f.pt(x-a,y-b,d),f.pt(u-a,v-b,d),f.pt(u+a,v+b,d),f.pt(x+a,y+b,d),col,f.n);
}
function diamond(m,f,x,y,w,h,d,col) {
    m.face4(f.pt(x-w,y,d),f.pt(x,y-h,d),f.pt(x+w,y,d),f.pt(x,y+h,d),col,f.n);
}
function rosette(m,f,u,y,r,d,small=false) {
    const lobes=small?1:4;
    // Put each quatrefoil outline behind every glass lobe, including
    // those on the sides. The interlacing spans all four lights.
    for (const [shift,k,col] of [[0,1,arch],[.014,.911,light],[.035,.764,glass]]) {
        for(let j=0;j<lobes;j++) {
            const a=j*tau/lobes,R=r*(small?1:.525)*k;
            const x=u+(small?0:.468*r*Math.cos(a)),v=y+(small?0:.468*r*Math.sin(a));
            f.round(x,v,R,R,d+shift,col,0,tau,small?8:10);
        }
    }
    const point=a=>[u+Math.cos(a)*r*.73,y+Math.sin(a)*r*.73];
    for(let j=0;j<6;j++) {
        const a=Math.PI/2+j*tau/6;
        bar(m,f,...point(a),...point(a+tau/3),r*.051,d+.05,light);
        if(!small) {
            const [x,v]=point(a);
            bar(m,f,u,y,x,v,r*.025,d+.052,buff);
            for(const step of [-tau/12,tau/12]){
                const t=a+step;
                bar(m,f,x,v,u+r*.31*Math.cos(t),y+r*.31*Math.sin(t),r*.019,d+.054,arch);
            }
        }
    }
    if(!small) for(let j=0;j<4;j++){
        const a=j*tau/4;
        f.round(u+.58*r*Math.cos(a),y+.58*r*Math.sin(a),r*.094,r*.094,d+.062,buff,0,tau,7);
    }
    f.round(u,y,r*.094,r*.094,d+.065,arch,0,tau,8);
}
function bay(m,f,x,width,d,front) {
    const w=width*.495,r=w*.5,s=6.35,foot=2.68;
    f.panel(x,foot-.14,w+.42,s-foot+.17,d,clay);
    f.round(x,s,r+.21,r+.21,d,clay,0,Math.PI);
    f.recess(x,foot,w,s+r-foot,d+.036,glass,buff);
    for(let i=-1;i<=1;i++) {
        const a=x+w*.302*i,v=s+(i===0?.226:.016);
        f.panel(a,foot+.07,w*.21,v-foot-.07,d+.06,blue);
        f.round(a,v,w*.105,w*.105,d+.06,blue,0,Math.PI,6);
        for(const y of [foot+.67,s-.7]) f.panel(a,y,w*.21,.053,d+.074,iron);
        f.round(a,v,w*.072,w*.072,d+.078,iron,0,tau,7);
    }
    for(const sgn of [-1,1])f.box(x+sgn*w*.147,foot,w*.058,s+.08-foot,d+.07,.095,light);
    f.box(x,foot-.12,w+.49,.15,d+.04,.22,arch);
    f.box(x,4.26,w,.28,d+.11,.12,arch);
    for(let i=-1;i<=1;i++)f.round(x+i*w*.3,4.4,.095,.095,d+.18,dark,0,tau,8);
    f.round(x,6.93,.144,.144,d+.074,light);
    f.round(x,6.93,.093,.093,d+.09,iron);
    rosette(m,f,x,front?9.52:9.63,Math.min(1.16,width*.32),d+.034);
}

function cornice(f,y,d,n,crest=false) {
    const w=f.len+.04;
    f.box(0,y-.65,w,.15,d+.07,.21,clay);
    f.box(0,y-.49,w,.33,d+.074,.2,dark);
    for(let i=0;i<n;i++) {
        const x=f.len*((i+.5)/n-.5);
        f.panel(x,y-.52,f.len/n*.52,.33,d+.185,buff);
        if(crest)f.box(x,y,f.len/n*.5,.19,d+.04,.26,arch);
    }
    f.box(0,y-.18,w,.135,d+.11,.31,light);
    f.box(0,y-.046,w,.069,d+.13,.36,clay);
}
function stripes(f,y0,y1,d) {
    for(let y=y0;y<y1;y+=.785) {
        f.panel(0,y,f.len,.187,d,clay);
        f.panel(0,y+.21,f.len,.035,d,light);
        if (f.len>1) for (let j=1;j<7;j++) f.panel(0,y+j*.104,f.len,.012,d+.012,j<2?arch:buff);
    }
}
function baseCourses(f) {
    f.panel(0,0,f.len,1.28,.036,stone);
    f.box(0,1.22,f.len,.137,.046,.14,light);
    f.panel(0,1.34,f.len,1.24,.035,clay);
    f.box(0,2.51,f.len,.109,.05,.16,buff);
}
function portal(m,f) {
    // Flat patterned brick faces between projecting columns. Leave
    // clearance from the arch and orient every diamond in wall space.
    for(let row=0;row<26;row++) {
        const y=2.88+row*.437;
        for(let j=-4;j<=4;j++) {
            const x=(j+(row%2)*.5)*.63;
            if (Math.abs(x)>2.64 || Math.hypot(x,Math.max(0,y-6.34))<2.13)continue;
            diamond(m,f,x,y,.314,.235,.018,buff);
            diamond(m,f,x,y,.135,.101,.033,clay);
        }
    }
    const spring=6.37;
    for (const [i,r] of [2.21,2.07,1.94,1.8,1.67,1.52,1.39].entries()) {
        const col=[arch,light,dark,buff,clay,stone,reveal][i],d=.43-i*.052;
        for(const s of [-1,1])f.box(s*(r-.069),.89,.14,spring-.89,d-.135,.31,col);
        f.arch(0,spring,r-.142,.149,d+.018,col);
        f.arch(0,spring,r-.148,.048,d+.024,i%2?arch:dark);
    }
    f.box(0,1.01,3.53,.044,.192,.66,stone);
    f.panel(0,.93,2.67,spring-.93,.065,reveal);
    f.round(0,spring,1.34,1.34,.066,reveal,0,Math.PI,20);
    for (let i=0;i<17;i++) {
        const a=(i+.5)*Math.PI/17;
        f.round(Math.cos(a)*1.276,spring+Math.sin(a)*1.276,.116,.116,.142,stone,0,tau,6);
    }
    f.recess(0,1.05,1.82,3.67,.13,door,dark);
    f.panel(0,1.05,.047,3.65,.149,iron);
    for(const s of [-1,1]) {
        for(let j=0;j<3;j++)f.panel(.45*s,1.22+j*.777,.61,.651,.149,dark);
        f.box(.124*s,2.14,.052,.28,.158,.076,buff);
    }
    rosette(m,f,0,5.94,.89,.097,true);
    rosette(m,f,0,11.37,1.85,.077);
    f.box(0,14.03,f.len,.18,.052,.19,light);
    f.panel(0,14.21,f.len,1.38,.018,dark);
    for(let i=-2;i<=2;i++) {
        f.panel(1.127*i,14.34,1.03,1.062,.032,clay);
        rosette(m,f,1.127*i,14.87,.469,.044,true);
    }
    f.box(0,15.57,f.len,.11,.04,.16,light);
    cornice(f,16.84,.026,21,true);
    for(const s of [-1,1]){
        f.box(.215*s,16.85,.416,.48,.014,.15,stone);
        f.round(.215*s,17.33,.208,.205,.102,stone,0,Math.PI);
    }
    for(let i=0;i<6;i++)f.box(0,.175*i,4.88-.244*i,.18,1.48-.23*i,.325,stone);
}

function pinnacle(m,f,x,y,high=false,shaft=true) {
    const top=high?22:y+3.75;
    const ring=(r,n=8)=>Array.from({length:n},(_,i)=>{
        const a=(i+.5)*tau/n,[u,,v]=f.pt(x+r*Math.cos(a),0,r*Math.sin(a));
        return [u,v];
    });
    if(shaft) {
        const p=ring(.644,4).reverse();
        volume(m,p,0,y,high?tone(x<0?604:606):tone(x<0?600:598));
        for(let i=0;i<4;i++) {
            const g=side(m,p[i],p[(i+1)%4]);
            stripes(g,2.68,y-.75,.011);
            g.panel(0,0,g.len,1.28,.018,stone);
            g.panel(0,1.28,g.len,1.28,.018,clay);
        }
        band(m,p,1.22,.14,1.1,light);
        band(m,p,2.47,.16,1.12,buff);
    }
    const drum=ring(.5).reverse();
    band(m,drum,y-.32,.34,1.25,arch);
    volume(m,drum,y,top-1.32,buff);
    for(let i=0;i<8;i++){
        const g=side(m,drum[i],drum[(i+1)%8]),h=top-y-1.85;
        g.panel(0,y+.18,.183,h,.018,dark);
        g.round(0,y+.18+h,.092,.092,.018,dark,0,Math.PI,5);
        for(let k=0;k<3;k++)diamond(m,g,0,y+.29+h*k*.287,.055,.08,.026,blue);
    }
    band(m,drum,top-1.58,.27,1.22,light);
    const crown=ring(.574),cap=ring(.284);
    skirt(m,crown,top-1.314,cap,top-.99,zinc);
    pyramid(m,cap,top-.99,top-.874,zinc);
    f.box(x,top-.94,.052,.94,0,.052,iron);
    const b=ring(.138);
    pyramid(m,b,top-.62,top-.423,zinc);
    skirt(m,ring(.053),top-.72,b,top-.62,zinc);
}

function sideAisle(m,f,colour) {
    f.panel(0,0,f.len,13.6,.004,colour);
    f.box(0,1.21,f.len,.27,.03,.14,stone);
    const pitch=(f.len-1.36)/5;
    for(let i=0;i<5;i++)bay(m,f,pitch*(i-2),pitch-.55,.057,false);
    for(let i=0;i<=5;i++){
        const x=pitch*(i-2.5);
        f.box(x,0,.775,11.24,.199,.52,plaster);
        f.box(x,0,.914,1.27,.209,.58,stone);
        f.box(x,7.74,.895,.255,.192,.648,buff);
        f.recess(x,8.45,.26,2.03,.495,arch,light);
        f.box(x,11.06,.833,.3,.183,.624,arch);
        f.box(x,11.36,.996,.138,.191,.759,stone);
        f.box(x,11.49,.856,.234,.2,.701,zinc);
    }
    cornice(f,13.59,.02,65);
}

// The thin brick bays are in front of the much paler walls of the hall.
function vestibule(m,f,id) {
    f.panel(0,0,f.len,13.97,.024,shadeRgb(tone(id),1.23));
    stripes(f,2.68,12.9,.039);
    baseCourses(f);
    bay(m,f,0,Math.min(f.len,4.1),.079,true);
    for(let j=-2;j<=2;j++) {
        diamond(m,f,j*.61,1.947,.276,.223,.054,buff);
        diamond(m,f,j*.61,1.947,.103,.083,.063,clay);
    }
    cornice(f,14.02,.035,15,true);
}
function lantern(m,p,base) {
    volume(m,p,base,10.32,plaster);
    const c=centre(p),top=scale(p,c,.815);
    for(let i=0;i<p.length;i++) {
        const f=side(m,p[i],p[(i+1)%p.length]);
        f.box(0,9.68,f.len,.26,.033,.23,arch);
        f.box(0,10.12,f.len,.22,.058,.28,buff);
        if(f.len<3)continue;
        f.recess(0,1.59,2.72,6.76,.04,glass,arch);
        rosette(m,f,0,7.18,.89,.126,true);
        for(let j=-1;j<=1;j++) f.recess(.786*j,1.67,.56,4.6,.122,blue,buff);
        f.box(0,4.31,2.71,1.49,.112,.159,buff);
        f.round(0,5.06,.61,.61,.209,arch,0,tau,16);
        f.round(0,5.06,.54,.54,.224,plaster,0,tau,16);
        for (const s of [-1,1]) {
            f.box(1.48*s,1.38,.115,5.51,.056,.18,buff);
            f.panel(s*.91,5.9,.048,.75,.249,arch);
        }
        f.box(0,1.48,3.18,.135,.097,.27,stone);
    }
    skirt(m,p,10.32,top,11.74,roof);
    pyramid(m,top,11.74,12.12,zinc);
    for(const a of p) {
        const end=mix(a,c,.185);
        const dx=(a[1]-c[1])*.012,dz=(c[0]-a[0])*.012;
        m.face4(at([a[0]+dx,a[1]+dz],10.34),at([a[0]-dx,a[1]-dz],10.34),
            at([end[0]-dx,end[1]-dz],11.78),at([end[0]+dx,end[1]+dz],11.78),zinc,up);
    }
}

export function choralVolumes({ring:r,east,rear}) {
    // The rear pavilion has its own low ridged roof. Retain the small
    // triangular area closing the link to the projecting two-storey wing.
    const octagon=[...r.slice(26,33),mix(r[32],east[13],.616)];
    const link=[r[25],r[26],octagon[7],r[32],r[33],r[34],r[35],rear[3],rear[4],east[13]];
    const main=[...r.slice(0,6),...r.slice(12,26),east[13],rear[4],rear[3],r[36],r[37],r[38],r[39]];
    const entry=r.slice(5,13);
    return {main,entry,octagon,link};
}

// The front apron is paved up to the steps. Constrain tree clearance to
// the entry walk, keeping the mapped orchard tree on the right intact.
export function choralApron(m,plan,ground=()=>0,treeClear,onRibbon) {
    const f=side(m,plan.ring[7],plan.ring[10]);
    const point=(u,d)=>{
        const [x,,z]=f.pt(u,0,d);
        return [x,z];
    };
    const tile=(i,j)=>{
        const u=(i-10)*.9, d=j*.875-1.36;
        const [x,z]=point(u,d);
        return [x,ground(x,z)+.026,z];
    };
    for(let j=0;j<19;j++) for(let i=0;i<20;i++){
        if(j>11 && (i<6 || i>=14))continue;
        const p=tile(i,j);
        if(onRibbon?.(p[0],p[2],1.32))continue;
        const c=shadeRgb(i===6 || i===13 || j===11?stone:rgb('#c5bab0'),.91+((i*23+j*17+i*j)%9)*.021);
        m.face4(p,tile(i+1,j),tile(i+1,j+1),tile(i,j+1),c,up);
    }
    for(const [u,d,r] of [[-4,3.64,4.54],[4,3.64,4.54],[0,7.98,4.41],[0,13.3,3.58]]){
        const [x,z]=point(u,d);
        treeClear?.push({x,z,r,inferredOnly:true});
    }
    return [point(-2.415,-.05),point(-2.415,1.63),point(2.415,1.63),point(2.415,-.05)];
}

export function drawChoralTemple(m,plan,base=0) {
    const start=m.ic,r=plan.ring;
    const {main,entry,octagon,link}=choralVolumes(plan);
    volume(m,main,base,13.6,plaster);
    const front=side(m,r[7],r[10]),left=side(m,r[3],r[5]),right=side(m,r[12],r[14]);
    const mid=(a,b)=>mix(r[a],r[b],.5);
    const hallCentre=mid(39,19);
    const a=mid(0,17),b=mix(hallCentre,a,.14);
    const sides=[side(m,r[39],r[0]),side(m,r[17],r[19])];
    for(const [i,f] of sides.entries()) {
        sideAisle(m,f,tone(i?581:578));
        const p=i?r[17]:r[0],q=i?r[19]:r[39];
        m.face4(at(p,13.6),at(q,13.6),at(b,16.08),at(a,16.08),roof,up);
        for(let k=0;k<17;k++) {
            const u=mix(p,q,k/17),v=mix(a,b,k/17);
            const l=mix(p,q,(k+.057)/17),t=mix(a,b,(k+.057)/17);
            m.face4(at(u,13.63),at(l,13.63),at(t,16.11),at(v,16.11),zinc,up);
        }
    }
    m.face3(at(r[39],13.6),at(r[19],13.6),at(b,16.08),roof,up);
    const back=[r[39],r[38],r[37],r[36],plan.rear[3],plan.rear[4],plan.east[13],
        r[25],r[24],r[23],r[22],r[21],r[20],r[19]];
    pyramid(m,back,13.61,14.43,roof);
    volume(m,entry,base,16.84,tone(602));
    const leftWing=[...r.slice(0,6),plan.west[4]],rightWing=[...r.slice(12,18),plan.east[4]];
    for(const p of [leftWing,rightWing]) {
        volume(m,p,13.58,14,arch);
        pyramid(m,p,14,14.71,roof);
    }
    const head=mid(5,12);
    for (const [p,q] of [[0,3],[17,14]]) {
        m.face4(at(r[p],13.6),at(r[q],13.65),at(head,16.08),at(a,16.08),zinc,up);
    }
    for (const [i,j,k] of [[0,3,586],[14,17,589]])vestibule(m,side(m,r[i],r[j]),k);
    vestibule(m,left,596);
    vestibule(m,right,594);
    portal(m,front);
    for(const s of [-1,1]) {
        pinnacle(m,front,s*(front.len/2-.376),16.84,true);
        const f=s<0?left:right;
        pinnacle(m,f,s*(f.len/2-.344),14);
        const wing=s<0?side(m,r[0],r[3]):side(m,r[14],r[17]);
        pinnacle(m,wing,s*(wing.len/2-.105),14);
        const aisle=s<0?sides[0]:sides[1];
        pinnacle(m,aisle,s*(aisle.len/2-.417),13.62,false,false);
    }
    volume(m,link,base,9.3,plaster);
    for(let i=3;i<=5;i++) {
        const f=side(m,link[i],link[i+1]);
        if(f.len<2)continue;
        f.recess(0,1.52,1.41,6.32,.04,arch,light);
        for (const y of [1.6,5.4])f.recess(0,y,1.25,2.45,.116,glass,buff);
        f.box(0,4.13,1.32,1.32,.08,.16,plaster);
        f.panel(0,5.43,.064,2.33,.146,arch);
    }
    // Recessed end of the nave behind the smaller pavilion. There is
    // room for just one of the tall split lights beside the projecting bay.
    const window=side(m,r[36],r[37]);
    const end=side(m,r[37],r[38]);
    for(const f of [window,end]) {
        const w=Math.min(f.len-.37,1.57);
        f.recess(0,1.52,w,9.49,.068,buff,arch);
        f.recess(0,6.82,w-.14,4.03,.131,glass,light);
        f.panel(0,1.69,w-.12,3.12,.158,glass);
        f.panel(0,1.69,.064,9.09,.168,dark);
        f.box(0,4.81,w+.02,2.01,.104,.175,plaster);
        f.panel(0,5.12,w-.26,1.35,.211,stone);
        f.panel(0,5.19,w-.41,1.21,.218,plaster);
        f.box(0,6.64,w+.16,.133,.143,.28,light);
        cornice(f,13.57,.032,Math.ceil(f.len*3));
    }
    for(let i=3;i<7;i++){
        const f=side(m,link[i],link[i+1]);
        f.box(0,9.06,f.len,.126,.091,.27,arch);
        f.box(0,9.23,f.len,.108,.101,.36,light);
    }
    pyramid(m,link,9.3,10.24,roof);
    lantern(m,octagon,base);
    return (m.ic-start)/3;
}
