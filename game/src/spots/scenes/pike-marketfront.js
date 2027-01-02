// Pike Place MarketFront. This is the open stair cut in a parking structure,
// not a new room. See research/pike-marketfront30.md for the elevations.
import { MeshStandardMaterial, DoubleSide } from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { signAtlas } from './sea-common.js';

// The last column is an exact check on the scene's local OSM rings.
// All emitted outlines use the current source, never these copies.
const plans=[
    ['w184870424',4.3,1,null,'concrete',[[-256.4,-105.4],[-259.1,-102.4],[-265.5,-95.2],[-276.7,-82.8],[-272.6,-78.4],[-244.9,-49],[-230.9,-34.2],[-221.8,-20.3],[-223.4,-19.3],[-225,-18.2],[-221.7,-12.9],[-219.5,-9.2],[-218.9,-8.2],[-204.4,-17.3],[-195.3,-22.8],[-174.1,-35.8],[-198.6,-56.5],[-202.2,-59.6],[-203.2,-60.4],[-206.8,-63.5],[-214.4,-69.9],[-219,-73.8],[-220.8,-75.3],[-244.4,-95.3],[-249.6,-99.8],[-254.1,-103.4]]],
    ['w495805538',7.6,2,null,'glass',[[-252.4,-96.7],[-249.6,-99.8],[-244.4,-95.3],[-220.8,-75.3],[-219,-73.8],[-214.4,-69.9],[-206.8,-63.5],[-203.2,-60.4],[-202.2,-59.6],[-204.6,-56.8],[-206.8,-54.2],[-210.7,-49.6],[-216.2,-54.1],[-214,-56.8],[-213.1,-57.8],[-221.4,-63.9],[-222.2,-62.7],[-228.8,-55.1],[-230.8,-52.7],[-233.1,-54.6],[-234.3,-53.2],[-259.4,-74.4],[-260.9,-74.5],[-262.5,-74.6],[-269.2,-81.9],[-270.3,-80.7],[-272.6,-78.4],[-276.7,-82.8],[-265.5,-95.2],[-259.1,-102.4],[-255.6,-99.5]]],
    ['w495805540',14.2,4,3,'concrete',[[-208.7,-44.6],[-195.3,-22.8],[-174.1,-35.8],[-198.6,-56.5],[-202.2,-59.6],[-206.8,-54.2],[-210.7,-49.6],[-207.1,-46.5]]],
    ['w495805541',17.5,5,4,'concrete',[[-198.6,-56.5],[-203.1,-51.2],[-206.8,-54.2],[-202.2,-59.6]]],
    ['w495805546',4.3,1,null,null,[[-228.8,-55.1],[-222.2,-62.7],[-221.4,-63.9],[-213.1,-57.8],[-214,-56.8],[-216.2,-54.1],[-220.2,-49.5],[-221.7,-50.5]]],
    ['w495805547',10.9,3,2,'glass',[[-220.8,-75.3],[-227.2,-68],[-257.7,-89.6],[-265.5,-95.2],[-259.1,-102.4],[-255.6,-99.5],[-252.4,-96.7],[-247.1,-92.1],[-244.4,-95.3]]],
    ['w495805548',10.9,3,null,'concrete',[[-204.4,-17.3],[-195.3,-22.8],[-174.1,-35.8],[-198.6,-56.5],[-202.2,-59.6],[-204.6,-56.8],[-206.8,-54.2],[-210.7,-49.6],[-218.6,-40.3]]]
];
const routes={
    w495805545:[[-227.7,-42],[-221.7,-50.5]],
    w495805535:[[-221.7,-50.5],[-220.5,-52.6]],
    w495805536:[[-220.5,-52.6],[-216.2,-58.3]],
    w495805544:[[-216.2,-58.3],[-222.2,-62.7]],
    w495805543:[[-216.2,-58.3],[-214,-56.8],[-209.5,-53.7]],
    w1233097252:[[-220.4,8.2],[-219.5,-8.5],[-219.5,-9.2]]
};
const shops=['n5148653621','n9721756911','n5148653622'];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
const at=([x,z],y)=>[x,y,z];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const steel='#5d6367', silver='#bfc2c0', stone='#cac8bc', rail='#828c8b', wood='#985831';
const porch=-10.9, landing=-7.53, fork=-5.4, upper=-3.75;

