// Pacific Science Center's Boeing IMAX and its east plinth. The original
// Laser Dome is in another hall. See research/seattle-imax.md.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { spotWallColour } from '../wall-review.js';

const SITE = 'w394955903', WING = 'w394955876', BASE = 'w394955877', ORB = 'w394955878';
const X = -92.1, Z = 80.4, R = 17.8;

// The profile depends on all four adjoining OSM rings, including their
// winding and the exact index of the semicircular shared edge.
function ringCode(b) {
    let code = 0;
    for (const p of b.poly) for (const v of p) code = (Math.imul(code, 31) + Math.round(1000 * v)) | 0;
    return code;
}

export function buildImax(ctx) {
    if (ctx.data.id !== 'seattle-center') return;
    const ids = [SITE, WING, BASE, ORB], codes = [865599612,1475130120,98071224,135086144];
    const parts = ids.map(id => ctx.data.buildings.find(b => b.id === id));
    if (parts.some((b,i) => !b || b.holes?.length || b.minH || b.minLv ||
        ctx.skipBuildings.has(b.id) || ringCode(b) !== codes[i])) return;
    const [site,wing,base,orb] = parts;
    if (!site.hasParts || site.h || site.lv || site.roof || !wing.part || wing.h !== 8 ||
        !base.part || base.h !== 2 || base.mat !== 'concrete' || !orb.part ||
        orb.h !== 12 || orb.roofH !== 10 || orb.roof !== 'dome') return;
    const arc = [...base.poly.slice(13),base.poly[0]], a = arc[0], b = arc.at(-1);
    // The parent otherwise fills the circular bay to the generic eight
    // metre roof. End its roof on the chord between the two glass returns.
    const east = ([x,,z]) => x - a[0] - (b[0]-a[0]) * (z-a[1]) / (b[1]-a[1]);
    const { sourceMembers: members, group, geometryCache } = ctx.extras.buildings;
    if (!ids.every(id => members.some(m => m.source === id))) return;
    const top = id => members.find(m => m.source === id).top;
    const equator = top(BASE);
    // The full museum uses its highest corner as a common datum.
    // The east path is downhill. Fit the 2 m ledge to its own grade.
    const grade = arc.map(([x,z]) => ctx.ground.heightAt(x,z));
    const floor = Math.min(...grade)-.35, sill = Math.max(...grade)+base.h;
    if (!(sill < equator && equator-sill < 7.5 && top(ORB) > equator)) return;
    const batch = new GeoBatch();
    if (!replaceBay(group, geometryCache, arc, east, batch)) return;
    const concrete = spotWallColour(base);
    batch.prism(arc, floor, sill-.25, concrete);
    batch.prism(arc, sill-.25, sill-.16, '#5d5a53');
    batch.prism(arc, sill-.16, sill, '#b6b3a6');
    for (let i = 1; i < arc.length; i++) {
        const [x,z] = arc[i], [x0,z0] = arc[i-1];
        const yaw = Math.atan2(x-X,z-Z);
        batch.box(x, floor, z, .115, sill-.25-floor, .13, '#625e58', 'concrete', yaw);
        batch.box((x+x0)/2, floor, (z+z0)/2, .05, sill-.25-floor, .07, '#706d66', 'concrete', yaw);
    }
    // Return glazing behind the orb. Keep the continuous edge where
    // the original flat roof meets the glass, including inside the bay.
    const hi = top(SITE), glass = spotWallColour(wing);
    function curtain([x0,z0],[x1,z1],lo) {
        const bays = Math.round((z0-z1)/1.65);
        // The two returns already have opaque walls behind the panes.
        const x = t => x0+(x1-x0)*t+.04;
        batch.quad([x(0),lo,z0],[x(1),lo,z1],[x(1),hi,z1],[x(0),hi,z0],glass,'darkglass');
        for (let i = 0; i < bays; i++)
            batch.box(x(i/bays),lo,z0+(z1-z0)*i/bays,.11,hi-lo,.056,'#a6b1b0');
        for (const h of [sill+.05,(sill+hi)/2,hi-.1])
            batch.box(x(.5)+.06,h,(z0+z1)/2,.14,.08,z0-z1,'#a6b1b0');
    }
    curtain(wing.poly[9],a,floor);
    curtain(a,b,sill);
    curtain(b,wing.poly[2],floor);
    const skin = shell(equator, top(ORB), equator-sill, spotWallColour(orb), orb.rc);
    batch.add(skin, 'paint');
    skin.dispose();
    const theatre = batch.build('boeing-imax');
    theatre.userData.sources = ids;
    ctx.add(theatre);
    // The planting follows the east lip in the street photograph.
    // Keep the gaps to the walkway and the two glazing returns.
    for (let i = -14; i <= 14; i++) {
        const angle = i*.064, radius = 22.9+.09*Math.sin(i*4);
        ctx.trees.push({ x:X+radius*Math.cos(angle), z:Z+radius*Math.sin(angle),
            kind:'shrub', s:1+.09*Math.cos(i*1.4), c:i%3 ? '#627337' : '#718046' });
    }
}

