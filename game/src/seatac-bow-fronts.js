// The northern pair on 31st Avenue S. See research/seatac-bow-fronts.md.
// Local horizontal coordinates run left to right as viewed from the street.
// The roof profiles and carport opening come from the LiDAR sections.
import { rgb, shadeRgb } from './geobuild.js';

const white = rgb('#e4e3de'), dark = rgb('#313b44'), pane = rgb('#354856');
const aluminium = rgb('#b4b8b8'), wood = rgb('#965941');

function boardJoints(f,from,to,y,h,colour,pitch=.19,depth=.012) {
    const tint = shadeRgb(colour,.71);
    for (let u=from+pitch; u<to-.026; u+=pitch) f.panel(u,u+.016,y,h,tint,depth);
}

function opening(f,left,right,base,h,bars,depth) {
    const mid = (left+right)/2;
    f.panel(left,right,base,base+h,pane,depth);
    for (const u of [left,...bars,right]) f.box(u,base,.052,h,.088,white,depth+.033);
    for (const y of [base,base+h]) f.box(mid,y-.035,right-left+.13,.07,.125,white,depth+.044);
}

// Short reveals beneath the source roof. The far ends of the recesses
// meet the actual next edge of the footprint, including its small skew.
function recess(solid,f,next,edge,s,depth,y,h,col) {
    const p = f.pt(s), q = f.pt(s,-depth), r = next.pt(depth);
    const [x,z] = f.pt(s+1), [dx,dz] = f.pt(s,1);
    solid.wall(...q,...r,y,h,dx-p[0],dz-p[1],shadeRgb(col,.75));
    solid.wall(...p,...q,y,h,x-p[0],z-p[1],col);
    solid.face4(...[p,f.pt(f.length),r,q].map(([x,z])=>[x,h,z]),aluminium,[0,-1,0]);
    return edge(solid,solid,q,r);
}

// 18113. Shallow projecting white fascia, four panes, corrugated siding,
// skirting and the two-block bench in front of the window.
export function bow18113(f,next,edge,solid,col,h) {
    const w = 4.55;
    f.panel(0,w,.06,.6,white);
    f.panel(0,w,.6,h,col);
    const wing = recess(solid,f,next,edge,w,1.2,.06,h,col);
    wing.panel(0,wing.length,.06,.6,white,.02);
    boardJoints(wing,0,wing.length,.6,h-.08,col,.13,.027);
    wing.box(wing.length/2,h-.09,wing.length,.09,.1,white,.03);
    boardJoints(f,0,w,.6,h,col,.14);
    for (const y of [.22,.4]) f.box(w/2,y,w,.018,.021,aluminium,.007);
    opening(f,.78,w-.78,1.61,1.14,[1.42,w/2,w-1.42],.054);
    f.panel(1.46,w-1.46,1.62,2.73,rgb('#5d778a'),.062);
    for (const u of [.035,.53,w-.53,w-.035]) f.box(u,.59,.086,h-.59,.122,white,.045);
    f.box(w/2,2.85,w+.08,.36,.31,white,.15,solid);
    for (const y of [2.9,3.01,3.12]) f.box(w/2,y,w+.06,.023,.048,aluminium,.313);
    for (const u of [.19,w-.19]) f.box(u,3.04,.112,.065,.077,rgb('#ba732a'),.332);
    // Gravel bed at the foot of the skirting, short of the road.
    f.box(w/2,.015,w,.041,.78,rgb('#b8afa0'),.39,solid);
    for (const side of [-1,1]) {
        const u=w/2+side*.73;
        for (let j=0;j<4;j++) {
            const y=.057+j*.18;
            f.box(u,y,.26,.175,.42,aluminium,j<2?.35:.22);
            f.panel(u-.078,u+.078,y+.033,y+.141,dark,j<2?.57:.44);
        }
    }
    for (const d of [.21,.334,.458]) f.box(w/2,.394,1.26,.055,.116,wood,d);
    for (const y of [.51,.67]) f.box(w/2,y,1.25,.132,.054,wood,.09);
}

export function bow18113Side(f,h,col) {
    const {length:L,box,window} = f;
    window(L-1.82,1.47,1.43,1.04);
    window(L-5.95,1.02,1.32,.98);
    box(L-3.8,.65,.92,1.84,.104,white,.052);
    f.panel(L-4.03,L-3.57,2.05,2.36,dark,.117);
    box(L-3.49,1.51,.085,.084,.08,dark,.132);
    boardJoints(f,L-7.7,L,.58,h-.15,col,.15);
}

// Steps down towards the rear under the existing south cover. Only add
// them when the same road and neighbouring footprint checks have passed.
export function bow18113Steps(f,solid,end,propColl,sourceId) {
    const u = end-2.75, a = u-1.52, b = u+.65, depth=1.03;
    for (let i=0;i<4;i++) {
        const y=.105+.14*(i+1), x=a+.11+i*.22;
        f.box(x,.105,.22,y-.105,depth,white,depth/2,solid);
        f.box(x,y,.228,.026,depth,wood,depth/2);
        f.box(x,y,.043,.71,.047,white,depth-.045);
    }
    f.box(u,.105,1.3,.55,depth,shadeRgb(wood,.52),depth/2,solid);
    f.box(u,.655,1.3,.036,depth,wood,depth/2);
    for (const s of [u-.59,u+.59]) f.box(s,.69,.075,.75,.09,white,depth-.05);
    f.box(u,1.44,1.28,.055,.082,white,depth-.05);
    for (let i=1;i<8;i++) f.box(u-.6+i*.15,.69,.041,.75,.048,white,depth-.05);
    const [x,z] = f.pt((a+b)/2,depth/2), [x0,z0]=f.pt(a), [x1,z1]=f.pt(b);
    propColl.push({x,z,hw:depth/2,hd:(b-a)/2,angle:Math.atan2(x1-x0,z1-z0),
        poly:[f.pt(a),f.pt(b),f.pt(b,depth),f.pt(a,depth)],r:Math.hypot(depth,b-a)/2,
        h:1.495,prop:true,kind:'side-porch',estimated:true,sourceId});
}

