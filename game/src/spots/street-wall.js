// The endpoints run left to right seen from the street. Keep the source
// wall as a solid core. All distances along the face and reveals are metres.
import { BoxGeometry, BufferGeometry, Float32BufferAttribute } from '../../vendor/three.module.min.js';
import { M } from './kit.js';

// The back of a flush sill or pilaster meets an opaque wall. Keep the
// returns, underside and top and share the five visible faces across bays.
let trim;
function wallTrim() {
    if (!trim) {
        trim=new BoxGeometry(1,1,1);
        const n=trim.attributes.normal;
        trim.setIndex(Array.from(trim.index.array).filter(i=>n.getZ(i)>-.99));
        trim.clearGroups();
    }
    return trim;
}

// GeoBatch.add copies every attribute synchronously. Share the scratch
// rectangle instead of allocating and disposing a geometry per window pane.
// Retain the original float32 rounding, winding and generated normals.
const pane=new BufferGeometry();
pane.setAttribute('position',new Float32BufferAttribute(12,3));
pane.setAttribute('uv',new Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
pane.setIndex([0,1,2,0,2,3]);

export function streetWall(batch, a, b, base, mounted=false) {
    const dx = b[0]-a[0], dz = b[1]-a[1], span = Math.hypot(dx,dz);
    const u = dx/span, v = dz/span, yaw = Math.atan2(-v,u);
    const point = (x,d) => [a[0]+u*x-v*d, a[1]+v*x+u*d];
    function box(x,y,w,h,d,depth,c) {
        const [X,Z] = point(x,d-depth/2);
        if (mounted && d-depth<=.05 && x>=w/2 && x+w/2<=span) {
            batch.add(wallTrim(),'paint',M(X,base+y+h/2,Z,0,yaw,0,w,h,depth),c);
            return;
        }
        batch.box(X,base+y,Z,w,h,depth,c,'paint',yaw);
    }
    function panel(x,y,w,h,d,c,mat = 'paint') {
        const [X,Z] = point(x-w/2,d), [U,V] = point(x+w/2,d);
        const lo=base+y, hi=lo+h;
        pane.attributes.position.setXYZ(0,X,lo,Z).setXYZ(1,U,lo,V)
            .setXYZ(2,U,hi,V).setXYZ(3,X,hi,Z);
        pane.computeVertexNormals();
        batch.add(pane,mat,null,c);
    }
    function quad(a,b,c,d,colour) {
        batch.quad(a,b,c,d,colour,'paint');
    }
    return { span, point, box, panel, quad, base, yaw };
}
