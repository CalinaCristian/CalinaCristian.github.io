// Pike Place · the public connection from MarketFront to the Ocean Pavilion.
// Geometry sources and estimated dimensions in research/pike-overlook27.md.
import { MeshStandardMaterial, DoubleSide } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture } from '../kit.js';
import { spotWallColour } from '../wall-review.js';
import { signAtlas } from './sea-common.js';

const cafeId = 'w1256939013', shadeId = 'w1256939000';
const cafePlan = [[-207.8,26.9],[-200.4,22.6],[-212.5,3.2],[-217.8,6.5]];
const shadePlan = [[-182.1,51.7],[-200.4,22.6],[-207.8,26.9],[-202.2,36.7],[-195,45.9],[-187.1,54.5]];
const matches = (a,b) => JSON.stringify(a)===JSON.stringify(b);
const at = ([x,z],y) => [x,y,z];
const lerp = (a,b,t=.5) => a.map((x,i)=>x+(b[i]-x)*t);
const length = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);
const concrete = '#c9c6bd', steel = '#72787a', silver = '#bcbdb9', white = '#ebe8de';

export function prepareOverlook(ctx) {
    const { areas, buildings, id } = ctx.data;
    const deck = areas?.find(a=>a.id==='w1256939020');
    if (id!=='pike-place' || ctx.data.origin?.elev!==36.8 || deck?.man_made!=='bridge' || deck.layer!=='1' || deck.poly?.length!==59) return;
    const coffee = buildings.find(b=>b.id===cafeId), shade = buildings.find(b=>b.id===shadeId);
    const eligible = (b,plan) => b && b.layer===2 && !b.part && b.lv==null && b.h==null &&
        !b.roof && !b.holes?.length && !ctx.skipBuildings.has(b.id) && matches(b.poly,plan);
    if (!eligible(coffee,cafePlan) || !eligible(shade,shadePlan) || shade.k!=='roof' ||
        coffee.k!=='yes' || coffee.amenity!=='cafe' || coffee.name!=='Boon Boona Coffee') return;
    // Check the shared garage edge, stair landings and aquarium roof join.
    const ocean = buildings.find(b=>b.id==='w1256939021'), p=deck.poly;
    if (ocean?.h!==10.9 || ocean.lv!==3 || ocean.poly?.length!==24 || ocean.roof || ocean.holes?.length || ctx.skipBuildings.has(ocean.id) || !matches([p[15],p[16],p[17]],[shade.poly[0],coffee.poly[1],coffee.poly[2]]) ||
        !matches(p.slice(41,44),[[-251.5,44.6],[-250.1,48.5],[-248.7,52.5]]) ||
        !matches([p[0],...p.slice(52).reverse()],ocean.poly.slice(6,14))) return;
    ctx.skipBuildings.add(cafeId);
    ctx.skipBuildings.add(shadeId);
    return { coffee, shade, p, ocean };
}

// Box helper in a local façade frame. Positive depth points outside.
function edge(a,b) {
    const L=length(a,b), dx=(b[0]-a[0])/L, dz=(b[1]-a[1])/L;
    const point = (s,t=0) => [a[0]+dx*s-dz*t,a[1]+dz*s+dx*t];
    const yaw = Math.atan2(-dz,dx);
    function box(batch,s,t,y,w,h,d,c,key='paint') {
        const [x,z]=point(s,t);
        batch.box(x,y,z,w,h,d,c,key,yaw);
    }
    return { L, point, yaw, box };
}

function railing(ctx,batch,a,b,h,k=h) {
    const L=length(a,b), n=Math.ceil(L/2), A=at(a,h), B=at(b,k);
    for (const y of [.32,1.09]) batch.rod(at(a,h+y),at(b,k+y),y>1?.046:.025,steel,'metal',4);
    for(let j=0;j<n;j++) {
        const u=lerp(A,B,j/n);
        batch.rod([u[0],u[1]-.06,u[2]],[u[0],u[1]+1.09,u[2]],.035,steel,'metal',4);
    }
    ctx.collider({wall:true,ax:a[0],az:a[1],bx:b[0],bz:b[1],nx:(a[1]-b[1])/L,nz:(b[0]-a[0])/L,
        y0a:h-.23,y0b:k-.23,y1a:h+1.09,y1b:k+1.09});
}

