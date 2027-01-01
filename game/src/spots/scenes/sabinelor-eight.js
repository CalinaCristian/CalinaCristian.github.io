// Sabinelor 8, seen from the south. The two street wings had different
// finishes in the 2019 views. See research/sabinelor-eight.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { SABINELOR_EIGHT } from '../sabinelor-profiles.js';
import { spotWallColour } from '../wall-review.js';
import { poianaFinish, air, paving, plaster, face as surface } from './poiana-finish.js';

const chalk='#f0ede3', ash='#827f74', burgundy='#82352d', steel='#43434a';
function face(f,c){
    plaster(f,f.span/2,f.low,f.span,f.top-f.low,.075,c);
}
function glazing(f,x,y,w,h,n,frame,shade,d=.154) {
    f.box(x,y,w,h,d,.046,frame);
    const step=(w-.086)/n;
    const panes=(shade+Math.floor(x))%4===0?[1,4,3]:[0,2,5];
    for(let i=0;i<n;i++) {
        const mid=x-w/2+.043+step*(i+.5);
        const u=panes[(i+shade)%3]*128+6;
        surface(f,mid,y+.088,step-.063,h-.17,d+.028,'#e3e8ed',u,563,u+116,814);
    }
    if(h>1.5) f.box(x,y+h*.72,w-.072,.062,d+.064,.072,frame);
    f.box(x,y-.044,w+.128,.083,d+.104,.15,frame);
}

function middle(f) {
    face(f,f.colour);
    f.box(f.span/2,f.low,f.span,1.05-f.low,.114,.122,'#716e64');
    const bay=f.span/11;
    for(let i=0;i<11;i++) {
        const x=bay*(i+.5);
        glazing(f,x,.21,1.97,.74,3,ash,4);
        for(let row=0;row<3;row++) glazing(f,x,2+row*3.88,2.09,2.14,3,chalk,(row+3*i)%5);
        if(i<10) {
            const p=x+bay/2;
            f.box(p,1.05,.42,12.08,.119,.068,'#eae4d2');
            if(i===2||i===6||i===9) f.box(p,0,.113,13.28,.256,.15,'#6b5551');
        }
    }
    f.box(f.span/2,12.93,f.span,.24,.349,.38,chalk);
}

// Four exposed roof planes wrap the top of the wing. The visible front
// slope is interrupted by six full-depth dormers. Keep it opaque behind them.
function mansard(f) {
    const top=f.top, left=-4.5,right=f.span+4.5;
    const at=(x,y,z)=>{const [u,v]=f.point(x,z);return [u,f.base+top+y,v]};
    const edge=[[.26,-.04],[-1.29,3.22],[-7,3.9],[-12.92,3.22],[-14.38,-.04]];
    for(let j=0;j<edge.length-1;j++) {
        const [d,y]=edge[j],[e,h]=edge[j+1];
        f.quad(at(left,y,d),at(right,y,d),at(right,h,e),at(left,h,e),j===1?'#954036':burgundy);
        for(const x of [left,right]) {
            const side=[at(x,-.15,d),at(x,-.15,e),at(x,h,e),at(x,y,d)];
            f.quad(...(x===left?side.reverse():side),burgundy);
        }
    }
    for(let k=0;k<6;k++) {
        const x=f.span*(k+.5)/6;
        f.box(x,top+.05,3.02,2.93,.268,1.64,chalk);
        glazing(f,x,top+.48,2.66,1.92,3,chalk,k,.31);
        f.box(x,top+2.96,3.22,.14,.428,1.88,'#6d3530');
    }
    f.box(f.span/2,top-.12,right-left,.15,.42,.37,'#6b4d43');
}

