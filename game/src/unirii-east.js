// Unirii and Old Town use separate projected coordinates for these same OSM
// ways. Only the measured arrangement is handled here. See unirii-baratia.md.
import { rgb, shadeRgb } from './geobuild.js';
import { signedArea, TILE } from './world-shared.js';
import { triangulate } from './triangulate.js';
import { roofMesh } from './building-roofs.js';
import { WALL_TONES } from './building-wall-tones.js';

const iron=rgb('#413d3b'), glass=rgb('#39464d'), zinc=rgb('#6a7379'), white=rgb('#f2eddf'),
    oak=rgb('#76472b'), reveal=rgb('#716456'), burgundy=rgb('#914e48');
const bakery='w1078908531', house='w658582890', corner='w658582886', bay='w658582889';
export const church='w1448388407';
const joined=[[-392.93,-166.73],[-397.14,-170.62],[-401.42,-174.57],[-401.13,-174.89],[-402.09,-175.86],
    [-399.85,-178.27],[-400.12,-178.51],[-398.24,-180.57],[-389.29,-190.36],[-390.5,-191.45],
    [-388.4,-195.7],[-381.97,-193.46],[-380,-191.65],[-375.94,-187.91],[-373.41,-185.57],
    [-376.83,-181.8],[-389.03,-168.43],[-389.33,-168.71],[-391.59,-166.06],[-392.59,-167.09],
    [-387.91,-191.88],[-385.47,-189.67],[-398.86,-177.37],[-390.3,-169.6],[-379.4,-184.15]];
const sections=[
    ['w1448388406',5.8,[11,10,9,8,20,21],.96],
    ['w1448388408',13.8,[6,5,22,23,17,16,15,24,21,20,8,7],2.1],
    ['w1448388409',8,[11,12,13,24,21]],
    ['w1448388410',6.45,[17,18,19,23]],
    ['w1448388411',5.8,[15,14,13,24],.96],
    ['w1448388412',13.2,[22,3,2,1,0,19,23],2.1],
    ['w1448388413',6.45,[3,4,5,22]]
];
const profiles={
    [bakery]:[3.9,[[-403.90,-237.81],[-403.42,-230.58],[-399.52,-230.73],[-398.75,-236.56],[-399.46,-236.81],[-399.47,-238.31]]],
    [bay]:[4,[[-277.57,-54.11],[-271.99,-62.08],[-266.92,-57.70],[-273.45,-51.13]]],
    [corner]:[4,[[-282.01,-37.90],[-285.25,-39.87],[-285.97,-42.46],[-277.57,-54.11],[-273.45,-51.13],[-280.23,-40.92]]],
    [house]:[9.6,[[-271.99,-62.08],[-261.7,-74.9],[-251.3,-67],[-266.92,-57.7]]],
    [church]:[13.8,joined.slice(0,20)]
};
export const baratiaParts=sections.map(([id])=>id);
for (const [id,h,indices] of sections) profiles[id]=[h,indices.map(i=>joined[i])];

export function fitsEast(id,ring,visit=false) {
    const ref=profiles[id]?.[1];
    if (!ref || ref.length!==ring?.length) return false;
    const [dx,dz]=visit ? [755.8,177.8] : [0,0];
    return ring.every(([x,z],i)=>Math.hypot(x-ref[i][0]-dx,z-ref[i][1]-dz)<(visit ? .27 : .08));
}

// Each frame is read from left to right from the pavement. Small details
// are on the separate trim mesh in driving mode.
function street(wall,trim,a,b) {
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]), x=(b[0]-a[0])/L, z=(b[1]-a[1])/L;
    const point=(u,y,d=0)=>[a[0]+x*u-z*d,y,a[1]+z*u+x*d];
    const panel=(u,y,w,h,c,d=.025,tile=TILE.plain)=>{
        const p=point(u-w/2,y,d), q=point(u+w/2,y,d);
        wall.wall(p[0],p[2],q[0],q[2],y,y+h,-z,x,c,0,w/3,0,h/3,tile);
    };
    function box(u,y,w,h,depth,c,d=0) {
        const [px,,pz]=point(u,y,d+depth/2);
        trim.box(px,y,pz,depth,h,w,Math.atan2(x,z),c);
    }
    function face(coords,c) {
        const pts=coords.map(p=>point(...p));
        if(pts.length===3) wall.face3(...pts,c,[-z,0,x]);
        else wall.face4(...pts,c,[-z,0,x]);
    }
    return {L,point,panel,box,face,nx:-z,nz:x};
}

