// Coposu 1D, shared by Unirii and the east edge of Old Town.
// See research/coposu-turret.md for the bay order and vertical estimates.
import { rgb, shadeRgb } from './geobuild.js';
import { WALL_TONES } from './building-wall-tones.js';
import { triangulate } from './triangulate.js';
import { at, face, edge, mix, centre, scale, skirt, band, pyramid } from './heritage-masonry.js';

const up=[0,1,0], down=[0,-1,0];
const tone=k=>rgb(WALL_TONES['w658450'+k]);
const stone=rgb('#d0bc93'), pale=rgb('#eedcb1'), soot=rgb('#725e4c'), iron=rgb('#342f2b'),
    slate=rgb('#777470'), zinc=rgb('#4b4644'), timber=rgb('#784a29'), trim=rgb('#ede0c6'),
    dark=rgb('#2b2926'), glass=[rgb('#485359'),rgb('#647176'),rgb('#4d555a'),rgb('#39474f')];

function windowLight(f,u,y,w,h,count,seed,d=0) {
    const col=seed%4===1?trim:timber;
    f.panel(u,y-.064,w+.17,h+.13,d+.021,soot);
    f.panel(u,y,w,h,d+.035,col);
    const step=w/count, mid=y+h*.754;
    for(let j=0;j<count;j++) {
        const x=u-w*.5+step*(j+.5);
        f.panel(x,y+.055,step-.060,h*.754-.09,d+.048,glass[(seed+j)%4]);
        f.panel(x,mid+.023,step-.060,h*.246-.064,d+.048,glass[(seed+j+2)%4]);
    }
    f.box(u,y-.099,w+.22,.087,d+.108,.212,stone);
    f.box(u,y+h+.04,w+.24,.085,d+.105,.19,stone);
}

// Cast-iron screen. The two horizontal rails meet the return rails
// at their ends, with pendants at the centre and both outer posts.
function balcony(m,f,u,y,w,d) {
    f.box(u,y-.139,w+.18,.128,d+.198,.51,soot);
    f.box(u,y-.110,w+.20,.07,d+.225,.54,stone);
    for(const side of [-1,1]){
        f.box(u+side*w*.34,y-.30,.14,.18,d+.165,.33,soot);
        for(const level of [.055,.47,.602]) f.box(u+side*w*.5,y+level,.035,.032,d+.265,.424,iron);
    }
    for(const h of [.055,.47,.602]) f.box(u,y+h,w,.028,d+.47,.036,iron);
    const N=Math.ceil(w/.132);
    for(let i=0;i<=N;i++) f.panel(u+w*(i/N-.5),y,.021,.612,d+.475,iron);
    for(const x of [-.32,0,.32]) {
        const v=u+x*w;
        for (const side of [-1,1]) {
            const a=f.pt(v,y+.094,d+.49),b=f.pt(v+side*.128,y+.267,d+.49),
                c=f.pt(v,y+.445,d+.49),a2=f.pt(v,y+.135,d+.49),
                b2=f.pt(v+side*.103,y+.267,d+.49),c2=f.pt(v,y+.404,d+.49);
            m.face4(a,b,b2,a2,iron,f.n);m.face4(b,c,c2,b2,iron,f.n);
        }
    }
}

function attic(f,u,w,arch,d=0) {
    if(!arch) {
        f.box(u,11.19,w+.21,1.63,d-.025,.32,stone);
        windowLight(f,u,11.33,w,1.30,3,3,d+.154);
        return;
    }
    const r=w/2;
    f.box(u,11.17,w+.24,.93,d-.031,.33,soot);
    f.recess(u,11.24,w,1.42,d+.174,glass[2],stone);
    f.panel(u,11.25,.056,1.39,d+.202,timber);
    f.panel(u,12.64-r,w,.052,d+.205,timber);
    f.box(u,12.70,.198,.177,d+.245,.19,pale);
    f.arch(u,12.64-r,r+.132,.047,d+.267,soot);
}

