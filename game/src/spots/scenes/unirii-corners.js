// The two open roof galleries framing Strada Nicolae Tonitza.
// Use addresses throughout. Some sources reverse the names of the palaces.
// See research/unirii-corners.md for photographs and approximations.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { streetWall } from '../street-wall.js';
import { shopPane, shopPaneMaterial, shopSlot } from '../shop-pane.js';
import { spotWallColour } from '../wall-review.js';
import { at, face, plaster, poianaFinish } from './poiana-finish.js';

const splai='w657593275', victoriei='w1456412455';
const stone='#d4c5ad', light='#ebdec7', recess='#695d53', iron='#332f2c', bronze='#624937';
const profiles=[
    [splai,22,8,64,[[0,-122,168.9],[18,-170,166.5],[25,-176.8,155.7],[26,-175.5,152.3],[37,-148.3,141.2]]],
    [victoriei,23,9,80,[[20,-173,142.2],[28,-180.6,145.4],[37,-202,132.2],[54,-210.7,115.3],[70,-199.8,90.9]]],
];

// Include the two mapped walks (w737802921 and w781295489) in the fine
// patch. The apron removes whole cells by their centres, so both dimensions
// and the pad must be exact multiples of the outer step. Previously the
// 312 m crop left a 3.26 m void at each end of the north-south axis.
export function cornerTerrain(box) {
    const outerStep=16;
    const x0=box.x1-outerStep*Math.ceil((box.x1-Math.min(box.x0,-216))/outerStep);
    const z1=box.z0+outerStep*Math.ceil((Math.max(box.z1,175)-box.z0)/outerStep);
    return { inner:{...box,x0,z1}, outerStep, outerPad:704 };
}

export function prepareUniriiCorners(ctx) {
    if(ctx.data.id!=='buc-old-town')return;
    const rows=[];
    for(const [id,h,floors,n,anchors] of profiles) {
        const b=ctx.data.buildings.find(b=>b.id===id);
        if(!b || ctx.skipBuildings.has(id) || b.k!=='yes' || b.h!=null || b.lv!=null ||
            b.c || b.mat || b.part || b.roof || b.roofTags || b.roofH!=null || b.minH!=null || b.minLv!=null ||
            b.estimatedHeight!==h || b.reviewedFloors!==floors || b.estimatedRoof!=='hipped' ||
            b.poly.length!==n || anchors.some(([i,x,z])=>b.poly[i][0]!==x||b.poly[i][1]!==z))continue;
        if(id===splai) {
            const drum=ctx.data.buildings.find(p=>p.id==='w657593282');
            if(!b.hasParts || !drum?.part || drum.h!=null || drum.lv!=null || drum.poly.length!==22 ||
                drum.poly[0][0]!==-169.2 || drum.poly[0][1]!==154.2)continue;
        } else if(b.hasParts)continue;
        rows.push(b);
    }
    if(!rows.length)return;
    const ids=rows.map(b=>b.id);
    return { ids, finish(signs) {
        const batch=new GeoBatch();
        for(const b of rows) {
            const {datum,bottom,profile}=sourceRecord(b,0,ctx.ground);
            const edge=(i,j)=>{
                const a=b.poly[i],z=b.poly[j],dx=z[0]-a[0],dz=z[1]-a[1],length=Math.hypot(dx,dz);
                // Fit each window across its complete curved bay. Some
                // intermediate nodes stand 34 cm in front of the chord.
                let depth=0;
                for(let k=j+1;k<i;k++)depth=Math.max(depth,((b.poly[k][1]-a[1])*dx-(b.poly[k][0]-a[0])*dz)/length);
                const project=([x,y])=>[x-depth*dz/length,y+depth*dx/length];
                return Object.assign(streetWall(batch,project(a),project(z),datum,true),
                    {batch,ctx,signs,colour:spotWallColour(b),bottom:bottom-datum,eaves:profile.eavesM,
                        top:profile.totalM,ochre:b.id===splai,seed:i,depth});
            };
            // The two public walks run right up to the buildings. Fill the
            // strip between the walk and plinth without adding a second mesh.
            const footway=ctx.data.ways.find(w=>w.id===(b.id===splai?'w781295489':'w737802921'));
            if(footway && footway.footway==='sidewalk'){
                const steps=b.id===splai ? footway.pts.slice(0,4) : footway.pts;
                const front=b.id===splai ? b.poly.slice(16,27) : b.poly.slice(28,52);
                ctx.painter.poly([...steps,...front],b.id===splai?'#767373':'#968f88',b.id===splai?'asphalt':'cobble');
            }
            if(b.id===splai)quay(edge);
            else avenue(edge);
        }
        const group=batch.build('unirii-corners',{castShadow:false,matOverrides:{
            finish:ctx.scene.getObjectByName('elisabeta-south:finish')?.material ?? poianaFinish('unirii-masonry'),
            'pp-shop':shopPaneMaterial(),
        }});
        group.userData.ids=ids;
        group.userData.noFloor=true;
        ctx.add(group);
        const eye=new Vector3();
        ctx.onUpdate((dt,s)=>{
            s.camera.getWorldPosition(eye);
            group.visible=(eye.x+182)**2+(eye.z-142)**2<230**2;
        });
    }};
}

