// HCGMB 304/2025 and exterior references in research/floreasca-hospital.md.
// One set of records for both district packs. Do not touch the mapped
// height of the C5 ambulance entrance or the C2/C3 ward behind it.
import { roofMesh } from './building-roofs.js';
import { rgb } from './geobuild.js';
import { triangulate } from './triangulate.js';

const north = { sourceType: 'plan', h: 18.5, levels: 5, style: 'interwar',
    roofColour: '#687360', riseM: 2.1, unmeasuredRoof: true, roofShapeSource: 'aerial image review' };
const campus = {
    w472154309: { ...north, roofShape: 'hipped',
        note: 'Spitalul Floreasca, Corp A. Rounded wing on Calea Floreasca, five above-ground storeys beneath a muted green hip.' },
    w472154336: { ...north, roofShape: 'gabled',
        note: 'Spitalul Floreasca, Corp A. East return with a pitched longitudinal roof. The street wall observation ends at the corner.' },
    w236118733: { sourceType: 'plan', h: 18.4, levels: 5, style: 'interwar', roofColour: '#375486',
        roofShape: 'round', riseM: 3.6, unmeasuredRoof: true, roofShapeSource: 'hospital exterior photograph',
        note: 'Spitalul Floreasca, Corp E. Four rows below the eaves and an upper tier beneath the blue barrel roof.' },
};
export const FLOREASCA_HOSPITAL = { 'bucharest-floreasca': campus, 'bucharest-romana': campus };

function fits(b) {
    if (b.sourceId !== 'w236118733' || !b.reviewedHeight || b.assembly || b.overlapCut ||
        b.minH || b.holes?.length || b.passages?.length || b.ring.length !== 17 ||
        b.roofProfile?.heightSource !== 'municipal plan floor count estimate' ||
        b.roofProfile.shape !== 'round' || b.h !== 18.4) return false;
    const [x,z] = b.ring[3], [u,v] = b.ring[4];
    return Math.abs(u-x-43.5) < .03 && Math.abs(v-z+1.13) < .03 &&
        Math.abs(b.ring[0][1]-z+30.11) < .04;
}

// Two of the shared round-roof mesh's sixteen slices at either end stay
// flat. Warp only the vertical coordinates, including the closing walls.
// The native heightAt query reads these very same triangles.
const profile = t => Math.max(0, 1 - ((t - .5) / .375) ** 2);
export function emergencyRoof(b) {
    if (!fits(b)) return null;
    const [x,z] = b.ring[3], [u,v] = b.ring[4], L = Math.hypot(u-x,v-z);
    // The reentrant west corner sits 28 mm beyond the south frontage.
    // Include the full projected ring so the flat strip reaches that corner.
    const axis = [(u-x)/L, (v-z)/L];
    const q = b.ring.map(([a,c]) => a*axis[0]+c*axis[1]);
    const low = Math.min(...q), high = Math.max(...q);
    const p = b.roofProfile;
    const mesh = roofMesh(b.ring, [], { ...p, axis, low, high }, triangulate);
    const t = a => (a[0]*axis[0]+a[2]*axis[1]-low)/(high-low);
    function bend(a) { a[1] = p.eavesM + p.riseM * profile(t(a)); }
    for (const face of mesh.faces) face.forEach(bend);
    const walls = [], wallNormals = [];
    for (const [i,face] of mesh.walls.entries()) {
        bend(face[2]); bend(face[3]);
        if (Math.max(face[2][1],face[3][1]) < p.eavesM+.00001) continue;
        walls.push(face);
        wallNormals.push(mesh.wallNormals[i]);
    }
    const colours = b.sourceRoofColour ? undefined : mesh.faces.map(face =>
        face.some(a => a[1] > p.eavesM+.001) ? rgb('#375486') : rgb('#8a8884'));
    return { ...mesh, walls, wallNormals, colours };
}