function pier(f,u) {
    f.box(u,3.43,.24,7.41,.07,.18,stone);
    f.box(u,5.79,.39,4.54,.047,.156,shadeRgb(stone,.92));
    f.box(u,5.80,.45,.119,.10,.195,stone);
    f.box(u,4.96,.185,.56,.184,.26,soot);
    f.box(u,5.26,.28,.28,.23,.34,stone);
    f.box(u,10.36,.345,.453,.129,.18,pale);
    for(const s of [-1,1]) {
        f.round(u+s*.144,10.755,.118,.093,.232,stone);
        f.round(u+s*.144,10.755,.036,.034,.249,soot);
        f.panel(u+s*.097,9.24,.034,1.04,.175,soot);
    }
}

// A recessed shop. Display cases, shelves, the kiosk grille, flowerpots
// and stock have real depth behind a fixed mullion and a recessed door.
function shop(m,f,u,w,type,seed,base,labels) {
    const left=u-w/2,right=u+w/2,depth=1.28;
    const back=rgb(['#bc9569','#a2734e','#a09b87','#c4a283','#916650'][seed%5]);
    const name=type==='florist'?'Sfinx':type==='market'?'Mini market':type==='exchange'?'AZAD Exchange':'';
    const bg=type==='market'?'#a42421':type==='exchange'?'#234478':type==='florist'?'#39694b':'#615146';
    const fg='#fff7df';
    f.panel(u,base,w,2.88-base,-depth,back);
    for (const s of [-1,1]) {
        const v=u+s*w*.5;
        // One jamb per boundary, owned by the opening on its right.
        if (s<0 || right>f.len*.5-.01) f.box(v,base,.145,2.93-base,-depth*.5,depth+.19,stone);
        f.box(v-s*.102,base,.063,2.80-base,.004,.101,dark);
    }
    for(const [y,n,c] of [[.028,up,soot],[2.84,down,trim]]) {
        m.face4(f.pt(left,y,-depth),f.pt(right,y,-depth),f.pt(right,y,.063),f.pt(left,y,.063),c,n);
    }
    f.box(u,2.83,w,.61,.009,.185,rgb(bg));
    f.box(u,2.764,w+.029,.064,.077,.18,iron);
    f.box(u,2.74,w*.76,.06,-.33,.25,rgb('#ffeac0'));
    if (name) {
        const [x,,z]=f.pt(u,0,.136);
        labels.set(name,{x,z,nx:f.n[0],nz:f.n[2],width:Math.min(2.53,w-.24),height:.493,
            centreY:3.125,bg,fg});
    }
    const side=seed%2?-1:1,dx=u+side*(w*.5-.543);
    f.box(dx,1.989,.814,.057,-.12,.09,iron);
    f.box(dx-side*.401,0,.056,2.81,-.12,.1,iron);
    f.box(dx-side*.31,.806,.04,.455,-.034,.06,trim);
    const v=u-side*.416,S=w-1.215;
    f.box(v,.04,S,.57,-.318,.518,soot);
    f.box(v,.608,S+.06,.068,-.317,.588,trim);
    f.box(v,.69,S,.052,.02,.106,dark);
    const stock=['#8f3c26','#dcbb8c','#587970','#c19a4d','#d29276','#7d4043'].map(rgb);
    if (type==='exchange') {
        f.box(u,.04,w-.23,1.01,-.84,.55,rgb(bg));
        f.box(u,1.04,w-.14,.11,-.79,.64,trim);
        f.panel(u,1.13,w-.28,1.28,-1.186,glass[3]);
        for(let i=1;i<12;i++)f.panel(left+i*w/12,1.15,.026,1.24,-1.14,trim);
        f.box(u,1.24,.83,.49,-.94,.15,dark);
        f.panel(u,1.28,.73,.392,-.85,glass[0]);
        for(let i=0;i<4;i++)f.panel(u,1.305+i*.094,.59,.03,-.845,pale);
    } else if (type==='florist') {
        for(let j=0;j<4;j++) {
            const x=v+S*(j-1.5)/4, y=.92+.18*(j%2);
            f.box(x,.68,.219,y-.68,-.30,.236,rgb('#90492a'));
            for(let k=-1;k<=1;k++){
                const top=f.pt(x+k*.133,y+.52-.13*Math.abs(k),-.29);
                m.face3(f.pt(x-.034,y,-.30),f.pt(x+.034,y,-.30),top,stock[2],f.n);
                f.round(x+k*.133,top[1],.087,.093,-.25,stock[(j+5+k)%6],0,2*Math.PI,7);
            }
        }
    } else if(type==='market'||type==='shelves') {
        for(let j=0;j<4;j++){
            const y=.52+.465*j;
            f.box(u,y,w-.20,.066,-1.058,.374,soot);
            for (let k=0;k<7;k++) {
                f.box(u+(k-3)*(w-.26)/7,y+.067,(w-.31)/8,.197+.058*((j+k)%3),-1.073,.207,stock[(j*5+k+seed)%6]);
            }
        }
    } else {
        for (let j=0;j<3;j++) {
            const x=v+S*(j-1)/3,h=.15+.13*((seed+j)%3);
            f.box(x,.675,S*.28,h,-.265,.32,stock[(seed+j)%6]);
            f.box(x,.68+h,S*.302,.039,-.26,.354,trim);
        }
        for (let j=0;j<5;j++)f.box(u+(j-2)*(w-.34)/5,.11,(w-.25)*.166,1+.46*((j+seed)%3),-1.082,.34,stock[(j+seed)%6]);
    }
    f.box(u,2.32,w,.072,-.026,.133,iron);
    if(type==='market'||seed===3){
        const c=rgb(type==='market'?'#8d2320':'#9f6b42');
        m.face4(f.pt(left,2.78,.143),f.pt(right,2.78,.143),f.pt(right,2.45,.83),f.pt(left,2.45,.83),c,up);
        f.box(u,2.354,w,.096,.83,.053,c);
    }
}

