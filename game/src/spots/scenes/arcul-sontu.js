// One building on two OSM rings, as documented in research/arcul-sontu.md.
// All horizontal positions follow the existing Șonțu and Prezan edges.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const north='w282198619', south='w533579295';
const footprint={
    [north]:[[307.4,1],[307.9,27.2],[333.2,26.8],[332.4,3.1],[324.7,-4.5]],
    [south]:[[307.9,27.2],[333.2,26.8],[333.7,47.9],[308.4,48.2]]
};
const cream='#dbd0bd', stucco='#eeedeb', green='#143d36', ledge='#cfcfc9';
const ivory='#e8e2d4', zinc='#afb1b2', shade='#7c7874', dark='#262a2c';

function verified(ctx,id) {
    const b=ctx.data.buildings.find(b=>b.id===id);
    if (!b || ctx.skipBuildings.has(id) || b.part || b.hasParts || b.h!=null || b.lv!=null ||
        b.minH!=null || b.minLv!=null || b.estimatedHeight!==19 || b.reviewedFloors!==6 ||
        b.estimatedRoof!=='flat' || b.roofH!=null || b.roof || b.roofTags ||
        b.mat || b.c || b.shop || b.amenity || b.poly.length!==footprint[id].length ||
        !b.poly.every(([x,z],i)=>x===footprint[id][i][0] && z===footprint[id][i][1])) return;
    if(id===north ? b.inventoryPin!==8473 || b.k!=='office' : b.k!=='yes') return;
    const v=ctx.extras.buildings.geometryCache?.volumes.find(v=>v.source===id);
    if (v && !v.residual && Math.abs(v.h-v.datum-19)<.001 && v.h===v.roofTop) return { b,v };
}

// One small sheet holds stained render, stone courses, the two entrance
// numbers and small repeatable details. Street geometry carries the depth.
function atlas() {
    const sheet=canvas(512,512),g=sheet.getContext('2d'),r=rng(8473);
    const pixels=g.getImageData(0,0,512,256);
    for(let i=0;i<pixels.data.length;i+=4) {
        pixels.data.fill(r.range(231,264),i,i+3);
        pixels.data[i+3]=255;
    }
    g.putImageData(pixels,0,0);
    for(let j=0;j<310;j++) {
        g.fillStyle='rgba(118,111,98,.087)';
        const x=r()*512;
        g.fillRect(x,0,r()*7,3+Math.pow(r(),3)*69);
        g.fillRect(x,129,r()*12,r()*23);
    }
    g.fillStyle='#cecbc4';
    g.fillRect(0,195,512,2);
    for(let j=0;j<9;j++)g.fillRect(j*62+(j%2?27:5),j%2?196:129,1,64);
    // Embassy plaques and the flag visible over the northern entrance.
    g.fillStyle='#e8e1cd';g.fillRect(0,198,352,57);
    g.fillStyle='#4e3928';g.font='bold 23px sans-serif';g.textAlign='center';
    g.fillText('Ambasada Republicii Peru',176,222);
    g.fillText('Ambasada Republicii Chile',176,249);
    g.fillStyle='#b82035';g.fillRect(389,183,111,74);
    g.fillStyle='#f5f1e7';g.fillRect(389,183,74,37);
    g.fillStyle='#233e75';g.fillRect(463,183,37,37);
    g.fillStyle='#ffffff';g.beginPath();
    for(let j=0;j<10;j++) {
        const a=j*Math.PI/5, radius=j%2?5.2:12;
        g.lineTo(481.5+Math.sin(a)*radius,201.5-Math.cos(a)*radius);
    }
    g.fill();
    // Stainless-steel rail with three intermediate posts.
    g.fillStyle='#e7e9ed';
    g.fillRect(0,265,512,6);
    g.fillRect(0,294,512,4);
    for(let i=0;i<5;i++)g.fillRect(2+i*126,269,4,104);
    g.fillStyle='#edece7';
    g.fillRect(0,381,512,58);
    g.fillStyle='#33332d';g.font='bold 45px sans-serif';g.textAlign='center';
    g.fillText('8',55,425);
    g.fillText('10–12',216,425);
    g.font='bold 27px sans-serif';g.fillText('Eau de Web',403,419);
    g.fillStyle='#dedbd1';g.fillRect(0,446,512,66);
    g.fillStyle='#9e9fa0';
    for(let i=0;i<64;i++)g.fillRect(i*8,446,2,66);
    const m=new MeshStandardMaterial({map:canvasTexture(sheet),vertexColors:true,roughness:.9,alphaTest:.36});
    m.name='sontu-render';
    return m;
}

