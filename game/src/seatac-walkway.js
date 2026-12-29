// SEA C2 ground boarding walkway. The Port identifies the round southwest end
// in the October 2014 NorthSTAR report, p.13. See research/seatac-parking.md
// for the apron photographs, laser measurements and authored dimensions.
import { rgb, shadeRgb } from './geobuild.js';
import { matchesSeatacPlan } from './seatac-canopies.js';
import { triangulate } from './triangulate.js';
import { distPointSeg, pointInPolygon } from './util.js';

const between = (a, b, t) => [a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t];
const along = (a, b, metres) => between(a,b,metres / Math.hypot(b[0]-a[0],b[1]-a[1]));

const rampPlan = [
    [-1419.27,597.19], [-1412.72,590.67], [-1375.63,627.83], [-1382.46,634.63],
    [-1385.66,631.42], [-1388.07,633.83], [-1401.03,620.85], [-1400.69,620.52],
    [-1405.34,615.85], [-1402.98,613.50],
];
const hall = 7.4, lift = 9.9, porch = 3.4, entry = 4;

// This is an enclosed glass ramp, distinct from the open boarding walkway.
// The nominal roof is the main hall. Its steps are resolved at extrusion.
export function applyBoardingRamp(key, buildings, tags) {
    if (key !== 'seattle-seatac') return;
    const b = buildings.find(b => b.sourceId === 'w1166065552');
    if (!b || !matchesSeatacPlan(b,tags,rampPlan)) return;
    b.h = hall;
    b.roofProfile = { ...b.roofProfile, totalM:hall, eavesM:hall, heightSource:'LiDAR estimate' };
    b.flags &= ~1;
    b.reviewedNoShopfront = true;
    b.boardingRamp = b.ring;
}

// The lift and the low exit split the mapped apron-side projection. Keep
// the terminal edge and the three vertices shared with the walkway exact.
export function emitBoardingRamp(b, cell, collision, colour, signs, addSignQuad, glassTile) {
    const mb = cell.solid, ring = b.ring;
    const [nw,backL,backR,se,corner,front,lip,right,left,elbow] = ring;
    const liftBack = along(corner,elbow,6.7), liftFront = along(front,lip,6.7);
    const jamb = along(elbow,corner,Math.hypot(left[0]-right[0],left[1]-right[1]));
    const glass = rgb(colour), metal = rgb('#e1e3df'), white = rgb('#f2f1ed');
    const roofColour = rgb(b.roofColour || '#e6e6e2');
    const parts = [
        [lift, [liftBack,corner,front,liftFront]],
        [hall, [nw,backL,backR,se,corner,elbow]],
        [entry,[elbow,jamb,right,left]],
        [porch,[jamb,liftBack,liftFront,lip,right]],
    ];
    for (const [top,plan] of parts) {
        const {pts,tris} = triangulate(plan);
        cell.roof.flatPoly(pts,tris,top,roofColour,.1,-1);
    }
    // Edges run clockwise when seen on the map (district z increases south).
    const posts = new Set();
    const edge = (a,d,low,top,col,panes=0) => {
        const dx = d[0]-a[0], dz = d[1]-a[1], w = Math.hypot(dx,dz);
        const nx = dz/w, nz = -dx/w, angle = Math.atan2(nx,nz);
        const band = (t,y,width,h,depth,c,offset=0) => {
            const [x,z] = between(a,d,t);
            mb.box(x+nx*offset,y,z+nz*offset,width,h,depth,angle,c);
        };
        if (!panes) {
            mb.wall(...a,...d,low,top,nx,nz,col);
            return;
        }
        // Curtain-wall tile 4 is four panes wide and two high. The white
        // supports, eaves and sill project in front of the reflective panes.
        mb.wall(...a,...d,low,top,nx,nz,col,0,panes/4,0,top-low>5?1:.5,glassTile);
        band(.5,top-.32,w,.31,.24,metal);
        band(.5,low,w,.15,.12,metal);
        for (let i=0; i<=panes; i+=2) {
            const end = i===0 ? a : i===panes ? d : null;
            if (end && posts.has(end)) continue;
            if (end) posts.add(end);
            band(i/panes,low+.15,.125,top-low-.47,.16,metal);
        }
    };
    edge(nw,backL,0,hall,glass,4);
    // The rear wall is shared with the concourse. Only the exposed faces
    // need a second skin.
    edge(backR,se,0,hall,glass,4);
    edge(se,corner,0,hall,glass,2);
    edge(liftBack,elbow,0,hall,glass,8);
    edge(elbow,nw,0,hall,glass,10);
    edge(left,elbow,0,entry,glass,2);
    edge(right,left,0,entry,shadeRgb(glass,.44),4);
    edge(jamb,right,porch,entry,metal);
    edge(lip,right,0,porch,metal);
    edge(liftFront,lip,0,porch,shadeRgb(glass,.68),6);

    // The 1:20 ramp edge and rails show through the glass. Model their
    // profile in front of the panes and behind the projecting posts.
    const [x,z] = nw, w = Math.hypot(elbow[0]-x,elbow[1]-z);
    const ux = (elbow[0]-x)/w, uz = (elbow[1]-z)/w;
    const ramp = (u,y) => [x+ux*u-uz*.04,1.76+u/20+y,z+uz*u+ux*.04];
    for (const [y,h,c] of [[0,.32,metal],[.75,.12,shadeRgb(glass,.84)],[1.25,.16,glass]]) {
        mb.face4(ramp(0,y),ramp(w,y),ramp(w,y+h),ramp(0,y+h),c,[-uz,0,ux]);
    }
    edge(liftBack,corner,hall,lift,white);
    edge(corner,front,0,lift,white);
    edge(liftFront,liftBack,porch,lift,white);
    const angle = Math.atan2(liftFront[1]-front[1],front[0]-liftFront[0]);
    const [cx,cz] = between(front,liftFront,.5);
    // Feather the panel joints in the white face itself. A centimetre-thin
    // second layer aliases into broken lines from the apron.
    const joint = shadeRgb(white,.76);
    let prev;
    const row = (y,col) => {
        const vertex = ([x,z]) => mb.v(x,y,z,Math.sin(angle),0,Math.cos(angle),0,0,col);
        const l = vertex(liftFront), r = vertex(front);
        if (prev) {
            mb.tri(prev[0],prev[1],r);
            mb.tri(prev[0],r,l);
        }
        prev = [l,r];
    };
    row(0,white);
    for (let i=1; i<16; i++) {
        const y = i*lift/16;
        row(y-.12,white);
        row(y,joint);
        row(y+.12,white);
    }
    row(lift,white);
    mb.box(cx,0,cz,.11,lift,.06,angle,joint);
    const sign = signs.get('C2','#f2f1ed','#922c23',null,false,true);
    if (sign) {
        const [sx,sz] = between(front,liftFront,.75);
        addSignQuad(cell,sx,sz,angle,1,2.5,2.25,lift-1.24,sign,.055);
    }
    // Test the same polygons as the roof mesh, highest first. A nonzero
    // radius can reach a taller adjoining roof even from a lower section.
    const roofHeightAt = (x,z,radius=0) => {
        for (const [top,plan] of parts) {
            if (pointInPolygon(x,z,plan) || plan.some((p,i) => distPointSeg(x,z,...p,...plan[(i+1)%plan.length]).d <= radius+1e-6)) return top;
        }
        return null;
    };
    collision.push({ x:b.c[0], z:b.c[1], r:Math.max(...ring.map(p=>Math.hypot(p[0]-b.c[0],p[1]-b.c[1]))),
        poly:ring, holes:b.holes, sourceId:b.sourceId, minH:0, y0:0, y1:lift, h:lift, angle:0,
        hw:(b.x1-b.x0)/2, hd:(b.z1-b.z0)/2, roofHeightAt, estimated:true });
}

