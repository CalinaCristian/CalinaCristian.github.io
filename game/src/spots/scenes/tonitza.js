// Strada Nicolae Tonitza 8, 8A and 10. See research/tonitza.md.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { sourceRecord, triangulateSource } from '../source-buildings.js';
import { streetWall } from '../street-wall.js';
import { shopPane, shopPaneMaterial } from '../shop-pane.js';
import { spotWallColour } from '../wall-review.js';
import { OLD_TOWN_PROFILES } from '../old-town-profiles.js';
import { at, air, bay, face as tile, poianaFinish, windowBay, pipe } from './poiana-finish.js';

const bar='w657648664', home='w1456412452', rear='w657642920', tenant='n6943415085';
const iron='#302d2c', zinc='#535459', light='#e1d6c4', stone='#c3b7a5', oak='#805335', shadow='#6c625d';
const checks={
    [bar]:[[1,-161,136.6],[4,-164.9,127.5]],
    [home]:[[2,-152.8,122.8],[9,-146.2,113.4],[15,-139,125.6],[17,-144.5,127.8],[19,-147.2,129.6]],
    [rear]:[[1,-170.2,115.4],[2,-172.5,116.3],[5,-173.6,117.8],[7,-175,117.2]],
};

// The low wing and the house share a wall between two existing vertices.
// Only the rendering copy is split. Keep the roof facets in the native
// plan, below both eaves, so their untagged 8 m fallback cannot emerge.
export function prepareTonitza(ctx) {
    const rows=new Map(), lowParts=new Map();
    if(ctx.data.id==='buc-old-town')for(const id of Object.keys(checks)){
        const b=ctx.data.buildings.find(r=>r.id===id), p=OLD_TOWN_PROFILES[id];
        if(!b || ctx.skipBuildings.has(id) || b.k!==p.k || b.h!=null || b.lv!=null || b.minH!=null ||
            b.minLv!=null || b.part || b.holes?.length || b.roof || b.roofH!=null || b.roofTags ||
            b.estimatedHeight!==p.h || b.reviewedFloors!==p.floors || b.estimatedRoof!==p.roofShape ||
            !b.poly || !p.matches({...b,estimatedRoof:undefined}) ||
            checks[id].some(([i,x,z])=>b.poly[i][0]!==x||b.poly[i][1]!==z))continue;
        if(p.parts?.some(key=>{
            const part=ctx.data.buildings.find(r=>r.id===key);
            return !part?.part || part.h!=null || part.lv!=null || part.estimatedHeight!=null ||
                part.minH!=null || part.minLv!=null || part.roof || part.roofTags || part.roofH!=null;
        }))continue;
        for(const key of p.parts||[])lowParts.set(key,id===home?2.75:4.18);
        rows.set(id,b);
    }
    const ids=[...rows.keys()];
    const p=rows.get(home)?.poly;
    // The last three vertices describe the upper window overhang.
    // At ground level the wall runs straight from 17 back to 0.
    const main=p && [...p.slice(0,10),p[17]];
    const wing=p?.slice(9,18);
    return {ids, build(backdrop){
        if(!lowParts.size)return backdrop();
        const original=ctx.data;
        ctx.data={...original,buildings:original.buildings.map(b=>{
            if(main && b.id===home)return {...b,poly:main};
            return lowParts.has(b.id)?{...b,estimatedHeight:lowParts.get(b.id),estimatedRoof:'flat'}:b;
        })};
        try {return backdrop();} finally {ctx.data=original;}
    },finish(signs){
        if(!ids.length)return;
        const B=new GeoBatch();
        for(const b of rows.values()){
            const {datum,bottom}=sourceRecord(b.id===home?{...b,poly:main}:b,0,ctx.ground);
            const face=(i,j)=>Object.assign(streetWall(B,b.poly[i],b.poly[j],datum,true),
                {batch:B,colour:spotWallColour(b),bottom:bottom-datum});
            if(b.id===bar)wineBar(ctx,face,signs);
            if(b.id===rear)courtHouse(face);
            if(b.id===home){
                lowWing(ctx,wing,datum,face(17,15));
                oriel(face);
                if(rows.has(bar))fence(ctx,B,rows.get(bar).poly[1],p[0],signs);
            }
        }
        const group=B.build('tonitza',{castShadow:false,matOverrides:{
            'pp-shop':shopPaneMaterial(),
            finish:ctx.scene.getObjectByName('unirii-corners:finish')?.material ?? poianaFinish('tonitza-plaster'),
        }});
        group.userData={...group.userData,noFloor:true,ids};
        ctx.add(group);
        const eye=new Vector3();
        ctx.onUpdate((dt,s)=>{
            s.camera.getWorldPosition(eye);
            group.visible=(eye.x+160)**2+(eye.z-133)**2<153**2;
        });
    }};
}

