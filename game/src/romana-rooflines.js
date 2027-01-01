// See research/romana-rooflines.md for ARCEN records, photographs and cut estimates.
// Each decimal vertex is a fraction along the next OSM edge. Opposite wings
// share those exact points, including where both ends are between vertices.
import { makeRoofProfile, roofMesh } from './building-roofs.js';
import { rgb, shadeRgb } from './geobuild.js';
import { signedArea, TILE, TILE_GRID } from './world-shared.js';
import { triangulate } from './triangulate.js';
import { pointInPolygon } from './util.js';
import { bastilieiPlans } from './bastiliei-houses.js';
import { bastilieiFront } from './bastiliei-fronts.js';
import { emitRomanaReturns } from './romana-returns.js';

const plans = {
    ...bastilieiPlans,
    // Detached houses use the district roof profile without subdivisions.
    w678558182: {
        outline:[[-141.83,-116.33],[-136.85,-104.85],[-123.09,-110.81],[-128.07,-122.28]],
        wings:[{pin:4875,points:[0,1,2,3],h:8,rise:1.73,rows:2,roof:'#ad6351'}],
    },
    w1463866304: {
        outline:[[295.95,-301.18],[306.11,-301.01],[306.03,-293.8],[295.87,-293.72]],
        floreasca:[-705.17,1488.05],
        wings:[{pin:8648,points:[0,1,2,3],h:3,rise:.43,rows:0,roof:'#786563'}],
    },
    // Grigore Alexandrescu 33, street house and taller rear house
    w1449310937: {
        outline:[[51.2,-360.41],[51.82,-356.57],[53.75,-357],[56.36,-342.48],[65.63,-344.09],[62.89,-361.53],[61.46,-361.35],[60.91,-364.32]],
        wings:[
            {points:[2.322,3,4,4.567], h:5, rise:1.05, rows:1, roof:'#9f604b'},
            {points:[4.567,5,6,7,0,1,2,2.322], h:7, rise:1.15, rows:2, roof:'#966658'},
        ],
    },
    // Clopotarii Vechi 6, cut across the link to the higher rear roof
    w245083650: {
        outline:[[-16.81,-243.83],[-10.45,-234.33],[.48,-244.35],[2.81,-246.01],[-2.92,-252.8]],
        wings:[
            {points:[4.335,0,1,1.751], h:5, rise:1.12, rows:1, roof:'#969895'},
            {points:[1.751,2,3,4,4.335], h:7, rise:1.25, rows:2, roof:'#92979a'},
        ],
    },
    // Grigore Alexandrescu 38 and 40
    w180556816: {
        outline:[[71.24,-330.2],[80.57,-331.8],[83.01,-317.62],[82.12,-317.47],[82.54,-314.94],[80.9,-314.66],[81.66,-310.25],[74.86,-309.08]],
        wings:[
            {points:[6.313,7,0,.5], h:6, rise:1.36, rows:1, roof:'#a26449'},
            {points:[.5,1,2,3,4,5,6,6.313], h:8, rise:1.4, rows:2, roof:'#9b684d', wall:'#c4b69b'},
        ],
    },
    // Piața Romană 2 and Mendeleev 45. The narrow crossbar is the rear building.
    w459100712: {
        outline:[[410.44,209.23],[398.51,209.02],[398.51,202.42],[399.14,198.16],[405.33,186.02],[402,182.89],[385.59,195.66],[385.93,198.79],[384.09,199.49],[383.8,208.58],[378.05,208.79],[378.55,217.57],[410.65,217.1]],
        wings:[
            {points:[1,2,3,4,5,6,7,8,9], h:9, rise:1.6, rows:2, roof:'#67524b'},
            {points:[9,10,11,12,0,1], h:3, rise:.53, rows:1, roof:'#875d50'},
        ],
    },
    // Dacia 22, 24 and Piața Romană 3. Keep the live shop band below the hips.
    w319776848: {
        outline:[[353.92,178.49],[363.25,176.74],[363.63,177.97],[377.27,175.33],[377.71,173.34],[386.87,173.07],[389.14,173.8],[397.13,184.19],[382.3,195.39],[379.14,201.7],[367.83,203.25],[369.09,209.86],[360.35,212]],
        retail:true,
        wings:[
            {points:[0,1,2,10,11,12], h:7, rise:.92, rows:2, roof:'#807569', wall:'#e4d9bf'},
            {points:[2,3,8,9,10], h:7, rise:1.15, rows:2, roof:'#9e5b48', wall:'#aa9986'},
            {points:[3,4,5,6,7,8], h:10, rise:2.1, rows:2, roof:'#838b93'},
        ],
    },
    // Lascăr Catargiu 5 and 3. Numbers 9 and 7 have their own mapped heights.
    w363435530: {
        outline:[[332.93,120.7],[335.89,122.61],[339.05,131.35],[351.63,130.29],[358.66,119.86],[341.52,108.49]],
        residual:true,
        wings:[
            {points:[4.607,5,0,1,1.667], h:14, rise:2.35, rows:3, roof:'#994e3d'},
            {points:[4.607,1.667,2,3,4], h:13, rise:2.1, rows:3, roof:'#945345'},
        ],
    },
};

