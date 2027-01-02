// Biserica Scaune, Strada Scaune 2. See research/scaune-church.md.
// The nave differs from the parent by one surveyed point on the north
// wall. Keep the four native parts without drawing an extra 14 m shell.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, centroid } from '../kit.js';
import { replacedBuildingParts } from '../hero-parts.js';
import { sourceRecord } from '../source-buildings.js';
import { COL, polyCollider } from '../osm.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { stucco } from './doamnei.js';

const pts=[
    [483.4,-422.1],[481.4,-431.3],[489.6,-433.1],[494.5,-434.2],[494.9,-435.1],[496,-436.3],
    [497.4,-437],[499.1,-437.3],[500.8,-436.9],[502.3,-436],[503.9,-436.3],[505.6,-436],
    [507.1,-435.1],[508.2,-433.8],[508.8,-432.2],[508.8,-430.5],[508.2,-428.9],[507.1,-427.6],
    [505.7,-426.8],[504.7,-426.6],[504.3,-425.5],[503.2,-424.2],[501.9,-423.4],[500.4,-423.1],
    [498.8,-423.2],[497.4,-423.8],[496.4,-424.7],[496.2,-424.8],[491.8,-423.9],[487.4,-431],
    [488.7,-425],[495,-426.3],[493.8,-432.3],[493.3,-430.7],[492.5,-431.3],[491.5,-431.5],
    [490.6,-431.5],[489.7,-431.1],[488.9,-430.4],[488.4,-429.6],[488.3,-428.6],[488.4,-427.6],
    [488.9,-426.8],[489.7,-426.1],[490.6,-425.7],[491.5,-425.7],[492.5,-425.9],[493.3,-426.5],
    [493.8,-427.2],[494.1,-428.1],[494.1,-429.1],[493.8,-430],[491.9,-431.8],[489.4,-431.3],
    [488,-429.2],[488.5,-426.7],[490.3,-425.5],[493.3,-426.1],[494.5,-428],[494,-430.4]
];
const plan=[
    ['w129321533',[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28]],
    ['w1180454943',[1,0,27,26,25,24,23,22,21,20,19,18,17,16,15,14,13,12,11,10,9,8,7,6,5,4,3,2],9,'hipped',1.4],
    ['w1180294455',[29,30,31,32],10,'pyramidal',.7],
    ['w1180294456',[33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51],14],
    ['w1182204629',[52,53,54,55,56,57,58,59],17,'pyramidal',undefined,14]
];
const ids=plan.map(row=>row[0]);
const stone='#cfbfa7',white='#f2eae0',iron='#332e2e',glass='#23303d',brown='#543f35',tile='#924f3c';

export function prepareScauneChurch(ctx) {
    if(ctx.data.id!=='buc-old-town')return;
    const list=ctx.data.buildings;
    const members=ids.map(id=>list.find(b=>b.id===id));
    for(const [i,[id,ring,h,roof,rise,min]] of plan.entries()) {
        const b=members[i];
        if(!b || !b.backdrop || ctx.skipBuildings.has(id) || ctx.retiredSourceIds?.has(id) ||
            b.k!==(i?'part':'church') || !!b.hasParts!==!i || !!b.part!==!!i ||
            b.minH!==min || b.h!==h || b.roof!==roof || b.roofH!==rise ||
            b.rc!==(roof?'#778899':undefined) || b.roofTags || b.mat || b.c ||
            b.lv!=null || b.minLv!=null || b.estimatedHeight!=null || b.estimatedLevels!=null ||
            b.estimatedRoof || b.holes?.length || b.poly?.length!==ring.length ||
            !ring.every((k,j)=>b.poly[j][0]===pts[k][0] && b.poly[j][1]===pts[k][1]))return;
    }
    if(replacedBuildingParts(list,new Set(ids)).size!==ids.length)return;
    const [building,nave,square,drum,cap]=members;
    ids.forEach(id=>ctx.skipBuildings.add(id));
    ctx.exclude.push(building.poly);
    return ()=>{
        const B=new GeoBatch(), {datum:y,bottom}=sourceRecord(building,0,ctx.ground);
        B.prism(nave.poly,bottom,y+nave.h-nave.roofH,spotWallColour(nave),'paint',{noTop:true});
        walls(B,y,nave.poly);
        naveRoof(B,y,nave);
        tower(B,y,square,drum,cap);
        const yard=churchyard(ctx,B,nave.poly);
        // One solid footprint at ground level. The smaller upper pieces
        // do not repeat the ground collision or inflate the nave.
        for(const [part,lo] of [[nave,bottom-30],[square,y+7.6],[drum,y+9.3],[cap,y+cap.minH]]) {
            ctx.colliders.push({...polyCollider(part.poly,lo,y+part.h),holes:[],source:part.id,sources:[part.id]});
        }
        // Use the same metre-scale grain across the masonry courses.
        const paint=B.parts.get('paint');
        for(let i=0;i<paint.n;i++) {
            const axis=Math.abs(paint.nor[3*i])>Math.abs(paint.nor[3*i+2]) ? 2 : 0;
            paint.uv[i*2]=paint.pos[3*i+axis];
            paint.uv[i*2+1]=paint.pos[3*i+1];
        }
        const group=B.build('scaune-church',{matOverrides:{paint:stucco(ctx),tiles:roofMaterial()}});
        group.userData.source=building.id;
        group.userData.sourceIds=ids.slice();
        group.userData.boundary=yard;
        ctx.add(group);
        ctx.painter.poly(building.poly,COL.building,'none');
    };
}

