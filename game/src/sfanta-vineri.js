// Sfânta Vineri Nouă, Titulescu. The two lanterns stand above the entrance,
// the main drum over the nave. See research/route-profiles.md for scale limits.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

export function emitVineri(b, mb, detail, plaster) {
    if (b.sourceId !== 'w77954940' || !b.reviewedHeight || b.h !== 42 || b.minH ||
        b.sourceColour || b.sourceRoofColour || b.assembly || b.overlapCut || b.passages?.length ||
        b.holes?.length || b.ring.length !== 8 || b.roofProfile?.eavesM !== 18) return null;
    const {ring} = b, [[ax,az],[bx,bz]] = ring;
    const w = Math.hypot(bx-ax,bz-az), ux=(bx-ax)/w, uz=(bz-az)/w;
    const cx=(ax+bx)/2, cz=(az+bz)/2;
    const local = (x,z) => [(x-cx)*ux+(z-cz)*uz,(z-cz)*ux-(x-cx)*uz];
    // Reject a renumbered or redrawn way before emitting any replacement geometry.
    const plan=[[-7.56,0],[7.56,0],[7.41,20.82],[6.43,26.75],[2.37,32.99],[-2.85,33.33],[-5.73,31.12],[-8.8,24.82]];
    if (ring.some(([x,z],i)=> {
        const [u,v]=local(x,z);
        return Math.hypot(u-plan[i][0],v-plan[i][1])>.09;
    })) return null;
    const pt=(u,y,v)=>[cx+ux*u-uz*v,y,cz+uz*u+ux*v];
    const brick=rgb('#985b48'), slate=rgb('#657678');
    const trim=rgb('#d4c6af'), shadow=rgb('#69594f'), glass=rgb('#393e40'), gold=rgb('#c89d50');
    const up=[0,1,0], eaves=18;
    function panel(a, b) {
        const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
        const nx=dz/length, nz=-dx/length, normal=[nx,0,nz], angle=Math.atan2(-dz,dx);
        const p=(s,y,d)=>[a[0]+dx*(.5+s/length)+nx*d,y,a[1]+dz*(.5+s/length)+nz*d];
        function box(s,y,d,width,h,depth,col,mesh=mb) {
            const [x,,z]=p(s,y,d);
            mesh.box(x,y,z,width,h,depth,angle,col);
        }
        function arch(s,y,d,width,top,col,mesh=mb) {
            const r=width/2, spring=top-r;
            mesh.face4(p(s-r,y,d),p(s+r,y,d),p(s+r,spring,d),p(s-r,spring,d),col,normal);
            const arc=t=>p(s+r*Math.cos(t),spring+r*Math.sin(t),d);
            const segments=width<1.25?4:width<2.5?6:10;
            for (let i=0;i<segments;i++) mesh.face3(p(s,spring,d),arc(i*Math.PI/segments),arc((i+1)*Math.PI/segments),col,normal);
        }
        return {length,box,arch,normal,p};
    }
    // One unbroken masonry shell on the original footprint, including the
    // asymmetric apse. The cornice and the flared window surrounds sit proud.
    const faces=[], colours=[], apex=pt(0,21.2,17);
    for (let i=0;i<ring.length;i++) {
        const a=ring[i], q=ring[(i+1)%ring.length], {length:L,box,arch,normal}=panel(a,q);
        const at=([x,z],y)=>[x,y,z];
        mb.face4(at(a,0),at(q,0),at(q,eaves),at(a,eaves),brick,normal,TILE.plain+16*8);
        faces.push([at(a,eaves),at(q,eaves),apex]);
        colours.push(slate);
        box(0,.12,0,L,1.32,.28,shadow);
        box(0,1.44,0,L,.25,.38,trim);
        box(0,17.42,0,L,.31,.34,shadow);
        box(0,17.74,0,L+.18,.26,.55,trim);
        if (i===0) continue;
        const bays = i===1 || i===7 ? 4 : 1;
        for(let j=0;j<bays;j++) {
            const s=L*((j+.5)/bays-.5), width=Math.min(4.45,L/bays-.8);
            arch(s,1.71,.07,width,15.7,trim);
            arch(s,1.74,.105,width-.34,15.46,shadeRgb(plaster,.82));
            if (j || bays===1) {
                arch(s,4.5,.15,width*.45,13.2,shadow);
                arch(s,4.72,.18,width*.45-.3,12.98,glass);
                box(s,4.72,.21,.105,7.85,.09,trim,detail);
                for(const y of [7.2,10.1]) box(s,y,.21,width*.45-.3,.09,.08,trim,detail);
            }
        }
    }
    const {box,arch}=panel(ring[0],ring[1]);
    for(const s of [-4.48,0,4.48]) {
        arch(s,1.7,.1,4.44,16.57,trim);
        arch(s,1.71,.14,4.06,16.32,shadow);
        arch(s,1.72,.185,3.88,16.09,s ? plaster : rgb('#88765e'));
    }
    // Recessed ochre mosaic field and its robe/halo masses. No image card.
    arch(0,8.32,.23,2.05,13.58,rgb('#653833'));
    arch(0,8.32,.25,1.28,13.51,rgb('#404853'));
    arch(0,13.29,.27,1.34,14.69,gold);
    arch(0,13.24,.29,.85,14.36,shadow);
    box(0,.1,.17,6.6,7.29,.62,trim);
    box(0,7.15,.29,7.12,.44,1.03,shadow);
    box(0,7.59,.33,7.38,.2,1.07,slate);
    arch(0,.16,.51,4.2,5.4,shadow);
    arch(0,.16,.55,3.52,5.07,rgb('#412d25'));
    box(0,.19,.56,.074,4.79,.08,gold,detail);
    for (let j=-2;j<=2;j++) arch(j*1.17,5.72,.53,.91,6.96,shadow);
    for (const s of [-2.84,-2.19,2.19,2.84]) {
        box(s,.19,.55,.32,5.44,.38,plaster);
        for (const y of [.22,5.24]) box(s,y,.55,.51,.36,.55,trim);
    }

    // Scale each ring of the roofs once. The collision sampler uses the same
    // polygon sections, including the change from a vertical drum to a cap.
    const drums=[];
    function tower(u,v,r,lo,hi,top,sides) {
        const [x,,z]=pt(u,0,v), step=2*Math.PI/sides;
        const rings=[[17.8,r*.93],[lo-.5,r*.93],[lo-.3,r],[lo,r],[lo+.16,r*.90],
            [hi-.5,r*.90],[hi-.25,r],[hi,r],[hi+.13,r*.95]];
        const cross=sides===16?1.9:1.15, crown=top-cross;
        for(let i=1;i<=6;i++) {
            const t=i*Math.PI/12;
            rings.push([hi+.13+(crown-hi-.13)*Math.sin(t),i===6?0:.95*r*Math.cos(t)]);
        }
        drums.push({x,z,rings,step,top});
        for(let i=0;i<sides;i++) {
            const a=step*i, n=[Math.cos(a+step/2),0,Math.sin(a+step/2)];
            const point=([y,radius],t)=>[x+Math.cos(t)*radius,y,z+Math.sin(t)*radius];
            for(let j=1;j<rings.length;j++) {
                const l=rings[j-1], h=rings[j], c=j>=8 ? slate : j===5 || j===1 ? brick : trim;
                const p=point(l,a), q=point(l,a+step);
                if (!h[1]) mb.face3(p,q,point(h,a),c,up);
                else mb.face4(p,q,point(h,a+step),point(h,a),c,n,c===brick?TILE.plain+16*8:-1);
            }
            const strip=panel([x+r*.90*Math.cos(a),z+r*.90*Math.sin(a)],
                [x+r*.90*Math.cos(a+step),z+r*.90*Math.sin(a+step)]);
            const width=strip.length*.56;
            strip.arch(0,lo+.44,.042,width,hi-.84,trim);
            strip.arch(0,lo+.6,.076,width*.67,hi-1.04,glass);
            if (sides===16) {
                const mid=(lo+hi)/2, s=width*.335;
                const at=(t,y)=>strip.p(t,y,.105);
                detail.face4(at(-s,mid),at(s,mid),at(s,mid+.09),at(-s,mid+.09),trim,n);
            }
        }
        mb.box(x,crown-.12,z,.115,cross+.12,.115,0,gold);
        mb.box(x,top-cross*.39,z,cross*.6,.105,.115,Math.atan2(-uz,ux),gold);
    }
    for (const u of [-4.18,4.18]) tower(u,3.45,2.26,19.8,24.8,27.75,10);
    tower(0,19.6,6.22,23,34,42,16);

    function heightAt(x,z) {
        let height=eaves;
        const dx=x-apex[0], dz=z-apex[2];
        for (const [p,q] of faces) {
            const a=p[0]-apex[0], b=p[2]-apex[2], c=q[0]-apex[0], d=q[2]-apex[2];
            const det=a*d-b*c, s=(dx*d-dz*c)/det, t=(dz*a-dx*b)/det;
            if (s>=-1e-8 && t>=-1e-8) height=Math.max(height,eaves+(1-s-t)*(apex[1]-eaves));
        }
        for (const drum of drums) {
            const {rings,step}=drum, dx=x-drum.x, dz=z-drum.z;
            const a=Math.atan2(dz,dx), mid=(Math.floor(a/step)+.5)*step;
            const dist=(dx*Math.cos(mid)+dz*Math.sin(mid))/Math.cos(step/2);
            if (dist<.07) height=Math.max(height,drum.top);
            for (let i=rings.length-1;i>0;i--) {
                const [y1,r1]=rings[i], [y0,r0]=rings[i-1];
                if (r0>r1 && dist>=r1 && dist<=r0) {
                    height=Math.max(height,y1+(y0-y1)*(dist-r1)/(r0-r1));
                    break;
                }
            }
        }
        return height;
    }
    return {faces,colours,walls:[],heightAt};
}
