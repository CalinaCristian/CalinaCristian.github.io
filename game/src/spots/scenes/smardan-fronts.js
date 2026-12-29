// East side of Smârdan, looking south from Lipscani. Architectural sources,
// setbacks and limits of the photographs in research/smardan-fronts.md.
import { GeoBatch, inPoly } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const sites = {
    w1560544910: { h:12, floors:3, draw:portico, ring:[[27.9,-35.6],[28.3,-51.6],[40.8,-50.8],[40.9,-47.7],[41.1,-44.5],[43.5,-44.4],
        [43.5,-39.6],[45.9,-39.4],[45.7,-37.1],[46.8,-37],[46.7,-34.9],[36,-35.3]] },
    w1560544911: { h:13, floors:4, pin:14556, draw:screen, ring:[[27.5,-26.1],[27.7,-30.7],[44,-30.7],[44,-28.2],[47.9,-28.2],
        [47.9,-30.7],[53,-30.7],[53,-32.3],[55.6,-31.6],[59.5,-30.5],[57.9,-25.1]] },
    w1560544915: { h:13, floors:4, pin:14557, draw:loggia, edge:4, ring:[[51.7,-13.8],[51.7,-20.3],[44.1,-20.5],[44,-17.4],
        [27.3,-17.6],[27.5,-26.1],[57.9,-25.1],[56.7,-13.2]] },
    w1553990624: { h:13, floors:4, pin:14558, draw:gallery, ring:[[26.9,.3],[27.2,-12.5],[26.6,-13.2],[26.7,-17],[27.3,-17.6],
        [44,-17.4],[43.8,-13.8],[46.1,-13.8],[47.2,-12.9],[46.9,-9],[45.7,-8.2],[45.6,-5.9],[50.2,-5.7],
        [51.8,-6.9],[51.7,-13.8],[56.7,-13.2],[58.8,-12.9],[56.8,1.3],[44.7,.9],[44.7,-1.1],[36.2,-1.3],[36.2,.6]] },
};

const iron = '#303037', stone = '#d5bc96', light = '#f0dfbf', shadow = '#90775d';
const shopTop = 4.3;

// Local u increases to the south. Positive depth projects toward the street.
// All dimensions are relative to the source datum, including on the chamfers.
function wall(batch, b, edge, record) {
    const [x,z] = b.poly[edge+1], [x1,z1] = b.poly[edge];
    const w = Math.hypot(x1-x,z1-z), ux = (x1-x)/w, uz = (z1-z)/w;
    const yaw = Math.atan2(-uz,ux), e = record.profile.eavesM;
    const pt = (u,y,d) => [x+ux*u-uz*d,record.datum+y,z+uz*u+ux*d];
    const box = (u,y,width,h,d,depth,c) => batch.boxC(...pt(u,y,d),width,h,depth,c,'paint',yaw);
    const panel = (u,y,width,h,d,c) => {
        const l=u-width/2, r=u+width/2, lo=y-h/2, hi=y+h/2;
        batch.quad(pt(l,lo,d),pt(r,lo,d),pt(r,hi,d),pt(l,hi,d),c,'paint');
    };
    function cornice(colour) {
        box(w/2,(e+shopTop)/2,w-.01,e-shopTop,.023,.05,colour);
        box(w/2,e-.069,w-.008,.138,.145,.304,light);
        box(w/2,e-.176,w-.012,.075,.097,.215,shadow);
        box(w/2,shopTop+.038,w-.01,.139,.097,.209,stone);
    }
    // Elliptical fan and projecting reveal. A narrow lip covers the join
    // between the rectangular opening and the curved top.
    function arch(u,y,r,rise,inside,trim,front=.157) {
        const p = (i,dr,d) => {
            const a = Math.PI*i/10;
            return pt(u-(r+dr)*Math.cos(a),y+(rise+dr)*Math.sin(a),d);
        };
        for (let i=0;i<10;i++) {
            const a=p(i,0,.067), t=p(i+1,0,.067);
            batch.quad([a[0],record.datum+y-.03,a[2]],[t[0],record.datum+y-.03,t[2]],t,a,inside,'paint');
            batch.quad(p(i,0,front),p(i+1,0,front),p(i+1,.092,front),p(i,.092,front),trim,'paint');
            batch.quad(a,t,p(i+1,0,front),p(i,0,front),shadow,'paint');
            if (front>.5) {
                const c=p(i,.092,front-.02), d=p(i+1,.092,front-.02);
                const level=record.datum+e-.373;
                batch.quad(c,d,[d[0],level,d[2]],[c[0],level,c[2]],'#cd9257','paint');
            }
        }
    }
    function windowBay(u,low,high,width,round=false,wood='#493831',trim=light) {
        const r=width/2, rise=round ? width*.32 : 0, head=high-rise;
        const mid=(head+low)/2, h=head-low;
        const glass = u%2 < 1 ? '#38505d' : '#48454a';
        panel(u,mid,width,h,.073,glass);
        panel(u,mid+h*.32,width-.025,h*.345,.078,'#627681');
        for (const s of [-1,1]) {
            box(u+s*(r+.046),mid,.09,h,.099,.109,trim);
            panel(u+s*(r-.029),mid,.06,h,.092,wood);
        }
        panel(u,mid,.052,h,.098,wood);
        panel(u,mid+h*.15,width,.058,.101,wood);
        box(u,low-.025,width+.29,.085,.132,.174,trim);
        if (round) arch(u,head,r,rise,glass,trim);
        else box(u,head+.045,width+.22,.09,.096,.124,trim);
        box(u,head-.017,width,.049,.1,.055,wood);
    }
    // Hollow ironwork with a real projecting deck and end rails.
    function balcony(u,y,width,depth,h) {
        box(u,y-.046,width+.08,.103,depth/2,depth,stone);
        for(const v of [y+.06,y+h]) box(u,v,width,.042,depth,.036,iron);
        const n=Math.ceil(width/.135);
        for(let i=0;i<=n;i++) {
            const at=u+width*(i/n-.5);
            if (i%5===0 || i===n) box(at,y+h/2,.035,h,depth,.035,iron);
            else panel(at,y+h/2,.024,h,depth+.003,iron);
        }
        for(const side of [-1,1]) {
            const s=u+side*width/2;
            for(const v of [y+.06,y+h]) box(s,v,.038,.037,depth/2,depth,iron);
            for(let d=.205;d<depth-.06;d+=.135) box(s,y+h/2,.023,h,d,.022,iron);
        }
    }
    return {pt,box,panel,arch,windowBay,balcony,cornice,w,e,yaw,batch};
}

