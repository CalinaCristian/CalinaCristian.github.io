// Episcopul Timuș 31 and 25. See research/timus-corner.md.
// The same four ordered OSM corners occur in two local projections.
import {streetFrame} from './mosilor-yard.js';
import {shadeRgb} from './geobuild.js';

const corner=[
    [[-324.5828,934.5534],[-319.1088,941.3103],[-313.0232,936.3982],[-318.4971,929.6414]],
    [[676.6423,-854.6718],[682.1178,-847.9149],[688.2051,-852.827],[682.7297,-859.5838]]
];
const office=[
    [[-340.949,944.2775],[-333.0439,954.2905],[-340.6709,960.3027],[-348.5759,950.2897]],
    [[660.2716,-844.9477],[668.1788,-834.9347],[660.5498,-828.9225],[652.6426,-838.9355]]
];
const trim='#eee0ce', dark='#49362f', iron='#864338', ochre='#cd9573', zinc='#665b54';

// Split plaster around each opening. Window frames sit inside the reveal,
// with a separate sill, recessed glass and optional painted steel bars.
function bay(f,col,a,b,d,windows=[]){
    const {low,H,p,panel,box,surface}=f;
    const x=(a+b)/2,w=b-a;
    let prev=low;
    for(const [y,t,n,bars=false,glass='#586671'] of windows){
        const h=t-y,back=d-.157;
        if(y>prev)panel(x,prev,w,y-prev,d,col);
        for(const u of [a,b])surface(p(u,y,d),p(u,t,d),p(u,t,back),p(u,y,back),col,u===a?1:-1,0,0);
        for(const v of [y,t])surface(p(a,v,d),p(b,v,d),p(b,v,back),p(a,v,back),zinc,0,v===y?1:-1,0);
        panel(x,y,w,h,back,trim);
        const pitch=(w-.062)/n;
        for(let j=0;j<n;j++)panel(a+.031+(j+.5)*pitch,y+.071,pitch-.063,h-.142,back+.024,glass);
        box(x,y-.031,w+.135,.062,d+.088,.104,zinc);
        if(bars){
            for(const u of [a+.02,x,b-.02])panel(u,y,.037,h,d+.029,iron);
            for(let v=y+.065;v<t;v+=.107) panel(x,v,w,.024,d+.041,iron);
        } else {
            for(const u of [a-.033,b+.033])panel(u,y-.025,.066,h+.09,d+.018,trim);
            panel(x,t,w,.065,d+.018,trim);
        }
        prev=t;
    }
    if(prev<H)panel(x,prev,w,H-prev,d,col);
}

function stringCourse(f,a,b,d){
    const x=(a+b)/2,w=b-a;
    f.panel(x,3.44,w,.206,d+.02,'#98624d');
    for(let j=0;j<3;j++)f.panel(x,3.448+j*.067,w,.052,d+.035,ochre);
}

function gate(f){
    const {w,p,panel,box,line,quad}=f;
    // Closed pedestrian leaf aligned with the porch. No passable hole in
    // the garden fence where the game's OSM collision contour runs.
    const piers=[.108,2.59,3.61,5.70,w-.108];
    for(const x of piers)box(x,.18,.205,2.156,.018,.207,'#917b6d');
    for(let i=1;i<piers.length;i++){
        const a=piers[i-1]+.1025,b=piers[i]-.1025,x=(a+b)/2,l=b-a;
        const lo=i===2?.18:.91;
        if(i!==2)panel(x,.18,l,.73,-.065,'#887266');
        panel(x,lo,l,2.17-lo,-.06,iron);
        const n=Math.round(l/.165);
        for(let j=0;j<n;j++)panel(a+(j+.5)*l/n,lo,.026,2.17-lo,-.041,'#622d2a');
        for(const y of [lo,1.47,1.58,2.10])panel(x,y,l,.052,-.026,'#a45946');
    }
    box(3.425,1.058,.124,.036,.029,.091,trim);
    // Short runs of the vine above the ironwork. Keep the leaves back
    // from the public footway and vary the planes to catch oblique light.
    const leaves=['#58652f','#768039','#4a522c','#879346'];
    for(let i=0;i<17;i++){
        const x=.294+i*.451,y=2.34+.121*Math.sin(i*5.4);
        line(x-.21,2.12,x+.19,y+.125,.033,-.105,dark);
        for(let j=0;j<4;j++){
            const u=x-.13+j*.108,v=y+.158*Math.sin(i+j*7),d=-.073+.121*Math.cos(i*8+j*2);
            quad(p(u-.155,v+.076,d),p(u-.035,v-.234,d+.021),p(u+.175,v,d),p(u+.05,v+.213,d-.056),leaves[(i+j)%4]);
        }
    }
}

