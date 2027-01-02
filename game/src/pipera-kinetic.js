// Aviației Tower II. See research/pipera-kinetic.md for the photograph,
// orientation check and limits. Only the start of the long west face is seen.
import { rgb } from './geobuild.js';

const outline = [
    [-410.6894,257.9596],[-386.1149,307.1022],[-367.831,343.6646],[-362.2791,340.8974],
    [-375.1541,315.1481],[-382.1277,301.2011],[-396.6945,272.0845],[-379.4272,263.4829],[-387.8782,246.5908],
];
const front = 12.8;

export function kineticFront(b, mb, detail, edge, colour, onRibbon) {
    const p = b.roofProfile;
    if (b.sourceId !== 'w1289605671' || b.minH || b.flags || b.levels !== 2 || b.h !== 6 ||
        b.sourceColour || b.sourceSurface || b.assembly || b.overlapCut ||
        b.holes?.length || p?.heightSource !== 'OSM height' ||
        p.totalM !== 6 || p.eavesM !== 6 || p.shape !== 'flat' || b.ring.length !== outline.length ||
        b.ring.some(([x,z],i) => Math.hypot(x-outline[i][0],z-outline[i][1]) > .01)) return null;
    const {faces, bayW, gc, gr, floorH, tile} = edge;
    if (b.passages?.length !== 1 || b.passages[0].sourceRoadId !== 'w1339943929' ||
        faces.length !== 2 || faces[0].t0 !== 0 || faces[0].y0 !== .18 || faces[0].y1 !== 6 ||
        faces[1].t0 !== faces[0].t1 || faces[1].t1 !== 1 || faces[1].y1 !== 6 ||
        faces[1].y0 !== b.passages[0].ceilingM ||
        Math.abs(faces[0].t1-.974537) > .00001) return null;
    const {y0, y1:h, t1} = faces[0];
    const [[ax,az],[bx,bz]] = b.ring;
    const L = Math.hypot(bx-ax,bz-az), dx = (bx-ax)/L, dz = (bz-az)/L;
    const nx = -dz, nz = dx, out = [nx,0,nz], rot = Math.atan2(nz,-nx);
    const at = (s,y,t=0) => [ax+dx*s+nx*t,y,az+dz*s+nz*t];
    const panel = (l,r,bottom,top,col,t=0) => {
        const a = at(l,0,t), c = at(r,0,t);
        mb.wall(a[0],a[2],c[0],c[2],bottom,top,nx,nz,col);
    };
    const box = (s,y,t,w,height,d,col) => {
        const a = at(s,y,t);
        detail.box(a[0],y,a[2],d,height,w,rot,col);
    };

    // Keep the remaining wall on the normal two-row atlas. Stop at the
    // clipped end of the span, leaving the full mapped passage open.
    const [x,,z] = at(front,0), [ex,,ez] = at(t1*L,0);
    mb.wall(x,z,ex,ez,y0,h,nx,nz,colour,0,Math.round((t1*L-front)/bayW)/gc,0,(h-y0)/(floorH*gr),tile);
    panel(t1*L,L,faces[1].y0,h,colour);
    const joint = rgb('#626060'), frame = rgb('#34393f'), metal = rgb('#74767b');
    panel(0,front,y0,h,joint);
    // Three broad bands, two intermediate ribbons and a single tall glazed slit.
    for (let i=0; i<21; ++i) {
        const l = i*.6, r = i===20 ? front : l+.6;
        if (i!==5 && i!==6) {
            panel(l+.005,r-.005,y0,2.68,colour,.017);
            panel(l+.005,r-.005,3.45,5.226,colour,.017);
        }
    }
    for (let l=0;l<front;l+=3) {
        const r = Math.min(front,l+3);
        panel(l+.005,r-.005,5.236,5.967,colour,.017);
        if (!l) panel(.005,2.995,2.69,3.44,colour,.017);
        else panel(l===3 ? 4.205 : l+.005,r-.005,2.69,3.44,colour,.017);
    }
    box(front/2,5.967,.026,front,.033,.076,rgb('#b4b1ab'));
    panel(3,4.2,y0,1.01,colour,.017);
    panel(3,4.2,1.01,5.226,frame,.018);
    for (const [low,high,tint] of [[1.08,1.83,'#283035'],[1.92,4.52,'#303b45'],[4.565,5.19,'#414b5c']])
        panel(3.05,4.15,low,high,rgb(tint),.029);
    for (const s of [3.024,4.176]) box(s,1.01,.046,.048,4.216,.064,frame);
    box(3.6,1.835,.052,1.104,.077,.05,metal);
    box(3.6,1.012,.045,1.104,.064,.064,metal);
    box(3.6,4.523,.046,1.104,.04,.06,frame);

    // A projected white monogram, edged in grey. Use actual relief rather
    // than printing a plaque across the panel joints.
    const cream = rgb('#eeeef3'), thread = rgb('#b64963');
    function emblem(points) {
        const pts = points.map(([s,y]) => at(s,y,.134));
        mb.face4(...pts,cream,out);
        for (let i=0;i<4;++i) {
            const j = (i+1)%4, [a,b] = points[i], [c,d] = points[j];
            mb.face4(pts[i],at(a,b,.017),at(c,d,.017),pts[j],metal,
                [(d-b)*dx,a-c,(d-b)*dz]);
        }
    }
    emblem([[4.84,2.67],[5.72,2.67],[5.72,5.18],[4.84,5.18]]);
    emblem([[5.72,3.92],[6.38,3.92],[7.13,5.18],[6.21,5.18]]);
    emblem([[6.21,2.67],[7.13,2.67],[6.38,3.92],[5.72,3.92]]);

    function stroke(mesh,col,t,width,a,b,c,d) {
        const q = width*.5/Math.hypot(c-a,d-b), u=(b-d)*q, v=(c-a)*q;
        mesh.face4(at(a-u,b-v,t),at(c-u,d-v,t),at(c+u,d+v,t),at(a+u,b+v,t),col,out);
    }
    // A few strands suggest the crossing lines on the sign, in the near batch.
    for (let i=0;i<10;i++) {
        const f = (i+.5)/10;
        stroke(detail,thread,.148,.014,4.84+.88*f,2.68,5.72-.88*f*f,5.17);
        stroke(detail,thread,.148,.014,4.84+.88*f,2.68,4.84+.88*f*f,5.17);
        for (const side of [-1,1]) {
            stroke(detail,thread,.148,.014,6.21+.92*f,3.92+side*1.25,5.72+.66*f*f,3.92);
            stroke(detail,thread,.148,.014,6.21+.92*f,3.92+side*1.25,6.38-.66*f,3.92);
        }
    }

    // Lowercase freestanding letters. The sign manager records the location
    // against the original shop POI so it does not add a second blue board.
    const ink = rgb('#303239');
    const word = (a,b,c,d) => stroke(mb,ink,.056,.045,7.78+a,3.45+b,7.78+c,3.45+d);
    function arc(x,y,r,a,b,n) {
        for (let i=0;i<n;i++) {
            const u=a+i*(b-a)/n, v=a+(i+1)*(b-a)/n;
            word(x+r*Math.cos(u),y+r*Math.sin(u),x+r*Math.cos(v),y+r*Math.sin(v));
        }
    }
    word(0,0,0,.455);
    word(0,.105,.212,.307);
    word(.08,.184,.22,.016);
    for (const s of [.3,1.475]) {
        word(s,0,s,.303);
        panel(7.78+s-.03,7.78+s+.03,3.836,3.896,ink,.056);
    }
    word(.44,0,.44,.3);
    arc(.555,.188,.115,0,Math.PI,9);
    word(.67,.188,.67,0);
    arc(.92,.16,.144,0,Math.PI*1.78,13);
    word(.776,.165,1.065,.165);
    word(1.24,.428,1.24,.085);
    word(1.15,.305,1.37,.305);
    arc(1.314,.087,.074,Math.PI,Math.PI*1.78,5);
    arc(1.743,.16,.144,.69,Math.PI*2-.69,12);
    planting(at,box,detail,onRibbon);
    const [px,,pz] = at(8.733,0,.056);
    return { x:px,z:pz,nx,nz,width:1.96,height:.46,centreY:3.68 };
}