// The two measured northern buildings follow the parent's edges exactly.
// Retaining the six remaining source vertices avoids a nearly collinear
// sliver cut across the surviving southern frontage.
export function catargiuRemainder(lower, tallers) {
    if (lower.sourceId !== 'w363435530' || lower.ring.length !== 10 || lower.h !== 14 ||
        !lower.reviewedHeight || lower.holes?.length || lower.minH || tallers.length !== 2) return null;
    for (const [id,indices] of [['w1418160968',[9,0,1,2]], ['w1418159688',[9,2,3,8]]]) {
        const b=tallers.find(t=>t.sourceId===id);
        if (!b || b.minH || b.holes?.length || b.ring.length!==4 || b.h!==17.5 ||
            b.roofProfile?.heightSource!=='OSM height' ||
            indices.some((k,i)=>lower.ring[k].some((v,j)=>v!==b.ring[i][j]))) return null;
    }
    return lower.ring.slice(3,9);
}

// Both businesses are linked to the larger parent in the pack. Keep each
// sign and display on its own northern building. Any future unassigned
// tenant can still use the surviving southern frontage.
export function assignCatargiuShops(parent,tallers,data,str,remainderIndex) {
    const units=data.pois.filter(p=>p[6]===parent.i && ['food','shop'].includes(data.poiKinds[p[0]]));
    parent.tenantParts=[...tallers.map(t=>t.i),remainderIndex];
    let matched=0;
    for (const p of units) {
        const host=tallers.find(t=>pointInPolygon(p[1]/data.q,p[2]/data.q,t.ring));
        if (!host) continue;
        matched++;
        host.flags |= 1;
        if (parent.name && parent.name===str(p[3])) {
            parent.name='';
            parent.flags &= ~2;
        }
    }
    if (matched && matched===units.length && !parent.name) {
        parent.flags &= ~1;
        parent.reviewedNoShopfront=true;
    }
}

function sameOutline(plan,ring) {
    if (ring.length!==plan.outline.length) return false;
    // The two projections differ by less than 1.2 cm across these parcels
    // after translation. Use the decoded vertices for every cut.
    const [x0,z0]=plan.outline[0];
    const [x,z]=plan.floreasca && Math.hypot(ring[0][0]-x0,ring[0][1]-z0)>.08 ?
        plan.floreasca : plan.outline[0];
    return ring.every(([u,v],i)=>Math.hypot(u-x+x0-plan.outline[i][0],v-z+z0-plan.outline[i][1])<=.08);
}

