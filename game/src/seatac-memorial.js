// Washington Memorial Park. See research/seatac-memorial.md for the
// distinction between the measured heights and the photographed shape.
import { rgb, shadeRgb } from './geobuild.js';
import { distPointSeg } from './util.js';

const id = 'w439265091';
const plan = [[-908.70,-580.98],[-908.70,-571.44],[-904.29,-569.23],
    [-898.65,-571.69],[-898.90,-580.73],[-904.05,-583.43]];

// These blocks step down a hillside. Heights are relative to the eastern
// walkway. The rings below are fit checks only, never replacement outlines.
const mausoleums = {
    w647569260: { shape:'pyramidal', h:4.3, plan:[[-832.43,-694.80],[-832.50,-702.13],[-842.14,-702.02],
        [-841.99,-685.02],[-832.20,-685.13],[-832.28,-692.46],[-840.48,-692.35],[-840.48,-694.80]] },
    w647566531: { shape:'gabled', h:5, plan:[[-841.91,-682.57],[-841.91,-661.01],[-831.60,-661.01],[-831.60,-682.57]] },
    w647569907: { shape:'gabled', h:5, plan:[[-833.41,-649.68],[-833.41,-658.57],[-842.51,-658.57],[-842.51,-649.68]] },
};

function fitMausoleum(b, model, tags) {
    const p = b.roofProfile;
    if (b.skip || b.minH || b.canopy || b.assembly || b.passages?.length || b.holes.length || b.flags ||
        b.reviewedHeight || b.heightSourceCode !== 2 || b.levels || b.style !== 'house' ||
        p?.heightSource !== 'style estimate' || p.shape !== model.shape || Math.abs(p.totalM-b.h) > .0002) return;
    if (b.ring.length !== model.plan.length ||
        b.ring.some(([x,z],i) => Math.hypot(x-model.plan[i][0],z-model.plan[i][1]) > .08)) return;
    for (const source of [tags, p.originalOSM, p.raw]) {
        if (source && ((source.building && source.building !== 'yes') ||
            Object.keys(source).some(k => /^(roof:|height$|min_height$|building:(levels|min_level|part)$)/.test(k)))) return;
    }
    b.h = model.h;
    b.roof = 'flat';
    b.roofProfile = { ...p, shape:'flat', shapeSource:'aerial image review estimate', riseSource:'flat',
        totalM:b.h, eavesM:b.h, riseM:0, heightSource:'LiDAR estimate' };
    b.roofColour ||= '#85847d';
    b.reviewedNoShopfront = true;
    b.mausoleum = b.ring;
}

export function applySeatacMemorial(key, buildings, tags) {
    if (key !== 'seattle-seatac') return;
    for (const block of buildings) {
        const model = mausoleums[block.sourceId];
        if (model) fitMausoleum(block,model,tags?.[block.sourceId]);
    }
    const b = buildings.find(v => v.sourceId === id), p = b?.roofProfile;
    if (!b || b.skip || b.minH || b.canopy || b.assembly || b.holes.length || b.flags & 1 ||
        !b.reviewedHeight || b.heightSourceCode !== 2 || b.levels !== 2 || b.h !== 6.9 ||
        p?.shape !== 'gabled' || p.shapeSource !== 'LiDAR estimate' || p.heightSource !== 'LiDAR estimate' ||
        p.totalM !== b.h || p.eavesM !== 4.5 || p.riseM !== 2.4) return;
    if (b.ring.length !== plan.length || b.ring.some(([x,z],i) => Math.hypot(x-plan[i][0],z-plan[i][1]) > .08)) return;
    for (const source of [tags?.[id], p.originalOSM, p.raw]) {
        if (source && ((source.building && source.building !== 'yes') ||
            Object.keys(source).some(k => /^(roof:|height$|min_height$|building:(levels|min_level|part)$)/.test(k)))) return;
    }
    b.roofProfile = { ...p, shape:'hipped', shapeSource:'aerial image review estimate' };
    b.roof = 'hipped';
    b.roofColour ||= '#888883';
    b.seatacMemorial = b.ring;
}