function hatch(f) {
    const {L,panel,box,face}=f;
    const blue=rgb('#1b5b82'), tile=rgb('#884236'), bread=rgb('#db994d');
    // Narrow ceramic tiles, metal serving ledge and display case.
    const trays=[[5,3],[4],[4,6]];
    panel(L/2,.12,L,3.62,shadeRgb(tile,1.48),.012);
    for(let i=0;i<21;i++) {
        const y=.14+i*.17;
        panel(L/2,y,L,.155,tile,.021);
        for (let u=.24+(i%2)*.24;u<L;u+=.48)
            if(y<1 || y>2.77 || u<.69 || u>L-.5) panel(u,y,.013,.157,shadeRgb(white,.53),.026);
    }
    panel(L/2,1,L-1.05,1.86,iron,.043);
    for(let i=0;i<3;i++) {
        const x=L/2+(i-1)*(L-1.13)/3;
        panel(x,1.055,(L-1.13)/3-.052,1.76,glass,.055);
        if(i)box(x-(L-1.13)/6,1.04,.054,1.79,.112,iron,.04);
        // Serving opening in the middle. Vary the stock across the trays.
        for(const [j,n] of trays[i].entries()) {
            const y=1.1+j*.35;
            box(x,y,1.86,.044,.24,oak,.064);
            box(x,y+.032,1.86,.039,.021,zinc,.288);
            for(let m=0;m<n;m++) {
                const u=x+(m-(n-1)/2)*1.75/n, w=1.51/n;
                const col=shadeRgb(bread,.68+.075*((i+j+3*m)%6));
                const h=.091+.026*((m+i+j)%3);
                box(u,y+.044,w,h,.154,col,.105);
                box(u,y+.044+h,w*.74,.031,.128,shadeRgb(col,1.15),.116);
            }
        }
    }
    box(L/2,.94,L-.87,.065,.38,white);
    box(L/2,2.87,L-.16,.76,.29,blue);
    face([[.06,2.9,.24],[L-.06,2.9,.24],[L-.06,2.55,1.01],[.06,2.55,1.01]],blue);
    box(L/2,2.42,L-.12,.14,.045,blue,.97);
    box(L/2,3.78,L,.10,.13,zinc);
    const [x,,z]=f.point(L/2,3.24,.31);
    return {x,z,nx:f.nx,nz:f.nz,centreY:3.24,width:3.53,height:.52};
}

function grilles(f,isBay,cornerEnd) {
    const {L,box,panel}=f;
    const n=cornerEnd ? 1 : isBay ? 3 : 5;
    const spacing=L/n;
    for(let i=0;i<n;i++) {
        const x=spacing*(i+.5), w=Math.min(2.11,spacing-.43);
        const door=cornerEnd || (i===1 && !isBay), y=door ? .17 : 1.38;
        panel(x,y-.08,w+.15,2.75-y,reveal);
        panel(x,y,w,2.61-y,glass,.052);
        for(let u=-w/2;u<=w/2;u+=.157) box(x+u,y,.029,2.61-y,.043,iron,.084);
        for(let j=0;j<2;j++) box(x,y+(2.61-y)*(.26+.45*j),w,.038,.04,iron,.11);
        box(x,y-.094,w+.17,.10,.18,zinc);
    }
    box(L/2,2.68,L,.087,.12,shadeRgb(zinc,1.14));
    box(L/2,3.0,L,.08,.11,zinc);
    if(isBay) {
        // The corner shop's pitched roof ends lower on the street.
        box(L/2,3.91,L,.09,.11,zinc);
        // Plaster loss near no. 4 exposes the bond below the coping.
        const brick=rgb('#947364');
        for(let row=0;row<8;row++) {
            const offset=.36+(row%2)*.13;
            for(let j=0;j<8;j++) {
                const u=offset+.254*j;
                if(row<[3,1,0,2,2,4,5,6][j])continue;
                panel(u,3.12+row*.095,.242,.086,shadeRgb(brick,.85+.065*((j+row*2)%5)),.016);
            }
        }
    }
}

