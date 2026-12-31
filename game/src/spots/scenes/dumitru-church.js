// Sfântul Dumitru Poștă. Source geometry, photographs and estimates in
// research/dumitru-church.md. All vertical dimensions are in local metres.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, centroid, polyArea } from '../kit.js';
import { COL, polyCollider } from '../osm.js';
import { replacedBuildingParts } from '../hero-parts.js';
import { sourceRecord } from '../source-buildings.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

// Map order, vertex count, first vertex, twice the area in dm² and OSM heights.
const survey=[
    ['w657423392',39,-61.9,46.9,66032,20],
    ['w1181348207',52,-71.6,49.7,64809,1],
    ['w1181348208',46,-70.7,49.4,63930,3,1],
    ['w1181348209',42,-70.7,49.4,63954,7,3],
    ['w1181348210',40,-71.6,49.7,66142,9,7],
    ['w1181469634',39,-71.6,49.7,66136,10,9,'gabled'],
    ['w1181416550',4,-61.6,47.9,19446,13,undefined,'pyramidal',1],
    ['w1181348199',8,-60.2,50.6,12940,20,11,'dome',3]
];
const ids=survey.map(row=>row[0]);
const cream='#f0ebe1', pearl='#fff8ea', shadow='#c1b49f', dark='#332f2e', sill='#bea98a';

export function prepareDumitruChurch(ctx) {
    if(ctx.data.id!=='buc-old-town')return;
    const rows=ids.map(id=>ctx.data.buildings.find(b=>b.id===id));
    for(const [i,[id,n,x,z,area,h,min,shape,rise]] of survey.entries()) {
        const b=rows[i];
        if(!b || ctx.skipBuildings.has(id) || ctx.retiredSourceIds?.has(id) ||
            b.k!==(i?'part':'church') || !!b.part!==!!i || !!b.hasParts!==!i ||
            b.h!==h || b.minH!==min || b.roof!==shape || b.roofH!==rise ||
            b.rc!==(shape?'#778899':undefined) || b.lv!=null || b.minLv!=null ||
            b.estimatedHeight!=null || b.estimatedLevels!=null || b.estimatedRoof ||
            b.mat || b.c || b.roofTags || b.holes?.length || !spotWallColour(b) ||
            b.poly?.length!==n || b.poly[0][0]!==x || b.poly[0][1]!==z ||
            Math.round(Math.abs(polyArea(b.poly))*200)!==area)return;
    }
    // A new part inside the outline must stay visible for review.
    if(replacedBuildingParts(ctx.data.buildings,new Set(ids)).size!==ids.length)return;
    const [church,base,low,body,frieze,eaves,square,drum]=rows;
    ids.forEach(id=>ctx.skipBuildings.add(id));
    ctx.exclude.push(church.poly);
    return ()=>{
        const batch=new GeoBatch(), {datum:y,bottom}=sourceRecord(church,0,ctx.ground);
        // Share the parent datum. Every surveyed part keeps its own ring
        // and native vertical extent, including the square below the dome.
        for(const b of rows.slice(1)) {
            const lo=b.minH==null ? sourceRecord(b,0,ctx.ground).bottom-30 : y+b.minH;
            ctx.colliders.push({...polyCollider(b.poly,lo,y+b.h),holes:[],source:b.id,sources:[b.id]});
        }
        // The parent minus the ground footprint is three gaps between
        // column plinths. Stop at the real sill instead of projecting the
        // 20 m parent height through the portico pediment.
        for(const [a,b,top] of [[1,6,.46],[7,15,.135],[16,21,.46]]) {
            const gap=base.poly.slice(a,b+1);
            batch.prism(gap,bottom,y+top,spotWallColour(base),'paint');
            ctx.colliders.push({...polyCollider(gap,bottom-30,y+top),holes:[],source:church.id,sources:[church.id]});
        }
        let foot=bottom;
        for(const part of [base,low,body,frieze]) {
            batch.prism(part.poly,foot,y+part.h,spotWallColour(part),'paint',
                {noTop:part!==base,bottom:part===frieze});
            foot=y+part.h;
        }
        entrance(batch,y,church.poly);
        sides(batch,y,church.poly);
        roofs(batch,y,eaves,square,drum);
        const group=batch.build('dumitru-church',{matOverrides:{detail:decoration()}});
        group.userData.source=church.id;
        group.userData.sourceIds=ids.slice();
        ctx.add(group);
        const garden=ctx.data.areas?.find(a=>a.id==='w657423398' && a.landuse==='grass');
        const lawn=ctx.data.areas?.find(a=>a.id==='w657423397' && a.landuse==='grass');
        if(garden?.poly[9]?.[0]===-77.9 && lawn?.poly[4]?.[0]===-74.3) {
            // The walk opens into a paved court between the two lawns.
            const f=streetWall(batch,church.poly[1],church.poly[10],y),m=f.span/2;
            ctx.painter.poly([...garden.poly.slice(5,10),church.poly[1],church.poly[10],
                [-68,62.1],lawn.poly[4],lawn.poly[3]],'#947669','slab');
            const pad=(w,d,c)=>ctx.painter.poly([f.point(m-w,-.1),f.point(m-w,d),
                f.point(m+w,d),f.point(m+w,-.1)],c,'slab');
            pad(2.04,1.79,'#dfd9cd');
            pad(1.92,1.65,'#bfae97');
        }
        ctx.painter.poly(church.poly,COL.building,'none');
    };
}