function at(f,x,h,d) {
    const [X,Z]=f.point(x,d);
    return [X,f.base+h,Z];
}

// The front arcade is closed with glass. Make the curved rim and the
// reveal separately so the splayed head casts a shadow at oblique angles.
function arch(f,x,y,r,h,d,t,c,fill) {
    if(fill)f.panel(x,y,2*r,h,d,fill);
    if(h>0)for(const s of [-1,1])f.box(x+s*(r+t/2),y,t,h,d+t,t+.064,c);
    for(let i=0;i<12;i++) {
        const p=(k,R,D)=>at(f,x+R*Math.cos(k*Math.PI/12),y+h+R*Math.sin(k*Math.PI/12),D);
        if(fill) {
            const m=at(f,x,y+h,d);
            f.quad(m,p(i,r,d),p(i+1,r,d),m,fill);
        }
        f.quad(p(i,r,d+t),p(i,r+t,d+t),p(i+1,r+t,d+t),p(i+1,r,d+t),c);
        f.quad(p(i,r,d),p(i,r,d+t),p(i+1,r,d+t),p(i+1,r,d),stone);
        f.quad(p(i,r+t,d+t),p(i,r+t,0),p(i+1,r+t,0),p(i+1,r+t,d+t),c);
    }
}

function arcade(f,x,entry=false) {
    const r=entry ? .797 : .369, base=entry ? .084 : 1.012;
    arch(f,x,base,r,3.059-base,.032,.216,white,glass);
    f.box(x,3.028,r*2,.05,.082,.065,iron);
    f.box(x,base,.039,3.032-base,.075,.052,iron);
    for(const side of [-1,1]) {
        const u=x+side*(r+.131);
        f.box(u,base,.233,2.95-base,.317,.335,stone);
        f.box(u,2.924,.342,.132,.351,.379,white);
    }
    if(entry) {
        f.box(x,.068,1.885,.082,.418,.452,stone);
        f.box(x,2.076,1.61,.074,.088,.072,iron);
        for(const s of [-1,1])f.box(x+s*.067,.895,.037,.242,.143,.088,stone);
    }else f.box(x,.934,1.268,.087,.307,.336,stone);
}

function courses(f) {
    const w=f.span,m=w/2;
    for(const [h,r,d,c] of [[4.16,.086,.11,stone],[4.345,.176,.158,white],[4.608,.065,.127,stone],
        [7.08,.084,.1,stone],[7.215,.114,.184,white],[7.328,.16,.288,stone]])
        f.box(m,h,w,r,d,d+.025,c);
    // Dentils of the horizontal frieze.
    for(let i=0,n=Math.ceil(w/.271);i<n;i++) {
        const x=w*(i+.5)/n;
        for(const y of [4.24,4.519])f.panel(x,y,.139,.101,.154,'#948470');
    }
}

