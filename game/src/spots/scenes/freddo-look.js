// Primary photo references: freddo.ro freddo-hero.jpeg, DSC_9986 and DSC00466.
// All geometry/textures below are procedural; no reference pixels are shipped.
import * as THREE from '../../../vendor/three.module.min.js';
import {GeoBatch,canvas,canvasTexture,distPolyline,inPoly,polyArea} from '../kit.js';
import {facadeToward,signAtlas} from '../buc.js';
import {sourceRecord} from '../source-buildings.js';
import { lipscaniLayout } from '../shop-pane.js';
import { oldTownShopMaterial } from '../old-town-shop-material.js';

export function freddoFrontagePlan(ctx){
    const p=ctx.data.pois.find(p=>p.id==='n1416523788');if(!p)return null;let q=null;
    for(const w of ctx.data.ways.filter(w=>w.name==='Strada Smârdan')){const d=distPolyline(p.x,p.z,w.pts);if(!q||d.d<q.d)q=d;}
    const f=q&&facadeToward(ctx.data,p.x,p.z,q.cx,q.cz);if(!f)return null;
    let edge=null;for(let i=0;i<f.b.poly.length;i++){const a=f.b.poly[i],b=f.b.poly[(i+1)%f.b.poly.length],d=distPolyline(f.x,f.z,[a,b]);if(!edge||d.d<edge.d)edge={a,b,d:d.d};}
    const L=Math.hypot(edge.b[0]-edge.a[0],edge.b[1]-edge.a[1]),ux=(edge.b[0]-edge.a[0])/L,uz=(edge.b[1]-edge.a[1])/L;
    return{...f,...edge,building:f.b,L,ux,uz,source:f.b.id,poi:p.id,opening:{source:f.b.id,a:edge.a,b:edge.b,y0:0,y1:4.3,relative:true,foundation:true}};
}

