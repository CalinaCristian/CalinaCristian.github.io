// The interwar CEC apartments between the Dâmbovița and Nicolae Tonitza.
// See research/splai-tonitza.md for the projections, sources and limits.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { bakeSurfaces, ringArea } from '../../building-parts.js';
import { GeoBatch } from '../kit.js';
import { COL, polyCollider } from '../osm.js';
import { sourceHeroMembers, sourceRecord } from '../source-buildings.js';
import { shopPane, shopPaneMaterial } from '../shop-pane.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { air, plaster, poianaFinish, windowBay } from './poiana-finish.js';

const outline='w1477365468';
const stone='#cbb593', ivory='#dfcfad', shadow='#756153', oak='#4e3a32', iron='#3b3635', slab='#aaa393';
// OSM way suffix, projected vertex count, twice the area in dm² and estimated top (m).
// Relative to the same street datum so adjoining roofs meet on a slope.
const sections=[
    [242,7,11441,27.7], [244,6,12376,27.7], [245,10,13026,23.7],
    [246,6,4966,27.7], [247,7,2357,23.7], [248,8,4430,23.7],
    [249,4,750,23.7], [250,4,3048,23.7], [251,7,6035,27.7],
    [252,8,9550,27.7], [253,4,1076,27.7], [254,6,3117,27.7],
    [255,20,23256,24.6], [256,4,7328,27.7], [257,5,4901,27.7],
    [258,6,7100,24.6], [259,5,6142,21.4], [261,3,2382,21.4],
    [262,6,2220,27.7], [263,5,2436,24.6], [264,8,10736,17.2],
    [265,8,10512,17.2], [266,9,30458,14], [267,8,5876,4.73],
];
const way=n=>'w657593'+n;
const reviewedIds=new Set([outline,...sections.map(([n])=>way(n))]);
const at=(ring,i,x,z)=>ring[i]?.[0]===x && ring[i][1]===z;

function unmeasured(b) {
    return b && !b.holes?.length && !b.layer && b.h==null && b.lv==null && b.minH==null &&
        b.minLv==null && !b.roof && b.roofH==null && !b.roofTags && !b.estimatedRoof &&
        b.estimatedHeight==null && b.estimatedLevels==null && !b.c && !b.mat && !b.rc;
}

function volumes(ctx) {
    const source=ctx.data.buildings, base=source.find(b=>b.id===outline);
    if(!unmeasured(base) || base.k!=='apartments' || !base.hasParts || base.addr!=='2J Splaiul Independenței' ||
        base.poly.length!==53 || Math.round(ringArea(base.poly)*200)!==186383)return;
    const members=sourceHeroMembers(source,new Set([outline]));
    if(members.size!==reviewedIds.size || [...members].some(id=>!reviewedIds.has(id) ||
        ctx.skipBuildings.has(id) || ctx.retiredSourceIds?.has(id)))return;
    const byId=new Map(source.filter(b=>members.has(b.id)).map(b=>[b.id,b]));
    const parts=[];
    for(const [i,count,area,h] of sections){
        const b=byId.get(way(i));
        if(!unmeasured(b) || b.k!=='part' || !b.part || b.poly.length!==count ||
            Math.round(Math.abs(ringArea(b.poly))*200)!==area)return;
        parts.push({i,ring:b.poly,minH:i===267?3.24:0,h,colour:spotWallColour(b),source:b.id});
    }
    // The union of the 24 part rings leaves 4.32 m² of the outline exposed
    // at two joins. Cap exactly those slivers using their shared vertices.
    const p=base.poly, ring=i=>byId.get(way(i)).poly;
    // Area alone does not detect a rotated start vertex or a reversed ring.
    // The street-facing windows and entrance must stay on the correct edges.
    if(!at(p,3,-148.3,141.2) || !at(p,4,-111.3,124.5) || !at(p,5,-109.7,127.7) ||
        !at(p,6,-107.7,131.9) || !at(p,25,-94.6,159) || !at(p,26,-94.8,161.6) ||
        !at(p,27,-95.1,168.1) || !at(p,28,-95.3,170.3) || !at(ring(245),2,-120.7,168.2) ||
        !at(ring(242),2,-101,167.4) || !at(ring(242),1,-95.1,168.1) ||
        !at(ring(244),0,-101,167.4) || !at(ring(244),1,-117.1,166.1) ||
        !at(ring(246),0,-120.8,165.8) || !at(ring(246),5,-117.1,166.1))return;
    const joins=[[p[37],ring(247)[2],p[38]], [ring(254)[3],ring(255)[18],ring(252)[4],ring(254)[4]]];
    for(const [i,j] of joins.entries())parts.push({i:i+1,ring:j,minH:0,h:i?27.7:23.7,source:outline});
    if(Math.abs(parts.reduce((sum,r)=>sum+Math.abs(ringArea(r.ring)),0)-ringArea(p))>.001)return;
    return {base,parts};
}

