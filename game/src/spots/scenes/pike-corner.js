// Corner Market, 1505 First Ave. The register description, assessor photograph
// and limits of the measurements are in game/research/pike-corner.md.
export const CORNER_ID = 'w206858876';
const LIGHT = '#dfd1b7', MORTAR = '#c7af93', WOOD = '#512f28', INK = '#392a22';

// The two almost collinear ways along Pike St share ONE five-bay elevation.
// Keep both actual wall planes. Only the raised parapet and name span their join.
export function cornerFronts(faces) {
    const plan = new Map();
    for (const [name, belongs, bays] of [
        ['First', f => f.nx > .7, 6],
        ['Pike St', f => f.nz > .75, 5],
        ['Pike Place', f => f.nx < -.55, 7],
    ]) {
        const side = faces.filter(belongs);
        if (!side.length) continue;
        const { ux, uz } = side[0];
        side.sort((a,b) => (a.mx-b.mx)*ux + (a.mz-b.mz)*uz);
        const length = side.reduce((sum,f) => sum + f.L, 0);
        let start = 0;
        for (const f of side) {
            const end = start + f.L, mid = length / 2 - start;
            const count = Math.round(bays * end / length) - Math.round(bays * start / length);
            const centre = mid >= 0 && mid < f.L;
            plan.set(f, { name, mid, count, clock: centre && name !== 'Pike Place', sign: centre && name !== 'First' });
            start = end;
        }
    }
    return plan;
}

// All masonry, lights, window bars and clock details share the existing batches.
// A half-disc stops the overlapping, coplanar glass at the spring of each arch.
export function marketArch(b, at, u, y, r, glass, brick) {
    const point = (i, radius, out) => at(u + Math.cos(i*Math.PI/16)*radius, y + Math.sin(i*Math.PI/16)*radius, out);
    for (let i = 0; i < 16; i++) {
        const base = at(u,y,.06);
        b.quad(point(i+1,r,.06),point(i,r,.06),base,base,'#ffffff',glass);
        for (const [a,z,depth,col] of [[r,r+.085,.11,WOOD],[r+.085,r+.235,.10,LIGHT],[r+.235,r+.31,.09,brick]]) {
            b.quad(point(i+1,z,depth),point(i,z,depth),point(i,a,depth),point(i+1,a,depth),col,'paint');
        }
    }
    // Tripartite sash continues through the arch.
    for (const s of [-1,1]) {
        const x = u+s*r/3;
        b.rod(at(x,y,.094),at(x,y+Math.sqrt(8)*r/3,.094),.037,WOOD,'paint',5);
    }
}

export const CORNER_NAME = { text:'CORNER MARKET', color:'#93291d', h:.83, fromTop:4.27, out:.245 };
export function cornerDress(plan, f, b, at, box, top, brick) {
    const step = f.L / plan.count, y = top - CORNER_NAME.fromTop;
    for (let i = 0; i < plan.count; i++) {
        const u = (i+.5)*step, w = step - .82;
        box(u,y-.54,.038,w,1.08,.09,LIGHT);
        box(u,y-.428,.086,w-.24,.856,.046,brick);
        box(u,y-.302,.115,w-.5,.604,.035,LIGHT);
        box(u,y-.16,.14,w-1.55,.32,.036,brick);
        for (const s of [-1,1]) {
            const [x,cy,z] = at(u+s*(w/2-.55),y,.145);
            b.boxC(x,cy,z,.26,.26,.04,brick,'paint',f.yaw,0,Math.PI/4);
        }
        for (const s of [-1,1]) {
            box(u+s*(w/2+.08),y-.62,.049,.14,2.72,.1,MORTAR);
        }
    }
    if (plan.sign) {
        // The lettering was on the same plane as the old inlays. Keep its
        // mounting bed past the outermost relief, even across the OSM kink.
        box(plan.mid,y-.535,.181,9.1,1.07,.06,WOOD);
        box(plan.mid,y-.484,.213,8.96,.968,.035,LIGHT);
    }
    if (!plan.clock) return;
    const u = plan.mid, cy = top+.72;
    // A stepped crown with two raking coping stones and a recessed dial.
    box(u,top-.09,0,6.46,1.22,.42,MORTAR);
    for (const s of [-1,1]) {
        for (const d of [-.21,.21]) {
            const apex = at(u,top+1.95,d), edge = at(u+s*3.23,top+1.13,d), foot = at(u,top+1.13,d);
            if (s*d>0) b.quad(apex,edge,foot,foot,MORTAR,'paint');
            else b.quad(apex,foot,edge,edge,MORTAR,'paint');
        }
        // Local +X after yaw points opposite the polygon tangent.
        const [x,y0,z] = at(u+s*1.615,top+1.54,0);
        b.boxC(x,y0,z,3.48,.15,.53,LIGHT,'paint',f.yaw,0,s*Math.atan2(.82,3.23));
        box(u+s*3.14,top-.16,.08,.28,1.38,.35,LIGHT);
    }
    for (const [r,out,col] of [[.89,.23,LIGHT],[.8,.28,INK],[.72,.33,'#efe2c9']]) {
        const [x,,z] = at(u,cy,out);
        b.cyl(x,cy-.035,z,r,.07,col,'paint',32,1,Math.PI/2,f.yaw);
    }
    for (let i = 0; i < 12; i++) {
        const t = i*Math.PI/6, [x,y0,z] = at(u+.605*Math.sin(t),cy+.605*Math.cos(t),.376);
        b.boxC(x,y0,z,.042,.118,.025,INK,'paint',f.yaw,0,-t);
    }
    for (const [a,r] of [[-Math.PI/3,.38],[Math.PI/3,.54]]) {
        b.rod(at(u,cy,.41),at(u+r*Math.sin(a),cy+r*Math.cos(a),.41),.038,INK,'paint',6);
    }
}