// The site shares its batch with the other halls. Keep the native source
// cache, all collision shapes and the portions of the roof west of the bay.
// Match triangles by their original vertices at GPU precision.
function replaceBay(group, cache, arc, east, batch) {
    if (cache?.encoding !== 'indexed-points-v1') return false;
    const pointKey = p => p.map(Math.fround).join(',');
    const faceKey = face => face.map(pointKey).sort().join('/');
    const roofs = new Map(), edge = new Set(arc.map(pointKey));
    for (const v of cache.volumes) {
        if (v.source !== ORB && v.source !== SITE) continue;
        for (const f of v.visibleRoof.faces) {
            const face = f.map(i => cache.points3[i]);
            if (v.source === SITE && !face.some(p => p[0] > -84.7 && east(p) > .0001)) continue;
            roofs.set(faceKey(face), v.source === ORB ? [] : westOfChord(face, east));
        }
    }
    const changes = [];
    let replaced = 0, walls = 0;
    for (const mesh of group.children) {
        const roof = mesh.name === 'osm-buildings:roofs';
        const g = mesh.geometry, p = g.attributes.position, idx = g.index.array;
        const remove = [];
        for (let i = 0; i < idx.length; i += 3) {
            const x = p.getX(idx[i]), z = p.getZ(idx[i]);
            if (x < -119 || x > -71 || z < 52 || z > 101) continue;
            const face = [idx[i],idx[i+1],idx[i+2]].map(j => [p.getX(j),p.getY(j),p.getZ(j)]);
            if (roof) {
                const clipped = roofs.get(faceKey(face));
                if (!clipped) continue;
                for (const tri of clipped) batch.flat(tri.map(([x,,z]) => [x,z]), tri[0][1], '#8a8784', 'roofs');
                replaced++;
            } else {
                if (!face.every(([x,,z]) => edge.has(pointKey([x,z])))) continue;
                walls++;
            }
            remove.push(i);
        }
        if (remove.length) changes.push([g,remove]);
    }
    if (!replaced || !walls) return false;
    for (const [g,remove] of changes) {
        let write = 0, read = 0;
        const idx = g.index.array;
        for (const i of remove) {
            idx.copyWithin(write, read, i);
            write += i-read;
            read = i+3;
        }
        idx.copyWithin(write, read);
        g.setIndex(new THREE.BufferAttribute(idx.slice(0,write+idx.length-read), 1));
    }
    return true;
}

function westOfChord(face, east) {
    if (face.every(p => p[0] <= -84.7)) return [face];
    const out = [];
    let a = face[2], da = east(a);
    for (const b of face) {
        const db = east(b);
        if ((da > 0) !== (db > 0)) out.push(a.map((v,i) => v + (b[i]-v)*da/(da-db)));
        if (db <= 0) out.push(b);
        a = b;
        da = db;
    }
    return out.slice(2).map((p,i) => [out[0],out[i+1],p]);
}

// The shell turns inward below its widest course. Model the joints as
// narrow recessed strips with shared normals, avoiding coplanar decals.
function shell(equator, top, drop, wall, roof) {
    const pos = [], normals = [], colours = [], index = [];
    const rows = [-drop, -drop/2, 0];
    for (let i = 1; i <= 16; i++) rows.push((top-equator)*Math.sin(Math.PI*i/32));
    const bands = 48, step = Math.PI*2/bands, w = bands*4;
    for (const [j, y] of rows.entries()) {
        const h = y < 0 ? 7.5 : top-equator;
        const r = R*Math.sqrt(Math.max(0,1-y*y/(h*h)));
        const col = new THREE.Color(y < 0 ? wall : roof);
        for (let k = 0; k < w; k++) {
            const i = k % 4, seam = i === 1;
            const angle = step*(Math.floor(k/4)+[-.019,0,.019,.5][i]);
            const c = Math.cos(angle), s = Math.sin(angle), radius = r*(seam ? .999 : 1);
            pos.push(X+radius*c, equator+y, Z+radius*s);
            const normal = new THREE.Vector3(c*r/(R*R), y/(h*h), s*r/(R*R)).normalize();
            normals.push(normal.x, normal.y, normal.z);
            const tint = seam ? .34 : 1;
            colours.push(col.r*tint,col.g*tint,col.b*tint);
            if (!j) continue;
            const a = (j-1)*w+k, b = (j-1)*w+(k+1)%w;
            index.push(a,a+w,b);
            if (j < rows.length-1) index.push(b,a+w,b+w);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.setIndex(index);
    return g;
}