function point(f,x,y,d) {
    const [X,Z]=f.point(x,d);
    return [X,f.base+y,Z];
}

function trim(f,x,y,w,h,d,c,u,v,U,V) {
    const l=x-w/2,r=x+w/2;
    f.batch.quad(point(f,l,y,d),point(f,r,y,d),point(f,r,y+h,d),point(f,l,y+h,d),c,'finish',
        [u/512,1-V/512,U/512,1-V/512,U/512,1-v/512,u/512,1-v/512]);
}

// Sill, soffit and two returns. Keep the source wall behind every opening.
function recess(f,x,y,w,h,d,back) {
    const l=x-w/2,r=x+w/2,t=y+h;
    const a=point(f,l,y,d),b=point(f,r,y,d),c=point(f,r,t,d),e=point(f,l,t,d);
    const A=point(f,l,y,back),B=point(f,r,y,back),C=point(f,r,t,back),E=point(f,l,t,back);
    f.quad(a,b,B,A,ledge);
    f.quad(E,C,c,e,shade);
    f.quad(a,A,E,e,'#bbb7af');
    f.quad(B,b,c,C,'#d5d1c7');
}

const reflected=['#8d9d9f','#50616a','#889395','#5d7177','#45554f','#84969b','#4b595b'];
function panes(f,x,y,w,h,d,n,seed,frame=green) {
    const dx=w/n;
    f.panel(x,y,w,h,d,frame);
    for(let i=0;i<n;i++) {
        const X=x-w/2+(i+.5)*dx, k=i+seed;
        const width=dx-(i===0||i===n-1?.124:.084);
        if(k%6===1 || k%9===4)
            trim(f,X,y+.061,width,h-.127,d+.016,k%3?'#a6adb2':'#858c8f',1,448,154,509);
        else f.panel(X,y+.061,width,h-.127,d+.016,
            (_,Y)=>Y>f.base+y+h*.5?reflected[k%7]:'#303c3b');
    }
}

function embassyFlag(f) {
    f.box(.569,14.51,.042,2.403,.906,.042,zinc);
    const cloth=(i,t)=>point(f,.564-i*.267,15.609-.286*(i/6)+t*1.062,
        .892+.124*Math.sin(i*1.19));
    for(let i=0;i<6;i++) {
        const a=cloth(i+1,0), b=cloth(i,0), c=cloth(i,1), d=cloth(i+1,1);
        const l=(498-(i+1)*17.8)/512,r=(498-i*17.8)/512;
        f.batch.quad(a,b,c,d,'#ffffff','finish',[l,.502,r,.502,r,.639,l,.639]);
        f.batch.quad(b,a,d,c,'#ffffff','finish',[r,.502,l,.502,l,.639,r,.639]);
    }
}

