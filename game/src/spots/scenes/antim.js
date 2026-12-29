// Antim Monastery. Keep all the measured parts in the native source plan.
// Street, porch and aisle references are in research/antim.md.
import * as THREE from '../../../vendor/three.module.min.js';
import { canvas, canvasTexture, GeoBatch, polyArea, rng } from '../kit.js';
import { bucStyle } from '../buc.js';
import { streetWall } from '../street-wall.js';

const gate='w1054275366', church='w197742379', chapel='w1178572867';
// Vertex count, twice the plan area in square decimetres, bottom and top
// in metres. The two parent outlines carry no height information.
const site={
    w1054275366:[35,27778,0,0],
    w1177279703:[6,1004,0,9],
    w1177279704:[7,986,0,9],
    w1177279705:[22,8420,0,3.5],
    w1177279706:[17,8453,0,3.5],
    w1177279707:[34,25788,3.5,4],
    w1177279708:[38,16669,4,7],
    w1177279709:[6,612,4,5.7],
    w1177291730:[4,13328,0,14],
    w1177337364:[19,8402,0,17],
    w1177473548:[12,959,4,5.7],
    w1177473554:[12,955,4,5.7],
    w1178556270:[24,15287,7,7.7],
    w1178556271:[11,603,7,8],
    w1178556272:[26,997,7,8],
    w1178556273:[28,1024,7,8],
    w1178576405:[10,14395,0,1],
    w1178576406:[11,14397,6,8],
    w1178576407:[6,853,8,10],
    w1178576408:[14,13487,8,9],
    w1179769300:[4,2516,12,14],
    w1180048606:[28,1003,9,11],
    w1180048607:[25,1052,9,11],
    w197742379:[38,78704,0,0],
    w1177291731:[4,13352,0,14],
    w1177337365:[19,8319,0,17],
    w1178572867:[4,18937,0,7],
    w1178572868:[19,6341,0,12],
    w1178572869:[4,9600,0,8],
    w1179769299:[37,64370,0,12],
};
const porchParts=['w1177291730','w1177291731','w1177337364','w1177337365',
    'w1178576405','w1178576406','w1178576407','w1178576408','w1179769300','w1179769299'];
const stone='#dec6a4', clay='#b58b70', band='#cba587', terra='#9c634a',
    oak='#5e4232', deep='#372922', lead='#534d42', copper='#687469', brass='#b38947';

export function prepareAntim(ctx){
    const records=new Map(ctx.data.buildings.filter(b=>Object.hasOwn(site,b.id)).map(b=>[b.id,b]));
    for(const [id,[n,area,min,h]] of Object.entries(site)){
        const b=records.get(id);
        const shape=({w1178556270:'hipped',w1178556271:'gabled',w1179769300:'round'})[id];
        const kind=id===gate?'yes':id===church?'church':id===chapel?'chapel':'part';
        if(!b || b.k!==kind || b.poly.length!==n || Math.round(Math.abs(polyArea(b.poly))*200)!==area ||
            !!b.part!==(kind==='part') || !!b.hasParts!==(kind!=='part') || b.holes?.length ||
            (b.h??0)!==h || (b.minH??0)!==min || b.lv!=null || b.minLv!=null || b.roof!==shape ||
            (b.roofH??0)!==(id==='w1178556271'?.4:0) || b.roofTags || b.estimatedHeight!=null ||
            b.estimatedRoof || ctx.skipBuildings.has(id))return;
    }
    // The rounded corners of the platform overhang the parent by a few
    // cm. The default union misses this part and fills the space between
    // the 1 m floor and 6 m soffit with a solid, estimated 14 m church.
    // Only the unmeasured outline is replaced. Keep each mapped part.
    ctx.skipBuildings.add(church);
    ctx.exclude.push(records.get(church).poly);
    return {
        options:{preserveSources:porchParts,style:b=>records.has(b.id)?'antim':bucStyle(b)},
        finish(){
            const {group,sourceMembers}=ctx.extras.buildings;
            const shell=group.getObjectByName('osm-buildings:f-antim');
            if(!shell)return;
            masonry(shell);
            const court=ctx.data.areas.find(a=>a.id==='w23491442' && a.landuse==='religious');
            if(court){
                // Pale stone in the west forecourt. Follow the gate jambs
                // through to the porch and retain the planted side gardens.
                const porch=records.get('w1178576405').poly;
                const ramp=ctx.data.areas.find(a=>a.id==='w1180202176' && a.surface==='paved');
                const grey='#b7b1a5';
                ctx.painter.poly([[243.9,136.1],[263.8,118.3],porch[1],porch[4],
                    [276.6,140.8],[253.4,156.7],[251.3,147.2]],grey,'slab');
                ctx.painter.line([[229.5,153.8],[236.5,148.9],[247.1,141.6],[266,129]],4.14,grey,'slab');
                if(ramp)ctx.painter.poly(ramp.poly,grey,'slab');
            }
            const tops=new Map(sourceMembers.filter(s=>records.has(s.source)).map(s=>[s.source,s.top]));
            const row=id=>records.get('w'+id);
            const ring=id=>row(id).poly;
            const base=id=>tops.get('w'+id)-row(id).h;
            const b=new GeoBatch();
            belfry(b,ring,base(1177279707));
            nave(b,ring,base(1178576405),base(1179769299));
            oratory(b,ring,base(1178572867));
            // Retain the OSM platform as a collision volume and step
            // out from its street edge by six shallow risers.
            const platform=ring(1178576405);
            const steps=streetWall(null,platform[1],platform[4],base(1178576405));
            for(let i=0;i<6;i++){
                const [X,Z]=steps.point(steps.span/2,.145+i*.29);
                ctx.box(X,Z,steps.span/2,.145,steps.yaw,{source:'w1178576405',
                    y0:steps.base-.6,y1:steps.base+(6-i)/6});
            }
            for(const [id,rise] of [[1177337364,3],[1177337365,3],[1178572868,4]]){
                drum(b,ring(id),tops.get('w'+id),rise);
            }
            ctx.add(b.build('antim-arches'));
        }
    };
}

