// Lipscani and the adjoining streets. Keep the surveyed attachment points
// and the full line of lights. Share bulb and socket geometry across spans.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';

const sections=8, radius=.008, dark='#121212';

// One triangular cable with a continuous skin. The ends disappear into
// the wall brackets. No internal caps or seams between the short chords.
function wire() {
    const geometry=new THREE.BufferGeometry(), indices=[];
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array((sections+1)*9),3));
    for(let q=0;q<sections;q++)for(let side=0;side<3;side++){
        const i=q*3+side,j=q*3+(side+1)%3;
        indices.push(i,j,i+3,j,j+3,i+3);
    }
    geometry.setIndex(indices);
    return geometry;
}

function spanLamps({A,B,y},geometry,centres) {
    const dx=B.x-A.x,dz=B.z-A.z,span=Math.hypot(dx,dz);
    const sag=.18+span*.035, n=Math.max(4,Math.round(span/.55));
    const heights=[];
    for(let q=0;q<=sections;q++){
        const t=q/sections,x=A.x+dx*t,z=A.z+dz*t,h=y-Math.sin(t*Math.PI)*sag;
        heights.push(h);
        for(let j=0;j<3;j++){
            const a=j*Math.PI*2/3, offset=radius*Math.sin(a)/span;
            geometry.attributes.position.setXYZ(3*q+j,x-dz*offset,h+radius*Math.cos(a),z+dx*offset);
        }
    }
    geometry.computeVertexNormals();
    for(let q=1;q<n;q++){
        // Use the height on the actual chord, including on the longest spans.
        const t=q/n, i=Math.floor(t*sections);
        const h=heights[i]+(heights[i+1]-heights[i])*(t*sections-i);
        centres.push(A.x+dx*t,h,A.z+dz*t);
    }
}

export function hangLights(ctx,spans) {
    if(!spans.length)return;
    const bulbs=new THREE.MeshStandardMaterial({color:'#fff3d8',emissive:0xffc978,
        emissiveIntensity:.15,roughness:.25});
    bulbs.name='festoon-bulbs';
    Object.assign(bulbs.userData,{dayGlow:.15,nightGlow:3.2});
    const metal=new THREE.MeshStandardMaterial({color:dark,roughness:.42,metalness:.75});
    const glass=new THREE.OctahedronGeometry(.05,0).scale(.9,1.25,.9).translate(0,-.09,0);
    // Both collars end inside opaque geometry. The top enters the cable,
    // the wider bottom meets the glass under its top vertex.
    const socket=new THREE.CylinderGeometry(.007,.012,.052,3,1,true).translate(0,-.026,0);
    const cable=wire(), cells=new Map();
    for(const line of spans){
        const {A,B,y}=line, dx=A.x-B.x, dz=A.z-B.z, len=Math.hypot(dx,dz);
        // Small spatial batches allow the normal camera frustum test to
        // reject whole blocks. Assign both ends and all bulbs together.
        const key=Math.floor((A.x+B.x)/256)+','+Math.floor((A.z+B.z)/256);
        if(!cells.has(key))cells.set(key,{batch:new GeoBatch(),centres:[]});
        const {batch,centres}=cells.get(key);
        spanLamps(line,cable,centres);
        batch.add(cable,'metal',null,dark);
        for(const [p,s] of [[A,1],[B,-1]]){
            batch.box(p.x-s*dx/len*.12,y-.05,p.z-s*dz/len*.12,.05,.08,.24,
                '#1a1a1a','metal',Math.atan2(dx,dz));
        }
    }
    cable.dispose();
    const cables=new THREE.Group(),lamps=new THREE.Group();
    cables.name='festoon-cables';
    lamps.name='festoon-bulbs';
    const m=new THREE.Matrix4(), blocks=[];
    for(const {batch,centres} of cells.values()){
        const span=batch.build('span',{castShadow:false});
        cables.add(span);
        const lights=new THREE.InstancedMesh(glass,bulbs,centres.length/3);
        const bases=new THREE.InstancedMesh(socket,metal,lights.count);
        const wireGeometry=span.children[0].geometry;
        wireGeometry.computeBoundingBox();
        blocks.push({span,lights,bases,bounds:wireGeometry.boundingBox});
        lights.name='festoon-glass';
        bases.name='festoon-sockets';
        for(let i=0;i<centres.length;i+=3){
            m.makeTranslation(centres[i],centres[i+1],centres[i+2]);
            lights.setMatrixAt(i/3,m);
            bases.setMatrixAt(i/3,m);
        }
        for(const mesh of [lights,bases]){
            mesh.receiveShadow=true;
            mesh.computeBoundingSphere();
            lamps.add(mesh);
        }
    }
    ctx.add(cables);
    ctx.add(lamps);
    // Keep whole strings together. Even at a distance, the lit glass and
    // wires stay visible after dusk. The 24 mm collars are subpixel first.
    const eye=new THREE.Vector3();
    ctx.onUpdate((dt,s)=>{
        s.camera.getWorldPosition(eye);
        const lit=bulbs.emissiveIntensity>.2;
        for(const {span,lights,bases,bounds} of blocks){
            const distance=bounds.distanceToPoint(eye);
            bases.visible=distance<45;
            lights.visible=span.visible=lit || distance<120;
        }
    });
    (ctx.extras.sceneCleanups??=[]).push(()=>{for(const mesh of lamps.children)mesh.dispose()});
}
