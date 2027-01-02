// The white wings of the Protopopescu block and the glazed façade at
// George Călinescu 53A. Sources and sight lines in research/protopopescu.md.
import { streetFrame } from './mosilor-yard.js';
import { roofFromFaces } from './dinamo-north.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { rgb } from './geobuild.js';

const tall='w39349710', low='w533350832', office='w533350847';
const sites={
    [tall]:{h:14.5,ring:[[-305.9523,111.3098],[-315.7085,111.0875],[-314.8028,96.8849],[-304.9116,95.3068]]},
    [low]:{h:11.2538,ring:[[-316.6301,112.8768],[-318.1237,128.8242],[-308.7489,128.6131],[-307.0646,112.2433]]},
    [office]:{h:14.5,ring:[[-332.2336,225.9758],[-333.2108,235.2442],[-330.1441,235.5887],[-331.2405,248.4578],
        [-325.409,247.4465],[-322.684,230.1877],[-322.1835,226.9649],[-324.8926,226.6982],[-324.6225,225.0534]]}
};

const white='#e5e4df',iron='#393a3c',aluminium='#b0ac9f',pane='#474e53',graphite='#545a5f';
const mix=([x,y],[X,Y],t)=>[x+(X-x)*t,y+(Y-y)*t];
const level=([x,z],y)=>[x,y,z];

export function protopopescuSite(id) {
    return id===tall || id===low || id===office;
}

function windows(f,x,y,w,h,n=2,d=0) {
    f.panel(x,y,w+.088,h+.095,d+.027,iron);
    const pitch=w/n;
    for(let k=0;k<n;k++)f.panel(x+(k-(n-1)*.5)*pitch,y+.046,pitch-.041,h,d+.049,pane);
    f.panel(x,y-.026,w+.142,.057,d+.064,graphite);
}
function returnFace(f,bottom,top,rows,colour,open) {
    f.panel(f.w/2,bottom,f.w,top-bottom,0,colour);
    if(!open)return;
    const n=Math.max(1,Math.floor(f.w/3.39)),step=(top-bottom)/rows;
    for(let i=0;i<n;i++)for(let j=0;j<rows;j++)
        windows(f,(i+.5)*f.w/n,bottom+(j+.295)*step,1.88,step*.49);
}

// The east face visible below the tall blue-banded slab in drone photo 7.
// A narrow terrace exposes part of the roof below the cap. All three
// surfaces share their plan edges with the height query.
function taller(mb,b,tone) {
    const [se,sw,nw,ne]=b.ring,faces=[],colours=[];
    const top=b.h,terrace=11.63,grey='#cfcdc5',raw='#bcc1c4';
    const edge=(u,v)=>[mix(se,ne,u),mix(se,ne,v),mix(sw,nw,v),mix(sw,nw,u)];
    const frame=(a,z)=>streetFrame(mb,a,z,.18,0,top);
    function cap(u,v,height,c) {
        const [p,q,r,s]=edge(u,v).map(pt=>level(pt,height));
        faces.push([p,q,r],[p,r,s]);
        colours.push(rgb(c),rgb(c));
    }
    cap(.164,.897,top,raw);
    cap(0,.164,terrace,'#9d9e94');
    cap(.897,1,terrace,raw);
    const east=frame(se,ne);
    east.panel(east.w/2,.18,east.w,terrace-.18,0,tone);
    east.panel(east.w/2,.18,east.w,.52,.015,'#878881');
    const x=13.15;
    for(let i=0;i<4;i++) {
        const y=.33+2.795*i;
        windows(east,4.83,y+.699,2.27,1.42);
        windows(east,8.66,y+.258,3.15,2.12,3);
        windows(east,x,y+.219,3.54,2.21,3);
        if(i>0) {
            east.band(x,y,5.53,.182,1.168,white);
            east.box(x,y+.175,5.508,.511,1.163,.149,tone);
            for(const side of [-1,1])east.box(x+side*2.69,y+.169,.149,.53,1.151,1.157,tone);
            east.box(x,y+.709,5.536,.041,1.147,.061,graphite);
        }
    }
    // The narrow lower corner wrap and the white open frame over the walkway.
    windows(east,1.62,9.45,2.94,1.3);
    for(let i=0;i<11;i++)east.box(.21+i*.62,5.91,.11,.091,1.219,1.236,white);
    east.box(3.26,5.91,6.35,.104,1.304,.097,white);
    east.band(east.w/2,11.405,east.w,.221,.126,graphite);
    const [s,n,w,z]=edge(.164,.897);
    const upper=frame(s,n);
    upper.panel(upper.w/2,terrace,upper.w,top-terrace,0,tone);
    windows(upper,3.37,12.53,4.14,1.16,3);
    windows(upper,9.61,12.53,3.12,1.16);
    upper.band(upper.w/2,14.31,upper.w,.19,.204,white);
    returnFace(frame(nw,sw),.18,terrace,4,grey,true);
    returnFace(frame(w,z),terrace,top,1,grey,true);
    returnFace(frame(ne,nw),.18,terrace,4,grey,true);
    returnFace(frame(n,w),terrace,top,1,grey,true);
    returnFace(frame(sw,se),.18,terrace,4,grey,false);
    returnFace(frame(z,s),terrace,top,1,grey,false);
    return {...roofFromFaces(faces,[],[],0),colours};
}

