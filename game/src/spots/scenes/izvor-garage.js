// The garage curve at the Strada Izvor gate. See research/izvor-garage.md.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { spotWallColour } from '../wall-review.js';

const source = 'w393036569';
const plan = [[-728.9,-163.5],[-765.2,-157.7],[-777.1,-154.3],[-787.2,-146.4],
    [-799,-129],[-806.4,-99.2],[-804.7,-75.1],[-800,-64.2],[-793.4,-48.7],
    [-781.6,-52.1],[-783.3,-66],[-790,-118.9],[-781,-135.8],[-771.4,-143.1],
    [-731.6,-149.9],[-631.7,-167.3],[-618.7,-169.4],[-602.9,-171.7],
    [-606.8,-191.9],[-625.4,-188.5],[-625.4,-180.1]];
const same = (poly,ref) => poly?.length===ref.length && poly.every(([x,z],i)=>x===ref[i][0] && z===ref[i][1]);
const silver='#b4b7b3', rim='#928e86', band='#72615a', plaster='#d5d1c4';

export function izvorGaragePlan(ctx) {
    if (ctx.data.id!=='buc-parliament' || ctx.skipBuildings.has(source)) return;
    const b=ctx.data.buildings.find(row=>row.id===source);
    if (b?.k!=='garages' || !same(b.poly,plan) || b.holes?.length || b.h!=null || b.lv!=null ||
        b.part || b.hasParts || b.minLv!=null || b.minH!=null || b.layer || b.rc || b.c || b.mat ||
        b.roof || b.roofTags || b.roofH!=null || b.estimatedRoof || b.estimatedHeight || b.estimatedLevels) return;
    const paint=spotWallColour(b);
    if (!paint) return;
    return {b,paint};
}

// One small, neutral running bond. The measured wall swatch supplies the
// tint. Mipmaps keep joints from sparkling when seen through the gate.
function brickMaterial() {
    const size=128, pixels=new Uint8Array(size*size*4);
    for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
        const col=(x+((y>>3)%2)*8)%size, ix=col>>4, iy=y>>3;
        const mortar=y%8===0 || col%16===0;
        const tone=(mortar?182:225+((ix*31+iy*17+ix*iy*3)%23))+(x*11+y*7)%7;
        pixels.set([tone,tone,tone,255],4*(size*y+x));
    }
    const map=new THREE.DataTexture(pixels,size,size);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.magFilter=THREE.LinearFilter;
    map.minFilter=THREE.LinearMipmapLinearFilter;
    map.generateMipmaps=true;
    map.needsUpdate=true;
    return new THREE.MeshStandardMaterial({map,roughness:.93,vertexColors:true});
}

// In this ring the edge's left normal in x,z is outside. Build the actual
// reveals from strips of masonry, so no dark cutouts share the front plane.
function elevation(batch,a,b,y,paint) {
    const dx=b[0]-a[0], dz=b[1]-a[1], w=Math.hypot(dx,dz);
    const c=dx/w, s=dz/w, yaw=Math.atan2(-s,c);
    const at=(u,h,d=0)=>[a[0]+u*c-d*s,y+h,a[1]+u*s+d*c];
    function panel(l,r,lo,hi,col,d=0) {
        if (r<=l || hi<=lo) return;
        const brick=col===paint;
        batch.quad(at(l,lo,d),at(r,lo,d),at(r,hi,d),at(l,hi,d),col,brick?'brick':'concrete',
            brick ? [l/1.92,lo/1.28,r/1.92,lo/1.28,r/1.92,hi/1.28,l/1.92,hi/1.28] : null);
    }
    function lip(lo,hi,d,col) {
        batch.box(...at(w/2,lo,d/2-.025),w,hi-lo,d+.05,col,'concrete',yaw);
    }
    function reveal(l,r,lo,hi,depth,colour) {
        const edge=[[l,lo],[r,lo],[r,hi],[l,hi]];
        for (let j=0;j<4;j++) {
            const p=edge[j], q=edge[(j+1)%4];
            batch.quad(at(...p),at(...q),at(...q,-depth),at(...p,-depth),
                j===0?'#b19985':j===2?'#57423b':'#805e53');
        }
        panel(l,r,lo,hi,colour,-depth);
    }
    return {w,panel,lip,reveal};
}

function screen({w,panel,reveal},i,paint) {
    // Dark windows and square air slots. The tall opening falls near
    // the left edge of the short chord facing the main approach.
    panel(0,w,3,3.56,paint);
    panel(0,w,6.62,9,paint);
    const n=Math.round(w/.895), step=w/n;
    for (let j=0;j<n;j++) {
        const l=j*step, r=l+step;
        if (j===0 || j===n-1) {panel(l,r,3.56,6.62,paint);continue;}
        const tall=i===2 && j===1, glazed=tall || j%3===2;
        const left=l+.115, right=tall?l+step*1.84:r-.115;
        if (tall) j++;
        panel(l,left,3.56,6.62,paint);
        panel(right,(j+1)*step,3.56,6.62,paint);
        if (glazed) {
            const low=tall?3.56:4.2;
            panel(left,right,3.56,low,paint);
            reveal(left,right,low,6.27,.17,tall?'#302c30':'#394046');
            panel(left,right,5.15,5.24,band,-.08);
            panel(left,right,6.27,6.62,paint);
        } else {
            for (let k=0;k<3;k++) {
                const h=3.56+k*1.02;
                panel(left,right,h,h+.26,paint);
                reveal(left,right,h+.26,h+.76,.145,'#56423f');
                panel(left,right,h+.76,h+1.02,paint);
            }
        }
    }
}