// No. 19. Seven rectangular bays, the closer arcade above them and the
// double-height axis of two shafts, stone balusters and crowning terrace.
function portico(f,colour) {
    const {w,e,pt,box,panel,cornice,windowBay,batch} = f, m=w/2, split=shopTop+.49*(e-shopTop);
    cornice(colour);
    box(m,split,w-.04,.108,.124,.218,stone);
    for(let i=0;i<6;i++) panel(m,shopTop+.27+i*.367,w-.02,.017,.055,'#acaaa2');
    for(let i=-3;i<=3;i++) {
        const u=m+i*w/7;
        windowBay(u, i ? shopTop+.48 : shopTop+.14,split-.32,1.18,false,'#352e29','#ede6d8');
        if (i) panel(u,shopTop+.278,1.14,.131,.061,stone);
    }
    for(let i=-4;i<=4;i++) windowBay(m+i*w/9,split+.178,e-.47,1.09,true,'#392e2a','#e9d4af');
    for(const y of [shopTop+.13,split+.16]) {
        box(m,y-.064,3.01,.15,.573,1.145,stone);
        box(m,y-.178,2.93,.093,.541,1.065,shadow);
        box(m,y+.59,2.93,.112,1.067,.14,light);
        for(let i=-5;i<=5;i++) {
            const u=m+i*.207;
            box(u,y+.312,.085,.531,1.063,.102,stone);
            panel(u,y+.208,.127,.101,1.125,light);
        }
        for(const s of [-1,1]) {
            const u=m+1.266*s;
            box(u,y+.302,.291,.575,1.012,.317,stone);
            box(u,y+.586,.139,.116,.531,1.013,light);
            box(u,y-.323,.262,.31,.338,.66,stone);
        }
    }
    for(const s of [-1,1]) {
        const u=m+1.254*s;
        batch.cyl(...pt(u,shopTop+.62,1.012),.139,split-shopTop-.79,stone,'paint',10,.83);
        box(u,split-.226,.376,.197,1.012,.358,light);
    }
    for(let i=0;i<39;i++) box((i+.5)*w/39,e-.273,.176,.123,.128,.153,stone);
    box(m,3.774,w-.04,.976,.056,.109,colour);
    for(let i=0;i<4;i++) {
        const u=(i+.5)*w/4;
        panel(u,3.702,3.08,.675,.125,'#342e2c');
        for (const s of [-1,1]) panel(u+s*.76,3.702,1.37,.527,.136,'#46484a');
    }
}