// One locally drawn atlas for the low-relief details. Vary the folds and
// robes of the painted figures while keeping the indigo and ochre grounds.
function decoration() {
    const sheet=canvas(1024,512),g=sheet.getContext('2d');
    function fill(col,x,y,w,h) {
        g.fillStyle=col;g.fillRect(x,y,w,h);
    }
    function oval(col,x,y,w,h) {
        g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill();
    }
    function shape(col,points) {
        g.beginPath();for(const p of points)g.lineTo(...p);
        g.closePath();g.fillStyle=col;g.fill();
    }
    for(let i=0;i<4;i++) {
        g.save();g.translate(i*128,0);
        if(i!==1 && i!==2) {
            g.beginPath();g.arc(64,62,61,Math.PI,0);
            g.lineTo(125,256);g.lineTo(3,256);g.closePath();g.clip();
        }
        fill('#23253f',0,0,128,256);
        fill('#674737',0,183,128,73);
        g.strokeStyle='#bca47c';g.lineWidth=2;g.strokeRect(4,4,120,248);
        oval('#b88b4a',64,49,24,24);
        oval('#643d24',64,49,15,18);
        oval('#b47951',65,49,10,12);
        oval('#40271d',61,48,1.6,1);oval('#40271d',69,48,1.6,1);
        fill('#462924',62,56,7,1.5);
        for(const s of [-1,1]){
            fill('#a4784d',58+s*12,149,13,62);
            oval('#3a2a28',64+s*16,211,13,5);
        }
        const robe=['#762f29','#905332','#35535d','#3a4436'][i];
        shape('#281d25',[[34,81],[61,64],[94,79],[107,198],[23,200]]);
        shape(robe,[[37,79],[63,64],[92,80],[102,195],[29,195]]);
        shape('#bc9362',[[39,78],[53,68],[91,116],[80,118]]);
        shape('#34272b',[[78,124],[58,139],[75,196],[64,195]]);
        fill('#b59358',41,122,45,5);
        shape('#845132',[[58,84],[50,103],[87,128],[92,115]]);
        oval('#c99a74',84,118,8,5);
        if(i===0) {
            shape('#967447',[[44,77],[65,85],[85,77],[81,117],[47,115]]);
            fill('#a18350',32,38,3,173);
            fill('#d9bd88',29,105,11,8);
        }
        g.restore();
    }
    // Diamond grille, door leaves and a repeated floral frieze.
    fill('#2b272b',512,0,256,256);
    g.strokeStyle='#928477';g.lineWidth=2;
    g.save();g.beginPath();g.rect(512,0,256,256);g.clip();
    for(let j=-256;j<=256;j+=32) {
        g.beginPath();g.moveTo(512+j,0);g.lineTo(768+j,256);
        g.moveTo(512+j,256);g.lineTo(768+j,0);g.stroke();
    }
    g.restore();
    fill('#1d1516',768,0,256,256);
    for(let leaf=0;leaf<2;leaf++){
        const x=772+leaf*126;
        fill('#412f29',x,3,120,250);
        for(const top of [9,94,178]) {
            fill('#614538',x+11,top,98,71);
            fill('#261717',x+14,top+2,92,67);
            fill('#38231e',x+21,top+6,78,58);
        }
        oval('#b59053',leaf?909:884,132,5,3);
    }
    for(let i=0;i<5;i++) {
        const x=52+i*102;
        for(let j=0;j<8;j++){
            const t=j*Math.PI/4;
            oval('#b2a68f',x+Math.cos(t)*18,309+Math.sin(t)*18,8,8);
            oval('#fcf3e2',x+Math.cos(t)*18,306+Math.sin(t)*18,7,7);
        }
        oval('#d1bda2',x,307,11,11);
    }
    // Carved volutes for the six Ionic capitals.
    fill('#d3cabc',512,256,256,100);
    for(const x of [563,717]) {
        for(let r=45;r>0;r-=7)oval(r%2?'#fff4e2':'#ac9981',x,305,r,r);
    }
    for(let i=0;i<13;i++) {
        const x=i*78;
        fill('#b3a98e',x+8,389,51,70);
        fill('#fff5de',x+3,383,51,63);
    }
    return new MeshStandardMaterial({map:canvasTexture(sheet),roughness:.91,alphaTest:.5});
}

