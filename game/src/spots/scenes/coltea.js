// Spitalul Colțea, viewed from Slănic. The two glazed links are building
// parts AND strips of the main relation. Lifting the parts alone leaves
// a full-height wall (and a second collider) in both drives.
// Survey and limits of the height estimates in research/coltea.md.
import { GeoBatch, polyArea } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { addTraffic } from '../cars.js';
import { hospitalFront } from './coltea-west.js';
import { addColteaRelief } from './coltea-relief.js';

const area = ring => Math.abs(polyArea(ring));
const same = (a,b) => a && b && a[0]===b[0] && a[1]===b[1];

export function colteaPlan(data) {
    if (data.id!=='buc-old-town') return;
    const [base,south,north,wing] = ['r2184619','w1474405994','w1474405995','w1474677977']
        .map(id=>data.buildings.find(b=>b.id===id));
    if (!base?.hasParts || base.k!=='hospital' || base.holes?.length!==4 || base.poly.length!==77 ||
        [base,south,north,wing].some(b=>!b || b.h!=null || b.lv!=null || b.minH!=null || b.minLv!=null ||
            b.roof || b.roofTags || b.estimatedHeight!=null || b.estimatedRoof || b.roofH!=null) ||
        [south,north,wing].some(b=>!b.part || b.k!=='part' || b.holes?.length) ||
        south.poly.length!==6 || north.poly.length!==4 || wing.poly.length!==18) return;

    const p=base.poly, [a,b,c,d]=base.holes, s=south.poly, n=north.poly;
    if (!same(p[47],s[5]) || !same(p[48],s[0]) || !same(s[1],a[3]) || !same(s[2],a[4]) || !same(s[3],a[5]) ||
        !same(p[63],n[2]) || !same(p[64],n[3]) || !same(n[0],d[3]) || !same(n[1],d[4]) ||
        !same(s[0],[387.7,-328.6]) || !same(n[0],[366.7,-414.6]) || !same(p[57],wing.poly[13])) return;

    // Join each inner ring to the outside exactly on its link edges.
    // The south return has an extra step where it meets the pavilion.
    const poly = [...p.slice(0,48),s[4],...a.slice(5),...a.slice(0,4),
        ...p.slice(48,64),...d.slice(4),...d.slice(0,4),...p.slice(64)];
    if (Math.abs(area(poly)+area(s)+area(n)+area(a)+area(d)-area(p))>.001) return;
    const shell = {...base,poly,holes:[b,c]};
    return {base,shell,south,north,wing};
}

// Change the inputs only while baking or drawing the scene. The parcel,
// all four original inner rings and the two part records remain intact.
export function withColtea(ctx,build) {
    const original=ctx.data, plan=colteaPlan(original);
    if (!plan || [plan.base,plan.south,plan.north,plan.wing].some(b=>ctx.skipBuildings.has(b.id))) return build();
    const {base,shell,south,north,wing}=plan;
    ctx.skipBuildings.add(south.id);
    ctx.skipBuildings.add(north.id);
    const entry=streetWall(null,north.poly[2],north.poly[3],0);
    const exit=streetWall(null,south.poly[5],south.poly[0],0);
    const parking=original.areas.find(a=>a.id==='w452227441' && a.amenity==='parking')?.poly;
    const aprons={
        w452227429: parking,
        w452227440: [entry.point(1,-8),entry.point(21,-8),entry.point(21,21),entry.point(1,21)],
        w1249851850: [exit.point(2,-6),exit.point(24,-6),exit.point(24,20),exit.point(2,10)],
    };
    const previous=ctx.roadOpts.apron;
    for (const w of original.ways) if (w.k==='service' && aprons[w.id])
        (ctx.roadOpts.detailWays ??= new Set()).add(w.id);
    ctx.roadOpts.apron=w=>w.k==='service' && aprons[w.id] || previous?.(w);
    ctx.data={...original,buildings:original.buildings.map(b=>b===base?shell:b)};
    try { build(); } finally { ctx.data=original; }

    const B=new GeoBatch(), p=base.poly;
    const volume = ctx.extras.buildings.geometryCache.volumes.find(v=>v.source===base.id);
    const floor = volume.datum;
    hospitalFront(ctx,B,base,volume);
    drawLink(ctx,B,floor,north,north.poly[2],north.poly[3],north.poly[0],north.poly[1]);
    drawLink(ctx,B,floor,south,south.poly[5],south.poly[0],south.poly[1],south.poly[2]);
    clinic(B,floor,p,spotWallColour(wing));
    addColteaRelief(ctx,B,shell,volume);
    pavilion(B,floor,p[64],p[65],true);
    pavilion(B,floor,p[45],p[46],false);
    const group=B.build('coltea');
    group.userData.links=[north.id,south.id];
    ctx.add(group);

    // ARCEN 24507. Two cars face the courtyard, clear of the mapped
    // emergency lane and with the driveway left open on their right.
    if (ctx.roads?.roads.some(r=>r.w.id==='w452227440' && r.detailed)) {
        const parked=[['hatch',0xebeae6,6.6],['sedan',0x9a3028,9.45]].map(([kind,color,u])=>{
            const [x,z]=entry.point(u,4.1);
            return {kind,color,x,z,yaw:entry.yaw};
        });
        ctx.extras.colteaCars=addTraffic(ctx,{parked,merge:true});
    }
}