// A thin cut-stone course, an arched reveal and the articulation below
// the cornice. Distances are local to each surveyed street edge.
function course(f,y,h,d,c) {
    const L=f.span+.013, a=(v,q)=>at(f,-.005,v,q), b=(v,q)=>at(f,L,v,q);
    f.panel(f.span/2,y,L,h,d,c);
    f.quad(a(y,.041),b(y,.041),b(y,d),a(y,d),recess);
    f.quad(a(y+h,d),b(y+h,d),b(y+h,.041),a(y+h,.041),light);
}

function arch(f,x,y,w,r,d,c,fill) {
    const p=(i,t,z)=>at(f,x+(w/2+t)*Math.cos(i*Math.PI/7),y+(r+t)*Math.sin(i*Math.PI/7),z);
    for(let i=0;i<7;i++) {
        f.quad(p(i,0,d),p(i,.12,d),p(i+1,.12,d),p(i+1,0,d),c);
        f.quad(p(i,0,d-.12),p(i,0,d),p(i+1,0,d),p(i+1,0,d-.12),recess);
        if(fill) {
            const base=k=>at(f,x+w/2*Math.cos(k*Math.PI/10),y-.008,d-.116);
            f.quad(base(i+1),base(i),p(i,0,d-.116),p(i+1,0,d-.116),fill);
        }
    }
    f.box(x,y+r-.03,.21,.227,d+.072,.22,light);
}

function column(f,x,y,h,d,r) {
    const [X,Z]=f.point(x,d);
    f.batch.cyl(X,f.base+y,Z,r,h,stone,'paint',7,.88);
    f.box(x,y-.012,r*2.64,.204,d+r*1.31,r*2.62,light);
    f.box(x,y+h-.21,r*2.85,.237,d+r*1.42,r*2.84,light);
}

function rail(f,x,y,w,masonry) {
    const c=masonry?stone:iron, d=masonry?.74:.62;
    f.box(x,y-.118,w,.147,d,d+.015,recess);
    f.box(x,y-.052,w+.046,.108,d+.037,.13,light);
    f.box(x,y+.586,w,.074,d,.091,c);
    const n=Math.ceil(w/(masonry?.247:.182));
    for(let i=0;i<=n;i++)f.panel(x+(i/n-.5)*(w-.064),y+.043,masonry?.096:.032,.559,d-.036,c);
    for(const s of [-1,1]) {
        const u=x+s*(w-.05)/2;
        f.quad(at(f,u,y+.586,.118),at(f,u,y+.586,d-.09),at(f,u,y+.66,d-.09),at(f,u,y+.66,.118),c);
    }
}

function opening(f,x,y,w,h,seed,arched=false) {
    // The shared material has a separate emissive mask for the windows.
    const u=[1,2,5,3,0,5,4,2,0][seed%9]*128+7;
    f.panel(x,y,w,h,.15,seed%5===1?stone:bronze);
    face(f,x,y+.063,w-.136,h-.132,.163,'#f8f6ef',u,564,u+114,814);
    f.panel(x,y+.043,.057,h-.087,.183,bronze);
    f.panel(x,y+h*.73,w-.033,.077,.187,bronze);
    if(arched || seed%3===0)f.panel(x,y-.07,w+.235,.082,.201,stone);
    if(arched)arch(f,x,y+h,w+.12,.31,.314,stone,iron);
    else if(seed%6===2)face(f,x,y+h*.44,w-.041,h*.56,.205,'#e0d3c8',782,851,1015,1018);
}