export function emitRomanaRoofs(b, mb, trim, colour, shopTop) {
    const plan = plans[b.sourceId], ring = b.ring, p = b.roofProfile;
    if (!plan && !shopTop) return emitRomanaReturns(b,mb,trim,colour);
    if (!plan || !b.reviewedHeight || b.sourceColour || b.sourceRoofColour || b.minH || b.assembly ||
        b.passages?.length || b.passageSolids || b.holes?.length || !!b.overlapCut !== !!plan.residual ||
        p?.heightSource !== 'ARCEN inventory estimate' || p.totalM !== b.h ||
        b.h !== Math.max(...plan.wings.map(w=>w.h)) ||
        (plan.shopEdge==null ? !!plan.retail !== !!shopTop : shopTop && !b.shopFaces?.[plan.shopEdge]) ||
        (!shopTop && ((!plan.floreasca && !b.reviewedNoShopfront) || b.flags&1)) ||
        plan.wings.some(w=>w.h-w.rise < shopTop+1) ||
        !sameOutline(plan,ring)) return null;

    const vertex = index => {
        if (typeof index==='string') {
            const [a,b,t]=plan.joins[index], left=vertex(a), right=vertex(b);
            return left.map((x,j)=>x+t*(right[j]-x));
        }
        const i=Math.floor(index), t=index-i;
        if (!t) return ring[i];
        const next=ring[(i+1)%ring.length];
        return ring[i].map((n,k)=>n+t*(next[k]-n));
    };
    const faces=[], colours=[], roofs=[];
    let shopEnd;
    // Keep the fascia centred on the solid strip between the two window rows.
    if (b.sourceId==='w459100712') b.signY=4;
    const [cols,rows]=TILE_GRID[TILE.eclectic];
    for (const wing of plan.wings) {
        const { points, h, rise }=wing, poly=points.map(vertex);
        const sign=Math.sign(signedArea(poly)), top=h-rise;
        const profile=plan.wings.length===1 ? p :
            makeRoofProfile({ring:poly,shape:rise?'hipped':'flat',height:h,heightIsTotal:true});
        const mesh=roofMesh(poly,[],{...profile,totalM:h,eavesM:top,riseM:rise},triangulate);
        roofs.push(mesh);
        const cap=rgb(wing.roof), wall=wing.wall ? rgb(wing.wall) : colour;
        for (const face of mesh.faces) { faces.push(face); colours.push(cap); }
        for (let j=0; j<points.length; j++) {
            const k=(j+1)%points.length;
            const [x,z]=poly[j], [u,v]=poly[k], length=Math.hypot(u-x,v-z);
            const nx=sign*(v-z)/length, nz=sign*(x-u)/length;
            // Oppositely directed edges meet at a party wall. Only its exposed strip is visible.
            const adjacent=plan.wings.find(w=>w.points.some((id,i)=>id===points[k] && w.points[(i+1)%w.points.length]===points[j]));
            if (adjacent) {
                const lo=adjacent.h-adjacent.rise;
                if (lo<top) mb.wall(x,z,u,v,lo,top,nx,nz,wall);
                continue;
            }
            const storefront=shopTop && (plan.retail || points[j]===plan.shopEdge);
            if (storefront && plan.shopEdge!=null) shopEnd={k:plan.shopEdge,point:poly[k]};
            if (wing.pin && bastilieiFront(mb,trim,wing,points[j],x,z,u,v,nx,nz,wall,storefront ? shopTop : 0)) continue;
            const base=storefront ? shopTop : .62;
            if (!storefront) mb.wall(x,z,u,v,0,base,nx,nz,shadeRgb(wall,.72));
            if (length<2.55 || !wing.rows) mb.wall(x,z,u,v,base,top,nx,nz,wall);
            else if (b.sourceId==='w459100712' && wing.rows===2) {
                const repeats=Math.round(length/3.22)/cols;
                mb.wall(x,z,u,v,base,3.55,nx,nz,wall,0,repeats,0,1/rows,TILE.eclectic);
                mb.wall(x,z,u,v,3.55,4.45,nx,nz,wall);
                mb.wall(x,z,u,v,4.45,top,nx,nz,wall,0,repeats,0,1/rows,TILE.eclectic);
            } else mb.wall(x,z,u,v,base,top,nx,nz,wall,0,Math.round(length/3.22)/cols,0,(wing.rows-(storefront?1:0))/rows,TILE.eclectic);
            trim.box((x+u)/2+nx*.07,top-.16,(z+v)/2+nz*.07,.16,.16,length,Math.atan2(u-x,v-z),shadeRgb(wall,.88));
        }
    }
    return {faces,colours,shopEnd,walls:roofs.flatMap(r=>r.walls),wallNormals:roofs.flatMap(r=>r.wallNormals),
        heightAt(x,z,r) {
            let top=null;
            for (const roof of roofs) {
                const y=roof.heightAt(x,z,r);
                if (y!=null && (top==null || top<y)) top=y;
            }
            return top;
        }};
}
