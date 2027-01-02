// Universitatea Națională de Muzică, Poiana Narciselor. The two street
// segments and short blank return are all on the same five-level OSM core.
// See research/cismigiu-conservatory.md for the photo and extent.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { at, face, windowBay, air } from './poiana-finish.js';

const id='w753761847';
const outline=[[-18.2,-289.1],[-15.7,-271.8],[-12.6,-270.2],[-16.5,-263.7],
    [9.2,-249.6],[17,-263.3],[22.4,-260.2],[24.5,-264],[18.9,-267.1],
    [21.3,-271.4],[2.2,-282.4],[-16,-293.1]];
const frame='#663f2c', metal='#554339', stone='#bcb2a0', silver='#d5d2c8';

function masonry(){
    const tile=canvas(256,256), g=tile.getContext('2d'), random=rng(7414);
    g.fillStyle='#866351';
    g.fillRect(0,0,256,256);
    const palette=['#bf895f','#c08459','#d39b74','#d19266','#c3835e','#ca9064','#d7a478'];
    for(let j=0;j<32;j++)for(let i=0;i<8;i++){
        const x=32*i-16*(j%2),y=j*8;
        g.fillStyle=palette[Math.floor(random()*palette.length)];
        g.fillRect(x,y,31,7);
        if(x<0)g.fillRect(x+256,y,31,7);
    }
    const m=new MeshStandardMaterial({vertexColors:true,roughness:.9,map:canvasTexture(tile,{repeat:true})});
    m.name='conservatory-brick';
    return m;
}

// Keep the local street's window and condenser UVs, but give the glazed
// foyer one continuous muted reflection across all eight divisions.
function glazing(){
    const sheet=canvas(512,512),mask=canvas(128,128),random=rng(26301);
    const g=sheet.getContext('2d'),e=mask.getContext('2d');
    g.scale(.5,.5);
    e.scale(.125,.125);
    e.fillStyle='#000';
    e.fillRect(0,0,1024,1024);
    function wash(x,y,w,h,top,bottom){
        const fill=g.createLinearGradient(x,y,x,y+h);
        fill.addColorStop(0,top);
        fill.addColorStop(1,bottom);
        g.fillStyle=fill;
        g.fillRect(x,y,w,h);
    }
    wash(0,0,1024,395,'#938f78','#314049');
    for(let i=0;i<10;i++){
        const x=i*104-14,y=42-Math.sin(i*.51)*23;
        g.fillStyle='rgba(30,34,38,.41)';
        g.fillRect(x,y,74,108);
        g.fillStyle='rgba(235,219,185,.19)';
        g.fillRect(x+4,y+2,66,47);
        g.fillRect(x-18,y+142,110,7);
        g.fillStyle='rgba(28,21,16,.31)';
        g.fillRect(i*111,0,18,372);
    }
    for(let i=0;i<210;i++){
        const w=3+random()*26;
        g.fillStyle=i%3?'rgba(33,32,27,.18)':'rgba(168,178,136,.13)';
        g.fillRect(random()*389,random()*237,w,w);
    }
    e.fillStyle='#c0884b';
    e.fillRect(0,0,1024,394);
    for(let i=0;i<6;i++){
        const x=i*128;
        wash(x,556,128,266,i%3?'#86a0b3':'#6d8796',i%2?'#454645':'#353738');
        g.fillStyle='rgba(49,45,36,.28)';
        g.fillRect(x,556,125,18+i*3);
        g.fillRect(x,556,9+i*2,266);
        if([1,3,4].includes(i)){
            e.fillStyle='#ffce8e';
            e.fillRect(x,556,128,266);
        }
    }
    g.fillStyle='#d7d1c2';
    g.fillRect(771,550,245,167);
    g.beginPath();g.arc(860,634,63,0,2*Math.PI);g.fillStyle='#696763';g.fill();
    g.fillStyle='#c2bfb5';
    for(let i=0;i<15;i++)g.fillRect(786,572+9*i,148,3);
    const m=new MeshStandardMaterial({vertexColors:true,map:canvasTexture(sheet),roughness:.64,
        emissive:'#ffffff',emissiveMap:canvasTexture(mask),emissiveIntensity:0});
    m.name='conservatory-glazing';
    m.userData.dayGlow=0;
    m.userData.nightGlow=.48;
    return m;
}