export function prepareMarketFront(ctx,overlook) {
    const { id, origin, buildings, ways, pois }=ctx.data;
    if (!overlook || id!=='pike-place' || origin?.elev!==36.8) return;
    const parts=plans.map(([id])=>buildings.find(b=>b.id===id));
    if (!plans.every(([id,h,lv,min,mat,outline],i)=>{
        const b=parts[i];
        return b && !ctx.skipBuildings.has(id) && (i ? b.part && b.k==='part' : b.hasParts && b.k==='retail' && b.name==='MarketFront') &&
            b.h===h && b.lv===lv && (b.minLv??null)===min && (b.mat??null)===mat &&
            b.minH==null && !b.roof && !b.roofTags && !b.holes?.length && !b.c && same(b.poly,outline);
    })) return;
    const paths={};
    for (const [key,points] of Object.entries(routes)) {
        const way=ways.find(w=>w.id===key);
        if (!way || way.k!==(key==='w495805535'?'footway':'steps') || way.surface!=='concrete' ||
            (way.k==='steps' && way.incline!=='up') || !same(way.pts,points)) return;
        paths[key]=way.pts;
    }
    const tenants=shops.map(id=>pois.find(p=>p.id===id));
    if (tenants.some(p=>!p?.name) || !same(paths.w1233097252.at(-1),parts[0].poly[11])) return;
    for(const part of parts) ctx.skipBuildings.add(part.id);
    return {parts,paths,tenants,shops:new Set(shops)};
}

function handrail(ctx,batch,a,b,lo,hi=lo) {
    const n=Math.ceil(distance(a,b)/1.85);
    for (const h of [.34,1.02]) batch.rod(at(a,lo+h),at(b,hi+h),h>.5?.044:.024,rail,'paint',5);
    for (let j=0;j<=n;j++) {
        const p=mix(a,b,j/n),y=lo+(hi-lo)*j/n;
        batch.rod(at(p,y-.17),at(p,y+1.04),.031,steel,'paint',5);
    }
    const L=distance(a,b);
    ctx.collider({wall:true,ax:a[0],az:a[1],bx:b[0],bz:b[1],nx:(a[1]-b[1])/L,nz:(b[0]-a[0])/L,
        y0a:lo-.16,y0b:hi-.16,y1a:lo+1.03,y1b:hi+1.03});
}

function stairs(ctx,batch,a,b,l,h,width,options={}) {
    const count=Math.ceil((h-l)/.17), L=distance(a,b), nx=(a[1]-b[1])/L, nz=(b[0]-a[0])/L;
    const p=(f,w)=>[a[0]+f*(b[0]-a[0])+w*nx,a[1]+f*(b[1]-a[1])+w*nz];
    for (let i=0;i<count;i++) {
        const u=i/count,v=(i+1)/count,y=l+(h-l)*v;
        const step=[p(u,-width/2),p(u,width/2),p(v,width/2),p(v,-width/2)];
        // Each horizontal top has the same coordinates as its walk surface.
        const bottom=options.bridge ? y-.54 : l-.14;
        batch.prism(step,bottom,y,i%3===1?'#c0beb4':stone,'paint',{bottom:options.bridge});
        ctx.ground.addPoly(step,y,bottom);
    }
    for (const w of options.rails??[-width/2,width/2]) handrail(ctx,batch,p(0,w),p(1,w),l,h);
}

function slab(ctx,batch,ring,base,top,colour,id,walk=true) {
    batch.prism(ring,base,top,colour,'paint');
    ctx.poly(ring,{y0:base,y1:top-.27,sources:[id]});
    if (walk) ctx.ground.addPoly(ring,top,base);
}

