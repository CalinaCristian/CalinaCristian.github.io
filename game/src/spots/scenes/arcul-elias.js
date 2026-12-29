// Elias Hospital and the neighbouring depot. See research/elias.md for the
// aerial reference, the limits of the source and the estimated roof sections.
import { GeoBatch, polyArea } from '../kit.js';
import { sourceRecord, triangulateSource } from '../source-buildings.js';
import { roofMesh } from '../../building-roofs.js';
import { spotWallColour } from '../wall-review.js';

// These elevations depend on the orientation and ordering of the surveyed
// edges. A new outline or a more detailed source goes to the normal builder.
function matches(b) {
    if (b.part || b.hasParts || b.holes?.length || b.minH!=null || b.minLv!=null ||
        b.h!=null || b.roofTags || b.roof || b.roofH!=null) return false;
    const p=b.poly;
    if (!p?.length) return false;
    if (b.id==='w162545085') return b.k==='hospital' && b.lv===4 && p.length===16 &&
        p[0][0]===-395.4 && p[0][1]===90.7 && Math.abs(polyArea(p)-1220.605)<.01;
    if (b.id==='w162545109') return b.k==='yes' && b.lv==null && p.length===4 &&
        p[0][0]===-451.4 && p[0][1]===97.9 && Math.abs(polyArea(p)+2400.955)<.01;
    return false;
}

export function prepareElias(ctx) {
    const buildings=ctx.data.buildings.filter(b=>!ctx.skipBuildings.has(b.id) && matches(b));
    for (const b of buildings) {
        ctx.skipBuildings.add(b.id);
        ctx.exclude.push(b.poly);
    }
    // Evaluate the same terrain datum as the ordinary backdrop after grading.
    return () => {
        for (const b of buildings) {
            const pavilion=b.id==='w162545085', batch=new GeoBatch();
            const record=sourceRecord({...b,estimatedRoof:pavilion?'hipped':'gabled'},0,ctx.ground);
            const {datum,bottom,height}=record;
            const colour=spotWallColour(b);
            if (pavilion) buildPavilion(batch,record,colour);
            else buildDepot(batch,record,colour);
            const group=batch.build(pavilion?'elias-pavilion':'elias-depot');
            group.userData.sourceId=b.id;
            ctx.add(group);
            ctx.poly(b.poly,{ y0:bottom-30, y1:datum+height, source:b.id, sources:[b.id], holes:[] });
        }
    };
}

// Local s follows the wall. Positive depth faces the exterior for either
// winding. The reveals meet the wall edges, with no backing behind the glass.
function elevation(batch,{ring,datum},i) {
    let a=ring[i], b=ring[(i+1)%ring.length];
    if (polyArea(ring)<0) [a,b]=[b,a];
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]), tx=(b[0]-a[0])/L, tz=(b[1]-a[1])/L;
    const at=(s,y,d=0)=>[a[0]+tx*s+tz*d,datum+y,a[1]+tz*s-tx*d];
    const corners=(l,r,lo,hi,d)=>[at(l,lo,d),at(l,hi,d),at(r,hi,d),at(r,lo,d)];
    function panel(l,r,lo,hi,col,d=0) {
        batch.quad(...corners(l,r,lo,hi,d),col);
    }
    function pane(l,r,lo,hi,divisions=2) {
        const rim=corners(l,r,lo,hi,0), glass=corners(l,r,lo,hi,-.16);
        batch.quad(...glass,'#3e525d','glass');
        for (let j=0;j<4;j++) {
            const k=(j+1)%4;
            batch.quad(rim[j],rim[k],glass[k],glass[j],j===3?'#d9d2c3':'#90877b');
        }
        for (let n=1;n<divisions;n++) {
            const s=l+(r-l)*n/divisions;
            panel(s-.042,s+.042,lo,hi,'#ddd8ce',-.12);
        }
    }
    return {L,tx,tz,at,panel,pane};
}

