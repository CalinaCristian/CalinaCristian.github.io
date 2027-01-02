// Piața Sfântul Ștefan 13 and 13B share one OSM way. The records and
// limits of the split are documented in research/actual-market.md.
import { streetFrame } from './mosilor-yard.js';
import { rgb } from './geobuild.js';

const anchors=[[559.762,-538.1123],[558.6968,-522.7872],[551.8682,-522.3649],
    [552.0828,-507.0398],[563.546,-506.6952],[570.8436,-538.1123]];
const stone='#e3cfab', shade='#92806c', ochre='#c39e6f', peach='#d7b291', wood='#7d4024',
    lintel='#f4dba1', iron='#402e2a', copper='#a93623', dark='#2c2726';
const mix=([a,b],[c,d],t)=>[a+(c-a)*t,b+(d-b)*t];

// Both wings follow the locally surveyed plot line, including the rear
// jog. Subdivide the visible roof, then sample those same planes for cars.
function roofs(south,north) {
    const faces=[], colours=[];
    function hip([a,b,c,d],e,h,tile) {
        const lift=([x,z],y)=>[x,y,z], [A,B,C,D]=[a,b,c,d].map(v=>lift(v,e));
        const mid1=mix(a,d,.5), mid2=mix(b,c,.5);
        const L=lift(mix(mid1,mid2,.35),h), R=lift(mix(mid1,mid2,.65),h);
        for (const face of [[A,B,R],[A,R,L],[B,C,R],[C,D,L],[C,L,R],[D,A,L]]) {
            const [p,q,r]=face;
            if ((q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2])<0) face.reverse();
            faces.push(face);
            colours.push(rgb(tile));
        }
    }
    function parts([a,b,c,d],u,e,h1,h2,tile) {
        const p=mix(a,b,u), q=mix(d,c,u);
        hip([a,p,q,d],e,h1,tile);
        hip([p,b,c,q],e,h2,tile);
    }
    parts(south,.36,7.7,9.64,10,'#ab5e3b');
    parts(north,.64,6.45,7.86,8,'#cc512c');
    function heightAt(x,z,radius=0) {
        let edge=null;
        for (const [a,b,c] of faces) {
            const u=b[0]-a[0], v=b[2]-a[2], s=c[0]-a[0], t=c[2]-a[2], den=u*t-v*s;
            const dx=x-a[0],dz=z-a[2], l=(dx*t-dz*s)/den, m=(dz*u-dx*v)/den;
            if(l>=-1e-7&&m>=-1e-7&&l+m<=1.0000001) return a[1]+l*(b[1]-a[1])+m*(c[1]-a[1]);
            if(radius>0) for(const [p,q] of [[a,b],[b,c],[c,a]]) {
                const X=q[0]-p[0],Z=q[2]-p[2];
                const k=Math.max(0,Math.min(1,((x-p[0])*X+(z-p[2])*Z)/(X*X+Z*Z)));
                if(Math.hypot(x-p[0]-k*X,z-p[2]-k*Z)<=radius)
                    edge=Math.max(edge??0,p[1]+(q[1]-p[1])*k);
            }
        }
        return edge;
    }
    return {faces,colours,walls:[],wallNormals:[],heightAt};
}

function sash(f,x,y,w,h,d,n,trim,arch=0) {
    const {box,panel,quad,p}=f, span=w-.14;
    box(x,y,w,h-arch,d,.082,trim);
    const bar=y+h-arch-.45;
    for(let i=0;i<n;i++)
        panel(x+span*((i+.5)/n-.5),y+.067,span/n-.049,bar-y-.10,d+.011,i%2?'#586671':'#474e53');
    for(let i=0;i<3;i++){
        const z=(i-1)*span*.4;
        panel(x+z,bar+.035,span*(i===1 ? .56 : .16),.35,d+.014,'#526069');
    }
    if(arch) {
        const point=(a,r)=>p(x+Math.cos(a)*(w/2-r),y+h-arch+Math.sin(a)*(arch-r),d);
        for(let j=0;j<10;j++){
            const a=Math.PI*j/10,b=Math.PI*(j+1)/10;
            quad(point(a,0),point(a,.075),point(b,.075),point(b,0),trim);
            quad(point(a,.075),p(x,y+h-arch,d),p(x,y+h-arch,d),point(b,.075),'#525b5c');
        }
    }
    box(x,y-.058,w+.16,.072,d+.084,.175,stone);
}

