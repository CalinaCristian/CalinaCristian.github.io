// The two sites have different evidence: an OSM building with a photographed
// fascia, and an independent OSM florist node with no building assignment.
// See research/route-kiosks.md for photographs, dates and approximations.
import * as THREE from '../vendor/three.module.min.js';
import { prep, rgb } from './geobuild.js';
import { signedArea } from './world-shared.js';
import { facadeSignBoard } from './facade-sign-layout.js';

export function doughnutKiosk(data) {
    if (data.city !== 'bucharest' || data.district?.id !== 'grozavesti') return -1;
    const i = data.buildingIds.indexOf('w803126216');
    // A more recent surveyed tenant supersedes the historic photo, both for
    // the fascia and for the contents behind its windows.
    return i >= 0 && data.pois.some(r => r[6] === i &&
        ['food','shop','pharmacy'].includes(data.poiKinds[r[0]])) ? -1 : i;
}

// The photo looks NW at the SE face beside the crossing. Match the normal,
// not a fixed ring index, so a rotated or reversed OSM node list works too.
function bakeryFront(b) {
    const ring = b.ring, side = Math.sign(signedArea(ring));
    for (let i = 0; i < ring.length; i++) {
        const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
        const length = Math.hypot(bx-ax, bz-az);
        if (length < 4) continue;
        const nx = side * (bz-az)/length, nz = side * (ax-bx)/length;
        if (nx > .55 && nz > .55) return { x:(ax+bx)/2, z:(az+bz)/2, nx, nz, length };
    }
}

function flowerStand(mb, x, z, y, yaw) {
    const green = rgb('#293e39'), trim = rgb('#6a7b6d');
    const nx = Math.sin(yaw), nz = Math.cos(yaw);
    mb.box(x,y,z,1.62,.45,.62,yaw,green);
    mb.box(x,y+.45,z,1.68,.05,.66,yaw,trim);
    for (const side of [-.75,.75]) mb.box(x+nz*side,y+.5,z-nx*side,.055,1.27,.055,yaw,green);
    mb.box(x,y+1.77,z,1.84,.47,.09,yaw,green);
    mb.box(x,y+2.24,z,1.92,.04,.18,yaw,trim);
    const pail = prep(new THREE.CylinderGeometry(.15,.115,.28,8));
    const bud = prep(new THREE.IcosahedronGeometry(1));
    const colours = ['#edba53','#df6277','#f6e4c8','#d47845','#c590d4'];
    for (let i = 0; i < 5; i++) {
        const u = (i-2)*.31, px = x+nz*u, pz = z-nx*u, h = .9 + .065*(i%3);
        mb.geo(pail,px,y+.64,pz,yaw,1,1,1,trim);
        mb.geo(bud,px,y+h-.07,pz,yaw,.16,.21,.17,rgb('#46663a'));
        for (let j = 0; j < 5; j++) {
            const a = i + j*2.4;
            mb.geo(bud,px+.105*Math.sin(a),y+h+.06+.035*(j%2),pz+.105*Math.cos(a),
                a,.079,.085,.079,rgb(colours[i]));
        }
    }
}

// Populate existing cell builders and the normal sign atlas. No extra scene
// objects, light sources or animation work. The return value identifies only
// the unassigned POI whose generic nearest-wall sign must be suppressed.
export function addRouteKiosks({data, bRecs, str, signs, cellOf, addSignQuad, addPropColl,
    nearestEdge, buildingAt, onRibbon, raisedTop, DY_SIDE, facadeBoards, fasciaLayoutAudit, signedSpots}) {
    if (data.city !== 'bucharest') return -1;
    function sign(text, poiIndex, building, x, z, nx, nz, centreY, maxH, depth, bg, fg) {
        const atlas = signs.get(text, bg, fg, null, false, true);
        if (!atlas) return;
        const width = maxH*atlas.aspect, y = centreY-maxH/2;
        const cell = cellOf(x,z), yaw = Math.atan2(nx,nz);
        addSignQuad(cell,x,z,yaw,1,width,maxH,centreY,atlas,depth);
        if (building === -1) addSignQuad(cell,x,z,yaw,-1,width,maxH,centreY,atlas,depth);
        const px = x + nx*depth, pz = z + nz*depth;
        facadeBoards.push(facadeSignBoard(px,pz,nz,-nx,width,y,y+maxH,text));
        fasciaLayoutAudit.push({poiIndex,building,kind:'shop',text,lettering:text,status:'placed',
            x:px,z:pz,nx,nz,width,height:maxH,y,standalone:building===-1});
        signedSpots.push([px,pz,y]);
    }
    const i = doughnutKiosk(data), b = bRecs[i];
    if (b && !b.skip && b.minH <= 0 && b.style === 'shop' && !b.reviewedNoShopfront && !b.name) {
        const front = bakeryFront(b);
        if (front) {
            const { x,z,nx,nz,length } = front, yaw = Math.atan2(nx,nz);
            const top = b.roofProfile?.eavesM ?? b.h;
            const mb = cellOf(x,z).solid;
            mb.box(x+.09*nx,top-.61,z+.09*nz,length,.57,.20,yaw,rgb('#302e2d'));
            mb.box(x+.1*nx,top-.65,z+.1*nz,length,.045,.22,yaw,rgb('#625b51'));
            sign('GOGOȘERIE',-1,b.i,x,z,nx,nz,top-.32,.54,.20,'#302e2d','#a9d1b8');
        }
    }
    if (data.district?.id !== 'romana') return -1;
    // OSM n3005951633, matched by location and subtype rather than a pack
    // index. A future explicit building or sign anchor takes precedence.
    const p = data.proj;
    const fx = (26.0971789-p.lon0)*p.mPerLon*p.scale, fz = (p.lat0-44.4471308)*p.mPerLat*p.scale;
    const j = data.pois.findIndex((r,k) => r[6] < 0 && !data.poiSignAnchors?.[k] &&
        Math.hypot(r[1]/data.q-fx,r[2]/data.q-fz) < .15 && str(r[5]) === 'florist' && str(r[3]) === 'Florărie Non-Stop');
    if (j < 0) return -1;
    const row = data.pois[j], x = row[1]/data.q, z = row[2]/data.q;
    const street = nearestEdge(x,z);
    if (!street || street.d < 1 || onRibbon(x,z,1) || buildingAt(x,z)) return j;
    const yaw = Math.atan2(street.cx-x,street.cz-z);
    const ground = raisedTop(x,z,0) === null ? 0 : DY_SIDE;
    flowerStand(cellOf(x,z).solid,x,z,ground,yaw);
    for (const u of [-.48,0,.48]) addPropColl(x+Math.cos(yaw)*u,z-Math.sin(yaw)*u,.36,'florist');
    sign(str(row[3]),j,-1,x,z,Math.sin(yaw),Math.cos(yaw),ground+2.005,.44,.054,'#293e39','#fff8e9');
    return j;
}
