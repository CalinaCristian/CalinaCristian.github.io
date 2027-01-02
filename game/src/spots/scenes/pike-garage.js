// 1531 Western Avenue. Open public route on top of the garage, below
// the apartments. Sources and local height tie-ins in pike-garage32.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { signAtlas } from './sea-common.js';

const outlines = {
    w184870422:[[-218.2,-7],[-203.8,-16],[-188.3,-25.7],[-179,-10.9],[-172.2,-15.2],[-171.4,-14],[-169.7,-11.4],[-168.3,-9],[-171.6,-7],[-175.1,-4.8],[-172.6,-0.8],[-170.2,-2.3],[-169.7,-1.5],[-155.9,-10.1],[-141.8,12.3],[-136.1,21.3],[-131.7,28.3],[-174.5,54.9],[-176.1,52.6],[-176.5,52.9],[-179.8,54.9],[-180.3,54.1],[-180.8,53.3],[-181.7,51.8]],
    w231359017:[[-157.2,30.5],[-154.9,34.3],[-154.9,35],[-155.1,35.4],[-155.6,35.8],[-156.7,36.2],[-157.6,35.9],[-159.9,32.2],[-160.1,31.9],[-157.4,30.3]],
    w231359019:[[-168.3,-9],[-171.6,-7],[-175.1,-4.8],[-172.6,-0.8],[-170.2,-2.3],[-169.7,-1.5],[-155.9,-10.1],[-141.8,12.3],[-173.6,32.2],[-184.2,15.3],[-202.3,-13.5],[-203.8,-16],[-188.3,-25.7],[-179,-10.9],[-172.2,-15.2],[-171.4,-14],[-169.7,-11.4]],
    w231359025:[[-133.4,28.9],[-170.5,51.3],[-171.6,49.3],[-172.2,48.4],[-135.2,26.1],[-134.3,27.5]]
};
const routes = {
    w862468754:[[-180.8,53.3],[-177.5,51.4],[-175.4,50.2],[-171.6,49.3]],
    w1257186848:[[-171.6,49.3],[-169.9,48.9],[-134.3,27.5]],
    w1257186847:[[-134.3,27.5],[-131.2,25.6]],
    w240734859:[[-126.8,15.4],[-134.4,20.2],[-136.1,21.3],[-157.1,34.6],[-170.1,42.8]],
    w240734860:[[-170.1,42.8],[-173.8,42.9],[-176.1,41.5],[-188,22.3]]
};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const dark='#314553', bronze='#543b32', zinc='#b7bbb9', white='#e8e4d8', rose='#c79f90';

export function prepareGarageLink(ctx,overlook) {
    const {id,origin,buildings,ways}=ctx.data;
    if (id!=='pike-place'||origin?.elev!==36.8||
        !same(overlook?.p?.slice(13,16),[[-180.1,55],[-181,53.5],[-182.1,51.7]])) return;
    const parts=Object.keys(outlines).map(key=>buildings.find(b=>b.id===key));
    if (!parts.every((b,i)=>b && !ctx.skipBuildings.has(b.id) && same(b.poly,outlines[b.id]) &&
        b.k===['parking','part','part','roof'][i] && !!b.part===(i===1||i===2) &&
        b.h===(i===2?10.9:undefined) && b.lv===(i===2?3:undefined) &&
        b.layer===(i===3?1:undefined) && b.minH==null && b.minLv==null && !b.roof &&
        !b.roofTags && !b.holes?.length && !b.c && !b.mat)) return;
    if (parts[0].addr!=='1531 Western Avenue'||!spotWallColour(parts[0])||!spotWallColour(parts[2])) return;
    for(const [key,pts] of Object.entries(routes)) {
        const route=ways.find(w=>w.id===key);
        const service=key==='w240734859'?'driveway':key==='w240734860'?'parking_aisle':null;
        if (!same(route?.pts,pts) || (service ? route.k!=='service'||route.service!==service :
            route.k!=='footway'||route.surface!=='concrete') || (key==='w1257186848'&&route.covered!=='yes')) return;
    }
    for(const b of parts) ctx.skipBuildings.add(b.id);
    return {parts,join:overlook.p.slice(13,16)};
}