// ---------------------------------------------------------------------------- Old Town shopfronts
// The shared 3D kit supplies merchandise and furniture. Painting only the frame and
// distant glazing here keeps that geometry aligned with the door and awning.
const FASCIA=['#1f3a2e','#5a1f22','#1d2023','#23324a','#3b2a1e','#e6dcc6','#2c4a44','#4a1d33'];
const AWNING=[['#7d1f22','#e9e1cf'],['#1f4a36','#e6dfcc'],['#2a3550','#e3dccb'],null];
function drawShopBay(g,e,x0,y0,k){
    const layout=lipscaniLayout(k),{door}=layout,fas=FASCIA[(k*5+1)%8];
    const aw=layout.awning?AWNING[(k>>1)%3]:null,frame=k%3===0?'#24282a':k%3===1?fas:'#3a3128';
    // plaster (tinted by the building colour), piers, cornice
    g.fillStyle='#efe8da';g.fillRect(x0,y0,256,256);
    for(const px of [x0,x0+246]){g.fillStyle='#f4eee2';g.fillRect(px,y0,10,256);g.fillStyle='rgba(0,0,0,.12)';g.fillRect(px===x0?px+9:px,y0,1.5,256);}
    g.fillStyle='#f6f1e6';g.fillRect(x0,y0,256,11);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(x0,y0+11,256,3);
    // fascia: painted board with a gilt line, blank
    g.fillStyle=fas;g.fillRect(x0+10,y0+16,236,40);g.strokeStyle='#b99a5b';g.lineWidth=2;g.strokeRect(x0+15,y0+20,226,32);
    g.fillStyle='rgba(255,255,255,.07)';g.fillRect(x0+10,y0+16,236,6);
    const top=y0+layout.top;
    if(aw){ // striped canvas awning with a scalloped valance
        for(let i=0;i<15;i++){g.fillStyle=aw[i%2];g.fillRect(x0+10+i*15.8,y0+58,15.8,26);}
        g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x0+10,y0+58,236,4);
        for(let i=0;i<15;i++){g.fillStyle=aw[i%2];g.beginPath();g.arc(x0+18+i*15.8,y0+84,7.9,0,Math.PI);g.fill();}
    }
    const bot=y0+226,L=x0+12,R=x0+244;
    g.fillStyle=frame;g.fillRect(L,top,R-L,bot-top);
    // openings: door (58 px = 0.9 m) and display window(s)
    const dw=58,dx=layout.dx===null?null:x0+layout.dx;
    const wins=layout.wins.map(([a,b])=>[x0+a,x0+b]);
    const tTop=top+5,tBot=top+22,gTop=tBot+5;
    // transom panes over everything
    for(let x=L+6;x<R-6;x+=29){const w=Math.min(26,R-6-x);g.fillStyle='#3c4446';g.fillRect(x,tTop,w,tBot-tTop);g.fillStyle='rgba(255,226,170,.35)';g.fillRect(x+2,tTop+2,w-4,tBot-tTop-4);}
    const tint=(ax,ay,bx,by)=>{
        const gr=g.createLinearGradient(0,ay,0,by);
        gr.addColorStop(0,'#233039'); gr.addColorStop(.58,'#5d5144'); gr.addColorStop(1,'#352b25');
        g.fillStyle=gr;g.fillRect(ax,ay,bx-ax,by-ay);
    };
    const glass=(ax,ay,bx,by)=>{g.fillStyle='rgba(150,180,190,.12)';g.fillRect(ax,ay,bx-ax,by-ay);g.fillStyle='rgba(230,240,245,.13)';g.beginPath();g.moveTo(ax+(bx-ax)*.15,ay);g.lineTo(ax+(bx-ax)*.32,ay);g.lineTo(ax+(bx-ax)*.06,by);g.lineTo(ax-(bx-ax)*.11,by);g.closePath();g.save();g.beginPath();g.rect(ax,ay,bx-ax,by-ay);g.clip();g.beginPath();g.moveTo(ax+(bx-ax)*.55,ay);g.lineTo(ax+(bx-ax)*.62,ay);g.lineTo(ax+(bx-ax)*.4,by);g.lineTo(ax+(bx-ax)*.33,by);g.fill();g.restore();};
    const lit=[];
    for(const [ax,bx] of wins){tint(ax,gTop,bx,bot-4);glass(ax,gTop,bx,bot-4);if(bx-ax>110){g.fillStyle=frame;g.fillRect((ax+bx)/2-2.5,gTop,5,bot-4-gTop);}g.fillStyle='rgba(0,0,0,.35)';g.fillRect(ax,bot-6,bx-ax,2);lit.push([ax,gTop,bx,bot-4]);}
    lit.push([L+6,tTop,R-6,tBot]);
    if(dx!==null){g.fillStyle=frame;g.fillRect(dx-3,gTop-2,dw+6,256+y0-gTop+2);tint(dx+5,gTop+3,dx+dw-5,bot+8);glass(dx+5,gTop+3,dx+dw-5,bot+8);g.fillStyle=frame;g.fillRect(dx+5,bot+8,dw-10,y0+252-bot-8);
        g.fillStyle='#c9a85a';g.fillRect(door==='r'?dx+9:dx+dw-12,gTop+60,3,26);lit.push([dx+5,gTop+3,dx+dw-5,bot+8]);g.fillStyle='#6f685d';g.fillRect(dx-4,y0+250,dw+8,6);}
    // stall riser: stone panel under the windows
    for(const [ax,bx] of wins){g.fillStyle='#a49c8e';g.fillRect(ax-2,bot,bx-ax+4,y0+256-bot);g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=1.5;g.strokeRect(ax+4,bot+6,bx-ax-8,y0+256-bot-12);}
    // night: the same lit areas, brighter lamps
    for(const [ax,ay,bx,by] of lit){e.drawImage(g.canvas,ax,ay,bx-ax,by-ay,ax,ay,bx-ax,by-ay);}
    e.fillStyle='rgba(0,0,0,.35)';for(const [ax,ay,bx,by] of lit)e.fillRect(ax,ay,bx-ax,by-ay);
}
export function oldTownGlazing(ctx,plan){
    const c=canvas(1024,1024),g=c.getContext('2d'),ec=canvas(1024,1024),e=ec.getContext('2d');
    e.fillStyle='#000';e.fillRect(0,0,1024,1024);
    for(let k=0;k<16;k++)drawShopBay(g,e,(k%4)*256,Math.floor(k/4)*256,k);
    const map=canvasTexture(c,{repeat:true}),em=canvasTexture(ec,{repeat:true});
    const mat=oldTownShopMaterial(map,em);
    ctx.extras.buildings.group.traverse(o=>{if(o.isMesh&&o.material?.name==='facade-bucshop')o.material=mat;});
    if(!plan)return;
    const record=sourceRecord(plan.building,0,ctx.ground),y=record.datum;plan.baseY=y;
    const b=new GeoBatch(),P=(u,h,d=.04)=>[plan.a[0]+plan.ux*u+plan.nx*d,y+h,plan.a[1]+plan.uz*u+plan.nz*d],n=5,bay=plan.L/n;
    const glass=new THREE.MeshStandardMaterial({color:'#a9c1bc',transparent:true,opacity:.105,roughness:.13,metalness:.12,depthWrite:false,side:THREE.DoubleSide});
    b.quad(P(0,record.bottom-y),P(plan.L,record.bottom-y),P(plan.L,.18),P(0,.18),'#38382f','stone');b.quad(P(0,3.75),P(plan.L,3.75),P(plan.L,4.3),P(0,4.3),'#252821','metal');
    for(let i=0;i<n;i++){const a=i*bay+.12,z=(i+1)*bay-.12;b.quad(P(a,.18),P(z,.18),P(z,3.75),P(a,3.75),'#ffffff','freddoGlass');}
    for(let i=0;i<=n;i++){const [x,h,z]=P(i*bay,0,.08);b.box(x,h,z,.12,3.92,.14,'#22231f','metal',Math.atan2(plan.nx,plan.nz));}
    for(const h of [.12,3.74,4.1])b.rod(P(.02,h,.08),P(plan.L-.02,h,.08),h===4.1?.07:.035,'#a7864f','metal',6);
    ctx.add(b.build('freddo-source-glazed-front',{castShadow:false,matOverrides:{freddoGlass:glass}}));
    // The name board hangs in the top of the glazing (just under its top band, where the terrace roof does not hide it), in
    // the end bay: the first-floor balcony stands on the middle window bays (up to three, as the facade draws them).
    const nb=Math.max(1,Math.round(plan.L/3.3)),bw=plan.L/nb,sw=Math.min(3.2,bw-.35),[sx,,sz]=P(plan.L-bw/2,0,.2);
    const sign=signAtlas([{x:sx,y:y+3.42,z:sz,yaw:Math.atan2(plan.nx,plan.nz),w:sw,h:.6,text:'Freddo',bg:'#1e201d',fg:'#f5edda',font:q=>`italic 700 ${q}px Georgia, serif`,border:false}],{name:'freddo-official-name',night:.8});if(sign)ctx.add(sign);
}

