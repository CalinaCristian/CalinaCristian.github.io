// Plaza East at NE 8th and 112th. See research/plaza-east.md. The source
// ring retains the two short faces at the corner below the Apptio sign.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const outline = [
    [286.64,-374.7927],[286.5874,-337.9746],[284.944,-336.341],[283.218,-334.6518],
    [236.3915,-334.5851],[236.459,-358.4896],[236.4665,-360.1788],[236.4665,-361.4902],
    [243.2204,-368.3137],[250.0642,-375.2261],[258.6041,-375.1261],
];
const glass=TILE.glass+14*16;
const blue=['#527597','#496c90','#48698b','#506e89','#547798'].map(c=>rgb(c));
const smoked=rgb('#314559'), grey=rgb('#748387'), metal=rgb('#b6b8b7');
const bronze=rgb('#715e59'), granite=rgb('#887770'), coping=rgb('#7f8589');

function edge(ring,i) {
    const [x,z]=ring[i],[X,Z]=ring[(i+1)%ring.length];
    const L=Math.hypot(X-x,Z-z), nx=(Z-z)/L,nz=(x-X)/L;
    const at=(u,d=0)=>[x-nz*u+nx*d,z+nx*u+nz*d];
    return {L,nx,nz,at,angle:Math.atan2(nx,nz)};
}

// End the band at the intersection of the two offset wall lines, so the
// return around the chamfer is continuous even at shallow viewing angles.
function offset(edges,i,depth) {
    const {at,nx,nz}=edges[i], side=edges[(i+edges.length-1)%edges.length];
    const d=depth/(1+side.nx*nx+side.nz*nz);
    const [x,z]=at(0);
    return [x+d*(nx+side.nx),z+d*(nz+side.nz)];
}

function sill(mb,edges,i,low,high,depth,colour) {
    const {at,L,nx,nz}=edges[i];
    const a=at(0),b=at(L),A=offset(edges,i,depth),B=offset(edges,(i+1)%edges.length,depth);
    mb.wall(...A,...B,low,high,nx,nz,colour);
    mb.flatQuad(...a,...b,...B,...A,high,metal);
    const p=([x,z])=>[x,low,z];
    mb.face4(p(a),p(b),p(B),p(A),shadeRgb(colour,.66),[0,-1,0]);
}

function upper(mb,detail,edges,i,colour) {
    const {at,L,nx,nz}=edges[i];
    const bays=Math.max(1,Math.round(L/1.825));
    // The photographed dark glass ribbons above the portal are cladding
    // courses. The nine occupied levels and surveyed height are unchanged.
    const start=12.69, pitch=(30.86-start)/9;
    for(let j=0;j<9;j++) {
        const low=start+pitch*j, high=start+pitch*(j+1);
        // Stay within the glass part of the four-by-two reflective tile.
        // The stone lines are geometry, with no second grid behind them.
        for(let k=0;k<bays;k++) {
            const t=k*L/bays, u=(k%4)/4, v=(j%2)/2;
            mb.wall(...at(t),...at((k+1)*L/bays),low,high-.17,nx,nz,
                blue[(i+j+3*k)%blue.length],u+.012,u+.238,v+.072,v+.423,glass);
        }
        mb.wall(...at(0),...at(L),high-.17,high,nx,nz,smoked);
        sill(mb,edges,i,high-.129,high-.028,.083,colour);
    }
    mb.wall(...at(0),...at(L),30.86,32.4,nx,nz,colour);
    for(const [y,c] of [[30.91,coping],[31.62,shadeRgb(colour,.83)],[32.323,coping]])
        detail.wall(...at(0,.035),...at(L,.035),y,y+.054,nx,nz,c);
    for(let j=1;j<bays;j++) {
        const u=j*L/bays;
        detail.wall(...at(u-.012,.024),...at(u+.012,.024),30.86,32.4,nx,nz,shadeRgb(colour,.72));
    }
}