// Keep the narrow strip in the available setback, outside the road and
// junction pads. No additional obstacle across the mapped footway.
function planting(at,box,mesh,onRibbon) {
    for (let i=0;i<26;i++) {
        const [x,,z] = at((i+.5)*front/26,0,.94);
        if (onRibbon(x,z,.31)) return;
    }
    box(front/2,.07,.54,front,.126,1.06,rgb('#536539'));
    box(front/2,.08,1.09,front,.126,.065,rgb('#77736d'));
    for (const s of [1.39,7.74]) {
        box(s,.196,.951,.075,.31,.075,rgb('#373a3c'));
        box(s,.506,.951,.078,.181,.078,rgb('#d7d9d9'));
        box(s,.687,.951,.078,.015,.078,rgb('#454648'));
    }
    const blades = ['#435033','#7c8149','#938458','#566138','#646c4d'].map(c=>rgb(c));
    const blooms = ['#803748','#a25256','#7b3b48'].map(c=>rgb(c));
    // Arch the grasses over clumps of flowers and leaf mounds. Vary the
    // height and spacing without consuming the city's shared random stream.
    for (let i=0;i<22;i++) {
        const s=.39+i*(front-.78)/21+.08*Math.sin(i*2.4), depth=.48+.09*Math.sin(i*2.3);
        for (let j=0;j<12;j++) {
            const a=i*1.34+j*2.39996, x=Math.cos(a), z=Math.sin(a);
            const height=.79+.12*Math.cos(j*1.34+i)+.15*Math.sin(i*3.12+j*.31);
            const colour=blades[(j+i)%5], radius=.33+.053*Math.cos(i+2*j);
            const blade=(r,y,w)=>at(s+r*x+z*w,y,depth+r*z-x*w);
            const l=blade(.19,height,-.028), r=blade(.19,height,.028);
            const a0=blade(.105,.196,-.075), b0=blade(.105,.196,.075);
            const tip=blade(radius,height+.21+.14*Math.sin(i+j*3.83),0);
            // Keep both faces of the bent blades so their tops never float
            // when viewed down the street from the opposite direction.
            mesh.face4(a0,b0,r,l,colour);
            mesh.face4(l,r,b0,a0,colour);
            mesh.face3(l,r,tip,colour);
            mesh.face3(tip,r,l,colour);
        }
        const u=Math.min(front-.37,s+.24), y=.67+.12*Math.sin(i*3.7), r=.34+.024*Math.sin(i);
        // Tapered shrubs between the taller grasses.
        for (let j=0;j<6;j++) {
            const a=j*Math.PI/3, b=a+Math.PI/3, c=blades[(i+j)%2 ? 0 : 3];
            const l=at(u+r*Math.cos(a),y*.84,depth+r*Math.sin(a));
            const p=at(u+r*Math.cos(b),y*.84,depth+r*Math.sin(b));
            mesh.face3(l,p,at(u,y+.06,depth),c,[0,1,0]);
            mesh.face3(l,p,at(u,.07,depth),c,[0,-1,0]);
        }
        if (i%4===2) continue;
        for (let j=0;j<3;j++) {
            const a=u+.134*(j-1), b=depth+.112*Math.sin(i+j*4), h=y+.082+.078*Math.cos(2.4*i+j);
            const c=blooms[(i+j)%3], d=.089+.032*Math.sin(i+j);
            const centre=at(a,h+.079,b);
            for (let k=0;k<6;k++) {
                const rad=k*Math.PI/3;
                const l=at(a+d*Math.cos(rad),h-.083,b+d*Math.sin(rad));
                const p=at(a+d*Math.cos(rad+Math.PI/3),h-.083,b+d*Math.sin(rad+Math.PI/3));
                mesh.face3(l,p,centre,c,[0,1,0]);
            }
        }
    }
}