// No. 21. A protective mesh hides the entire façade in both surveys.
// Keep this distinct from any claim about the underlying plaster or shops.
function screen(f) {
    const {pt,w,e,batch,box} = f;
    const frame = '#4d5356';
    for(const u of [.084,w-.084]) box(u,(e+2)/2,.066,e-1.86,.15,.081,frame);
    const point=(i,j)=>{
        const v=j/13;
        const band=.03+.29*Math.pow(1-v,1.87);
        const across=i<=5 ? i*band/5 : band+(1-band)*(i-5)/13;
        return pt(.034+across*(w-.068),2.34+(e-2.38)*v-.07*Math.sin(Math.PI*i/18),
            .187+.022*Math.cos(i*2.4+v*3)+.056*Math.sin(i*.46+v*2)*Math.sin(Math.PI*v));
    };
    for(let i=0;i<18;i++) for(let j=0;j<13;j++) {
        const tint = i<5 && j<9 ? (j<6 ? '#b76363' : '#d6a7a0') : '#dedbd3';
        batch.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),tint,'paint');
    }
    for(let i=0;i<4;i++) box((i+.5)*w/4,1.1,w/4-.009,2.74,.052,.103,i===0?'#8d8274':'#323035');
    box(w/2,2.412,w,.111,.112,.243,frame);
    box(w/2,e-.055,w,.124,.136,.245,frame);
}

// Nos. 23 and 25 share the mapped edge. The orange loggia occupies the
// northern portion. The pub south of it has a separate four-bay frontage.
function loggia(f,colour,signs) {
    const {pt,w,e,batch,box,panel,arch,windowBay,balcony,cornice,yaw} = f;
    const cut=w*.348, m=cut/2, pub=w-cut, centre=cut+pub/2, y=shopTop+(e-shopTop)*.51;
    cornice(colour);
    box(centre,(shopTop+e)/2,pub,e-shopTop-.12,.048,.021,'#e4d1b4');
    box(m,3.774,cut-.015,.976,.081,.112,'#413330');
    box(centre,3.774,pub-.028,.976,.087,.127,'#713f29');
    const [x,sy,z]=pt(centre,3.844,.189);
    signs.set('n1416513554',{x,y:sy,z,yaw,w:pub*.72,h:.47,border:false,bg:'#352322',fg:'#ead0a2'});
    // The fanlight and the top arcade sit on separate projecting slabs.
    windowBay(m,shopTop+.17,y-.42,cut*.719,true,'#cebda2','#d1b38a');
    balcony(m,shopTop+.12,cut-.38,.532,.707);
    const recess='#7a4031', lo=y+.074, hi=e-.879, span=(cut-.339)/3;
    box(m,y,cut-.078,.175,.423,.846,stone);
    panel(m,(lo+hi)/2,span*3,hi-lo,.071,recess);
    for (let i=0;i<3;i++) {
        const u=m+span*(i-1);
        arch(u,hi,span/2-.057,.382,recess,light,.798);
        box(u,lo+.401,span,.078,.754,.092,stone);
        for (const dx of [-.21,0,.21]) box(u+dx,lo+.193,.072,.365,.752,.087,shadow);
    }
    for (let i=0;i<4;i++) {
        const u=m+(i-1.5)*span;
        box(u,lo+.22,.173,.44,.731,.17,stone);
        batch.cyl(...pt(u,lo+.438,.73),.079,hi-lo-.466,'#c47c66','paint',8,.88);
        box(u,hi-.058,.214,.132,.733,.218,light);
        box(u,hi+.291,.111,.6,.451,.653,colour);
    }
    box(m,e-.333,cut,.262,.411,.855,colour);
    for (const u of [.186,cut-.186]) {
        box(u,y-.451,.219,.826,.25,.463,stone);
        box(u,y-.192,.278,.225,.405,.653,light);
    }
    box(centre,y-.125,pub-.049,.16,.114,.185,stone);
    box(centre,shopTop-.036,pub-.017,.126,.338,.677,stone);
    box(centre,shopTop+.628,pub-.064,.087,.627,.102,light);
    for(let i=0;i<22;i++) box(cut+pub*(i+.5)/22,shopTop+.311,.093,.574,.626,.093,stone);
    for(let i=0;i<4;i++) {
        const u=cut+pub*(i+.5)/4;
        windowBay(u,shopTop+.172,y-.493,.827);
        windowBay(u,y+.329,e-.515,.793,true);
        if(i===0 || i===3) {
            balcony(u,y+.289,1.069,.791,.674);
            for(const s of [-1,1]) {
                box(u+s*.333,y+.108,.19,.264,.348,.662,light);
                box(u+s*.333,y-.092,.132,.16,.214,.413,stone);
            }
        } else panel(u,y+.078,.733,.199,.068,shadow);
    }
}