function shell(ctx,batch,parts,datum,bottom) {
    const surfaces=bakeSurfaces(parts);
    for(const [index,v] of parts.entries()){
        const s=surfaces[index], c=v.colour || (v.i===264||v.i===265?'#a09078':'#c1b299');
        const reversed=ringArea(v.ring)>0;
        for(const [j,bands] of s.walls.entries()){
            const a=v.ring[j],b=v.ring[(j+1)%v.ring.length];
            const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
            for(const {t0,t1,y0,y1} of bands){
                const f=streetWall(batch,at(reversed?t1:t0),at(reversed?t0:t1),datum);
                const y=y0<=.18?bottom-datum:y0;
                f.panel(f.span/2,y,f.span,y1-y,0,c);
            }
        }
        batch.flat(v.ring,datum+v.h,slab,'paint');
        if(v.minH)batch.prism(v.ring,datum+v.minH-.035,datum+v.minH,shadow,'paint',{bottom:true});
        ctx.colliders.push({...polyCollider(v.ring,v.minH?datum+v.minH-.035:bottom-30,datum+v.h),
            holes:[],source:v.source,sources:v.source===outline?[outline]:[outline,v.source]});
    }
}

// Four vertically fluted piers carry the cap above the five recessed bays.
function colonnade(f) {
    const start=2.0, pitch=3.49;
    for(let k=0;k<5;k++){
        const x=start+(k+.5)*pitch;
        for(let j=0;j<5;j++){
            const y=5.49+3*j;
            windowBay(f,x,y,2.08,1.53,.015,3,7*j+k,oak,[.06,.45,.09,.97,.12][(k+2*j)%5]);
            f.box(x,y+1.54,2.14,.09,.25,.253,shadow);
            if((j===0 && k<3)||(j===2 && k===1)||(j===3 && k===0))air(f,x-.54,y-.58,.01);
        }
        windowBay(f,x,21.49,2.72,1.03,.831,4,k,iron);
    }
    for(let k=1;k<=4;k++){
        const x=start+k*pitch;
        const [X,Z]=f.point(x,.34);
        f.batch.cyl(X,f.base+4.7,Z,.568,15.59,'#c2a683','paint',20);
        for(let j=-4;j<=4;j++){
            const a=j*.306, [u,v]=f.point(x+.56*Math.sin(a),.34+.56*Math.cos(a));
            f.batch.cyl(u,f.base+4.7,v,.059,15.56,ivory,'paint',6);
        }
        f.batch.cyl(X,f.base+20.24,Z,.636,.144,stone,'paint',20);
    }
    f.box(10.725,20.36,17.45,3.34,.816,.83,ivory);
    f.box(10.72,20.32,21.44,.148,.98,.99,stone);
    for(const [x,w] of [[1,2],[21.01,3.12]]){
        f.box(x,4.71,w,18.99,.861,.88,ivory);
        for(let j=0;j<30;j++)f.panel(x,5.05+j*.632,w,.022,.869,'#a38b70');
    }
    f.box(25.05,4.73,.73,18.95,.34,.35,stone);
    for(let j=0;j<6;j++){
        windowBay(f,23.63,5.49+j*3,1.87,1.49,.015,2,j+2,oak,.54);
        if(j===1 || j===4)air(f,23.38,4.895+j*3,.01);
    }
    f.box(12.7,23.7,25.48,.11,.9,1.04,'#83766a');
}

