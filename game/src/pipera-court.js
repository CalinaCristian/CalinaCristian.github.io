// The source images and limits of each observation are in research/pipera-court.md.
import { rgb, shadeRgb } from './geobuild.js';

export const PIPERA_COURT = {
    w324877677: { h:10.6, levels:2, sourceType:'plan', style:'interwar', unmeasuredRoof:true,
        roofShape:'hipped', riseM:3.4, roofColour:'#a85d43', roofShapeSource:'aerial image review',
        note:'Dimitrie Pompeiu 2E, existing P+1 building on sheet U.04.00. Red hip between the towers and the two halls.' },
    w547396750: { h:8.1, levels:2, style:'house', unmeasuredRoof:true,
        roofShape:'hipped', riseM:1.9, roofColour:'#a34e42', roofShapeSource:'aerial image review',
        shopFaceAt:[44.479123,26.096199],
        note:'West of the car wash. A pale two-level side and a lower extension beneath a red roof. Limit the food shop to the boulevard.' },
    w547396719: { h:4.4, levels:1, style:'plain', roof:'flat', unmeasuredRoof:true, shopfront:false,
        roofColour:'#d2d2cb', note:'Two vehicle bays on the eastern face and a service window on the return. OSM car wash node 2190051481.' },
    w547396740: { h:5.65, levels:1, style:'house', unmeasuredRoof:true, roofColour:'#ac4f43',
        roofShape:'gabled', riseM:2.5,
        note:'Yard east of Lăculeț. A low buff wall under a red gable with a small triangular dormer on the north slope.' },
    w547396765: { roofShape:'hipped', riseM:2.3, unmeasuredRoof:true, sourceType:'oblique',
        roofColour:'#645851', note:'Lăculeț court. The aerial shows several joined dark hips. The existing height is unverified.' },
};

