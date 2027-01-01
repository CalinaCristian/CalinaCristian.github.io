// See research/sabinelor-corner.md. The source shells retain their own roofs,
// backs and collision rings. Dress only the photographed edges of each lot.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { SABINELOR } from '../sabinelor-profiles.js';
import { spotWallColour } from '../wall-review.js';
import { poianaFinish, at, plaster, windowBay, air, pipe, paving } from './poiana-finish.js';

const chalk='#f1e5cd', red='#a94735', brick='#903b2d', oak='#51382c', bronze='#5d453e',
    slate='#413a39', cream='#d9cab3', zinc='#90837c', smoke='#928579';

// Indices follow each elevation left to right when seen from outside.
const edges = [
    ['w396908807',1,2,-807.4,572.4,-790.6,575.7,nursery],
    ['w396908807',2,3,-790.6,575.7,-788.6,560.4,returnWall],
    ['w563985803',1,2,-818.4,571.7,-812.6,572.3,garage],
    ['w563985803',2,3,-812.6,572.3,-811.5,561.3,garageSide],
    ['w563985789',3,4,-842.5,566.4,-836.7,565.4,whiteHouse],
    ['w563985789',4,5,-836.7,565.4,-842.6,530,partyWall],
    ['w563985740',1,0,-858.1,575.5,-875.1,571.7,plinth],
    ['w563985816',5,0,-879.2,575.9,-890.9,574.7,setback],
    ['w682940515',4,3,-784.8,542.8,-781.2,523.4,tenement],
    ['w1485807910',0,3,-775.1,557.2,-776.3,562.3,boarded],
    ['w1485807912',0,3,-777,564.5,-778.3,569.4,paired],
    ['w579776507',2,3,-779.5,588.1,-773.7,589.4,corner],
    ['w579776507',1,2,-776,573.7,-779.5,588.1,cornerSide],
    ['w579776522',4,3,-770.9,596.2,-766.6,599.4,redEave],
    ['w579776510',5,0,-781.6,609.2,-786.3,606.4,arches]
];

function strip(f,y,h,d,c,depth=d+.01) {
    f.box(f.span/2,y,f.span,h,d,depth,c);
}

function render(f,base,cap,depth=.34) {
    plaster(f,f.span/2,f.bottom,f.span,f.top-f.bottom,.048);
    strip(f,f.bottom,.47-f.bottom,.075,base);
    strip(f,f.top-.174,.135,depth-.073,bronze);
    strip(f,f.top-.07,.103,depth,cap);
}

function framed(f,x,y,w,h,n,seed,c=cream,d=.09) {
    f.box(x,y-.085,w+.22,h+.218,d,d+.01,c);
    windowBay(f,x,y,w,h,d,n,seed);
}

function rail(f,x,y,w) {
    f.box(x,y,w,.22,.96,1,brick);
    f.box(x,y-.038,w-.146,.062,.93,.95,cream);
    const count=Math.floor(w/.209);
    for(let i=0;i<=count;i++){
        const p=x+w*(i/count-.5);
        f.box(p,y+.217,.063,.64,.91,.096,chalk);
        f.box(p,y+.31,.105,.24,.926,.13,cream);
    }
    f.box(x,y+.845,w+.14,.098,.98,.226,chalk);
    for(const s of [-1,1])f.box(x+s*w/2,y+.843,.091,.101,.826,.82,chalk);
}

function band(f,x,y,w,h,k) {
    f.panel(x,y-.32,w+.943,h+.706,.081,red);
    f.panel(x,y-.139,w+.32,h+.32,.102,chalk);
    windowBay(f,x,y,w,h,.106,w>2.9?4:3,k);
}

function nursery(f) {
    render(f,'#a97360',brick);
    // The through drive, balcony, stair tower and broad nursery window are
    // four different widths. Recess the gate under the projecting upper bay.
    f.panel(2.04,f.bottom,3.75,3.1-f.bottom,.074,slate);
    f.panel(2.04,f.floor,3.55,2.76,.087,'#67483e');
    for(let i=0;i<15;i++) f.panel(.4+i*.233,f.floor,.028,2.76,.099,bronze);
    f.box(2.04,2.947,3.83,.238,.52,.534,cream);
    band(f,2.16,4.04,2.45,1.83,1);
    band(f,6.16,1.13,2.68,1.58,6);
    band(f,6.16,3.52,2.41,2.28,4);
    rail(f,6.16,3.24,3.25);
    air(f,4.085,4.41,.094);
    f.box(9.58,f.bottom,2.98,f.top-f.bottom-.08,.224,.23,red);
    f.panel(9.58,f.floor,1.83,2.64,.244,oak);
    for(const x of [9.15,10.01]){
        f.panel(x,f.floor+.05,.79,2.54,.265,'#b88147');
        f.panel(x,f.floor+.28,.63,1.77,.282,'#996238');
    }
    f.box(9.58,2.73,2.12,.139,.761,.544,brick);
    framed(f,9.58,4.01,.78,1.95,1,0,chalk,.254);
    band(f,13.92,1.09,3.55,1.42,3);
    band(f,13.92,4.23,3.55,1.54,3);
    pipe(f,16.89,.147,f.top);
}