// Cut each bay into the stone face. Its reveal, sill and soffit occupy the
// inside of the source footprint so the gaps and the north court stay open.
export function emitMausoleumWall(walls, {ax,az,bx,bz,L,nx,nz,y0,h}, stone, slate, sourceId) {
    const dx = (bx-ax)/L, dz = (bz-az)/L;
    const strip = (s,t,a,b,col,d=0) => walls.wall(ax+dx*s-nx*d,az+dz*s-nz*d,ax+dx*t-nx*d,az+dz*t-nz*d,a,b,nx,nz,col);
    const point = (s,y,d) => [ax+dx*s-nx*d,y,az+dz*s-nz*d];
    const pier = shadeRgb(stone,1.1), reveal = shadeRgb(stone,.79), seam = shadeRgb(stone,.61);
    const bottom = y0+.24, top = h-.23;
    strip(0,L,0,bottom,reveal);
    strip(0,L,top,h-.15,seam);
    strip(0,L,h-.15,h,slate);
    // No reliable view of the uphill side or the back of the narrow court.
    if (nx < -.9 || L < 3) {
        strip(0,L,bottom,top,stone);
        return;
    }
    const east = nx > .9, centre = east && sourceId === 'w647566531';
    const bays = centre ? 5 : east ? 3 : 1;
    const width = .32, span = (L-width)/bays;
    strip(0,width,bottom,top,pier);
    for (let i=0;i<bays;i++) {
        const a = i*span+width, b = (i+1)*span;
        strip(b,b+width,bottom,top,pier);
        const inset = centre && i === 2, depth = inset ? .34 : .18;
        for (const [s,sign] of [[a,1],[b,-1]]) {
            walls.face4(point(s,bottom,0),point(s,top,0),point(s,top,depth),point(s,bottom,depth),
                reveal,[sign*dx,0,sign*dz]);
        }
        for (const [y,sign] of [[bottom,1],[top,-1]]) {
            walls.face4(point(a,y,0),point(b,y,0),point(b,y,depth),point(a,y,depth),
                sign > 0 ? stone : seam,[0,sign,0]);
        }
        if (inset) {
            const frame = rgb('#302e26'), recess = rgb('#4b4839'), w = (b-a)/4;
            for (let k=0;k<4;k++) {
                strip(a+k*w,a+k*w+.07,bottom,top,frame,depth);
                strip(a+k*w+.07,a+(k+1)*w,bottom,top,recess,depth);
            }
        } else if (east) {
            strip(a,b,bottom,top,stone,depth);
        } else {
            // Approximate the photographed courses without copying inscriptions.
            const columns = Math.round((b-a)/1.25), w = (b-a)/columns, step = (top-bottom)/5;
            const bronze = rgb('#685039');
            for (let row=0;row<5;row++) {
                const y = bottom+row*step;
                strip(a,b,y,y+.018,seam,depth);
                for (let j=0;j<columns;j++) {
                    const s = a+j*w;
                    strip(s,s+.018,y+.018,y+step,seam,depth);
                    strip(s+.018,s+w,y+.018,y+step,stone,depth);
                    if ((row+2*j)%4 !== 0) strip(s+.34*w,s+.66*w,y+.47*step,y+.57*step,bronze,depth-.022);
                }
            }
        }
    }
}

