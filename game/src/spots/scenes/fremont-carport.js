// The alley between North 35th and North 36th. Geometry and photo references
// in research/seattle-fremont-outbuildings.md. Coordinates in metres.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { COL, polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const canopy = 'w234934647', garage = 'w234934635';
const canopyRing = [[54.9,9.4],[60.6,10.7],[59.4,16.2],[53.7,14.9]];
const garageRing = [[53.7,27.4],[49.8,26.6],[51.1,20.8],[55,21.6]];

export function reserveFremontAlley(ctx) {
    if (ctx.data.id !== 'fremont-troll') return;
    const exact = (id, ring, height, roof) => ctx.data.buildings.find(b => b.id === id &&
        !ctx.skipBuildings.has(id) && b.k === 'yes' && b.estimatedHeight === height &&
        b.estimatedRoof === roof && JSON.stringify(b.poly) === JSON.stringify(ring) &&
        Object.keys(b).every(k => ['id','k','poly','estimatedHeight','estimatedRoof','reviewedFloors','_bb'].includes(k)));
    const carport = exact(canopy,canopyRing,1.75,'flat'), shed = exact(garage,garageRing,3.25,'gabled');
    if (!carport && !shed) return;
    // The carport replaces the solid. The gabled shed keeps its native roof,
    // terrain datum, full footprint and collision.
    if (carport) ctx.skipBuildings.add(canopy);
    return () => {
        if (carport) drawCarport(ctx, carport);
        if (shed) siding(ctx, shed);
    };
}

function frame(a,b) {
    const dx=b[0]-a[0], dz=b[1]-a[1], width=Math.hypot(dx,dz);
    const at=(u,v)=>[a[0]+(dx*u-dz*v)/width,a[1]+(dz*u+dx*v)/width];
    const point=(u,y,v)=>{const [x,z]=at(u,v); return [x,y,z];};
    return { at, point, width, yaw:-Math.atan2(dz,dx) };
}

function drawCarport(ctx, b) {
    const batch=new GeoBatch(), {datum,height,bottom}=sourceRecord(b,0,ctx.ground);
    const top=datum+height, beam=top-.18, {at,point,width,yaw}=frame(...b.poly);
    const depth=Math.hypot(b.poly[3][0]-b.poly[0][0],b.poly[3][1]-b.poly[0][1]);
    const box=(u,v,w,d,lo,hi,c)=>{
        const [x,z]=at(u,v);
        batch.box(x,lo,z,w,hi-lo,d,c,'wood',yaw);
    };
    const solid=(poly,lo,hi)=>ctx.colliders.push({
        ...polyCollider(poly,lo,hi),source:b.id,sources:[b.id]
    });
    const timber='#804d38', side=spotWallColour(b), dark='#533831';
    // South is open. Three independent timber runs support both bays.
    for (const u of [.12,width/2,width-.12]) {
        const colour=u===.12 ? '#944a39' : u===width/2 ? dark : side;
        const tones=[1,.86,.93,1.11,.94].map(f=>new THREE.Color(colour).multiplyScalar(f));
        for (const v of [.12,depth/2,depth-.12])
            box(u,v,.14,.14,bottom,beam,colour);
        const n = 34, pitch = (depth-.26)/n;
        for (let i=0;i<n;i++) {
            const v=.13+(i+.5)*pitch, y=ctx.ground.heightAt(...at(u,v));
            box(u,v,.055,pitch-.012,y-.04,beam,tones[i%tones.length]);
        }
        for (const v of [.2,depth/2+.08]) {
            const end=v+depth/2-.28;
            for (const s of [-1,1]) {
                const x=u+.056*s;
                batch.rod(point(x,beam-.05,v),point(x,ctx.ground.heightAt(...at(x,end))+.13,end),
                    .052,timber,'wood',4);
            }
        }
        solid([at(u-.09,.05),at(u+.09,.05),at(u+.09,depth-.05),at(u-.09,depth-.05)],bottom,beam);
        box(u,depth/2,.15,depth,beam,top-.055,timber);
    }
    for (let i=0;i<=10;i++) box(width/2,.045+i*(depth-.09)/10,width,.085,beam,top-.045,timber);
    for (let i=0;i<=8;i++) box(.046+i*(width-.092)/8,depth/2,.046,depth,top-.045,top-.01,'#a37859');
    batch.flat(b.poly,top,'#c5b4aa','sheet');
    const sheet=new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.42,
        roughness:.52,side:THREE.DoubleSide,depthWrite:false});
    sheet.forceSinglePass=true;
    const group=batch.build('fremont-carport',{matOverrides:{sheet}});
    group.getObjectByName('fremont-carport:sheet').castShadow=false;
    group.userData.source=b.id;
    ctx.add(group);
    solid(b.poly,beam,top);
    ctx.painter.poly(b.poly,COL.concreteRoad,'slab');
    // The paved approach meets the alley. The dark roadway itself is a mesh.
    ctx.painter.poly([b.poly[3],b.poly[2],at(width,depth+4),at(0,depth+4)],COL.concreteRoad,'slab');
}