function entrance(f,x,w,eight) {
    // White aluminium entry doors under the recessed upper lights.
    f.panel(x,.126,w,2.961,.117,'#aba293');
    const door=Math.min(2.14,w-1.001);
    panes(f,x,.192,door,2.41,.146,4,2,'#d4d2c6');
    for(let i=0;i<4;i++)f.panel(x,.359+i*.618,door,.063,.183,ivory);
    for (const s of [-1,1])f.box(x+s*.09,.915,.036,.521,.283,.075,zinc);
    f.box(x,-.183,w,.4,1.173,1.206,ivory);
    f.box(x,-.178,w-.11,.299,1.494,.376,ivory);
    f.panel(x,2.593,w,.433,.188,'#d4cbb9');
    panes(f,x,3.044,w-.27,.956,.129,4,7);
    f.box(x,2.813,w,.223,.882,.915,cream);
    const plaque=x+w/2+.26;
    if(eight) {
        trim(f,plaque,1.852,.231,.251,1.157,cream,24,384,86,436);
        if (f.mapped('n5176362573','Eau de Web'))
            trim(f,x+door/2+.397,1.818,.661,.177,.182,'#ffffff',305,384,504,436);
    } else {
        trim(f,plaque,1.874,.458,.162,1.157,cream,141,384,292,436);
        if(f.mapped('n8743033293','Ambasada Republicii Peru'))
            trim(f,x-door/2-.348,1.597,.623,.119,.18,'#ffffff',0,200,351,225);
        if(f.mapped('n8743033294','Ambasada Republicii Chile')) {
            trim(f,x+door/2+.348,1.597,.623,.119,.18,'#ffffff',0,227,351,254);
            embassyFlag(f);
        }
    }
}

function hedge(f,x,w) {
    f.box(x,-.172,w,.717,.975,.89,cream);
    f.box(x,.52,w+.023,.061,.994,.939,ivory);
    // Broad irregular bases, overlapping branches and tapered tips.
    for (let i=0;i<5;i++) {
        const mid=x+(i-2)*w*.186, top=1.886+.145*Math.sin(x+i);
        const tip=(k,j)=>{
            const a=k*2*Math.PI/6, jitter=Math.sin(k*4.95+mid*7+j*5);
            const r=[.364,.398,.292,.067][j]*(1+.19*jitter);
            return point(f,mid+r*Math.cos(a),.558+top*[0,.29,.688,1][j]+.071*jitter,
                .63-r*Math.sin(a));
        };
        for(let j=0;j<3;j++)for(let k=0;k<6;k++) {
            const leaf=(k+j+i)%3===1?'#3c532a':j===0?'#293e22':'#4d5d34';
            f.quad(tip(k,j),tip((k+1)%6,j),tip((k+1)%6,j+1),tip(k,j+1),leaf);
        }
    }
}

function colonnade(ctx,f,eight) {
    const n=eight?5:6,step=(f.span-.563)/n, centre=f.span/2;
    f.box(centre,4.082,f.span,1.144,1.136,1.161,cream);
    trim(f,centre,4.096,f.span,1.12,1.149,ivory,2,126,379,197);
    f.panel(centre,5.14,f.span,.065,1.163,ivory);
    // Pave only the verified street edges in front of the openings.
    const clear=[0,.25,.5,.75,1].every(t=>!ctx.onRoad(...f.point(f.span*t,3.71),.39));
    if(clear) {
        f.box(centre,f.bottom,f.span,.084-f.bottom,3.71,3.76,'#928e89');
        f.box(centre,f.bottom,f.span,.098-f.bottom,3.821,.136,'#bbbbb1');
    }
    const collider=(x,w,d)=>{
        const [X,Z]=f.point(x,d/2);
        ctx.box(X,Z,w/2,d/2,f.yaw,{prop:true,h:4.12});
    };
    for(let i=0;i<=n;i++) {
        const x=.2815+i*step;
        f.box(x,f.bottom,.563,4.091-f.bottom,1.141,1.167,cream);
        collider(x,.563,1.141);
        if(i===n) break;
        const u=x+step/2,w=step-.563;
        if(i===0) entrance(f,u,w,eight);
        else if(i===n-1 || (!eight && i===2)) {
            f.panel(u,0,w,4.073,.119,'#45433e');
            f.panel(u,.043,w*.765,2.951,.134,dark);
            for(let j=0;j<11;j++)f.panel(u,.207+j*.252,w*.753,.017,.151,'#575753');
        } else {
            for(let j=0;j<7;j++) f.panel(u,j*.4,w,.021,.126,shade);
            panes(f,u,2.752,w-.11,1.279,.152,4,i*3);
            f.box(u,2.612,w,.143,.44,.458,cream);
            if(eight) {
                hedge(f,u,w-.052);
                collider(u,w,1.011);
            } else {
                f.box(u,f.bottom,w,.476-f.bottom,.529,.543,cream);
            }
        }
    }
}