// Two concentric six-sided hips. The small raised cap occupies roughly
// one quarter of the roof width in the 2019 and 2023 overheads.
export function memorialRoof(b) {
    const {ring,roofProfile:p} = b;
    if (b.seatacMemorial !== ring || p?.shape !== 'hipped' || p.eavesM !== 4.5 || p.totalM !== 6.9 ||
        b.holes.length || b.assembly || b.passages?.length || b.sourceSurface || b.assemblySurface) return null;
    const {eavesM,totalM} = p;
    const [nw,sw,,se,ne] = ring;
    const centre = nw.map((x,k) => (x+sw[k]+se[k]+ne[k])/4);
    const eaves = ring.map(([x,z]) => [x,eavesM,z]);
    const cap = ring.map(([x,z]) => [centre[0]*.74+x*.26,totalM-.54,centre[1]*.74+z*.26]);
    const sill = cap.map(([x,y,z]) => [x,y-.46,z]);
    const north = [centre[0],totalM,centre[1]-.55], south = [centre[0],totalM,centre[1]+.55];
    const ridge = [north,south,south,south,north,north];
    const faces = [], walls = [], wallNormals = [];
    // Upper surface first so a query on the step returns the higher lip.
    for (let i=0;i<6;i++) {
        const j = (i+1)%6;
        faces.push([cap[i],cap[j],ridge[j]]);
        if (ridge[i] !== ridge[j]) faces.push([cap[i],ridge[j],ridge[i]]);
    }
    for (let i=0;i<6;i++) {
        const j = (i+1)%6;
        faces.push([eaves[i],eaves[j],sill[j]],[eaves[i],sill[j],sill[i]]);
        walls.push([sill[i],sill[j],cap[j],cap[i]]);
        wallNormals.push([cap[i][2]-cap[j][2],0,cap[j][0]-cap[i][0]]);
    }
    // Use the same triangles for the live roof collider. Outside the
    // footprint only the eave is reachable by a horizontal radius.
    function heightAt(x,z,radius=0) {
        for (const [a,b,c] of faces) {
            const dx = x-a[0], dz = z-a[2], ux = b[0]-a[0], uz = b[2]-a[2], vx = c[0]-a[0], vz = c[2]-a[2];
            const det = ux*vz-uz*vx;
            const u = (dx*vz-dz*vx)/det, v = (ux*dz-uz*dx)/det;
            if (u >= -1e-7 && v >= -1e-7 && u+v <= 1+1e-7) return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
        }
        if (radius > 0 && ring.some((a,i) => distPointSeg(x,z,...a,...ring[(i+1)%6]).d <= radius)) return eavesM;
        return null;
    }
    return { faces,walls,wallNormals,heightAt };
}

// Split at real edges instead of overlaying glass and stone on a house
// atlas. The fascia, sloping apron and soffit join at shared corners.
export function emitMemorialWall(walls,roof,{ax,az,bx,bz,L,nx,nz,y0,h},stone,slate,[cx,cz]) {
    const pier = rgb('#919b9c'), glass = rgb('#577074'), frame = rgb('#263333');
    const dx = (bx-ax)/L, dz = (bz-az)/L;
    const strip = (s,t,a,b,col) => walls.wall(ax+dx*s,az+dz*s,ax+dx*t,az+dz*t,a,b,nx,nz,col);
    const sill = h-1.58, top = h-.55;
    strip(0,L,y0,y0+.16,shadeRgb(stone,.74));
    strip(0,L,y0+.16,sill-.16,stone);
    strip(0,L,sill-.16,sill,pier);
    strip(0,L,sill,sill+.08,frame);
    strip(0,L,top,h,frame);
    const n = Math.round(L/1.55);
    for (let i=0;i<n;i++) {
        const a = i*L/n, b = (i+1)*L/n;
        strip(a,a+.038,sill+.08,top,frame);
        strip(a+.038,b-.038,sill+.08,top,glass);
        strip(b-.038,b,sill+.08,top,frame);
    }
    // One broad pier at each corner, shared by adjoining wall faces.
    walls.box(ax,y0,az,.42,top-y0,.42,0,pier);
    const a = [ax+(ax-cx)*.135,h-.3,az+(az-cz)*.135];
    const b = [bx+(bx-cx)*.135,h-.3,bz+(bz-cz)*.135];
    roof.face4([ax,h,az],[bx,h,bz],b,a,slate,[0,1,0]);
    walls.wall(a[0],a[2],b[0],b[2],top,h-.3,nx,nz,rgb('#d5d6d0'));
    walls.face4([ax,top,az],[bx,top,bz],[b[0],top,b[2]],[a[0],top,a[2]],frame,[0,-1,0]);
}