function lower(f,k,tone) {
    const w=f.w,h=f.H;
    if(k!==2) {
        returnFace(f,.18,h,3,'#bebbb3',k!==3);
        f.band(w/2,h-.17,w,.17,.091,graphite);
        return;
    }
    // Trees hide the lower levels. Only the visible upper floor gets the
    // sampled colour, and the light band at the parapet stays separate.
    const y=h-3.49;
    returnFace(f,.18,y,2,'#c4c2b9',false);
    for(const x of [2.71,6.49,10.32,14.24]) {
        windows(f,x,1.18,1.88,1.78);
        windows(f,x,4.19,1.88,1.51);
    }
    f.panel(w/2,y,w,h-y,0,tone);
    f.band(w/2,h-.197,w,.196,.081,white);
    f.panel(w/2,y,w,.113,.077,graphite);
    for(const x of [2.71,6.49,10.32]) windows(f,x,y+.85,2.65,1.399);
    windows(f,14.24,y+.54,3.35,1.751,3);
    for(let j=0;j<6;j++)f.box(w-.29-j*.57,5.91,.095,.112,1.219,1.246,white);
    f.band(w-1.714,5.833,3.03,.112,.169,white);
    f.box(w-1.714,5.91,3.03,.111,1.289,.084,white);
}

function column(f,x,y,d,h,r) {
    const p=(t,v)=>f.p(x+r*Math.sin(t),v,d+r*Math.cos(t));
    for(let i=0;i<10;i++) {
        const a=Math.PI*.2*i,b=Math.PI*.2*(i+1);
        f.surface(p(a,y),p(b,y),p(b,y+h),p(a,y+h),aluminium,Math.sin((a+b)/2),0,Math.cos((a+b)/2));
    }
}