export function emitEmergencyWall(wall, detail, b, {ax,az,bx,bz,nx,nz,L,y0,h}, colour) {
    if (b.sourceColour) return false;
    const bay = b.sourceId === 'w236119091' && b.h === 10 && b.levels === 2 &&
        b.roofProfile?.shape === 'hipped' && b.ring.length === 7 && !b.assembly && !b.overlapCut &&
        !b.minH && !b.holes?.length && !b.passages?.length && Math.abs(h-7.914)<.01;
    if (!bay && (!fits(b) || Math.abs(h-14.8) > .01)) return false;
    const front = nz>.99 && (bay ? Math.abs(L-6.33)<.06 || Math.abs(L-5.59)<.06 : Math.abs(L-43.51)<.06);
    const west = nx<-.99 && Math.abs(L-(bay ? 43.23 : 12.95))<.06;
    if (!front && !west) return false;
    const [x,z] = (bx-ax)*nz-(bz-az)*nx>0 ? [ax,az] : [bx,bz];
    const at = (u,y,d) => [x+nz*u+nx*d,y,z-nx*u+nz*d];
    const reveal = rgb('#464745'), glass = rgb('#30434f'), aluminium = rgb('#cccac4');
    function pane(u,y,w,H,d,col,mb=detail) {
        const [a,,c]=at(u-w/2,0,d), [f,,g]=at(u+w/2,0,d);
        mb.wall(a,c,f,g,y,y+H,nx,nz,col);
    }
    function window(u,y,w) {
        pane(u,y,w,1.64,.021,reveal,wall);
        pane(u,y+.07,w-.13,1.5,.044,glass);
        pane(u,y+.07,.064,1.49,.062,aluminium);
        pane(u,y+1.12,w-.13,.057,.066,aluminium);
        pane(u,y-.056,w+.1,.093,.084,aluminium);
    }
    wall.wall(ax,az,bx,bz,y0,h,nx,nz,colour);
    pane(L/2,y0,L,.57,.012,rgb('#8e8e87'),wall);
    if (bay) {
        // Two separate OSM segments across the ambulance opening. The
        // mapped footprint stays solid, even behind the shaded entrance.
        pane(L/2,h-.12,L,.12,.02,reveal,wall);
        if (front) {
            pane(L/2,.18,L,4.3,.027,rgb('#282829'),wall);
            pane(L/2,4.48,L,1.08,.03,aluminium);
            pane(L/2,5.55,L,.1,.067,reveal);
            pane(L/2+(L>6?-.42:.42),6.16,2.14,.36,.042,glass);
            pane(L>6 ? L-.27 : .27,.18,.54,4.34,.078,colour);
        } else {
            for (const u of [2.8,6.8,18.8,22.8,30.8,34.8,39.9]) {
                pane(u,.98,1.59,1.95,.025,glass,wall);
                pane(u,1.05,.063,1.88,.046,aluminium);
                pane(u,4.92,u>39 ? 4.4 : 1.68,1.09,.03,reveal,wall);
                pane(u,4.88,u>39 ? 4.48 : 1.76,.097,.051,aluminium);
            }
            for (const u of [10.8,14.8,26.8]) {
                pane(u,.27,1.28,2.68,.025,glass,wall);
                pane(u,3.93,1.22,3.85,.025,glass,wall);
                pane(u,6.08,1.22,.1,.053,reveal);
            }
        }
        return true;
    }
    if (west) {
        for (let i=0;i<4;i++) for (let j=0;j<4;j++) window((j+.5)*L/4,1.12+i*3.58,1.69);
        return true;
    }
    // Central strip of glazing under the arch. Narrow windows flank it.
    const mid = L/2;
    pane(mid,9.1,6.9,8.03,.025,glass,wall);
    for (let j=-4;j<=4;j++) pane(mid+j*.84,9.1,.073,8.03,.067,aluminium);
    for (let j=0;j<=4;j++) pane(mid,9.15+j*1.96,6.9,.075,.073,aluminium);
    for (const side of [-1,1]) for (let j=0;j<4;j++) {
        const u=mid+side*(4.31+j*1.5);
        pane(u,15.28,1.45,1.02,.035,glass,wall);
        pane(u+.715,15.28,.057,1.03,.061,aluminium);
    }
    for (let row=0;row<4;row++) for (const sign of [-1,1]) {
        for (let i=0;i<5;i++) {
            const u=mid+sign*(5.1+i*3.18);
            if (row<2 && sign<0 && i>=1) continue;
            window(u,1.12+row*3.58,1.29);
        }
        if (row<2) window(mid+sign*1.62,1.12+row*3.58,1.32);
    }
    // Freestanding UPU-SMURD is the next OSM outline to the west.
    // The lower band here belongs to the setback emergency doors.
    pane(9.15,.77,12.6,5.62,.034,rgb('#868683'),wall);
    pane(9.15,.77,11.96,5.02,.068,glass,wall);
    for (let i=0; i<=7; i++) pane(3.2+i*1.7,.77,.12,5.02,.092,aluminium);
    pane(9.15,4.15,11.96,.12,.105,aluminium);
    const [sx,,sz] = at(9.15,0,.285);
    detail.box(sx,6.34,sz,.59,.39,13.16,Math.atan2(nz,-nx),colour);
    const blue = rgb(b.sourceRoofColour || '#264478');
    const edge = (i,d) => at(i*L/16,h+3.6*profile(i/16)-d,.08);
    for (let i=2;i<14;i++)
        wall.face4(edge(i,0),edge(i+1,0),edge(i+1,.32),edge(i,.32),blue,[nx,0,nz]);
    return true;
}