function walls(B,y,p) {
    const a=streetWall(B,p[0],p[1],y,true);
    const x=a.span/2;
    for(const d of [-1,1]){
        a.box(x+d*(x+.952)/2,-.57,x-.952,1.501,.133,.16,stone);
        arcade(a,x+d*1.919);
        arcade(a,x+d*3.484);
    }
    arcade(a,x,true);
    // Pale cross-shaped tablet over the entry, below the deep eaves.
    for(const [s,d,c] of [[0,.064,'#aa9381'],[.073,.096,white]]) {
        a.panel(x,5.41+s,1.087-2*s,1.788-2*s,d,c);
        a.panel(x,6.002+s,2.203-2*s,.64-2*s,d+.009,c);
    }
    for(let i=0;i<p.length;i++) {
        const f=streetWall(B,p[i],p[(i+1)%p.length],y,true);
        courses(f);
        if(i) {
            f.box(f.span/2,-.54,f.span,1.437,.097,.116,stone);
            f.box(f.span/2,.891,f.span,.084,.123,.149,white);
        }
        if(i!==1 && i!==27)continue;
        const dir=i===1?1:-1;
        const pos=d=>dir>0?d:f.span-d;
        for(const d of [.911,2.321])arcade(f,pos(d));
        f.box(pos(3.619),.01,.087,7.352,.219,.116,'#6e6560');
        // Narrow barred opening above the stone course.
        const u=pos(6.227);
        f.box(u,4.864,.591,1.194,.098,.132,'#a1896d');
        f.panel(u,4.972,.335,.917,.117,glass);
        f.box(u,4.817,.708,.08,.184,.218,stone);
        for(const d of [-.083,.083])f.box(u+d,4.958,.024,.933,.16,.062,iron);
        for(const h of [5.14,5.38,5.62])f.box(u,h,.339,.028,.159,.057,iron);
    }
}

// The fence is beyond the walking area's generic barrier draw radius.
// These 25 metal runs over three OSM wall polygons leave both gates free.
function churchyard(ctx,B,p) {
    const range=(first,n)=>Array.from({length:n},(_,i)=>'w'+(first+i));
    const base=['w1180294457','w1180294460','w1180294461'];
    const piers=[...range(1180294464,7),...range(1180294477,5),...range(1180294485,2),...range(1180297701,13)];
    const rails=[...range(1180294471,6),...range(1180294487,7),...range(1180454944,12)];
    const walls=[...base,...piers].map(id=>ctx.data.areas?.find(r=>r.id===id));
    const metal=rails.map(id=>ctx.data.ways.find(r=>r.id===id));
    const gate=ctx.data.ways.find(r=>r.id==='w1459898902' && r.k==='gate');
    const local=([x,z])=>x>465 && x<499 && z>-454 && z<-414;
    if(gate?.pts?.length!==3 || gate.pts[1][0]!==466.2 || gate.pts[1][1]!==-423.7 ||
       walls.some((r,i)=>r?.barrier!=='wall' || !r.poly?.length || !r.poly.every(local) ||
           +r.height!==(i<3 ? .5 : 1.8) || +(r.min_height??0)!==(i<3 ? 0 : .5)) ||
       metal.some(r=>r?.k!=='fence' || r.material!=='metal' || +r.height!==1.7 ||
           +r.min_height!==.5 || r.pts?.length!==2 || !r.pts.every(local)))return [];
    for(const w of walls) {
        const g=Math.min(...w.poly.map(a=>ctx.ground.heightAt(...a)));
        if(w.min_height) {
            const c=centroid(w.poly);
            B.prism(w.poly,g+.425,g+1.691,'#ae6348','paint');
            B.prism(expand(w.poly,c,1.087),g+1.691,g+1.8,stone,'paint',{bottom:true});
        }else B.prism(w.poly,g-.129,g+.5,'#ae9f8c','paint');
        ctx.poly(w.poly,{y0:g-.16,y1:g+Number(w.height),source:w.id,sources:[w.id]});
    }
    for(const w of metal) {
        const [a,b]=w.pts,base=ctx.ground.heightAt(...mid(a,b));
        const f=streetWall(B,a,b,base),n=Math.ceil(f.span/.161);
        for(const h of [.599,1.485])f.box(f.span/2,h,f.span,.042,.031,.062,'#625b56');
        for(let j=0;j<n;j++)f.box((j+.5)*f.span/n,.399,.024,1.301,.014,.028,'#6d6762');
        ctx.box(...mid(a,b),f.span/2,.035,f.yaw,{y0:base+.47,y1:base+1.7,source:w.id,sources:[w.id]});
    }
    // The parish's front view shows paving at the entrance. Taper the
    // walk to the surveyed opening. Its width inside is an estimate.
    const f=streetWall(B,p[0],p[1],0),x=f.span/2;
    ctx.painter.poly([gate.pts[0],f.point(x-3.12,6.13),f.point(-.4,6.13),
        f.point(-.4,-.2),f.point(f.span+.4,-.2),f.point(f.span+.4,6.13),
        f.point(x+3.12,6.13),gate.pts[2]],'#a28b7d','slab');
    return [...base,...piers,...rails];
}

