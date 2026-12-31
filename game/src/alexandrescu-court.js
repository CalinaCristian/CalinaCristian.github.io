// The two surviving courtyard fronts at Grigore Alexandrescu and
// the clinic east of the site on Iancu de Hunedoara.
// The source photographs and the limits of the estimates are in
// research/alexandrescu-court.md. Distances are local to each OSM wall.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

export function emitAlexandrescu(mb, detail, b, f, wall, sign) {
    const pathology = b.sourceId === 'w559463175', clinic = b.sourceId === 'w372247951', p = b.roofProfile;
    const {ax,az,bx,bz,nx,nz,L,h,y0} = f;
    if (!p || b.sourceColour || b.minH > 0 || b.overlapCut || Math.abs(p.eavesM-h) > .01 || y0 > .3) return false;
    if (clinic) {
        if (b.ring.length !== 6 || b.levels !== 3 || Math.abs(h-11.6) > .01 ||
            p.shape !== 'flat' || !b.reviewedNoShopfront) return false;
    } else if (b.levels !== 1 || Math.abs(h-3.2) > .01) return false;
    else if (pathology) {
        // Only draw the brick arch when this really is the gable end.
        if (b.ring.length !== 4 || p.shape !== 'gabled' || p.riseM < 1.99 ||
            nz > -.98 || Math.abs(L-14.19) > .06 || Math.abs(p.axis[0]*nx+p.axis[1]*nz) > .01) return false;
    } else if (b.sourceId !== 'w305136042' || b.ring.length !== 12 ||
        p.shape !== 'hipped' || Math.abs(nz) < .98 || L < 3.9) return false;

    const ux=(bx-ax)/L, uz=(bz-az)/L, yaw=Math.atan2(ux,uz), mid=L/2;
    const panel=(x,y,w,r,col,d=0,tile=-1)=>mb.wall(
        ax+(x-w/2)*ux+d*nx,az+(x-w/2)*uz+d*nz,
        ax+(x+w/2)*ux+d*nx,az+(x+w/2)*uz+d*nz,y,y+r,nx,nz,col,
        .025,tile===TILE.glass ? .225 : w/12,.06,tile===TILE.glass ? .44 : r/9,tile);
    const box=(x,y,w,r,d,col,z=d*.49,m=detail)=>
        m.box(ax+x*ux+z*nx,y,az+x*uz+z*nz,d,r,w,yaw,col);
    function arch(x,y,r,t,col,n) {
        const arc=(a,r)=>{
            const s=x+Math.cos(a)*r;
            return [ax+s*ux+.034*nx,y+Math.sin(a)*r,az+s*uz+.034*nz];
        };
        for(let i=0;i<n;i++) {
            const a=Math.PI*i/n, c=Math.PI*(i+1)/n;
            mb.face4(arc(a,r),arc(c,r),arc(c,r-t),arc(a,r-t),col,[nx,0,nz]);
        }
    }
    const pale=rgb('#e3dfd4'), glass=rgb('#38454b'), shade=shadeRgb(wall,.71);
    const brick=rgb(pathology ? '#96463c' : '#633730');
    // Keep the small clinical plates clear of the transom and brick arches.
    function plaque(x,y,w,bg) {
        box(x,y-.18,w+.06,.36,.076,rgb(bg),.037,mb);
        sign?.(ax+x*ux+.088*nx,az+x*uz+.088*nz,y,w,.31,bg);
    }
    if (clinic) {
        const iron=rgb('#303239'), trim=rgb('#eee6db'), top=rgb('#444450');
        panel(mid,y0,L,1.32-y0,rgb('#646972'));
        panel(mid,1.32,L,h-2.17,wall,0,TILE.plain+6*16);
        panel(mid,h-.85,L,.85,top);
        for(const y of [7.71,9.66])box(mid,y,L,.115,.15,trim);
        function opening(x,base,w,r) {
            panel(x,base,w,r,trim,.021);
            for (const side of [-1,1])panel(x+side*w*.234,base+.07,w*.443,r-.14,glass,.042,TILE.glass);
            for(const y of [base-.09,base+r])box(x,y,w+.25,.095,.15,trim);
        }
        const north=nz<-.98, west=nx<-.98;
        // The north bay at the west gate has a projecting balcony.
        // Its neighbour has a shallow rail across a tall opening.
        if (north || west || L>4) {
            const count=north ? 2 : west ? 5 : Math.max(1,Math.round(L/4.2));
            for(let i=0;i<count;i++) {
                const x=(i+.5)*L/count;
                const door=west && i===1;
                opening(x,door ? .3 : .98,north ? 2.17 : 1.53,door ? 3.03 : 2.35);
                opening(x,north ? 4.02 : 4.56,north ? 1.88 : 1.43,north ? 2.54 : 1.98);
                opening(x,7.87,1.65,1.56);
                if (!north) continue;
                const depth=i===1 ? .92 : .2, width=i===1 ? 3.61 : 2.06;
                if(i===1)box(x,3.79,width,.25,1,wall,.491,mb);
                for(const y of [4.07,4.9])box(x,y,width,.053,.047,iron,depth,mb);
                for(let j=0;j<=14;j++)box(x+width*(j/14-.5),4.03,.029,.89,.029,iron,depth);
                for(const side of [-1,1])box(x+width*.5*side,4.9,.05,.05,depth,iron,depth/2);
            }
        }
        if(north)plaque(mid,2.38,2.19,'#ab9274');
        return true;
    }
    panel(mid,y0,L,.5-y0,shade);
    panel(mid,.5,L,h-.5,wall,0,TILE.plain+6*16);
    box(mid,h-.14,L,.14,.14,brick);
    function window(x,w,top) {
        panel(x,1,w,top-1,pale,.02);
        panel(x,1.06,w-.13,top-1.5,glass,.037,TILE.glass);
        panel(x,top-.38,w-.13,.32,glass,.037,TILE.glass);
        box(x,.94,w+.16,.08,.15,pale);
    }
    if (!pathology) {
        // Four arches across the south projection and three in the
        // recessed strip on the north. Keep the narrow returns solid.
        const count=L>12 ? 4 : L>8 ? 3 : L>5 ? 2 : 1;
        if (nz < -.98 && count === 3) plaque(L/3,1.83,1.06,'#31665d');
        for(let i=0;i<count;i++) {
            const x=L*(i+.5)/count;
            arch(x,2.18,.79,.115,brick,12);
            for (const s of [-1,1])panel(x+s*.734,1,.112,1.18,brick,.032);
            window(x,1.24,2.17);
            box(x,1,.044,1.15,.047,pale);
        }
        return true;
    }
    arch(mid,h,1.75,.37,brick,24);
    plaque(mid-1.94,2,1.66,'#428879');
    for(const side of [-1,1]) {
        for(const [offset,top] of [[4.09,h+.73],[mid-.37,h]]) {
            const x=mid+side*offset;
            panel(x,.5,.49,top-.5,brick,.023);
            for(let y=.65;y+.142<top;y+=.32)panel(x,y,.72,.14,brick,.027);
        }
        window(mid+side*5.44,1.05,2.71);
        panel(mid+side*(mid+.95)/2,1,mid-.95,.105,brick,.03);
        const unit=mid+(side<0 ? -1.91 : 4.63);
        box(unit,2.42,.79,.49,.35,pale,.23);
        box(unit-.08,2.49,.34,.34,.028,glass,.411);
    }
    // Narrow transom above the teal double doors and a stepped plinth.
    panel(mid,.5,1.71,2.33,pale,.021);
    panel(mid,2.33,1.54,.41,glass,.042,TILE.glass);
    for(const s of [-1,1])panel(mid+s*.394,.5,.77,1.75,rgb('#70a098'),.045);
    box(mid,.5,.024,1.73,.022,glass,.052);
    box(mid+.10,1.31,.04,.16,.07,glass,.078);
    for(let i=0;i<3;i++)box(mid,.105+i*.132,3.28-.31*i,.132,.85-i*.23,shade,undefined,mb);
    return true;
}