function barrier(ctx,a,b,grade,height,below=.1) {
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
    ctx.collider({wall:true,ax:a[0],az:a[1],bx:b[0],bz:b[1],nx:(a[1]-b[1])/L,nz:(b[0]-a[0])/L,
        y0a:grade(...a)-below,y0b:grade(...b)-below,y1a:grade(...a)+height,y1b:grade(...b)+height});
}

function garage(ctx,batch,base,join,grade) {
    const p=base.poly, tone=spotWallColour(base);
    batch.prism(p,-16,0,tone,'concrete',{noTop:true});
    batch.flat(p,0,'#777778','paint');
    ctx.ground.addPoly(p,grade,-30);
    // No walk-in void behind the slotted lower parking decks. Keep the
    // sloping top below the shoe height test, also at the lower entrance.
    ctx.poly(p,{y0:-35,y1:-20.76,sources:[base.id]});
    for (let i=0;i<p.length;i++) {
        const a=p[i],b=p[(i+1)%p.length];
        barrier(ctx,a,b,grade,-.18,16);
        if (i!==23 && i!==16 && i!==0) continue;
        const w=streetWall(batch,b,a,0,true),n=Math.round(w.span/5.7),L=w.span/n;
        for(let level=1;level<=4;level++) {
            const y=-level*3.13;
            for(let j=0;j<n;j++) {
                w.panel((j+.5)*L,y+.84,L-.39,1.92,.032,j%3===2?'#252932':'#20232a');
                w.box((j+.5)*L,y+.76,L-.3,.13,.19,.19,'#8f8e88');
            }
            w.box(w.span/2,y+2.72,w.span,.28,.19,.19,tone);
        }
        w.box(w.span/2,-.03,w.span,.98,.03,.21,tone);
        w.box(w.span/2,.95,w.span,.076,.06,.27,zinc);
        barrier(ctx,a,b,grade,1.03);
    }
    // Short threshold between the two distinct OSM edges, including the
    // shared node at the centre of the west opening.
    const stitch=[join[0],p[20],p[21],p[22],p[23],join[2],join[1]];
    batch.prism(stitch,-.45,0,tone,'paint',{bottom:true});
    ctx.ground.addPoly(stitch,grade,-20.51);
    const mouth=[p[17],p[18],p[19],p[20],join[0]];
    for(let i=1;i<mouth.length;i++) {
        const a=mouth[i-1],b=mouth[i],w=streetWall(batch,a,b,0);
        w.box(w.span/2,0,w.span,.98,.1,.2,tone);
        barrier(ctx,a,b,grade,.98);
    }
    // Open driveway and pedestrian entrance at Western Avenue.
    const curb=streetWall(batch,p[14],p[16],0);
    const apron=[p[14],curb.point(0,-2.28),curb.point(curb.span,-2.28),p[16],p[15]];
    batch.prism(apron,-1.24,0,'#83807d','paint');
    ctx.ground.addPoly(apron,grade,-18.5);
    // Two low steel bollards with red reflectors frame the approach
    // on the west side without closing the gap like the old guardrail.
    for(const a of [mix(join[1],join[2],.69),mix(join[1],join[0],.77)]) {
        batch.cyl(a[0],0,a[1],.068,.83,zinc,'paint',10);
        batch.cyl(a[0],.74,a[1],.071,.047,'#a9412b','paint',10);
        const y=grade(...a);
        ctx.circle(...a,.07,.85,{y0:y,y1:y+.85});
    }
}

