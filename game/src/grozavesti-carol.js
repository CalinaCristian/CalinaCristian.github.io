// Technical sheet, site photo, packed ring checks and uncertainties in
// research/grozavesti-carol.md. All the new meshes are static.
import { matchesCarolMain } from './building-review-grozavesti.js';
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const pavilion='w458458371', shed='w458458373', hall='w312139189';
const profiles={
    [pavilion]:[6.75,3.8,'hipped',[[112.137,7.9904],[110.5872,19.3592],[122.97,21.1706],[123.892,13.9915],[124.6629,9.6907]]],
    [shed]:[5.35,3.7,'gabled',[[147.8629,17.0588],[123.892,13.9915],[122.97,21.1706],[146.9489,24.2268]]],
    [hall]:[7.55,4.9,'hipped',[[136.4338,-27.1162],[134.415,-5.3899],[151.5745,-3.8007],[153.5933,-25.527]]]
};
const chalk=rgb('#eee8da'), red=rgb('#803c36'), metal=rgb('#747779'), slate=rgb('#434951'),
    wire=rgb('#a79b5f'), white=rgb('#e0e2e2'), buff=rgb('#cebd71'), window=rgb('#384d56');
function valid(b) {
    if (!b?.reviewedHeight || b.skip || b.minH || b.assembly || b.holes?.length || b.passages?.length ||
        b.sourceColour || b.sourceRoofColour || b.overlapCut || b.sourceSurface) return false;
    const p=b.roofProfile;
    if (!p || b.h!==p.totalM) return false;
    if (matchesCarolMain(b)) return b.levels===2 && b.h===14.95 && p.eavesM===9.55 && p.shape==='mansard';
    const q=profiles[b.sourceId];
    return !!q && b.levels===1 && b.h===q[0] && p.eavesM===q[1] && p.shape===q[2] &&
        b.ring.length===q[3].length && b.ring.every(([x,z],i)=>Math.hypot(x-q[3][i][0],z-q[3][i][1])<.001);
}

// Existing mesh geometry and colours for hidden walls stay unchanged.
export function carolSide(b,k,mb,detail,face,wall,facade) {
    const main=b.sourceId==='w80036986';
    if (!(main && k===6 || b.sourceId===pavilion && (k===0||k===4) || b.sourceId===shed && k===0) ||
        !valid(b)) return false;
    const {ax,az,bx,bz,nx,nz,L,h,y0}=face;
    if (Math.abs(y0-.18)>.001 || h!==b.roofProfile.eavesM) return false;
    const {panel,box}=facade(mb,detail,b,k,face);
    mb.wall(ax,az,bx,bz,y0,h,nx,nz,wall,0,L/5,0,(h-y0)/5,TILE.plain+16*6);
    const sash=(s,y,t,w)=>{
        panel(s-w-.09,s+w+.09,y-.09,t+.09,.044,chalk);
        panel(s-w,s+w,y,t,.071,window);
        panel(s-w,s+w,t-.45,t-.38,.104,white);
        panel(s-.039,s+.039,y,t-.45,.104,white);
    };
    if (main) {
        box(0,L,.17,.94,.085,metal,mb);
        box(0,L,4.21,4.48,.21,chalk,mb);
        box(0,L,h-.34,h,.23,chalk,mb);
        for(const s of [3.3,6.5,9.7]) sash(s,1.23,3.74,.72);
        for(const s of [.54,L-.55]) box(s-.051,s+.051,.4,h,.22,red);
    } else if (b.sourceId===pavilion) {
        box(0,L,h-.15,h,.21,red,mb);
        for (const s of [.48,L-.5]) box(s-.042,s+.042,.25,h-.15,.17,red);
        if(k===0) {
            sash(2.39,1.06,2.96,.72);
            sash(L-2.39,1.06,2.96,.72);
            panel(L*.5-.13,L*.5+.13,3.15,3.4,.09,slate);
        } else {
            sash(L-1.94,1.07,2.95,.49);
            box(L-3.77,L-2.91,2.69,3.31,.36,metal);
            panel(L-3.72,L-2.97,2.75,3.25,.377,chalk);
            panel(L-3.56,L-3.16,2.81,3.19,.39,slate);
            sash(L-5.72,.32,2.94,.63);
        }
    } else {
        // Dark infill beyond the canopy. Neither the backing nor its
        // attachment can be determined, so no entry in WALL_TONES.
        const s=L-9.4, infill=rgb('#402b3e');
        panel(s-2.95,s+2.95,.21,2.55,.039,slate);
        for (const m of [s-1.46,s+1.46]) {
            panel(m-1.39,m+1.39,.78,2.48,.068,infill);
            panel(m-1.39,m+1.39,.73,.78,.068,metal);
        }
        box(0,L,h-.14,h,.18,shadeRgb(red,.68),mb);
    }
    return true;
}

