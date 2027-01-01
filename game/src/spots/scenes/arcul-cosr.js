// COSR, 20A Alexandru Constantinescu. See research/arcul-cosr.md.
// Keep the assembled OSM solids. Re-skin just the photographed street and
// entrance faces, before the generic window shader is applied to the rest.
import { Color, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, inPoly, rng } from '../kit.js';
import { spotWallColour } from '../wall-review.js';

const front = [[-187.6,-175.2],[-186.3,-174.6],[-172.2,-167.7],[-166.9,-165.1],
    [-164.8,-169],[-161.9,-172.3],[-159.3,-174.6],[-154.9,-176.5],[-151.4,-177.1],
    [-147,-177.4],[-142.4,-176.4],[-138,-174],[-134.5,-170.8],[-131.9,-167.5],[-130.9,-164.8],[-129.9,-162]];
const entry = [front[2],[-165.9,-171.9],[-163,-175.5],[-161.1,-176.9],[-157.2,-178.7],
    [-153.6,-179.8],[-137.7,-184.1],[-131.3,-172.9],[-129.6,-170.2]];
const westReturn = [[-172.3,-180.7],[-169.4,-172.7],front[3]];
const lengths = [0];
for(let i=1;i<front.length;i++) lengths.push(lengths[i-1]+Math.hypot(front[i][0]-front[i-1][0],front[i][1]-front[i-1][1]));
const width = lengths.at(-1);
const exact = (a,b) => b && a[0]===b[0] && a[1]===b[1];

// All seven OSM parts have the same datum. The source assembler has already
// clipped the 50 cm overlap between the spandrel and the upper volumes.
function elevation(ctx) {
    const parts = ctx.extras.buildings.sourceMembers, faces = [];
    const pier = parts.find(m=>m.source==='w1480159853');
    if(!pier)return;
    const base = pier.top-4;
    for(const [id,points,start,end,offset,step,h,low,high] of [
        ['w1480159853',front,0,1,0,1,4,null,4],
        ['w1480159852',front,1,2,0,1,4,null,4],
        ['w1480159855',front,0,15,0,1,5,4,5],
        ['w1480159856',front,0,2,4,-1,13,5,13],
        ['w1480159861',westReturn,0,2,0,1,12.5,5,12.5],
        ['w1480159861',front,3,15,2,1,12.5,5,12.5],
        ['w1480159862',westReturn,0,2,0,1,13,12.5,13],
        // The cap bridges the last two short facets in a single chord.
        ['w1480159862',front,3,14,2,1,13,12.5,13],
        ['w1480159851',entry,0,8,0,1,4,.1,4],
    ]) {
        const b=ctx.data.buildings.find(r=>r.id===id), m=parts.find(r=>r.source===id);
        if(!b?.part || b.h!==h || b.c || ctx.skipBuildings.has(id) || !m || m.residual ||
            Math.abs(m.top-base-h)>.001 || !spotWallColour(b))return;
        const glass = id==='w1480159852'||id==='w1480159851';
        if(glass ? b.mat!=='glass' : b.mat!=null)return;
        let startM=points===front?lengths[start]:0;
        for(let i=start;i<end;i++) {
            const last=id==='w1480159862'&&i===13?15:i+1;
            const j=offset+(i-start)*step, a=points[i], z=points[last];
            if(!exact(a,m.footprint[j])||!exact(z,m.footprint[j+step]))return;
            const endM=points===front ? lengths[last] : startM+Math.hypot(z[0]-a[0],z[1]-a[1]);
            faces.push({a,z,startM,endM,glass,
                y0:low===null?m.minHeight:base+low,y1:base+high,col:spotWallColour(b)});
            startM=endM;
        }
    }
    return {base,faces};
}

