// Four open porticoes of the National Cathedral. The source shapes describe
// their eaves, including the two asymmetric returns at the western gate.
// Photographs, bay counts and estimated sections in research/cathedral-porticoes.md.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, polyArea } from '../kit.js';
import { spotWallColour } from '../wall-review.js';

const specs = [
    ['w1223607028',21,1098.355,-735.4,98.6],
    ['w1223607029',21,1098.255,-824.5,196.7],
    ['w1444771641',23,-581.86,-865.7,110.5],
    ['w1444771642',23,583.45,-896.5,152.6],
];
const mix = (a,b,t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const distance = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);
const xyz = ([x,z],h) => [x,h,z];
const gold='#dfb566', edge='#b78b47', limestone='#d4c5ad';
const frame = (a,b) => {
    const span=distance(a,b), dx=(b[0]-a[0])/span, dz=(b[1]-a[1])/span;
    const point=(u,v)=>[a[0]+dx*u-dz*v,a[1]+dz*u+dx*v];
    return {span,point,yaw:Math.atan2(-dz,dx)};
};

export function porticoPlan(data) {
    if (data.id!=='buc-parliament') return;
    const rows=specs.map(([id])=>data.buildings.find(b=>b.id===id));
    for (const [i,b] of rows.entries()) {
        const [,n,area,x,z]=specs[i];
        if (!b || b.k!=='yes' || b.lv!=null || b.h!=null || b.part || b.hasParts || b.holes?.length ||
            b.minH!=null || b.minLv!=null || b.roofTags || b.roof || b.roofH!=null ||
            b.estimatedHeight!=null || b.poly.length!==n || distance(b.poly[0],[x,z])>.01 ||
            Math.abs(polyArea(b.poly)-area)>.01) return;
    }
    return rows;
}

// Use both original rows of supports. The outside of a bend has the longer arc.
function evenPoints(line,count) {
    const s=[0];
    for(let i=1;i<line.length;i++) s.push(s.at(-1)+distance(line[i-1],line[i]));
    let j=1;
    return Array.from({length:count+1},(_,i)=>{
        const d=s.at(-1)*i/count;
        while(j<s.length-1 && s[j]<d) j++;
        return mix(line[j-1],line[j],(d-s[j-1])/(s[j]-s[j-1]));
    });
}

function bay(B,a,b,y,spring,top,depth,colour,post) {
    const {span,point}=frame(a,b);
    const radius=(span-post)/2, h=Math.min(radius,top-spring-.35);
    const faces=span>6?14:9;
    // Front, back and soffit share an ellipse. The open arch is empty space.
    const arc=i=>[i===-1?0:i>faces?span:span/2-radius*Math.cos(i*Math.PI/faces),
        y+spring+(i>0 && i<faces?h*Math.sin(i*Math.PI/faces):0)];
    for (let j=-1;j<=faces;j++) {
        const [l,yl]=arc(j),[r,yr]=arc(j+1);
        const lf=point(l,depth/2), rf=point(r,depth/2), lb=point(l,-depth/2), rb=point(r,-depth/2);
        B.quad(xyz(lf,yl),xyz(rf,yr),xyz(rf,y+top),xyz(lf,y+top),colour,'stone');
        B.quad(xyz(rb,yr),xyz(lb,yl),xyz(lb,y+top),xyz(rb,y+top),colour,'stone');
        if (j>=0 && j<faces) B.quad(xyz(lb,yl),xyz(rb,yr),xyz(rf,yr),xyz(lf,yl),limestone,'stone');
    }
}

function post(ctx,B,id,[x,z],y,c) {
    B.box(x,y-.25,z,.98,.72,.98,limestone,'stone');
    B.box(x,y+.47,z,1,.14,1,c,'stone');
    B.cyl(x,y+.61,z,.38,3.92,c,'stone',9,.81);
    B.cyl(x,y+4.53,z,.34,.4,limestone,'stone',8,1.46);
    B.box(x,y+4.93,z,1.03,.22,1.03,c,'stone');
    ctx.circle(x,z,.5,5.2,{source:id,y0:y-.3,y1:y+5.15});
}