// Each axis contains a low first light, two taller window rows and
// a dormer. Only the middle three Coposu bays have triple sash groups.
function frontage(m,f,col,bays,labels,base) {
    const W=f.len;
    f.panel(0,3.44,W,7.64,0,col);
    f.box(0,3.50,W,.106,.028,.172,stone);
    for(let i=0;i<5;i++) f.panel(0,3.75+.35*i,W,.021,.018,soot);
    for(const [y,h,d,c] of [[5.5,.127,.139,soot],[5.627,.106,.21,stone],[10.817,.105,.115,soot],[10.922,.159,.21,stone]]) {
        f.box(0,y,W,h,d/2,2*d,c);
    }
    f.panel(0,11.08,W,1.786,0,slate);
    f.box(0,12.75,W,.105,.054,.221,stone);
    for (let i=1;i<=11;i++)f.panel(0,11.08+i*.151,W,.013,.009,zinc);
    let start=-W/2;
    for(const [fraction,seed,type,triple] of bays) {
        const span=fraction*W,u=start+span/2;
        if (type) shop(m,f,u,span,type,seed,base,labels);
        else {
            f.panel(u,base,span,3.44-base,0,col);
            f.panel(u,.29,span-.27,2.86,.02,trim);
        }
        const w=Math.min(span*.57,1.19);
        windowLight(f,u,3.984,span*.64,1.175,span>2.4?4:2,1);
        for (const y of [5.886,8.542]) {
            if (triple) {
                for(const sign of [-1,0,1]) windowLight(f,u+sign*span*.216,y,.52,1.918,1,seed+sign);
            } else windowLight(f,u,y,w,type?1.94:1.57,2,seed);
            if (type) balcony(m,f,u,y,span*(triple ? .72 : .592),.01);
            f.box(u,y+2.048,.253,.15,.124,.136,pale);
        }
        if(start>-W/2 || seed===2 || seed===8) pier(f,start);
        attic(f,u,Math.min(1.47,span*.55),!triple);
        start+=span;
    }
}