function rosette(f,x,y,r,d) {
    const pt=(a,s)=>f.p(x+Math.cos(a)*s,y+Math.sin(a)*s,d);
    for(let i=0;i<10;i++) {
        const a=i*Math.PI/5,b=a+Math.PI/5;
        f.quad(pt(a,r),pt(a,r*.46),pt(b,r*.46),pt(b,r),i%2?stone:ochre);
    }
}

function cerchez(f,tone) {
    const {w,box,panel,line}=f, bay=w*.64, x=(bay+w)/2;
    // The projecting bay has a single tall sash, alternately round and
    // diamond-shaped jamb ornaments, and three carved flower heads.
    // The oblique edge changes the usable width as the bays recede.
    // End the projecting block short of the party wall at the shop.
    box(x-.12,.18,w-bay-.24,6.27,-.68,.31,tone);
    box(x-.12,6.063,w-bay-.19,.24,-.50,.24,stone);
    box(bay+.082,.18,.164,6.27,-.693,1.26,tone);
    box(w-.24,.18,.206,6.27,-.481,.256,tone);
    for(const side of [-1,1]) {
        box(x+side*(w-bay-.65)/2,2.46,.22,3.55,-.54,.168,stone);
        box(x+side*1.023,2.72,.286,2.66,-.572,.147,stone);
        for(let j=0;j<4;j++) {
            const u=x+side*1.023, y=3.14+j*.56;
            rosette(f,u,y,.111,-.555);
            if(j<3) f.quad(f.p(u-.112,y+.28,-.549),f.p(u,y+.43,-.549),
                f.p(u+.112,y+.28,-.549),f.p(u,y+.13,-.549),ochre);
        }
    }
    box(x,5.02,2.35,.394,-.569,.145,shade);
    for(const u of [x-.94,x,x+.94])rosette(f,u,5.221,.155,-.545);
    box(x,5.43,2.56,.121,-.436,.29,stone);
    sash(f,x,2.99,1.784,2.03,-.585,4,lintel);
    box(x,2.771,1.736,.168,-.455,.245,stone);
    box(x,1.758,.98,.35,-.605,.098,stone);
    panel(x-1.787,1.52,.29,.534,-.662,iron);
    sash(f,x,.39,1.95,1.29,-.608,2,shade,.215);
    // Four bays behind a real projecting parapet. The back wall is
    // recessed, so an oblique view sees the sides of the timber posts.
    const left=1.37, span=bay-left, unit=span/4;
    sash(f,.70,2.45,.842,1.37,-1.777,2,lintel);
    sash(f,.70,4.98,.834,.926,-1.777,2,lintel);
    box(.70,.19,.961,1.95,-1.815,.088,wood);
    sash(f,left+unit,.682,2.26,2.282,-1.78,4,lintel,.31);
    sash(f,left+unit*3,.682,2.26,2.263,-1.78,4,lintel);
    box(left+span*.5,3.139,span,.961,-.735,1.22,tone);
    box(left+span*.5,4.1,span,.064,-.675,.209,stone);
    box(left+span*.5,5.947,span,.403,-.773,1.177,tone);
    for(let j=0;j<4;j++) {
        const u=left+j*unit, c=u+unit*.5;
        sash(f,c,3.86,1.177,1.892,-1.79,2,lintel);
        box(u,4.164,.126,1.80,-.804,.158,wood);
        for(const y of [4.213,4.523,5.679,5.786])box(u,y,.182,.082,-.775,.204,iron);
        panel(c,3.29,unit-.363,.649,-.706,shade);
        panel(c,3.33,unit-.443,.569,-.691,stone);
        for(const s of [-1,1]){
            const v=c+s*.435;
            line(c,3.48,v,3.704,.044,-.671,ochre);
            rosette(f,v,3.67,.142,-.665);
            const corner=c+s*(unit/2-.06);
            for(let i=0;i<4;i++) {
                const a=corner-s*i*.069;
                box(a-s*.034,5.821+.032*i,.069,.154-.032*i,-.784,.19,tone);
            }
        }
    }
    for(const u of [.106,bay+.09,w-.244])
        box(u,.19,.084,6.19,u<1?-1.579:-.515,.092,copper);
}