function riverShops(ctx,f,signs) {
    // The canopy sits above a walkable strip, supported on narrow steel posts.
    const layouts=[14,10,15,16,8,15,14], n=layouts.length, width=f.span/n;
    for(let i=0;i<n;i++){
        const mid=(i+.5)*width, w=width-.19;
        f.box(mid,.043,w,3.13,.083,.095,iron);
        const [x,z]=f.point(mid,.11);
        shopPane(ctx,f.batch,x,f.base+.22,z,f.yaw,w-.17,2.61,3,layouts[i]);
        for(let m=-1;m<=1;m++)f.box(mid+m*.91,.16,.052,2.78,.176,.10,'#52443b');
        f.box(mid,2.44,w,.079,.17,.103,oak);
        f.box(mid,-.066,w+.11,.25,.31,.345,stone);
        if(i===n-1)continue;
        const [X,Z]=f.point((i+1)*width,.715);
        const y=ctx.ground.heightAt(X,Z);
        f.batch.cyl(X,y-.04,Z,.058,f.base+3.27-y,'#ddd4bd','paint',8);
        ctx.circle(X,Z,.063,3.24);
    }
    // Anchor the two OSM tenants to their own windows. Clamp them to the
    // separate projecting and recessed sections of the existing canopy.
    for(const [id,x,w,d,bg,fg] of [
        ['n13781123301',4.9,4.82,2.286,iron,ivory],
        ['n6231288029',16.73,4.67,.968,'#e7e1cd','#40484e']]){
        const p=ctx.data.pois.find(p=>p.id===id);
        if(!p?.name)continue;
        const prev=signs.findIndex(s=>s.source===id);
        if(prev>=0)signs.splice(prev,1);
        const [X,Z]=f.point(x,d);
        signs.unshift({source:id,x:X,z:Z,y:f.base+3.972,yaw:f.yaw,w,h:1.14,text:p.name,bg,fg,border:false});
    }
}

// A vertical band of terracotta vent blocks distinguishes the stair gable
// from the apartments. No row of conventional windows across the blind wall.
function eastEnd(face) {
    const f=face(27,26);
    plaster(f,f.span/2,.08,f.span,26.26,.012,spotWallColour({id:way(242)}));
    for(let j=0;j<8;j++){
        const y=4.37+j*3.02;
        f.panel(3.62,y,1.46,.86,.032,'#552f26');
        for(let k=0;k<=8;k++)f.panel(2.91+k*.177,y,.036,.86,.042,'#9e5744');
        for(let k=0;k<=5;k++)f.panel(3.62,y+.165*k,1.46,.035,.049,'#aa624a');
    }
    for(let x of [.71,5.51])f.box(x,.02,.071,27.62,.109,.121,'#b9ad95');
    const back=face(26,25);
    windowBay(back,1.27,23.12,2.23,1.19,.015,3,17,iron);
    const wing=face(5,4);
    plaster(wing,wing.span/2,.13,wing.span,13.69,.012,'#d0a575');
    const end=face(6,5);
    end.box(.11,.39,.125,23.73,.17,.19,'#a98f71');
    // Windows facing the open parking yard, behind the taller river wing.
    for(const [i,n] of [[11,3],[12,2],[14,1],[20,2],[22,2]]){
        const w=face(i,i-1);
        if(w.span<1.8)continue;
        for(let j=0;j<6;j++)for(let k=0;k<n;k++){
            const x=w.span*(k+.5)/n;
            windowBay(w,x,3.94+j*3.08,Math.min(1.62,w.span/n-.51),1.33,.015,2,j+k,oak);
        }
    }
}