// OSM 1320933922 and 1320933923 continue beyond the extract. Use the
// actual two edges of the landing and split the tread run at OSM nodes.
function salish(ctx,batch,p,Y) {
    const centres=[p[42],[-263.68,52.19],[-267.48,53.22],[-276.25,56.44]];
    const pairs=[[p[41],p[43]], ...centres.slice(1).map(([x,z])=>[[x-1.19,z-3.87],[x+1.19,z+3.87]])];
    const base=ctx.ground.heightAt(...centres[3]), steps=Math.ceil((Y-base)/.155);
    const counts=[Math.round(steps*.54),Math.round(steps*.14)];
    counts.push(steps-counts[0]-counts[1]);
    let top=Y;
    for(let i=0;i<3;i++) {
        const [a,b]=pairs[i], [c,d]=pairs[i+1], count=counts[i];
        const bottom=top-count*(Y-base)/steps;
        for(let j=0;j<count;j++) {
            const u=j/count,v=(j+1)/count;
            const q=[lerp(a,c,u),lerp(b,d,u),lerp(b,d,v),lerp(a,c,v)];
            const y=top+(bottom-top)*v;
            batch.prism(q,y-.76,y,j%3?concrete:'#c3c0b7','concrete',{bottom:true});
            ctx.ground.addPoly(q,y,y-.75);
        }
        railing(ctx,batch,a,c,top,bottom);
        railing(ctx,batch,b,d,top,bottom);
        top=bottom;
    }
}

