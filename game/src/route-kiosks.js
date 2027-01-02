// A mapped shop building and independent points with no building assignment.
// See research/route-kiosks.md and research/exotique.md for the references.
import * as THREE from '../vendor/three.module.min.js';
import { prep, rgb, ROOM_FILL, ROOM_LAMP } from './geobuild.js';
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

// n14216490524 is an independent bakery behind the shelters, not a unit
// of the restaurant beside the river. Only its position is surveyed.
function uniriiStand({data,str,cellOf,nearestEdge,onRibbon,buildingAt,raisedTop,DY_SIDE,addPropColl},sign) {
    const p = data.proj, q = data.q;
    const px = (26.104814-p.lon0)*p.mPerLon*p.scale, pz = (p.lat0-44.4264938)*p.mPerLat*p.scale;
    const j = data.pois.findIndex((r,k) => r[6]<0 && !data.poiSignAnchors?.[k] &&
        Math.hypot(r[1]/q-px,r[2]/q-pz)<.15 && str(r[3])==='Fornetti' &&
        str(r[5])==='bakery' && data.poiKinds[r[0]]==='shop');
    if (j<0) return -1;
    const row=data.pois[j], x=row[1]/q, z=row[2]/q;
    const street=nearestEdge(x,z,e=>e.drivable && !e.tunnel && !e.virtual,28);
    if (!street || street.d<1.6 || onRibbon(x,z,1.6) || buildingAt(x,z)) return j;
    const yaw=Math.atan2(street.cx-x,street.cz-z), nx=Math.sin(yaw), nz=Math.cos(yaw);
    const y=raisedTop(x,z,0)===null ? 0 : DY_SIDE;
    const mb=cellOf(x,z).solid;
    const shell=rgb('#242325'), metal=rgb('#534e4c'), orange=rgb('#ff8b2a');
    const box=(u,v,d,w,h,depth,col)=>mb.box(x+u*nz+d*nx,y+v,z-u*nx+d*nz,w,h,depth,yaw,col);
    box(0,0,0,2.46,.85,1.58,shell);
    box(0,.85,-.745,2.46,1.36,.09,metal);
    for (const s of [-1,1]) {
        box(1.19*s,.85,0,.08,1.36,1.58,shell);
        box(1.19*s,1.9,0,.1,.064,1.51,orange);
    }
    box(0,2.21,0,2.55,.49,1.73,shell);
    box(0,2.7,0,2.61,.049,1.81,metal);
    box(0,2.15,.76,2.54,.06,.22,orange);
    mb.box(x+.49*nx,y+2.181,z+.49*nz,2.06,.026,.122,yaw,rgb('#ffdf9d'),ROOM_LAMP);
    box(0,.85,.56,2.38,.07,.72,metal);
    box(0,.71,.79,2.44,.048,.034,orange);
    box(.28,.92,.67,.035,1.29,.06,shell);
    const puff=prep(new THREE.SphereGeometry(1,7,4));
    for(let r=0;r<4;r++){
        const v=.94+r*.235;
        box(-.446,v,.44,1.39,.031,.52,rgb('#bcae96'));
        const n=5+r%3;
        for(let k=0;k<n;k++){
            const u=-.446+(k-(n-1)*.5)*1.326/n, d=.49+.027*Math.sin(k+r);
            const width=.534/n, depth=r===2?.147:.1, ht=r===1?.041:.061;
            const a=yaw+.22*Math.cos(k-r);
            const brown=(r+k)%3 ? rgb('#bd6529') : rgb('#e49d42');
            mb.geo(puff,x+nz*u+nx*d,y+v+.03+ht,z-nx*u+nz*d,a,width,ht,depth,brown,ROOM_FILL);
            if(r!==1)for(const s of [-1,1]) {
                const t=s*width*.315;
                mb.geo(puff,x+nz*u+nx*d+Math.cos(a)*t,y+v+.029+ht*2,z-nx*u+nz*d-Math.sin(a)*t,
                    a+.3,.009,.008,depth*.51,rgb('#f7c273'),ROOM_FILL);
            }
        }
    }
    for (const u of [-.73,0,.73]) addPropColl(x+u*nz,z-u*nx,.8,'bakery');
    sign('Fornetti',j,-1,x,z,nx,nz,y+2.45,.408,.88,'#242325','#ff8b2a',false);
    return j;
}

// Populate existing cell builders and the normal sign atlas. No extra scene
// objects, light sources or animation work. The return value identifies only
// the unassigned POI whose generic nearest-wall sign must be suppressed.
export function addRouteKiosks(ctx) {
    const {data, bRecs, str, signs, cellOf, addSignQuad, addPropColl,
        nearestEdge, buildingAt, onRibbon, raisedTop, DY_SIDE, facadeBoards, fasciaLayoutAudit, signedSpots}=ctx;
    if (data.city !== 'bucharest') return -1;
    function sign(text, poiIndex, building, x, z, nx, nz, centreY, maxH, depth, bg, fg, doubleSided=building===-1) {
        const atlas = signs.get(text, bg, fg, null, false, true);
        if (!atlas) return;
        const width = maxH*atlas.aspect, y = centreY-maxH/2;
        const cell = cellOf(x,z), yaw = Math.atan2(nx,nz);
        addSignQuad(cell,x,z,yaw,1,width,maxH,centreY,atlas,depth);
        if (doubleSided) addSignQuad(cell,x,z,yaw,-1,width,maxH,centreY,atlas,depth);
        const px = x + nx*depth, pz = z + nz*depth;
        facadeBoards.push(facadeSignBoard(px,pz,nz,-nx,width,y,y+maxH,text));
        fasciaLayoutAudit.push({poiIndex,building,kind:'shop',text,lettering:text,status:'placed',
            x:px,z:pz,nx,nz,width,height:maxH,y,standalone:building===-1});
        signedSpots.push([px,pz,y]);
    }
    if (data.district?.id === 'unirii') return uniriiStand(ctx,sign);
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