function drawLink(ctx,B,y,b,a,z,rearA,rearB) {
    const shell=spotWallColour(b)||'#c9c7c1', frame='#73797a', bottom=y+4.5, top=y+9.2;
    B.prism(b.poly,bottom,top,shell,'paint',{bottom:true});
    ctx.poly(b.poly,{source:b.id,y0:bottom,y1:top});
    for (const [start,end] of [[a,z],[rearA,rearB]]) {
        const f=streetWall(B,start,end,bottom,true), L=f.span;
        f.box(L/2,.06,L,.21,.12,.13,'#acaeac');
        f.box(L/2,4.5,L,.2,.18,.2,'#dedbd2');
        f.box(L/2,1.39,L,.085,.11,.13,frame);
        f.box(L/2,3.49,L,.07,.105,.12,frame);
        const parts=16;
        for (let j=0;j<parts;j++) {
            const w=L/parts, x=(j+.5)*w;
            f.panel(x,1.45,w,2.08,.035,['#748487','#88999a','#697e80','#798887'][j%4],'glass');
            f.panel(x,3.53,w,.78,.035,j%3?'#a6b4bb':'#bdc9ca','glass');
            if (j) f.box(x-w/2,.28,.043,4.18,.09,.1,frame);
        }
        // The narrow reveals around the alternating operable lights.
        for (let j=1;j<parts;j+=4) f.panel((j+.5)*L/parts,2.69,L/parts,.045,.072,frame);
    }

    const front=streetWall(B,a,z,y), rear=streetWall(B,rearA,rearB,y);
    for (const t of [.19,.65]) {
        const f=front.point(t*front.span,0), r=rear.point((1-t)*rear.span,0);
        for (const side of [.19,.81]) {
            const x=f[0]+(r[0]-f[0])*side, z=f[1]+(r[1]-f[1])*side;
            const low=ctx.ground.heightAt(x,z)-.1;
            B.cyl(x,low,z,.32,bottom-low,'#e0dace','paint');
            B.cyl(x,bottom-.23,z,.39,.19,'#cdc8bb','paint');
            ctx.circle(x,z,.32,bottom-low,{source:b.id,y0:low,y1:bottom});
        }
    }
}

function clinic(B,y,p,colour='#c78c80') {
    // Travelling north on Slănic. Stop at each actual break in the
    // returns so the glazed corridor ends against the stair core.
    for(const [i,count] of [[48,0],[49,0],[50,1],[51,0],[52,2],[53,0],[54,1],[55,7],[56,10],
        [57,1],[58,0],[59,2],[60,0],[61,1]]) {
        const f=streetWall(B,p[i],p[i+1],y,true), w=f.span, mid=w/2;
        f.panel(mid,-.85,w,14.46,.045,colour);
        f.panel(mid,-.85,w,1.32,.065,'#989085');
        f.box(mid,12.14,w,1.38,.1,.12,'#b2bab9');
        f.box(mid,13.5,w,.16,.24,.26,'#767f81');
        if (i===55 || i===56) {
            for (let j=1;j<count;j++) f.box(w*j/count,0,.39,12.14,.26,.23,colour);
        }
        for(let j=0;j<count;j++){
            const x=(j+.5)*w/count;
            for(let row=0;row<3;row++) {
                const low=1.03+row*3.83, width=Math.min(w/count-.25,1.26);
                if (!row && i===56 && (j===7 || j===9)) {
                    f.box(x,-.12,2.7,3.4,.15,.2,'#673f38');
                    f.panel(x,.05,2.38,2.96,.17,'#262526','glass');
                    continue;
                }
                f.panel(x,low,width,2.04,.075,'#ebe6dc');
                f.panel(x,low+.09,width-.17,1.86,.092,'#43545a','glass');
                f.panel(x,low+1.42,width,.065,.108,'#e4e2d9');
                f.box(x,low-.055,width+.13,.085,.205,.17,'#d3cdc2');
            }
        }
    }
}

function pavilion(B,y,a,b,pediment) {
    const f=streetWall(B,a,b,y,true), w=f.span, x=w/2, ivory='#e1d9c7';
    f.panel(x,-.8,w,14.4,.05,ivory);
    f.panel(x,-.8,w,1.6,.075,'#ada698');
    for(let j=0;j<10;j++) f.panel(x,.9+j*.54,w,.034,.08,'#a99d8d');
    for(let j=0;j<5;j++) for (const u of [x-1.85,x+1.85])
        f.panel((u+(u<x ? .38 : w-.38))/2,6.94+j*1.03,x-2.23,.49,.075,'#ac6757');
    for(const [h,t] of [[.82,.16],[6.38,.26],[6.76,.1],[12.34,.29],[12.78,.18],[13.34,.29]])
        f.box(x,h,w+.18,t,.31,.32,ivory);
    for(const u of [.24,w-.24]) f.box(u,.93,.48,11.46,.14,.15,ivory);
    for(const u of [x-.98,x+.98]) {
        for(const h of [1.52,7.1]){
            f.box(u,h,1.7,4.77,.15,.2,ivory);
            f.panel(u,h+.15,1.42,4.35,.17,'#5f3730');
            for(const dx of [-.32,.32]) {
                f.panel(u+dx,h+.29,.56,2.98,.18,'#3e4544','glass');
                f.panel(u+dx,h+3.4,.56,.96,.18,'#525959','glass');
            }
            f.box(u,h-.11,2,.18,.34,.3,ivory);
            f.box(u,h+4.69,1.96,.19,.28,.26,ivory);
        }
    }
    if(!pediment)return;
    const point=(u,h,d)=>{const [X,Z]=f.point(u,d);return [X,y+h,Z];};
    f.quad(point(0,13.57,.09),point(w,13.57,.09),point(x,15.8,.09),point(x,15.8,.09),ivory);
    for(const u of [0,w]) B.rod(point(u,13.58,.2),point(x,15.8,.2),.19,ivory,'paint',6);
}