function shop(f,x,width,id,tone=iron) {
    const poi=id && f.ctx.data.pois.find(p=>p.id===id && (p.shop || p.amenity));
    const [X,Z]=f.point(x,.216);
    const floor=f.ctx.ground.heightAt(...f.point(x,.38))-f.base+.108;
    const slot=poi?shopSlot([poi],X,Z):9;
    f.box(x,floor-.166,width,.178,.325,.34,recess);
    f.panel(x,floor,width,3.21-floor,.176,tone);
    const n=Math.max(1,Math.round(width/2.67)), bay=(width-.205)/n;
    for(let j=0;j<n;j++){
        const v=x+bay*(j-(n-1)/2),[a,b]=f.point(v,.213);
        shopPane(f.ctx,f.batch,a,f.base+floor,b,f.yaw,bay-.123,2.54-floor,slot);
        f.panel(v,2.562,bay-.124,.144,.221,'#524f48');
        f.box(v+bay*.27,floor+.83,.04,.414,.316,.13,stone);
    }
    if(!poi?.name)return;
    (f.ctx.extras.fittedShopIds ??= new Set()).add(id);
    const i=f.signs.findIndex(s=>s.source===id);
    if(i>=0)f.signs.splice(i,1);
    f.signs.unshift({source:id,x:X,z:Z,y:f.base+2.977,yaw:f.yaw,w:width-.136,h:.467,
        bg:tone,fg:'#f8ecdc',border:false,text:poi.name});
}

// Continue the stone attic screen above the hip's spring line. The
// original roof stays behind it, including the part boundaries at 2K.
function wall(f) {
    const w=f.span, top=f.top-1.32;
    if(f.depth>.01)f.box(w/2,f.bottom,w+.012,f.eaves-f.bottom,.073,f.depth+.116,f.colour);
    f.box(w/2,f.eaves-.08,w+.021,top-f.eaves+.071,.084,Math.min(.77,w*.353),f.colour);
    plaster(f,w/2,f.bottom,w,top-f.bottom,.094);
    f.panel(w/2,f.bottom,w,3.34-f.bottom,.116,recess);
    if(w>1.735){
        f.panel(w/2,3.43,w,.081,.144,light);
        f.panel(w/2,13.15,w,.111,.132,recess);
    }
    if(w<1.735)return;
    course(f,3.254,.159,.317,stone);
    course(f,5.449,.24,.451,stone);
    course(f,13.392,.209,.411,stone);
    course(f,top-.239,.261,.49,stone);
    f.panel(w/2,5.29,w,.129,.137,recess);
    for(let j=1;j<=4;j++)f.panel(w/2,3.32+j*.414,w,.025,.118,recess);
}

// P+Mz, three tall rows, the paired upper loggia and the smaller attic
// windows below the gallery. The short projecting bays carry arched heads.
function front(f,count,accent=false) {
    wall(f);
    const step=f.span/count, top=f.top-1.32, h=(top-15.77)/2;
    for(let i=0;i<count;i++){
        const x=(i+.5)*step, s=f.seed+i, w=Math.min(1.51,step*.622);
        opening(f,x,3.735,w*.936,1.28,s);
        for(let j=0;j<3;j++) {
            const y=6.045+j*2.56;
            opening(f,x,y,w,1.958,s+j+2,j===2&&accent);
            if(j===2&&accent)rail(f,x,y,Math.min(step-.17,w+.21),false);
            if(j===0)f.panel(x,y+2.249,w*.8,.087,.165,stone);
        }
        for(let j=0;j<2;j++)opening(f,x,13.847+j*h,w,h-.689,s+j+3);
        opening(f,x,top-1.643,w*.827,1.029,s+6);
        if(accent){
            // Cast swags below the second window, with fluted stone piers
            // either side of the upper storeys.
            for(let k=0;k<5;k++){
                const p=(i,h)=>at(f,x+w*(i/5-.5),8.502-.24*Math.sin(i*Math.PI/5)+h,.255);
                f.quad(p(k,-.093),p(k+1,-.093),p(k+1,0),p(k,0),stone);
            }
            f.box(i*step+.073,5.72,.166,7.642,.234,.261,stone);
            if(i===count-1)f.box(f.span-.094,5.72,.166,7.642,.234,.261,stone);
            rail(f,x,13.723,Math.min(step-.08,w+.521),true);
            column(f,i*step+.074,13.61,top-15.72,.325,.179);
            if(i===count-1)column(f,f.span-.074,13.61,top-15.72,.325,.179);
        }else if(i===0 || i===count-1) {
            f.box(i===0?.133:f.span-.133,5.695,.26,7.69,.241,.263,stone);
        }
    }
    if(accent) {
        for(let k=0;k<count;k++)f.box((k+.5)*step,5.037,.253,.521,.349,.389,stone);
        course(f,top-2.141,.244,.644,light);
    }else if(count>1)rail(f,f.span/2,5.704,f.span-.235,true);
}