function staircase(ctx,batch,plan,point,bridgeY) {
    const { paths,parts }=plan, source=parts[4], p=source.poly;
    // The OSM route is a walking line. The west side has more tread than
    // the east, which is occupied by the pair of brewery hoppers.
    const [bottom,top]=paths.w495805545.map(([x,z])=>[x-1.16,z-.87]);
    // A landing divides the long lower flight in the laser profile.
    const midA=mix(bottom,top,.29),midB=mix(bottom,top,.48);
    const edges={rails:[-5.36,-2.75,2.75,5.36]};
    stairs(ctx,batch,bottom,midA,porch,-9.8,10.72,edges);
    const side=([x,z],d)=>[x+d*.817,z+d*.577];
    slab(ctx,batch,[side(midA,-5.36),side(midA,5.36),side(midB,5.36),side(midB,-5.36)],porch,-9.8,stone,source.id);
    stairs(ctx,batch,midB,top,-9.8,landing,10.72,edges);
    const patio=[p[0],p[1],p[2],p[3],point(7.65,1.35),point(7.65,-9.5),p[6],p[7]];
    slab(ctx,batch,patio,porch,landing,'#c1bfb4',source.id);
    stairs(ctx,batch,point(0,-6.42),point(0,-1.4),landing,fork,4.46);
    const split=[point(-2.23,-1.4),point(2.23,-1.4),point(2.23,1.46),point(-2.23,1.46)];
    slab(ctx,batch,split,landing,fork,stone,source.id);
    for(const side of [-1,1]) {
        stairs(ctx,batch,point(side*2.23,0),point(side*6.81,0),fork,upper,2.8);
        const end=side===1 ? 7.67 : 7.75;
        slab(ctx,batch,[point(side*6.81,-1.4),point(side*end,-1.4),
            point(side*end,1.41),point(side*6.81,1.41)],landing,upper,stone,source.id);
    }
    // OSM 1233097252 climbs from Overlook Walk. Leave room under the
    // new flight for the pre-existing level section of the Bluff Walk.
    const [a,b,c]=paths.w1233097252;
    // The last segment of the level Bluff Walk cuts across the foot of
    // the stair. A 3 m landing clears it in both directions.
    const lo=mix(a,b,.18);
    stairs(ctx,batch,lo,b,bridgeY,porch,3.4,{bridge:true});
    const cap=[[b[0]-1.7,b[1]+.1],[b[0]+1.7,b[1]+.1],[c[0]+1.7,c[1]-1.9],[c[0]-1.7,c[1]-1.9]];
    batch.prism(cap,porch-.5,porch-.025,stone,'paint',{bottom:true});
    ctx.ground.addPoly(cap,porch,porch-.5);
}

// The two bins are raised on crossed legs. Their tops appear as separate
// circles in the 2021 point cloud. They are equipment, not a third building.
function brewery(ctx,batch,point) {
    for (const [s,t] of [[6.69,-12.17],[6.93,-8.04]]) {
        const [x,z]=point(s,t), top=-2.28, base=-6.01;
        const leg=(j,y)=>[x+Math.cos(j*Math.PI/3)*1.45,y,z+Math.sin(j*Math.PI/3)*1.45];
        batch.cyl(x,base,z,1.76,top-base,'#aeafb0','paint',20);
        batch.rod([x,base-1.33,z],[x,base,z],.17,'#818588','paint',20,1.755);
        batch.cyl(x,top,z,1.77,.33,silver,'paint',20,.12);
        for(const y of [base,top-.086]) batch.cyl(x,y,z,1.79,.09,'#92989b','paint',20);
        for(let i=0;i<6;i++) {
            batch.rod(leg(i,porch),leg(i,base),.069,rail,'paint',6);
            batch.rod(leg(i,porch+.28),leg(i+1,base-.08),.039,steel,'paint',4);
        }
        ctx.circle(x,z,1.77,top-porch,{y:porch,y0:porch,y1:top+.33});
    }
    handrail(ctx,batch,point(4.53,-14.36),point(4.53,-5.47),landing);
    handrail(ctx,batch,point(4.53,-14.36),point(8.55,-14.36),landing);
    const seat=streetWall(batch,point(4.53,-9.5),point(4.53,-14.36),porch);
    seat.box(2.43,0,4.86,landing-porch,.04,3.99,'#bcb4a4');
    seat.box(3.41,.1,2.75,.36,.57,.57,wood);
    seat.box(3.41,.46,2.75,.1,.61,.6,'#bb804c');
    ctx.box(...seat.point(2.43,-1.88),2.43,2,seat.yaw,{y0:porch,y1:landing});
    ctx.box(...seat.point(3.41,.3),1.38,.3,seat.yaw,{y0:porch,y1:porch+.56});
    for(let k=1;k<=9;k++) seat.panel(2.45,.24+k*.305,4.88,.022,.065,'#807768');
}

