// The gate tower and adjoining arcade at Strada Bărăției 27. The newer
// OSM survey records a footway through what was a stack of solid boxes.
// See research/baratia-gate.md for the matching of the two OSM editions.
import { rgb, shadeRgb } from './geobuild.js';
import { WALL_TONES } from './building-wall-tones.js';
import { at, mix, centre, scale, edge, skirt, wall, band } from './heritage-masonry.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';

const originals=[
    [[-400.6852,-141.8378],[-396.1301,-145.8052],[-397.2589,-147.0832],[-400.4308,-150.7283],[-402.4897,-148.928],[-404.9858,-146.7609]],
    [[-400.4705,-150.1393],[-396.7184,-145.8385],[-400.6613,-142.4157],[-404.4055,-146.7165]],
    [[-402.9508,-146.6942],[-400.5341,-143.9048],[-398.1811,-145.9497],[-400.5977,-148.728]],
    [[-404.4055,-146.7165],[-402.9508,-146.6942],[-400.5341,-143.9048],[-400.6613,-142.4157]],
    [[-400.4705,-150.1393],[-400.5977,-148.728],[-398.1811,-145.9497],[-396.7184,-145.8385]],
    [[-402.0207,-146.3942],[-400.4308,-147.7722],[-399.0953,-146.2386],[-400.6852,-144.8606]],
    [[-401.4801,-146.3831],[-400.4785,-147.2499],[-399.6358,-146.2719],[-400.6454,-145.4051]],
    [[-400.558,-146.3164],[-400.6454,-145.4051],[-401.4801,-146.3831]],
    [[-400.4785,-147.2499],[-400.558,-146.3164],[-399.6358,-146.2719]],
    [[-385.6686,-124.5456],[-380.7002,-127.4351],[-377.5283,-129.291],[-383.8561,-136.9369],[-394.5561,-149.8615],[-397.2589,-147.0832],[-396.1301,-145.8052],[-400.6852,-141.8378]],
];
const id=i=>'w65798757'+i;
const project=([x,z])=>[(x/79494.71453776045+.0095)*79622.95,(z/111132+.0016)*111120.67];
const match=(ring,ref)=>ring?.length===ref.length && ref.every(([x,z],i)=>x===ring[i][0] && z===ring[i][1]);
const required=originals.map((_,i)=>id(i));
const visit=required.filter((_,i)=>i<=5 || i===9);

export function baratiaGatePlan(records,oldTown=false) {
    const ids=oldTown?visit:required;
    const list=records.filter(b=>required.includes(oldTown?b.id:b.sourceId));
    if(list.length!==ids.length)return;
    const byId=new Map(list.map(b=>[oldTown?b.id:b.sourceId,b]));
    if(ids.some(key=>!byId.has(key)))return;
    const rings=[];
    for (const [i,ref] of originals.entries()) {
        const b=byId.get(id(i));
        if(oldTown) {
            const p=ref.map(project);
            if(!b){ rings.push(p);continue; }
            if(!match(b.poly,p.map(v=>v.map(q=>Math.round(q*10)/10))) ||
                b.k!==(i>0 && i<9?'part':'yes') || !!b.hasParts!==(i===0) ||
                !!b.part!==(i>0 && i<9) || b.h!=null || b.lv!=null || b.minLv!=null ||
                b.minH!=null || b.holes?.length || b.roof || b.roofH!=null || b.roofTags ||
                b.c || b.rc || b.mat || b.shop || b.estimatedLevels!=null ||
                (b.estimatedHeight!=null && (i!==9 || b.estimatedHeight!==10)) ||
                (b.estimatedRoof && (i!==9 || b.estimatedRoof!=='hipped')))return;
            rings.push(b.poly);
        } else {
            if(!match(b.ring,ref) || b.minH!==0 || b.passages?.length || b.holes?.length ||
                b.underground || b.canopy || b.derivedFrom!=null || b.sourceColour || b.shrunk ||
                b.h!==(i===9?10:16) || b.levels!==(i===9?2:0) ||
                b.skip!==(i>=1 && i<=5) || b.roof!==(i===9?'gabled':'flat') ||
                Object.keys(b.roofProfile?.originalOSM||{}).length ||
                b.overlapCutBy?.some(j=>!list.some(v=>v.i===j)))return;
            if (i===9 && (b.roofProfile?.shape!=='hipped' || b.roofProfile.riseM!==1.73))return;
            rings.push(b.ring);
        }
    }
    return {ids,rings,members:new Set(list),base:byId.get(id(0)),house:byId.get(id(9))};
}

