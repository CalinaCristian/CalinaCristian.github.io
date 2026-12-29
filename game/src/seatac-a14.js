// SEA, Gate A14. Two adjoining mapped volumes with stepped glazing on
// the apron side. See research/seattle-individual-heights.md and
// research/wall-survey-seattle-a14.json. Each wall stays in its cell.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const fascia = rgb('#d8e3e6'), steel = rgb('#9caeb2'), grout = rgb('#697375');
const panes = ['#35464d','#415458','#465960','#374e55'].map(c => rgb(c));

export function emitA14Wall(solid, trim, id, {ax,az,bx,bz,L,nx,nz,y0,h}, colour) {
    const low = id === 'w1167133008';
    if ((!low && id !== 'w1167133007') || Math.abs(h-(low ? 4.7 : 8.1)) > .06 || y0 > .2) return false;
    const east = nx > .99, end = Math.abs(nz) > .99;
    const yaw = Math.atan2(nz,-nx);
    function point(u,d) {
        return [ax+(bx-ax)*u/L+nx*d, az+(bz-az)*u/L+nz*d];
    }
    function box(u,y,w,height,depth,tint) {
        const [x,z] = point(u,depth*.46);
        trim.box(x,y,z,depth,height,w,yaw,tint);
    }
    function band(lo,hi,tint,finish = 0) {
        solid.wall(ax,az,bx,bz,lo,hi,nx,nz,tint,0,L/3.2,0,(hi-lo)/3.2,TILE.plain+16*finish);
    }
    // The blank blockwork end of the low wing and the rear returns.
    if (!east && !(end && !low)) {
        band(y0,h,colour,low ? 7 : 0);
        if (end && low) {
            for (let y=.47;y<h-.3;y+=.27) box(L/2,y,L,.016,.02,grout);
            box(L/2,h-.32,L+.09,.32,.24,fascia);
        }
        return true;
    }
    // On the east side of the taller wing, the southern span behind
    // the extension is visible only above its roof.
    const adjoining = east && !low && L>12;
    const start = adjoining ? 4.7 : 1.02;
    const finish = h-.39;
    band(y0,start,low ? colour : shadeRgb(colour,.68),low ? 7 : 0);
    band(finish,h,fascia);
    const n = Math.max(1,Math.round(L/1.96));
    for (let i=0;i<n;i++) {
        const u=L*i/n,v=L*(i+1)/n,[x,z]=point(u,0),[a,b]=point(v,0);
        solid.wall(x,z,a,b,start,finish,nx,nz,panes[(n+i*3)%4]);
        box(u+.045,start,.09,finish-start,.115,colour);
    }
    box(L-.045,start,.09,finish-start,.115,colour);
    box(L/2,start,L,.1,.115,steel);
    box(L/2,finish,L+.07,.39,.26,fascia);
    if (!adjoining) {
        box(L/2,2.42,L,.074,.088,steel);
        if (!low) box(L/2,4.35,L+.08,.35,.24,fascia);
    }
    if (!low) {
        box(L/2,5.08,L,.07,.096,steel);
        box(L/2,6.42,L,.036,.096,steel);
        if (east) for (let i=1;i<n;i+=3) box(L*i/n,start,.19,finish-start,.205,fascia);
    }
    return true;
}
