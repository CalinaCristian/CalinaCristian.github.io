// Popa Soare 10. The two outlines meet at a party line, not a valley.
// Both collision records query the same hip. Split its triangles at that
// line so each cell owns exactly its own part of the roof.
import { makeRoofProfile, roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { rgb, shadeRgb } from './geobuild.js';
import { signedArea, TILE, TILE_GRID } from './world-shared.js';

const halves = {
    w187032283:[[376.13,-455.33],[372.49,-442.04],[362.23,-444.42],[363.74,-451.03],[371.23,-456.84]],
    w187032281:[[376.13,-455.33],[381.56,-454.33],[380.43,-440.13],[372.49,-442.04]],
};

function portion(faces,west,east) {
    const result=[];
    const side=([x,,z])=>(x-west[0])*(east[1]-west[1])-(z-west[1])*(east[0]-west[0]);
    for (const face of faces) {
        const cut=[];
        for (let i=0;i<3;i++) {
            const a=face[i], b=face[(i+1)%3], u=side(a), v=side(b);
            if (u>=0) cut.push(a);
            if (u*v<0) cut.push(a.map((x,j)=>x+(b[j]-x)*u/(u-v)));
        }
        for (let j=1;j+1<cut.length;j++) result.push([cut[0],cut[j],cut[j+1]]);
    }
    return result;
}

export function popaSoareRoof(records) {
    const [west,east]=Object.keys(halves).map(id=>records.find(b=>b.sourceId===id));
    for (const b of [west,east]) {
        if (!b || b.skip || b.minH || b.h!==6 || !b.reviewedHeight || !b.reviewedNoShopfront ||
            b.flags&1 || b.holes?.length || b.assembly || b.sourceSurface || b.assemblySurface ||
            b.passages?.length || b.passageSolids || b.canopy || b.overlapCut || b.sourceColour ||
            b.sourceRoofColour || b.roofProfile?.shape!=='hipped' || b.roofProfile.eavesM!==4.3 ||
            b.roofProfile.raw?.['roof:shape'] || b.roofProfile.originalOSM?.['roof:shape']) return null;
        const ref=halves[b.sourceId];
        if (b.ring.length!==ref.length || b.ring.some(([x,z],i)=>Math.hypot(x-ref[i][0],z-ref[i][1])>.08)) return null;
    }
    const w=west.ring, e=east.ring;
    if ([0,1].some(i=>w[i].some((v,j)=>v!==e[3*i][j]))) return null;
    const ring = [...w.slice(1),...e.slice(0,3)];
    const p=makeRoofProfile({ring,height:6,heightIsTotal:true,shape:'hipped'});
    const roof=roofMesh(ring,[],{...p,totalM:6,eavesM:4.3,riseM:1.7},triangulate);
    if (roof.walls.length || !roof.faces.length) return null;
    return new Map([
        [west,{...roof,faces:portion(roof.faces,w[1],w[0])}],
        [east,{...roof,faces:portion(roof.faces,w[0],w[1])}],
    ]);
}

export function emitPopaSoare(b,mb,detail,wall) {
    const west=b.sourceId==='w187032283', sign=Math.sign(signedArea(b.ring));
    const stone=rgb('#c6bfae'), trim=rgb('#e1dfd3'), sash=rgb('#644336'), pane=rgb('#374047');
    const attic=rgb('#adb2b2'), iron=rgb('#3a3832'), shadow=shadeRgb(wall,.65);
    for(const [i,[x,z]] of b.ring.entries()) {
        if(i===(west ? 0 : 3)) continue;
        const [u,v]=b.ring[(i+1)%b.ring.length], len=Math.hypot(u-x,v-z);
        const dx=(u-x)/len, dz=(v-z)/len, nx=sign*dz,nz=-sign*dx,angle=Math.atan2(-dz,dx);
        const point=(t,h,d)=>[x+t*dx+nx*d,h,z+t*dz+nz*d];
        const box=(t,y,depth,width,h,d,c)=>detail.box(...point(t,y,depth),width,h,d,angle,c);
        const band=(lo,hi,c,tile=TILE.plain,repeats=1)=>{
            const [cols,rows]=TILE_GRID[tile];
            mb.wall(x,z,u,v,lo,hi,nx,nz,c,0,repeats/cols,0,1/rows,tile);
        };
        const central=west && i===4, front=central || (west ? i===3 : i===0);
        band(0,.76,shadow);
        if (front) band(.76,3.33,wall);
        else band(.76,3.33,wall,TILE.eclectic,Math.round(len/3.45));
        band(3.33,4.3,attic);
        box(len/2,3.23,.064,len,.13,.15,trim);
        box(len/2,4.19,.083,len,.11,.19,stone);
        if(!front) continue;
        box(len/2,.72,.048,len,.09,.11,stone);
        if (central) {
            const m=len/2;
            for (const j of [-1,1]) {
                box(m+j*.99,.76,.105,.27,2.41,.23,trim);
                box(m+j*.99,3.01,.14,.39,.18,.32,stone);
            }
            box(m,.42,.03,1.52,2.52,.08,sash);
            for(const j of [-1,1]) box(m+j*.34,1.39,.08,.56,1.4,.044,pane);
            for(let j=0;j<3;j++) box(m,j*.14,.45-j*.14,1.9,.14,.91-j*.28,stone);
            // Semi-circular attic light, with a separate stone surround.
            for (let j=0;j<12;j++) {
                const arc=(k,r)=>point(m+Math.cos(k*Math.PI/12)*r,3.44+Math.sin(k*Math.PI/12)*r,.045);
                detail.face3(point(m,3.44,.045),arc(j,.52),arc(j+1,.52),pane,[nx,0,nz]);
                detail.face4(arc(j,.52),arc(j,.61),arc(j+1,.61),arc(j+1,.52),trim,[nx,0,nz]);
            }
            box(m,3.4,.06,1.28,.065,.12,trim);
            box(m,3.45,.054,.05,.54,.045,sash);
        } else {
            for (const t of [len*.28,len*.72]) {
                box(t,1.04,.04,1.2,1.97,.09,trim);
                box(t,1.13,.1,1.03,1.78,.06,sash);
                box(t,1.2,.136,.91,1.64,.038,pane);
                box(t,2.26,.17,.95,.06,.04,sash);
                box(t,1.02,.15,1.27,.095,.32,stone);
                if(!west) {
                    for(let k=-3;k<=3;k++) box(t+.134*k,1.15,.19,.02,1.74,.025,iron);
                    for(let k=0;k<4;k++) box(t,1.29+k*.45,.19,1,.02,.023,iron);
                }
            }
        }
    }
}