// A single warm brick face screens the generic sashes. Allow the two
// perpendicular faces to meet at the masonry corner outside the core.
function wall(f,lo,hi){
    const w=f.span+hi, t=f.top, y=f.bottom, d=.086;
    const a=(w-lo)/2.24,b=(t-y)/2.4;
    f.batch.quad(at(f,lo,y,d),at(f,w,y,d),at(f,w,t,d),at(f,lo,t,d),
        '#ffffff','brick',[0,0,a,0,a,b,0,b]);
    f.box((lo+w)/2,y,w-lo,.68-y,.109,.118,'#a39a8c');
    f.box((lo+w)/2,.64,w-lo,.071,.155,.16,stone);
    f.box((lo+w)/2,t-.17,w-lo,.17,.22,.226,'#a7a99a');
    f.panel((lo+w)/2,t-.063,w-lo,.052,.233,silver);
}

// ARCEN 7414. A shallow zigzag in the concrete runs under the whole row,
// with the thicker portion below each window. Close the upper and lower
// returns to hold a continuous silhouette when seen along the street.
function band(f,start,end,y){
    const step=(end-start)/6, rear=.078, front=.247;
    for(let j=0;j<6;j++){
        const a=start+j*step, mid=a+step/2;
        for(const [x,X,h,H] of [[a,mid,.19,.39],[mid,a+step,.39,.19]]){
            const p=(u,v,d)=>at(f,u,y+v,d);
            const l=p(x,-h/2,front),r=p(X,-H/2,front),L=p(x,h/2,front),R=p(X,H/2,front);
            f.quad(l,r,R,L,stone);
            f.quad(L,R,p(X,H/2,rear),p(x,h/2,rear),'#d5c9b7');
            f.quad(p(x,-h/2,rear),p(X,-H/2,rear),r,l,'#81796d');
        }
    }
    for(const x of [start,end]){
        const [d,D]=x===start?[rear,front]:[front,rear];
        f.quad(at(f,x,y-.095,d),at(f,x,y-.095,D),at(f,x,y+.095,D),at(f,x,y+.095,d),stone);
    }
}

function courses(f,west){
    const end=f.span-(west?1.78:0),step=end/6;
    for(let j=0;j<4;j++){
        const y=4.26+3.12*j;
        band(f,0,end,y-.42);
        for(let i=0;i<6;i++){
            const x=(i+.5)*step;
            windowBay(f,x,y,1.48,1.94,.097,2,i+2*j+(west?1:0),frame);
            f.panel(x,y+.936,1.41,.064,.154,frame);
            if(west && ((j===3 && i>=1) || (j===1 && i===5)))air(f,x-.55,y-.12,.144);
        }
    }
    for(let i=0;i<(west?3:6);i++){
        const x=(i+.5)*step;
        windowBay(f,x,1.03,1.48,2.2,.098,2,i+1,frame);
        f.panel(x,1.86,1.407,.066,.157,frame);
    }
}

