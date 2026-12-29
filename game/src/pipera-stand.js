import { rgb } from './geobuild.js';

// Voința, north end of the clay court. Only this outline is reviewed.
// The side toward the access lane is open. See research/pipera-stand.md.
const corners = [[-1121.642,189.558],[-1087.576,194.492],[-1090.316,213.340],[-1124.382,208.406]];
export function emitPiperaStand(b, cell, collision, obbPoly) {
    const roof = b.roofProfile;
    if (b.sourceId !== 'w1284446102' || b.type !== 'grandstand' || !b.reviewedHeight ||
        b.h !== 3.2 || b.minH || b.levels || (b.flags & 3) || b.cv || b.assembly || b.canopy ||
        b.sourceSurface || b.sourceColour || b.sourceRoofColour || b.overlapCut ||
        b.passages?.length || b.passageSolids || b.holes?.length || roof?.shape !== 'flat' ||
        roof.totalM !== b.h || roof.raw?.['roof:shape'] || roof.originalOSM?.['roof:shape'] ||
        b.ring.length !== 4 || !b.ring.every(([x,z],i) =>
            Math.hypot(x-corners[i][0], z-corners[i][1]) < .04)) return false;

    // u goes east from the NW corner and v goes toward the court.
    const [a,p] = b.ring, angle = Math.atan2(a[1]-p[1],p[0]-a[0]);
    const c = Math.cos(angle), s = Math.sin(angle);
    const at = (u,v) => [a[0]+u*c+v*s, a[1]-u*s+v*c];
    const { solid, detail } = cell;
    function box(u,v,y,w,d,h,col,mesh=solid) {
        const [x,z] = at(u,v);
        mesh.box(x,y,z,w,h,d,angle,col);
    }
    function obstacle(u,v,w,d,top,minH=0) {
        const [x,z] = at(u,v);
        const o = { x,z,angle,hw:w/2,hd:d/2,r:Math.hypot(w,d)/2,h:top,minH,
            y0:minH,y1:top,holes:[],estimated:true,sourceId:b.sourceId };
        o.poly = obbPoly(o);
        collision.push(o);
        return o;
    }

    const floor = .14, zinc = rgb('#c4c8c8'), frame = rgb('#42494a');
    const concrete = rgb('#b8afa1'), blue = rgb('#445d97'), pan = rgb('#637ab2');
    solid.flatFan(b.ring,floor,rgb('#afa89b'));
    // Three distinct runs. Leave the break between the western and central
    // runs clear and stop short of the netting along the pitch boundary.
    for (const u of [6.9,18.6,25.5]) {
        for (let row=0;row<4;row++) {
            const v = 18-row*.83, h = .32+row*.3;
            box(u,v,floor,6.3,.83,h,concrete);
            box(u,v-.12,floor+h,6.1,.46,.12,pan);
            for (let i=-5;i<=5;i++) {
                box(u+i*.55,v-.3,floor+h+.12,.5,.075,.33,blue,detail);
            }
        }
        for (const offset of [-3,-1,1,3]) box(u+offset,15.02,floor,.05,.05,2.15,zinc,detail);
        for (const y of [1.78,2.15]) box(u,15.02,floor+y,6.1,.05,.04,zinc,detail);
        obstacle(u,16.7,6.3,3.43,floor+2.19);
    }

    // West shelter. Keep the area below the eaves walkable.
    const timber = rgb('#714b38'), ridge = rgb('#975a42'), eaves = 2.65;
    for (const u of [1.65,7.05]) for (const v of [6.5,11.9]) {
        box(u,v,floor,.16,.16,eaves-floor,timber);
        obstacle(u,v,.16,.16,eaves);
    }
    box(4.35,9.2,eaves,6.22,6.22,.14,timber);
    const [cx,cz] = at(4.35,9.2);
    const rim = [[1.24,6.09],[7.46,6.09],[7.46,12.31],[1.24,12.31]].map(([u,v]) => {
        const [x,z] = at(u,v);
        return [x,eaves+.14,z];
    });
    for (let i=0;i<4;i++) solid.face3(rim[i],rim[(i+1)%4],[cx,b.h,cz],ridge,[0,1,0]);
    const shelter = obstacle(4.35,9.2,6.22,6.22,b.h,eaves);
    shelter.roofHeightAt = (x,z,r=0) => {
        const u = (x-cx)*c-(z-cz)*s, v = (x-cx)*s+(z-cz)*c;
        const slope = Math.min(1, Math.max(0, Math.max(Math.abs(u),Math.abs(v))-r)/3.11);
        return b.h - slope*(b.h-eaves-.14);
    };

    // Pairs of chairs and low café tables in the open patch. Keep the
    // north-south aisle through u=12.5 clear even for a full player radius.
    const slat = rgb('#a47b55'), top = rgb('#dfd4bb');
    for (const u of [10,15.5,19.5,23.5,27.5]) for (const row of [5.8,9,12.2]) {
        if (u===27.5 && row===5.8) continue;
        const v = row + (u===15.5 || u===23.5 ? .36 : 0);
        box(u,v,floor,.09,.09,.71,frame);
        box(u,v,floor,.48,.48,.04,frame,detail);
        box(u,v,floor+.71,.8,.8,.055,top);
        for (const side of [-1,1]) {
            const x = u+side*.79;
            for (const du of [-.17,.17]) for (const dv of [-.17,.17])
                box(x+du,v+dv,floor,.037,.037,.42,frame,detail);
            box(x,v,floor+.42,.43,.44,.055,slat,detail);
            box(x+side*.19,v,floor+.475,.05,.44,.37,slat,detail);
        }
        obstacle(u,v,2.01,.8,floor+.845);
    }
    // Only a successfully emitted open stand can host these crown clusters.
    // The normal garden-tree path handles seasons, LOD and trunk collision.
    b.standTrees = [[...at(6.3,3.1),8.8],[...at(25.4,3.1),7.7],[...at(31.1,8.8),8.25]];
    return true;
}

export function placePiperaStandTrees(buildingAt, placeTree) {
    const stand = buildingAt(-1106,202);
    if (stand?.sourceId !== 'w1284446102' || !stand.standTrees) return;
    for (const [x,z,h] of stand.standTrees) {
        placeTree(x,z,1,'garden',false,1,{ h,species:'generic',openStand:stand });
    }
}