// No. 27. A chamfered bay projects beside the long seven-bay wall. The
// attic sits behind the cornice and below the inventory's roof height.
function gallery(f,colour,signs,wing) {
    const {w,e,yaw,pt,box,panel,cornice,windowBay,balcony} = f, split=shopTop+(e-shopTop)*.475;
    cornice(colour);
    box(w/2,3.774,w-.033,.976,.063,.118,'#413838');
    if (wing) {
        if (w<1) return;
        windowBay(w/2,shopTop+.213,split-.225,1.492);
        windowBay(w/2,split+.193,e-.585,1.384,true);
        for (const y of [shopTop+.12,split+.089]) balcony(w/2,y,1.897,.534,.632);
        return;
    }
    const [x,y,z]=pt(w/2,3.829,.18);
    signs.set('n10775973110',{x,y,z,yaw,w:4.03,h:.468,bg:'#373131',fg:'#ede0c5',border:false});
    balcony(w/2,shopTop+.118,w-.219,.751,.646);
    box(w/2,split,w-.053,.079,.093,.128,shadow);
    for(let i=0;i<7;i++) {
        const u=(i+.5)*w/7, width=1.029;
        windowBay(u,shopTop+.171,split-.315,width,false,'#513528',stone);
        windowBay(u,split+.241,e-.524,width,false,'#513528',light);
        box(u,split-.167,width+.207,.101,.158,.205,stone);
        for(const side of [-1,1]) {
            box(u+.55*side,split-.261,.112,.132,.151,.146,shadow);
            box(u+.58*side,e-.32,.127,.206,.186,.215,stone);
        }
        if(i%2) balcony(u,split+.195,1.276,.509,.581);
        // Solid cheeks run back into the hipped source roof.
        box(u,e+.699,1.249,1.471,-1.212,1.91,stone);
        box(u,e+1.445,1.39,.115,-1.149,1.91,'#605854');
        box(u,e+.664,.933,1.12,-.235,.062,'#3a4250');
        panel(u,e+.664,.045,1.12,-.196,'#593c32');
        panel(u,e+.918,.933,.047,-.184,'#593c32');
    }
}

export function prepareSmardan(ctx) {
    const batch = new GeoBatch(), fitted = new Set();
    // Position the existing OSM boards after the terrace and POI passes.
    const signs = new Map();
    for(const b of ctx.data.buildings) {
        const site=sites[b.id];
        if(!site || ctx.skipBuildings.has(b.id) || ctx.retiredSourceIds?.has(b.id) ||
            b.k!=='yes' || b.part || b.hasParts || b.holes?.length || b.h!=null || b.lv!=null ||
            b.minLv!=null || b.minH!=null || b.estimatedLevels!=null || b.roof || b.roofTags || b.roofH!=null || b.c || b.mat ||
            b.estimatedHeight!==site.h || b.estimatedRoof!=='hipped' || b.reviewedFloors!==site.floors ||
            b.inventoryPin!==site.pin || b.poly?.length!==site.ring.length ||
            !site.ring.every(([x,z],i)=>b.poly[i][0]===x && b.poly[i][1]===z)) continue;
        const colour=spotWallColour(b);
        if(site.draw!==screen && !colour) continue;
        if(site.draw===screen && (colour || b.shop || b.amenity || ctx.data.pois?.some(p =>
            (p.shop || p.amenity || p.tourism) && inPoly(p.x,p.z,b.poly)))) continue;
        const record=sourceRecord(b,0,ctx.ground);
        const facadeSigns = new Map();
        site.draw(wall(batch,b,site.edge||0,record),colour,facadeSigns);
        for(const [id, position] of facadeSigns) {
            const poi=ctx.data.pois?.find(p=>p.id===id);
            if(poi && inPoly(poi.x,poi.z,b.poly)) signs.set(id,position);
        }
        if(site.draw===gallery) for(const edge of [1,2,3]) gallery(wall(batch,b,edge,record),colour,signs,true);
        fitted.add(b.id);
    }
    if(fitted.size) {
        const group=batch.build('smardan-facades',{castShadow:false});
        group.userData.noFloor = true;
        group.userData.fronts = [...fitted];
        ctx.add(group);
    }
    return { fitted, finish(boards) {
        for (const board of boards) if (signs.has(board.source)) Object.assign(board,signs.get(board.source));
    } };
}
