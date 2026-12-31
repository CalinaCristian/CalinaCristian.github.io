// George Enescu 36–42 and the adjoining Lahovari block. See research/enescu.md.
import { rgb, shadeRgb } from './geobuild.js';
import { triangulate } from './triangulate.js';
import { pointInPolygon } from './util.js';
import { roofMesh } from './building-roofs.js';

// Number of points, first vertex and the terrace housings in the Romană projection.
// Keep the two rear wings independent of the street block and of each other.
const plans = {
    w246126049: [13, 666.68,385.05, [[669.4,393.7,5.3,3.7,2.1],[682,402.4,8,5.7,2.4]]],
    w246126050: [11, 647.35,411.79, [[649.5,422.1,5.3,3.7,2.1],[657,433,8,5.7,2.4]]],
    w246126045: [24, 644.46,397.86],
    w180559150: [15, 678.39,358.99],
};
export function enescuPlan(b) {
    const plan = plans[b.sourceId], p = b.roofProfile;
    if (!plan || b.minH || b.passages?.length || b.holes.length || b.assembly || b.overlapCut ||
        b.ring.length !== plan[0] || Math.hypot(b.ring[0][0]-plan[1],b.ring[0][1]-plan[2])>.03 ||
        !p || p.originalOSM?.height || b.levels !== (b.sourceId==='w180559150' ? 8 : 9)) return null;
    if (plan[3] && (p.shape!=='flat' || Math.abs(p.eavesM-28.8)>.01 ||
        p.originalOSM?.['roof:height'] || p.originalOSM?.['roof:levels'])) return null;
    return plan;
}

export function enescuRoof(b,plan) {
    if (!plan[3]) return null;
    const y=b.roofProfile.eavesM, roof=rgb(b.sourceRoofColour || '#616463');
    const base=roofMesh(b.ring,[],b.roofProfile,triangulate);
    const surfaces=[], faces=[...base.faces], walls=[], wallNormals=[];
    const u=Math.cos(.675), v=Math.sin(.675);
    for (const [x,z,w,d,h] of plan[3]) {
        const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,c])=>[x+u*a*w/2-v*c*d/2,z+v*a*w/2+u*c*d/2]);
        if (ring.some(([px,pz])=>!pointInPolygon(px,pz,b.ring))) return null;
        surfaces.push({ring,top:y+h});
        for (let k=0;k<4;k++) {
            const [a,c]=ring[k], [e,f]=ring[(k+1)%4];
            walls.push([[a,y,c],[e,y,f],[e,y+h,f],[a,y+h,c]]);
            wallNormals.push([f-c,0,a-e]);
        }
    }
    for (const s of surfaces) {
        const {pts,tris}=triangulate(s.ring);
        for (const tri of tris) faces.push(tri.map(i=>[pts[i][0],s.top,pts[i][1]]));
    }
    return {faces,walls,wallNormals,colours:faces.map(()=>roof),heightAt(x,z,radius){
        for (const s of surfaces) if (pointInPolygon(x,z,s.ring)) return s.top;
        return base.heightAt(x,z,radius);
    }};
}