function frontage(mb,detail,f,colour) {
    const {at,L,nx,nz,angle}=f;
    function block(u,y,w,h,d,depth,c,mesh=mb) {
        const [x,z]=at(u,d-depth/2);
        mesh.box(x,y,z,w,h,depth,angle,c);
    }
    function panel(a,b,lo,hi,c,d=0,panes=0) {
        mb.wall(...at(a,d),...at(b,d),lo,hi,nx,nz,c,0,panes/4,0,.5,panes?glass:-1);
    }
    function column(u,width,top,depth) {
        block(u,.18,width,1.041,depth+.034,depth+.025,granite);
        block(u,1.221,width,top-1.221,depth,depth-.008,colour);
        for(let y=1.984;y<top-.035;y+=.773)
            panel(u-width/2,u+width/2,y,y+.025,shadeRgb(colour,.68),depth+.024);
    }
    function doors(u,y,w) {
        block(u,y,w,2.811,.104,.084,smoked);
        for(let i=0;i<=4;i++) block(u+w*(i/4-.5),y,.062,2.811,.167,.083,metal,detail);
        for(const a of [-1,1]) block(u+a*.093,y+.865,.043,.659,.206,.145,metal,detail);
        block(u,y+2.253,w,.082,.174,.092,metal,detail);
        block(u,y,w,.082,.206,.167,granite);
    }
    const n=Math.max(1,Math.round(L/1.803));
    panel(0,L,.18,.534,granite);
    panel(0,L,.534,4.31,grey,0,n);
    panel(0,L,4.31,5.417,smoked);
    panel(0,L,5.417,7.82,blue[1],0,n);
    panel(0,L,7.82,9.06,smoked);
    panel(0,L,9.06,11.08,blue[2],0,n);
    panel(0,L,11.08,12.69,blue[4],0,n);
    return {block,panel,column,doors,...f};
}

// Both lower banks of windows terminate in a projecting limestone frame.
// Keep the south glazing clear of the sign boards placed by the POI pass.
function street(f,east,colour,mitre) {
    const {L,block,column,doors}=f;
    const x=u=>east?L-u:u;
    column(x(2.41),1.124,11.096,.839);
    const pier=east?13.776:16.244;
    column(x(pier),1.012,7.837,.453);
    block(x((3.035-mitre)/2),11.08,3.035+mitre,1.61,.818,.806,colour);
    block(x((pier+3.435)/2),7.82,pier-2.423,1.241,.451,.437,colour);
    block(x((L+pier+.514)/2),4.31,L-pier-.514,1.107,.307,.289,colour);
    if(east) {
        column(1.284,2.568,32.396,.231);
        // Low parking aperture on 112th in the CBRE photograph.
        block(5.49,.18,5.893,3.368,.077,.061,smoked);
        block(5.49,3.52,6.051,.781,.226,.211,colour);
        for(let j=0;j<12;j++) block(5.49,.286+j*.255,5.87,.061,.114,.057,coping);
        column(8.984,1.044,4.311,.303);
        doors(x(6.53),.195,3.419);
    } else {
        for (const u of [29.41,37.17,L-.67]) column(u,1.126,4.313,.339);
        doors(L/2,.192,4.492);
    }
}

function corner(mb,edges,faces,colour,site) {
    for (const i of [0,3]) {
        const [x,z]=offset(edges,i===0?1:3,.818);
        const f=faces[i], [u,v]=f.at(i===0?f.L:0,.818);
        street(f,i===0,colour,Math.hypot(x-u,z-v));
    }
    for(const i of [1,2]) sill(mb,edges,i,11.08,12.69,.818,colour);
    const {nx,nz,angle}=edges[1], [x,z]=edges[2].at(0);
    const at=d=>[x+nx*d,z+nz*d];
    function board(name,w,y,h,d,bg) {
        const [a,b]=at(d);
        site.lettering(name,a,b,angle,w,y,h,bg);
    }
    board('APPTIO',3.735,11.866,.762,.873,'#837668');
    board('Charles Schwab',4.25,8.462,.841,.112,'#314559');
    // A common threshold bridges the two nearly collinear short facets.
    for (const [i,d] of [.881,.585,.289].entries()) {
        const [a,b]=at(d/2);
        mb.box(a,.18+i*.115,b,4.62,.115,d,angle,granite);
    }
    for(const [i,u] of [[1,faces[1].L-.999],[2,.999]]) faces[i].doors(u,.525,1.988);
}