function oldWing(f) {
    face(f,'#c3ae8c');
    const step=f.span/4;
    f.box(f.span/2,f.low,f.span,1.71-f.low,.11,.122,'#9b8b7a');
    for(let i=0;i<4;i++) {
        const x=step*(i+.5);
        for(let k=0;k<4;k++) for(let j=0;j<5;j++) {
            if((j+k+i*3)%5>k) f.panel(x+(j-2)*.41+(k%2)*.186,1.16+k*.161,.39,.143,.137,
                ['#985744','#ab6851','#b97e61'][(k+j)%3]);
        }
        glazing(f,x,.19,1.97,1.03,3,steel,4,.16);
        for(let row=0;row<3;row++) glazing(f,x,2.34+3.75*row,2.92,2.77,4,steel,i+row);
        for(let j=-4;j<=4;j++) {
            f.panel(x+j*.2,.198,.034,1.06,.217,steel);
            f.panel(x+j*.305,2.32,.038,2.78,.246,'#28292a');
        }
        if(i<3) f.box((i+1)*step,1.78,.83,11.42,.18,.146,'#d6c6ad');
    }
    f.box(f.span/2,12.95,f.span+.34,.31,.51,.54,'#716156');
    air(f,step,4.89,.18);
    air(f,step*2,5.14,.18);
}

function entrance(f) {
    face(f,chalk);
    f.box(f.span/2,f.low,f.span,.45-f.low,.093,.121,ash);
    const oak='#805136';
    glazing(f,4.18,.98,1.64,4.29,1,oak,2);
    glazing(f,11.39,.98,4.61,4.29,2,oak,3);
    f.box(6.91,.035,1.83,5.24,.124,.097,oak);
    surface(f,6.91,3.24,1.62,1.88,.162,chalk,6,563,122,814);
    for(const x of [6.49,7.33]){
        for(let j=0;j<2;j++)f.box(x,.28+j*1.45,.664,1.215,.158,.041,'#a57450');
        f.box(x<7?6.79:7.03,1.31,.054,.46,.219,.078,'#c2a071');
    }
    f.box(6.91,-.05,2.02,.21,.43,.46,'#d5d1be');
    f.box(f.span/2,5.65,f.span,.24,.216,.23,'#cfbfa6');
    for(const x of [3.61,12.57]) {
        f.box(x,5.98,3.34,6.69,.664,.694,'#e6dcb4');
        for(let k=0;k<2;k++)glazing(f,x,6.56+k*3.34,1.69,2.22,2,oak,k,.732);
        f.box(x,5.87,3.56,.21,.79,.82,chalk);
    }
    for(const x of [7.07,9.1])glazing(f,x,6.51,1.68,4.92,2,oak,0);
    for(let i=0;i<13;i++)f.box(5.41+.44*i,6.02,.115,1.07,.81,.155,chalk);
    for(const y of [5.9,7.04])f.box(f.span/2,y,5.65,.16,.9,.95,chalk);
    f.box(f.span/2,12.9,f.span,.29,.35,.38,chalk);
}

function side(f,outer) {
    face(f,'#e0d4a9');
    const n=outer?3:2;
    if(!outer) {
        f.box(f.span/2,f.low,f.span,5.05-f.low,.112,.13,'#d4cec0');
        for(let j=0;j<11;j++)f.panel(f.span/2,.2+j*.42,f.span,.025,.139,'#a99f8e');
    }
    for(let i=0;i<n;i++) {
        const x=f.span*(i+.5)/n;
        f.box(x,5.27,3.27,7.72,.27,.31,'#e4decb');
        for(let j=0;j<2;j++)glazing(f,x,6.05+3.51*j,1.75,2.53,2,'#644633',i,.32);
    }
    for(const x of [.12,f.span-.12]) f.box(x,0,.118,13.21,.2,.15,burgundy);
    for(const y of [5.06,12.88]) f.box(f.span/2,y,f.span,.21,.39,.416,chalk);
}

