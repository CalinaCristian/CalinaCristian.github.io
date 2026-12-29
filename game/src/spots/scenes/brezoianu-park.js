// The long park edge of one OSM footprint spans two different homes.
// ARCEN records 8494 and 8489. See research/brezoianu-park.md.
import { GeoBatch, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const id='w232501826';
const outline=[[93,-140.2],[87.5,-151.2],[76.4,-144.4],[88.3,-124.4],[99.5,-129.9]];
const render='#d5bb99', brick='#974f39', frame='#dedbd1', iron='#37413f';
const glass=['#364043','#535e60','#554e49','#657071','#404b50'];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const point=([x,z],y)=>[x,y,z];

// Project the kink on the courtyard side onto the straight park edge.
// The two polygons partition the existing ring with no gap or double mass.
export function prepareBrezoianuPark(ctx) {
    if(ctx.data.id!=='cismigiu' || ctx.skipBuildings.has(id))return;
    const lot=ctx.data.buildings.find(b=>b.id===id);
    if(!lot || lot.k!=='apartments' || lot.part || lot.hasParts || lot.holes?.length ||
        lot.minH!=null || lot.minLv!=null || lot.h!=null || lot.lv!=null || lot.estimatedHeight ||
        lot.roof || lot.roofTags || lot.roofH!=null || lot.estimatedRoof || lot.rc || lot.c ||
        lot.mat || lot.amenity || lot.shop || JSON.stringify(lot.poly)!==JSON.stringify(outline))return;
    const [k,n,a,b,s]=lot.poly;
    const dx=b[0]-a[0],dz=b[1]-a[1];
    const split=mix(a,b,((k[0]-a[0])*dx+(k[1]-a[1])*dz)/(dx*dx+dz*dz));
    const north=[a,split,k,n], south=[split,b,s,k];
    ctx.skipBuildings.add(id);
    ctx.exclude.push(lot.poly);
    return ()=>{
        const {datum,bottom}=sourceRecord(lot,0,ctx.ground);
        const batch=new GeoBatch();
        const wall=(p,q)=>streetWall(batch,p,q,datum,true);
        batch.prism(north,bottom,datum+8.75,render,'paint',{noTop:true});
        ctx.poly(north,{source:id,y0:bottom,y1:datum+10});
        const front=wall(a,split);
        historic(front,bottom-datum);
        const tint=spotWallColour(lot)||'#c87768';
        const roof=(ring,eaves,ridge,colour)=>{
            const [a,b,c,d]=ring, mid1=mix(a,b,.5),mid2=mix(d,c,.5);
            const v=point(mix(mid1,mid2,.31),datum+ridge),w=point(mix(mid1,mid2,.69),datum+ridge);
            const [A,B,C,D]=ring.map(p=>point(p,datum+eaves));
            batch.quad(A,B,v,v,colour,'paint');
            batch.quad(B,C,w,v,colour,'paint');
            batch.quad(C,D,w,w,colour,'paint');
            batch.quad(D,A,v,w,colour,'paint');
        };
        roof(north,8.75,10,'#584f4a');
        // Upper floors retire towards the courtyard. Eaves and setbacks
        // are estimates within the two recorded envelope heights.
        const upper=t=>[mix(split,k,t),mix(b,s,t),s,k];
        const floors=[south,upper(.12),upper(.23)];
        const levels=[0,24.28,27.16,31];
        for(const [i,ring] of floors.entries()){
            const low=i?datum+levels[i]:bottom, high=levels[i+1];
            const eave=i===2?30.02:high;
            batch.prism(ring,low,datum+eave,tint,'paint',{noTop:i===2});
            ctx.poly(ring,{source:id,y0:low,y1:datum+high});
            const f=wall(ring[0],ring[1]);
            if(i===0)apartments(f,bottom-datum);
            else setback(f,levels[i]);
            const back=wall(s,k);
            for(let j=0;j<(i===0?8:1);j++){
                const h=levels[i]+(i ? .58 : .65+j*3.02);
                for(const x of [.18,.43,.75])windowBay(back,back.span*x,h,1.45,1.75,.02,2,j);
            }
        }
        roof(floors[2],30.02,31,'#a0998c');
        const rear=wall(k,n);
        for(const h of [2.42,5.78])for(let j=0;j<4;j++)windowBay(rear,rear.span*(j+.5)/4,h,1.12,1.64,.02,2,j);
        // A tree at the third bay, and another in front of the balconies,
        // appear in 29291 and 29277. The trunks are not mapped individually.
        for(const [u,d,s] of [[.725,3.35,1.09],[1.85,4.4,1.31]]){
            const [x,z]=front.point(u*front.span,d);
            if(!ctx.trees.some(t=>Math.hypot(t.x-x,t.z-z)<3.5))ctx.trees.push({x,z,s,kind:'broad'});
        }
        const group=batch.build('brezoianu-park');
        group.userData.datum=datum;
        ctx.add(group);
    };
}

function windowBay(w,x,y,width,height,d,n,k,trim=frame){
    w.panel(x,y,width,height,d+.011,'#453f3a');
    const step=(width-.13)/n;
    for(let j=0;j<n;j++){
        const cx=x+(j-(n-1)*.5)*step;
        w.panel(cx,y+.08,step-.045,height-.16,d+.028,glass[(k+j)%glass.length]);
        if(j)w.panel(cx-step*.5,y+.033,.056,height-.066,d+.06,trim);
    }
    for(const side of [-1,1])w.panel(x+side*(width/2-.056),y+.02,.068,height-.04,d+.06,trim);
    w.panel(x,y+height-.101,width-.086,.078,d+.062,trim);
    w.box(x,y-.055,width+.11,.074,d+.139,.17,'#837766');
}

function historic(f,low){
    const x=f.span/2;
    f.box(x,low,f.span-.01,1.89-low,.064,.084,'#785344');
    // Alternating brick courses at the base and projecting dentils.
    for(let j=-3;j<=10;j++){
        f.panel(x,.172*j,f.span-.02,.012,.086,'#977b68');
        for(let u=j%2===0 ? .17 : .38;u<f.span;u+=.433)
            f.panel(u,.172*j+.012,.014,.16,.088,'#937764');
    }
    for(let i=0;i<44;i++)f.box((i+.5)*f.span/44,1.76,.157,.215,.152,.104,brick);
    f.box(x,1.96,f.span,.094,.18,.21,'#ac6852');
    for(const h of [5.31,8.04])f.box(x,h,f.span,.103,.145,.167,'#b39775');
    for(let j=0;j<13;j++)f.panel(x,2.23+j*.432,f.span-.04,.014,.016,'#ad9374');
    f.box(x,8.62,f.span+.17,.168,.46,.49,'#51463c');
    for(let j=0;j<16;j++)f.box((j+.5)*f.span/16,8.45,.096,.177,.36,.39,'#6d5340');
    for(const [i,u] of [.135,.37,.62,.86].entries()){
        for(let j=0;j<2;j++){
            const long=!j&&i===2, y=j?5.93:long?2.52:3.04,h=long?2.14:1.62;
            const centre=f.span*u;
            windowBay(f,centre,y,1.18,h,.053,2,i+j,i%2?frame:'#755844');
            if(long)f.panel(centre,4.11,1.07,.083,.125,'#59483b');
            for(let m=0;m<9;m++){
                const t=(m-4)/4;
                f.panel(centre+t*.624,y+h,.144,.347-.055*t*t,.139,m%3===0?'#a86950':brick);
            }
            f.box(centre,y-.101,1.36,.116,.228,.235,brick);
        }
    }
    const door=f.span*.865;
    f.panel(door,.1,1.22,1.52,.119,'#44362b');
    for(let j=0;j<5;j++)f.panel(door+(j-2)*.186,.14,.175,1.37,.131,j%2?'#765443':'#815e49');
    for(const h of [.43,1.21])f.box(door,h,.97,.101,.181,.086,'#614836');
    // A few strands of Virginia creeper hang down from the outer corners.
    // The leaf clusters have depth, including in oblique views along the path.
    const random=rng(8494);
    for(const [pos,len] of [[.013,6.3],[.09,4.1],[.206,1.64],[.98,7.42],[.93,2.14]]){
        for(let i=0;i<len*14;i++){
            const y=8.8-i/14,u=pos*f.span+Math.sin(i*.23)*.105+(random()-.5)*.41;
            const d=.205+random()*.142;
            const leaf=(dx,dy,dd)=>point(f.point(u+dx,d+dd),f.base+y+dy);
            const colour=['#644438','#674039','#60563b','#4d5530','#8a5541'][Math.floor(random()*5)];
            f.quad(leaf(-.108,.014,0),leaf(.02,-.151,.02),leaf(.105,.068,-.08),leaf(-.012,.105,.01),colour);
        }
    }
}

function rail(f,u,length,h,d,seed){
    const n=Math.round(length/1.44);
    for(let i=0;i<n;i++){
        const centre=u+length*((i+.5)/n-.5);
        f.panel(centre,h+.19,length/n-.036,.704,d-.032,(i+seed)%4?'#94a9a4':'#80989a');
        f.panel(centre-length/n*.5,h+.086,.033,.964,d,iron);
    }
    for(const y of [.175,.94])f.box(u,h+y,length,.045,d+.016,.058,iron);
}
function apartments(f,low){
    const x=f.span/2,w=f.span-.06;
    f.box(x,low,w,3-low,.35,.381,'#847e72');
    for(const y of [.52,1.04,1.56,2.08,2.6])f.panel(x,y,w,.019,.372,'#534d40');
    for(let i=0;i<7;i++)f.panel((i+.5)*f.span/7,0,.018,2.99,.369,'#554e44');
    for(const u of [.246,.722])windowBay(f,f.span*u,.62,2.76,1.4,.352,4,1);
    for(let i=1;i<8;i++){
        const h=i*3.035;
        f.box(x,h-.194,w,.204,1.29,1.34,'#aca395');
        f.panel(x,h-.239,w,.046,1.2,'#675e52');
        for(const u of [.25,.75]){
            const cx=f.span*u;
            const closed=(i===1&&u===.75)||(i===2&&u===.25);
            const d=closed?1.246:.048;
            windowBay(f,cx,h+.116,w*.416,2.39,d,closed?5:4,i);
            if(closed){
                f.box(cx,h+2.56,w*.488,.277,1.285,1.319,'#c5bcad');
                f.panel(cx,h+.072,w*.478,.487,1.335,'#aba596');
            }else {
                rail(f,cx,w*.49,h,1.25,i);
                if(i===3||i===5){
                    for(let j=0;j<26;j++){
                        const a=cx+(j-12.5)*.18;
                        f.panel(a,h+2.48,.181,.317,1.365,j%2?frame:'#537973');
                    }
                }
            }
        }
        for(const u of [.115,x,w-.05])f.box(u,h,.11,2.85,1.17,1.204,'#a66458');
    }
    f.box(x,24.075,w,.207,1.34,1.36,'#988d7f');
    f.box(x,low,w,.19-low,1.79,.18,'#80796f');
    for(let j=0;j<25;j++)f.panel((j+.5)*w/25,.15,.034,1.51,1.74,iron);
    for(const h of [.14,1.21,1.56])f.box(x,h,w,.05,1.78,.056,iron);
}
function setback(f,h){
    for(const u of [.24,.76])windowBay(f,u*f.span,h+.182,f.span*.403,2.06,.049,4,0);
    rail(f,f.span/2,f.span-.16,h,1.21,3);
    f.box(f.span/2,h+2.71,f.span,.151,.419,.44,'#817e76');
}