function pt(f,u,y,d) {
    const [x,z]=f.point(u,d);
    return [x,f.base+y,z];
}

function detail(batch,f,x,h,width,height,d,u,v,w,t) {
    const a=x-width/2,b=x+width/2,l=(u+1)/1024,r=(u+w-1)/1024;
    const lo=1-(v+t-1)/512,hi=1-(v+1)/512;
    batch.quad(pt(f,a,h,d),pt(f,b,h,d),pt(f,b,h+height,d),pt(f,a,h+height,d),
        '#ffffff','detail',[l,lo,r,lo,r,hi,l,hi]);
}

function entrance(batch,y,p) {
    const f=streetWall(batch,p[1],p[10],y),m=f.span/2;
    for(const sign of [-1,1]) {
        for(const u of [1.39,4.59,5.57]){
            const x=m+u*sign,[X,Z]=f.point(x,-.436);
            f.box(x,.952,.991,.147,.05,.973,'#dccfb8');
            batch.cyl(X,y+1.08,Z,.421,.125,pearl,'paint',14,.88);
            batch.cyl(X,y+1.19,Z,.357,5.52,cream,'paint',16,.85);
            batch.cyl(X,y+6.67,Z,.32,.13,pearl,'paint',12,1.22);
            f.box(x,6.79,.934,.23,.025,.932,cream);
            detail(batch,f,x,6.703,.953,.311,.066,512,256,256,100);
        }
        const x=m+sign*2.99;
        f.box(x,4.67,1.24,1.75,-.749,.345,'#cbb89f');
        detail(batch,f,x,4.72,1.12,1.66,-.739,sign<0?128:256,0,128,256);
    }
    detail(batch,f,m,4.64,1.36,2.24,-.718,0,0,128,256);
    f.box(m,7,f.span+.218,.134,.161,.555,shadow);
    f.box(m,7.125,f.span+.25,.093,.242,.443,pearl);
    f.panel(m,7.231,f.span,1.282,.087,'#433141');
    for(let i=0;i<12;i++) {
        detail(batch,f,f.span*(i+.5)/12,7.233,f.span/12,1.28,.094,
            [3,0,2,1][i%4]*128,0,128,256);
    }
    // Recessed portal, carved stone lintel and the lamp between two flags.
    f.box(m,.124,1.77,2.81,-.65,.76,'#9e896b');
    detail(batch,f,m,.135,1.342,2.413,-.625,768,0,256,256);
    for(const s of [-1,1]) {
        f.box(m+.79*s,.12,.215,2.694,-.535,.164,sill);
        f.box(m+.77*s,2.51,.28,.165,-.485,.244,shadow);
        const x=m+s*1.031;
        const a=pt(f,x,2.81,-.77),b=pt(f,x+s*.26,4.467,.54);
        batch.rod(a,b,.023,dark,'paint',6);
        f.box(x,2.715,.167,.18,-.63,.28,dark);
        const corner=(i,t,relief=0)=>pt(f,x+s*(.26+.079*i-.156*t+.065*i*t),
            4.467-.192*i-.983*t,.54-.44*t+.053*i+.05*Math.sin(i*2)+relief);
        const flag=s<0?['#203c87','#f4c43f','#b22f32']:['#fbf6ea','#d4ccc2','#fbf6ea'];
        for(let i=0;i<3;i++) {
            const a=corner(i,0),b=corner(i+1,0),c=corner(i+1,1),d=corner(i,1);
            f.quad(a,b,c,d,flag[i]);f.quad(d,c,b,a,flag[i]);
        }
        if(s>0) {
            const emblem=(i,t)=>corner(i,t,.029);
            for(const [u,v,t,l] of [[1.34,1.61,.191,.608],[.65,2.32,.295,.367]])
                f.quad(emblem(u,l),emblem(v,l),emblem(v,t),emblem(u,t),'#8f4633');
        }
    }
    f.box(m,2.69,1.86,.242,-.564,.33,sill);
    f.box(m,2.907,2.058,.102,-.47,.409,dark);
    f.box(m,3.046,.157,.308,-.422,.216,dark);
    f.panel(m,3.1,.108,.184,-.414,'#d1b481');
    f.box(m,3.331,.247,.052,-.349,.325,dark);
    f.box(m,3.369,.038,.092,-.411,.498,dark);
}

