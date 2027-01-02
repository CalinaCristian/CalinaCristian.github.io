// Palatul Crețulescu, Știrbei Vodă 39. See research/cismigiu19.md for both elevations.
import { GeoBatch } from '../kit.js';
import { COL, polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';
import { streetWall } from '../street-wall.js';

const id='w39313897';
const ring=[[-214.8,-291.3],[-209.2,-291.7],[-209.1,-290.6],[-204.2,-291],[-203.1,-292.5],
    [-199,-292.8],[-197.9,-291.4],[-191.7,-291.7],[-191.7,-292.5],[-187,-292.8],
    [-186.7,-286.9],[-182.7,-287.1],[-181.3,-286.3],[-180.3,-285.1],[-179.9,-283.7],
    [-180.3,-282.4],[-181.1,-281.1],[-182.3,-280.3],[-187.2,-280.1],[-186.8,-273.5],
    [-196.5,-273],[-196.5,-271.2],[-197.8,-269.8],[-200.6,-269.7],[-202,-271.2],
    [-202.2,-273.8],[-208,-273.4],[-208.3,-276.8],[-213.7,-276.4]];
const limestone='#cbbbaa', ivory='#eee8da', shade='#a29280', bronze='#765841',
    slate='#49454a', iron='#302f32', verdigris='#425e58', glass='#35404b';
const at=([x,z],y)=>[x,y,z];

function spire(batch,[x,z],y,h,r) {
    batch.cyl(x,y,z,r,h*.66,slate,'paint',10,.29);
    batch.cyl(x,y+h*.65,z,r*.37,h*.07,limestone,'paint',10,.9);
    batch.cyl(x,y+h*.72,z,r*.29,h*.12,iron,'paint',10,.22);
    batch.cyl(x,y+h*.84,z,.04,h*.16,bronze,'paint',6,.2);
}

// Ring points run clockwise in plan. Span the cornice and the folded pitches
// independently so the narrow towers can rise through the main mansard.
function mansard(batch,poly,base,rise,scale) {
    const n=poly.length, centre=[0,1].map(a=>poly.reduce((s,p)=>s+p[a],0)/n);
    const rim=poly.map(p=>p.map((q,i)=>centre[i]+(q-centre[i])*scale));
    const top=base+rise;
    for(let i=0;i<n;i++) {
        const j=(i+1)%n;
        batch.quad(at(poly[i],base),at(rim[i],top),at(rim[j],top),at(poly[j],base),
            [slate,'#504c51','#463f45'][i%3],'paint');
        const a=at(rim[i],top+.34), b=at(rim[j],top+.34);
        batch.rod(at(poly[i],base),a,.05,'#746c69','paint',5);
        batch.rod(a,b,.049,iron,'paint',5);
        const count=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/.82);
        for(let k=0;k<count;k++)batch.cyl(a[0]+(b[0]-a[0])*k/count,top,a[2]+(b[2]-a[2])*k/count,
            k?.044:.105,k?.54:1.1,iron,'paint',5,.24);
    }
    batch.prism(rim,top-.02,top+.14,'#746e6e','paint');
}

function windowBay(f,x,y,w,h,arch=false) {
    const r=w/2, level=y+h-(arch?r:0);
    f.box(x,y-.12,w+.36,.16,.27,.29,limestone);
    f.box(x,y,w+.18,level-y,.094,.11,shade);
    f.panel(x,y+.04,w,level-y-.04,.103,glass);
    for(const side of [-1,1])f.box(x+side*(r+.104),y,.155,level-y,.186,.21,ivory);
    f.box(x,y,.07,h,.15,.05,bronze);
    f.box(x,level-.38,w,.075,.15,.05,bronze);
    if(!arch){
        f.box(x,level,w+.46,.14,.25,.28,ivory);
        return;
    }
    function point(i,rad,d) {
        const a=i*Math.PI/10;
        return at(f.point(x+rad*Math.cos(a),d),f.base+level+rad*Math.sin(a));
    }
    for(let i=0;i<10;i++){
        const p=(t,d)=>point(i,t,d), q=(t,d)=>point(i+1,t,d);
        f.quad(p(r,.11),q(r,.11),q(.01,.11),p(.01,.11),glass);
        f.quad(p(r,.23),p(r+.22,.23),q(r+.22,.23),q(r,.23),i%2?ivory:'#e3d9c7');
        f.quad(p(r,.11),p(r,.23),q(r,.23),q(r,.11),shade);
    }
    f.box(x,y+h+.04,.21,.26,.28,.27,limestone);
}

