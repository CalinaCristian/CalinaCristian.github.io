// The open tennis bowl on the far west edge of the Parliament visit.
// See research/arena-centrala.md for the photographs and estimated sections.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const ARENA = 'r3361439', COURT = 'w250099281';
const mix = (a,b,t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);

// Prepare before the generic city pass. The court and the courtyard
// must still coincide exactly, including the order of the four corners.
export function prepareArena(ctx) {
    const b = ctx.data.buildings.find(v=>v.id===ARENA);
    const pitch = ctx.data.areas.find(a=>a.id===COURT);
    if (!b || ctx.skipBuildings.has(ARENA) || b.k!=='stadium' || b.h!=null || b.lv!=null ||
        b.hasParts || b.part || b.minH!=null || b.minLv!=null || b.roof || b.roofTags ||
        b.poly.length!==28 || b.holes?.length!==1 || b.holes[0].length!==4 ||
        pitch?.leisure!=='pitch' || pitch.surface!=='clay' || pitch.poly.length!==4) return;
    const court = b.holes[0];
    const corners = [[-1112.9,-407.3],[-1115.9,-369.1],[-1093,-367.3],[-1090.1,-405.5]];
    if (court.some((p,i)=>distance(p,corners[i])>.06 || distance(p,pitch.poly[i])>.001)) return;
    // Every seven vertices describe one rounded corner. Test both ends
    // of each arc so an edited ring cannot thread steps across the court.
    const ends = [[-1071.7,-408.1],[-1083.1,-419.4],[-1120.6,-422.3],[-1132.6,-412.7],
        [-1136.1,-364.7],[-1125.2,-355.6],[-1089.4,-352.8],[-1075,-364]];
    if (ends.some((p,i)=>distance(p,b.poly[7*(i>>1)+6*(i%2)])>.06)) return;
    const concrete = spotWallColour(b);
    if (!concrete) return;
    ctx.skipBuildings.add(ARENA);
    ctx.exclude.push(b.poly);
    return () => {
        const record = sourceRecord(b,0,ctx.ground), batch = new GeoBatch();
        const y = Math.max(record.datum,...court.map(([x,z])=>ctx.ground.heightAt(x,z)))+.045;
        const cx = court.reduce((n,p)=>n+p[0]/4,0), cz = court.reduce((n,p)=>n+p[1]/4,0);
        const angle = Math.atan2(court[1][0]-court[0][0],court[1][1]-court[0][1]);
        const sn = Math.sin(angle), cs = Math.cos(angle);
        const at = (x,h,z) => [cx+x*cs+z*sn,y+h,cz-x*sn+z*cs];
        const box = (x,h,z,w,t,d,col) => batch.box(...at(x,h,z),w,t,d,col,'concrete',angle);
        const bowl = stands(batch,b.poly,court,y,record.bottom,concrete);
        playingSurface(batch,court,y,at,box);
        // West media gallery, twelve panes under one pale overhanging cap.
        for (let i=-3;i<=3;i++) box(-28,6.41,i*3.12,3.94,1.95,.34,concrete);
        box(-28,8.28,0,3.95,2.86,19.96,'#253552');
        box(-28,11.14,0,4.86,.21,20.53,'#d1cdc4');
        for (let i=0;i<12;i++) {
            const z = (i-5.5)*1.61;
            box(-26,8.93,z,.13,1.74,1.42,'#c4c5bb');
            box(-25.92,9.04,z,.08,1.51,1.26,'#253340');
        }
        for (const z of [-10.8,10.8]) {
            box(-28,6.54,z,.15,6.32,.14,'#595652');
            box(-28,12.58,z,.22,.91,1.65,'#413f40');
            for (const dz of [-.53,0,.53]) for (const h of [12.8,13.23])
                box(-27.87,h,z+dz,.12,.35,.42,'#cec9b4');
        }
        // Open steel platform above the centre of the west gallery.
        for (const z of [-1,1]) for (const x of [-29,-27]) box(x,11.35,z,.064,2.9,.064,'#5c5754');
        for (const x of [-29,-27]) {
            for (const s of [-1,1])
                batch.rod(at(x,11.35,-s),at(x,13.48,s),.038,'#534e49','concrete',4);
        }
        box(-28,13.46,0,2.3,.15,2.38,'#4c4b47');
        for (const s of [-1,1]) {
            box(-28,14.24,s,2.06,.05,.05,'#534e49');
            box(-28+s,14.24,0,.05,.05,2.03,'#534e49');
        }
        ctx.poly(b.poly,{holes:b.holes,source:ARENA,sources:[ARENA],y0:record.bottom-30,y1:y+8});
        const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.91,side:THREE.DoubleSide});
        const group=batch.build('arena-centrala',{castShadow:false,matOverrides:{concrete:material}});
        const tiers=new THREE.Mesh(bowl,material);
        tiers.name='arena-centrala:stands';
        tiers.receiveShadow=true;
        group.add(tiers);
        ctx.add(group);
        return group;
    };
}