function balcony(f,x,y,w,j) {
    f.panel(x,y,w,2.115,.119,'#736e68');
    recess(f,x,y,w,2.115,.538,.112);
    panes(f,x+w*.104,y+.214,w*.713,1.816,.151,3,2*j+2);
    if(j!==0) {
        f.box(x-w*.286,y+.09,w*.267,.452,.407,.257,'#594e47');
        trim(f,x,y,w,.832,.521,'#ffffff',0,261,512,376);
    }
}

function upper(f,eight) {
    // The continuous strips have narrow green mullions and terminate
    // before the balcony stacks. The bottom strip sits above the stone.
    const w=f.span,x=w/2,mid=eight?w*.567:w*.648;
    const flank=(w-mid)/2, opening=flank-.898;
    const dy=3.082;
    f.box(x,5.076,w,9.56,.089,.112,stucco);
    for(let j=0;j<3;j++) {
        const y=5.271+j*dy;
        const sill=y+.544, glassH=1.542;
        f.box(x,y,mid+.525,.545,.536,.56,stucco);
        f.box(x,sill+glassH,mid+.525,.187,.534,.566,stucco);
        panes(f,x,sill,mid,glassH,.454,eight?10:14,j*3);
        recess(f,x,sill,mid,glassH,.537,.433);
        for(const sign of [-1,1]) {
            const u=x+sign*(mid/2+flank/2);
            balcony(f,u,y,opening,j);
            for(const s of [-1,1]) f.box(u+s*(opening/2+.229),y,.459,2.128,.542,.575,stucco);
        }
        f.box(x,y+2.113,w,dy-2.108,.548,.578,stucco);
        trim(f,x,y+2.121,w,dy-2.138,.563,stucco,3,3,506,124);
    }
    if(!eight) {
        f.box(w*.395,10.371,.803,.533,.89,.436,'#bab9b0');
        for(let i=0;i<5;i++)f.panel(w*.392,10.432+i*.083,.543,.043,.903,'#797971');
    }
}

function awning(f,l,r,colour,striped=false) {
    const a=point(f,l,15.824,1.462), b=point(f,r,15.824,1.462);
    const c=point(f,r,16.574,.183), d=point(f,l,16.574,.183);
    f.quad(a,b,c,d,colour);
    f.quad(d,c,b,a,shade);
    f.box((r+l)/2,15.715,r-l,.113,1.47,.047,colour);
    if (striped) for(let x=l+.247;x<r-.07;x+=.292)
        f.quad(point(f,x,15.842,1.462),point(f,x+.034,15.842,1.462),
            point(f,x+.034,16.592,.183),point(f,x,16.592,.183),ivory);
}