function rails(f,x,y,w,d,colour) {
    f.box(x,y,w,.17,d,d+.01,shade);
    f.box(x,y+.88,w,.09,d,.11,colour);
    const n=Math.ceil(w/.245);
    for(let k=0;k<=n;k++)f.box(x+w*(k/n-.5),y+.16,.046,.72,d-.03,.05,colour);
}

// The semicircular east end has a deep masonry base and iron garden glazing.
// A stepped, ribbed cap sits below the first upper windows of the house.
function winterGarden(batch,poly,datum) {
    batch.prism(poly,datum+2.26,datum+5.5,'#243936','paint');
    const middle=[-183.6,-283.7];
    const upper=poly.map(([x,z])=>[middle[0]+.78*(x-middle[0]),middle[1]+.72*(z-middle[1])]);
    for(let i=0;i<poly.length-1;i++) {
        const f=streetWall(batch,poly[i+1],poly[i],datum,true), n=Math.ceil(f.span/.69);
        f.box(f.span/2,2.19,f.span,.2,.16,.2,limestone);
        f.box(f.span/2,5.4,f.span,.16,.16,.2,verdigris);
        f.panel(f.span/2,2.42,f.span,2.94,.012,i%2?'#415853':'#354745');
        for(let j=0;j<n;j++) {
            const x=j*f.span/n;
            f.box(x,2.34,.058,3.07,.075,.09,verdigris);
            const t=j/n, p=upper[i+1], q=upper[i];
            batch.rod(at(f.point(x,.08),datum+5.53),
                [p[0]+(q[0]-p[0])*t,datum+6.47,p[1]+(q[1]-p[1])*t],.034,verdigris,'paint',5);
        }
        for(const h of [2.96,4.9])f.box(f.span/2,h,f.span,.065,.081,.07,verdigris);
        batch.quad(at(poly[i],datum+5.52),at(upper[i],datum+6.44),
            at(upper[i+1],datum+6.44),at(poly[i+1],datum+5.52),'#82786b','paint');
    }
    batch.flat(upper,datum+6.44,verdigris,'paint');
}

function gardenTower(batch,f,datum) {
    const x=f.span/2;
    windowBay(f,x,.36,1.61,2.59,true);
    windowBay(f,x,3.77,1.55,2.42,true);
    rails(f,x,3.57,2.52,.85,limestone);
    for(const d of [-1,1]){
        windowBay(f,x+d*.62,7.78,.55,2.56,true);
        batch.cyl(...at(f.point(x+d, .55),3.74+datum),.12,2.83,ivory,'paint',8);
    }
    f.box(x,6.49,3.5,.24,1.08,1.14,limestone);
    f.box(x,6.76,3.71,.16,1.17,1.22,slate);
    windowBay(f,x,11.62,1.7,1.96,true);
}

function frontage(batch,f,edge,top) {
    const x=f.span/2;
    for(const [y,h,d,c] of [[.04,.36,.13,shade],[2.21,.2,.15,limestone],
        [6.66,.23,.18,ivory],[top-.55,.16,.26,shade],[top-.36,.33,.36,ivory]]) {
        f.box(x,y,f.span+.08,h,d,d+.02,c);
    }
    for(let j=0;j<Math.floor(f.span/.44);j++)
        f.box((j+.5)*.44,top-.83,.16,.31,.21,.23,limestone);
    if(edge===22) return gardenTower(batch,f,f.base);
    if(edge===4){
        windowBay(f,x,.1,2.41,4.08,true);
        f.box(x,4.32,f.span+.38,.19,2.22,2.26,iron);
        for(const sign of [-1,1]){
            const u=x+sign*1.59;
            batch.rod(at(f.point(u,.13),f.base+2.65),at(f.point(u,1.9),f.base+4.38),.072,iron,'paint',6);
            windowBay(f,x+sign*.67,7.43,.78,3.18,true);
        }
        windowBay(f,x,11.69,1.43,1.54,true);
        return;
    }
    if(edge===19){
        for(const p of [1.73,4.65]){
            windowBay(f,p,3.45,1.85,2.66,true);
            windowBay(f,p,7.29,1.39,2.8);
        }
        rails(f,3.35,7.01,6.93,.86,iron);
        f.box(3.35,6.66,6.91,.3,1.24,1.28,slate);
        f.box(8.16,2.4,2.85,9.75,.36,.39,ivory);
        f.box(8.16,4.16,.57,5.37,.4,.07,shade);
        f.box(8.16,4.41,.4,4.84,.43,.07,glass);
        f.box(8.16,11.72,3.15,.46,.6,.64,limestone);
        spire(batch,f.point(8.16,-1.15),f.base+12.1,7.85,1.81);
        return;
    }
    const n=([9,28].includes(edge)?4:[0,8].includes(edge)?3:Math.max(1,Math.floor(f.span/2.45)));
    for(let j=0;j<n;j++){
        const u=(j+.5)*f.span/n,w=Math.min(1.49,f.span/n*.58);
        windowBay(f,u,.65,w*.7,1.26);
        windowBay(f,u,3.03,w,2.92,true);
        windowBay(f,u,7.39,w,3.05,edge===9||edge===0||edge===8);
    }
    if(edge===9||edge===0||edge===8)rails(f,x,7.08,f.span*.77,.54,iron);
}

