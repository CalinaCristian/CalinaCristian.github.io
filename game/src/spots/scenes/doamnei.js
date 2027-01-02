// The Göbl and Kalinderu buildings along Doamnei and the church court.
// Photo directions, visible storeys and inference limits in research/doamnei.md.
import { GeoBatch, distPolyline } from '../kit.js';
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping } from '../../../vendor/three.module.min.js';
import { roadWidth } from '../osm.js';
import { makeRoofProfile, roofMesh } from '../../building-roofs.js';
import { sourceRecord, triangulateSource } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';
import { streetWall } from '../street-wall.js';
import { shopPane, shopPaneMaterial } from '../shop-pane.js';

// OSM id, wall and roof estimates, roof colour, surveyed plan in the
// local grid. The last height already includes the mansard.
const plan=[
    ['w1473336239',8,1.24,'#737779',[[182.1,-203.3],[191,-190.6],[189.6,-189.7],[190,-189],[185.9,-186.9],[185.3,-187.7],[176.9,-183.5],[177.3,-182.8],[171.8,-179.9],[171.3,-180.7],[163.4,-176.7],[166.1,-170.6],[159.7,-167.9],[153.2,-190.1],[156.9,-191.4]]],
    ['w1473336237',8,1.14,'#797979',[[191,-190.6],[182.1,-203.3],[193.1,-209.3],[200.8,-197.7]]],
    ['w658271486',8,1.3,'#924f3d',[[193.1,-209.3],[202.5,-213.9],[209.5,-204.4],[205.8,-201.5],[205.1,-202.5],[203.3,-201.1],[203.9,-200.1],[200.8,-197.7]]],
    ['w658271490',8,1.39,'#79443a',[[209.5,-204.4],[234.3,-185.4],[228.8,-177.3],[221.8,-181.9],[203.3,-194.1],[202.5,-195.2]]],
    ['w658271485',8,1.35,'#a6543e',[[203.3,-194.1],[221.8,-181.9],[213.1,-172.6],[197.9,-181.7],[195.5,-184.3],[195.9,-184.7],[191,-190.6],[200.8,-197.7],[202.5,-195.2]]],
    ['w658271492',8,1.25,'#9d9d9c',[[221.8,-181.9],[213.1,-172.6],[205.3,-164.3],[211,-160.1],[219.1,-154.1],[226.7,-162.7],[236,-172.7],[228.8,-177.3]]],
    ['w1444480727',7,1.12,'#606669',[[216.9,-226.7],[211.4,-221.9],[212.1,-221.2],[208.9,-218.6],[218.4,-207.2],[219.5,-207.8],[226,-198.6],[230.5,-201.5],[231.3,-200.3],[236.3,-203.9],[230.8,-212.6],[232.6,-214],[230.6,-217],[229.3,-216.1],[220.6,-228.5],[217.6,-226]]],
    ['w1472869050',8,2.13,'#a24b4c',[[187.5,-167.2],[185.4,-171.4],[183.1,-170.3],[180.2,-176.4],[189,-180.7],[194,-170.3]]]
];

const trim='#dbcaab', dark='#4a3832', shade='#817361', ivory='#efe3c8', base='#827567';
function mix(a,b,t){return a.map((n,i)=>n+(b[i]-n)*t);}
const along=(a,b,x)=>mix(a,b,x/Math.hypot(a[0]-b[0],a[1]-b[1]));

export function prepareDoamnei(ctx){
    if(ctx.data.id!=='buc-old-town')return;
    const rows=[];
    for(const [i,[id,h,,,poly]] of plan.entries()){
        const b=ctx.data.buildings.find(v=>v.id===id);
        if(!b||ctx.skipBuildings.has(id)||b.k!=='yes'||b.part||b.hasParts||b.holes?.length||
            b.roof||b.roofTags||b.c||b.mat||b.rc||b.shop||b.amenity||
            [b.h,b.lv,b.minH,b.minLv,b.roofH,b.estimatedLevels].some(v=>v!=null)||
            b.poly.length!==poly.length||b.poly.some(([x,z],k)=>x!==poly[k][0]||z!==poly[k][1]))return;
        if(i===7 ? b.estimatedHeight!==h||b.reviewedFloors!==2||b.estimatedRoof!=='mansard'
            : b.estimatedHeight!=null||b.estimatedRoof!=null)return;
        rows.push(b);
    }
    for(const b of rows){ctx.skipBuildings.add(b.id);ctx.exclude.push(b.poly);}
    return ()=>build(ctx,rows);
}