const plaster=rgb('#f6f2e8'),stone=rgb('#c5bcae'),dim=rgb('#ab9e89');
const iron=rgb('#362f2d'),glass=rgb('#332e31'),oak=rgb('#50382d'),wood=rgb('#6b5040');
const zinc=rgb('#81786d'),gilt=rgb('#ce9d49'),blue=rgb('#2f4259'),up=[0,1,0];
const colour=n=>rgb(WALL_TONES[id(n)]);

// A lancet consists of two circular arcs with centres at the opposite
// springing points. Both faces and the soffit share the same vertices.
const lancet=(r,u)=>Math.sqrt(Math.max(0,4*r*r-(r+Math.abs(u))**2));
function archBand(m,f,y,r,d,col,thickness) {
    const spot=(t,R)=>f.pt(t*R,y+lancet(R,t*R),d);
    for (let i=-10;i<10;i++) {
        const a=i/10,b=(i+1)/10;
        m.face4(spot(a,r),spot(b,r),spot(b,r+thickness),spot(a,r+thickness),col,f.n);
    }
}

// Shallow relief cut into the name tablet above the opening.
function tablet(m,f) {
    const glyphs={
        B:['00 04 34 43 32 02','32 41 30 00'],
        A:['00 24 40','11 31'], R:['00 04 34 43 32 02','22 40'],
        T:['04 44','24 20'], I:['14 34','24 20','10 30']
    };
    function stroke(x,y,u,v){
        const len=Math.hypot(u-x,v-y), dx=.011*(v-y)/len,dy=.011*(x-u)/len;
        const at=(x,y,s)=>f.pt(x+s*dx,y+s*dy,.136);
        m.face4(at(x,y,-1),at(x,y,1),at(u,v,1),at(u,v,-1),dim,f.n);
    }
    for(const [j,g] of [...'BARATIA'].entries()){
        const x=(j-3)*.247-.087;
        for (const path of glyphs[g]) {
            const p=path.split(' ').map(([u,v])=>[x+Number(u)*.043,5.99+Number(v)*.061]);
            for(let i=1;i<p.length;i++)stroke(...p[i-1],...p[i]);
        }
        if(g==='A' && j<4) {
            stroke(x+.045,6.281,x+.086,6.26);
            stroke(x+.086,6.26,x+.127,6.281);
        }
        if(g==='T')stroke(x+.086,5.96,x+.065,5.926);
    }
}