function baiaFour(f) {
    const {L,box,panel}=f, step=L/6, green=rgb('#607067');
    panel(L/2,.12,L,.68,green);
    const frames=rgb('#e4dcd1');
    for(let k=0;k<6;k++) {
        const u=(k+.5)*step;
        const w=k===1?1.23:1.42;
        const frame=k===1?oak:frames;
        panel(u,.17,w,2.83,frame,.04);
        panel(u,k===1?.22:.85,w-.21,k===1?2.13:1.52,k===1?shadeRgb(oak,.62):k===3?zinc:glass,.062);
        panel(u,2.46,w-.21,.389,shadeRgb(glass,.76),.062);
        box(u,2.395,w,.066,.115,frame);
        if(k===1)box(u+.34,1.07,.106,.033,.081,zinc,.072);
        if(k===3||k===4)for(let t=-3;t<=3;t++)box(u+t*.158,.847,.019,1.53,.022,iron,.085);
        for(let j=0;j<2;j++) {
            const y=j?6.79:3.58, h=j?1.94:2.39;
            panel(u,y-.097,1.62,h+.23,burgundy,.02);
            panel(u,y,1.46,h,frames,.044);
            panel(u,y+.08,1.28,h-.19,shadeRgb(glass,.96+((k*2+j)%5)*.14),.065);
            if(!j) {
                box(u,y,.057,h,.103,frames);
                box(u,y+h*.75,1.31,.066,.102,frames);
                const arch=(x,r)=>[u+x,y+h+r-.17*x*x,.069];
                for(let q=-4;q<4;q++)f.face([arch(q*.201,.08),arch((q+1)*.201,.08),
                    arch((q+1)*.201,.167),arch(q*.201,.167)],shadeRgb(burgundy,.85));
            }
            box(u,y-.13,1.76,.104,.19,burgundy);
        }
    }
    const unit=step*3.01;
    box(unit,6.09,.83,.53,.355,shadeRgb(frames,.86),.16);
    for(let i=0;i<8;i++)box(unit-.087,6.14+.051*i,.47,.032,.018,zinc,.515);
    box(L/2,3.23,L-.23,.21,.87,shadeRgb(white,.77));
    for(let i=0;i<70;i++) box(.2+(L-.4)*i/69,3.44,i%5 ? .024 : .05,.91,.041,iron,.804);
    for(const y of [3.53,4.28])box(L/2,y,L-.29,.05,.062,burgundy,.79);
    for(const y of [6.31,9.21,9.4])box(L/2,y,L,.112,.15,burgundy);
    for(const x of [.12,L-.12]) box(x,.17,.11,9.16,.14,burgundy);
}

export function eastFront(id,ring,walls,trim,roof,colour,base=0) {
    const rev=signedArea(ring)>0;
    let plaque;
    for(let i=0;i<ring.length;i++) {
        if(id===bakery && i===5)continue; // party wall inside the taller block
        const a=ring[i], b=ring[(i+1)%ring.length];
        const f=street(walls,trim,rev?b:a,rev?a:b);
        const top=roof.eavesM;
        f.panel(f.L/2,base,f.L,top-base,colour,0,TILE.plain+16*6);
        if(i===0 && id===bakery)plaque=hatch(f);
        if(i===0 && id===house)baiaFour(f);
        if(i===0 && id===bay)grilles(f,true,false);
        if(id===corner && i<=2)grilles(f,false,i!==2);
    }
    const cap=roofMesh(ring,[],roof,triangulate);
    if(plaque) cap.plaque=plaque;
    return cap;
}

function arch(f,u,y,r,h,col,d) {
    f.panel(u,y,2*r,h,col,d);
    for(let i=0;i<12;i++) {
        const p=i=>[u+r*Math.cos(i*Math.PI/12),y+h+r*Math.sin(i*Math.PI/12),d];
        f.face([[u,y+h,d],p(i),p(i+1)],col);
    }
}