// Reuse the baked boundary, including all reveals and shared wall cuts.
// The apartment UVs stretch a full bay over every 1 m facet of the drums.
// Restore a constant bond size from world distance instead.
function masonry(mesh){
    const {position:p,normal:n,uv}=mesh.geometry.attributes;
    for(let i=0;i<p.count;i++)uv.setXY(i,(n.getZ(i)*p.getX(i)-n.getX(i)*p.getZ(i))/2.56,p.getY(i)/1.28);
    uv.needsUpdate=true;
    const c=canvas(256,128),g=c.getContext('2d'),r=rng(197742379);
    g.fillStyle='#c2b9ac';g.fillRect(0,0,c.width,c.height);
    for(let y=0;y<16;y++)for(let x=-(y%2)*16;x<256;x+=32){
        const v=217+Math.floor(39*r());
        g.fillStyle='rgb('+v+','+(v-5)+','+(v-9)+')';
        g.fillRect(x,8*y,31,7);
    }
    const map=canvasTexture(c,{repeat:true});
    mesh.material=new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,roughness:.92,vertexColors:true});
    mesh.material.name='antim-masonry';
}

function pt(w,x,y,d){
    const [X,Z]=w.point(x,d);
    return [X,w.base+y,Z];
}

// The curved underside is actual geometry. When a surround has a solid
// backing, put the reveal behind the lip to keep its sill in shadow.
function arch(w,x,y,r,t,depth,c,{fill,span=0,soffit,top,n=12}={}){
    const vertex=(j,r,d)=>pt(w,x-r*Math.cos(j*Math.PI/n),y+r*Math.sin(j*Math.PI/n),d);
    for(let j=0;j<n;j++){
        const l=vertex(j,r,depth),u=vertex(j+1,r,depth);
        const m=vertex(j,r+t,depth),v=vertex(j+1,r+t,depth);
        w.quad(l,u,v,m,j%2?c:band);
        if(fill){
            const center=pt(w,x,y,depth-.035);
            w.quad(center,vertex(j+1,r,depth-.035),vertex(j,r,depth-.035),center,fill);
        }
        if(span)w.quad(l,vertex(j,r,depth-span),vertex(j+1,r,depth-span),u,soffit||c);
        if(top)w.quad(m,v,[v[0],w.base+top,v[2]],[m[0],w.base+top,m[2]],c);
    }
}
function opening(w,x,y,width,height,fill=deep,d=.13){
    const r=width/2, spring=y+height-r;
    w.panel(x,y,width,height-r,d-.035,fill);
    for(const s of [-1,1])w.box(x+s*(r+.055),y,.11,height-r,d,d+.01,band);
    arch(w,x,spring,r,.11,d,clay,{fill,n:8});
    w.box(x,y-.06,width+.31,.09,d+.06,d+.07,stone);
}
function cross(b,x,y,z,size){
    b.rod([x,y,z],[x,y+size,z],.032,brass,'stone',6);
    b.rod([x-size*.27,y+size*.66,z],[x+size*.27,y+size*.66,z],.036,brass,'stone',6);
}
function cap(b,x,y,z,r){
    let prev=1, h=0;
    for(const [radius,step] of [[.94,.31],[.72,.27],[.35,.18],[.06,.06]]){
        b.cyl(x,y+h*r,z,r*prev,step*r,copper,'stone',16,radius/prev);
        h+=step;
        prev=radius;
    }
    cross(b,x,y+h*r,z,.92);
}