// Opening runs SW to NE. Split the complete source perimeter at the two
// jambs. The top of the arch spans the walk, never at pedestrian height.
const radius=1.407, spring=2.55;
function passage(m,ring,base,collision) {
    const [a,b,,c,,d]=ring, col=colour(0);
    const span=Math.hypot(a[0]-d[0],a[1]-d[1]), gap=radius/span;
    const jambs=[[d,mix(d,a,.5-gap),mix(c,b,.5-gap),c,ring[4]],
        [mix(d,a,.5+gap),a,b,ring[2],mix(c,b,.5+gap)]];
    for(const pier of jambs) {
        wall(m,pier,base,.69,dim);
        wall(m,pier,.69,spring,col);
        collision.push({sourceId:id(0),poly:pier,minH:0,h:spring});
    }
    collision.push({sourceId:id(0),poly:ring,minH:spring,h:19});
    const front=edge(m,d,a,centre(ring)),back=edge(m,b,c,centre(ring));
    const arch=(f,t)=>f.pt(t,spring+lancet(radius,t),0);
    // Connect the two profiles with a real vaulted ceiling.
    for (let i=-10;i<10;i++) {
        const u=i*radius/10,v=(i+1)*radius/10;
        const n=[front.n[2]*(u+v),.1,-front.n[0]*(u+v)];
        m.face4(arch(front,u),arch(front,v),arch(back,-v),arch(back,-u),stone,
            [-n[0],-1,-n[2]]);
    }
    for(const f of [front,back]) {
        for(const s of [-1,1]){
            const w=f.len/2-radius;
            f.panel(s*(radius+w/2),spring,w,11.73-spring,0,col);
            f.box(s*(radius+.09),base,.17,spring-base,.051,.143,plaster);
            f.box(s*(radius+.24),base,.077,spring-base,.028,.09,stone);
        }
        for(let i=-10;i<10;i++){
            const u=i*radius/10,v=(i+1)*radius/10;
            m.face4(arch(f,u),arch(f,v),f.pt(v,11.73),f.pt(u,11.73),col,f.n);
        }
        archBand(m,f,spring,radius,.075,plaster,.16);
        archBand(m,f,spring,radius+.16,.042,stone,.089);
        // Raised inscription tablet and recessed lancet over the passage.
        f.box(0,5.86,1.93,.51,.045,.125,stone);
        f.panel(0,5.91,1.83,.41,.116,col);
        if(f===front)tablet(m,f);
        f.panel(0,7.21,1.18,1.64,.015,glass);
        for(let i=-6;i<6;i++) {
            const u=.59*i/6,v=.59*(i+1)/6;
            m.face4(f.pt(u,8.85,.015),f.pt(v,8.85,.015),f.pt(v,8.85+lancet(.59,v),.015),
                f.pt(u,8.85+lancet(.59,u),.015),glass,f.n);
        }
        archBand(m,f,8.85,.59,.087,stone,.083);
        archBand(m,f,8.85,.68,.13,plaster,.084);
        for(const s of [-1,1]) {
            f.box(s*.635,7.21,.09,1.64,.045,.09,stone);
            f.box(s*.722,7.21,.088,1.64,.069,.144,plaster);
        }
        f.box(0,7.13,1.64,.087,.065,.29,plaster);
    }
    // Jambs support solid lateral faces all the way up to the belt.
    for (const [p,q] of [[a,b],[c,d]]) {
        const f=edge(m,p,q,centre(ring));
        f.panel(0,spring,f.len,11.73-spring,0,col);
    }
    // Two projecting pinnacles with small blind arches.
    for(const s of [-1,1]){
        const u=s*2.58;
        front.box(u,base,1.18,5.1-base,.094,.21,col);
        front.box(u,5.07,1.24,.15,.114,.29,plaster);
        front.box(u,5.22,.99,3.63,.104,.216,col);
        front.recess(u,8,.38,.71,.221,dim,plaster);
        m.face3(front.pt(u-.62,8.83,.228),front.pt(u+.62,8.83,.228),front.pt(u,9.61,.228),plaster,front.n);
    }
    const pavement=[mix(a,d,.5-gap),mix(a,d,.5+gap),mix(b,c,.5+gap),mix(b,c,.5-gap)];
    m.flatFan(pavement,.026,shadeRgb(stone,.76));
    for (let i=0;i<8;i++){
        const d=.19+i*.086;
        front.box(-1.27,.06,.025,2.1,-d,.027,iron);
        front.box(1.27,.06,.025,2.1,-d,.027,iron);
    }
    for (const s of [-1,1]) for (const y of [.29,1.72,1.95])
        front.box(s*1.27,y,.052,.046,-.49,.698,iron);
}

function crown(m,ring,y,h,c) {
    wall(m,ring,y,y+h,c);
    band(m,ring,y-.08,.09,1.046,plaster);
    band(m,ring,y+h-.19,.19,1.076,plaster);
    const mid=centre(ring);
    for(let i=0;i<ring.length;i++){
        const f=edge(m,ring[i],ring[(i+1)%ring.length],mid);
        const count=Math.max(2,Math.round(f.len/.41));
        for(let k=0;k<count;k++)
            f.box(((k+.5)/count-.5)*f.len,y+.09,.146,h*.41,.058,.154,plaster);
    }
}