function build(ctx,rows){
    const batch=new GeoBatch(), elevations=[];
    const profiles=rows.map((b,i)=>sourceRecord(b,i,ctx.ground));
    const y=Math.max(...profiles.slice(0,6).map(b=>b.datum));
    for(const [i,b] of rows.entries()){
        const [,h,rise,roof]=plan[i], p=b.poly;
        const datum=i<6?y:profiles[i].datum;
        const wall=spotWallColour(b)||'#b6a27f';
        const profile=makeRoofProfile({tags:{'roof:height':String(rise)},ring:p,shape:i===7?'mansard':'hipped',
            height:i===7?h:h+rise,heightIsTotal:true,triangulate:triangulateSource});
        const e=profile.eavesM;
        const floor=profiles[i].bottom-datum;
        const body=(ring,lo,hi,open=false)=>{
            batch.prism(ring,datum+lo,datum+hi,wall,'render',{noTop:true,bottom:open});
            ctx.poly(ring,{source:b.id,y0:datum+lo,y1:datum+(hi===e?profile.totalM:hi)});
        };
        const face=(from,to)=>streetWall(batch,p[from],p[to],datum,true);
        if(i===0){
            // Preserve both kinks at the rear of the carriageway. The
            // passage splits just the lower storey and leaves the span above.
            const a=along(p[0],p[14],.4),c=along(p[0],p[14],4.07);
            const d=along(p[1],p[2],.43),f=along(p[3],p[4],2.51);
            body([p[0],a,d,p[1]],floor,3.41);
            body([c,f,...p.slice(4)],floor,3.41);
            body(p,3.41,e,true);
            ctx.painter.poly([a,c,f,p[3],p[2],d],'#8d8781','cobble');
            carriageway(batch,a,d,c,f,datum);
            ochreFront(face,wall,floor);
        }else{
            body(p,floor,e);
            if(i===1)stoneFront(ctx,batch,face(2,1),floor,wall);
            if(i===2)kalinderu(ctx,batch,face,floor,wall);
            if(i===3)workshop(batch,face(1,0),floor,wall);
            if(i===4)rearCourt(face,floor);
            if(i===5)printingHouse(face(1,2),floor,wall);
            if(i===6)parish(ctx,batch,face,floor,wall);
            if(i===7)mansard(face,wall,floor);
        }
        const mesh=roofMesh(p,[],profile,triangulateSource);
        const point=([x,t,z])=>[x,datum+t,z];
        for(const triangle of mesh.faces){
            const [a,c,d]=triangle.map(point);
            if((c[2]-a[2])*(d[0]-a[0])>(c[0]-a[0])*(d[2]-a[2]))batch.quad(a,c,d,d,roof,'roofs');
            else batch.quad(a,d,c,c,roof,'roofs');
        }
        for(const side of mesh.walls)batch.quad(...side.map(point),wall,'paint');
        elevations.push({id:b.id,eave:e,height:profile.totalM,datum});
    }
    pave(ctx,rows);
    const group=batch.build('doamnei',{matOverrides:{'pp-shop':shopPaneMaterial(),render:stucco(ctx)}});
    group.userData={elevations};
    ctx.add(group);
}