function returnWall(f) {
    render(f,'#af775e',brick);
    f.panel(6.44,3.02,11.15,f.top-3.27,.079,brick);
    framed(f,2.79,3.53,2.52,2.24,3,1,chalk,.109);
    framed(f,2.79,.862,2.52,1.67,3,4,chalk);
    rail(f,2.79,3.198,3.16);
    framed(f,8.85,4.05,3.48,1.735,4,3,chalk,.109);
    framed(f,7.08,1.28,.84,1.44,1,0);
    f.box(10.64,f.bottom,2.03,2.84-f.bottom,.108,.119,brick);
    f.panel(10.64,f.floor,1.55,2.48,.125,bronze);
    f.box(10.64,2.78,2.32,.185,.693,.711,red);
    for(const [r,d,c] of [[.746,.087,brick],[.27,.104,chalk]]) {
        const x=13.88,y=4.82;
        f.quad(at(f,x-r,y,d),at(f,x,y-r,d),at(f,x+r,y,d),at(f,x,y+r,d),c);
    }
}

// The photographed low boundary runs separately from the building. Fit
// only the Sabinelor run. There is no room on the mapped Acvila return.
function nurseryFence(f,ctx) {
    const x0=.21,x1=15.89,d=2.12;
    const count=Math.ceil((x1-x0)/.35);
    for(let i=0;i<=count;i++){
        const x=x0+(x1-x0)*i/count;
        if(ctx.onRoad(...f.point(x,d+.23),.33))return;
    }
    const y=Math.min(...[x0,8,x1].map(x=>ctx.ground.heightAt(...f.point(x,d))))-f.base-.19;
    const top=1.39;
    for(const [x,w] of [[2.04,3.62],[9.58,2.01]]){
        f.box(x,y,w,1.85-y,d+.069,.13,bronze);
        for(let i=0;i<12;i++)f.panel(x+w*(i/12-.46),y,.02,1.85-y,d+.085,slate);
        f.box(x,1.702,w,.064,d+.105,.078,slate);
        f.box(x+.16,1.056,.162,.04,d+.176,.139,zinc);
    }
    for(const [left,right] of [[3.85,8.575],[10.585,x1]]){
        const mid=(left+right)/2,w=right-left;
        f.box(mid,y,w,top-y,d+.109,.218,brick);
        plaster(f,mid,y,w,top-y,d+.126,'#af5444');
        f.box(mid,top,w,.087,d+.149,.294,red);
        for(let x=left+.23;x<right-.08;x+=.16)f.box(x,top+.085,.024,.317,d+.022,.04,slate);
        f.box(mid,top+.361,w,.029,d+.026,.048,slate);
    }
    for(const x of [x0,3.85,8.575,10.585,x1]){
        f.box(x,y,.35,2.013-y,d+.176,.352,red);
        f.box(x,2.013,.46,.112,d+.23,.46,brick);
    }
    const a=x0-.175,b=x1+.175;
    ctx.poly([f.point(a,d-.176),f.point(b,d-.176),f.point(b,d+.176),f.point(a,d+.176)],
        {y0:f.base+y,y1:f.base+1.87,prop:true});
}

function garage(f) {
    render(f,'#98665c',bronze);
    strip(f,f.top-.396,.122,.15,'#ce9988');
    strip(f,f.top-.304,.083,.221,'#e0b3a2');
    const x=2.87;
    f.box(x,f.bottom,3.72,2.89-f.bottom,.118,.13,'#986d61');
    f.panel(x,f.floor,3.47,2.76,.134,slate);
    for(const c of [x-.854,x+.854]){
        f.panel(c,f.floor,1.652,2.7,.148,'#634542');
        for(let i=0;i<9;i++)f.panel(c-.737+i*.181,f.floor+.046,.016,2.618,.166,'#533a34');
        for(const y of [.25,1.85,2.49]) f.box(c,y,1.67,.087,.195,.051,bronze);
        f.box(c,1.917,.43,.38,.182,.029,slate);
    }
    f.box(2.966,1.29,.044,.237,.224,.086,zinc);
    pipe(f,.16,.122,f.top);
}
function garageSide(f) {
    render(f,'#98665c',bronze);
    framed(f,2.53,2.28,1.16,.57,2,4,'#d6aa9a');
}