function wall(f,h,d=.064){
    bay(f,f.span/2,f.bottom,f.span,h-f.bottom,d);
    f.box(f.span/2,f.bottom,f.span,.45-f.bottom,d+.046,.105,shadow);
    f.box(f.span/2,.425,f.span,.081,d+.066,.128,stone);
}

function sash(f,x,y,w,h,d,n,seed,frame=oak){
    f.box(x,y-.05,w+.218,h+.16,d,.113,stone);
    windowBay(f,x,y,w,h,d,n,seed,frame);
    f.panel(x,y+h*.71,w,.052,d+.061,frame);
    f.box(x,y+h+.065,w+.281,.058,d+.111,.191,light);
}

function canopy(f,x,y,w,d,h,c){
    const a=x-w/2,b=x+w/2;
    const corners=[at(f,a,y-h,d),at(f,b,y-h,d),at(f,b,y,.042),at(f,a,y,.042)];
    f.quad(...corners,c);
    f.quad(...corners.reverse(),shadow);
    f.box(x,y-h-.091,w,.097,d,.08,c);
}

function wineBar(ctx,face,signs){
    const f=face(0,1), mid=f.span/2, timber='#563629';
    f.colour='#dacbb5';
    wall(f,5.45);
    for(const [y,h,d,c] of [[2.42,.118,.18,stone],[2.56,.067,.19,light],[3.057,.078,.182,light],
        [4.94,.118,.171,light],[5.26,.143,.311,stone],[5.397,.096,.386,light],[5.49,.042,.435,zinc]])
        f.box(mid,y,f.span,h,d,d+.02,c);
    for(let i=0;i<5;i++){
        const x=(i+.5)*f.span/5;
        sash(f,x,i===2?2.78:3.16,1.36,i===2?1.99:1.61,.116,2,i+7,timber);
        for(const offset of [-.99,.99]){
            f.box(x+offset,2.58,.223,2.378,.148,.105,light);
            f.box(x+offset,4.843,.312,.113,.214,.141,stone);
        }
    }
    for(let i=0;i<31;i++){
        const x=(i+.5)*f.span/31;
        f.box(x,5.025,.159,.264,.242,.2,light);
        f.box(x,5.167,.177,.107,.293,.087,stone);
    }
    f.box(mid,2.578,4.65,.155,1.015,1.087,light);
    for(const s of [-1,1]){
        f.box(mid+s*1.83,2.36,.237,.244,.58,.54,stone);
        f.box(mid+s*2.214,2.72,.182,.696,1.012,.98,light);
        f.panel(mid+s*2.214,2.79,.101,.51,1.02,shadow);
    }
    for(let j=0;j<25;j++){
        const x=mid+(j-12)*.169;
        f.box(x,2.72,.029,.67,.941,.028,iron);
        f.box(x,2.982,.068,.092,.957,.043,iron);
    }
    for(const y of [2.79,3.27])f.box(mid,y,4.335,.038,.952,.054,iron);
    f.box(mid,3.38,4.68,.098,1.044,.258,light);
    // Three oak openings. The wine displays are physical rooms in the
    // near shop pass. Keep a threshold and transom on the right door.
    for(const [x,w,layout] of [[2.7,3.82,3],[8.15,3.62,13],[11.61,1.731,15]]){
        const door=layout===15, y=door ? .11 : .43;
        f.box(x,y-.056,w+.18,2.34-y,.138,.113,shadow);
        f.panel(x,y,w,2.197-y,.157,timber);
        const [X,Z]=f.point(x,.172);
        shopPane(ctx,f.batch,X,f.base+y+.072,Z,f.yaw,w-.157,2.108-y,3,layout);
        f.box(x,1.87,w,.067,.209,.068,timber);
        const n=door?2:4;
        for(let i=1;i<n;i++)f.box(x-w/2+w*i/n,y,.054,1.9-y,.199,.042,timber);
        f.box(x,y-.064,w+.153,.091,.257,.179,stone);
        if(door)f.box(x-.13,.91,.037,.3,.278,.089,'#c3a168');
    }
    if(ctx.data.pois.some(p=>p.id===tenant)){
        canopy(f,3.411,2.606,5.846,1.711,.468,'#282931');
        f.box(3.411,1.95,5.846,.22,1.716,.043,'#25262b');
        const [x,z]=f.point(3.411,1.742);
        const i=signs.findIndex(s=>s.source===tenant);
        if(i>=0)signs.splice(i,1);
        signs.unshift({source:tenant,x,z,y:f.base+2.067,yaw:f.yaw,w:3.23,h:.237,
            text:"ABEL’S    W I N E   B A R",bg:'#24252a',fg:'#f2e9d9',border:false});
        for(const u of [4.97,5.65]){
            const [a,b]=f.point(u,.582),y=ctx.ground.heightAt(a,b);
            f.batch.cyl(a,y,b,.267,.414,'#a57342','paint',10,1.13);
            f.batch.cyl(a,y+.414,b,.3,.388,'#a97442','paint',10,.88);
            for(const h of [.098,.39,.67])f.batch.cyl(a,y+h,b,h===.39?.31:.291,.04,zinc,'paint',10);
            ctx.circle(a,b,.29,.81,{prop:true});
        }
    }
    pipe(f,.229,.152,5.41);
    const side=face(1,4);
    side.colour=f.colour;
    wall(side,5.34,.138);
    for(let j=0;j<3;j++)sash(side,1.465+j*2.85,3.16,1.247,1.61,.187,2,j+2,timber);
    side.box(side.span/2,5.277,side.span,.189,.361,.386,light);
}