// Street-facing levels and the long glazed produce hall share these posts.
// The market side has deep timber beams under the occupied plaza.
function storefront(ctx,batch,a,b,base,top,key,title,signs) {
    const wall=streetWall(batch,a,b,base), L=wall.span, H=top-base;
    ctx.box(...wall.point(L/2,.38),L/2,.39,wall.yaw,{y0:base,y1:top});
    const n=Math.max(1,Math.round(L/3.1)), width=L/n;
    for(let i=0;i<n;i++) {
        const x=(i+.5)*width;
        wall.panel(x,.16,width-.08,H-.28,.09,i%3===1?'#293941':'#273435');
        wall.box(x,.25,width-.3,.65,.56,.42,i%2 ? '#75462d' : '#536160');
        wall.box(x,.90,width-.17,.075,.61,.55,'#b89976');
        if(i%3===0) {
            for (let j=0;j<3;j++) {
                wall.box(x,1.35+j*.39,width-.45,.065,.46,.32,'#a57a51');
                for (let k=-2;k<=2;k++)
                    wall.box(x+k*.38,1.415+j*.39,.245,.23,.41,.19,
                        ['#936748','#995542','#d0ad71','#9a846c'][(k+2+j)%4]);
            }
        } else {
            wall.box(x,2.31,.04,H-2.31,.35,.045,steel);
            wall.box(x,2.19,.48,.17,.58,.41,'#dab484');
        }
        wall.panel(x,.16,width-.08,H-.27,.685,'#7398a6','market-glass');
        wall.panel(x,H*.6,width-.16,H*.26,.698,i%2?'#698695':'#87999d','market-glass');
        wall.box(x,0,.072,H,.73,.083,silver);
        wall.box(width*i,0,.11,H,.77,.71,steel);
        if (i%3===0) wall.box(width*i,0,.23,H,.89,.84,key);
    }
    for(const h of [.81,H*.51,H*.87]) wall.box(L/2,h,L,.1,.79,.089,steel);
    wall.box(L/2,H-.31,L,.32,.86,.85,key);
    if (!title) return;
    const [x,z]=wall.point(.5*L,.97);
    signs.push({text:title.toUpperCase(),x,z,y:base+H-.56,yaw:wall.yaw,
        w:Math.min(L-.3,6.8),h:.72,bg:'#262d30',fg:'#f1e6c9',depth:.07});
}

function produceHall(ctx,batch,plan) {
    const part=plan.parts[5], p=part.poly, color=spotWallColour(part);
    const roof=.29, deck=upper+.16;
    batch.prism(p,roof,roof+.28,'#e0ded3','paint',{bottom:true});
    ctx.ground.addPoly(p,roof+.28,roof);
    const a=p[3],b=p[1], length=distance(a,b);
    const count=14, width=length/count;
    const f=streetWall(batch,a,b,upper);
    for (let i=0;i<=count;i++) {
        const pin=i*width, [x,z]=f.point(pin,0);
        f.box(pin,0,.18,roof-upper,.09,.25,silver);
        ctx.circle(x,z,.13,roof-upper,{y:upper,y0:upper,y1:roof});
        f.box(pin,roof-upper-.31,.21,.32,0,9.46,steel);
        if (i===count) continue;
        const pos=pin+width/2;
        if (i%4!==3) {
            f.panel(pos,.17,width-.13,roof-upper-.48,0,color,'market-glass');
            f.box(pos,.22,.072,roof-upper-.59,.054,.115,rail);
            for(const y of [.24,2.33,3.2]) f.box(pos,y,width,.078,.065,.14,silver);
            ctx.box(...f.point(pos,0),width*.5,.082,f.yaw,{y0:upper,y1:roof});
        }
        if(i%2===0) {
            f.box(pos,.1,width*.76,.78,-1.84,.98,wood);
            f.box(pos,.88,width*.83,.092,-1.75,1.13,'#b88249');
            ctx.box(...f.point(pos,-2.3),width*.4,.52,f.yaw,{y0:upper,y1:upper+.98});
        }
    }
    for (const [j,k] of [[0,1],[3,4],[4,5],[6,7],[7,8],[8,0]]) {
        const edge=streetWall(batch,p[k],p[j],deck);
        edge.panel(edge.span/2,.13,edge.span,roof-deck-.18,.007,color,'market-glass');
        for(let x=0;x<edge.span;x+=2.6) edge.box(x,0,.13,roof-deck,.081,.15,silver);
        edge.box(edge.span/2,roof-deck-.27,edge.span,.25,.13,.26,steel);
    }
}

