// Vertex-colour primitives shared by the Unirii and Old Town landmark models.
import { rgb } from './geobuild.js';

const ivory=rgb('#eee7d9'), shadow=rgb('#b2a898'), up=[0,1,0];
const at = ([x,z],y) => [x,y,z];
const tau = Math.PI * 2;
const mix = (p,q,t) => p.map((v,i)=>v+(q[i]-v)*t);
const centre = ring => ring.reduce(([x,z],p)=>[x+p[0]/ring.length,z+p[1]/ring.length],[0,0]);
const scale = (ring,c,t) => ring.map(p=>mix(c,p,t));

// A local face frame. Increasing horizontal u follows the edge and
// positive d points out of the building. Vertical coordinates are metres.
function face(m, [x,z], nx, nz) {
    const n = [nx,0,nz], rot = Math.atan2(nx,nz);
    const pt = (u,y,d=0) => [x+nz*u+nx*d,y,z-nx*u+nz*d];
    const box = (u,y,w,h,d,t,col) => {
        const [a,,c] = pt(u,y,d);
        m.box(a,y,c,w,h,t,rot,col);
    };
    const panel = (u,y,w,h,d,col) => m.face4(pt(u-w/2,y,d),pt(u+w/2,y,d),
        pt(u+w/2,y+h,d),pt(u-w/2,y+h,d),col,n);
    const round = (u,y,rx,ry,d,col,start=0,sweep=tau,count=10) => {
        const origin = pt(u,y,d);
        const p = a => pt(u+rx*Math.cos(a),y+ry*Math.sin(a),d);
        for(let i=0;i<count;i++) m.face3(origin,p(start+i*sweep/count),p(start+(i+1)*sweep/count),col,n);
    };
    const arch = (u,y,r,w,d,col) => {
        const p = (a,r) => pt(u+r*Math.cos(a),y+r*Math.sin(a),d);
        for(let i=0;i<10;i++) {
            const a=i*Math.PI/10, b=(i+1)*Math.PI/10;
            m.face4(p(a,r),p(b,r),p(b,r+w),p(a,r+w),col,n);
        }
    };
    const recess = (u,y,w,h,d,col,trim=ivory) => {
        const r=w/2, sy=y+h-r;
        if(col) {
            panel(u,y,w,sy-y,d,col);
            round(u,sy,r,r,d,col,0,Math.PI);
        }
        arch(u,sy,r,.1,d+.015,shadow);
        arch(u,sy,r+.045,.085,d+.04,trim);
        for (const s of [-1,1]) box(u+s*(r+.056),y,.112,sy-y,d+.01,.098,trim);
    };
    return {pt,box,panel,round,arch,recess,n};
}

function edge(m, a,b,c) {
    const mid=mix(a,b,.5), len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    let nx=(a[1]-b[1])/len, nz=(b[0]-a[0])/len;
    if ((mid[0]-c[0])*nx+(mid[1]-c[1])*nz < 0) { nx=-nx; nz=-nz; }
    return {len, ...face(m,mid,nx,nz)};
}

function skirt(m, ring, y, other, top, colour) {
    const c=centre(ring);
    for (let i=0;i<ring.length;i++) {
        const j=(i+1)%ring.length, a=ring[i], b=ring[j];
        const n=mix(a,b,.5);
        m.face4(at(a,y),at(b,y),at(other[j],top),at(other[i],top),colour,[n[0]-c[0],0,n[1]-c[1]]);
    }
}
function wall(m,p,y,h,col) { skirt(m,p,y,p,h,col); }
function band(m,ring,y,h,f,col) {
    const c=centre(ring), wide=scale(ring,c,f);
    skirt(m,ring,y,wide,y+h*.43,shadow);
    wall(m,wide,y+h*.43,y+h,col);
    skirt(m,wide,y+h,ring,y+h+.015,col);
}
function pyramid(m,p,y,top,col) {
    const c=at(centre(p),top);
    for(let i=0;i<p.length;i++)m.face3(at(p[i],y),at(p[(i+1)%p.length],y),c,col,up);
}
export { at, tau, mix, centre, scale, face, edge, skirt, wall, band, pyramid };
