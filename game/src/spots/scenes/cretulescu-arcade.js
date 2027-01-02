// Arcade on the south of the Crețulescu church square. See research/cretulescu-join.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { material, pt, pane, plaster, silver, iron } from './courts-detail.js';

const strip='w1476841577', deck='w1476840703', upper='w1476840716', rear='w1476840702';
const end=[[401.1,-98.3],[404.3,-91.7],[403.7,-91.4],[404.9,-89.1],[405.4,-89.3],
    [407.4,-85.3],[404.9,-96.4],[404.2,-99.7]];
// OSM contributors, ODbL. Each 5 m pier is below the local footprint
// threshold. Coordinates follow the node order of each of the twelve ways.
// East to west, with the leading digits 1476840 omitted.
const piers=[
    [706,[452.92,-111.13],[453.04,-110.5],[454.44,-110.75],[454.28,-111.4]],
    [710,[448.62,-110.27],[448.74,-109.62],[450.14,-109.9],[450.02,-110.54]],
    [707,[444.11,-109.39],[444.27,-108.7],[445.67,-108.98],[445.51,-109.67]],
    [709,[439.19,-108.41],[439.31,-107.74],[440.71,-108.02],[440.58,-108.68]],
    [708,[434.03,-107.39],[434.17,-106.73],[435.57,-107.01],[435.44,-107.66]],
    [705,[429.09,-106.42],[429.24,-105.78],[430.65,-106.05],[430.49,-106.7]],
    [711,[424.67,-105.53],[424.79,-104.89],[426.2,-105.16],[426.07,-105.81]],
    [712,[420.28,-104.69],[420.42,-104.08],[421.82,-104.35],[421.68,-104.96]],
    [713,[416.12,-103.86],[416.24,-103.23],[417.65,-103.51],[417.53,-104.14]],
    [714,[411.87,-103.03],[412,-102.38],[413.41,-102.65],[413.27,-103.31]],
    [715,[407.88,-102.24],[408,-101.59],[409.41,-101.85],[409.28,-102.52]],
    [704,[403.83,-101.45],[403.96,-100.8],[405.36,-101.08],[405.23,-101.73]],
].map(([suffix,...ring])=>({id:'w1476840'+suffix,ring}));
const near=(a,b)=>b && Math.hypot(a[0]-b[0],a[1]-b[1])<.071;
const limestone='#b8ada1', moulding='#d7cec0', reveal='#867e75';

function arch(ctx,f){
    const radius=f.span/2,spring=2.13,rise=1.46;
    // Sweep the ellipse between the two inner jambs, including the
    // underside and back of the spandrel as seen from the gallery.
    const arc=(i,d,t=0)=>{
        const a=Math.PI*i/18;
        return pt(f,radius*(1-Math.cos(a)),spring+(rise+t)*Math.sin(a),d);
    };
    for(let i=0;i<18;i++){
        const a=arc(i,0),b=arc(i+1,0),c=arc(i+1,-.65),d=arc(i,-.65);
        const cap=([x,,z])=>[x,f.base+4.02,z];
        f.quad(a,b,cap(b),cap(a),limestone);
        f.quad(c,d,cap(d),cap(c),reveal);
        f.quad(b,a,d,c,reveal);
        f.quad(arc(i,.046),arc(i+1,.046),arc(i+1,.046,.14),arc(i,.046,.14),moulding);
    }
    f.box(radius,3.55,.16,.248,.097,.127,moulding);
    f.box(radius,4,f.span,.21,.37,.52,limestone);
    f.box(radius,4.8,f.span,.097,.371,.18,moulding);
    const count=Math.ceil(f.span/.29);
    for(let i=0;i<count;i++){
        const u=(i+.5)*f.span/count;
        f.box(u,4.21,.064,.59,.342,.094,limestone);
        f.box(u,4.29,.108,.15,.361,.13,moulding);
    }
    // The low rail separates the covered walkway from the retaining wall.
    f.box(radius,0,f.span,.11,.121,.297,limestone);
    f.box(radius,.11,f.span,.034,.04,.046,iron);
    f.box(radius,.49,f.span,.034,.04,.046,iron);
    for(let i=1;i<count;i++)f.box(f.span*i/count,.13,.019,.36,.029,.03,iron);
    const [X,Z]=f.point(radius,.02);
    ctx.box(X,Z,radius,.044,f.yaw,{source:deck,sources:[deck],y0:f.base-.04,y1:f.base+.52});
}

function pier(ctx,batch,p,y){
    const [a,,,b]=p.ring;
    const f=streetWall(batch,b,a,y),x=f.span/2;
    batch.prism(p.ring,y-.03,y+4.015,limestone,'paint',{noTop:true});
    ctx.poly(p.ring,{source:p.id,sources:[p.id],y0:y-.08,y1:y+4});
    for(const [level,h,d] of [[.06,.24,.055],[2.06,.072,.07],[3.95,.18,.46],[4.11,.7,.352],[4.81,.111,.401]])
        f.box(x,level,f.span,h,d,d+.061,level>4?moulding:limestone);
    for(const u of [x-.28,x+.28]){
        f.box(u,3.58,.225,.38,.32,.33,reveal);
        f.box(u,3.78,.284,.096,.385,.41,moulding);
    }
    f.box(x,4.21,.9,.52,.37,.068,reveal);
    f.box(x,4.245,.81,.46,.396,.048,limestone);
    f.box(x,-.56,.261,.278,.258,.069,moulding);
    const diamond=(u,v)=>pt(f,x+u,v,.266);
    f.quad(diamond(-.103,-.42),diamond(0,-.523),diamond(.103,-.42),diamond(0,-.317),reveal);
}