// The round bay is cut into three chords below the sill, with the upper
// stone courses and continuous iron gallery following the 13 street edges.
// Five display fronts converge here. Taper each interior toward the
// centre of the tower. A rectangular room at each angle would project
// through its neighbour and cover the merchandise and mullions.
function cornerDisplay(m,f,c,base,seed) {
    const W=f.len, a=f.pt(-W/2,0), b=f.pt(W/2,0);
    const p=(point,t,y)=>[point[0]+(c[0]-point[0])*t,y,point[2]+(c[1]-point[2])*t];
    const q=(point,y)=>p(point,.57,y);
    const red=rgb('#982e28'), teak=rgb('#af7654');
    m.face4(q(a,base),q(b,base),q(b,2.95),q(a,2.95),teak,f.n);
    for(const [v,s] of [[a,1],[b,-1]]) {
        m.face4(p(v,0,base),q(v,base),q(v,2.91),p(v,0,2.91),soot,[s*f.n[2],0,-s*f.n[0]]);
        f.box(-s*(W/2-.094),base,.175,3.46-base,.008,.222,stone);
        f.box(-s*(W/2-.203),.06,.055,2.71,.045,.126,dark);
    }
    for (const [y,n,col] of [[.033,up,soot],[2.799,down,stone]])
        m.face4(p(a,0,y),p(b,0,y),q(b,y),q(a,y),col,n);
    f.box(0,2.77,W-.22,.67,.01,.156,red);
    f.box(0,2.718,W-.23,.055,.077,.173,iron);
    f.box(0,2.305,W-.34,.062,.04,.081,iron);
    if (seed!==2) f.box(0,.14,W-.32,.15,-.09,.226,dark);
    if(seed===2) {
        f.box(0,.039,1.244,.064,-.092,.36,trim);
        for (const s of [-1,1]) {
            f.box(s*.642,.096,.055,2.202,-.073,.115,trim);
            f.box(s*.069,.794,.031,.49,.023,.061,pale);
        }
        f.box(0,.096,.041,2.211,-.044,.131,trim);
        f.box(0,.34,W*.42,.211,-.657,.27,stone);
        f.box(0,2.53,.893,.036,-.508,.19,trim);
        return;
    }
    const colours=[trim,timber,red,dark];
    for (let j=0;j<3;j++) {
        const y=.43+j*.54, w=W*.61;
        f.box(0,y,w,.063,-.492,.336,pale);
        for(let k=0;k<3;k++) {
            const x=(k-1)*w/3, col=colours[(seed+k+3*j)%4];
            f.box(x,y+.075,.284,.098,-.45,.158,col);
            f.box(x-.077,y+.171,.13,.061,-.448,.158,col);
        }
    }
    for(const s of [-1,1])f.box(s*W*.316,.257,.035,2.483,.041,.048,iron);
}

function turret(m,r,drum,crown,base) {
    // The outside ring has many more points on its east face. The
    // concentric inner ring fixes the centre without that sampling bias.
    const c=centre(crown), col=tone(454);
    for(let i=22;i<35;i++) {
        const f=edge(m,r[i],r[i+1],c), w=f.len;
        f.panel(0,3.44,w,7.64,0,col);
        for(let j=0;j<6;j++) f.panel(0,3.62+j*.334,w,.025,.011,soot);
        f.box(0,5.391,.144,.212,.118,.32,soot);
        f.box(0,5.59,w+.14,.17,.209,.583,stone);
        for(const h of [5.829,6.304,6.462])f.box(0,h,w+.22,.036,.457,.045,iron);
        for(let j=0;j<8;j++)f.panel((j-3.5)*(w+.14)/8,5.73,.024,.73,.464,iron);
    }
    for(const [i,j,seed] of [[22,24,0],[24,27,1],[27,30,2],[30,33,3],[33,35,4]]) {
        const f=edge(m,r[i],r[j],c);
        cornerDisplay(m,f,c,base,seed);
        for(let k=i+1;k<j;k++)m.face3(at(r[i],3.44),at(r[k],3.44),at(r[k+1],3.44),stone,down);
        const a=mix(r[i],r[j],.5);
        const depth=Math.max(...r.slice(i+1,j).map(([x,z])=>(x-a[0])*f.n[0]+(z-a[1])*f.n[2]));
        const t=face(m,[a[0]+f.n[0]*depth,a[1]+f.n[2]*depth],f.n[0],f.n[2]);
        t.box(0,3.873,1.25,1.47,-.125,.275,col);
        for(const x of [-.51,-.34,-.17,0,.17,.34,.51])t.box(x,3.755,.097,.112,.062,.123,stone);
        windowLight(t,0,3.965,1.10,1.237,2,1,.032);
        for(const y of [5.917,8.56]) {
            t.box(0,y-.108,1.37,2.31,-.138,.30,col);
            windowLight(t,0,y,1.202,2.07,2,seed+2,.026);
            t.round(0,y+2.183,.157,.093,.212,pale);
            t.box(0,y+2.23,.87,.047,.113,.13,stone);
            for(const sign of [-1,1])t.round(sign*.371,y+2.154,.064,.047,.19,soot);
        }
        balcony(m,t,0,8.556,1.705,.045);
        attic(t,0,1.253,true);
        for(const side of [-1,1]) {
            t.box(side*.743,11.16,.133,.86,.079,.276,stone);
            t.box(side*.782,8.40,.12,.09,.043,.209,pale);
        }
    }
    band(m,drum,10.819,.223,1.085,stone);
    const sections=[[11,1],[11.735,1.004],[12.52,.97],[13.29,.867],[13.914,.714],
        [14.447,.533],[14.776,.325],[14.822,.23],[14.94,.23],[15.041,.178]];
    let bottom=drum;
    for(let i=1;i<sections.length;i++){
        const [y,factor]=sections[i], next=scale(drum,c,factor);
        skirt(m,bottom,sections[i-1][0],next,y,i===1?col:i>6?slate:shadeRgb(zinc,.61));
        bottom=next;
    }
    pyramid(m,bottom,15.041,15.2,slate);
}