// Neutral limewash, coarse patches under finer grain and narrow vertical
// weathering streaks. The wall mesh already has UV coordinates in metres.
// Franceză shares this texture within the visit. Dispose with the scene.
const finishes=new WeakMap();
export function stucco(ctx){
    if (finishes.has(ctx)) return finishes.get(ctx);
    const n=128, data=new Uint8Array(n*n*4);
    let seed=14460;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const grid=Float32Array.from({length:n*n},random);
    const sample=(x,y)=>grid[(y%n)*n+x%n];
    function noise(x,y,sx,sy){
        const u=x-x%sx,v=y-y%sy,a=(x-u)/sx,b=(y-v)/sy;
        return (1-b)*((1-a)*sample(u,v)+a*sample(u+sx,v))+
            b*((1-a)*sample(u,v+sy)+a*sample(u+sx,v+sy));
    }
    for(let z=0;z<n;z++)for(let x=0;x<n;x++){
        const i=4*(z*n+x);
        const t=sample(x,z);
        const v=Math.min(255,Math.round(257+18*t-39*noise(x,z,16,16)-19*noise(x,z,4,4)
            -29*Math.max(0,noise(x,z,2,32)-.62)-(t<.03?36:0)));
        data[i]=data[i+1]=data[i+2]=v;
        data[i+3]=255;
    }
    const map=new DataTexture(data,n,n);
    map.wrapS=map.wrapT=RepeatWrapping;
    map.repeat.set(.27,.22);
    map.magFilter=LinearFilter;
    map.minFilter=LinearMipmapLinearFilter;
    map.generateMipmaps=true;
    map.needsUpdate=true;
    const finish=new MeshStandardMaterial({vertexColors:true,roughness:.93,map});
    finishes.set(ctx,finish);
    return finish;
}

function pave(ctx,rows){
    const [a,b,c,d,,g,p,h]=rows.map(r=>r.poly);
    for(const [id,street] of [['w23049950',[a[13],a[14],a[0],b[2],c[1]]],
        ['w23049950',[p[3],p[2],p[1],p[0],p[15],p[14]]],
        ['w23050025',[c[1],c[2],d[1]]],['w23050025',p.slice(3,10)]]){
        const road=ctx.data.ways.find(w=>w.id===id);
        if(!road)continue;
        const border=street.map(([x,z])=>{
            const {cx,cz,d}=distPolyline(x,z,road.pts);
            return mix([cx,cz],[x,z],Math.min(1,roadWidth(road)*.5/Math.max(.01,d)));
        });
        ctx.painter.poly(street.concat(border.reverse()),'#948f87','slab');
    }
    ctx.painter.poly([h[2],...a.slice(1,12).reverse(),...rows[4].poly.slice(2,6).reverse(),g[2],h[0]],'#968c7f','slab');
}