// One-storey return. Close the exact cut in the original ring with a
// folded zinc cap. Keep the mass from all distances, including overhead.
function lowWing(ctx,ring,base,f){
    const B=new GeoBatch(), {pts,tris}=triangulateSource(ring);
    const point=([x,z],y)=>[x,base+y,z];
    const roof=p=>point(p,3.121+Math.min(.71,Math.max(0,((p[0]+144.5)*-.37+(p[1]-127.8)*-.929)*.106)));
    for(const [i,j,k] of tris){
        const [a,b,c]=[i,j,k].map(i=>roof(pts[i]));
        B.quad(a,c,b,a,zinc,'paint');
    }
    for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length];
        B.quad(point(b,-.6),point(a,-.6),roof(a),roof(b),f.colour,'paint');
    }
    const shell=B.build('tonitza-wing',{castShadow:false});
    ctx.add(shell);
    ctx.poly(ring,{source:home,y0:base-.6,y1:base+3.121});
    wall(f,3.11,.094);
    for(let j=0;j<7;j++)f.panel(f.span/2,.66+j*.32,f.span,.016,.109,'#877e76');
    sash(f,f.span*.57,.734,2.254,1.676,.163,4,8);
    canopy(f,f.span/2,3.22,f.span+.21,.654,.151,zinc);
    f.box(f.span/2,2.9,f.span+.117,.086,.261,.274,shadow);
    for(let j=0;j<14;j++)f.box((j+.5)*f.span/14,2.931,.092,.112,.531,.46,'#57483d');
}

function oriel(face){
    const f=face(0,17), x=3.11;
    // Brackets emerge from the ground-floor courses to support the oriel.
    wall(f,5.01);
    for(let j=0;j<6;j++)f.panel(f.span/2,.662+j*.316,f.span,.019,.095,'#807964');
    tile(f,f.span/2,.01,f.span-.014,.417,.122,'#c4c0b9',7,394,973,527);
    sash(f,x,.519,1.254,1.763,.172,2,22);
    pipe(f,.327,.185,4.979);
    pipe(f,5.094,.195,4.98);
    for(const s of [-1,1]){
        const u=x+s*1.134;
        for(let j=0;j<5;j++)f.box(u,1.831+j*.14,.254,.157,.236+j*.198,.197+j*.198,stone);
        f.box(u,2.527,.296,2.143,1.318,.713,light);
        for(const y of [2.633,4.37,4.488])f.box(u,y,.419,.109,1.407,.344,stone);
        for(const t of [-1,1])f.box(u+t*.124,4.264,.119,.108,1.363,.173,shadow);
    }
    bay(f,x,2.565,2.531,2.084,1.128,stone);
    for(const [y,w,d,c] of [[2.532,2.658,1.423,light],[2.732,2.734,1.385,light],
        [4.589,2.716,1.467,shadow],[4.725,2.891,1.532,zinc]])
        f.box(x,y,w,.124,d,d-.041,c);
    windowBay(f,x,2.929,1.087,1.224,1.151,2,7,oak);
    for(let i=0;i<12;i++){
        const arch=(k,r)=>at(f,x+Math.cos(k*Math.PI/12)*(.544+r),4.153+Math.sin(k*Math.PI/12)*(.196+r),1.208);
        f.quad(arch(i,0),arch(i,.082),arch(i+1,.082),arch(i+1,0),light);
        f.quad(at(f,x,4.144,1.208),arch(i,0),arch(i+1,0),at(f,x,4.144,1.208),shadow);
    }
    f.box(x,4.17,.119,.231,1.387,.119,light);
    canopy(f,f.span/2,5.156,f.span+.498,.626,.112,zinc);
    for(let i=0;i<16;i++)f.box((i+.5)*f.span/16,4.839,.086,.173,.519,.47,'#544134');
    const west=face(2,0);
    wall(west,4.991,.136);
    for(let j=0;j<6;j++)west.panel(west.span/2,.662+j*.316,west.span,.019,.154,'#897d70');
    tile(west,west.span/2,.016,west.span-.008,.396,.196,'#b5b0ab',43,403,1002,534);
    sash(west,west.span-1.41,.691,1.106,1.516,.183,2,4);
    for(const u of [1.113,3.748,west.span-1.41])sash(west,u,2.961,1.152,1.602,.187,2,Math.round(u+3));
    west.box(3.258,0,2.643,2.216,.191,.127,shadow);
    for(let i=0;i<3;i++)windowBay(west,2.43+i*.839,.152,.806,1.978,.211,1,i,oak);
    canopy(west,3.202,2.593,3.614,1.22,.27,'#6b6258');
    canopy(west,west.span/2,5.153,west.span+.311,.674,.118,zinc);
    for(const u of [1.49,4.881])west.box(u,-.083,.097,2.472,1.187,.098,oak);
    for(const u of [1.46,4.84])west.box(u,-.073,.412,.713,1.319,1.239,stone);
}