// Shallow round-headed reveals, including the blind recesses of the apses.
function arch(f,x,low,width,spring,depth,fill) {
    const r=width/2;
    f.panel(x,low,width,spring-low,depth,fill);
    for(const s of [-1,1])f.box(x+s*(r+.036),low,.072,spring-low,depth+.036,.107,cream);
    const v=(i,r,d)=>pt(f,x-r*Math.cos(i*Math.PI/10),spring+r*Math.sin(i*Math.PI/10),d);
    for(let i=0;i<10;i++) {
        const a=v(i,r,depth),b=v(i+1,r,depth);
        f.quad(pt(f,x,spring,depth),b,a,pt(f,x,spring,depth),fill);
        f.quad(a,b,v(i+1,r+.09,depth+.04),v(i,r+.09,depth+.04),shadow);
    }
}

function sides(batch,y,p) {
    const side=(i,j)=>streetWall(batch,p[i],p[j],y,true);
    function pilaster(f,x,w) {
        f.box(x,.96,w,5.82,.095,.193,cream);
        f.box(x,6.75,w+.095,.102,.166,.254,'#e6dac9');
        f.box(x,6.846,w+.155,.106,.197,.279,pearl);
    }
    function opening(f,x,blind=false) {
        arch(f,x,1.194,.96,4.08,.054,'#d6cfbd');
        if(!blind) {
            f.panel(x,1.22,.945,2.812,.071,sill);
            detail(batch,f,x,1.26,.816,2.661,.082,512,0,256,256);
        }
        f.box(x,1.106,1.089,.081,.117,.181,cream);
    }
    for(const [a,b,flip] of [[10,11,false],[0,1,true]]) {
        const f=side(a,b),u=t=>f.span*(flip?1-t:t);
        for(const t of [.134,.193,.529,.857,.923])pilaster(f,u(t),.423);
        const x=u(.365);
        f.box(x,4.012,1.102,1.862,.118,.178,sill);
        detail(batch,f,x,4.091,.903,1.72,.127,512,0,256,256);
        opening(f,u(.692));
        for(let i=0;i<5;i++)detail(batch,f,f.span*(i+.5)/5,7.506,1.86,.584,.042,0,274,512,66);
        const [X,Z]=f.point(u(.09),.169);
        batch.cyl(X,y+.043,Z,.062,9.07,'#54433b','paint',6);
    }
    const outer=[11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,0];
    for(const [i,a] of outer.slice(0,-1).entries()){
        const f=side(a,outer[i+1]);
        if([12,14,16,18,23,24,26,27,31,33,35,37].includes(a))pilaster(f,0,.437);
        if([13,15,17,23,25,27,32,34,36].includes(a))opening(f,f.span/2,![15,25,34].includes(a));
        if([11,20,21,28,30,38].includes(a)){
            const [x,z]=f.point(0,.178);
            batch.cyl(x,y-.12,z,.05,9.39,'#503f38','paint',6);
        }
        if(f.span>1.15)detail(batch,f,f.span/2,7.49,f.span*.93,.536,.036,0,274,512,66);
    }
}