// Match whole quads in the visit's own façade batches. Both ends and both
// height limits must match exactly at GPU precision. Commit only if each
// planned face occurs once, leaving unrelated or revised geometry untouched.
function findQuads(group,faces) {
    const edits=[], pending=new Map();
    const key=(x,z,u,v,y)=>[x,z,u,v,y].map(Math.fround).join(',');
    for(const f of faces) {
        pending.set(key(...f.a,...f.z,f.y0),f);
        pending.set(key(...f.z,...f.a,f.y0),f);
    }
    const found=new Set();
    for(const mesh of group.children) {
        if(!mesh.name.startsWith('osm-buildings:f-'))continue;
        const g=mesh.geometry,p=g.attributes.position, index=g.index.array, cuts=[];
        for(let k=0;k+5<index.length;k+=3) {
            if(index[k+3]!==index[k])continue;
            const n=index[k], x=p.getX(n), z=p.getZ(n);
            if(x < -188 || x > -129 || z < -185 || z > -161)continue;
            const f=pending.get(key(x,z,p.getX(n+1),p.getZ(n+1),p.getY(n)));
            if(!f)continue;
            const end=(i,[u,v],y)=>p.getX(i)===Math.fround(u)&&p.getZ(i)===Math.fround(v)&&p.getY(i)===Math.fround(y);
            const [a,b]=end(n,f.a,f.y0)?[f.a,f.z]:[f.z,f.a];
            if(!end(n+1,b,f.y0)||!end(n+2,b,f.y1)||!end(n+3,a,f.y1))continue;
            if(found.has(f))return;
            found.add(f);
            cuts.push(k);
        }
        if(cuts.length)edits.push({g,index,cuts});
    }
    if(found.size===faces.length)return edits;
}

function cladding() {
    // Continuous distance along the folded frontage. Mipmaps filter the
    // fine joints at a distance, including across OSM part boundaries.
    const sheet=canvas(2048,384), g=sheet.getContext('2d'), r=rng(162545079);
    g.fillStyle='#fff';g.fillRect(0,0,2048,384);
    for(let i=0;i<112;i++) {
        const x=i*2048/112;
        g.fillStyle='rgba(80,72,60,.25)';g.fillRect(x,0,.68,384);
        for(let j=0;j<8;j++) {
            g.fillStyle='rgba(113,99,86,'+(r()*.06)+')';g.fillRect(x,j*48,2048/112,48);
        }
    }
    for(let i=1;i<8;i++) {
        g.fillStyle='rgba(53,52,53,.67)';g.fillRect(0,i*48,2048,1);
        g.fillStyle='rgba(102,100,100,.18)';g.fillRect(0,i*48+1,2048,1);
    }
    const mid=2048*(lengths[3]+width)/(2*width);
    g.textAlign='center';g.font='bold 41px Arial, sans-serif';
    g.shadowOffsetY=3;g.shadowColor='rgba(33,28,32,.35)';g.shadowBlur=2;
    g.fillStyle='#4566a3';
    g.fillText('COMITETUL OLIMPIC SI SPORTIV ROMAN',mid,280);
    g.fillText('MUZEUL SPORTULUI',mid,328);
    g.shadowColor='transparent';g.fillStyle='#f3f5fa';
    g.beginPath();g.roundRect(mid-27,104,54,132,6);g.fill();
    g.strokeStyle='#526277';g.stroke();
    for(const [i,c] of ['#293672','#e6af40','#c13231'].entries()) {
        g.fillStyle=c;g.fillRect(mid-21+i*14,124-i*3,14,34);
    }
    g.fillStyle='#405b89';g.fillRect(mid-27,162,54,19);
    g.font='bold 10px Arial';g.fillStyle='white';g.fillText('ROMÂNIA',mid,175);
    for(const [i,c] of ['#2765af','#191b1d','#bd353e','#c79d30','#338661'].entries()) {
        g.strokeStyle=c;g.beginPath();g.arc(mid-14+14*(i%3)+(i>2?7:0),200+(i>2?7:0),7.5,0,2*Math.PI);g.stroke();
    }
    return new MeshStandardMaterial({map:canvasTexture(sheet),vertexColors:true,roughness:.73});
}

// The glazing sits behind narrow projecting mullions. No window quads,
// plinth or shadow planes remain under the replacement.
function glazing(batch,{a,z,y0,y1,col},grade) {
    const L=Math.hypot(z[0]-a[0],z[1]-a[1]), u=(z[0]-a[0])/L,v=(z[1]-a[1])/L;
    const n=Math.max(1,Math.round(L/1.66)),w=L/n, sill=Math.max(y0,grade+.1);
    const pt=(s,y,d=0)=>[a[0]+u*s-v*d,y,a[1]+v*s+u*d];
    const frame='#334348', base=new Color(col);
    if(sill>y0)batch.quad(pt(0,y0),pt(L,y0),pt(L,sill),pt(0,sill),frame,'paint');
    for(let i=0;i<n;i++) {
        const lo=base.clone().multiplyScalar(.38+.055*(i%3)), hi=base.clone().multiplyScalar(1.03+.04*(i%2));
        const l=i*w+(i===0 ? .052 : .026), r=(i+1)*w-(i===n-1 ? .052 : .026);
        batch.quad(pt(l,sill+.08),pt(r,sill+.08),pt(r,y1-.08),pt(l,y1-.08),(_,y)=>y>sill+.1?hi:lo,'glass');
    }
    const frameAt=(s,y,width,h)=>batch.box(...pt(s,y,.027),width,h,.054,frame,'paint',Math.atan2(-v,u));
    for(const y of [sill,y1-.08])frameAt(L/2,y,L,.08);
    for(let i=0;i<=n;i++)frameAt(i===0 ? .026 : i===n ? L-.026 : i*w,sill+.08,.052,y1-sill-.16);
}