function cafe(ctx,batch,b,Y) {
    const [a,c,d,e]=b.poly, front=edge(e,a), end=edge(a,c);
    const charcoal=spotWallColour(b) ?? '#50565c', fascia='#bab8b1';
    batch.prism(b.poly,Y+2.82,Y+4.22,fascia,'paint',{bottom:true});
    batch.prism(b.poly,Y+4.22,Y+4.29,charcoal,'metal');
    ctx.poly(b.poly,{y0:Y,y1:Y+4.29});
    for (const w of [edge(c,d),edge(d,e)]) w.box(batch,w.L/2,-.08,Y,w.L,2.82,.16,fascia);
    for (const w of [front,end]) {
        const main = w===front, start=main?2.2:0, stop=main?w.L:w.L-1.28;
        const sill=main?stop-6.32:0;
        const strip=(l,r,y,h,t,depth,color,key='paint') => w.box(batch,(l+r)/2,t,Y+y,r-l,h,depth,color,key);
        if(main) {
            strip(0,start,0,2.82,-.07,.14,fascia);
            strip(start,sill,0,.96,-.07,.14,fascia);
            strip(start,sill,2.48,.34,-.055,.12,charcoal);
            for(let i=0;i<5;i++) strip(start,sill,2.51+i*.06,.023,.025,.04,silver,'metal');
        } else strip(stop,w.L,0,2.82,-.07,.14,fascia);
        batch.quad(at(w.point(start),Y+.04),at(w.point(stop),Y+.04),at(w.point(stop),Y+2.82),
            at(w.point(start),Y+2.82),'#638597','cafeGlass');
        for (const [l,r,y0,y1,n] of (main?[[start,sill,.96,2.48,10],[sill,stop,0,2.82,6]]:[[start,stop,0,2.82,6]])) {
            for (let i=0;i<=n;i++) strip(l+(r-l)*i/n-.034,l+(r-l)*i/n+.034,y0,y1-y0,.005,.105,silver,'metal');
            for(const y of [y0,y1-.065]) strip(l,r,y,.065,.008,.11,silver,'metal');
        }
        // Reveal the tiled joint lines, vent strip and separate door pull.
        for (const y of [2.85,3.31,3.77,4.2]) strip(0,w.L,y,.014,.005,.012,steel);
        for(let i=1;i<Math.round(w.L/1.52);i++) {
            const s=w.L*i/Math.round(w.L/1.52);
            strip(s,s+.012,2.87,1.32,.006,.012,steel);
        }
        if(main) strip(sill+.85,sill+.884,.85,.56,.1,.04,steel,'metal');
    }
    // Counter, shelves, equipment and timber columns behind the glass.
    const counter = (s,t,y,w,h,d,color) => front.box(batch,s,t,Y+y,w,h,d,color);
    counter(9,-1.14,0,12.1,.96,1.26,'#8b6744');
    counter(9,-1.14,.96,12.3,.065,1.36,'#c9bd9e');
    for (const s of [5.2,10.8,12.7]) {
        counter(s,-1.3,1.02,1.04,.58,.59,steel);
        counter(s,-1,1.15,.74,.31,.1,'#262a2e');
    }
    for(const s of [5,12,19.9]) {
        const [x,z]=front.point(s,-.84);
        batch.cyl(x,Y,z,.154,2.82,'#d69333','paint',9);
    }
    for (const s of [6,11.5,17.5]) {
        counter(s,-4.84,0,3.48,.95,.96,'#784530');
        counter(s,-4.84,.95,3.53,.09,1.03,white);
        counter(s,-4.84,2.48,3.18,.085,.12,'#ffdfaf');
    }
    for(const u of [.3,.75]) {
        const [x,z]=end.point(end.L*u,-.82);
        batch.cyl(x,Y,z,.06,.76,steel,'metal',6);
        batch.cyl(x,Y+.76,z,.48,.052,white,'paint',12);
    }
    const [x,z]=front.point(front.L-6.2,.046);
    const [sx,sz]=end.point(1.24,.063);
    batch.cyl(sx,Y+3.52,sz,.623,.082,'#242624','paint',22,1,Math.PI/2,end.yaw);
    batch.cyl(sx,Y+3.52,sz,.551,.098,'#e6a321','paint',22,1,Math.PI/2,end.yaw);
    // Relief silhouette on the south-facing roundel.
    const medallion=(u,v,r,t,color) => {
        const [x,z]=end.point(1.24+u,.113+t);
        batch.cyl(x,Y+3.52+v,z,r,.016,color,'paint',16,1,Math.PI/2,end.yaw);
    };
    const ink='#191817';
    medallion(0,.066,.38,.012,ink);
    medallion(.058,-.137,.278,.031,ink);
    medallion(.052,.006,.24,.051,'#e4a222');
    medallion(.066,-.164,.231,.07,'#e4a222');
    const mark = (pts,r=.011) => {
        const line=pts.map(([u,v])=>at(end.point(1.24+u,.204),Y+3.52+v));
        for(let i=1;i<line.length;i++) batch.rod(line[i-1],line[i],r,ink,'paint',4);
    };
    for (const s of [-.055,.182]) {
        mark([[s-.086,-.091],[s-.045,-.04],[s+.014,-.025],[s+.062,-.055],[s+.081,-.09]]);
        mark([[s-.069,-.116],[s-.025,-.078],[s+.018,-.079],[s+.062,-.125],[s-.069,-.116]],.009);
        medallion(s+.015,-.104,.029,.09,ink);
    }
    mark([[.103,-.064],[.133,-.23],[.084,-.22],[.069,-.245],[.038,-.225]]);
    mark([[.04,-.298],[.082,-.282],[.142,-.296],[.194,-.28]]);
    mark([[.08,-.339],[.145,-.339]],.008);
    ctx.add(signAtlas([{text:'BOON BOONA COFFEE',x,y:Y+3.68,z,w:6.73,h:.68,yaw:front.yaw,
        bg:fascia,fg:'#0d1925',depth:.025,font:q=>'900 '+q+'px Arial, sans-serif'}],
        {name:'boon-boona-coffee',ppm:134,glow:.08}));
}