// Build the curved head and narrow jambs in front of the opaque core.
// The infill is set behind the moulding and the fanlight has a central mullion.
function arch(f,x,y,w,h,seed,trim,depth=.158) {
    const r=w/2, spring=y+h-r, border=.154;
    windowBay(f,x,y,w,spring-y,.083,2,seed,oak);
    for(const s of [-1,1]){
        f.box(x+s*(r+border/2),y,border,spring-y,depth,depth-.036,trim);
        f.box(x+s*(r+border/2),spring-.152,border+.1,.153,depth+.058,depth,trim);
    }
    const pt=(i,R,d)=>at(f,x+R*Math.cos(i*Math.PI/12),spring+R*Math.sin(i*Math.PI/12),d);
    for(let i=0;i<12;i++){
        f.quad(pt(i,r,.108),pt(i+1,r,.108),at(f,x+r*Math.cos((i+1)*Math.PI/12),spring-.012,.108),at(f,x+r*Math.cos(i*Math.PI/12),spring-.012,.108),slate);
        for(const [rad,size,d,c] of [[r-.064,.064,.136,oak],[r,border,depth,trim],[r+border,.05,depth+.029,chalk]])
            f.quad(pt(i,rad,d),pt(i,rad+size,d),pt(i+1,rad+size,d),pt(i+1,rad,d),c);
    }
    f.panel(x,spring,.059,r,.148,oak);
    f.box(x,y-.107,w+.48,.094,.256,.256,trim);
}
function whiteHouse(f) {
    render(f,'#a89783',bronze,.446);
    strip(f,f.top-.329,.091,.178,cream);
    for(const x of [1.535,4.22]) arch(f,x,1.216,1.425,2.57,4,chalk);
    for(let i=0;i<12;i++) f.box(.22+i*.49,f.top-.321,.092,.218,.351,.362,oak);
}
function partyWall(f) {
    render(f,'#8b8070',bronze);
    plaster(f,6,.485,12,f.top-.731,.061,'#af8067');
    for(let i=0;i<16;i++){
        const x=(i*3.74)%8+.3;
        f.panel(x,.747+(i*1.335)%3.4,.482,.079,.074,'#916655');
    }
}
function plinth(f) {
    const pl='#917766';
    render(f,pl,slate);
    strip(f,.465,.146,.075,pl);
    for(const [j,x] of [2.04,6.33,10.92,15.14].entries()){
        f.quad(at(f,x-1.07,.598,.087),at(f,x+1.07,.598,.087),at(f,x+.14,.971,.087),at(f,x-.14,.971,.087),pl);
        framed(f,x,1.302,1.54,1.967,2,j);
        f.panel(x,2.756,1.499,.057,.152,oak);
    }
    strip(f,f.top-.485,.062,.106,smoke);
    air(f,16.66,2.46,.086);
    pipe(f,8.673,.171,f.top);
}
function setback(f) {
    render(f,smoke,slate);
    strip(f,3.571,.226,.163,'#a39684');
    strip(f,3.824,.082,.19,cream);
    for(const y of [1.12,4.49])
        for(const [i,x] of [1.616,3.875,7.62,10.036].entries()) {
            framed(f,x,y,1.29,2.01,2,i+1,'#b4a183');
            f.panel(x,y+1.435,1.26,.079,.149,oak);
        }
    pipe(f,5.75,.159,f.top);
}
function tenement(f) {
    render(f,smoke,slate);
    plaster(f,f.span/2,.482,f.span,2.79,.064,'#c4baac');
    strip(f,3.31,.161,.155,smoke);
    strip(f,3.448,.057,.193,cream);
    for(const [i,x] of [1.961,5.701,9.61,15.329,18.058].entries()){
        const left=i<3;
        framed(f,x,4.079,1.756,2.14,2,i,'#b09e88');
        framed(f,x,.866,left?2.014:1.66,1.982,left?3:2,i+2,left?'#ab9a85':cream);
        f.panel(x,2.208,left?1.99:1.645,.074,.155,left?oak:cream);
    }
    arch(f,12.46,.016,1.97,2.949,1,cream);
    f.panel(12.46,.035,1.928,1.972,.155,oak);
    for(let i=0;i<8;i++)f.panel(11.662+i*.228,.168,.162,1.713,.17,'#ad9066');
    framed(f,12.46,4.067,1.51,2.17,2,1,'#b09e88');
    pipe(f,11.043,.181,f.top);
    air(f,16.66,2.604,.114);
    air(f,.434,2.745,.114);
}
function boarded(f) {
    render(f,smoke,bronze);
    strip(f,f.top-.486,.24,.084,'#cdb791');
    f.panel(2.22,.773,1.407,2.329,.082,'#826355');
    plaster(f,2.22,.857,1.346,2.21,.093,'#bb8881');
    framed(f,4.24,.915,1.23,2.15,2,0);
    f.panel(4.24,1.57,1.249,1.53,.16,'#d2cbbc');
}
function paired(f) {
    render(f,smoke,bronze);
    for(const x of [1.41,3.702]) {
        framed(f,x,1.04,1.446,2.232,2,3,'#c3b295');
        f.panel(x,1.024,1.433,x<2?1.01:2.267,.16,'#d3cfc9');
    }
    strip(f,f.top-.45,.139,.159,cream);
}
function corner(f) {
    render(f,smoke,bronze);
    strip(f,3.549,.157,.176,cream);
    strip(f,3.713,.092,.213,smoke);
    for(const y of [1.02,4.483]){
        f.box(f.span/2,y,1.87,2.22,.103,.119,'#ab9171');
        plaster(f,f.span/2,y+.082,1.64,2.044,.12,'#bba47c');
        f.box(f.span/2,y-.073,2.035,.096,.192,.22,cream);
    }
}
function cornerSide(f) {
    render(f,smoke,bronze);
    strip(f,3.549,.157,.176,cream);
    strip(f,3.713,.092,.213,smoke);
    for(const x of [10.04,13.015]){
        framed(f,x,1.02,1.58,2.17,2,0,'#ab9171');
        framed(f,x,4.483,1.58,2.19,2,2,'#ab9171');
        f.box(x,4.076,1.597,.253,.109,.124,'#ab9171');
    }
}
function redEave(f) {
    render(f,smoke,red,.46);
    strip(f,f.top-.523,.366,.165,brick);
    for(const x of [1.53,3.84]){
        framed(f,x,1.07,1.295,2.17,2,3,chalk);
        f.panel(x,2.549,1.277,.062,.151,cream);
        f.box(x,.972,1.52,.093,.265,.286,red);
    }
}
function arches(f) {
    render(f,'#825d48',bronze,.523);
    strip(f,.454,.719,.078,'#825d48');
    for(const x of [1.494,3.89]){
        arch(f,x,1.34,1.15,2.341,4,chalk);
        f.box(x,3.694,.334,.35,.197,.202,chalk);
        f.box(x,4.04,1.781,.094,.239,.242,chalk);
        for(let j=-2;j<=2;j++) f.box(x+j*.352,3.941,.123,.104,.192,.209,cream);
    }
}