function belfry(b,ring,y){
    const left=ring(1177279705),right=ring(1177279706);
    const street=streetWall(b,left[1],right[1],y);
    const court=streetWall(b,right[3],left[8],y);
    for(const [f,front] of [[street,true],[court,false]]){
        const x=f.span/2;
        arch(f,x,1.83,1.62,.16,.16,stone,{span:front?11.34:.36,soffit:'#846047',top:3.77,n:24});
        for(const s of [-1,1])f.box(x+s*1.86,-.24,.48,2.08,.16,.22,clay);
        if(front){
            arch(f,x,1.83,1.78,.14,.24,terra,{span:.1,n:20});
            arch(f,x,1.83,1.93,.17,.32,stone,{span:.1,n:20});
            for(const s of [-1,1])f.box(x+s*2,0,.17,1.84,.32,.34,stone);
            f.box(x,3.79,4.36,2.72,.095,.64,clay);
            for(const s of [-1,1]){
                f.box(x+s*1.84,2.3,.72,1.57,.121,.25,clay);
                f.box(x+s*1.86,4.21,.62,1.29,.149,.17,band);
            }
            f.box(x,5.95,4.36,.095,.17,.25,band);
            f.box(x,6.14,4.36,.092,.22,.26,band);
            f.box(x,6.89,4.56,.26,.16,.4,clay);
            for(let j=-1;j<=1;j++){
                const u=x+j*1.25;
                for(const sign of [-1,1]){
                    const A=pt(f,u+.4*sign,7.12,.19),B=pt(f,u,7.37,.19);
                    b.rod(A,B,.05,band,'stone',4);
                }
            }
            f.box(x,6.61,5.48,.13,.19,.23,band);
            rosette(b,f,x,5.31,.67,.22);
        }else{
            for(const s of [-1,0,1])opening(f,x+s*1.62,4.22,1.32,1.99,deep,.18);
            f.box(x,4.08,5.42,.14,.26,.36,stone);
            f.box(x,6.61,5.49,.12,.25,.33,terra);
        }
    }
    // Three painted bands divide the barrel vault. Keep all trim high
    // enough to leave the centre of the covered walk clear.
    for(const at of [-.48,-5.32,-10.22]){
        arch(street,street.span/2,1.83,1.554,.08,at,brass,{span:.18,soffit:'#a48151',n:20});
    }
    for(const [id,l,r] of [[1177279705,10,12],[1177279706,9,5]]){
        const p=ring(id),f=streetWall(b,p[l],p[r],y),x=f.span/2;
        f.box(x,3.38,f.span,3.62,.062,.31,clay);
        opening(f,x,.08,1.17,2.89,oak,.18);
        for(let j=-3;j<=3;j++)f.panel(x+j*.16,.08,.022,2.31,.17,deep);
        f.box(x,2.27,1.19,.1,.2,.22,band);
        f.box(x,3.49,f.span,.11,.17,.22,clay);
        opening(f,x,4.16,.82,2.01,deep,.21);
        f.box(x,6.91,f.span,.18,.26,.34,terra);
        for(const s of [-1,1])f.box(x+s*(x-.129),0,.28,6.94,.162,.21,clay);
        f.box(x,3.07,.11,.58,.17,.18,deep);
        f.box(x,3.28,.36,.096,.18,.19,deep);
    }
    for(const id of [1177279703,1177279704]){
        const p=ring(id), w=streetWall(b,p[0],p[1],y), x=w.span/2;
        const [X,Z]=w.point(x,-1.09);
        for(const f of [w,streetWall(b,p[1],p[3],y),streetWall(b,p.at(-1),p[0],y)]){
            if(f.span<1.36)continue;
            opening(f,f.span/2,6.35,.68,2.13,deep,.11);
            f.box(f.span/2,5.99,f.span,.13,.21,.24,band);
        }
        b.box(X,y+8.91,Z,2.49,.16,2.42,lead,'stone',w.yaw);
        b.cyl(X,y+9.07,Z,1.71,1.13,copper,'stone',4,.04,0,w.yaw+Math.PI/4);
        cross(b,X,y+10.18,Z,.69);
    }
    // Separate lower and upper belfry rings have a gap at 8–9 m.
    // Carry their hollow central shaft through that band.
    const a=ring(1180048606), z=ring(1180048607);
    const edges=[[a[4],a[10]],[a[10],z[16]],[z[16],z[21]],[z[21],a[4]]];
    for(const [l,r] of edges){
        const f=streetWall(b,l,r,y), x=f.span/2;
        f.box(x,7.87,f.span+.16,1.23,.11,.76,clay);
        f.box(x,8.55,f.span+.19,.11,.23,.41,stone);
        for(let i=0;i<7;i++){
            f.panel((i+.5)*f.span/7,8.14,f.span/8,.23,.14,'#8e6956');
            f.panel((i+.5)*f.span/7,8.17,f.span/8-.1,.17,.155,band);
        }
        for(const s of [-1,1]){
            opening(f,x+s*.72,8.85,.78,1.83,deep,.21);
            for(let j=0;j<9;j++)f.panel(x+s*.72,8.94+j*.14,.73,.038,.19,'#795746');
        }
        for(let j=0;j<9;j++)f.panel((j+.5)*f.span/9,10.8,.19,.13,.18,stone);
        f.box(x,10.96,f.span+.53,.22,.37,.61,lead);
    }
    const X=(a[4][0]+z[16][0])/2,Z=(a[4][1]+z[16][1])/2;
    b.box(X,y+11.05,Z,4.47,.16,5.62,lead,'stone',street.yaw);
    cap(b,X,y+11.19,Z,1.78);
}