// Project the profiles of the stone bands instead of baking shadows into a texture.
const panes=['#56616a','#505352','#4a4141','#555456','#4a5252','#35373a'];
function course(f,y,h,d,c){
    f.box(f.span/2,y,f.span,h,d,d+.015,c);
}
function band(f,y,wall,corbels=false){
    course(f,y,.084,.102,shade);
    course(f,y+.084,.185,.142,wall);
    if(corbels){
        const n=Math.ceil(f.span/.36);
        for(let i=0;i<n;i++)f.box((i+.5)*f.span/n,y+.084,.118,.184,.236,.118,trim);
    }
    course(f,y+.27,.069,.243,trim);
    course(f,y+.34,.092,.29,wall);
    course(f,y+.432,.04,.306,shade);
}
function cutStone(f,lo,top,tint){
    course(f,lo,.36-lo,.064,base);
    for(let y=.39;y<top-.06;y+=.344){
        f.panel(f.span/2,y,f.span,.027,.014,shade);
        f.panel(f.span/2,y+.028,f.span,.014,.019,tint);
    }
}
function sash(f,x,y,w,h,k,frame=dark,n=2,d=0){
    f.panel(x,y,w,h,d+.047,'#443a33');
    f.box(x,y+.02,w-.07,h-.04,d+.082,.07,frame);
    const step=(w-.19)/n;
    for(let i=0;i<n;i++){
        const lower=panes[(i+k)%panes.length];
        const u=x+(i-(n-1)*.5)*step;
        f.panel(u,y+.098,step-.047,h-.203,d+.094,(_,v)=>v>f.base+y+h*.56?'#818583':lower);
        f.panel(u-step*.5+.025,y+.098,.022,h-.21,d+.107,shade);
    }
    f.panel(x,y+h*.72,w-.11,.078,d+.113,frame);
    f.box(x,y-.063,w+.084,.082,d+.186,.19,base);
}
function peak(f,x,y,w,colour){
    const pt=(u,v)=>{const [X,Z]=f.point(u,.211);return [X,f.base+v,Z];};
    const top=pt(x,y+.3);
    f.quad(pt(x-w*.5,y),pt(x+w*.5,y),top,top,colour);
    for(const sign of [-1,1]){
        const edge=x+sign*w/2;
        const a=pt(edge,y),b=pt(x,y+.31);
        const [L,R]=sign===-1?[a,b]:[b,a];
        f.quad(L,R,[R[0],R[1]+.08,R[2]],[L[0],L[1]+.08,L[2]],ivory);
    }
}
function surround(f,x,y,w,h,k,c,pediment=false){
    sash(f,x,y,w,h,k);
    for(const side of [-1,1]){
        const t=x+side*(w*.5+.089);
        f.box(t,y-.03,.155,h+.154,.153,.135,c);
        f.panel(t+side*.049,y+.04,.036,h-.07,.163,shade);
        f.box(t,y+h-.081,.246,.131,.192,.149,trim);
        f.box(t,y-.191,.22,.189,.22,.221,c);
    }
    f.box(x,y+h+.064,w+.53,.137,.24,.251,c);
    f.box(x,y+h+.209,w+.63,.059,.275,.279,trim);
    if(pediment)peak(f,x,y+h+.26,w+.59,c);
}
function balusters(f,x,y,w,d,c){
    const n=Math.ceil(w/.21);
    f.box(x,y,w,.12,d+.045,d+.071,c);
    for(let i=0;i<n;i++){
        const u=x+(i+.5-n/2)*w/n;
        f.box(u,y+.112,.076,.46,d,.09,c);
        f.box(u,y+.16,.131,.17,d+.022,.146,c);
        f.box(u,y+.506,.119,.091,d+.011,.12,c);
    }
    f.box(x,y+.594,w+.061,.101,d+.034,.18,trim);
    for(const dir of [-1,1])f.box(x+dir*(w-.145)*.5,y,.151,.668,d+.015,d+.017,c);
}
function display(ctx,batch,f,u,w,trimCol,d,door=false){
    // A real 3D bay behind each public shop window. The fallback pane
    // only shows beyond the range of the physical display.
    f.box(u,-.035,w,3.154,d,.16,trimCol);
    const [x,z]=f.point(u,d+.021);
    const y=door?.079:.377;
    shopPane(ctx,batch,x,f.base+y,z,f.yaw,w-.19,2.414-y,9);
    f.panel(u,2.52,w-.189,.466,d+.026,'#545558');
    for(const off of [-.248,0,.248])f.panel(u+w*off,2.52,.042,.466,d+.048,trimCol);
    if(door){
        f.box(u,.062,.067,2.43,d+.07,.074,trimCol);
        for(const off of [-.097,.097])f.box(u+off,.84,.034,.44,d+.17,.1,'#be9f64');
    }else{
        f.box(u,.012,w-.16,.331,d+.04,.069,'#92604a');
        f.box(u,.281,w-.11,.076,d+.093,.096,base);
    }
}
function carriageway(batch,a,b,c,d,datum){
    for(const f of [streetWall(batch,a,b,datum),streetWall(batch,d,c,datum)]){
        course(f,-.22,.51,.038,'#695f57');
        for(const x of [1.32,2.05,3.48,4.92,9.6,12.06]){
            f.panel(x,.19,.097,2.64,.033,'#685247');
            f.box(x,2.69,.242,.23,.14,.139,base);
        }
        course(f,2.94,.077,.094,'#796759');
    }
}
function ochreFront(face,c,floor){
    const gateway=face(0,14),west=face(14,13);
    for(const f of [gateway,west]){
        band(f,7.52,c,true);
        band(f,3.46,c);
        const span=f===gateway?4.27:0;
        if(span){
            f.box(2.13,3.423,4.3,.391,.79,.82,c);
            for(const x of [.21,4.15])f.box(x,3.8,.296,3.52,.52,.55,trim);
            f.box(2.14,7.284,4.38,.193,.69,.72,trim);
            for(const x of [1.2,3.04])sash(f,x,4.22,1.33,2.62,0,dark,2,.566);
            f.box(2.14,3.816,4.23,3.46,.542,.574,c);
        }
        const n=f===gateway?8:1,step=(f.span-span)/n;
        f.box((f.span+span)*.5,floor,f.span-span,.39-floor,.123,.134,base);
        for(let i=0;i<n;i++){
            const u=span+step*(i+.5),balcony=f===gateway&&(i===0||i===5);
            surround(f,u,4.117,1.36,2.456,i,c,!balcony);
            if(balcony)balusters(f,u,3.85,2.38,.79,c);
            sash(f,u,.386,1.17,2.578,i,'#7b634b');
            f.box(u,3.03,1.34,.108,.17,.176,trim);
        }
    }
    for(const [a,b] of [[10,9],[8,7],[6,5],[4,3]]){
        const back=face(a,b);
        const count=Math.round(back.span/2.6);
        for(let i=0;i<count;i++)for(const y of [1,4.76])
            sash(back,back.span*(i+.5)/count,y,1.26,1.9,i);
        band(back,7.52,c);
    }
}
function stoneFront(ctx,batch,f,floor,wall){
    const w=f.span;
    course(f,floor,3.39-floor,.043,'#736860');
    band(f,7.51,wall,true);
    band(f,3.38,wall);
    for(let i=0;i<5;i++){
        const x=(i+.5)*w/5;
        surround(f,x,4.471,1.364,2.24,i,trim,i!==2);
        balusters(f,x,3.83,i===2?2.47:1.94,i===2?.84:.221,wall);
    }
    display(ctx,batch,f,w*.5,1.72,'#47362f',.143,true);
    display(ctx,batch,f,w*.218,w*.38,'#464544',.124);
    const shutter=w*.78;
    f.box(shutter,.073,w*.385,3.2,.118,.107,dark);
    for(let j=0;j<28;j++)f.panel(shutter,.082+j*.11,w*.373,.097,.139,'#635e58');
    f.box(w*.215,2.68,w*.39,.494,.54,.569,'#6d6b63');
    for(const u of [.411,.587])f.box(w*u,floor,.344,3.4-floor,.267,.291,wall);
}