export function addCosr(ctx) {
    if(ctx.data.id!=='arcul-de-triumf')return;
    const plan=elevation(ctx);
    if(!plan)return;
    const {faces,base}=plan, buildings=ctx.extras.buildings, edits=findQuads(buildings.group,faces);
    if(!edits)return;
    const batch=new GeoBatch(),columns=[];
    for(const face of faces) {
        const {a,z,y0,y1,col,glass}=face;
        if(glass) {
            glazing(batch,face,Math.max(ctx.ground.heightAt(...a),ctx.ground.heightAt(...z)));
            continue;
        }
        const point=([x,z],y)=>[x,y,z];
        const l=face.startM/width,r=face.endM/width,v=(y0-base-4)/9,V=(y1-base-4)/9;
        batch.quad(point(a,y0),point(z,y0),point(z,y1),point(a,y1),col,
            y1<=base+4?'paint':'panels',[l,v,r,v,r,V,l,V]);
    }
    for(let i=3;i<15;i++) {
        const [x,z]=front[i], [X,Z]=front[i+1], L=lengths[i+1]-lengths[i];
        const cx=(x+X)/2+(Z-z)*.38/L, cz=(z+Z)/2-(X-x)*.38/L;
        batch.cyl(cx,base+.1,cz,.2,3.9,'#e4dfd2','paint',10);
        columns.push([cx,cz]);
    }
    const group=batch.build('cosr',{matOverrides:{panels:cladding()}});
    for(const {g,index,cuts} of edits) {
        let read=0,write=0;
        for(const i of cuts) {
            index.copyWithin(write,read,i);
            write+=i-read;read=i+6;
        }
        index.copyWithin(write,read);
        g.setIndex(Array.from(index.subarray(0,write+index.length-read)));
    }
    buildings.tris-=faces.length*2;
    group.userData.noFloor=true;
    ctx.add(group);
    for(const [x,z] of columns)ctx.circle(x,z,.2,3.9);
    return 'n2634652560'; // the museum name belongs on the curve, not on the glass
}

// The 10 cm threshold is a mapped building part. The sett apron in front
// is visible in both June views but has no separate polygon in the extract.
// Keep this estimate inside the sports grounds and clear of the sidewalk.
export function cosrCourt(ctx,onRoad) {
    const slab=ctx.extras.buildings.sourceMembers.find(m=>m.source==='w1480159863');
    const curve=front.slice(3);
    if(!slab || slab.residual || !curve.every((p,i)=>exact(p,slab.footprint[i+1])) ||
        !ctx.data.buildings.some(b=>b.id===slab.source && b.h===.1 && b.part))return;
    const apron=[...curve,[-131.5,-157],[-138.4,-153],[-149.7,-154],[-159.5,-157],[-166.3,-161]];
    if(apron.some(([x,z])=>onRoad(x,z,4)) || curve.some(([x,z])=>onRoad(x,z,6)))return;
    // Join the edge of the raised portico without changing its datum or
    // grading the full court. The ordinary terrain shader provides setts.
    ctx.ground.corridor(curve,4,3.4,()=>slab.top-.04);
    ctx.painter.poly(apron,'#aa9990','cobble');
    ctx.painter.line(curve,.78,'#d0c3ae','slab',{cap:'butt'});
    for(const t of ctx.trees) {
        if(!inPoly(t.x,t.z,apron))continue;
        ctx.painter.circle(t.x,t.z,1.04,'#76695e','slab');
        ctx.painter.circle(t.x,t.z,.89,'#576443','grass');
    }
    return apron;
}