function buildPavilion(batch,record,colour) {
    const {ring,datum,bottom,height,source}=record;
    const eave=height-2.1, plinth=.28, cornice=eave-.18;
    batch.prism(ring,bottom,datum+plinth,'#9b8c7c','concrete',{noTop:true});
    batch.prism(ring,datum+cornice,datum+eave,'#764b41','concrete',{noTop:true});
    for (let i=0;i<ring.length;i++) {
        const {L,panel,pane}=elevation(batch,record,i);
        if (L<4.5) {
            panel(0,L,plinth,cornice,colour);
            continue;
        }
        const south=i===11, bays=Math.round(L/3.9), pitch=L/bays;
        const step=(cornice-plinth)/source.lv;
        const margin=south ? .34 : pitch*.23;
        const pierTop=south ? cornice-step : cornice;
        for (let k=0;k<=bays;k++) {
            const s=pitch*k;
            panel(Math.max(0,s-margin),Math.min(L,s+margin),plinth,pierTop,colour);
        }
        for (let f=0;f<source.lv;f++) {
            const lo=plinth+f*step, hi=lo+step;
            if (south && f===source.lv-1) {
                panel(0,L,lo,lo+.63,'#b86855');
                panel(0,L,hi-.19,hi,colour);
                for (const s of [0,L-.42]) panel(s,s+.42,lo+.63,hi-.19,colour);
                pane(.42,L-.42,lo+.63,hi-.19,32);
                continue;
            }
            for (let k=0;k<bays;k++) {
                const l=pitch*k+margin, r=pitch*(k+1)-margin;
                panel(l,r,lo,lo+.82,south?'#cf8872':colour);
                panel(l,r,hi-.31,hi,colour);
                pane(l,r,lo+.82,hi-.31,south?3:2);
            }
        }
    }

    // Three connected ridges follow the two projecting wings and the bar
    // between them. Share ridge vertices across hips and re-entrant valleys.
    const {at}=elevation(batch,record,0);
    const A=at(8,height,-7), B=at(8,height,-13.3), C=at(53,height,-13.3);
    const D=at(53,height,-7), E=at(53,height,-16);
    const ridge=[A,A,B,C,D,D,C,C,E,E,E,C,B,B,A,A];
    const edge=ring.map(([x,z])=>[x,datum+eave,z]);
    for (let i=0;i<edge.length;i++) {
        const j=(i+1)%edge.length;
        const c=ridge[i]===ridge[j]?edge[j]:ridge[j];
        batch.quad(edge[i],ridge[i],c,edge[j],'#a45950','roofs');
    }
}

function buildDepot(batch,record,colour) {
    const {ring,datum,bottom,profile}=record, eave=profile.eavesM;
    batch.prism(ring,bottom,datum+1.46,'#365679','concrete',{noTop:true});
    for (let i=0;i<ring.length;i++) {
        const {L,at,tx,tz,panel,pane}=elevation(batch,record,i);
        const count=Math.round(L/7.5), bay=L/count;
        for (let k=0;k<count;k++) {
            const s=(k+.5)*bay, l=k*bay, r=l+bay;
            panel(l,l+.07,1.46,eave,'#a4a6a6');
            if (i!==1 || k%3===0) {
                panel(l+.07,r,1.46,eave,colour);
                continue;
            }
            const tall=k===4 || k===10, lo=tall?1.46:4.32, hi=tall?5.38:5.06;
            panel(l+.07,s-1.25,1.46,eave,colour);
            panel(s+1.25,r,1.46,eave,colour);
            if (!tall) panel(s-1.25,s+1.25,1.46,lo,colour);
            panel(s-1.25,s+1.25,hi,eave,colour);
            pane(s-1.25,s+1.25,lo,hi,tall?3:2);
        }
        if (i===1) {
            // Shallow red canopy hung above the southwest loading face.
            const slope=Math.atan2(.35,2), yaw=Math.atan2(-tz,tx);
            batch.boxC(...at(L/2,3.65,1),42,.14,Math.hypot(.35,2),'#a24939','concrete',yaw,-slope);
            for (let s=L/2-20;s<=L/2+20;s+=5)
                batch.rod(at(s,2.78),at(s,3.48,1.68),.045,'#645654','concrete',4);
        }
    }
    const mesh=roofMesh(ring,[],profile,triangulateSource);
    const world=([x,y,z])=>[x,datum+y,z];
    for (const tri of mesh.faces) {
        const [a,b,c]=tri.map(world);
        const up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
        if (up>0) batch.quad(a,b,c,c,'#959a9e','roofs');
        else batch.quad(a,c,b,b,'#959a9e','roofs');
    }
    for (const wall of mesh.walls) batch.quad(...wall.map(world),colour);
}