function housing(ctx,batch,upper) {
    const q=upper.poly, buff=spotWallColour(upper);
    // Two distinct roof plateaux in the 2021 returns. The low rose office
    // wing extends 11m beyond the pale apartments into the garage forecourt.
    const a=mix(q[7],q[6],11/26.47),b=mix(q[8],q[9],11/19.95);
    const high=[...q.slice(0,7),a,b,...q.slice(9)];
    const low=-9.42,top=-3.9;
    batch.prism(q,-20.7,low,rose,'paint');
    batch.flat(q,low+.014,'#a4a3a1','paint');
    batch.prism(high,low,top,buff,'paint');
    batch.flat(high,top+.014,'#928f88','paint');
    ctx.poly(q,{y0:-20.7,y1:low,sources:[upper.id]});
    ctx.poly(high,{y0:low,y1:top,sources:[upper.id]});
    ctx.ground.addPoly(q,low,low-.33);
    ctx.ground.addPoly(high,top,top-.33);
    // The west side overlooks an open vehicle aisle. The same low roof
    // and high setback return around the Western Avenue corner.
    for (const [start,end,n,west] of [[q[8],q[7],13,false],[q[10],q[8],21,true],[q[7],q[6],10,false]]) {
        const w=streetWall(batch,start,end,low,true),L=w.span/n;
        w.box(w.span/2,-.21,w.span,.2,.41,.42,bronze);
        w.box(w.span/2,-3.28,w.span,.17,.16,.17,'#b58176');
        if (start===q[8]) {
            // The fence returns toward a blank cream patch and a pipe.
            w.panel(10.5*L,-2.5,L*2.28,1.93,.035,'#e0c799');
            w.box(9*L,-4.19,.109,3.96,.14,.17,bronze);
            w.box(10.71*L,-4.2,L*3.44,.091,.14,.17,bronze);
        }
        for (let i=0;i<n;i++) {
            const s=(i+.5)*L;
            if (start===q[8] && (i===9||i===10||i===11)) continue;
            w.box(s,-2.74,L-.29,2.16,.063,.07,bronze);
            w.panel(s,-2.63,L-.47,1.96,.075,['#466270','#53696f','#3e555b'][i%3]);
            w.box(s,-1.46,L-.38,.061,.114,.053,zinc);
            w.box(s,-2.70,.07,2.08,.12,.06,zinc);
            w.panel(s,-3.04,.44,.12,.04,bronze);
            if (west) {
                w.panel(s,-8.68,L-.21,4.5,.032,'#242932');
                w.box(s,-4.23,L-.08,.19,.33,.34,'#9e9388');
            }
        }
    }
    for(const [start,end,n] of [[b,a,9],[q[10],b,10],[a,q[6],4],[q[12],q[11],4]]) {
        const w=streetWall(batch,start,end,top,true),L=w.span/n;
        w.box(w.span/2,-.14,w.span,.15,.24,.27,'#565753');
        for(let j=0;j<2;j++) for(let i=0;i<n;i++) {
            if(start===b && j===1) continue;
            const s=(i+.5)*L,y=-2.12-2.85*j;
            w.box(s,y,1.64,1.58,.079,.09,bronze);
            w.panel(s,y+.072,1.51,1.43,.083,i%3===2?'#748185':'#425361');
            w.box(s,y,.064,1.53,.12,.06,zinc);
            w.box(s,y+.64,1.55,.048,.125,.05,zinc);
            if(start===q[10] || start===b) {
                w.box(s,y-.21,.78,.48,.47,.46,'#8c8c81');
                w.panel(s,y-.16,.68,.33,.48,'#4b4b48');
            }
        }
    }
}