// The side return and the broad blue window are separate. Recess the lobby
// behind the existing footprint edge, with round supports inside the opening.
function calinescu(f,k,tone) {
    const red='#86594b',sash='#5c5249';
    const top=f.H,sill=3.13,w=f.w;
    if(k===3) {
        const depth=1.197,edge=.381;
        f.panel(w/2,.18,w-edge*2,sill-.18,-depth,iron);
        windows(f,w/2,.233,w-1.05,2.507,5,-depth);
        f.panel(w/2,.225,.071,2.642,-depth+.074,aluminium);
        for(const x of [w/2-.111,w/2+.111])f.box(x,1.041,.037,.522,-depth+.169,.112,aluminium);
        f.panel(w/2,2.816,w-1.05,.047,-depth+.081,aluminium);
        f.box(w/2,.197,w-1.06,.092,-depth+.454,.462,'#a89f91');
        f.surface(f.p(0,.19,0),f.p(w,.19,0),f.p(w-edge,.19,-depth),f.p(edge,.19,-depth),'#978b78',0,1,0);
        f.surface(f.p(0,sill,0),f.p(w,sill,0),f.p(w-edge,sill,-depth),f.p(edge,sill,-depth),white,0,-1,0);
        for(const dir of [-1,1]) {
            const x=dir===1?0:w,u=x+dir*edge;
            column(f,x+dir*.615,.18,-.336,sill-.18,.186);
            for(const y of [.32,sill-.328])column(f,x+dir*.615,y,-.336,.131,.197);
            f.box(x+dir*.619,sill-.148,.518,.148,-.074,.761,graphite);
            f.surface(f.p(x,.18,0),f.p(u,.18,-depth),f.p(u,sill,-depth),f.p(x,sill,0),red,dir,0,edge/depth);
        }
        const pitch=(top-sill-.229)/8;
        f.panel(w/2,sill,w,top-sill,0,tone);
        for(let i=0;i<8;i++) {
            const y=sill+pitch*i;
            if(i<2)f.panel(w/2,y,w,pitch,.013,i===0?'#637079':'#526069');
            else if(i%2===0)f.panel(w/2,y,w,pitch,.013,'#587b95');
            f.panel(w/2,y,w,.061,.041,sash);
        }
        for(let i=0;i<=4;i++)f.band(.071+(w-.142)*i/4,sill,.067,top-sill-.18,.095,aluminium);
        f.band(w/2,top-.201,w+.056,.199,.214,red);
    } else if(k===2 || k===4) {
        f.panel(w/2,.18,w,top-.18,0,red);
        const x=k===2?w-1.08:1.08;
        f.panel(x,sill,2.14,top-sill-.22,.026,'#405779');
        f.panel(x,sill,2.14,.748,.042,'#424953');
        for(let j=0;j<4;j++){
            const y=sill+j*2.774;
            f.panel(x,y,2.15,.107,.068,iron);
            if(k===2) {
                windows(f,w-4.22,y+.467,2.55,1.789);
                windows(f,w-9.21,y+.461,1.83,1.84);
                f.band(w-6.17,y,.247,2.764,.164,'#6d473b');
            }
        }
        if(k===2)for(const p of [3.45,8.98])windows(f,p,.645,2.39,1.93);
        f.band(w/2,top-.196,w,.19,.15,iron);
    } else returnFace(f,.18,top,5,'#ac8470',w>4 && k!==0);
}

export function protopopescuHouse(mb,b,tone,y0) {
    if(!protopopescuSite(b.sourceId) || !tone || y0!==.18 || b.minH || b.sourceColour ||
        b.sourceRoofColour || b.material || b.assembly || b.overlapCut || b.holes?.length || b.passages?.length)return null;
    const site=sites[b.sourceId],p=b.roofProfile;
    // Live records round the height to four decimals. The roof profile keeps
    // the original floating point value from the district archive.
    if(!Number.isFinite(b.h) || Math.abs(b.h-site.h)>.0001 || p?.shape!=='flat' ||
        !Number.isFinite(p.eavesM) || Math.abs(p.eavesM-b.h)>.0001 ||
        b.ring?.length!==site.ring.length || site.ring.some(([x,z],i)=>
            Math.hypot(x-b.ring[i][0],z-b.ring[i][1])>.002))return null;
    if(b.sourceId===office) {
        if(b.levels!==5 || p.heightSource!=='OSM building:levels estimate')return null;
    } else if(b.heightSourceCode===0 || p.heightSource!=='style estimate')return null;
    if(b.sourceId===tall)return taller(mb,b,tone);
    const roof=roofMesh(b.ring,[],p,triangulate);
    if(!roof?.faces?.length)return null;
    for(let i=0;i<b.ring.length;i++) {
        const f=streetFrame(mb,b.ring[i],b.ring[(i+1)%b.ring.length],y0,0,b.h);
        if(b.sourceId===office)calinescu(f,i,tone);
        else lower(f,i,tone);
    }
    return roof;
}