function rosette(b,f,x,h,r,d){
    const at=(a,k,z)=>pt(f,x+Math.cos(a)*r*k,h+Math.sin(a)*r*k,d+z);
    const center=pt(f,x,h,d);
    for(let i=0;i<16;i++){
        const a=i*Math.PI/8,c=(i+1)*Math.PI/8;
        f.quad(at(a,.83,0),at(a,1,0),at(c,1,0),at(c,.83,0),stone);
        f.quad(center,at(a,.83,0),at(c,.83,0),center,i%2?'#926442':'#485066');
    }
    const [X,Y,Z]=pt(f,x,h,d+.057);
    b.sphere(X,Y,Z,.17,.17,.17,brass,'stone',8,4);
}

function drum(b,p,top,rise){
    const X=p.reduce((sum,a)=>sum+a[0]/p.length,0),Z=p.reduce((sum,a)=>sum+a[1]/p.length,0);
    const r=Math.max(...p.map(a=>Math.hypot(a[0]-X,a[1]-Z)));
    for(const [i,a] of p.entries()){
        const f=streetWall(b,a,p[(i+1)%p.length],top);
        const side=f.point(f.span/2,.5);
        const w=Math.hypot(side[0]-X,side[1]-Z)>r
            ? f : streetWall(b,p[(i+1)%p.length],a,top);
        opening(w,w.span/2,.39-rise,.45*w.span,rise-.8,i%2?deep:oak);
    }
    for(const [h,k,c] of [[.29,1.015,clay],[.13,1.056,band],[.03,1.08,lead]])
        b.cyl(X,top-h,Z,r*k,.135,c,'stone',24);
    cap(b,X,top+.1,Z,r*.97);
}