// Local metres above the gently inclined parking deck. It is a single
// plane so the rasterised triangles and walker support agree everywhere.
function passage(ctx,batch,canopy,upper,grade,signs) {
    const q=canopy.poly, p=upper.poly;
    const walk=streetWall(batch,q[2],q[5],0), L=walk.span;
    const shade='#e8e4d7',braces='#345056',post='#9f9d94';
    batch.prism(q,2.75,2.91,shade,'paint',{bottom:true});
    const edge=(u,z)=>walk.point(u,z);
    const section=(u,z,h)=>{const [x,y]=edge(u,z);return [x,h,y];};
    // Warm white soffit and exposed teal steel, with cross-braces and
    // concrete bases set clear of the OSM centreline.
    for(const side of [-1,1]) {
        walk.box(L/2,2.59,L,.185,side*1.27+.07,.14,braces);
        walk.box(L/2,2.73,L,.205,side*1.64+.045,.09,zinc);
        for(let j=0;j<=10;j++) {
            const u=.49+j*(L-.98)/10,v=1.25*side,[x,z]=edge(u,v);
            batch.cyl(x,0,z,.156,.94,post,'concrete',8);
            batch.cyl(x,.91,z,.087,1.76,braces,'paint',8);
            batch.rod(section(u,v,2.17),section(u,v*.48,2.65),.05,braces,'paint',6);
            ctx.circle(x,z,.157,2.7,{y0:grade(x,z),y1:grade(x,z)+2.7});
            if(side===1) walk.box(u,2.57,.136,.15,1.29,2.58,braces);
        }
    }
    const [x,z]=edge(L+.018,0);
    signs.push({text:'↑   Waterfront    P   ↑',x,z,y:grade(x,z)+2.35,yaw:walk.yaw+Math.PI/2,
        w:2.42,h:.42,fg:'#293447',bg:white,depth:.072});
    walk.box(L-.015,2.51,.08,.18,1.25,2.5,'#779785');
    walk.box(L/2,.002,L,.015,1.11,.11,white);
    walk.box(L/2,.002,L,.015,-1,.11,white);
    for(let i=1;i<10;i++) walk.box(i*L/10,.004,.023,.012,1.06,2.12,'#656462');
    // Small lift enclosure beside the covered route at the Overlook end.
    const lift=streetWall(batch,edge(-4.07,.96),edge(-4.07,3.13),0);
    walk.box(-2.76,0,2.62,4.21,3.13,2.17,'#838889');
    for(let i=0;i<18;i++) {
        lift.box(.066+i*.12,.01,.041,4.19,.037,.055,zinc);
        walk.box(-4.02+i*.147,.01,.043,4.19,3.18,.055,zinc);
    }
    walk.box(-2.76,.028,1.64,2.28,.98,.12,dark);
    for(let j=0;j<2;j++) walk.box(-3.13+j*.74,.046,.72,2.16,.88,.08,zinc);
    walk.box(-2.76,2.57,2.99,.17,3.19,4.29,braces);
    walk.box(-2.76,4.2,2.72,.12,3.18,2.28,zinc);
    const center=edge(-2.76,2.045),floor=grade(...center);
    ctx.box(...center,1.31,1.085,walk.yaw,{y0:floor-.16,y1:floor+4.35});
    // Yellow bollard row turns from the bridge threshold along the path.
    for(let i=0;i<8;i++) {
        const [x,z]=edge(-6.82+i*1.58,-1.68-Math.max(0,4-i)*.42);
        batch.cyl(x,0,z,.128,.9,'#eab334','paint',10);
        ctx.circle(x,z,.128,.9,{y0:grade(x,z),y1:grade(x,z)+.9});
    }
    // Parking behind a fence, on the side opposite the public path.
    const w=streetWall(batch,p[8],p[7],0);
    for(let j=0;j<=14;j++) {
        const s=j*w.span/14;
        w.box(s,.003,.093,.018,5,4.98,white);
        w.box(s,.93,.069,1.18,4.98,.078,zinc);
        w.box(s,.02,.087,.18,.88,.7,'#c3bdb2');
    }
    w.box(w.span/2,0,w.span,.91,5.02,.18,rose);
    w.box(w.span/2,2.04,w.span,.075,5.01,.093,'#748886');
    barrier(ctx,w.point(0,4.95),w.point(w.span,4.95),grade,2.13);
    // Blue parking kiosk at the fence return. The vehicle lane remains
    // unobstructed, also where the service way turns at its west end.
    const kiosk=w.point(-.93,4.02), boothY=grade(...kiosk);
    w.box(-.93,0,1.76,2.44,4.96,1.88,'#6999ad');
    w.box(-.93,2.35,1.89,.13,5.04,2.03,zinc);
    const side=streetWall(batch,w.point(-1.81,3.08),w.point(-1.81,4.96),0);
    for(const [face,s,d] of [[w,-.93,4.96],[side,.94,0]]) {
        face.box(s,1.08,1.5,1.13,d+.033,.06,white);
        face.panel(s,1.14,1.38,1.01,d+.048,dark);
        face.box(s,1.12,.05,1.05,d+.09,.06,zinc);
    }
    ctx.box(...kiosk,.88,.94,w.yaw,{y0:boothY-.14,y1:boothY+2.48});
    // Trees between the Fix Building and the pedestrian shelter, red
    // summer flowers at the eastern threshold (August 2024 approach).
    for(const u of [9,17,28,33.5,39]) {
        const [x,z]=edge(u,3.99),r=u>31?2.32:1.97;
        batch.cyl(x,-10,z,.145,13.87,'#514636','paint',6);
        batch.sphere(x,3.34,z,r,2.62,r*.83,'#4b6432','paint',8,5);
        batch.sphere(x+.98,4.17,z+.36,r*.77,1.98,r*.61,'#687944','paint',7,4);
    }
    walk.box(L-2.18,0,3.23,.48,-1.48,.48,'#a59989');
    for(let j=0;j<13;j++) {
        const [x,z]=edge(L-3.63+j*.24,-1.73);
        batch.sphere(x,.55,z,.24,.145,.217,'#4b6331','paint',5,3);
        batch.sphere(x,.68,z,.12,.074,.1,j%2?'#b63921':'#ae2717','paint',5,3);
    }
    barrier(ctx,edge(L-3.8,-1.72),edge(L-.57,-1.72),grade,.59);
    // Freestanding garage tariff sign, just off the private drive.
    const sign=w.point(w.span+.146,5.91),y=grade(...sign);
    for(const v of [5.18,6.64]) {
        w.box(w.span,0,.107,3.41,v,.093,white);
        const [px,pz]=w.point(w.span,v);
        ctx.circle(px,pz,.08,3.4,{y0:y-.12,y1:y+3.47});
    }
    const signBase={x:sign[0],z:sign[1],yaw:w.yaw+Math.PI/2,w:1.74,depth:.094};
    signs.push({...signBase,text:'MARKET  PARKING',y:y+3.24,h:.54,bg:white,fg:'#942c2a'},
        {...signBase,text:'P   ↑',y:y+2.46,h:.93,bg:'#294664',fg:white});
}