function entrance(f,ctx){
    const right=f.span-1.68,w=9.61,left=right-w,x=left+w/2;
    const y=ctx.ground.heightAt(...f.point(x,1.02))-f.base+.62;
    const top=3.42, pitch=w/8;
    f.box(x,f.bottom,w,top-f.bottom,.221,.23,'#302c2b');
    // Tall shopfront-style curtain wall, with the paired doors at its left.
    for(let i=0;i<8;i++){
        const X=left+(i+.5)*pitch,u=i*126+8;
        face(f,X,y,pitch-.045,top-y-.205,.232,'#fbf4ed',u,9,u+123,369);
        f.box(X+pitch/2,y,.046,top-y,.287,.074,metal);
    }
    for(const Y of [y+.63,y+1.92,top-.209])f.panel(x,Y,w,.052,.297,metal);
    const centre=left+pitch;
    f.box(centre,y,pitch*2,2.18,.328,.117,'#a07c53');
    for(const s of [-1,1]){
        const X=centre+s*pitch/2;
        face(f,X,y+.124,pitch-.102,1.979,.34,'#bda588',71+63*s,126,187+63*s,361);
        f.box(centre+s*.116,y+.74,.029,.522,.43,.114,silver);
    }
    f.panel(left-.58,1.45,.63,.52,.148,'#254778');
    for(const v of [1.61,1.76,1.84])f.panel(left-.58,v,.457,.026,.164,silver);
    f.panel(right+.24,1.37,.311,.492,.145,'#e4dfcd');
    // Two folded standards, attached on the left jamb in the survey.
    for(const s of [-1,1]){
        const X=left-.66+s*.123, colours=s<0?['#2e487e','#f5be38','#b73736']:['#2e3e70','#3f4f86','#22345e'];
        const [A,B]=f.point(X,.44);
        f.box(X,1.39,.036,.052,.46,.38,metal);
        f.batch.cyl(A,f.base+1.39,B,.015,1.16,'#b2a48b','paint',6);
        const p=i=>at(f,X+s*(.072*i),2.53-i*.123,.44+i*.108);
        const q=i=>at(f,X+s*(.068+.15*i),1.77-i*.116,.76+i*.092);
        for(let i=0;i<3;i++){
            f.quad(p(i),q(i),q(i+1),p(i+1),colours[i]);
            f.quad(p(i+1),q(i+1),q(i),p(i),colours[i]);
        }
    }
    // Folded aluminium nose of the cantilever. Its soffit slopes up at the lip.
    f.box(x,top,w+.23,.295,1.82,1.83,'#aaa9a4');
    f.box(x,top+.294,w+.31,.074,2.061,2.081,silver);
    const a=left-.115,b=right+.115;
    f.quad(at(f,a,top,1.82),at(f,b,top,1.82),at(f,b,top+.299,2.045),at(f,a,top+.299,2.045),'#dad8d1');
    for(const [X,s] of [[a,-1],[b,1]]){
        const d=s<0?1.82:2.045,D=s<0?2.045:1.82;
        f.quad(at(f,X,top+(s>0?.284:0),d),at(f,X,top+(s<0?.284:0),D),
            at(f,X,top+.302,D),at(f,X,top+.302,d),'#bfbfbb');
    }
    for(let i=0;i<4;i++){
        const d=2.19-.326*i;
        f.box(x,f.bottom,w+.36,y-f.bottom-.139*(3-i),d,d+.02,i%2?stone:'#afa592');
    }
}

// Stop at the paired existing pavement. Do not extend tiles onto the road
// or across the neighbouring building's separate forecourt.
function apron(f,ctx){
    const point=(x,d)=>{
        const [X,Z]=f.point(x,d);
        return [X,ctx.ground.heightAt(X,Z)+.061,Z];
    };
    for(let i=0;i<16;i++){
        const a=i*f.span/16,b=(i+1)*f.span/16;
        for(let j=0;j<9;j++){
            const d=j*.927,D=d+.927;
            if([a,(a+b)/2,b].some(x=>ctx.onRoad(...f.point(x,D),.47)))break;
            f.quad(point(a,D),point(b,D),point(b,d),point(a,d),(i+j)%3?'#938e85':'#99958e');
        }
    }
}

export function addConservatory(ctx){
    if(ctx.data.id!=='cismigiu' || ctx.skipBuildings.has(id))return;
    const b=ctx.data.buildings.find(b=>b.id===id);
    if(!b || b.k!=='university' || b.lv!==5 || b.part || b.hasParts || b.h!=null ||
        b.minH!=null || b.minLv!=null || b.mat || b.c || b.roof || b.roofTags || b.roofH!=null ||
        b.poly?.length!==outline.length || !outline.every(([x,z],i)=>b.poly[i]?.[0]===x && b.poly[i]?.[1]===z))return;
    const v=ctx.extras.buildings?.geometryCache?.volumes.find(v=>v.source===id);
    if(!v || v.residual || !(Math.abs(v.h-v.datum-16.8)<.001 && v.roofTop===v.h && v.minH<v.datum))return;
    const batch=new GeoBatch();
    for(const i of [9,10,11]){
        const f=streetWall(batch,b.poly[i],b.poly[(i+1)%b.poly.length],v.datum,true);
        f.batch=batch;
        f.bottom=v.minH-v.datum;
        f.top=v.h-v.datum;
        wall(f,i===11?-.089:0,i===10?.09:0);
        if(i===11)continue;
        courses(f,i===10);
        apron(f,ctx);
        if(i===10)entrance(f,ctx);
    }
    const group=batch.build('cismigiu-conservatory',{castShadow:false,
        matOverrides:{brick:masonry(),finish:glazing()}});
    group.userData.id=id;
    ctx.add(group);
}