function timus(f,col){
    const {w,low,H,p,panel,surface,box}=f;
    // Offset wings, recessed glazed porch, deep shade under the front eave.
    const mid=shadeRgb(col,.73);
    const a=2.66,b=4.87;
    bay(f,col,0,.53,-1.04);
    bay(f,col,.53,2.24,-1.04,[[1.03,2.61,2,true],[4.17,5.96,2]]);
    bay(f,col,2.24,a,-1.04);
    bay(f,col,b,5.38,-.53);
    bay(f,col,5.38,6.56,-.53,[[1.05,2.58,1,true],[4.43,6.17,1]]);
    bay(f,col,6.56,w,-.53);
    for(const [u,d,to,sign]of [[0,0,-1.04,1],[a,-1.04,-1.94,1],[b,-.53,-1.94,-1],[w,0,-.53,-1]]){
        surface(p(u,low,d),p(u,H,d),p(u,H,to),p(u,low,to),mid,sign,0,0);
    }
    surface(p(0,H,0),p(0,H,-1.94),p(w,H,-1.94),p(w,H,0),dark,0,-1,0);
    surface(p(0,low,0),p(w,low,0),p(w,low,-1.94),p(0,low,-1.94),zinc,0,1,0);
    stringCourse(f,0,a,-1.04);
    stringCourse(f,b,w-.62,-.53);
    for(const [x,l,d] of [[a/2,a,-1.04],[(b+w)/2,w-b,-.53]])box(x,H-.19,l,.165,d+.37,.39,'#894b35');
    const x=(a+b)/2;
    bay(f,dark,a,b,-1.94,[[3.22,5.24,3,false,'#474e53']]);
    panel(x,4.45,b-a,.047,-2.04,trim);
    box(x,5.42,b-a,.156,-1.41,.55,zinc);
    panel(x,.25,b-a-.12,2.61,-1.914,'#392c25');
    panel(a+.59,.265,1.036,2.513,-1.886,'#a69883');
    panel(a+.59,1.31,.943,1.382,-1.86,'#66584d');
    for(let i=0;i<5;i++)panel(a+.213+i*.18,1.32,.026,1.364,-1.835,trim);
    for(let i=0;i<6;i++)panel(a+.59,1.456+i*.212,.96,.025,-1.821,trim);
    gate(f);
}

function cronicarilor(f,col){
    const {w,low,H,panel,band}=f;
    bay(f,col,0,2.01,0);
    bay(f,col,2.01,2.52,0,[[4.98,5.66,1,false,'#474e53']]);
    bay(f,col,2.52,5.36,0);
    bay(f,col,5.36,7.59,0,[[1.04,2.55,2,true],[4.11,5.95,2]]);
    bay(f,col,7.59,w,0);
    stringCourse(f,.61,w-.17,0);
    panel(.498,1.13,.31,H-1.13,.022,ochre);
    for(let y=1.217;y<H-.17;y+=.128)panel(.498,y,.31,.012,.033,'#95684f');
    panel(w/2,low,w,.64,.017,shadeRgb(col,.56));
    for(const x of [.133,w-.147]) band(x,low,.071,H-low-.16,.112,zinc);
    band(w/2,H-.157,w,.152,.245,dark);
}

// Only two elevations appear in the historic view. The broad northeast
// face has a single stack of narrow lights. No inferred street entrance.
function condensers(f,x){
    for(const y of [6.49,9.51]){
        f.band(x,y,.82,.49,.313,'#d0c6b8');
        f.panel(x-.097,y+.06,.523,.36,.322,zinc);
        for(let j=0;j<4;j++)f.panel(x-.097,y+.106+j*.082,.521,.025,.332,'#b1aba0');
    }
}

function officeSide(f,col){
    const {w,H,low,panel,band}=f;
    const stripe=[Math.min(255,Math.round(col[0]*1.075)),Math.round(col[1]*.814),Math.round(col[2]*.83)];
    bay(f,col,0,6.16,0);
    bay(f,stripe,6.16,6.642,0);
    bay(f,stripe,6.642,7.437,0,[[4.11,5.24,1],[7.13,8.26,1],[10.15,11.28,1]]);
    bay(f,stripe,7.437,8.13,0);
    bay(f,col,8.13,w,0);
    condensers(f,7.05);
    for(const x of [1.48,w-1.51])band(x,low,.087,H-low-.126,.084,zinc);
    panel(w/2,low,w,.48,.021,shadeRgb(col,.62));
    band(w/2,H-.123,w,.123,.19,'#6f4232');
}

function officeReturn(f,col){
    bay(f,col,0,1.37,0);
    bay(f,col,1.37,2.24,0,[[7.07,8.59,1],[10.09,11.61,1]]);
    bay(f,col,2.24,3.73,0);
    bay(f,col,3.73,5.87,0,[[4.05,5.57,2],[7.07,8.59,2],[10.09,11.61,2]]);
    bay(f,col,5.87,f.w,0);
    condensers(f,4.71);
    f.panel(f.w/2,f.low,f.w,.48,.021,shadeRgb(col,.62));
    f.band(f.w/2,f.H-.123,f.w,.123,.19,'#6f4232');
}

export function timusCorner(mb,b,k,col,y0,h){
    const isOffice=b.sourceId==='w373440298', sites=isOffice?office:corner;
    if(isOffice ? k!==0 && k!==3 : b.sourceId!=='w1100942498' || (k!==1 && k!==2))return false;
    if(!b.reviewedHeight || b.sourceColour ||
        b.assembly || b.passages?.length || b.holes?.length || b.overlapCut || b.minH>0 ||
        y0!==.18 || Math.abs(h-(isOffice?12.25:6.95))>.001 || b.ring?.length!==4 ||
        !sites.some(ring=>ring.every(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.01)))return false;
    const a=b.ring[k], end=b.ring[(k+1)%4];
    // The office is wound in the opposite direction in both packs.
    const f=isOffice?streetFrame(mb,end,a,y0,0,h):streetFrame(mb,a,end,y0,0,h);
    if(isOffice){
        if(k===0)officeSide(f,col);
        else officeReturn(f,col);
    }
    else if(k===1)timus(f,col);
    else cronicarilor(f,col);
    return true;
}