function siding(ctx,b) {
    const native=ctx.extras.buildings.geometryCache.volumes.find(v=>v.source===garage);
    if (!native || native.residual) return;
    const batch=new GeoBatch(), colour=spotWallColour(b), {minH,datum,h,roofTop}=native;
    const trim='#f5e8d0', edge='#5b5149';
    for (let i=0;i<4;i++) {
        const {width:w,yaw,at,point}=frame(b.poly[i],b.poly[(i+1)%4]);
        const box=(u,v,lo,width,d,height,c)=>{
            const [x,y,z]=point(u,lo,-v);
            batch.box(x,y,z,width,height,d,c,'wood',yaw);
        };
        box(w/2,.016,minH,w,.038,datum-minH+.12,'#a39987');
        const pitch=(h-datum-.12)/15;
        for (let j=0;j<15;j++) {
            const y=datum+.12+j*pitch;
            box(w/2,.023,y,w,.055,pitch,colour);
            batch.quad(point(0,y,-.053),point(0,y+.012,-.053),
                point(w,y+.012,-.053),point(w,y,-.053),'#b09b7c','wood');
        }
        for (const u of [.046,w-.046]) box(u,.053,datum+.12,.095,.041,h-datum-.12,trim);
        if (i%2) {
            box(w/2,.045,h-.095,w+.12,.16,.108,edge);
            // The unroofed trellis stands on the east side, outside the shed
            // footprint. Its posts alone obstruct the path below.
            if (i===3) {
                const oak='#986541', reach=2.18;
                // The OSM alley passes close to the north gable. Shorten the
                // trellis at that end so neither upright is in the road.
                let start=0;
                while (start<w && ctx.roads?.inCarriage(...at(start,-reach),.23)) start+=.1;
                const length=w-start;
                if (length<2) continue;
                box(start+length/2,reach,h-.225,length,.13,.135,oak);
                for (const u of [start+.18,w-.18]) {
                    box(u,reach,minH,.124,.124,h-.225-minH,oak);
                    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>{
                        const [x,,z]=point(u+.066*s,h,-reach+.066*t);
                        return [x,z];
                    });
                    ctx.colliders.push({...polyCollider(ring,minH,h-.225),source:b.id,post:true});
                }
                for (let j=0;j<=6;j++) box(start+.1+(length-.2)*j/6,1.22,h-.09,.07,2.36,.095,oak);
                for (let j=0;j<=4;j++) box(start+length/2,.18+j*.52,h+.005,length,.042,.045,'#be9069');
                ctx.painter.poly([at(start,0),at(w,0),at(w,-reach),at(start,-reach)],'#b49475','slab');
            }
            continue;
        }
        const p=point(w/2,roofTop,-.037);
        // The generic UVs also cross the gable. Cap the two triangular ends.
        const left=point(0,h,-.037), right=point(w,h,-.037), middle=point(w/2,h,-.037);
        batch.quad(p,right,middle,left,colour,'wood');
        for (const a of [left,right]) batch.rod(a,p,.068,trim,'wood',4);
        if (i===0) {
            const y=h-.52;
            box(w/2,.068,y,1.08,.085,.52,trim);
            for(const s of [-1,1]) box(w/2+s*.24,.116,y+.048,.427,.018,.414,'#39454d');
            box(w/2,.138,y-.032,1.14,.16,.052,trim);
        }
    }
    const group=batch.build('fremont-garage-cladding');
    group.userData.source=b.id;
    ctx.add(group);
}