const glass=['#53616e','#727e86','#434951','#686e71','#898883'].map(s=>rgb(s));
const rim=rgb('#d2cec3'), iron=rgb('#3b3a37'), concrete=rgb('#99958d');
export function emitEnescuWall(mb,detail,id,k,{ax,az,bx,bz,L,nx,nz,y0,h},colour) {
    const corner=id==='w246126045', lahovari=id==='w180559150';
    if (corner && ![15,16,18,20].includes(k) || lahovari && k!==11 && k!==12 || h-y0<21) return false;
    const yaw=Math.atan2(nz,-nx), dx=(bx-ax)/L, dz=(bz-az)/L;
    const panel=(mesh,s,y,w,H,d,col)=>{
        const x=ax+s*dx+nx*d,z=az+s*dz+nz*d;
        mesh.wall(x-dx*w/2,z-dz*w/2,x+dx*w/2,z+dz*w/2,y,y+H,nx,nz,col);
    };
    function box(mesh,s,y,w,H,depth,col,back=-.01) {
        const d=(back+depth)/2;
        mesh.box(ax+s*dx+nx*d,y,az+s*dz+nz*d,depth-back,H,w,yaw,col);
    }
    const shade=shadeRgb(colour,.72), bright=shadeRgb(colour,1.08);
    panel(mb,L/2,y0,L,h-y0,0,colour);
    const window=(s,y,w,H,n,t,d=0)=>{
        panel(mb,s,y,w,H,d+.024,glass[t%glass.length]);
        const trim=lahovari ? iron : rim;
        panel(detail,s,y+H-.07,w,.07,d+.058,trim);
        for (let i=0;i<n;i++) {
            const a=s+w*(i/n-.5);
            if (i) panel(detail,a,y,.064,H,d+.049,trim);
            if ((i+t)%4===1) panel(detail,a+w/n*.5,y+.025,w/n-.078,H-.118,d+.039,glass[(t+i+2)%5]);
        }
        box(detail,s,y-.07,w+.10,.077,d+.15,concrete,d-.008);
    };
    if (lahovari) {
        if (k===11) {
            for (let i=0;i<7;i++) window(L*.47,5.12+i*3.06,L*.62,1.45,4,i);
            window(L*.46,.31,L*.82,2.79,4,1);
            box(mb,L/2,3.18,L-.12,.98,.21,shade);
            return true;
        }
        // No. 5A has long bands between two unequal stacks of open balconies.
        const step=(h-4.3)/7;
        for (let i=0;i<7;i++) {
            const y=4.3+i*step;
            window(.497*L,y+.86,.47*L,1.47,9,i);
            if (i%3!==0) {
                box(detail,.60*L,y+.18,.87,.51,.39,concrete);
                panel(detail,.60*L-.1,y+.23,.38,.38,.41,iron);
            }
            for (const [s,w] of [[.158*L,.157*L],[.842*L,.128*L]]) {
                window(s,y+.66,w,1.77,3,i+1);
                if (i===0 || i===6) continue;
                box(mb,s,y+.04,w+.45,.19,1.07,shade);
                box(mb,s,y+.226,w+.45,.81,1.07,colour,.94);
                for (const side of [-1,1]) box(detail,s+side*(w/2+.16),y+.226,.13,.81,.94,colour);
                box(detail,s,y+1.035,w+.5,.06,1.12,iron,.91);
            }
        }
        box(mb,L/2,3.18,L-.12,.98,.21,shade);
        for (let j=0;j<6;j++) window((j+.5)*L/6,.31,L/6-.23,2.79,3,j);
        return true;
    }
    const wingD=id==='w246126050';
    // The short end returns and shared party walls are plain render.
    const shared=wingD ? k===10 : !corner && k===12;
    if (shared || L<3.4) return true;
    const street=corner && k===20;
    const end=wingD ? k===5 : k===8 && !corner;
    const bays=end ? 1 : Math.max(1,Math.round(L/(street?3.65:3.92)));
    const pitch=L/bays, sill=corner?y0:.18;
    const floors=corner?8:9, step=(h-sill)/floors;
    for (let i=0;i<floors;i++) {
        const y=sill+i*step;
        for (let j=0;j<bays;j++) {
            const t=i*3+j+k, s=(j+.5)*pitch;
            const gallery=end || (corner && k!==20) || (street && (j===0 || j===4 || j===7) && i>=3);
            if (gallery) {
                const wide=end ? pitch*.64 : pitch-.18;
                const mid=end ? s-pitch*.06 : s;
                box(mb,mid,y+.1,wide,step-.12,.40,bright);
                window(mid,y+.91,wide-.22,step-1.21,Math.max(3,Math.round(wide/.89)),t,.4);
                if (end && pitch>8.5) window(pitch*.88,y+1.07,1.2,1.29,2,t+1);
            } else {
                const wide=Math.min(pitch-.45,j%3===1?1.34:2.23);
                window(s,y+1.04,wide,1.39,wide>2?3:2,t);
                if (i>0 && t%5===0 && pitch>3.3) {
                    box(detail,s-.33,y+.35,.78,.47,.34,concrete);
                    panel(detail,s-.46,y+.43,.32,.30,.36,iron);
                }
            }
        }
    }
    box(mb,L/2,h-.19,L,.19,.135,shade);
    return true;
}