function shade(ctx,batch,p,coffee,Y) {
    const [a,b,c,d,e,f]=p, L=length(a,b);
    // Glazed bays under a light perimeter. Keep the turn in the water edge.
    const left=[c,d,e,f], right=[b,lerp(b,a,.33),lerp(b,a,.67),a];
    for (let i=0;i<3;i++) {
        const A=left[i], B=left[i+1], C=right[i], D=right[i+1];
        for(const [s,t] of [[A,B],[C,D]]) {
            const E=edge(s,t);
            E.box(batch,E.L/2,0,Y+4.46,E.L+.035,.28,.28,white);
        }
        for (let j=0;j<7;j++) {
            const w=edge(lerp(A,B,j/7),lerp(C,D,j/7));
            w.box(batch,w.L/2,0,Y+4.46,w.L,.17,.085,silver,'metal');
        }
        for(const t of (i===0?[.48]:[.05,.54])) {
            const [x,z]=lerp(lerp(A,B,t),lerp(C,D,t),.09);
            batch.cyl(x,Y,z,.151,4.6,white,'paint',9);
            ctx.circle(x,z,.151,4.6,{y:Y,y0:Y,y1:Y+4.6});
        }
    }
    batch.prism(p,Y+4.62,Y+4.69,'#9ab7bd','cafeGlass',{bottom:true});
    // The steel and glass lid continues above the enclosed portion too.
    const end=coffee[3], back=coffee[2], front=edge(end,c);
    batch.prism(coffee,Y+4.62,Y+4.69,'#9ab7bd','cafeGlass',{bottom:true});
    front.box(batch,front.L/2,0,Y+4.46,front.L,.28,.28,white);
    for(let i=0;i<14;i++) {
        const w=edge(lerp(end,c,i/14),lerp(back,b,i/14));
        w.box(batch,w.L/2,0,Y+4.46,w.L,.17,.085,silver,'metal');
    }
    for (const [x,z] of coffee) batch.cyl(x,Y+4.28,z,.092,.31,white,'paint',6);
    const rear=edge(b,a);
    for(const s of [3,7.7,11,17,22,26,L-4]) {
        const [x,z]=rear.point(s,2.18);
        batch.cyl(x,Y,z,.088,.78,'#916044','paint',6);
        batch.cyl(x,Y+.78,z,.59,.061,'#cb8b49','paint',12);
        for (const dir of [-1,1]) {
            const [u,v]=rear.point(s+dir*.89,2.18);
            batch.cyl(u,Y,v,.064,.43,steel,'metal',6);
            batch.cyl(u,Y+.43,v,.28,.054,'#dc6e25','paint',8);
            rear.box(batch,s+dir*1.11,2.18,Y+.47,.064,.37,.45,'#c95c20');
        }
        ctx.box(x,z,1.17,.57,rear.yaw,{y0:Y,y1:Y+.86});
    }
}

// The as-built plan shows planting ribbons either side of the span. Stay
// inside the deck edge and keep the OSM paths through the middle clear.
function garden(ctx,batch,p,Y,start,end) {
    const row=p.slice(start,end+1);
    const inner=row.map(([x,z],i)=>{
        const a=row[Math.max(i-1,0)], b=row[Math.min(i+1,row.length-1)];
        const scale=(i===0 || i===row.length-1 ? .39 : 1.94)/length(a,b);
        return [x+scale*(b[1]-a[1]),z-scale*(b[0]-a[0])];
    });
    const bed=[...row,...inner.slice().reverse()];
    batch.prism(bed,Y,Y+.44,concrete);
    ctx.poly(bed,{y0:Y,y1:Y+.58});
    let j=0;
    for(let i=0;i<row.length-1;i++) {
        const a=lerp(row[i],inner[i]), b=lerp(row[i+1],inner[i+1]);
        const n=Math.ceil(length(a,b)/1.44);
        for(let u=0;u<n;u++,j++) {
            const [x,z]=lerp(a,b,(u+.5)/n);
            batch.sphere(x,Y+.48,z,.91,.39+.16*Math.sin(j),.95,
                ['#6f7a41','#485833','#7d843f','#526739'][j%4],'paint',5,3);
            if(j%7===2) {
                batch.cyl(x,Y+.4,z,.076,2.64,'#655646','paint',6);
                batch.sphere(x,Y+3.15,z,1.14,1.85,1.2,j%2?'#739049':'#6a8039','paint',7,5);
                batch.sphere(x+.36,Y+2.74,z-.4,.95,1.04,.89,'#587037','paint',6,4);
            }
        }
    }
}