// The two groups of rooflights sit on the actual street slope. The
// inward offsets stop short of the change in pitch at the north end.
export function carolLights(b,mb,roof) {
    if (b.sourceId!=='w80036986' || !valid(b) || !roof?.heightAt) return false;
    const [x,z]=b.ring[7],[endX,endZ]=b.ring[0],L=Math.hypot(endX-x,endZ-z);
    const ux=(endX-x)/L,uz=(endZ-z)/L;
    function at(s,v,lift) {
        const X=x+s*ux-v*uz,Z=z+s*uz+v*ux;
        return [X,roof.heightAt(X,Z)+lift,Z];
    }
    function quad(s,w,lo,hi,y,col) {
        mb.face4(at(s-w,lo,y),at(s+w,lo,y),at(s+w,hi,y),at(s-w,hi,y),col,[0,1,0]);
    }
    const flashing=rgb('#302d30'),glass=rgb('#88a2ad');
    for (const u of [8.62,11.2,13.78]) for (const s of [u,L-u]) {
        quad(s,.98,.5,1.41,.04,flashing);
        quad(s-.453,.404,.58,1.33,.075,glass);
        quad(s+.453,.404,.58,1.33,.075,glass);
    }
    return true;
}

// Preserve open walking space between the posts, under both canopy runs
// and between the opened leaves. No solid wall ever spans the driveway.
export function carolCourt(records,data,cellOf,collision,propColl,obbPoly,onRibbon) {
    const pick=id=>records[data.buildingIds.indexOf(id)];
    if (!data?.buildingIds || ![shed,hall,pavilion,'w80036986'].every(id=>{
        const b=pick(id);
        return b?.sourceId===id && valid(b);
    })) return 0;
    const [[ex,ez],[x,z]]=pick(shed).ring;
    const L=Math.hypot(ex-x,ez-z), ux=(ex-x)/L,uz=(ez-z)/L,angle=Math.atan2(-uz,ux);
    const at=(u,v)=>[x+ux*u+uz*v,z+uz*u-ux*v];
    const mb=cellOf(...at(6,9)).solid,first=mb.ic;
    function slab(u,v,w,d,y,t,col,kind) {
        const [x,z]=at(u,v);
        mb.box(x,y,z,w,t-y,d,angle,col);
        if (!kind) return;
        const b={x,z,hw:w/2,hd:d/2,angle,r:Math.hypot(w,d)/2,h:t,estimated:true};
        b.poly=obbPoly(b);
        if (kind==='canopy') collision.push({...b,minH:y,holes:[],canopy:true});
        else propColl.push({...b,kind,h:kind==='gate-leaf'?2.035:t,prop:true});
    }
    // The sheet puts the pergola at 2.65 m. See the roof joints at
    // (230,271) in the Wayback 64001 tile pair for the transverse arm.
    slab(11.24,1.54,22.48,3.08,2.44,2.65,metal,'canopy');
    slab(6.48,10.68,2.74,15.2,2.44,2.65,metal,'canopy');
    for(const v of [.15,2.93]) {
        slab(11.24,v<1?0:3.08,22.45,.035,2.455,2.56,white);
        for(const u of [.22,4.25,8.53,13.14,17.69,22.26])
            slab(u,v,.105,.105,0,2.44,metal,'canopy-support');
    }
    for(const u of [5.23,7.73]) {
        slab(u<6?5.11:7.85,10.68,.035,15.17,2.455,2.56,white);
        for(const v of [3.26,8.17,13.08,18.05])
            slab(u,v,.105,.105,0,2.44,metal,'canopy-support');
    }
    // Two yellow gates in the January view. Hold the leaves against
    // the sides of the drive in game so players retain access.
    if ([-17.36,-15.13].every(u=>[4.31,8.76].every(v=>!onRibbon?.(...at(u,v))))) {
        for(const v of [4.31,8.76]) {
            slab(-17.36,v,.29,.29,0,2.04,metal,'gate-post');
            slab(-16.17,v,2.1,.07,.08,.84,buff,'gate-leaf');
            for (const y of [.84,1.99]) slab(-16.17,v,2.1,.065,y,y+.045,wire);
            for (let i=0;i<9;i++) slab(-17.195+i*.256,v,.024,.028,.88,1.99,wire);
        }
    }
    return (mb.ic-first)/3;
}