function roofMaterial() {
    const c=canvas(128,128),g=c.getContext('2d');
    // Fired rounds and the lap shadow at the end of each course.
    for(let i=0;i<8;i++)for(let j=0;j<5;j++){
        const x=16*i,h=128/5,y=j*h;
        g.fillStyle=['#884635','#92533c','#804235','#9a553e'][(i*i+3*j+i*j)%4];
        g.fillRect(x,y,16,h+1);
        g.fillStyle='rgba(38,18,15,.42)';
        g.fillRect(x,y,4,h);g.fillRect(x,y+h-3,16,3);
        g.fillStyle='rgba(255,210,160,.38)';
        g.fillRect(x+8,y,3,h-3);
    }
    return new MeshStandardMaterial({map:canvasTexture(c,{repeat:true}),roughness:.83});
}

const xyz=([x,z],h)=>[x,h,z];
const mid=([x,z],[u,v])=>[(x+u)/2,(z+v)/2];
const expand=(p,c,f)=>p.map(([x,z])=>[c[0]+(x-c[0])*f,c[1]+(z-c[1])*f]);

// Project tile coordinates along each eave. Keep the tile size constant
// across all three curved apses, the hipped nave and the tower cap.
function slope(B,a,b,q,p) {
    let dx=b[0]-a[0],dz=b[2]-a[2];
    const len=Math.hypot(dx,dz);
    if(dz*(q[0]-a[0])-dx*(q[2]-a[2])<0) {
        [a,b]=[b,a];[p,q]=[q,p];dx=-dx;dz=-dz;
    }
    const uv=([x,y,z])=>[((x-a[0])*dx+(z-a[2])*dz)/(len*1.48),
        Math.hypot(((x-a[0])*dz-(z-a[2])*dx)/len,y-a[1])/1.57];
    B.quad(a,b,q,p,'#ffffff','tiles',[0,0,len/1.48,0,...uv(q),...uv(p)]);
}

function naveRoof(B,y,nave) {
    // Omit one intermediate point along the north wall only on the roof.
    const p=nave.poly.slice(0,-1);
    const roof=p.map(([x,z],i)=>{
        const [u,v]=p[(i+p.length-1)%p.length],[s,t]=p[(i+1)%p.length];
        const left=Math.hypot(x-u,z-v),right=Math.hypot(s-x,t-z);
        const factor=.675/(1+((x-u)*(s-x)+(z-v)*(t-z))/(left*right));
        return [x-factor*((z-v)/left+(t-z)/right),z+factor*((x-u)/left+(s-x)/right)];
    });
    const high=y+nave.h,low=high-nave.roofH;
    B.prism(roof,low-.148,low,brown,'paint',{bottom:true,noTop:true});
    const cross=xyz([499.7,-430.29],high),west=xyz([486.9,-427.67],high);
    const ridge=[west,west,...Array(25).fill(cross)];
    for(const [start,centre] of [[2,[499.52,-428.02]],[10,[504.23,-431.29]],[18,[498.46,-432.67]]]) {
        const peak=xyz(centre,high-.073);
        for(let i=start+1;i<start+8;i++)ridge[i]=peak;
        // Close the two hips against the main ridge.
        for(const i of [start,start+8]) {
            const tip=xyz(roof[i],low);
            if(i===start)slope(B,tip,peak,cross,cross);
            else slope(B,peak,tip,cross,cross);
        }
    }
    for(let i=0;i<roof.length;i++){
        const j=(i+1)%roof.length;
        const a=xyz(roof[i],low),b=xyz(roof[j],low);
        if(i>=2 && i<26) {
            const apex=ridge[i===2||i===10||i===18?j:i];
            slope(B,a,b,apex,apex);
        }else slope(B,a,b,ridge[j],ridge[i]);
    }
    B.rod(west,cross,.084,tile,'paint',6);
}

