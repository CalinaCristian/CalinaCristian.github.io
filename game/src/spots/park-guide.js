// Prefer the actual painted alleys, including their widths. The bridges
// have separate 3D surfaces, so take those widths from the scene too.
// No canvas readback or per-frame work. The index lives with one visit.
const indexes = new WeakMap();
const CELL = 8;
const key = (x,z) => Math.floor(x/CELL)*65536 + Math.floor(z/CELL);

function index(ctx) {
    const bins = new Map(), all = [];
    function add(pts, width) {
        // Keep shortcuts inside the kerb even between the walker's
        // 30 cm samples. Narrow paths still have a usable centre line.
        const r = width/2 - .15;
        if (!(r > 0)) return;
        for (let i=1; i<pts.length; i++) {
            const [x,z] = pts[i-1], [u,v] = pts[i], dx=u-x, dz=v-z;
            if (dx===0 && dz===0) continue;
            const s = {x,z,dx,dz,inv:1/(dx*dx+dz*dz),r};
            all.push(s);
            for (let ix=Math.floor((Math.min(x,u)-r)/CELL); ix<=Math.floor((Math.max(x,u)+r)/CELL); ix++)
                for (let iz=Math.floor((Math.min(z,v)-r)/CELL); iz<=Math.floor((Math.max(z,v)+r)/CELL); iz++) {
                    const k=ix*65536+iz;
                    if (!bins.has(k)) bins.set(k,[]);
                    bins.get(k).push(s);
                }
        }
    }
    for (const op of ctx.painter.ops) if (op.t==='line' && op.path) add(op.pts,op.w);
    for (const bridge of ctx.extras?.bridges || []) {
        const way = ctx.data.ways.find(w=>w.id===bridge.way);
        if (way) add(way.pts,bridge.W);
    }
    function distance2(x,z,s) {
        const t = Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)*s.inv));
        return (x-s.x-t*s.dx)**2+(z-s.z-t*s.dz)**2;
    }
    return {
        on(x,z) {
            const items=bins.get(key(x,z));
            if (items) for (const s of items) if (distance2(x,z,s)<=s.r*s.r) return true;
            return false;
        },
        gap(x,z) {
            let gap=Infinity;
            for (const s of all) gap=Math.min(gap,Math.sqrt(distance2(x,z,s))-s.r);
            return Math.max(0,gap);
        }
    };
}

// Both the straight-line test and the final shortcut pass use walkInside.
// The guide may leave a path at an off-path destination or join it from a
// lawn. Water, steps, colliders and the visit boundary still apply there.
export function parkGuideGround(ground,ctx,ax,az,bx,bz) {
    if (ctx?.data?.id!=='cismigiu' || !ctx.painter?.ops) return null;
    let paths=indexes.get(ctx.painter);
    if (!paths) { paths=index(ctx); indexes.set(ctx.painter,paths); }
    const a=paths.gap(ax,az), b=paths.gap(bx,bz);
    if (Math.max(a,b)>20 || Math.hypot(bx-ax,bz-az)<=a+b+3) return null;
    const start=a>0 ? (a+1.5)**2 : 0, end=b>0 ? (b+1.5)**2 : 0;
    const view=Object.create(ground);
    view.walkInside=(x,z)=>(!ground.walkInside || ground.walkInside(x,z)) &&
        (paths.on(x,z) || (x-ax)**2+(z-az)**2<=start || (x-bx)**2+(z-bz)**2<=end);
    return view;
}