// 18109. The shallow forward gable ends about 0.8 m behind the first
// row of siding. The taller ridge runs to the back of the house.
const gableWidth = 5.91;
export function bow18109Roof(house,section,frontEdge,solid) {
    const [rear,front,e,f] = house;
    const left = front.map((x,i)=>x+(rear[i]-x)*.05);
    const end = e.map((x,i)=>x+(f[i]-x)*.05);
    const right = left.map((x,i)=>x+(end[i]-x)*gableWidth/frontEdge.length);
    const corner = frontEdge.pt(gableWidth);
    const main = section([rear,left,end,f],'gabled',3.05,1.15);
    const lower = section([left,front,corner,right],'gabled',3.05,.74);
    const porch = section([right,corner,e,end],'flat',3.05,0);
    // Only the main roof needs the shared step wall. Its normal points
    // towards the street. The street-end triangle is drawn by bow18109.
    for (const [i,[a,b,c,d]] of main.walls.entries()) {
        if (Math.abs(a[1]-c[1])<.03 && Math.abs(b[1]-d[1])<.03) continue;
        const [nx,,nz] = main.wallNormals[i], length = Math.hypot(nx,nz);
        const strip = (p,h) => [p[0]+.043*nx/length,p[1]-h,p[2]+.043*nz/length];
        solid.face4(strip(c,0),strip(d,0),strip(d,.113),strip(c,.113),white,[nx,0,nz]);
    }
    return {...main,faces:[...main.faces,...lower.faces,...porch.faces],
        heightAt(x,z,r=0) {
            const h=Math.max(main.heightAt(x,z,r)??-Infinity,lower.heightAt(x,z,r)??-Infinity,
                porch.heightAt(x,z,r)??-Infinity);
            return Number.isFinite(h) ? h : null;
        }};
}

export function bow18109(f,next,edge,solid,col,h) {
    const w=gableWidth, depth=1.53;
    f.panel(0,w,.06,h,col);
    f.box(w/2,.06,w,.42,.044,shadeRgb(col,.81),.025);
    boardJoints(f,0,w,.49,h,col,.15);
    for (const u of [.06,w-.06]) f.box(u,.055,.12,h-.055,.154,white,.048);
    opening(f,1.18,4.72,1.29,1.51,[2.24,3.19,3.92],.055);
    f.panel(1.22,3.88,1.31,2.77,rgb('#a9a59b'),.062);
    for (const u of [4.02,4.63]) f.box(u,.058,.045,1.29,.058,aluminium,.136);
    f.box(4.32,1.36,.71,.43,.31,aluminium,.22);
    for (let j=0;j<5;j++) f.box(4.32,1.4+j*.07,.58,.028,.034,dark,.384);
    const p=f.pt(0),q=f.pt(0,1),out=[q[0]-p[0],0,q[1]-p[1]];
    const at=(u,y,d)=>{const [x,z]=f.pt(u,d);return [x,y,z];};
    solid.face3(at(0,h,0),at(w,h,0),at(w/2,3.79,0),col,out);
    for (const u of [0,w]) {
        solid.face4(at(u,h-.08,.14),at(w/2,3.73,.14),at(w/2,3.87,.14),at(u,h+.06,.14),white,out);
        solid.face4(at(u,h+.06,.14),at(w/2,3.87,.14),at(w/2,3.87,0),at(u,h+.06,0),dark,[0,1,0]);
    }
    const porch = recess(solid,f,next,edge,w,depth,.06,h,col);
    f.box((w+f.length)/2,h-.076,f.length-w,.076,.117,white,.044,solid);
    porch.box(.78,.62,1.02,2.07,.083,white,.054);
    porch.panel(.4,1.16,1.07,2.55,pane,.106);
    porch.box(1.49,2.16,.118,.217,.161,dark,.097);
    porch.box(1.49,2.2,.09,.138,.04,white,.188);
    f.box(w+.85,.06,1.7,.55,depth-.8,dark,-(depth+.8)/2,solid);
    f.box((w+1.7+f.length)/2,.06,f.length-w-1.7,.55,depth,dark,-depth/2,solid);
    for (let j=0;j<4;j++) {
        f.box(w+.85,.06,1.7,.1375*(j+1),.2,shadeRgb(col,.74),-.1-.2*j,solid);
        f.box(w+.85,.181+.1375*j,1.71,.022,.203,aluminium,-.1-.2*j);
    }
    for (const u of [w+1.7,f.length-.09]) f.box(u,.61,.104,h-.61,.113,white,-.061,solid);
    const span = f.length-w-1.79;
    f.box(w+1.7+span/2,1.47,span,.071,.107,white,-.061);
    for(let i=1;i<7;i++) f.box(w+1.7+i*span/7,.61,.041,.86,.046,col,-.061);
}