function upperMasonry(m,rings) {
    const [base,square,inner]=rings, col=colour(1);
    crown(m,base,11.73,.49,stone);
    skirt(m,scale([base[3],base[1],base[0],base[5]],centre(base),1.05),12.236,square,12.46,zinc);
    wall(m,square,12.46,14.9,col);
    const mid=centre(square);
    for(let i=0;i<4;i++){
        const f=edge(m,square[i],square[(i+1)%4],mid);
        const w=f.len*.268;
        for(const k of [-1,0,1]){
            const u=k*f.len*.304;
            f.panel(u,12.72,w,1.84,.015,stone);
            f.panel(u,12.8,w-.16,1.68,.038,col);
            f.round(u,13.59,.419,.419,.071,plaster);
            f.round(u,13.59,.343,.343,.083,dim);
            f.round(u,13.57,.292,.292,.097,stone);
            for(let j=-3;j<4;j++)f.box(u+j*.107,14.22,.038,.108,.068,.039,dim);
        }
        const fr=edge(m,base[[0,1,3,5][i]],base[[1,3,5,0][i]],mid);
        for(let j=-7;j<=7;j++) fr.box(j*.32,11.372,.116,.19,.044,.114,plaster);
    }
    crown(m,square,14.9,.45,stone);
    // The central rectangle sets the lengths of the octagon's straight
    // faces. Join the shoulders on either side to make the four chamfers.
    const oct=[mix(square[3],square[0],.2),mix(square[3],square[0],.8),
        mix(square[0],square[1],.173),mix(square[0],square[1],.827),
        mix(square[1],square[2],.2),mix(square[1],square[2],.8),
        mix(square[2],square[3],.178),mix(square[2],square[3],.828)];
    const drum=scale(oct,centre(inner),.95);
    m.flatFan(scale(square,mid,1.062),15.37,zinc);
    wall(m,drum,15.37,19,col);
    band(m,drum,15.93,.105,1.03,plaster);
    for (let i=0;i<8;i++) {
        const f=edge(m,drum[i],drum[(i+1)%8],mid);
        if(i%2===0) {
            for(const x of [-.289,.289]) {
                f.recess(x,16.04,.397,1.52,.03,x>0?iron:stone,plaster);
                if (x>0) for(let j=0;j<8;j++) f.panel(x,16.09+j*.15,.38,.039,.07,wood);
            }
            f.round(0,18.08,.204,.204,.029,stone);
            f.round(0,18.08,.158,.158,.038,plaster);
            m.face3(f.pt(-f.len/2,19),f.pt(f.len/2,19),f.pt(0,20.04),col,f.n);
            for(const s of [-1,1]){
                m.face4(f.pt(0,19.965,.039),f.pt(0,20.12,.039),
                    f.pt(s*f.len*.52,19.05,.039),f.pt(s*f.len*.52,18.89,.039),plaster,f.n);
                for (let j=0;j<4;j++) {
                    const u=s*(j+.5)*f.len*.118, y=19.34-j*.213;
                    f.box(u,y,.161,.17,.073,.165,plaster);
                    f.panel(u,y-.105,.101,.11,.052,dim);
                }
            }
        } else {
            for(let k=-1;k<=1;k++) f.box(k*.33,18.56,.168,.24,.079,.163,plaster);
            f.box(0,18.91,f.len+.1,.092,.04,.17,plaster);
        }
    }
    // Carry each triangular gable back to the timber lantern.
    const c=at(centre(drum),20.08);
    for(let i=0;i<8;i++){
        const a=at(drum[i],19), b=at(drum[(i+1)%8],19);
        if(i%2)m.face3(a,b,c,zinc,up);
        else{
            const p=at(mix(drum[i],drum[(i+1)%8],.5),20.04);
            m.face3(a,p,c,zinc,up);m.face3(p,b,c,zinc,up);
        }
    }
}