function housing(ctx,batch,parts) {
    const [block,head,body]=[parts[2],parts[3],parts[6]];
    const low=spotWallColour(body), cladding=spotWallColour(block);
    slab(ctx,batch,body.poly,porch,-2,low,body.id);
    slab(ctx,batch,block.poly,-2,1.14,cladding,block.id);
    slab(ctx,batch,head.poly,1.14,3.73,spotWallColour(head),head.id);
    for(const [part,edges] of [[body,[0,1,2,3,7,8]],[block,[0,1,2,6]]]) {
        const row=part===body ? 3 : 1;
        for (const i of edges) {
            const f=streetWall(batch,part.poly[i],part.poly[(i+1)%part.poly.length],part===body?porch:-2,true);
            const n=Math.max(1,Math.round(f.span/3.15)),w=f.span/n;
            for(let j=0;j<row;j++) {
                for(let k=0;k<n;k++) {
                    const x=w*(k+.5), y=.48+j*2.94;
                    f.panel(x,y,w*.66,2.05,.032,(k+j)%4===1?'#587078':'#425b66');
                    f.panel(x-.07*w,y,.081,2.05,.073,silver);
                    f.box(x,y-.11,w*.73,.11,.18,.17,steel);
                    if (k%4===1) f.panel(x+w*.39,y,w*.12,2.05,.059,'#b38b50');
                }
                f.box(f.span/2,j*2.94+.06,f.span,.096,.075,.078,'#828685');
            }
        }
    }
}

export function buildMarketFront(ctx,plan) {
    const {parts,paths,tenants}=plan, [base,front]=parts;
    const forkPoint=paths.w495805536.at(-1);
    // The x axis points towards the south branch, the other axis uphill.
    const point=(s,t)=>[forkPoint[0]+.8*s+.6*t,forkPoint[1]+.6*s-.8*t];
    const batch=new GeoBatch(), signs=[], q=front.poly;
    const Y=ctx.extras.buildings.sourceMembers.find(m=>m.source==='w1256939021').top;
    const concrete=spotWallColour(base), column=spotWallColour(front);
    slab(ctx,batch,base.poly,-27.5,porch,concrete,base.id);
    // The two-level part surrounds the public descent. Its OSM ring cuts
    // out the lower stair, but the upper return crosses under the old cap.
    // Keep the source at the base and trim the upper wall to that return.
    const deck=[...q.slice(0,12),point(7.65,-3.4),point(7.65,1.43),...q.slice(14)];
    slab(ctx,batch,deck,porch,upper,column,front.id);
    housing(ctx,batch,parts);
    staircase(ctx,batch,plan,point,Y);
    brewery(ctx,batch,point);
    produceHall(ctx,batch,plan);
    // Retain the three mapped tenants as individual 3D frontages.
    const a=q[21], b=q[20], woodTop=landing+3.58;
    for (let i=0;i<2;i++) {
        const c=mix(a,b,i*.5),d=mix(a,b,(i+1)*.5);
        storefront(ctx,batch,c,d,porch,upper,column,tenants[i].name,signs);
    }
    // Leave the final landing clear where the north return meets the plaza.
    const corner=mix(q[18],q[16],.872);
    storefront(ctx,batch,q[18],corner,landing,woodTop,wood,tenants[2].name,signs);
    const deckSide=streetWall(batch,q[18],corner,upper);
    deckSide.box(deckSide.span/2,-.47,deckSide.span,.46,1.03,1.03,wood);
    for(let i=0;i<deckSide.span;i+=.78) deckSide.box(i,-.67,.105,.22,1.05,1.05,'#764425');
    handrail(ctx,batch,q[18],corner,upper);
    handrail(ctx,batch,a,b,upper);
    handrail(ctx,batch,point(-7.43,1.53),point(7.67,1.53),upper);
    handrail(ctx,batch,base.poly[4],base.poly[6],porch);
    handrail(ctx,batch,base.poly[6],base.poly[7],porch);
    handrail(ctx,batch,base.poly[7],base.poly[9],porch);
    handrail(ctx,batch,base.poly[9],mix(base.poly[9],base.poly[11],.73),porch);
    const glass=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,transparent:true,
        opacity:.27,metalness:.18,roughness:.18,depthWrite:false});
    const group=batch.build('marketfront',{castShadow:false,matOverrides:{'market-glass':glass}});
    group.userData.ids=parts.map(b=>b.id);
    group.userData.noFloor=true;
    ctx.add(group);
    ctx.add(signAtlas(signs,{name:'marketfront-shops',ppm:112}));
    return {porch,landing,fork,upper,bridge:Y,ids:group.userData.ids};
}