function west(f,detail,colour,site) {
    const {at,block,column,doors,L}=f;
    const safe=!site.polyOnRibbon([at(0),at(L),at(L,5.74),at(0,5.74)]);
    const rise=safe?1.05:0;
    column(1.265,1.317,5.418,.425);
    column(15.953,1.24,8.91,.95);
    column(L-.67,1.228,8.91,.95);
    block(8.115,4.31,14.457,1.108,.437,.421,colour);
    block((L+15.364)/2,8.91,L-15.364,1.294,.95,.934,colour);
    doors(19.413,.18+rise,4.355);
    if(!safe) return;
    // The JPC entrance view shows a short stair beside the screened patio.
    block(L/2,.18,L,rise,3.42,3.41,granite);
    block((L+6.713)/2,.18,L-6.713,rise,5.395,1.975,colour);
    for(let j=0;j<7;j++) {
        const d=5.66-j*.32;
        block(3.733,.18+j*.15,5.922,.15,d,d-3.42,colour);
        block(3.733,.297+j*.15,5.924,.031,d+.01,.096,metal);
    }
    for(let j=0;j<9;j++) {
        const w=(L-6.942)/9, u=6.821+w*(j+.5);
        block(u,1.24,w-.043,.946,5.322,.058,smoked);
        block(u+w/2,1.23,.048,1.053,5.341,.083,coping);
    }
    block((L+6.75)/2,2.212,L-6.75,.072,5.351,.092,coping);
    const rail=rgb('#2c363b');
    for (const u of [.93,3.733,6.54]) {
        const point=(a,d,y)=>{
            const [x,z]=at(u+a,d);
            return [x,y,z];
        };
        for (const j of [0,3,6]) block(u,.32+j*.15,.054,.95,5.52-j*.32,.054,rail,detail);
        for (const s of [-1,1]) {
            const a=s*.027;
            detail.face4(point(a,5.617,1.163),point(a,3.383,2.21),point(a,3.383,2.273),
                point(a,5.617,1.226),rail,[-s*f.nz,0,s*f.nx]);
        }
        detail.face4(point(-.027,5.617,1.226),point(.027,5.617,1.226),
            point(.027,3.383,2.273),point(-.027,3.383,2.273),rail,[.419*f.nx,.908,.419*f.nz]);
    }
}

// The south curb is farther from the stone than the 112th curb. Test
// each piece independently so a nearby lane never acquires paving.
function pavement(edges,site) {
    function pave(a,b,c,d) {
        if(site.polyOnRibbon([a,b,c,d])) return false;
        site.ground.flatQuad(...a,...b,...c,...d,.132,rgb('#a5a199'),.25);
        return true;
    }
    for (let i=0;i<4;i++) {
        const {at,L}=edges[i];
        for(const width of [3.2,1.8,.9]) {
            if (pave(at(0),at(L),offset(edges,i+1,width),offset(edges,i,width))) break;
        }
    }
    const {at,L}=edges[4];
    pave(at(0,3.25),at(L,3.25),at(L,8.2),at(0,8.2));
}

export function emitPlazaEast(b,mb,detail,colour,site) {
    const {ring,roofProfile:p}=b;
    if (b.sourceId!=='w33725872' || b.levels!==9 || b.h!==32.4 || p?.shape!=='flat' ||
        p.eavesM!==b.h || b.minH || b.passages?.length || b.holes?.length || b.assembly ||
        b.sourceColour || b.overlapCut || b.flags&1 || ring.length!==outline.length ||
        ring.some(([x,z],i)=>!(Math.hypot(x-outline[i][0],z-outline[i][1])<.002))) return 0;
    const edges=ring.map((_,i)=>edge(ring,i)),start=mb.ic;
    const faces=edges.map((f,i)=>{
        upper(mb,detail,edges,i,colour);
        return frontage(mb,detail,f,colour);
    });
    corner(mb,edges,faces,colour,site);
    west(faces[4],detail,colour,site);
    pavement(edges,site);
    return (mb.ic-start)/3;
}
