import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { rgb } from './geobuild.js';

// The west lean-to, high L and south-east inset cover one continuous wall
// footprint. No extra ground colliders or props. See research/otopeni-parking.md.
const outline = [[-553.1588,1014.4351],[-533.0853,1014.6129],[-533.244,1032.6052],[-553.3174,1032.4274]];
export function marasestiRoof(b, solid) {
    const p = b.roofProfile;
    if (b.sourceId !== 'w312547035' || !b.reviewedHeight || b.minH || b.assembly || b.overlapCut ||
        b.passages?.length || b.holes?.length || b.h !== 6.9 || p?.shape !== 'skillion' ||
        p.eavesM !== 3.35 || p.heightSource !== 'street-level review estimate' ||
        b.ring.length !== 4 || !b.ring.every(([x,z],i) =>
            Math.hypot(x-outline[i][0],z-outline[i][1]) < .01)) return null;

    const [nw, ne, se, sw] = b.ring;
    const lerp = (a,b,t) => a.map((v,i) => v + (b[i]-v)*t);
    const w = lerp(nw,ne,.13), ws = lerp(sw,se,.13);
    const inset = lerp(sw,se,.49), east = lerp(ne,se,.30);
    const elbow = lerp(lerp(nw,ne,.49),inset,.30);
    const plane = (ring, lo, hi, axis) => {
        const offset = ring.map(([x,z]) => x*axis[0] + z*axis[1]);
        return roofMesh(ring, [], { ...p, axis, low: Math.min(...offset), high: Math.max(...offset),
            eavesM: lo, riseM: hi-lo, totalM: hi }, triangulate);
    };
    const cap = plane([w,ne,east,elbow,inset,ws], 6.45, b.h, p.axis);
    const lean = plane([nw,w,ws,sw], p.eavesM, 5.1, [-p.axis[1],p.axis[0]]);
    const low = plane([elbow,east,se,inset], p.eavesM, 4.45, p.axis);
    const faces = [...cap.faces, ...lean.faces, ...low.faces], walls = [], wallNormals = [], wallColours = [];
    const red = rgb('#894757'), trim = rgb('#69303c');
    // Only the exposed portion of a step receives a wall. Its lower edge
    // follows the sloping plane it meets, including at the inside corner.
    function close(a, c, top, bottom) {
        const vertex = ([x,z], surface) => [x,surface ? surface.heightAt(x,z) : p.eavesM,z];
        const l = vertex(a,bottom), r = vertex(c,bottom);
        let tr = vertex(c,top), tl = vertex(a,top);
        const normal = [c[1]-a[1],0,a[0]-c[0]];
        if (top === cap && !b.sourceRoofColour) {
            const lower = ([x,y,z]) => [x,y-.18,z];
            const band = [lower(tl),lower(tr),tr,tl];
            walls.push(band);
            wallNormals.push(normal);
            wallColours.push(trim);
            [tl,tr] = band;
        }
        walls.push([l,r,tr,tl]);
        wallNormals.push(normal);
        wallColours.push(bottom === low && !b.sourceRoofColour ? red : undefined);
    }
    close(nw,w,lean);
    close(ws,sw,lean);
    close(w,ne,cap);
    close(ne,east,cap);
    close(east,elbow,cap,low);
    close(elbow,inset,cap,low);
    close(inset,ws,cap);
    close(ws,w,cap,lean);
    close(east,se,low);
    // The dark fascia and downpipes are visible on the west end from DN1.
    if (solid && !b.sourceRoofColour) {
        const yaw = Math.atan2(p.axis[0],p.axis[1]);
        const bar = (at,y,width,height,depth,colour) =>
            solid.box(at[0],y,at[1],width,height,depth,yaw,colour);
        bar(lerp(nw,sw,.5),3.16,.15,.19,Math.hypot(nw[0]-sw[0],nw[1]-sw[1]),trim);
        for (const t of [.63,.97]) bar(lerp(nw,sw,t),.1,.17,3.06,.11,trim);
        bar(lerp(w,ws,.97),5.07,.15,1.24,.10,trim);
        bar(lerp(w,ws,.64),5.37,.12,.5,1.02,rgb('#564b51'));
        bar(lerp(w,ws,.64),5.87,.19,.06,1.12,rgb('#c1a4a7'));
    }
    return { faces, walls, wallNormals, wallColours,
        heightAt(x,z,radius) {
            return cap.heightAt(x,z) ?? lean.heightAt(x,z) ?? low.heightAt(x,z) ??
                cap.heightAt(x,z,radius) ?? lean.heightAt(x,z,radius) ?? low.heightAt(x,z,radius);
        } };
}