// Keep the continuous ring including the curved corners. The inside of
// each arc converges on the corresponding corner of the playing surface.
// Emit one indexed geometry for the repetitions instead of allocating a
// mesh or a BufferGeometry per riser, seat or aisle.
function stands(batch,outer,court,y,ground,concrete) {
    const pos=[], colours=[], index=[], palette=new Map();
    function panel(a,b,c,d,paint) {
        let col=palette.get(paint);
        if (!col) { col=new THREE.Color(paint); palette.set(paint,col); }
        const i=pos.length/3;
        // The first tread on a bend starts at a single mapped corner.
        // Emit a triangle there, keeping every index and normal valid.
        const corner = a[0]===b[0] && a[1]===b[1] && a[2]===b[2];
        for (const p of corner ? [a,c,d] : [a,b,c,d]) {
            pos.push(...p);
            colours.push(col.r,col.g,col.b);
        }
        index.push(i,i+1,i+2);
        if (!corner) index.push(i,i+2,i+3);
    }
    const first = i=>court[(3+Math.floor(i/7))%4];
    const rows=16, rise=.365;
    for (let i=0;i<outer.length;i++) {
        const j=(i+1)%outer.length, straight=first(i)!==first(j);
        const cuts=straight ? [0,.083,.133,.265,.31,.69,.735,.867,.917,1] : [0,1];
        const point=(u,t,h)=>{
            const a=mix(first(i),outer[i],t), b=mix(first(j),outer[j],t);
            return [a[0]+(b[0]-a[0])*u,y+h,a[1]+(b[1]-a[1])*u];
        };
        const strip=(u,v,t0,h0,t1,h1,col)=>
            panel(point(u,t0,h0),point(v,t0,h0),point(v,t1,h1),point(u,t1,h1),col);
        if (straight) strip(0,1,0,ground-y,0,1.69,'#264d50');
        // A recessed back wall below the rake and ribs around the outer walk.
        strip(0,1,.81,ground-y,.81,5.71,'#8e897f');
        strip(0,1,.81,5.71,1,7.03,'#a7a397');
        strip(0,1,1,7.03,1,7.95,concrete);
        strip(0,1,1,7.95,1,8.04,'#e4dfcf');
        const n=Math.ceil(distance(outer[i],outer[j])/5.5);
        for(let k=0;k<n;k++) {
            const [x,,z]=point(k/n,.977,0);
            batch.box(x,ground,z,.52,y+7.14-ground,.54,concrete);
            if (straight) {
                const u=(k+.5)/n;
                strip(u-.044,u+.044,.918,ground-y,.918,5.92,'#79776e');
                strip(u-.04,u+.04,.919,.36,.919,2.81,'#484644');
            }
        }
        const innerLength = distance(first(i),first(j)), outerLength = distance(outer[i],outer[j]);
        for (let row=0;row<rows;row++) {
            const t=row/rows,back=(row+1)/rows,h=1.69+row*rise;
            const width = innerLength+(outerLength-innerLength)*(t+.047);
            for (let k=1;k<cuts.length;k++) {
                const a=cuts[k-1],b=cuts[k],aisle=straight && !(k%2);
                if (row) strip(a,b,t,h-rise,t,h,aisle?'#517b70':'#787d79');
                strip(a,b,t,h,back,h,aisle?'#72b897':'#a3aaa5');
                if (aisle) continue;
                const seat = row<4?'#346859':(row%2?'#748d82':'#819c91');
                strip(a,b,t+.017,h+.22,t+.047,h+.22,seat);
                const count = Math.floor((b-a)*width/.53);
                for (let m=0;m<count;m++) {
                    const left=a+(b-a)*(m+.045)/count, right=a+(b-a)*(m+.955)/count;
                    const paint = (m+row*3+k)%7===0 ? (row<4?'#255c53':'#6a807b') : seat;
                    strip(left,right,t+.047,h+.22,t+.051,h+.56,paint);
                }
                strip(a,b,t+.017,h+.035,t+.017,h+.22,'#495654');
            }
        }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
    g.setIndex(index);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
}

function playingSurface(batch,court,y,at,box) {
    batch.flat(court,y,'#b86343','concrete');
    const white='#f3e9d6';
    for (const s of [-1,1]) {
        box(0,.005,s*11.85,10.97,.012,.07,white);
        box(0,.005,s*6.375,8.13,.012,.05,white);
        for (const x of [5.46,4.09]) box(s*x,.005,0,.05,.012,23.63,white);
        box(s*6.398,0,0,.078,1.07,.078,'#453e35');
        box(0,.005,s*11.765,.05,.012,.1,white);
    }
    box(0,.005,0,.05,.012,12.7,white);
    const top=x=>at(x,.914+.156*(x/6.398)**2,0);
    for (let i=0;i<12;i++) {
        const x=(i/6-1)*6.398;
        batch.rod(top(x),top(x+6.398/6),.028,white,'concrete',5);
    }
    for(let i=-56;i<=56;i++) box(i*.112,0,0,.007,top(i*.112)[1]-y,.007,'#433e35');
    for(let i=1;i<=9;i++) box(0,i*.094,0,12.796,.007,.007,'#433e35');
}
