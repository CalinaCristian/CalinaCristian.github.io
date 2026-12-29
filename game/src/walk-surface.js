// Index the actual paving after corner mitres, clipping, tapers and grade
// displacement. Keep the original indices: camera culling rewrites its copy.
export function walkSurfaceIndex() {
    const tiles = new Map(), size = 5;
    const key = (x,z) => x * 1048576 + z;
    function add(geometry) {
        const p = geometry.attributes.position.array, idx = geometry.index.array;
        for (let i=0; i<idx.length; i+=3) {
            const a=idx[i]*3, b=idx[i+1]*3, c=idx[i+2]*3;
            const ax=p[a], az=p[a+2], bx=p[b], bz=p[b+2], cx=p[c], cz=p[c+2];
            const area=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
            if (Math.abs(area)<1e-7) continue; // vertical faces
            const x0=Math.floor(Math.min(ax,bx,cx)/size), x1=Math.floor(Math.max(ax,bx,cx)/size);
            const z0=Math.floor(Math.min(az,bz,cz)/size), z1=Math.floor(Math.max(az,bz,cz)/size);
            for (let x=x0;x<=x1;x++) for (let z=z0;z<=z1;z++) {
                const k=key(x,z);
                let t=tiles.get(k);
                if (!t) tiles.set(k,t=[]);
                t.push(p,a,b,c);
            }
        }
    }
    function walkSurface(x,z,level) {
        const t=tiles.get(key(Math.floor(x/size),Math.floor(z/size)));
        if (!t) return null;
        let top=null;
        for (let i=0;i<t.length;i+=4) {
            const p=t[i], a=t[i+1], b=t[i+2], c=t[i+3];
            const dx=x-p[a], dz=z-p[a+2], bx=p[b]-p[a], bz=p[b+2]-p[a+2];
            const cx=p[c]-p[a], cz=p[c+2]-p[a+2], det=bx*cz-bz*cx;
            const u=(dx*cz-dz*cx)/det;
            if (u< -1e-6 || u>1.000001) continue;
            const v=(bx*dz-bz*dx)/det;
            if (v< -1e-6 || u+v>1.000001) continue;
            const h=p[a+1]*(1-u-v)+u*p[b+1]+v*p[c+1];
            if (Math.abs(h-level)<.48 && (top===null || h>top)) top=h;
        }
        return top;
    }
    return {add,walkSurface};
}