export function freddoRoomDetails(ctx,b,{building,Q,floor,barX,barZ,djX,djZ,front}){
    const gold=new THREE.MeshStandardMaterial({color:'#b99555',roughness:.32,metalness:.72}),glow=new THREE.MeshStandardMaterial({color:'#e3bd76',emissive:'#ffc66d',emissiveIntensity:.65,roughness:.38}),mirror=new THREE.MeshStandardMaterial({color:'#7d6a4c',roughness:.18,metalness:.88}),ceiling=new THREE.MeshStandardMaterial({color:'#141713',roughness:.95,metalness:0}),duct=new THREE.MeshStandardMaterial({color:'#4c514a',roughness:.6,metalness:.55});
    const p=polyArea(building.poly)>0?building.poly:[...building.poly].reverse();
    for(let i=0;i<p.length;i++){const a=p[i],z=p[(i+1)%p.length],L=Math.hypot(z[0]-a[0],z[1]-a[1]),ux=(z[0]-a[0])/L,uz=(z[1]-a[1])/L,nx=-uz,nz=ux;
        const V=(u,h,d=.055)=>{const [x,zz]=Q(a[0]+ux*u+nx*d,a[1]+uz*u+nz*d);return[x,floor+h,zz];};
        for(const h of [1.05,3.25,4.02])b.rod(V(.05,h),V(L-.05,h),.026,'#bc9655','freddoGold',6);
        if(front&&distPolyline(front.x,front.z,[a,z]).d<.01)continue;
        for(let u=.2;u<L-1;u+=2.8){const e=Math.min(L-.2,u+2.6);b.quad(V(u,1.16),V(e,1.16),V(e,3.12),V(u,3.12),'#665840','freddoMirror');
            b.rod(V(u,1.35,.07),V(e,2.9,.07),.009,'#edc079','freddoGlow',4);b.rod(V(u,2.85,.075),V(e,2,.075),.008,'#edc079','freddoGlow',4);}
    }
    for(const z of [50,54,58,62]){const xs=[];for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];if((a[1]>z)!==(c[1]>z))xs.push(a[0]+(c[0]-a[0])*(z-a[1])/(c[1]-a[1]));}xs.sort((a,b)=>a-b);if(xs.length<2)continue;const A=Q(xs[0]+.1,z),B=Q(xs.at(-1)-.1,z);b.rod([A[0],floor+4.02,A[1]],[B[0],floor+4.02,B[1]],.075,'#1e211f','metal',6);}
    for(const x of [10,18]){const A=Q(x,51),B=Q(x,60);b.rod([A[0],floor+3.78,A[1]],[B[0],floor+3.78,B[1]],.13,'#55534b','freddoDuct',10);}
    for(const x of [11.5,16.5])for(let j=0;j<11;j++){const z=49.9+j*1.18;if(!inPoly(x,z,p))continue;const [px,pz]=Q(x,z);b.sphere(px,floor+3.55-.08*Math.sin(j*.7),pz,.025,.035,.025,'#f2cc85','freddoGlow',6,4);if(j){const [ax,az]=Q(x,z-1.18);b.rod([ax,floor+3.65,az],[px,floor+3.65,pz],.006,'#272a24','metal',3);}}
    for(let i=0;i<15;i++){const x=13.4+(i%5)*.22,z=53.5+Math.floor(i/5)*.22,h=.58+(i*7%6)*.12,[px,pz]=Q(x,z);b.cyl(px,floor+4.05-h,pz,.055,h,'#b69450','freddoGold',8);b.cyl(px,floor+4.05-h-.025,pz,.051,.025,'#f2c57c','freddoGlow',8);}
    for(const [x,z] of [[8.6,61],[15.2,54.4],[14.5,58.3],[19.5,52.5],[18.5,61.5]])if(inPoly(x,z,p)){const [px,pz]=Q(x,z);b.cyl(px,floor,pz,.055,1.03,'#252725','metal',8);b.cyl(px,floor+1.03,pz,.46,.055,'#795634','wood',16);for(const side of [-1,1]){b.cyl(px+side*.18,floor+1.09,pz,.035,.16,'#92704d','glass',8);b.cyl(px+side*.18,floor+1.25,pz,.039,.015,'#c1b18e','glass',8);}ctx.circle(px,pz,.46,1.1,{y:floor});}
    for(const h of [1.5,2.15]){b.box(barX-.15,floor+h,barZ,.3,.055,5.5,'#302a21','wood',.25);for(let i=0;i<16;i++){const z=barZ-2.45+i*.32;b.cyl(barX-.16,floor+h+.05,z,.036,.22,['#64522c','#454c34','#836643','#343f40'][i%4],'glass',6);b.cyl(barX-.16,floor+h+.27,z,.018,.065,'#b69f63','metal',6);}}
    for(let i=0;i<15;i++)b.box(djX-1.8+i*.25,floor,djZ+.53,.075,1.18,.045,'#775230','wood');
    for(const [x,z]of[[7.5,54],[8,61],[19.8,48.5]])for(let i=0;i<12;i++){const a=i*2.4,r=.12+(i%3)*.1,[px,pz]=Q(x+Math.cos(a)*r,z+Math.sin(a)*r);b.sphere(px,floor+3.3-(i%5)*.1,pz,.14,.08,.2,['#294a37','#345941','#46684a'][i%3],'paint',5,4);}
    return{freddoGold:gold,freddoGlow:glow,freddoMirror:mirror,freddoCeiling:ceiling,freddoDuct:duct};
}