// Shell, roof and collision all retain the source courtyard. No slab
// spans the light well. The back of the dome emerges through the roof.
export function drawCoposu(m,ring,holes,drum,crown,base=0) {
    const labels=new Map(), inside=centre(ring), wall=rgb(WALL_TONES.r19810317);
    for (const [i,k,bays] of [
        [18,421,[[.353,0,null],[.647,1,'display']]],
        [19,417,[[.25,2,'market',true],[.25,3,'display',true],[.25,4,'exchange',true],[.25,5,'shelves']]],
        [20,403,[[1,6,'display']]],
        [0,400,[[1,7,'shelves']]],
        [1,397,[[.25,8,'display'],[.25,9,'florist'],[.25,10,'shelves'],[.25,11,'display']]],
    ]) frontage(m,edge(m,ring[i],ring[i+1],inside),tone(k),bays,labels,base);
    turret(m,ring,drum,crown,base);
    for(const r of [ring,...holes]) for(let i=0;i<r.length;i++) {
        if (r===ring && (i<2 || (i>=18&&i<=20) || (i>=22&&i<=34)))continue;
        const a=r[i],b=r[(i+1)%r.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const side=r===ring ? 1 : -1;
        const nx=side*(a[1]-b[1])/L,nz=side*(b[0]-a[0])/L;
        const f=face(m,mix(a,b,.5),nx,nz);
        const colour=r===ring ? (i===35?tone(398):wall) : shadeRgb(wall,.77);
        f.panel(0,base,L,11.08-base,0,colour);
        const end= r===ring && (i===2||i===17||i===21||i===35);
        if (end) {
            const begin=i===2 || i===21;
            m.face4(at(a,11.08),at(b,11.08),at(b,begin?13:12.866),at(a,begin?12.866:13),slate,f.n);
        } else f.panel(0,11.08,L,1.92,0,slate);
        if (r===ring && (i===21||i===35)) {
            for(const y of [3.44,5.55,10.934,12.74])f.box(0,y,L,.13,.057,.16,stone);
            pier(f,i===21?-.64:1.06);
            for(let j=0;j<9;j++)f.panel(0,3.6+j*.19,L,.018,.017,soot);
        }
    }
    // The attic has a short return above its lead flashing, then a
    // shallow inward pitch. Limit the inset to the two street sides.
    const top=ring.map((p,i)=> i<=2 || (i>=18&&i<=21) ? mix(p,inside,.104) : p);
    for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length;
        if (ring[i]===top[i] && ring[j]===top[j])continue;
        const a=at(ring[i],12.866),b=at(ring[j],12.866);
        if(ring[j]!==top[j])m.face3(a,b,at(top[j],13),slate,up);
        if(ring[i]!==top[i])m.face3(a,at(top[j],13),at(top[i],13),slate,up);
    }
    const {pts,tris}=triangulate(top,holes);
    for(const t of tris)m.face3(...t.map(i=>at(pts[i],13)),slate,up);
    return labels;
}