function southern(f) {
    const {w,box,panel}=f, mid=.36*w;
    box(mid/2,.18,mid,7.52,-.69,1.262,peach);
    sash(f,mid/2,.914,1.56,3.469,-.586,2,wood,.72);
    box(mid/2,4.93,mid,.112,-.491,.25,stone);
    box(mid/2,5.11,1.714,1.803,-.279,.463,wood);
    sash(f,mid/2,5.14,1.679,1.698,-.198,3,wood);
    for(const dir of [-1,1])panel(mid/2+dir*1.825,5.247,1.611,1.47,-.674,'#c59d79');
    const end=w*.782;
    box((end+mid)/2,.18,end-mid,7.52,-1.17,.782,peach);
    for(let i=0;i<4;i++)sash(f,mid+(end-mid)*(i+.5)/4,5.038,.773,1.803,-1.064,2,wood);
    box((end+mid)/2,4.928,end-mid,.101,-.999,.214,stone);
    for(const dx of [3.12,3.85])sash(f,mid+dx,2.23,.576,1.368,-1.04,1,wood);
    box(mid+.95,.21,1.85,3.871,-.75,.536,stone);
    panel(mid+.95,.386,1.524,3.56,-.735,dark);
    for(let j=0;j<6;j++)f.line(mid+.24+.26*j,.466,mid+.24+.26*j,3.88,.035,-.719,'#695849');
    const x=(w+end)/2;
    sash(f,x,1.712,2.06,1.338,-1.79,3,wood);
    sash(f,x,4.071,2.06,2.189,-1.79,3,wood);
    box(x,3.802,2.78,.215,-1.227,.744,stone);
    box(x,4.823,2.52,.06,-1.197,.073,iron);
    for(let i=-7;i<=7;i++)box(x+i*.17,4.017,.034,.806,-1.21,.051,iron);
}

function fence(f,villa) {
    const {w,box,panel,line}=f, n=villa?8:7, unit=(w-.28)/n, trim=villa?wood:iron;
    for(let i=0;i<=n;i++) {
        const u=.14+unit*i;
        box(u,.18,.264,1.84,-.017,.289,villa?stone:ochre);
        box(u,2.02,.292,.095,.012,.342,villa?stone:copper);
        if(i===n)continue;
        const x=u+unit/2, gate=villa?i===2||i===3:i===5;
        const bottom=gate ? .24 : .851;
        if(!gate)box(x,.18,unit-.264,.663,-.082,.153,villa?stone:ochre);
        for(let j=0;j<11;j++)panel(u+.181+j*(unit-.362)/10,bottom,.048,1.93-bottom,-.135,trim);
        for(const y of [bottom,1.78])box(x,y,unit-.21,.075,-.091,.086,trim);
        for(const dir of [-1,1])
            line(x-dir*(unit-.264)/2,bottom,x+dir*(unit-.264)/2,1.844,.083,-.083,trim);
    }
}

export function stefanVilla(b,mb,tone,y0) {
    if(b.sourceId!=='w418249649'||!b.reviewedHeight||b.minH||b.assembly||b.overlapCut||
        b.sourceColour||b.sourceRoofColour||b.passageSolids||!b.reviewedNoShopfront||
        b.holes?.length||b.passages?.length||b.h!==10||b.roofProfile?.shape!=='hipped'||
        b.roofProfile.eavesM!==7.7||b.ring.length!==anchors.length||
        !anchors.every(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.02))return;
    const [a,b0,c,d,e,g]=b.ring;
    const slope=(c[1]-b0[1])/(c[0]-b0[0]);
    const cut=mix(e,g,(b0[1]-e[1]+slope*(e[0]-b0[0]))/(g[1]-e[1]-slope*(g[0]-e[0])));
    const north=[cut,g,a,b0], south=[e,cut,c,d];
    const front=(start,end,h,col,draw)=>{
        const f=streetFrame(mb,start,end,y0,0,h);
        const inner=f.w-(draw===cerchez ? .49 : 0);
        f.panel(inner/2,y0,inner,h-y0,-1.93,col);
        f.box(inner/2,h-.136,inner,.136,0,1.95,'#674632');
        if(inner<f.w) f.box(f.w-.245,h-.136,.49,.136,0,.46,'#674632');
        f.box(f.w/2,h-.051,f.w,.061,.045,.092,copper);
        draw(f,col);
        fence(f,draw===cerchez);
    };
    front(e,cut,7.7,peach,southern);
    front(cut,g,6.45,tone,cerchez);
    function side(u,v,bottom,top,col) {
        const f=streetFrame(mb,u,v,bottom,0,top);
        f.panel(f.w/2,bottom,f.w,top-bottom,0,col);
    }
    side(g,a,y0,6.45,tone);
    side(a,b0,y0,6.45,tone);
    side(b0,c,y0,7.7,peach);
    side(c,d,y0,7.7,peach);
    side(d,e,y0,7.7,peach);
    side(cut,b0,6.45,7.7,peach);
    return roofs(south,north);
}