function gallery(ctx,B,id,rows,y,c) {
    const colour=['#d6ac5f','#e2bb70','#e9c681','#dcb36d'];
    const n=rows[0].length-1;
    for (const row of rows) {
        row.forEach((p,i)=>{
            post(ctx,B,id,p,y,c);
            if (i) bay(B,row[i-1],p,y,5.13,7.54,.85,c,.69);
        });
    }
    const ridge=rows[0].map((p,j)=>mix(p,rows[1][j],.5));
    for (let j=0;j<=n;j++) {
        const {span,yaw}=frame(rows[0][j],rows[1][j]);
        const [x,z]=ridge[j];
        B.box(x,y+7.25,z,span,.32,.38,c,'stone',yaw);
    }
    for(const side of [0,1]) {
        const eaves=rows[side].map((p,i)=>mix(p,ridge[i],-.22));
        for(let i=0;i<=n;i++) {
            B.rod(xyz(eaves[i],y+7.92),xyz(ridge[i],y+10.83),.075,edge,'gilt',5);
            if (!i) continue;
            const e0=eaves[i-1], e1=eaves[i], r0=ridge[i-1], r1=ridge[i];
            B.quad(xyz(e0,y+7.89),xyz(e1,y+7.89),xyz(r1,y+10.8),xyz(r0,y+10.8),colour[(i+side)%4],'gilt');
            B.quad(xyz(e0,y+7.71),xyz(e1,y+7.71),xyz(e1,y+7.89),xyz(e0,y+7.89),edge,'gilt');
            // Close the two triangular ridge ends where the last bay
            // meets a tower or turns towards the square end of a wing.
            if (i===n || i===1) {
                const j=i===1?0:n;
                const a=xyz(eaves[j],y+7.85), b=xyz(ridge[j],y+7.85), t=xyz(ridge[j],y+10.8);
                B.quad(a,b,t,xyz(mix(ridge[j],eaves[j],.016),y+10.76),gold,'gilt');
            }
        }
    }
}

function tower(ctx,B,id,center,y,yaw,c,tall) {
    const [x,z]=center, cos=Math.cos(yaw), sin=Math.sin(yaw);
    const p=(u,v)=>[x+cos*u+sin*v,z-sin*u+cos*v];
    const spring=tall?7.45:6.1, top=spring+4.24, cap=tall?17.25:11.12;
    const corners=[p(-4.72,-4.72),p(4.72,-4.72),p(4.72,4.72),p(-4.72,4.72)];
    for(const [i,a] of corners.entries()) {
        const [u,v]=a;
        B.box(u,y-.28,v,2.5,.96,2.5,limestone,'stone',yaw);
        B.box(u,y+.68,v,2.25,spring-.65,2.25,c,'stone',yaw);
        B.box(u,y+spring-.42,v,2.58,.42,2.58,limestone,'stone',yaw);
        ctx.box(u,v,1.18,1.18,yaw,{source:id,y0:y-.28,y1:y+spring});
        bay(B,a,corners[(i+1)%4],y,spring,top,2.25,c,2.25);
    }
    B.box(x,y+top-.03,z,12.16,.42,12.16,limestone,'stone',yaw);
    if (tall) {
        B.box(x,y+top+.39,z,10.88,cap-top-.39,10.88,c,'stone',yaw);
        for(let i=0;i<4;i++) {
            const angle=yaw+i*Math.PI/2;
            for (const offset of [-2.15,0,2.15]) {
                const u=x+Math.sin(angle)*5.45+Math.cos(angle)*offset;
                const v=z+Math.cos(angle)*5.45-Math.sin(angle)*offset;
                B.box(u,y+13.28,v,.97,2.47,.18,limestone,'stone',angle);
                B.box(u,y+13.47,v,.67,2.08,.21,'#574e48','stone',angle);
                B.cyl(u,y+15.55,v,.49,.18,limestone,'stone',10,1,Math.PI/2,0,-angle);
                B.cyl(u,y+15.55,v,.34,.21,'#574e48','stone',10,1,Math.PI/2,0,-angle);
            }
        }
    }
    B.box(x,y+cap-.49,z,11.84,.52,11.84,c,'stone',yaw);
    B.box(x,y+cap,z,12.56,.23,12.56,edge,'gilt',yaw);
    ctx.box(x,z,6,6,yaw,{source:id,y0:y+top,y1:y+cap+5});
    // Fluted octagonal caps, curving through three slopes into a finial.
    const stages=[[6.06,.2],[5.04,2.04],[3.1,3.56],[.43,4.74]];
    const ring=(i,j)=>{
        const a=i*Math.PI/4+Math.PI/8, [r,h]=stages[j];
        return xyz(p(r*Math.sin(a),r*Math.cos(a)),y+cap+h);
    };
    for (let i=0;i<8;i++) for(let j=1;j<4;j++) {
        const a=ring(i,j-1), b=ring(i,j);
        B.quad(a,b,ring(i+1,j),ring(i+1,j-1),i%2?gold:'#e5bc6f','gilt');
        B.rod(a,b,.105,edge,'gilt',5);
    }
    B.cyl(x,y+cap+4.65,z,.56,.5,gold,'gilt',8,.6);
    B.cyl(x,y+cap+5.15,z,.094,1.85,edge,'gilt',6);
    B.box(x,y+cap+6.22,z,.19,.17,1.08,gold,'gilt',yaw);
}