// A moulded lunette above the corner and above the rounded returns.
function pediment(f,x,w,y,r) {
    arch(f,x,y,w,r,.526,light,stone);
    f.box(x,y-.111,w+.237,.184,.612,.664,recess);
    const ww=Math.min(w*.353,1.692);
    f.panel(x,y+.067,ww+.149,r*.642,.435,recess);
    f.panel(x,y+.116,ww,r*.557,.447,'#536378');
    for(const side of [-1,1])f.panel(x+side*ww/6,y+.095,.076,r*.594,.461,bronze);
    for(const side of [-1,1])for(let i=0;i<3;i++) {
        const u=x+side*w*(.254+i*.067);
        f.panel(u,y+.213,w*.048,r*(.48-i*.108),.431,i%2?light:recess);
    }
}

function entrance(f) {
    const x=f.span/2;
    const floor=f.ctx.ground.heightAt(...f.point(x,.51))-f.base;
    f.box(x,f.bottom,2.53,3.25-f.bottom,.233,.252,iron);
    f.box(x,floor-.25,2.76,.333,.563,.74,recess);
    f.box(x,floor+.08,2.726,.107,.527,.582,stone);
    for(const side of [-1,1]){
        const u=x+side*2.862;
        f.panel(u,f.bottom,3.184,3.25-f.bottom,.173,stone);
        face(f,u,floor+.163,2.874,1.159,.187,'#dfd4cd',side<0?335:681,393,side<0?689:1014,541);
        face(f,u,1.418,.794,1.285,.198,'#ffffff',775,728,1016,822);
        f.panel(u,2.799,1.115,.086,.233,light);
        f.box(x+side*.989,floor,.532,.164-floor,.571,.611,stone);
    }
    face(f,x,1.93,1.45,.781,.26,'#fffffa',782,722,1012,824);
    for(const side of [-1,1]){
        f.panel(x+side*.372,.081,.693,1.774,.261,bronze);
        f.panel(x+side*.374,.42,.52,1.354,.293,iron);
        f.box(x+side*.142,.834,.039,.391,.34,.092,stone);
        // Simplified paired stone supports beneath the lintel.
        const [X,Z]=f.point(x+side*.989,.314);
        f.batch.cyl(X,f.base+.074,Z,.245,1.616,stone,'paint',7,.55);
        f.batch.cyl(X,f.base+1.681,Z,.16,.541,light,'paint',7,1.35);
        f.batch.sphere(X,f.base+2.406,Z,.16,.228,.171,stone,'paint',7,4);
        for(const dx of [-1,1])f.batch.rod([X,f.base+2.14,Z],at(f,x+side*.989+dx*.244,2.747,.374),.073,stone,'paint',5);
    }
    f.box(x,2.741,2.969,.522,.54,.571,stone);
    f.panel(x,2.795,1.428,.341,.554,recess);
    for(const s of [-1,1])f.batch.sphere(...at(f,x+s*1.161,2.994,.555),.207,.199,.122,light,'paint',6,4);
    f.box(x,3.208,3.128,.153,.644,.711,light);
}

// Open circular colonnade over the OSM drum (w657593282).
function rotunda(f) {
    const x=-169.2,z=159.2,y=f.base+f.top-.251,b=f.batch;
    b.cyl(x,y-2.294,z,4.216,2.417,stone,'paint',28);
    b.cyl(x,y,z,4.454,.296,light,'paint',28);
    for(let i=0;i<16;i++){
        const a=Math.PI*i/8,X=x+3.923*Math.sin(a),Z=z+3.923*Math.cos(a);
        b.cyl(X,y+.24,Z,.212,3.485,stone,'paint',7,.892);
        b.cyl(X,y+3.443,Z,.298,.281,light,'paint',7);
    }
    // Leave clear air between the columns and in the middle of the ring.
    const point=(i,r,h)=>[x+r*Math.sin(Math.PI*i/16),y+h,z+r*Math.cos(Math.PI*i/16)];
    const section=[[3.55,3.64],[4.36,3.64],[4.36,4.05],[4.49,4.05],[4.49,4.24],[3.55,4.24]];
    for(let i=0;i<32;i++)for(let j=0;j<section.length;j++){
        const u=section[j],v=section[(j+1)%section.length];
        b.quad(point(i,...u),point(i+1,...u),point(i+1,...v),point(i,...v),j===3?light:stone,'paint');
    }
}