function terrace(f,eight) {
    // The original flat solid continues to 19 m. Model recession through
    // the projecting railing and shade frame, leaving the roof unchanged.
    const w=f.span,x=w/2, top=f.top;
    f.panel(x,14.49,w,top-14.49,.092,stucco);
    panes(f,x,14.558,w-.433,1.903,.116,eight?14:17,eight?3:7,'#777572');
    f.box(x,14.411,w,.136,.998,1.024,ledge);
    trim(f,x,14.53,w,.424,.951,'#ffffff',0,262,511,374);
    f.box(x,16.694,w,.334,.334,.351,ledge);
    panes(f,x,17.142,w*.866,1.21,.136,eight?13:11,6,'#b7b5b2');
    f.box(x,top-.133,w,.136,.203,.23,ivory);
    if(eight) {
        awning(f,.27,w*.283,'#dddcd5');
        awning(f,w*.286,w*.56,'#e6e5e1');
        awning(f,w*.597,w*.782,'#827f65',true);
        awning(f,w*.786,w-.21,'#827f65',true);
        f.box(w*.783,14.54,w*.346,.195,.872,.351,'#705446');
        for(let i=0;i<16;i++) f.panel(w*(.63+.02*i),14.68,.392,.229+.063*Math.sin(i),.862,'#4d663b');
    } else {
        f.box(w*.291,14.57,w*.26,1.982,.521,.476,'#a4abad');
        panes(f,w*.291,14.622,w*.252,1.861,.543,8,3,stucco);
        awning(f,w*.439,w*.61,'#127b72');
        awning(f,w*.613,w*.786,'#178579');
        awning(f,w*.789,w-.316,'#15756d');
    }
}

// The chamfer and north elevation return toward Constantin Prezan.
// Open upper galleries turn around the central pier above the lower panes.
function returnWall(f,chamfer) {
    const w=f.span,x=w/2;
    f.box(x,f.bottom,w,f.top-f.bottom,.078,.115,ivory);
    f.box(x,4.083,w,1.035,.524,.552,cream);
    if(chamfer) {
        f.panel(x,.231,w*.881,3.806,.105,shade);
        panes(f,x,.392,w*.72,3.31,.119,7,1,ledge);
    } else {
        f.panel(x,.396,w*.891,3.688,.137,'#766860');
        panes(f,w*.326,.477,w*.422,3.553,.29,6,1,stucco);
        panes(f,w*.716,2.741,w*.246,1.136,.166,4,6);
        for(let j=0;j<4;j++) {
            const [X,Z]=f.point(w*(.569+.081*j),.527);
            f.batch.cyl(X,f.base+.433,Z,.296,1.211,'#425437','paint',6,.236);
        }
        f.box(x,.089,w*.924,.417,.883,.919,cream);
    }
    for(let j=0;j<3;j++) {
        const y=5.271+j*3.082;
        panes(f,x,y+.512,w*.883,1.673,.174,chamfer?8:12,2+j,ledge);
        f.box(x,y+2.249,w,.836,.488,.514,ivory);
    }
    for(const y of [14.456,16.846]) {
        f.panel(x,y,w,1.683,.126,'#666768');
        f.box(x,y+.002,.738,1.648,.531,.56,ivory);
        f.box(x,y+1.608,w,.505,.645,.674,ivory);
        trim(f,x,y,w,.864,.608,'#ffffff',0,262,512,375);
    }
}

export function addSontu(ctx) {
    if(ctx.data.id!=='arcul-de-triumf')return;
    const batch=new GeoBatch(), ids=[], signs=new Set();
    for(const id of [north,south]) {
        const source=verified(ctx,id);
        if(!source)continue;
        ids.push(id);
        const {b,v}=source,eight=id===south;
        const wall=(i,j)=>{
            const f=streetWall(batch,b.poly[i],b.poly[j],v.datum,true);
            f.batch=batch; f.top=v.h-v.datum; f.bottom=v.minH-v.datum;
            f.mapped=(key,name)=>{
                if(!ctx.data.pois?.some(p=>p.id===key && p.name===name)) return false;
                signs.add(key);
                return true;
            };
            return f;
        };
        const f=wall(0,eight?3:1);
        f.box(f.span/2,f.bottom,f.span,f.top-f.bottom,.077,.092,spotWallColour(b));
        colonnade(ctx,f,eight);
        upper(f,eight);
        terrace(f,eight);
        if(!eight) {
            returnWall(wall(4,0),false);
            returnWall(wall(3,4),true);
        }
    }
    if(!ids.length)return;
    const group=batch.build('sontu-8-12',{castShadow:false,matOverrides:{finish:atlas()}});
    group.userData.ids=ids;
    ctx.add(group);
    return signs;
}