function courtHouse(face){
    const f=face(2,1);
    wall(f,9.031);
    f.box(f.span/2,.043,1.436,2.241,.163,.124,'#453e35');
    for(let k=0;k<2;k++)f.panel(f.span/2+(k-.5)*.65,.153,.594,2.054,.171,'#635447');
    const arc=[face(7,6),face(6,5),face(5,4),face(4,3),face(3,2)];
    for(const a of arc)wall(a,9.038);
    for(let level=0;level<3;level++){
        const y=level*2.91;
        if(level)sash(f,f.span/2,y+.558,1.063,1.851,.168,2,level,shadow);
        for(const a of [f,...arc])a.box(a.span/2,y+2.686,a.span+.104,.162,.171,.227,light);
        for(const a of arc.slice(1,4))windowBay(a,a.span/2,y+.622,a.span-.048,1.721,.087,1,level+3,shadow);
    }
    for(const y of [3.172,3.762])air(arc[0],.279,y,.17);
    pipe(f,f.span-.124,.172,8.88);
}

function fence(ctx,B,a,b,signs){
    const f=streetWall(B,a,b,ctx.ground.heightAt(...a));
    const points=[.2,2.488,4.136,6.525,8.278,11.011,12.245,f.span-.179];
    const pillar='#c7beaa', red='#642a2e';
    for(const x of points){
        f.box(x,-.167,.321,1.956,.156,.323,pillar);
        f.box(x,1.701,.412,.11,.201,.411,stone);
        const top=at(f,x,2,.01);
        const edge=(s,t)=>at(f,x+s*.213,1.812,t*.217);
        const p=[edge(-1,1),edge(1,1),edge(1,-1),edge(-1,-1)];
        for(let j=0;j<4;j++)f.quad(p[j],p[(j+1)%4],top,top,shadow);
    }
    for(let i=1;i<points.length;i++){
        const x=(points[i-1]+points[i])/2,w=points[i]-points[i-1]-.282;
        const gate=[3,5,6].includes(i), c=i>4?red:iron;
        if(gate){
            f.box(x,.054,w,.57,.063,.083,c);
            f.box(x,.055,.051,1.612,.085,.095,c);
        }else{
            f.box(x,-.252,w,.939,.119,.23,pillar);
            f.box(x,.614,w,.094,.156,.316,shadow);
        }
        for(const y of [.706,1.103,1.482])f.box(x,y,w,.048,.065,.073,c);
        const bars=Math.max(1,Math.floor(w/.167));
        for(let k=0;k<bars;k++){
            const u=x+((k+.5)/bars-.5)*w;
            f.box(u,.578,.027,1.027,.036,.037,c);
            if(k%2===0){
                f.box(u,1.567,.063,.107,.051,.056,c);
                for(const y of [.858,1.308]){
                    const p=(r,j)=>at(f,u+r*Math.cos(j*Math.PI/3),y+r*Math.sin(j*Math.PI/3),.051);
                    for(let j=0;j<6;j++)f.quad(p(.079,j),p(.108,j),p(.108,j+1),p(.079,j+1),c);
                }
            }
        }
    }
    const [X,Z]=f.point(f.span/2,0);
    ctx.box(X,Z,f.span/2,.148,f.yaw,{prop:true,h:1.664,kind:'tonitza-gates'});
    for(const [u,text] of [[points[2],'8A'],[points[6],'8']]){
        const [x,z]=f.point(u,.171);
        signs.unshift({x,z,y:f.base+1.43,yaw:f.yaw,w:.192,h:.131,text,fg:'#f8f7f1',bg:'#404e62',border:false});
    }
}