export function addSabinelor(ctx) {
    if(ctx.data.id!=='buc-parliament')return;
    const cache=ctx.extras.buildings?.geometryCache;
    if(!cache)return;
    const batch=new GeoBatch(), ids=new Set();
    for(const [id,i,j,x,z,u,v,draw] of edges) {
        const b=ctx.data.buildings.find(b=>b.id===id), profile=SABINELOR[id];
        if(!b || ctx.skipBuildings.has(id) || b.k!=='yes' || b.part || b.minH!=null ||
            b.minLv!=null || b.lv!=null || b.h!=null || b.c || b.mat || !profile.original(b) ||
            b.estimatedHeight!==profile.h || b.reviewedFloors!==profile.floors ||
            b.estimatedRoof!==profile.roofShape || b.poly[i][0]!==x || b.poly[i][1]!==z ||
            b.poly[j][0]!==u || b.poly[j][1]!==v) continue;
        const vol=cache.volumes.find(k=>k.source===id);
        if(!vol || vol.residual || Math.abs(vol.roofTop-vol.datum-profile.h)>.001 ||
            !(vol.h>vol.datum && vol.h<vol.roofTop))continue;
        const f=streetWall(batch,[x,z],[u,v],vol.datum,true);
        f.batch=batch; f.top=vol.h-vol.datum; f.bottom=vol.minH-vol.datum;
        f.colour=spotWallColour(b);
        f.ochre=draw===setback || draw===corner || draw===cornerSide || draw===boarded || draw===paired;
        f.floor=ctx.ground.heightAt(...f.point(f.span/2,.38))-vol.datum+.023;
        if(!f.colour) continue;
        if(draw!==partyWall) paving(f,ctx);
        draw(f);
        if(draw===nursery) nurseryFence(f,ctx);
        ids.add(id);
    }
    if(!ids.size)return;
    const finish=poianaFinish('sabinelor-masonry');
    const group=batch.build('sabinelor',{castShadow:false,matOverrides:{finish}});
    group.userData.ids=[...ids];
    ctx.add(group);
    return finish;
}