function tonitzaStreet(f) {
    const n=13, step=f.span/n;
    plaster(f,f.span/2,3.97,f.span,10.01,.018,spotWallColour({id:way(266)}));
    f.box(f.span/2,3.92,f.span,.16,.3,.321,stone);
    f.box(f.span/2,3.046,f.span,.82,.161,.18,'#bba183');
    f.box(f.span/2,13.78,f.span,.267,.61,.682,ivory);
    for(let i=0;i<n;i++){
        const x=(i+.5)*step;
        for(let k=0;k<3;k++){
            const y=4.62+k*3.25;
            windowBay(f,x,y,1.53,1.71,.033,2,3*i+k,oak,[.12,.48,.07,1.48,.05,.25][(k+5*i)%6]);
            if((k+2*i)%5===0)air(f,x-.47,y-.575,.028);
        }
        if(i>0){
            const a=x-step/2;
            f.box(a,4.08,.304,9.7,.49,.532,ivory);
            f.box(a,4.23,.108,9.28,.551,.078,stone);
            f.box(a,13.54,.49,.21,.6,.64,ivory);
        }
        // The Tonitza photograph shows closed display bays with louvres,
        // roll-down shutters and the paired metal entrance doors.
        f.box(x,-.02,step-.28,3.047,.088,.115,oak);
        if(i===6){
            for(const side of [-1,1]){
                const mid=x+side*.61;
                f.panel(mid,.12,1.16,2.79,.128,iron);
                for(let j=-2;j<=2;j++)f.box(mid+j*.205,.17,.026,2.71,.17,.052,'#9d8873');
                for(let j=0;j<5;j++)f.box(mid,.28+j*.593,1.12,.024,.194,.035,'#b8a583');
                f.box(x+side*.141,.94,.049,.47,.26,.098,ivory);
            }
            for(const side of [-1,1])f.box(x+side*1.342,-.035,.29,3.089,.212,.235,stone);
        }else{
            const d=i%3===1?.91:.58;
            f.panel(x,d,step-.45,2.78-d,.104,i%3?'#625854':'#48423f');
            for(let j=0;j<8;j++)f.panel(x,d+.1+.219*j,step-.48,.019,.119,'#373534');
            f.box(x,-.084,step-.18,d+.09,.164,.191,stone);
            f.box(x,d-.087,step-.16,.105,.259,.271,ivory);
        }
    }
}

// A separate single-storey shop directly across the parking entrance.
// Its two dark display windows are narrower than those of the apartments.
export function prepareSplaiShop(ctx) {
    if(ctx.data.id!=='buc-old-town')return;
    const b=ctx.data.buildings.find(b=>b.id===way(239));
    if(!unmeasured(b) || b.k!=='yes' || b.part || b.hasParts || b.poly.length!==4 ||
        ctx.skipBuildings.has(b.id) || ctx.retiredSourceIds?.has(b.id) || !spotWallColour(b))return;
    const p=b.poly;
    if(!at(p,0,-78.7,165.4) || !at(p,1,-79.2,172.6) || !at(p,2,-86.9,172) || !at(p,3,-86.5,164.9))return;
    ctx.skipBuildings.add(b.id);
    ctx.exclude.push(p);
    return ()=>{
        const {datum,bottom}=sourceRecord(b,0,ctx.ground);
        const batch=new GeoBatch(), colour=spotWallColour(b);
        batch.prism(p,bottom,datum+3.46,colour,'paint');
        batch.prism(p,datum+3.46,datum+4.15,'#342f33','paint');
        const front=Object.assign(streetWall(batch,p[2],p[1],datum,true),{batch});
        plaster(front,front.span/2,.63,front.span,2.82,.012,colour);
        front.box(front.span/2,-.35,front.span,.99,.07,.08,'#3e3736');
        for(const [x,w,layout] of [[2.41,1.98,16],[5.39,2.28,14]]){
            front.box(x,.88,w,1.46,.086,.091,'#201d21');
            const [u,v]=front.point(x,.11);
            shopPane(ctx,batch,u,datum+.978,v,front.yaw,w-.2,1.24,3,layout);
            front.box(x,.843,w+.05,.073,.18,.19,iron);
            front.box(x,2.02,w-.13,.062,.142,.12,iron);
        }
        air(front,3.83,.46,.023);
        const side=streetWall(batch,p[3],p[2],datum,true);
        side.box(5.58,-.12,1.18,2.61,.062,.067,iron);
        side.panel(5.58,.76,.97,1.56,.077,'#302926');
        side.box(5.99,.96,.05,.39,.13,.072,ivory);
        const shop=batch.build('splai-shop',{matOverrides:{
            finish:ctx.scene.getObjectByName('tonitza:finish')?.material ?? poianaFinish('splai-plaster'),
            'pp-shop':shopPaneMaterial(),
        }});
        shop.userData.source=b.id;
        ctx.add(shop);
        ctx.painter.poly(p,COL.building,'none');
        ctx.colliders.push({...polyCollider(p,bottom-30,datum+4.15),source:b.id,sources:[b.id]});
    };
}