function lantern(m,rings) {
    const p=rings[5],mid=centre(p),cap=scale(p,mid,1.146);
    wall(m,p,19.58,21.88,oak);
    band(m,p,19.982,.075,1.1,wood);
    const high=at(centre(rings[6]),24.92);
    for(let i=0;i<4;i++){
        const f=edge(m,p[i],p[(i+1)%4],mid);
        for(const s of [-1,1]){
            f.recess(s*.393,20.25,.396,1.13,.019,iron,wood);
            for(let j=0;j<7;j++) f.panel(s*.393,20.29+.123*j,.384,.041,.064,oak);
            f.box(s*(f.len/2-.047),20.02,.123,1.85,.018,.128,wood);
        }
        const a=at(cap[i],21.88), b=at(cap[(i+1)%4],21.88);
        const ridge=at(mix(cap[i],cap[(i+1)%4],.5),22.88);
        m.face3(a,b,ridge,oak,f.n);
        m.face3(a,ridge,high,zinc,up);
        m.face3(ridge,b,high,zinc,up);
        for (const s of [-1,1]){
            const end=s<0?a:b;
            m.face4(end,ridge,[ridge[0],22.97,ridge[2]],[end[0],21.97,end[2]],wood,f.n);
        }
        f.round(0,22.16,.106,.106,.216,iron);
    }
    // Connect the projecting gables to the lantern.
    skirt(m,p,21.858,cap,21.88,wood);
    const [x,,z]=high;
    for (let i=0;i<6;i++){
        const w=.33*Math.sin(Math.PI*(i+.5)/6);
        m.box(x,24.87+i*.055,z,w,.055,w,Math.PI*i/6,gilt);
    }
    m.box(x,25.17,z,.046,1.24,.046,0,iron);
    m.box(x,25.93,z,.866,.049,.049,-.855,iron);
}

// The two points of interest project into openings 8 and 11. Cut recesses
// for their merchandise and retain the semicircular fanlights above them.
// Fixtures illustrate the tagged trade, not a survey of the merchandise.
const bayNames=['Romanian Boutique','LIBRĂRIA PAULINE'];
const openings=[7,10];
export function arcadeLettering(name,L) {
    const i=bayNames.indexOf(name);
    if (i<0 || Math.abs(L-22.91)>.12) return;
    return {centre:L*(openings[i]+.5)/11,y:2.436,width:1.18};
}

function showcase(f,u,books) {
    const maple=rgb('#b67c46'),cream=rgb('#eed8ac'), green=rgb('#4d685b');
    const palette=[rgb('#973e32'),blue,cream,green,gilt,rgb('#793447')];
    const box=(x,y,w,h,d,l,c)=>f.box(u+x,y,w,h,d,l,c);
    box(0,.18,1.39,2.21,-1.28,.1,books?oak:maple);
    for (const s of [-1,1]){
        box(s*.666,.15,.083,2.257,-.54,1.361,cream);
        box(s*.662,.18,.106,2.18,.084,.146,wood);
    }
    box(0,.145,1.39,.087,-.534,1.382,stone);
    box(0,2.309,1.37,.076,-.533,1.376,wood);
    box(0,2.252,.789,.055,-.59,.147,cream);
    box(0,.18,1.25,.422,-.976,.494,wood);
    for(let j=0;j<(books?4:3);j++) {
        const y=.602+j*(books ? .373 : .506);
        box(0,y,1.26,.047,-.976,.507,maple);
        if (books) {
            for (let k=0;k<12;k++){
                const x=(k-5.5)*.102;
                const h=.201+.019*((j*5+k*3)%6);
                const d=-.904-.021*((k+j)%3);
                box(x,y+.047,.094,h,d,.258,palette[(k*5+3*j)%6]);
                box(x,y+.086,.071,.014,d+.132,.012,gilt);
            }
        } else {
            for (let k=0;k<4;k++){
                const x=(k-1.5)*.293;
                const c=palette[(k*2+3*j)%6];
                if (j===2) {
                    box(x,y+.047,.216,.305,-.926,.055,oak);
                    box(x,y+.075,.176,.257,-.887,.031,cream);
                    f.round(u+x,y+.211,.066,.085,-.863,c);
                } else {
                    box(x,y+.047,.221,.196,-.911,.239,c);
                    box(x,y+.234,.242,.057,-.911,.267,cream);
                    box(x,y+.046,.041,.242,-.784,.021,gilt);
                }
            }
        }
    }
    box(0,.18,1.2,.465,-.267,.418,books?green:oak);
    box(0,.645,1.24,.04,-.267,.446,cream);
    for (let i=-2;i<=2;i++) {
        const x=i*.208, c=palette[2+i];
        box(x,.685,.166,.246,-.254,.053,c);
        box(x,.825,.103,.044,-.223,.015,cream);
    }
    box(0,.17,1.42,.088,.085,.149,wood);
    box(0,2.329,1.46,.077,.085,.136,wood);
}

