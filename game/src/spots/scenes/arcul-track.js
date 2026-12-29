// The outer terrain atlas has fewer than one texel per lane. Drape one
// continuous band over the actual terrain triangles so all eight lanes
// stay legible on the two bends. References in research/bucharest-spots.md.
import * as THREE from '../../../vendor/three.module.min.js';
import { canvas, canvasTexture, inPoly, lerp, offsetPolyline, polyArea, rng } from '../kit.js';

export function athleticsTrack(data) {
    return data.areas.find(a=>a.id==='r11767145' && a.leisure==='track' &&
        a.holes?.length===1 && a.holes[0].length>=12);
}

function rubber() {
    const c=canvas(512,128), g=c.getContext('2d'), random=rng(351);
    g.fillStyle='#ad4f40';
    g.fillRect(0,0,c.width,c.height);
    for (let i=0;i<8;i++) {
        g.fillStyle='rgba(89,41,28,.12)';
        g.fillRect(i*64+17,0,30,128);
    }
    for (let j=0;j<3500;j++) {
        g.fillStyle=random()<.5?'#bb604f':'#954636';
        g.fillRect(random()*512,random()*128,1,1);
    }
    g.fillStyle='#efe9d6';
    const w=64*.05/1.22;
    for (let i=0;i<=8;i++) g.fillRect(i*64-w/2,0,w,128);
    return canvasTexture(c,{repeat:true});
}

export function drawAthleticsLanes(ctx) {
    const track=athleticsTrack(ctx.data);
    if (!track) return;
    const ring=track.holes[0], inner=polyArea(ring)<0 ? ring : [...ring].reverse();
    // Pad the closed ring before taking tangents. At the tight north end
    // the mapped edge leaves less than 8 × 1.22 m, so fit only those bays.
    const outer=offsetPolyline([inner.at(-1),...inner,inner[0]],8*1.22).slice(1,-1);
    const n=inner.length, pos=[], uv=[], index=[];
    const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
    for (let i=0;i<n;i++) {
        const j=(i+1)%n;
        for (let k=0;k<15;k++) {
            const mid=mix(outer[i],outer[j],.5);
            if ([outer[i],mid,outer[j]].every(p=>inPoly(...p,track.poly))) break;
            outer[i]=mix(outer[i],inner[i],.01);
            outer[j]=mix(outer[j],inner[j],.01);
        }
    }
    let distance=0;
    for (let i=0;i<n;i++) {
        const j=(i+1)%n;
        const length=Math.hypot(inner[j][0]-inner[i][0],inner[j][1]-inner[i][1]);
        const steps=Math.max(1,Math.ceil(length/1.5));
        for (let k=0;k<steps+(j===0?1:0);k++) {
            const t=k/steps, a=mix(inner[i],inner[j],t), b=mix(outer[i],outer[j],t);
            for (let lane=0;lane<=8;lane++) {
                const [x,z]=mix(a,b,lane/8), v=pos.length/3;
                pos.push(x,ctx.ground.drawnHeightAt(x,z)+.04,z);
                uv.push(lane/8,(distance+t*length)/2.44);
                if (v>=9 && lane<8) index.push(v-9,v-8,v,v,v-8,v+1);
            }
        }
        distance+=length;
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({map:rubber(),roughness:.88}));
    mesh.name='iolanda-track';
    mesh.userData.sourceId=track.id;
    mesh.receiveShadow=true;
    ctx.add(mesh);
}