function frontage(batch,slab,shops,y){
    // A single retaining face below the rail. The original low slab
    // inherited apartment windows from the generic backdrop.
    const base=streetWall(batch,slab.poly[6],slab.poly[0],y);
    base.box(base.span/2,-1.71,base.span,1.71,.203,.25,spotWallColour(slab));
    base.box(base.span/2,-.084,base.span,.116,.245,.31,moulding);
    for(let x=.8;x<base.span;x+=.81)base.panel(x,-1.71,.02,1.61,.211,reveal);
    // The shop glass is on the back wall of the covered pavement.
    const back=streetWall(batch,shops.poly.at(-1),shops.poly[0],y);
    const s=back.span/11;
    back.box(back.span/2,0,back.span,4.01,.089,.13,spotWallColour(shops));
    for(let i=0;i<11;i++){
        const x=(i+.5)*s,w=s-.54;
        back.box(x,.057,w,3.52,.128,.042,iron);
        for(let j=0;j<3;j++){
            const u=x+(j-1)*(w-.087)/3;
            back.panel(u,.18,w/3-.099,2.48,.142,'#45515b','glass');
            back.panel(u,2.77,w/3-.099,.702,.142,'#526574','glass');
        }
        back.box(x,2.67,w,.103,.167,.046,'#675844');
    }
}

function apartmentJoin(f){
    // Single, narrow paired casement, between the arcade and the wider
    // bands on Bl. 8. Decorate only the exposed 3.4 m north face.
    const c=f.span*.5;
    f.box(c,-1.88,f.span,14.86,.087,.114,f.colour);
    plaster(f,c,-1.88,f.span,14.86,.099);
    for(const [i,y] of [.81,3.88,6.95,10.02].entries()){
        const x=c-.36;
        f.box(x,y,1.33,1.65,.143,.059,'#bbb9ad');
        pane(f,x,y+.054,1.22,1.55,.16,i,silver);
        f.box(x,y-.059,1.42,.079,.244,.185,moulding);
    }
}

// Existing local heights are authoritative. At the Calea Victoriei end
// the continuous approach in the photographs needs to meet the lower DEM.
function approach(ctx,batch,slab,y){
    const f=streetWall(batch,slab.poly[4],slab.poly[5],y);
    const a=.14,b=f.span-.32,run=3.26;
    const ring=[f.point(a,-.06),f.point(b,-.06),f.point(b,run),f.point(a,run)];
    const at=(x,z)=>{
        const d=(x-slab.poly[4][0])*Math.sin(f.yaw)+(z-slab.poly[4][1])*Math.cos(f.yaw);
        return y-Math.max(0,d-.45)*(y-ctx.ground.heightAt(x,z))/(run-.45);
    };
    const end=ring.slice(2).map(([x,z])=>[x,at(x,z),z]);
    const u=pt(f,a,0,.45),v=pt(f,b,0,.45);
    f.box((a+b)/2,-.22,b-a,.22,.45,.49,limestone);
    f.quad(v,u,end[1],end[0],limestone);
    for(const [p,q,s] of [[u,end[1],-1],[v,end[0],1]]){
        const low=([x,,z])=>[x,y-1.17,z];
        if(s<0)f.quad(q,p,low(p),low(q),reveal);
        else f.quad(p,q,low(q),low(p),reveal);
    }
    ctx.ground.addPoly(ring,at,y-1.2);
    return ring;
}

export function cretulescuArcade(ctx){
    if(ctx.data.id!=='cismigiu')return;
    const get=id=>ctx.data.buildings.find(b=>b.id===id);
    const join=get(strip), top=get(upper), slab=get(deck), shops=get(rear);
    const members=ctx.extras.buildings?.sourceMembers;
    const surfaces=[strip,upper,deck,rear].map(id=>members?.find(m=>m.source===id&&!m.residual));
    if(!join?.backdrop || join.k!=='apartments' || join.h!==13 || join.c || join.name ||
        JSON.stringify(join.poly)!==JSON.stringify(end) || !spotWallColour(join) ||
        top?.h!==15 || top.minH!==5 || top.poly?.length!==48 || top.roofH!==2 ||
        slab?.h!==1 || slab.poly?.length!==26 || shops?.h!==5 || shops.poly?.length!==21 ||
        [join,top,slab,shops].some((b,i)=>!surfaces[i] || !b.backdrop || b.shop || b.amenity ||
            b.holes?.length || (i && !b.part) || ctx.skipBuildings.has(b.id)) ||
        !near([404.9,-96.4],slab.poly[3]) || !near([455.4,-106.9],slab.poly[4]) ||
        !near(slab.poly[3],shops.poly[0]) || !near(slab.poly[4],shops.poly.at(-1)) ||
        piers.some(({id,ring},i)=>get(id) || !near(ring[3],top.poly[25+2*i]) ||
            !near(ring[0],top.poly[(26+2*i)%48])))return;
    const [tip,ceiling,base]=surfaces;
    if(Math.abs(ceiling.minHeight-base.top-4)>.01)return;
    const y=base.top, batch=new GeoBatch();
    const side=streetWall(batch,join.poly[7],join.poly[0],tip.top-13);
    apartmentJoin({...side,batch,colour:spotWallColour(join)});
    ctx.ground.addPoly(slab.poly,y,base.minHeight);
    const ramp=approach(ctx,batch,slab,y);
    frontage(batch,slab,shops,y);
    for(const [i,p] of piers.entries()){
        pier(ctx,batch,p,y);
        if(i>0)arch(ctx,{...streetWall(batch,piers[i-1].ring[0],p.ring[3],y),batch});
    }
    const group=batch.build('cretulescu-arcade',{matOverrides:{detail:material()}});
    group.userData={piers,ramp,y,join:strip};
    ctx.add(group);
}