export function prepareCretulescu(ctx) {
    if(ctx.data.id!=='cismigiu'||ctx.skipBuildings.has(id)||ctx.retiredSourceIds?.has(id))return;
    const b=ctx.data.buildings.find(s=>s.id===id);
    if(!b||b.k!=='yes'||b.historic!=='castle'||b.lv!==3||b.roof!=='hipped'||
        b.part||b.hasParts||b.holes?.length||b.minH!=null||b.minLv!=null||b.h!=null||
        b.roofH!=null||b.roofTags||b.c||b.rc||b.mat||b.estimatedHeight!=null||
        b.estimatedRoof||b.shop||b.backdrop||JSON.stringify(b.poly)!==JSON.stringify(ring))return;
    const wall=spotWallColour(b);
    if(!wall)return;
    ctx.skipBuildings.add(id);
    ctx.exclude.push(b.poly);
    return ()=>{
        const {bottom,datum}=sourceRecord(b,0,ctx.ground);
        const batch=new GeoBatch(), p=b.poly;
        const house=[...p.slice(0,11),...p.slice(18)];
        const street=p.slice(3,7).concat([[-197.7,-287.4],[-203.9,-287.1]]);
        const garden=p.slice(20,26).concat([[-202.4,-277],[-196.7,-277.2]]);
        batch.prism(p,bottom,datum+2.26,limestone,'paint');
        batch.prism(house,datum+2.26,datum+11.76,wall,'paint');
        // The two polygonal bays have their own eaves, attic lights and crowns.
        mansard(batch,[p[0],p[9],p[19],p[26],p[27],p[28]],datum+11.72,4.05,.82);
        for(const footprint of [street,garden]){
            batch.prism(footprint,datum+11.76,datum+14.95,ivory,'paint');
            mansard(batch,footprint,datum+14.89,4.89,.61);
        }
        winterGarden(batch,p.slice(10,19),datum);
        for(let i=0;i<p.length;i++){
            if(i>=10&&i<=17||i===1||i===7)continue;
            const f=streetWall(batch,p[(i+1)%p.length],p[i],datum,true);
            const high=i>=3&&i<=5||i>=20&&i<=24;
            frontage(batch,f,i,high?14.95:11.76);
            if([0,2,6,8,19,25].includes(i)){
                const count=i===0||i===8?1:2;
                for(let j=0;j<count;j++){
                    const u=(j+.5)*(i===19?6.5:f.span)/count;
                    const dormer=streetWall(batch,f.point(u-.8,.43),f.point(u+.8,.43),datum,true);
                    f.box(u,11.66,1.55,1.77,.43,1.75,ivory);
                    windowBay(dormer,.8,11.86,.78,1.13,true);
                    const centre=at(f.point(u,.46),datum+14.21);
                    for(const s of [-1,1])batch.rod(centre,
                        at(f.point(u+s*.86,.46),datum+13.29),.116,limestone,'paint',5);
                }
            }
        }
        // Two projecting oriels and a steep cap on the outer street corners.
        for(const i of [0,9]){
            const [x,z]=p[i];
            batch.cyl(x,datum+5.13,z,.16,1.94,limestone,'paint',8,5.4);
            batch.cyl(x,datum+7.06,z,.84,3.58,ivory,'paint',8);
            batch.cyl(x,datum+10.61,z,.97,.28,shade,'paint',8);
            for(let j=0;j<8;j++){
                const a=(j+.5)*Math.PI/4;
                batch.box(x+.8*Math.sin(a),datum+7.42,z+.8*Math.cos(a),.41,2.62,.061,glass,'paint',a);
            }
            spire(batch,p[i],datum+10.88,3.36,1.03);
        }
        const group=batch.build('cismigiu-cretulescu');
        group.userData.source=id;
        ctx.add(group);
        ctx.colliders.push({...polyCollider(p,bottom-30,datum+20.88),holes:[],source:id,sources:[id]});
        ctx.painter.poly(p,COL.building,'none');
    };
}