function tower(B,y,square,drum,cap) {
    const c=mid(square.poly[0],square.poly[2]);
    const atBase=y+square.h-square.roofH;
    B.prism(square.poly,y+7.6,atBase,spotWallColour(square),'paint',{noTop:true});
    const ledge=expand(square.poly,c,1.074);
    B.prism(ledge,atBase-.137,atBase,stone,'paint',{bottom:true,noTop:true});
    for(let i=0;i<4;i++){
        slope(B,xyz(ledge[i],atBase),xyz(ledge[(i+1)%4],atBase),xyz(c,y+square.h),xyz(c,y+square.h));
    }
    B.prism(drum.poly,atBase,y+drum.h,spotWallColour(drum),'paint');
    // The survey describes a near-round drum and an eight-sided cap.
    // Fit the arch faces tangent to the drum on the eight cap bearings.
    for(let i=0;i<cap.poly.length;i++){
        const angle=-Math.PI*(i+.25)/4, nx=Math.cos(angle),nz=Math.sin(angle);
        const radius=Math.max(...drum.poly.map(([x,z])=>Math.hypot(x-c[0],z-c[1])));
        const along=d=>[c[0]+(radius+.018)*nx+d*nz,c[1]+(radius+.018)*nz-d*nx];
        const half=radius*Math.tan(Math.PI/8);
        const f=streetWall(B,along(-half),along(half),y,true);
        f.box(half,9.485,2*half+.024,4.362,.026,.434,spotWallColour(drum));
        arch(f,half,9.873,.282,2.443,.049,.113,stone,iron);
        for(let j=0;j<17;j++)f.panel(half,9.932+j*.14,.552,.033,.085,'#634e42');
        for(const h of [10.577,11.657])f.box(half,h,.56,.11,.114,.103,stone);
        f.box(half,9.811,.892,.092,.218,.212,stone);
        arch(f,half,12.373,half-.154,0,.058,.139,white,null);
        for(let j=0;j<18;j++) {
            const point=(a,r)=>at(f,half+Math.cos(a)*r,12.373+Math.sin(a)*r,.201);
            const a=Math.PI*(j+.2)/18,b=Math.PI*(j+.8)/18;
            f.quad(point(a,half-.107),point(a,half-.032),point(b,half-.032),point(b,half-.107),brown);
        }
        f.box(half,13.567,f.span,.056,.089,.132,stone);
        f.box(half,13.677,f.span,.089,.12,.185,stone);
    }
    const rim=expand(cap.poly,c,1.152);
    B.prism(rim,y+13.766,y+cap.minH,brown,'paint',{noTop:true,bottom:true});
    const peak=xyz(c,y+cap.h-.945);
    for(let i=0;i<rim.length;i++){
        const a=xyz(rim[i],y+cap.minH),b=xyz(rim[(i+1)%rim.length],y+cap.minH);
        slope(B,a,b,peak,peak);
        B.rod(a,peak,.052,tile,'paint',5);
    }
    B.cyl(c[0],peak[1]-.075,c[1],.134,.21,brown,'paint',8,.45);
    B.box(c[0],peak[1]+.053,c[1],.056,.892,.062,iron,'paint');
    B.box(c[0],peak[1]+.613,c[1],.062,.059,.533,iron,'paint');
}