// One small repeating map for the saw cuts and colour breaks in the plaza.
// World-metre UVs come from the cap, shared by every rendered triangle.
function plaza() {
    const map=canvas(512,512), paint=map.getContext('2d');
    paint.fillStyle='#918e86';
    paint.fillRect(0,0,512,512);
    for(let j=0;j<4;j++) for(let i=0;i<4;i++) {
        paint.fillStyle=['#e3dfd7','#e6e2da','#dedbd3','#e3e1d9','#dbd8d1'][(i*7+j*3+i*j)%5];
        paint.fillRect(i*128,j*128,127,127);
    }
    const tile=canvasTexture(map,{repeat:true});
    tile.repeat.set(.16,.16);
    tile.rotation=.56;
    return new MeshStandardMaterial({map:tile,roughness:.94});
}

export function buildOverlook(ctx,plan,openGarage=false) {
    const {coffee,shade:roof,p,ocean}=plan, batch=new GeoBatch();
    const Y=ctx.extras.buildings.sourceMembers.find(m=>m.source===ocean.id)?.top ?? -20.05;
    batch.prism(p,Y-.72,Y,concrete,'concrete',{bottom:true,noTop:true});
    batch.flat(p,Y,white,'plaza');
    garden(ctx,batch,p,Y,0,12);
    garden(ctx,batch,p,Y,26,40);
    ctx.ground.addPoly(p,Y,Y-.72);
    for(const [x,z] of [[-245,-30],[-224,-14],[-225,-7],[-214,12],[-208,25],[-201,35],[-191,48],[-233,44],[-245,49]]) {
        const base=ctx.ground.heightAt(x,z)-.6;
        batch.cyl(x,base,z,.81,Y-base-.7,'#b9b8ae','concrete',10);
        ctx.circle(x,z,.81,Y-base-.73,{y:base,y0:base,y1:Y-.73});
    }
    // The aquarium roof abuts the deck. Leave its entrance and the upper
    // stair landing open. Nothing at deck level obstructs Alaskan Way below.
    for(let i=0;i<52;i++) if(i!==41 && i!==42 && i!==15 && i!==16 && !(openGarage && (i===13 || i===14)))
        railing(ctx,batch,p[i],p[i+1],Y);

    // The signed Ocean Pavilion roof already exists. Give it a walk surface
    // and outer balustrade so stepping off the bridge never drops to grade.
    const plazaEdge=ocean.poly.slice(13).concat(ocean.poly.slice(0,7));
    ctx.ground.addPoly(ocean.poly,Y,Y-.12);
    batch.flat(ocean.poly,Y+.014,white,'plaza');
    for(let i=0;i<plazaEdge.length-1;i++)
        railing(ctx,batch,plazaEdge[i],plazaEdge[i+1],Y);
    garden(ctx,batch,plazaEdge,Y,0,10);
    garden(ctx,batch,plazaEdge,Y,13,17);
    salish(ctx,batch,p,Y);
    cafe(ctx,batch,coffee,Y);
    shade(ctx,batch,roof.poly,coffee.poly,Y);
    const glass=new MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.235,depthWrite:false,
        roughness:.18,metalness:.14,side:DoubleSide});
    ctx.add(batch.build('overlook-walk',{matOverrides:{cafeGlass:glass,plaza:plaza()}}));
}