function longWing(ctx,B,b,y,c) {
    const p=b.poly, {span,point,yaw}=frame(p[5],p[6]);
    const rows=[.64,11.45].map(v=>evenPoints([point(0,v),point(span,v)],13));
    gallery(ctx,B,b.id,rows,y,c);
    for (const u of [-6.1,span+6.1]) {
        tower(ctx,B,b.id,point(u,1.6),y,yaw,c,false);
        // A narrower rear return joins the roof to the projecting pavilion.
        const [x,z]=point(u,10.16);
        B.box(x,y-.28,z,7.66,8.16,5.6,c,'stone',yaw);
        B.box(x,y+7.92,z,8.14,.22,5.99,edge,'gilt',yaw);
        ctx.box(x,z,3.83,2.8,yaw,{source:b.id,y0:y-.28,y1:y+8.14});
    }
}

function curvedWing(ctx,B,b,y,c,south) {
    // The southern way begins six vertices earlier and winds in reverse.
    const p=south?b.poly.slice(6).concat(b.poly.slice(0,6)):b.poly;
    const inner=evenPoints([20,21,22,0,1,2,3].map(i=>p[i]),8);
    const outer=evenPoints([13,12,11,10,9,8,7,6].map(i=>p[i]),8);
    const rows=[.065,.935].map(t=>inner.map((a,i)=>mix(a,outer[i],t)));
    gallery(ctx,B,b.id,rows,y,c);
    const U=rows[0].at(-1), V=rows[1].at(-1);
    const end=[U,mix(p[3],p[4],.5),p[4],mix(p[4],p[5],.5),p[5],V];
    for (let i=1;i<end.length;i++) {
        const q=end[i];
        if (i<end.length-1) post(ctx,B,b.id,q,y,c);
        bay(B,end[i-1],q,y,5.13,7.54,.85,c,.69);
    }
    const r=mix(U,V,.5), e=mix(p[4],p[5],.5);
    for (const [a,k] of [[U,p[4]],[V,p[5]]]) {
        B.quad(xyz(a,y+7.89),xyz(k,y+7.89),xyz(e,y+10.81),xyz(r,y+10.81),gold,'gilt');
        B.rod(xyz(k,y+7.91),xyz(e,y+10.84),.08,edge,'gilt',5);
    }
    B.quad(xyz(p[4],y+7.89),xyz(p[5],y+7.89),xyz(mix(e,p[5],.025),y+10.81),xyz(mix(e,p[4],.025),y+10.81),edge,'gilt');
    const yaw=frame(p[19],p[20]).yaw;
    tower(ctx,B,b.id,mix(p[14],p[20],.5),y,yaw,c,true);
    const [x,z]=mix(p[16],p[18],.5);
    B.box(x,y+7.91,z,7.2,.25,7.28,edge,'gilt',yaw);
    const canopy=[16,17].map(i=>mix(p[i],[x,z],.15));
    for (const q of canopy) {
        post(ctx,B,b.id,q,y,c);
        B.box(q[0],y+5.12,q[1],.87,2.43,.87,c,'stone',yaw);
    }
    bay(B,canopy[0],canopy[1],y,5.13,7.54,.85,c,.87);
}

export function preparePorticoes(ctx,y) {
    const wings=porticoPlan(ctx.data);
    if (!wings || wings.some(b=>ctx.skipBuildings.has(b.id) || !spotWallColour(b))) return;
    const [n,s,nw,sw]=wings.map(b=>b.poly);
    const court=[n[19],n[14],nw[4],nw[5],nw[11],nw[14],nw[16],nw[17],
        sw[22],sw[0],sw[20],sw[17],sw[11],sw[10],s[19],s[14],s[8],n[2]];
    ctx.ground.flatten(court,y,10);
    ctx.exclude.push(court);
    wings.forEach(b=>ctx.skipBuildings.add(b.id));
    return ()=>{
        ctx.painter.poly(court,'#b8b2a8','slab');
        ctx.painter.line([mix(nw[17],sw[0],.5),[-714,152]],3.3,'#a59f96','slab');
        ctx.painter.line([mix(n[9],nw[3],.5),mix(s[2],sw[9],.5)],2.6,'#dfd6c6','slab');
        const B=new GeoBatch();
        for(const [i,b] of wings.entries()) {
            const c=spotWallColour(b);
            // The exact OSM ring is overhead. Collision at walking height
            // belongs to the individual piers, leaving the aisles open.
            B.prism(b.poly,y+7.5,y+7.9,limestone,'stone',{bottom:true});
            ctx.poly(b.poly,{source:b.id,sources:[b.id],y0:y+7.5,y1:y+10.8});
            if (i<2) longWing(ctx,B,b,y,c);
            else curvedWing(ctx,B,b,y,c,i===3);
        }
        const material=(roughness,metalness)=>new THREE.MeshStandardMaterial({
            side:THREE.DoubleSide,vertexColors:true,roughness,metalness});
        const group=B.build('cathedral-porticoes',{matOverrides:{stone:material(.9,0),gilt:material(.45,.4)}});
        group.userData.sources=wings.map(b=>b.id);
        ctx.add(group);
    };
}
