// North crossings of Piața Unirii. These OSM building parts are glass
// balustrades, with the long sides following the edges of the two paths.
import * as THREE from '../vendor/three.module.min.js';
import { WALL_TONES } from './building-wall-tones.js';
import { districtDecks } from './unirii-decks.js';

export const uniriiRails = new Set(['w1176591252','w1176591254','w1176591256','w1176591257',
    'w1176632027','w1176632028','w1176632029','w1176632030']);

const midpoint = (a,b) => [(a[0]+b[0])/2,(a[1]+b[1])/2];
const distance = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);
export function fitsRail(id, ring, height, material) {
    if (!uniriiRails.has(id) || ring?.length !== 4 || height !== 1.4 || material !== 'glass') return false;
    return ring.every((p,i) => {
        const d=distance(p,ring[(i+1)%4]);
        return i%2 ? d>.22 && d<.56 : d>7.25 && d<8.35;
    });
}

// Batch both crossings into one opaque mesh and one translucent mesh.
// Each pane has one optical surface at the centre of its stone shoe.
export function crossingRails(inputs, solid={pos:[],rgb:[]}) {
    const group=new THREE.Group();
    group.name='unirii-glass';
    const glass={pos:[],rgb:[]}, color=new THREE.Color();
    function quad(out,a,b,c,d,tint) {
        color.set(tint);
        for (const p of [a,b,c,a,c,d]) {
            out.pos.push(...p);
            out.rgb.push(color.r,color.g,color.b);
        }
    }
    const point=([x,z],h)=>[x,h,z];
    function band(ring,low,high,tint) {
        for (const [i,a] of ring.entries()) {
            const b=ring[(i+1)%4];
            quad(solid,point(a,low),point(b,low),point(b,high),point(a,high),tint);
        }
        quad(solid,...ring.map(p=>point(p,high)),tint);
    }
    for (const { ring, datum, low, tint } of inputs) {
        const a=midpoint(ring[0],ring[3]), b=midpoint(ring[1],ring[2]);
        const L=distance(a,b), ux=(b[0]-a[0])/L, uz=(b[1]-a[1])/L;
        const at=(x,z=0)=>[a[0]+ux*x-uz*z,a[1]+uz*x+ux*z];
        const strip=(x,y,w)=>[at(x,-w),at(y,-w),at(y,w),at(x,w)];
        band(ring,low,datum+.34,'#b4a998');
        band(ring,datum+.34,datum+.395,'#ded7c6');
        band(strip(0,L,.055),datum+.395,datum+.45,'#6b7270');
        const top=datum+1.4;
        band(strip(0,L,.022),top-.027,top,'#66999a');
        const p=(x,h)=>point(at(x),h);
        quad(glass,p(0,datum+.45),p(L,datum+.45),p(L,top-.027),p(0,top-.027),tint);
        for(let i=0;i<=6;i++){
            const x=L*i/6;
            band(strip(Math.max(0,x-.007),Math.min(L,x+.007),.013),datum+.45,top-.027,'#72a09f');
        }
    }
    for(const [data,isPane] of [[solid,false],[glass,true]]){
        const {pos,rgb}=data;
        const geo=new THREE.BufferGeometry();
        geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
        geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
        geo.computeVertexNormals();
        const mat=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:true,
            roughness:isPane ? .12 : .84, transparent:isPane, opacity:isPane ? .34 : 1, depthWrite:!isPane});
        mat.forceSinglePass=true;
        const mesh=new THREE.Mesh(geo,mat);
        mesh.name=group.name+(isPane?':panes':':stone');
        if(isPane)mesh.renderOrder=3;
        group.add(mesh);
    }
    return group;
}

export function districtRails(group, buildings, collision) {
    const rails=buildings.filter(b=>!b.skip && !b.minH && !b.holes?.length &&
        fitsRail(b.sourceId,b.ring,b.h,b.material));
    if (!rails.length) return;
    const decks = rails.length===uniriiRails.size && new Set(rails.map(b=>b.sourceId)).size===uniriiRails.size
        ? districtDecks(rails,collision) : undefined;
    const mesh=crossingRails(rails.map(b=>({ring:b.ring,datum:0,low:-.15,
        tint:b.sourceColour || WALL_TONES[b.sourceId] || '#acccca'})),decks);
    group.add(mesh);
    for(const b of rails){
        const [x,z]=b.c, r=Math.max(...b.ring.map(([u,v])=>Math.hypot(u-x,v-z)));
        collision.push({x,z,r,poly:b.ring,holes:[],sourceId:b.sourceId,minH:0,h:b.h,
            angle:0,hw:(b.x1-b.x0)/2,hd:(b.z1-b.z0)/2});
    }
    return { records:new Set(rails), triangles:mesh.children.reduce((n,o)=>n+o.geometry.attributes.position.count/3,0) };
}
