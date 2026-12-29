// Rear of Strada Columbelor 2. Both roofs share the same ten OSM vertices.
// See research/columbelor-west.md for the site plan and projection checks.
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const outline = [
    [243.34,-269.28],[251.66,-273.12],[258.48,-262.26],[261.04,-262.68],[263.80,-258.65],
    [268.84,-244.01],[271.71,-235.50],[272.75,-232.42],[261.25,-228.85],[251.86,-256.47],
];

const metal = rgb('#544644'), cream = rgb('#ded8ca'), sill = rgb('#786f63'), pane = rgb('#3c4549');
const neighbour = [
    [218.61,-264.95],[228.89,-264.33],[228.57,-262.23],[243.05,-261.39],
    [241.69,-237.72],[233.50,-237.51],[220.60,-238.04],[216.72,-238.57],
];
const lower = 4.6, eaves = 8.3;
export function emitColumbelor(b, walls, trim, sand) {
    const {ring, roofProfile:p} = b;
    const stepped = b.sourceId === 'w162494335';
    const reference = stepped ? neighbour : outline;
    if ((!stepped && b.sourceId !== 'w221865774') || !b.reviewedHeight || b.h !== (stepped ? 16.8 : 9.6) || b.minH || b.flags & 1 ||
        b.holes?.length || b.assembly || b.passages?.length || b.overlapCut || b.passageSolids ||
        p?.shape !== 'flat' || p.totalM !== b.h || p.raw?.['roof:shape'] || p.originalOSM?.['roof:shape'] ||
        ring.length !== reference.length || ring.some(([x,z],i)=>Math.hypot(x-reference[i][0],z-reference[i][1])>.08)) return null;
    if (stepped) return emitNeighbour(b,walls,trim,sand);

    const office = [ring[0],ring[1],ring[2],ring[9]], hall = ring.slice(2);
    // Cross slope rises to the east. Keep the high plate inside the kink in
    // the footprint so the two roof meshes meet exactly on the shared line.
    const [a,c] = [ring[0],ring[9]], len = Math.hypot(c[0]-a[0],c[1]-a[1]);
    const axis = [(a[1]-c[1])/len,(c[0]-a[0])/len];
    const stations = office.map(([x,z])=>x*axis[0]+z*axis[1]);
    const upper = roofMesh(office,[],{...p,shape:'skillion',axis,high:Math.max(...stations),low:Math.min(...stations),
        eavesM:eaves,riseM:b.h-eaves},triangulate);
    const apron = roofMesh(hall,[],{...p,totalM:lower,eavesM:lower},triangulate);

    function wall(from,to,top,base=0) {
        const [x,z] = from, dx = to[0]-x, dz = to[1]-z, L = Math.hypot(dx,dz);
        const nx = dz/L, nz = -dx/L, yaw = Math.atan2(nz,-nx);
        const strip = (y0,y1,col)=>walls.wall(x,z,...to,y0,y1,nx,nz,col,0,L/3.2,0,(y1-y0)/3.2,TILE.plain);
        if (!base) strip(0,2.45,cream);
        strip(base || 2.45,top,top===lower ? shadeRgb(cream,.88) : sand);
        function box(u,y,w,h,d,col,offset=0) {
            const t = offset + d/2;
            trim.box(x-nz*u+nx*t,y,z+nx*u+nz*t,d,h,w,yaw,col);
        }
        if (top === lower) box(L/2,top-.18,L,.18,.1,sill);
        return box;
    }
    for (let i=0;i<hall.length-1;i++) wall(hall[i],hall[i+1],lower);
    wall(office[2],office[3],eaves,lower);
    wall(office[1],office[2],eaves);
    const end = wall(office[0],office[1],eaves);
    end(.15,.06,.115,eaves-.06,.12,metal);
    // Service windows, condenser boxes and the canopy face the car park.
    const bay = wall(c,a,eaves);
    bay(len/2,eaves-.23,len+.26,.23,.35,metal);
    for (const u of [2.05,5.18,8.38,12.9]) {
        bay(u,3.36,1.44,1.85,.055,cream);
        bay(u,3.46,1.24,1.65,.04,pane,.055);
        bay(u,3.46,.065,1.65,.05,cream,.095);
        bay(u,3.29,1.59,.095,.18,sill);
    }
    for (const u of [1.15,2.41,4.56,7.56,14.56]) {
        bay(u,5.9,.86,.61,.37,cream);
        bay(u-.08,5.99,.51,.43,.035,sill,.37);
    }
    bay(len-.22,.06,.12,eaves-.27,.13,metal);
    bay(10.6,2.81,8.1,.16,.87,metal);
    // Roof lights follow the central row in the oblique view.
    for (let i=0;i<9;i++) {
        const t = (i+1)/10;
        const x = (a[0]+ring[1][0])*.5*(1-t)+(c[0]+ring[2][0])*.5*t;
        const z = (a[1]+ring[1][1])*.5*(1-t)+(c[1]+ring[2][1])*.5*t;
        const y = upper.heightAt(x,z), yaw = Math.atan2(axis[1],-axis[0]);
        trim.box(x,y-.13,z,1.15,.27,.74,yaw,metal);
        trim.box(x,y+.14,z,1.03,.035,.62,yaw,rgb('#9faeb1'));
    }
    return {
        faces:[...upper.faces,...apron.faces], walls:upper.walls, wallNormals:upper.wallNormals,
        colours:[...upper.faces.map(()=>metal),...apron.faces.map(()=>cream)],
        heightAt:(x,z,r)=>upper.heightAt(x,z,r) ?? apron.heightAt(x,z,r),
    };
}