function doors({w,panel,reveal},low) {
    const n=Math.round(w/3.2), step=w/n;
    for (let i=0;i<n;i++) {
        const a=step*i, l=a+.31, r=a+step-.31;
        panel(a,l,low,2.4,plaster);
        panel(r,a+step,low,2.4,plaster);
        reveal(l,r,low,2.4,.16,i%3===0?'#545452':'#b1b5af');
        panel(l+.14,r-.14,1.65,2.19,'#475058',-.095);
        const m=(l+r)/2;
        panel(m-.04,m+.04,low,2.39,rim,-.055);
    }
    panel(0,w,2.4,3,plaster);
}

function garage(batch,ring,ground,paint) {
    // The roof datum for generic buildings is the highest point of the
    // footprint. Here that point is on the far uphill wing. Reference
    // the measured elevation to the gate-facing corner instead.
    const y=ground.heightAt(...ring[2]), top=y+10.7;
    let low=Infinity;
    for (const p of ring) low=Math.min(low,ground.heightAt(...p));
    low-=.75;
    for (let i=0;i<ring.length;i++) {
        const f=elevation(batch,ring[i],ring[(i+1)%ring.length],y,paint);
        const {panel,lip,w}=f, front=i<=4;
        if (i===1 || i===2) doors(f,low-y);
        else panel(0,w,low-y,3,plaster);
        if (i>=1 && i<=3) screen(f,i,paint);
        else panel(0,w,3,9,paint);
        lip(2.82,3,.12,band);
        lip(8.82,9,.15,'#795e53');
        panel(0,w,9,10.7,front?silver:'#a69a8a');
        lip(9,9.13,.21,rim);
        lip(10.52,10.7,.11,'#c4c6c3');
        if (front) {
            const n=Math.round(w/2.35);
            for (let j=1;j<n;j++) panel(w*j/n-.032,w*j/n+.032,9.13,10.52,rim,.06);
        }
    }
    // Divide the flat cap at the colour changes on the aerial. Diagonals
    // end at existing corners, including the notch by the eastern return.
    const cap=(indices,colour)=>batch.flat(indices.map(i=>ring[i]),top,colour);
    cap([0,1,2,3,4,11,12,13,14],'#635e59');
    cap([4,5,6,7,10,11],'#8e8983');
    cap([7,8,9,10],'#b6ae9c');
    cap([14,15,16,17,18,19,20,0],'#aca699');
    return {low,top};
}

function yard(ctx,ring) {
    const lane=ctx.data.ways.find(w=>w.id==='w393036915' && w.k==='service');
    const gate=ctx.data.ways.find(w=>w.id==='w666737667' && w.k==='service');
    if (!same(lane?.pts?.slice(4,14),[[-814.3,-98.1],[-812.6,-117.8],[-809.2,-137.4],
        [-802.7,-155.1],[-797.1,-167.2],[-794.2,-170.9],[-792.3,-173.4],[-782.9,-181.6],
        [-769.2,-188],[-742.2,-199.3]]) || !same(gate?.pts?.slice(-2),[[-802.9,-179.9],[-794.2,-170.9]])) return [];
    // The crescent of asphalt lies between the curved wall and the service
    // loop. Neither the public street nor the footway is part of this pad.
    ctx.painter.poly([...ring.slice(0,6),...lane.pts.slice(4,14)],'#787773','asphalt');
    const parked=[];
    for (const [i,u,kind,color] of [[1,4,'hatch',0x54565a],[1,8.4,'sedan',0xb6babb],
        [2,5.6,'hatch',0x353c3e],[2,10.2,'sedan',0x424b50]]) {
        const [x,z]=ring[i], [a,b]=ring[i+1], yaw=Math.atan2(x-a,b-z);
        const c=Math.cos(yaw), s=Math.sin(yaw);
        parked.push({x:x-s*u-3.82*c,z:z+c*u-3.82*s,kind,color,yaw:Math.atan2(-c,-s)});
    }
    return parked;
}

export function prepareIzvorGarage(ctx) {
    const review=izvorGaragePlan(ctx);
    if (!review) return;
    const {b,paint}=review;
    ctx.skipBuildings.add(b.id);
    ctx.exclude.push(b.poly);
    return ()=>{
        const batch=new GeoBatch();
        const {low,top}=garage(batch,b.poly,ctx.ground,paint);
        const group=batch.build('izvor-garage',{castShadow:false,matOverrides:{brick:brickMaterial()}});
        ctx.add(group);
        ctx.poly(b.poly,{holes:[],source:b.id,sources:[b.id],y0:low-30,y1:top});
        return yard(ctx,b.poly);
    };
}