// The east openings end at a recessed back wall. Collision stays on the
// source perimeter. Use the existing solid/detail batches throughout.
export function emitPiperaCourt(solid, detail, id, {ax,az,bx,bz,L,nx,nz,y0,h}, wall) {
    const wash = id==='w547396719' && Math.abs(h-4.4)<.01 &&
        (Math.abs(L-8.98)<.06 || Math.abs(L-6.31)<.06);
    const house = id==='w547396750' && nx>.99 && Math.abs(h-6.2)<.01 && Math.abs(L-20.33)<.06;
    const dormer = id==='w547396740' && nz<-.99 && Math.abs(h-3.15)<.01 && Math.abs(L-19.27)<.06;
    if ((!wash && !house && !dormer) || y0>.19) return false;
    const [x,z] = (bx-ax)*nz-(bz-az)*nx>0 ? [ax,az] : [bx,bz];
    const at = (u,y,d) => [x+nz*u+nx*d,y,z-nx*u+nz*d];
    function band(from,to,lo,hi,d,col,mb=solid) {
        const [x1,,z1]=at(from,0,d), [x2,,z2]=at(to,0,d);
        mb.wall(x1,z1,x2,z2,lo,hi,nx,nz,col);
    }
    function bar(u,w,y,H,d,depth,col) {
        const [cx,,cz]=at(u,0,d);
        detail.box(cx,y,cz,depth,H,w,Math.atan2(nz,-nx),col);
    }
    const rim = rgb('#4a4542'), trim=rgb('#ebe7da'), glass=rgb('#36444b');
    if (wash) {
        const door = nx>.99, seam=shadeRgb(wall,.81);
        const top=3.34;
        band(0,L,door?top:y0,h,0,wall);
        for (let u=.08;u<L;u+=.235)
            band(u-.023,u+.023,door?top:y0,h,.011,seam,detail);
        bar(L/2,L,h-.08,.075,.012,.08,trim);
        if (door) {
            const half=L/2, jamb=.32, shade=rgb('#393c43');
            for (const u of [0,half,L]) band(Math.max(0,u-jamb),Math.min(L,u+jamb),y0,top,0,wall);
            for (const u of [half/2,half*1.5]) {
                const a=u-half/2+jamb, b=u+half/2-jamb;
                band(a,b,0,top,-.83,shade);
                for (const pos of [a,b]) {
                    const sign=pos===a ? 1 : -1;
                    solid.face4(at(pos,0,0),at(pos,top,0),at(pos,top,-.83),at(pos,0,-.83),seam,
                        [sign*nz,0,-sign*nx]);
                    bar(pos,.073,.03,top-.03,.017,.062,rim);
                }
                for (const y of [0,top]) solid.face4(at(a,y,0),at(b,y,0),at(b,y,-.83),at(a,y,-.83),
                    y?rim:rgb('#77746b'),[0,y?-1:1,0]);
                for (const y of [.65,2.47]) bar(u,b-a,y,.07,-.79,.065,rim);
                bar(b-.26,.09,.06,3.25,-.74,.09,seam);
                bar(b-.42,.21,1.42,.27,-.7,.05,seam);
                bar(u,1.34,3.17,.058,-.45,.13,trim);
                bar(a+.37,.24,.37,1.9,-.69,.17,rgb('#2b5680'));
                bar(a+.37,.14,1.93,.22,-.59,.04,trim);
                bar(u,b-a,top-.08,.08,.03,.09,rim);
            }
            bar(L-.58,1.1,3.55,.54,.045,.068,rgb('#216092'));
        } else if (nz<-.99) {
            band(.74,2.49,1.15,2.28,.036,rim);
            band(.81,2.42,1.22,2.21,.052,glass,detail);
            for (const u of [1.34,1.88]) bar(u,.04,1.18,1.06,.067,.04,trim);
            bar(1.61,1.76,1.61,.05,.071,.039,trim);
            bar(1.61,2.15,2.41,.079,.36,.79,seam);
        }
        return true;
    }
    band(0,L,y0,h,0,wall);
    band(0,L,y0,.42,.014,shadeRgb(wall,.66));
    band(0,L,h-.15,h,.014,rim);
    if (house) {
        // The upper side wall above the fence has no visible openings.
        band(0,L,3.06,3.24,.023,trim);
        bar(L/2,L,3.24,.16,.084,.23,rim);
        for (const u of [L*.33,L*.53,L*.73]) {
            band(u-.84,u+.84,1.2,2.55,.038,glass);
            bar(u,.056,1.2,1.35,.057,.048,trim);
            bar(u,1.73,1.17,.089,.055,.135,trim);
        }
        return true;
    }
    // Shaded north elevation beneath the small cross-gable.
    for (const u of [L*.15,L*.62,L*.85]) {
        band(u-.83,u+.83,.58,2.36,.023,rim);
        band(u-.76,u+.76,.69,2.28,.048,glass,detail);
        bar(u,.071,.67,1.63,.059,.034,trim);
        bar(u,1.77,.54,.11,.052,.17,trim);
    }
    const mid=L*.41, left=mid-1.42, right=mid+1.42;
    band(mid-.63,mid+.63,y0,2.46,.026,rim);
    band(mid-.55,mid+.55,y0,2.38,.049,rgb('#793a32'),detail);
    band(mid-.44,mid+.44,1.32,2.25,.069,glass,detail);
    bar(mid+.4,.13,1.02,.057,.086,.066,trim);
    const peak=at(mid,h+2.36,.045), end=at(mid,h+2.36,-3.82);
    const red=rgb('#964439');
    solid.face3(at(left,h,.045),at(right,h,.045),peak,rim,[nx,0,nz]);
    for (const u of [left,right])
        solid.face4(at(u,h-.04,.07),peak,end,at(u,h-.04,-3.82),red,[0,1,0]);
    band(mid-.42,mid+.42,h+.11,h+1.13,.056,glass,detail);
    bar(mid,.047,h+.11,1.02,.065,.029,trim);
    return true;
}