// Close a continuous moulding around the faceted apses and drum.
// At each vertex the offset follows the bisector of its two returns.
function course(batch,p,y,sections,start=0) {
    const normals=p.map(([x,z],i)=>{
        const [a,b]=p[(i+1)%p.length],len=Math.hypot(a-x,b-z);
        return [(z-b)/len,(a-x)/len];
    });
    const outward=normals.map(([x,z],i)=>{
        const [a,b]=normals[(i+p.length-1)%p.length];
        return [(x+a)/(1+a*x+b*z),(z+b)/(1+a*x+b*z)];
    });
    let prev;
    for(const [h,d,c] of sections) {
        const edge=p.map(([x,z],i)=>[x+d*outward[i][0],y+h,z+d*outward[i][1]]);
        if(prev)for(let i=start;i<p.length;i++){
            const j=(i+1)%p.length;
            batch.quad(prev[i],prev[j],edge[j],edge[i],c,'paint');
        }
        prev=edge;
    }
}

function metalCap(batch,p,y,levels,colour) {
    const [x,z]=centroid(p);
    const point=([a,b],[scale,h])=>[x+(a-x)*scale,y+h,z+(b-z)*scale];
    for(let j=1;j<levels.length;j++)for(let i=0;i<p.length;i++) {
        const a=p[i],b=p[(i+1)%p.length];
        batch.quad(point(a,levels[j-1]),point(b,levels[j-1]),point(b,levels[j]),
            point(a,levels[j]),colour,'roofs');
    }
    const [scale,h]=levels.at(-1);
    batch.flat(p.map(([a,b])=>[x+(a-x)*scale,z+(b-z)*scale]),y+h,colour,'roofs');
}

function cross(batch,x,y,z,size) {
    const post=(a,b,w)=>batch.box(x+a*size,y+b*size,z,w*size,.058*size,.085*size,dark,'paint',.27);
    batch.box(x,y,z,.058*size,size,.06*size,dark,'paint',.27);
    post(0,.617,.716);
    post(0,.838,.336);
    for(const s of [-1,1]) {
        batch.box(x+s*.29*size,y+.567*size,z-s*.08*size,.034*size,.162*size,.047*size,dark,'paint');
        batch.rod([x,y+.118*size,z],[x+s*.192*size,y+.19*size,z-s*.052*size],.018*size,dark,'paint',5);
    }
}