export function buildGarageLink(ctx,plan) {
    const [base,,upper,canopy]=plan.parts, batch=new GeoBatch(), signs=[];
    const bridge=ctx.extras.buildings.sourceMembers.find(m=>m.source==='w1256939021').top;
    const [x0,z0]=plan.join[1];
    const dx=.029,dz=-.062;
    const grade=(x,z)=>bridge+dx*(x-x0)+dz*(z-z0);
    garage(ctx,batch,base,plan.join,grade);
    passage(ctx,batch,canopy,upper,grade,signs);
    // Transform the slab, supports, stripes and canopy together. Normals
    // follow the inverse transpose of the same shear. Keep upper roofs level.
    for(const {pos,nor} of batch.parts.values()) {
        for(let i=0;i<pos.length;i+=3) {
            pos[i+1]+=grade(pos[i],pos[i+2]);
            nor[i]-=dx*nor[i+1];
            nor[i+2]-=dz*nor[i+1];
            const L=Math.hypot(nor[i],nor[i+1],nor[i+2])||1;
            nor[i]/=L;
            nor[i+1]/=L;
            nor[i+2]/=L;
        }
    }
    housing(ctx,batch,upper);
    const group=batch.build('western-garage');
    group.userData.ids=plan.parts.map(b=>b.id);
    group.userData.noFloor=true;
    ctx.add(group);
    ctx.add(signAtlas(signs,{name:'western-garage-signs',ppm:140}));
    return {ids:group.userData.ids,bridge,grade};
}