function arcade(m,r,base,collision) {
    const c=centre(r),front=edge(m,r[7],r[0],c);
    const col=colour(9), shade=shadeRgb(col,.84), sill=shadeRgb(col,.69);
    const axis=[-front.n[0],-front.n[2]], offsets=r.map(([x,z])=>x*axis[0]+z*axis[1]);
    const cap=roofMesh(r,[],{axis,shape:'hipped',riseM:1.73,totalM:10,eavesM:8.27,
        low:Math.min(...offsets),high:Math.max(...offsets)},triangulate);
    for (const t of cap.faces) m.face3(...t,zinc,up);
    for (const [i,quad] of cap.walls.entries())m.face4(...quad,col,cap.wallNormals[i]);
    for(let i=0;i<r.length;i++) {
        const f=edge(m,r[i],r[(i+1)%r.length],c);
        if(i===7){
            f.panel(0,base,f.len,.15-base,0,col);
            f.panel(0,2.38,f.len,8.27-2.38,0,col);
        } else f.panel(0,base,f.len,8.27-base,0,col);
        if(i===5 || i===6 || i===7)continue;
        f.box(0,8.16,f.len+.058,.13,.064,.19,oak);
        if (i===4 || i===0 || i===1)continue;
        const count=Math.floor(f.len/3);
        for(let j=0;j<count;j++){
            const u=f.len*((j+.5)/count-.5);
            f.panel(u,1.06,1.16,2.02,.016,iron);
            f.box(u,1.06,.043,2.02,.052,.098,oak);
            f.box(u,1.8,1.18,.049,.053,.1,wood);
            f.box(u,1,.135+1.16,.078,.037,.21,sill);
        }
        // Courtyard timber gallery. The photograph shows an enclosed
        // ground level below the dark wood balustrade and carved supports.
        f.panel(0,4.1,f.len,3.97,.016,shade);
        f.box(0,4.03,f.len,.13,.21,.53,sill);
        f.box(0,5.10,f.len,.096,.41,.114,oak);
        f.box(0,7.84,f.len,.173,.265,.6,wood);
        for(let j=0;j<=count;j++){
            const u=f.len*(j/count-.5);
            f.box(u,4.09,.132,3.78,.409,.146,oak);
            f.box(u,7.52,.224,.25,.409,.18,wood);
            if(j) f.panel(u-f.len/count*.5,4.15,1.01,2.62,.034,iron);
        }
        for(let j=1;j<count*10;j++)f.box(f.len*(j/(count*10)-.5),4.16,.05,.95,.409,.039,wood);
    }
    for (const [y,h,d,depth,tone] of [[base,.15-base,.037,.096,sill],[4.49,.148,.05,.203,dim],
        [4.64,.11,.112,.289,col],[8.031,.132,.033,.248,wood],[8.166,.18,.119,.348,iron]])
        front.box(0,y,front.len,h,d,depth,tone);
    // Four paired bays and a wider triplet under the final archivolt.
    const unit=front.len/11;
    let start=-front.len/2;
    for(let i=0;i<5;i++){
        const count=i===4?3:2, w=count*unit, u=start+w/2;
        const radius=(w-.38)*.5;
        const spring=2.92, rise=1.42;
        front.panel(u,2.38,w-.38,spring-2.38,.027,shade);
        front.round(u,spring,radius,rise,.027,shade,0,Math.PI,18);
        const arc=(t,g)=>front.pt(u+(radius+g)*Math.cos(t),spring+(rise+g)*Math.sin(t),.124);
        for(let j=0;j<18;j++){
            const a=j*Math.PI/18,b=(j+1)*Math.PI/18;
            m.face4(arc(a,0),arc(a,.098),arc(b,.098),arc(b,0),plaster,front.n);
        }
        for(let j=0;j<count;j++){
            const x=start+(j+.5)*unit;
            if(openings.includes(2*i+j)) {
                for (const s of [-1,1]) {
                    const width=(unit-1.31)/2;
                    front.panel(x+s*(unit-width)/2,.15,width,2.23,.016,shade);
                }
                front.round(x,2.38,.713,.755,.037,glass,0,Math.PI);
                front.recess(x,.16,1.43,3.08,.038,null,stone);
                showcase(front,x,i===4);
                continue;
            }
            front.panel(x,.15,unit,2.23,.016,shade);
            front.recess(x,.16,1.43,3.08,.038,glass,stone);
            front.box(x,.17,.058,2.42,.085,.095,oak);
            front.box(x,2.371,1.444,.105,.094,.099,oak);
            front.box(x,.194,1.465,.16,.088,.129,wood);
            for(const s of [-1,1]) {
                front.panel(x+s*.356,.38,.602,1.816,.098,shadeRgb(glass,1.24+.15*((i+j)%3)));
                front.box(x+s*.103,1.095,.025,.353,.16,.063,gilt);
            }
        }
        const y=i===4?3.768:3.661;
        front.round(u,y,.318,.318,.094,stone);
        front.round(u,y,.257,.257,.103,oak);
        front.round(u,y,.191,.191,.111,plaster);
        front.round(u,y,.115,.115,.119,shade);
        if (i<4) {
            front.box(start+w,.03,.308,2.88,.095,.246,col);
            front.box(start+w,2.79,.509,.134,.107,.309,stone);
        }
        start+=w;
    }
    // Six tall upper windows, the outside pair shuttered on the survey date.
    for(let i=0;i<6;i++){
        const u=front.len*((i+.5)/6-.5);
        front.round(u,7.04,.816,.554,.028,shade,0,Math.PI);
        front.round(u,7.294,.106,.106,.057,sill);
        front.panel(u,5.354,1.242,1.752,.026,glass);
        for(const s of [-1,1]){
            front.box(u+s*.641,5.318,.119,1.815,.079,.156,oak);
            if(!i || i===5) front.box(u+s*.3,5.374,.58,1.648,.063,.089,iron);
            else front.panel(u+s*.3,5.428,.482,1.527,.069,blue);
            front.box(u+s*.53,5.32,.052,1.767,.088,.073,wood);
        }
        front.box(u,5.34,.063,1.766,.104,.137,oak);
        front.box(u,7.013,1.41,.124,.063,.145,oak);
        front.box(u,5.239,1.61,.13,.119,.298,sill);
        front.round(u,4.977,.145,.145,.071,dim);
    }
    collision.push({sourceId:id(9),poly:r,minH:0,h:10});
}

export function emitBaratiaGate(plan,m,collision,base=0,arcadeOffset=0) {
    const start=m.ic, pieces=[], rings=plan.rings;
    passage(m,rings[0],base,pieces);
    upperMasonry(m,rings);
    lantern(m,rings);
    const startArcade=m.vc;
    arcade(m,rings[9],base-arcadeOffset,pieces);
    if (arcadeOffset) for(let i=startArcade;i<m.vc;i++)m.p[3*i+1]+=arcadeOffset;
    for(const v of pieces) {
        const xs=v.poly.map(p=>p[0]),zs=v.poly.map(p=>p[1]);
        const hw=(Math.max(...xs)-Math.min(...xs))*.5,hd=(Math.max(...zs)-Math.min(...zs))*.5;
        collision.push({...v,x:Math.min(...xs)+hw,z:Math.min(...zs)+hd,hw,hd,r:Math.hypot(hw,hd),
            holes:[],angle:0,y0:v.minH,y1:v.h,estimated:true});
    }
    return (m.ic-start)/3;
}