function kalinderu(ctx,batch,face,floor,wall){
    const street=face(1,0), side=face(2,1);
    cutStone(street,floor,3.84,ivory);
    for(const f of [street,side]){
        band(f,3.573,wall);
        band(f,7.51,wall,f===street);
        f.box(.096,floor,.185,7.76-floor,.227,.25,shade);
        f.box(.096,floor,.088,7.76-floor,.259,.129,'#68574e');
    }
    for(let i=0;i<4;i++)surround(street,street.span*(i+.5)/4,4.438,1.43,2.31,i,trim);
    const cell=street.span/3;
    for(let i=0;i<3;i++){
        const x=(i+.5)*cell;
        display(ctx,batch,street,x,cell-.459,'#462d29',.141,i===0);
        street.box(x,3.139,cell-.455,.29,.178,.161,i===1?'#3c443f':'#5f4d41');
        street.box(x,3.423,cell-.35,.099,.236,.185,trim);
    }
    course(side,floor,.43-floor,.074,base);
    for(const [i,x] of [1.67,5.86,9.52].entries()){
        surround(side,x,4.41,1.56,2.34,i,trim);
        if(i===2)side.panel(x,4.39,1.58,2.37,.121,'#baa180');
        if(!i)sash(side,x,.68,1.52,2.04,3);
    }
    side.box(8.57,2.1,1.05,.69,.37,.42,trim);
    side.panel(8.41,2.2,.536,.466,.387,shade);
    for(let i=0;i<5;i++)side.panel(8.41,2.22+i*.089,.526,.026,.4,base);
}
function workshop(batch,f,floor,c){
    const w=f.span;
    course(f,floor,.92-floor,.12,base);
    band(f,3.84,c);
    band(f,7.51,c,true);
    // Reading from the steps at the north end, the two medallions flank
    // the workshop bays. Paired upper sashes are narrower than the original
    // ground openings. Some ground windows became entrances.
    const edge=(w-20.6)/2;
    for(const sign of [-1,1]){
        const x=w*.5+sign*(w-edge)*.5;
        for(const off of [-1.38,1.38])sash(f,x+off,4.64,1.13,2.11,sign+3);
        const [X,Z]=f.point(x,-.263);
        batch.sphere(X,f.base+5.79,Z,.497,.529,.497,base,'paint',9,6);
        const [tx,tz]=f.point(x,-.158);
        batch.sphere(tx,f.base+5.79,tz,.41,.42,.41,c,'paint',9,6);
        f.box(x,4.81,.82,.099,.193,.204,trim);
        f.box(x,4.925,.49,.175,.156,.134,base);
        sash(f,x,.2,1.71,3.26,4);
        f.panel(x,.13,1.59,2.43,.133,'#593d2d');
        for(const off of [-.368,.368])for(const y of [.31,1.42])
            f.box(x+off,y,.62,.93,.168,.057,'#694e3f');
    }
    for(let i=0;i<=5;i++){
        const x=edge+i*20.6/5;
        f.box(x,.71,.387,6.757,.206,.233,trim);
        f.box(x,6.99,.535,.27,.287,.192,ivory);
        f.box(x,.733,.509,.389,.26,.21,base);
        if(i===5)break;
        const u=x+2.06;
        for(const side of [-1,1]){
            sash(f,u+side*.923,4.62,1.31,2.11,i);
            f.panel(u+side*.892,.2,.83,.446,.138,'#413c39');
        }
        if(i===1||i===2){
            sash(f,u,.06,1.429,3.32,2,'#54423b');
            f.panel(u,.08,1.38,.857,.115,dark);
        }else if(i===4)for(const off of [-.891,.891])sash(f,u+off,1.35,1.342,2.06,3);
        else sash(f,u,.94,2.79,2.54,3,dark,4);
    }
}
function rearCourt(face,floor){
    // Unseen rear of the print works. Only the service returns face
    // the yard. No retail span is inferred along a shared wall.
    for(const f of [face(3,2),face(6,5)]){
        course(f,floor,.47-floor,.08,base);
        band(f,7.505,trim);
        const n=Math.round(f.span/3.34);
        for(let i=0;i<n;i++)for(const y of [1.34,4.884])
            sash(f,(i+.53)*f.span/n,y,1.31,1.91,i);
    }
}
function printingHouse(f,floor,c){
    band(f,7.51,c,true);
    band(f,3.647,c);
    course(f,floor,.444-floor,.123,base);
    const dx=f.span/3;
    for(let i=0;i<3;i++){
        const x=dx*(i+.5), w=dx*.84;
        sash(f,x,4.33,w,2.36,i,dark,3);
        for(let j=0;j<7;j++){
            const pt=(n,t)=>{
                const a=(n/7-.5)*1.11;
                const [X,Z]=f.point(x+Math.sin(a)*w,.218);
                return [X,f.base+6.663+(Math.cos(a)-.875)*w+t,Z];
            };
            f.quad(pt(j,0),pt(j+1,0),pt(j+1,.186),pt(j,.186),trim);
        }
        f.panel(x,1.28,w,2.32,.094,'#4c4541');
        for(let j=0;j<8;j++)f.panel(x-w*.462+j*w*.133,1.35,.041,2.21,.137,base);
    }
}
function parish(ctx,batch,face,floor,c){
    // The long elevation has a projecting middle bay with three
    // scalloped arches above a balustrade and relief in terracotta.
    const terra='#b26f50',rust='#8c4f36';
    const f=face(0,1),w=f.span,x=w*.5;
    for(const bay of [face(14,15),f,face(2,3)]){
        course(bay,floor,3.46-floor,.136,ivory);
        for(let i=0;i<10;i++)bay.panel(bay.span*.5,.33+i*.31,bay.span,.026,.141,base);
        const u=bay.span/2;
        display(ctx,batch,bay,u,bay===f?3.56:bay.span-.79,'#745739',.232,bay===f);
        band(bay,3.327,ivory);
        if(bay===f)continue;
        sash(bay,u,4.077,1.94,2.24,3,rust,3,.099);
        for(const s of [-1,1])bay.box(u+s*1.129,3.811,.142,2.679,.216,.161,terra);
        bay.box(u,6.281,2.41,.091,.255,.211,trim);
        band(bay,6.526,c,true);
    }
    const central=w-.66;
    f.box(x,3.108,central,.379,.991,1.055,trim);
    for(let i=-1;i<=1;i++)f.box(x+i*1.39,2.769,.274,.422,.84,.756,base);
    for(const dir of [-1,1])f.box(x+dir*(central-.29)/2,3.374,.287,3.534,.691,.722,ivory);
    f.box(x,3.4,central,3.57,.55,.583,c);
    for(let i=-1;i<=1;i++){
        const u=x+central*.289*i;
        sash(f,u,3.78,1.31,1.85,i+3,rust,2,.547);
        const glass=i?'#43484b':'#a4a79a';
        if(!i)f.panel(u,3.756,1.34,1.9,.678,glass);
        const line=[0,.142,.237,.27,.294,.346,.469,.527,.64,.527,.469,.346,.294,.27,.237,.142,0];
        const pt=(n,h,d)=>{
            const [X,Z]=f.point(u+(n-8)*.086,d);
            return [X,f.base+5.58+h,Z];
        };
        for(let j=0;j<line.length-1;j++){
            const l=line[j],r=line[j+1];
            f.quad(pt(j,-.032,.684),pt(j+1,-.032,.684),pt(j+1,r,.684),pt(j,l,.684),glass);
            for(const [a,b,col,d] of [[0,.067,i?rust:base,.707],[.067,.118,ivory,.733],[.118,.214,terra,.746],[.214,.268,ivory,.758]])
                f.quad(pt(j,l+a,d),pt(j+1,r+a,d),pt(j+1,r+b,d),pt(j,l+b,d),col);
        }
        if(i)f.panel(u,5.535,.058,.607,.703,rust);
        for(const side of [-1,1]){
            f.box(u+side*.703,3.83,.079,1.725,.735,.211,ivory);
            f.box(u+side*.703,5.5,.177,.125,.789,.237,trim);
            for(let j=0;j<4;j++)f.panel(u+side*.629,5.988+.139*j,.083,.079,.625,j%2?terra:shade);
        }
        const [X,Z]=f.point(u,.679);
        batch.sphere(X,f.base+6.471,Z,.112,.122,.116,terra,'paint',7,4);
    }
    for(let j=-13;j<=13;j++){
        const t=x+j*.168;
        f.panel(t,6.636,.132,.113,.589,j%2?terra:trim);
        f.panel(t,6.664,.053,.052,.612,j%2?trim:rust);
    }
    f.box(x,6.55,central-.15,.068,.755,.244,ivory);
    balusters(f,x,3.408,central-.37,.962,ivory);
    f.box(x,6.836,central+.57,.155,1.052,1.1,'#624531');
    for(let j=0;j<11;j++)f.box(x+central*(j-5)*.093,6.657,.18,.172,.889,.39,j%2?terra:trim);
    for(const [side,n] of [[face(3,4),3],[face(5,6),2],[face(13,14),3],[face(9,10),2],[face(6,7),2],[face(8,9),2]]){
        band(side,6.52,c,true);
        course(side,floor,.447-floor,.086,base);
        for(let i=0;i<n;i++){
            const u=(i+.5)*side.span/n;
            sash(side,u,4.085,1.33,1.94,i);
            if(i===1)side.panel(u,4.083,1.34,1.95,.145,c);
            if(!i)sash(side,u,.941,1.24,1.94,i);
        }
    }
}
function mansard(face,wall,floor){
    for(const [a,b,n] of [[5,0,3],[3,4,3],[4,5,4],[2,3,2]]){
        const f=face(b,a);
        course(f,floor,.89-floor,.102,base);
        course(f,3.257,.429,.095,'#b48b73');
        course(f,5.685,.158,.19,wall);
        for(let i=0;i<n;i++){
            const u=f.span*(i+.5)/n;
            sash(f,u,3.936,.931,1.25,i,trim);
            if(a===5&&i===1){
                sash(f,u,.226,1.02,1.914,2,dark,1);
                f.box(u,2.156,1.81,.18,.998,1.023,'#974240');
            }else sash(f,u,1.238,.818,1.119,i,ivory);
        }
    }
}