function gate(f,ctx) {
    const gap=7.4, span=(f.span-gap)/2;
    for(const start of [0,f.span-span]){
        f.box(start+span/2,-.25,span,.8,.09,.28,chalk);
        ctx.poly([f.point(start,-.25),f.point(start+span,-.25),f.point(start+span,.2),f.point(start,.2)],
            {y0:f.base-.25,y1:f.base+2.29,prop:true});
        for(let k=0;k<2;k++) f.box(start+span/2,1.28+.56*k,span,.024,-.021,.04,steel);
        for(let k=0;k<6;k++){
            const [x,z]=f.point(start+(k+.5)*span/6,-1.25);
            f.batch.sphere(x,f.base+.56,z,.81,.52+.09*(k%3),.78,
                ['#485533','#697046','#52603d'][k%3],'paint',7,4);
        }
        for(let k=0;k<=3;k++){
            const x=start+.2+(span-.4)*k/3;
            f.box(x,.5,.4,1.73,.16,.4,'#e6e3d9');
            f.box(x,2.21,.476,.082,.2,.48,chalk);
        }
    }
    for(const x of [span+.36,span+gap-.36]) {
        f.box(x,-.18,.29,1.19,-.38,.37,'#cc601c');
        f.box(x,1,.31,.065,-.36,.403,steel);
        ctx.poly([f.point(x-.15,-.75),f.point(x+.15,-.75),f.point(x+.15,-.38),f.point(x-.15,-.38)],
            {y0:f.base-.18,y1:f.base+1.065,prop:true});
    }
}

// This is the east-west roof at the back, not the red gable at the gate.
// Only its roof has a reliable finish. Retain the unsurveyed wall fallback.
function twoToneRoof(batch,b,v) {
    const [a,e,c,d]=b.poly;
    const mid=(p,q)=>p.map((x,i)=>(x+q[i])*.5);
    const l=mid(a,d),r=mid(e,c);
    for(const [p,q,u,w] of [[d,c,l,r],[e,a,r,l]]) {
        const at=(f,k,y)=>[f[0]+(k[0]-f[0])*y,v.h+.018,f[1]+(k[1]-f[1])*y];
        const peak=t=>{const point=at(u,w,t);point[1]+=1.41;return point};
        for(let j=0;j<48;j++){
            const t=j/48,z=(j+1)/48;
            const blue=(p===d?j:47-j)<24;
            const c=blue?(j%2?'#94a1a3':'#8b9b9e'):(j%2?'#a85747':'#ac5b4c');
            batch.quad(at(p,q,t),at(p,q,z),peak(z),peak(t),c,'paint');
        }
        const [x,y,z]=peak(1);
        batch.quad([q[0],v.h-.01,q[1]],[w[0],v.h-.01,w[1]],[x,y,z],
            [q[0],v.h+.018,q[1]],'#685d55','paint');
        batch.quad([u[0],v.h-.01,u[1]],[p[0],v.h-.01,p[1]],[p[0],v.h+.018,p[1]],peak(0),'#685d55','paint');
    }
}

export function addSabinelorEight(ctx,finish) {
    if(ctx.data.id!=='buc-parliament')return;
    const volumes=ctx.extras.buildings?.geometryCache?.volumes;
    if(!volumes)return;
    const batch=new GeoBatch(), ids=[];
    for(const [id,profile] of Object.entries(SABINELOR_EIGHT)){
        const b=ctx.data.buildings.find(b=>b.id===id);
        if(!b || ctx.skipBuildings.has(id) || !profile.original(b) || b.estimatedHeight!==profile.h ||
            b.reviewedFloors!==profile.floors || b.estimatedRoof!==profile.roofShape) continue;
        const v=volumes.find(v=>v.source===id);
        if(!v || v.residual || v.h!==v.roofTop || Math.abs(v.h-v.datum-profile.h)>.001)continue;
        if(id==='w1449982765') twoToneRoof(batch,b,v);
        else {
            const colour=spotWallColour(b);
            if(!colour)continue;
            const wall=(i,j)=>Object.assign(streetWall(batch,b.poly[i],b.poly[j],v.datum,true),
                {low:v.minH-v.datum,top:profile.h,colour,batch,ochre:i===2});
            const long=wall(12,11);
            middle(long);
            mansard(long);
            oldWing(wall(2,1));
            entrance(wall(8,7));
            side(wall(7,6),true);
            side(wall(9,8),false);
            gate(wall(1,8),ctx);
            for(const [a,b] of [[2,1],[1,8],[8,7]])paving(wall(a,b),ctx);
        }
        ids.push(id);
    }
    if(!ids.length)return;
    const matOverrides=ids.includes('w387423782')?{finish:finish??poianaFinish('sabinelor-masonry')}:{};
    const group=batch.build('sabinelor-eight',{castShadow:false,matOverrides});
    group.userData.ids=ids;
    ctx.add(group);
}