// The mapped sidewalk is 5.3 m from the centre at the parking entrance.
// The default extra 2.6 m for parking would put a lane across that walk.
export function splaiFrontage({roadOpts,data}) {
    const west=data.ways.find(w=>w.id==='w665694970'), east=data.ways.find(w=>w.id==='w229477303');
    if(![west,east].every(w=>w?.k==='primary' && w.oneway==='yes' && w.lanes==='3' && w.width==null) ||
        !at(west.pts,0,-89.8,179) || !at(east.pts,east.pts.length-1,-89.8,179) ||
        !data.ways.some(w=>w.id==='w781295489' && w.k==='footway' && at(w.pts,4,-89.4,173.7)))return;
    const prior=roadOpts.width;
    roadOpts.width=w=>w===west || w===east ? 9.3 : prior?.(w);
    for(const w of [west,east])roadOpts.detailWays.add(w.id);
}

export function prepareTonitzaCec(ctx) {
    if(ctx.data.id!=='buc-old-town')return;
    const model=volumes(ctx);
    if(!model)return;
    const {base,parts}=model;
    const p=base.poly;
    ctx.skipBuildings.add(outline);
    ctx.exclude.push(p);
    return signs=>{
        const {datum,bottom}=sourceRecord(base,0,ctx.ground);
        const mass=new GeoBatch(), trim=new GeoBatch();
        shell(ctx,mass,parts,datum,bottom);
        const body=mass.build('tonitza-cec');
        body.userData={source:outline,parts:parts.map(v=>({source:v.source,top:v.h}))};
        ctx.add(body);
        ctx.painter.poly(p,COL.building,'none');
        const face=(a,b)=>Object.assign(streetWall(trim,p[a],p[b],datum,true),{batch:trim});
        // The canopy projects 0.8 m past the store wall at its western end.
        const shop=Object.assign(streetWall(trim,parts.find(v=>v.i===245).ring[2],p[28],datum,true),{batch:trim});
        colonnade(shop);
        // Set back above the cornice, following each of the three returns.
        for(const [id,a,b,n] of [[246,0,5,1],[244,1,0,5],[242,2,1,2]]){
            const ring=parts.find(v=>v.i===id).ring;
            const f=Object.assign(streetWall(trim,ring[a],ring[b],datum,true),{batch:trim});
            for(let k=0;k<n;k++)windowBay(f,f.span*(k+.5)/n,24.86,2.08,1.17,.015,3,k,iron);
        }
        riverShops(ctx,shop,signs);
        eastEnd(face);
        tonitzaStreet(face(4,3));
        const details=trim.build('tonitza-cec-detail',{castShadow:false,matOverrides:{
            finish:ctx.scene.getObjectByName('tonitza:finish')?.material ?? poianaFinish('cec-plaster'),
            'pp-shop':shopPaneMaterial(),
        }});
        details.userData.noFloor=true;
        ctx.add(details);
        const eye=new Vector3();
        ctx.onUpdate((dt,s)=>{
            s.camera.getWorldPosition(eye);
            details.visible=(eye.x+118)**2+(eye.z-147)**2<220**2;
        });
    };
}