function quay(edge) {
    // The broad, triple-bay entrance faces the square under the round
    // colonnade. The narrow, single-window returns face the two streets.
    const f=edge(22,20);
    front(f,3,true);
    entrance(f);
    pediment(f,f.span/2,f.span-.13,f.top-3.198,1.691);
    rotunda(f);
    for(const [i,j,n,tenant] of [
        [3,2,2,'n6508725285'],[5,4,1],[7,6,4],[9,8,1],[11,10,4,'n7622689042'],
        [13,12,1],[16,14,2],[18,17,1],[26,25,1],[29,28,2],
        [31,30,1],[33,32,4,'n7613023115'],[35,34,1],[37,36,2],
    ]){
        const side=edge(i,j);
        front(side,n,n===1);
        if(n===1)pediment(side,side.span/2,side.span-.246,side.top-1.401,.887);
        if(i===11){
            shop(side,side.span*.241,side.span*.427,tenant,'#5b4a43');
            shop(side,side.span*.728,side.span*.457);
        }else if(i===26){
            // Shutters below the former print sign, on the Tonitza return.
            const x=side.span/2;
            face(side,x,.047,side.span-.16,2.707,.161,'#dac9b2',783,851,1012,1012);
            face(side,x,.061,side.span-.164,1.483,.175,'#ebe4dc',115,389,511,539);
            side.box(x,2.697,side.span,.408,.292,.316,stone);
        }else {
            shop(side,side.span/2,side.span-.36,tenant,i===33?'#493531':iron);
            if(i===18){
                side.box(side.span/2,2.774,3.421,.274,.811,.861,'#773633');
                side.panel(side.span/2,2.67,3.41,.155,.818,'#932f29');
            }
        }
    }
    for(const i of [1,2,4,6,8,10,12,14,17,19,20,23,24,25,27,28,30,32,34,36]){
        const cheek=edge(i,i-1);
        wall(cheek);
        if(i===24||i===20)for(const y of [7.1,10.2,13.2])cheek.panel(cheek.span/2,y,.123,.413,.184,iron);
    }
}

// Seven open spans with an arched pavilion at either end. In contrast to
// the round gallery across Tonitza this one follows the square's frontage.
function gallery(f) {
    const y=f.top-.146;
    f.box(f.span/2,y-2.331,f.span+5,2.471,-.832,2.48,stone);
    for(let k=0;k<7;k++){
        const x=(k+.5)*f.span/7;
        f.panel(x,y-.85,1.63,.512,-.802,recess);
        f.panel(x,y-.752,1.463,.341,-.771,stone);
    }
    f.box(f.span/2,y,f.span+5.256,.264,-.694,2.824,light);
    for(let k=0;k<=7;k++)column(f,k*f.span/7,y+.21,3.129,-1.313,.204);
    for(const side of [-1,1]){
        const x=side<0?-1.288:f.span+1.288;
        for(const s of [-1,1]) f.box(x+s*.943,y+.194,.607,3.285,-.893,2.427,stone);
        f.box(x,y+2.604,2.498,.926,-.92,2.368,stone);
        arch(f,x,y+2.585,1.36,.55,-.632,light,iron);
        f.box(x,y+3.418,2.644,.259,-.651,2.79,light);
    }
    f.box(f.span/2,y+3.294,f.span+.124,.274,-.826,1.015,stone);
    f.box(f.span/2,y+3.545,f.span+.236,.112,-.72,1.27,light);
}

function avenue(edge) {
    for(const [i,j,n,tenant] of [
        [21,20,1],[25,24,1],[27,25,1],[29,27,1],[31,29,1],[33,32,1],
        [35,34,1],[37,36,6],[39,38,1,'n2451030617'],[41,40,1],
        [44,42,1],[46,44,1],[52,51,1],[54,53,1],[56,55,4],[58,57,1],[61,59,1],
        [63,62,1],[66,64,1],[68,66,1,'n7613023118'],[70,68,1],[72,71,1],
    ]) {
        const f=edge(i,j);
        front(f,n,n===1&&f.span>2.34);
        shop(f,f.span/2,f.span-.258,tenant,tenant?'#3b474b':iron);
        if(i===37)gallery(f);
        if(i===29||i===44||i===68)pediment(f,f.span/2,3.317,f.top-1.327,1.058);
    }
    for(const i of [22,23,24,32,34,36,38,40,42,47,48,49,50,51,53,55,57,59,62,64,71,73,74])wall(edge(i,i-1));
}