function portal(f) {
    const {L,panel,box}=f, m=L/2;
    for(const u of [.21,L-.21]) box(u,.15,.38,10.96,.134,white);
    panel(m,.18,6,3.6,white,.04);
    panel(m,.18,4.8,3.38,reveal,.065);
    for(let j=-2;j<=2;j++) {
        const x=m+j*.938;
        box(x,.18,.891,3.33,.095,oak,.074);
        for(const y of [.49,1.77])panel(x,y,.71,1.06,shadeRgb(oak,.72),.173);
    }
    for(const s of [-1,1]) {
        for(let j=0;j<3;j++)box(m+s*(2.51+.229*j),.15,.19,3.48,.21-j*.041,white,.053);
        box(m+s*2.087,1.18,.063,.36,.067,iron,.18);
        box(m+s*1.91,2.12,.28,.44,.025,white,.185);
    }
    box(m,3.48,6.47,.197,.83,white);
    box(m,3.68,6.5,.087,.87,iron);
    arch(f,m,3.91,.81,1.99,white,.063);
    arch(f,m,3.96,.66,1.94,reveal,.085);
    // Gilded figure on the small projecting sill.
    const gold=rgb('#d5ac68');
    box(m,3.9,1.37,.16,.31,white);
    box(m,4.06,.65,.124,.37,shadeRgb(white,.85));
    // Half-round pleats, shoulders, hood and lowered arms.
    const sections=[[4.18,.276],[4.37,.228],[4.98,.157],[5.24,.207],[5.37,.16],
        [5.42,.098],[5.555,.132],[5.68,.097],[5.718,.023]];
    const relief=([y,r],j)=>[m+Math.cos(j*Math.PI/10)*r,y,.114+Math.sin(j*Math.PI/10)*r*(j%2?1:.82)];
    for(let i=1;i<sections.length;i++)for(let j=0;j<10;j++){
        const a=sections[i-1],b=sections[i];
        f.face([relief(a,j),relief(a,j+1),relief(b,j+1),relief(b,j)],shadeRgb(gold,j%2?1:.85));
    }
    for(const s of [-1,1]) {
        f.face([[m+s*.148,5.36,.17],[m+s*.071,5.19,.219],
            [m+s*.294,4.883,.245],[m+s*.389,4.946,.176]],gold);
        box(m+s*.35,4.83,.066,.117,.073,gold,.182);
    }
    for(const s of [-1,1]) {
        for(let j=0;j<5;j++) {
            const u=m+s*(1.59+j*.842), y=9.74-j*.256;
            arch(f,u,y,.384,.57,white,.046);
            arch(f,u,y+.054,.302,.514,shadeRgb(reveal,1.53),.068);
            box(u,y-.053,.82,.087,.15,white);
        }
        for(let j=0;j<13;j++) {
            const u=m+s*(.215+j*.427), y=12.35-j*.151;
            box(u,y,.183,.45,.19,white);
        }
        f.face([[m,13.21,.04],[m+s*L*.5,11.09,.04],[m+s*L*.5,10.90,.04],[m,13.02,.04]],white);
    }
    // Circular inset and crossed bars below the crest.
    const disk=(a,r,d)=>[m+r*Math.cos(a),11.11+r*Math.sin(a),d];
    for(let i=0;i<24;i++){
        const a=Math.PI*i/12,b=a+Math.PI/12;
        f.face([disk(a,.49,.06),disk(a,.64,.06),disk(b,.64,.06),disk(b,.49,.06)],white);
        f.face([[m,11.11,.044],disk(a,.49,.044),disk(b,.49,.044)],reveal);
    }
    for(let s of [-1,1]) f.face([[m-.39,11.11+s*.3,.087],[m-.36,11.11+s*.4,.087],
        [m+.39,11.11-s*.3,.087],[m+.36,11.11-s*.4,.087]],white);
    box(m,10.62,.074,.98,.095,white);
    box(m,13.13,.15,1.25,.18,white);
    box(m,13.86,.86,.14,.21,white);
}

function apse(f) {
    const {L,panel,box,face}=f,m=L/2;
    panel(m,.11,4.18,4.79,shadeRgb(white,.55));
    panel(m,.16,3.68,4.61,shadeRgb(white,.79),.043);
    for(let i=0;i<18;i++){
        const arc=i=>[m+2.02*Math.cos(i*Math.PI/18),5.02+1.35*Math.sin(i*Math.PI/18),.056];
        face([[m,5.02,.056],arc(i),arc(i+1)],glass);
    }
    for(let j=-4;j<=4;j++)box(m+j*.403,5.02,.065,1.35*Math.sqrt(1-(j*.2)**2),.124,iron);
    box(m,4.91,4.28,.13,.235,white);
    for(const y of [7.25,7.71,7.89])box(m,y,L,.099,.20,white);
}