function arcade(b,f,count,corner=-1){
    const dx=(f.span-.72)/count;
    for(let j=0;j<=count;j++){
        const x=.36+j*dx,[X,Z]=f.point(x,-.33);
        if(j!==corner)for(const [h,r,t] of [[1,.44,.19],[1.19,.35,.55],[1.74,.41,.15],[1.89,.24,2.58],[4.47,.33,.17],[4.64,.42,.17]]){
            b.cyl(X,f.base+h,Z,r,t,stone,'stone',8);
        }
        if(j<count)arch(f,x+dx/2,4.81,dx*.41,.15,.03,clay,{top:6.07,span:.76,soffit:oak});
    }
}
// The platform and the open upper wall are independent building parts.
function nave(b,ring,y,bodyY){
    const p=ring(1178576405),f=streetWall(b,p[1],p[4],y);
    arcade(b,f,5);
    const x=f.span/2;
    for(let i=0;i<6;i++){
        f.box(x,-.19,f.span,(i+1)/6+.19,1.74-i*.29,.3,i%2?'#c6b9a5':'#b9ac99');
        f.box(x,(i+1)/6-.033,f.span+.03,.032,1.77-i*.29,.35,stone);
    }
    for(const [a,c] of [[p[0],p[1]],[p[4],p[6]]]){
        const face=streetWall(b,a,c,y);
        // Return to the columns on the ends of the five front arches.
        arcade(b,face,2,a===p[0]?2:0);
    }
    for(const [h,height,d,c] of [[5.97,.15,.19,stone],[6.53,.18,.26,band],[7.69,.12,.21,terra],[8.86,.22,.31,lead]])
        f.box(x,h,f.span+.23,height,d,d+.14,c);
    for(let i=0;i<18;i++){
        const u=(i+.5)*f.span/18;
        f.panel(u,7.06,.42,.53,.08,'#916a52');
        f.panel(u,7.12,.33,.4,.095,clay);
    }
    f.box(x,8.89,3.92,.17,.38,.45,band);
    rosette(b,f,x,8.32,.77,.44);
    const v=ring(1179769299), back=streetWall(b,v[0],v[4],bodyY);
    const mid=back.span/2;
    opening(back,mid,1.07,2.19,4.64,oak,.16);
    for(const s of [-1,1]){
        opening(back,mid+s*2.62,1.92,.64,3.18);
        back.box(mid+s*1.32,1,.24,3.58,.28,.33,stone);
        for(const v of [1.22,2.51])back.panel(mid+s*.51,v,.75,1.08,.158,'#472f21');
        back.panel(mid+s*.11,2.06,.055,.33,.18,brass);
    }
    arch(back,mid,4.53,1.21,.19,.24,stone);
    arch(back,mid,9.24,2.44,.27,.21,band,{span:.2,n:20});
    rosette(b,back,mid,10.12,1.04,.22);
    // The apse winds in plan. Do not place straight chords through it.
    for(let i=4;i<v.length;i++){
        const w=streetWall(b,v[i],v[(i+1)%v.length],bodyY);
        if(w.span<.9)continue;
        for(const h of [1.03,6.37,11.76])w.box(w.span/2,h,w.span+.04,.15,.2,.22,band);
        const n=Math.max(1,Math.round(w.span/2.37));
        for(let k=0;k<n;k++){
            const u=(k+.5)*w.span/n;
            if(i%2 || n>1)opening(w,u,2.45,.53,2.96);
            if(n>1){
                arch(w,u,10.39,.85,.095,.077,band);
                for(const s of [-1,1])w.box(u+s*.89,6.52,.09,3.89,.079,.08,band);
                if(k===Math.floor(n/2))rosette(b,w,u,8.04,.68,.1);
            }
        }
    }
}

function oratory(b,ring,y){
    const p=ring(1178572867), f=streetWall(b,p[3],p[0],y);
    const u=f.span*.37;
    f.box(f.span/2,6.89,f.span+.42,.16,.38,.42,lead);
    f.box(f.span/2,5.99,f.span+.18,.12,.16,.21,terra);
    opening(f,u,.32,1.33,2.89,oak,.17);
    arch(f,u,2.75,1.05,.16,.22,stone);
    for(const s of [-1,1])f.box(u+s*1.12,.13,.16,2.67,.24,.29,stone);
    for(const h of [0,.14])f.box(u,h,2.61,.15,.65-h*1.75,.69-h*1.75,stone);
    rosette(b,f,u,4.85,.57,.095);
    for(const j of [.69,.86])opening(f,f.span*j,1.96,.48,1.62);
}
