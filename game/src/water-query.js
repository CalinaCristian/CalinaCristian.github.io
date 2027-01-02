// The broad phase indexes whole water bodies. A street between the arms
// of a lake can still fall in the bounding box of thousands of shoreline
// segments. A pedestrian detour probes thousands of points on that street.
// Bucket immutable shoreline edges by z and keep the exact crossing test
// from pointInPolygon, including operand order at vertices and shorelines.
import { pointInPolygon } from './util.js';

export function prepareWaterRing(ring) {
    const direct=(x,z)=>pointInPolygon(x,z,ring);
    if (ring.length<48) return direct;
    let min=Infinity,max=-Infinity;
    for(const [,z] of ring) {
        min=Math.min(min,z);
        max=Math.max(max,z);
    }
    if (!(max>min) || !Number.isFinite(max-min)) return direct;
    const n=Math.min(512,Math.ceil(ring.length/4)),step=(max-min)/n;
    if (!step)return direct;
    const row=z=>Math.min(n-1,Math.floor((z-min)/step));
    const bands=Array.from({length:n},()=>[]);
    let references=0;
    for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const a=ring[i][1],b=ring[j][1];
        if (a===b)continue;
        const lo=row(Math.min(a,b)),hi=row(Math.max(a,b));
        references+=hi-lo+1;
        if(references>16*ring.length)return direct;
        for(let k=lo;k<=hi;k++)bands[k].push(i);
    }
    return (x,z)=>{
        if (!(z>=min && z<max))return false;
        const band=bands[row(z)];
        let inside=false;
        for(let k=0;k<band.length;k++) {
            const i=band[k],a=ring[i],b=ring[i===0?ring.length-1:i-1];
            if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
        }
        return inside;
    };
}

export function prepareWaterQuery(areas,grid) {
    const checks=new Map();
    for (const a of areas) if (a.kind==='water') {
        const outer=prepareWaterRing(a.outer),holes=a.holes.map(prepareWaterRing);
        checks.set(a,(x,z)=>{
            if (!outer(x,z))return false;
            for (const contains of holes) if(contains(x,z))return false;
            return true;
        });
    }
    return (x,z)=>{
        const list=grid.cell_(Math.floor(x/grid.cell),Math.floor(z/grid.cell));
        if (!list)return false;
        for (const a of list) if (x>=a.x0 && x<=a.x1 && z>=a.z0 && z<=a.z1 && checks.get(a)(x,z))return true;
        return false;
    };
}