export function baratiaRoof(walls,trim,rings,base=0) {
    const pieces=[],faces=[],colours=[],ridge=rgb('#656665');
    const result={faces,colours,walls:[],pieces,heightAt(x,z,r=0) {
        let y=null;
        for(const cap of pieces) {
            const h=cap.heightAt(x,z,r);
            if(h!=null && (y==null || h>y)) y=h;
        }
        return y;
    }};
    for (const [id,h,indices,rise=0] of sections) {
        const ring=rings.get(id),wall=rgb(WALL_TONES[id]);
        const axis=rise===.96 ? [-.674,.739] : [.738,.675];
        const proj=ring.map(([x,z])=>x*axis[0]+z*axis[1]);
        const p={axis,low:Math.min(...proj),high:Math.max(...proj),totalM:h,riseM:rise,eavesM:h-rise,
            shape:rise===.96?'skillion':rise?'gabled':'flat'};
        const cap=roofMesh(ring,[],p,triangulate);
        pieces.push(cap);
        for(const t of cap.faces){faces.push(t);colours.push(rise?zinc:ridge);}
        for(const [i,quad]of cap.walls.entries()) walls.face4(...quad,wall,cap.wallNormals[i]);
        const rev=signedArea(ring)>0;
        for(let i=0;i<ring.length;i++) {
            const j=(i+1)%ring.length;
            const f=street(walls,trim,ring[rev?j:i],ring[rev?i:j]);
            const u=indices[i],v=indices[j];
            const adjacent=sections.find(([other,,keys])=>id!==other && keys.includes(u)&&keys.includes(v));
            // The seven parts tile the parent. Retain only the taller skin
            // where they meet. Overlap below the roof line seals the slope.
            if(adjacent && adjacent[1]>=h) continue;
            const start=adjacent ? adjacent[1]-(adjacent[3]||0) : base;
            if(start<p.eavesM)f.panel(f.L/2,start,f.L,p.eavesM-start,wall,0,TILE.plain+6*16);
            if(adjacent)continue;
            const m=f.L/2;
            if(id==='w1448388413'||id==='w1448388410') {
                f.box(m,6.26,f.L,.167,.13,white);
                if(i===0 && id==='w1448388413' || i===1 && id==='w1448388410') {
                    f.panel(m,2.47,.58,1.65,glass);
                    f.box(m,2.41,.83,.081,.14,white);
                }
            }else if(id==='w1448388406' && i===0 || id==='w1448388411' && i===1) {
                for(let k=0;k<(f.L>5?2:1);k++) {
                    const x=f.L>5 ? (.25+.5*k)*f.L : m;
                    f.panel(x,3.39,.96,.65,white);
                    f.panel(x,3.46,.84,.52,glass,.043);
                }
            }else if(id==='w1448388408' && f.L>9) {
                for(let k=0;k<4;k++)arch(f,(k+.5)*f.L/4,6.73,.64,2.6,glass,.037);
                f.box(m,11.49,f.L,.15,.24,white);
            }
        }
    }
    const entry=rings.get('w1448388412'), back=rings.get('w1448388409');
    portal(street(walls,trim,entry[2],entry[4]));
    apse(street(walls,trim,back[2],back[0]));
    return result;
}

function eligible(b) {
    if(!b || !b.reviewedHeight || b.h!==profiles[b.sourceId]?.[0] || b.minH || b.sourceColour ||
        b.holes?.length || b.assembly || b.overlapCut || b.passages?.length || b.passageSolids ||
        b.roofProfile?.totalM!==b.h || b.roofProfile.raw?.['roof:shape'] || b.roofProfile.originalOSM?.['roof:shape'])return false;
    return fitsEast(b.sourceId,b.ring);
}

// OSM n1814904360 is 3.7 m inside the northern apartment block. Retain
// the source coordinates and move just the fascia and counter south.
export function linkCovrigi(buildings,data,str) {
    const block=buildings.find(b=>b.sourceId==='w1078908530');
    const r=block && data.pois?.[block.poiSign];
    if(!r || block.skip || block.name!=='Covrigi Calzi' || str(r[5])!=='bakery' ||
        r[6]!==block.i || r[1]!==-4023 || r[2]!==-2415 || data.poiSignAnchors?.[block.poiSign] ||
        data.pois.some(o=>o!==r && o[6]===block.i))return;
    const unit=buildings.find(b=>b.sourceId===bakery);
    if(!eligible(unit) || unit.skip || unit.assemblySurface || (unit.flags&1) || !wholeKiosk(unit))return;
    block.covrigiUnit=unit;
}

function wholeKiosk(b) {
    const rows=b.sourceSurface?.walls;
    return !rows || rows.length===6 && rows.every((bands,k)=>
        k===5 ? !bands.length : bands.length===1 && bands[0].t0===0 && bands[0].t1===1);
}

export function emitUniriiEast(b,wall,trim,all,colour) {
    const id=b.sourceId;
    if(!profiles[id] || !eligible(b) || b.assemblySurface || b.skip || (b.flags&1))return;
    if(b.sourceSurface && (id!==bakery || !wholeKiosk(b)))return;
    if(id===church) {
        const rings=new Map();
        for(const key of baratiaParts) {
            const part=all.find(q=>q.sourceId===key);
            if(!eligible(part) || !part.skip || part.overlapCutBy?.length!==1 || part.overlapCutBy[0]!==b.i)return;
            rings.set(key,part.ring);
        }
        return baratiaRoof(wall,trim,rings);
    }
    if(!baratiaParts.includes(id))return eastFront(id,b.ring,wall,trim,b.roofProfile,colour);
}