function roofs(batch,y,eaves,square,drum) {
    const p=eaves.poly, rim=spotWallColour(eaves);
    const border=[p[0],p[7],...p.slice(9,-1)];
    course(batch,border,y,[[.872,0],[.946,.14,shadow],[1.012,.124,rim],[1.025,0,rim]],1);
    course(batch,border,y,[[6.897,0],[6.947,.134,shadow],[7.047,.168,rim],[7.093,0,rim]]);
    course(batch,border,y,[[8.51,0],[8.603,.113,shadow],[8.614,.169,rim],
        [8.74,.173,rim],[8.87,.317,cream],[8.973,.37,rim],[9.023,.377,dark],[9.069,0,dark]]);
    batch.prism(p,y+9,y+9.125,rim,'paint');
    for(let i=0;i<border.length;i++) {
        const f=streetWall(batch,border[i],border[(i+1)%border.length],y);
        for(let j=0,n=Math.ceil(f.span/3);j<n;j++) {
            detail(batch,f,f.span*(j+.5)/n,8.614,f.span/n,.139,.181,0,383,1019,80);
        }
    }
    // The gable extends west to the procession cross. The metal covering
    // over each curved apse rises separately into the square lantern base.
    const roof=eaves.rc;
    const top=([x,z],h)=>[x,y+h,z];
    const mid=(a,b)=>top([(a[0]+b[0])/2,(a[1]+b[1])/2],10);
    const east=mid(p[19],p[27]);
    const west=mid(p[0],p[7]).map((v,i)=>.89*v+.11*east[i]);
    batch.quad(top(p[7],9.12),top(p[19],9.12),east,west,roof,'roofs');
    batch.quad(top(p[27],9.12),top(p[0],9.12),west,east,roof,'roofs');
    batch.quad(top(p[0],9.12),top(p[7],9.12),west,west,roof,'roofs');
    batch.quad(top(p[19],9.12),top(p[27],9.12),east,east,rim,'paint');
    cross(batch,west[0],y+9.968,west[2],.99);
    for(const poly of [p.slice(9,19),p.slice(20,27),p.slice(28,-1)]) {
        metalCap(batch,poly,y,[[1.024,9.096],[.87,9.515],[.64,9.827],[.12,10]],roof);
    }
    const seat=square.poly.slice().reverse();
    batch.prism(seat,y+9.1,y+12,spotWallColour(square),'paint');
    course(batch,seat,y,[[11.652,0],[11.804,.139,cream],[11.95,.18,rim],[12,.177,dark],[12.041,0,dark]]);
    metalCap(batch,seat,y,[[1.01,12],[.02,13]],square.rc);
    const oct=drum.poly;
    batch.prism(oct,y+11,y+17,spotWallColour(drum),'paint');
    course(batch,oct,y,[[16,0],[16.1,.103,cream],[16.217,.141,shadow],[16.34,.176,rim],
        [16.646,.196,rim],[16.841,.31,pearl],[16.963,.322,cream],[17.036,.335,dark],[17.06,0,dark]]);
    for(let i=0;i<8;i++) {
        const f=streetWall(batch,oct[i],oct[(i+1)%8],y,true),m=f.span/2;
        for(const s of [-1,1]) {
            for(const u of [.805,m-.19]) {
                f.box(m+s*u,12.15,.223,3.841,.104,.154,cream);
                f.box(m+s*u,15.864,.29,.134,.161,.218,shadow);
                f.box(m+s*u,15.964,.353,.087,.182,.24,pearl);
            }
        }
        detail(batch,f,m,16.31,f.span,.315,.208,0,275,512,65);
        if(i%2===0) {
            arch(f,m,12.24,.715,15.364,.056,'#252127');
            for(let j=1;j<9;j++)f.panel(m,12.24+j*.364,.716,.041,.063,'#877b70');
            f.panel(m,12.24,.034,3.392,.068,'#685b50');
            f.box(m,15.663,.202,.165,.183,.199,sill);
        }
    }
    metalCap(batch,oct,y,[[1.066,16.99],[.973,17.15],[.788,18.074],[.573,18.408],[.048,18.592]],drum.rc);
    const [x,z]=centroid(oct);
    cross(batch,x,y+18.57,z,1.43);
}
