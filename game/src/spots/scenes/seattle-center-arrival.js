// The Space Needle drop-off. See research/seattle-center-arrival.md for the
// photographic sightlines, inferred dimensions and the separate parking kerb.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, distPolyline, inPoly, lerp, rng, textPlane } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';

const MAIN = 'w241876407', WEST = 'w394260006', LINK = 'w394260012';
const STEEL = '#424d52', FLANGE = '#59666b';
const between = (a,b,t) => [lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
const parking = ctx => ctx.data.areas.find(a=>a.id==='w394259994' && a.amenity==='parking')?.poly;

// Stations run between the mapped inner and outer curves. The short tongue
// leading to the entrance is framed separately. It carries no columns.
function stations(id,p,kerb) {
    if (id===MAIN && p.length===26 && kerb?.length===33 &&
        p[0][0]===-1.9 && p[7][0]===-15.9 && p[18][0]===16.2 &&
        p[8][0]===kerb[0][0] && p[16][1]===kerb[10][1] &&
        kerb.slice(1,10).every(([x,z])=>inPoly(x,z,p))) {
        return [[p[7],p[9]], [p[6],p[10]], [p[5],between(p[10],p[11],.46)],
            [p[3],between(p[10],p[11],.77)], [p[2],p[11]], [p[23],p[12]],
            [p[21],p[13]], [p[20],p[14]], [p[19],p[15]], [p[18],p[16]]];
    }
    if (id===WEST && p.length===11 && p[0][0]===-33.3 && p[5][0]===-14.9)
        return [[p[0],p[10]], [p[1],p[9]], [p[2],p[8]], [p[3],p[7]], [p[4],p[6]]];
    if (id===LINK && p.length===7 && p[0][0]===-18.8 && p[5][1]===33.2)
        return [[p[0],p[2]], [p[6],p[3]], [p[5],p[4]]];
    return null;
}

export function glassCanopy(ctx,id,posts) {
    const roof = ctx.data.buildings.find(b=>b.id===id);
    if (ctx.skipBuildings.has(id) || roof?.k!=='roof' || roof.mat!=='glass' || roof.layer!==1 ||
        roof.h!==4.3 || roof.part || roof.holes?.length || !roof.poly) return null;
    const ring=roof.poly, kerb=parking(ctx), ribs=stations(id,ring,kerb);
    if (!ribs) return null;
    const main=id===MAIN, b=new GeoBatch(), { datum, height }=sourceRecord(roof,0,ctx.ground), y=datum+height;
    const glass=new THREE.MeshStandardMaterial({color:main?'#bfd9df':'#bcdbdf', transparent:true,
        opacity:main ? .48 : .8, roughness:main ? .18 : .43, metalness:.04, side:THREE.DoubleSide, depthWrite:false});
    glass.forceSinglePass=true;
    b.flat(ring,y,'#ffffff','canopyGlass');
    function beam([x,z],[u,v],top,h,w,col=STEEL) {
        b.box((x+u)/2,y-top-h-.006,(z+v)/2,Math.hypot(u-x,v-z)+.018,h,w,col,'metal',Math.atan2(z-v,u-x));
    }
    for (let i=0;i<ring.length;i++) beam(ring[i],ring[(i+1)%ring.length],0,main ? .15 : .08,.07);
    if (main) {
        beam(ring[2],ring[23],0,.24,.16);
        for (const t of [.25,.5,.75]) beam(between(ring[0],ring[24],t),between(ring[2],ring[23],t),0,.082,.055);
    }
    for (const [i,[a,d]] of ribs.entries()) {
        // Flanged ribs with narrow intermediate glass divisions.
        beam(a,d,.04,main ? .205 : .12,.058);
        beam(a,d,main ? .245 : .16,.04,main ? .183 : .105,FLANGE);
        if (!i) continue;
        const [u,v]=ribs[i-1];
        for (const t of main?[.25,.5,.75]:[.5])
            beam(between(u,v,t),between(a,d,t),.006,.09,.072);
        beam(between(u,a,.5),between(v,d,.5),.005,.071,.051);
    }
    const spine=main?kerb.slice(0,11):id===WEST?ring.slice(0,6):[ring[2],ring[3],ring[4]];
    for (let i=1;i<spine.length;i++) {
        beam(spine[i-1],spine[i],main ? .285 : .20,main ? .21 : .10,main ? .19 : .15);
        if (main) beam(spine[i-1],spine[i],.495,.048,.36,FLANGE);
    }
    const supports=main?[1,3,6,8]:id===WEST?[0,2,4]:[0];
    for (const index of supports) {
        const [x,z]=spine[index], g=ctx.ground.heightAt(x,z), h=y-g-(main ? .543 : .30);
        if (h<2.35 || posts.some(p=>Math.hypot(p.x-x,p.z-z)<1.2)) continue;
        if (main) {
            b.cyl(x,g,z,.193,h,STEEL,'metal',14);
            b.box(x,g-.03,z,.55,.085,.55,FLANGE,'metal');
            b.box(x,y-.598,z,.52,.048,.48,FLANGE,'metal');
            // Conduit and a downlight on the sidewalk side of each pier.
            b.cyl(x,g,z-.215,.044,h,FLANGE,'metal',7);
            b.box(x,y-.98,z-.31,.16,.10,.36,STEEL,'metal');
            b.cyl(x,y-1.16,z-.54,.122,.36,FLANGE,'metal',12);
            b.cyl(x,y-1.175,z-.54,.10,.016,'#f5eacd','metal',10);
        } else b.box(x,g-.03,z,.19,h+.033,.19,FLANGE,'metal');
        posts.push({x,z});
        ctx.circle(x,z,main ? .24 : .14,h,{source:id,post:true});
    }
    const group=b.build('glass-canopy-'+id,{matOverrides:{canopyGlass:glass}});
    group.getObjectByName('glass-canopy-'+id+':canopyGlass').castShadow=false;
    group.userData.sourceId=id;
    group.userData.sourceDatum=datum;
    ctx.skipBuildings.add(id);
    ctx.add(group);
    return [...ring,ring[0]];
}

// Looking west from the loop, the valet window sits in the end of the shrub
// bed. The dark returns enclose the desk rather than representing a shop.
function valet(ctx,b,bed) {
    const x=-12.9, z=28.75, y=ctx.ground.heightAt(x,z), yaw=1.03;
    const s=Math.sin(yaw), c=Math.cos(yaw);
    const at=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
    const footprint=[at(-1,-.8),at(1,-.8),at(1,.8),at(-1,.8)];
    if (!footprint.every(([u,v])=>inPoly(u,v,bed))) return;
    const box=(u,v,h,w,d,t,col)=>{
        const [px,pz]=at(u,v);
        b.box(px,y+h,pz,w,t,d,col,'metal',yaw);
    };
    const body='#2a3733', sill='#94a09c', trim='#141f20';
    box(0,0,-.08,2,1.6,1.105,body);
    box(0,.826,1.025,2.10,.34,.064,sill);
    box(0,-.74,1.025,2,.12,1.22,trim);
    box(.28,-.49,1.05,.75,.24,.05,sill);
    box(.26,-.49,1.10,.41,.14,.30,'#243238');
    box(.26,-.407,1.13,.37,.025,.23,'#79a6bf');
    for (const side of [-1,1]) {
        for (const v of [-.74,0,.74]) box(.956*side,v,1.025,.088,.088,1.20,trim);
        box(.956*side,0,1.67,.075,1.47,.065,trim);
        box(.99*side,0,1.023,.11,1.64,.075,sill);
        box(.92*side,.842,1.09,.045,.045,1.11,trim);
    }
    box(0,0,2.20,2.18,1.78,.36,body);
    box(0,0,2.56,2.26,1.88,.061,trim);
    const sign=textPlane('Valet Parking',2.12,.34,{bg:body,fg:'#f3f4ec',ppm:200});
    const [a,d]=at(0,.901); sign.position.set(a,y+2.38,d); sign.rotation.y=yaw;
    ctx.add(sign);
    ctx.poly(footprint,{source:'needle-valet',y0:y-.1,y1:y+2.62});
}

// Draw after the broad plaza paint. The OSM planting bed should stay green,
// and the kerb remains identifiable even where the pavement crosses the loop.
export function buildArrival(ctx,needle) {
    const kerb=parking(ctx);
    const bed=ctx.data.areas.find(a=>a.id==='w394259987' && a.landuse==='shrubs')?.poly;
    const door=ctx.data.ways.find(w=>w.id==='w1136496123')?.pts;
    if (!ctx.skipBuildings.has(MAIN) || !kerb || bed?.length!==18 || bed[0][0]!==-23.3 || !door) return;
    const b=new GeoBatch(), random=rng(241876407);
    ctx.painter.line(kerb.slice(0,11),6,'#b4afa6','slab');
    ctx.painter.poly(kerb,'#a59f93','slab');
    ctx.painter.line(kerb.slice(0,11),.37,'#787976','slab');
    ctx.painter.poly(bed,'#425132','grass');

    // Maintain the south door sightline and keep the visitor queue on its
    // east side unobstructed. The grey balls have a small flat foot.
    for (let i=-8;i<=6;i++) {
        if (i===1 || i===2) continue;
        const x=needle.x+21.65*Math.sin(i*.124), z=needle.z+21.65*Math.cos(i*.124);
        if (distPolyline(x,z,door).d<1.2) continue;
        const y=ctx.ground.heightAt(x,z);
        b.cyl(x,y-.04,z,.225,.125,'#505351','concrete',10);
        b.sphere(x,y+.405,z,.385,.385,.385,'#8d908e','concrete',14,9);
        ctx.painter.circle(x,z,.35,'#878580','slab');
        ctx.circle(x,z,.385,.79,{source:'needle-ball'});
    }

    // Bins on the pavement side of the columns, leaving the parking bays open.
    for (const i of [1,3,6]) {
        const [u,v]=kerb[i], x=u+(i===6?-1:1), z=v-(i===1 ? .95 : .42), y=ctx.ground.heightAt(x,z);
        b.cyl(x,y-.035,z,.26,.88,'#969c96','concrete',12);
        for (let j=0;j<4;j++) b.cyl(x,y+.64+j*.05,z,.263,.02,'#575d59','concrete',12);
        b.cyl(x,y+.845,z,.26,.047,'#b5b7b1','concrete',12,.94);
        b.cyl(x,y+.892,z,.157,.005,'#242a2b','concrete',12);
        ctx.circle(x,z,.26,.90,{source:'needle-bin'});
    }
    valet(ctx,b,bed);
    // Layered clusters in the planting polygon, set back from the pavement.
    const greens=['#375235','#4a6237','#385d41','#57783c','#59713c'];
    for (let x=-28;x<-8;x+=1.29) for (let z=21;z<38;z+=1.34) {
        const a=x+.48*random(), d=z+.64*random();
        if (!inPoly(a,d,bed) || distPolyline(a,d,bed).d<.73 || Math.hypot(a+12.9,d-28.75)<1.82) continue;
        const h=.7+random()*.64+(d<29 && a<-16 ? 1.32 : 0);
        b.sphere(a,ctx.ground.heightAt(a,d)+.35*h,d,1.14,.68*h,1.17,greens[Math.floor(random()*greens.length)],'plant',8,6);
    }
    // Small variations shared by coincident vertices break up the repeated
    // crowns without adding a material or alpha overdraw.
    const plants=b.parts.get('plant');
    if (plants) for (let i=0;i<plants.pos.length;i+=3) {
        const n=Math.sin(plants.pos[i]*21+plants.pos[i+1]*9+plants.pos[i+2]*27);
        plants.pos[i+1]+=n*.11;
        for (let j=i;j<i+3;j++) plants.col[j]*=.84+.27*n;
    }
    ctx.add(b.build('needle-arrival'));
}