// The common canopy pass emits the fascia, the entire mapped roof and its
// overhead collider. Keep the space between the two lines of rails clear.
export function emitBoardingWalkway(b, mb, propColl, obbPoly) {
    const rail = rgb('#e0e2df'), steel = rgb('#b5b9ba'), frame = rgb('#363940'), door = rgb('#575e65');
    const ring = b.ring, end = between(ring[2], ring[18], .5);
    // The apron paving polygons stop outside the walkway. The passenger
    // floor sits just above the district's ground and taxiway layers.
    const { pts, tris } = triangulate(ring, b.holes);
    mb.flatPoly(pts,tris,.12,rgb('#777b7b'));
    for (let i=0; i<ring.length; i++) {
        const [x,z] = ring[i], [u,v] = ring[(i+1)%ring.length], length = Math.hypot(u-x,v-z);
        mb.wall(x,z,u,v,0,.12,(z-v)/length,(u-x)/length,door);
    }
    const collide = (x,z,w,d,h,angle,kind) => {
        const box = { x,z,hw:w/2,hd:d/2,h,angle,r:Math.hypot(w,d)/2,prop:true,kind,sourceId:b.sourceId,estimated:true };
        box.poly = obbPoly(box);
        propColl.push(box);
    };
    const post = ([x,z], angle) => {
        mb.box(x,0,z,.16,b.minH,.16,angle,steel);
        collide(x,z,.16,.16,b.minH,angle,'canopy-support');
    };
    const span = (a, d, gate = false) => {
        const [x,z] = between(a,d,.5), w = Math.hypot(d[0]-a[0],d[1]-a[1]), angle = Math.atan2(a[1]-d[1],d[0]-a[0]);
        if (gate) {
            // Three closed gate frames around the curved nose. The door
            // numbers and destinations vary across the concourse.
            mb.box(x,2.34,z,w,.56,.28,angle,frame);
            for (const s of [-1,1]) {
                const dx = s*(w/2-.20), leaf = s*(w-.8)/4;
                mb.box(x+dx*Math.cos(angle),0,z-dx*Math.sin(angle),.40,2.34,.24,angle,frame);
                mb.box(x+leaf*Math.cos(angle),.05,z-leaf*Math.sin(angle),(w-.8)/2-.025,2.29,.10,angle,door);
            }
            collide(x,z,w,.28,2.9,angle,'boarding-gate');
        } else {
            for (const y of [.24,.62,1]) mb.box(x,y,z,w,.23,.105,angle,rail);
            collide(x,z,w,.105,1.23,angle,'boarding-rail');
        }
    };
    const arc = [2,4,7,9,11,13,16,18].map(i => between(ring[i],end,.20));
    const left = between(ring[1],ring[19],.10), right = between(ring[19],ring[1],.10);
    const angle = Math.atan2(left[1]-right[1],right[0]-left[0]);
    // Repeated roof ties at the paired supports along the two 73 m sides.
    const bays = 15;
    for (let i=0; i<=bays; i++) {
        const t = .006 + .994*i/bays, a = between(left,arc[0],t), d = between(right,arc.at(-1),t);
        const [x,z] = between(a,d,.5);
        post(a,angle);
        post(d,angle);
        mb.box(x,b.minH-.16,z,Math.hypot(d[0]-a[0],d[1]-a[1]),.16,.13,angle,steel);
    }
    span(left,arc[0]);
    span(right,arc.at(-1));
    for (let i=1; i<arc.length; i++) {
        if (i<arc.length-1) post(arc[i],angle);
        span(arc[i-1],arc[i],i>=3 && i<=5);
    }
}