// Five storeys behind the short three-storey street wing. The roof break
// follows the north step and meets the opposite wall on its original edge.
function emitNeighbour({ring,roofProfile:p},walls,trim,colour) {
    const [a,b] = ring.slice(5,7);
    const split = [a[0]+.47*(b[0]-a[0]),a[1]+.47*(b[1]-a[1])];
    const west = [...ring.slice(0,3),split,...ring.slice(6)];
    const east = [...ring.slice(2,6),split];
    const deck = 10.7, dark = shadeRgb(colour,.76);
    const upper = roofMesh(east,[],p,triangulate);
    const apron = roofMesh(west,[],{...p,totalM:deck,eavesM:deck},triangulate);
    function edge([x,z],[u,v],levels,front,base=0) {
        const top = levels===5 ? p.totalM : deck;
        const L = Math.hypot(u-x,v-z), nx = (v-z)/L, nz = (x-u)/L;
        const yaw = Math.atan2(nz,-nx);
        function box(s,y,w,h,d,col,off=0) {
            trim.box(x-nz*s+nx*(off+d/2),y,z+nx*s+nz*(off+d/2),d,h,w,yaw,col);
        }
        function glass(s,y,w,h,d,col) {
            const u = s-w/2, v = s+w/2;
            walls.wall(x-nz*u+nx*d,z+nx*u+nz*d,x-nz*v+nx*d,z+nx*v+nz*d,y,y+h,nx,nz,col);
        }
        const band = (lo,hi,col)=>walls.wall(x,z,u,v,lo,hi,nx,nz,col,0,L/3.2,0,(hi-lo)/3.2,TILE.plain);
        if (!base) band(0,3.15,colour);
        band(base || 3.15,top,levels===3 ? dark : colour);
        box(L/2,top-.16,L,.16,.12,sill);
        if (L<3) return;
        // The north wall has a single window stack on the short wing,
        // and two broad groups flanking narrow lights on the taller one.
        const n = front ? (levels===3 ? 1 : 3) : Math.max(1,Math.round(L/3.7));
        for (let k=0;k<levels;k++) {
            const y = (top-.35)/levels*k+.95;
            if (y<base+.12) continue;
            for (let j=0;j<n;j++) {
                const s = front && levels===3 ? L*.24 : (j+.5)*L/n;
                const w = front ? (levels===3 || j===1 ? 1.32 : 3.25) : Math.min(1.85,L/n-.48);
                const h = front && levels===5 && !j ? .93 : 1.63;
                const lo = y+1.63-h;
                box(s,lo-.08,w+.16,h+.16,.065,sill);
                glass(s,lo,w,h,.105,pane);
                const panes = Math.round(w/.76);
                for (let i=1;i<panes;i++) glass(s-w/2+i*w/panes,lo,.055,h,.14,cream);
                if (front && (j===1 || levels===3) && k>0 && (k%2===0 || k===3)) {
                    box(s+w/2+.32,lo-.29,.72,.56,.33,cream);
                    box(s+w/2+.26,lo-.2,.42,.38,.04,sill,.33);
                }
            }
        }
    }
    for (let i=0;i<west.length;i++) if (i!==2) edge(west[i],west[(i+1)%west.length],3,i===0);
    for (let i=0;i<east.length;i++) edge(east[i],east[(i+1)%east.length],5,i===0,i===4 ? deck : 0);
    return {faces:[...upper.faces,...apron.faces],walls:[],
        heightAt:(x,z,r)=>upper.heightAt(x,z,r) ?? apron.heightAt(x,z,r)};
}
