// The two nested multipolygons omitted by a ways-only water pass.
// Survey, photo directions and limits in research/bucur-fountain.md.
import * as THREE from '../../vendor/three.module.min.js';
import { centre, decks, lowerPool, upperPool, plinth, stoneEdge, nozzles } from './bucur-plan.js';
import { offset } from './kit.js';
import { WALL_TONES } from '../building-wall-tones.js';

const cx=centre[0], cz=centre[1];
const limestone='#e0cfae', edge='#efe1c4', flute='#ae9c82', trim='#7f735c', tile='#69afae';
const tau=2*Math.PI;

// Replace the four source parts together or leave their native profiles intact.
// A changed height, outline or new courtyard needs a fresh fit.
export function bucurFits(parts) {
    if(!parts)return true; // stand-alone landmark gallery
    for(const [id,plan] of Object.entries(decks)){
        if(parts[id]?.length!==1)return false;
        const p=parts[id][0], collar=id==='w1176895996'||id==='w1176895997';
        if(p.h!==(id==='w1176895995'?1.4:1.7) || p.minH!==(collar?1.4:0) ||
            p.holes?.length || p.ring.length!==plan.length ||
            !plan.every(([x,z])=>p.ring.some(([u,v])=>Math.hypot(x-u,z-v)<.012)))return false;
    }
    return true;
}

function turnedStone(b) {
    // Flared base at w1176896690 and three progressively smaller bowls.
    // The first bowl finishes at the mapped 4 m. The finial reaches n1423222582's 6 m.
    b.ring(plinth,1.7,1.84,limestone);
    b.cap(plinth,1.84,edge);
    const point=(r,y,k)=>[cx+r*Math.sin(tau*k/40),y,cz+r*Math.cos(tau*k/40)];
    const profile=[
        [1.84,1.33,edge],[1.92,1.33,limestone],[1.97,1.22,flute],[2.03,1.21,edge],
        [2.14,1.06,flute],[2.18,1.05,limestone],[2.26,1.04,trim],[2.31,.86,edge],
        [2.45,.68,flute],[2.51,.72,limestone],[2.61,.72,edge],[2.66,.58,limestone],
        [3.07,.58,flute],[3.22,.84,limestone],[3.29,1.03,trim],[3.35,1.05,flute],
        [3.55,2.19,flute],[3.65,2.75,limestone],[3.76,3.13,flute],[3.86,3.16,edge],
        [3.9,3.11,limestone],[4,3.05,'#bf8b64'],[4,2.84,'#d3aa81'],[3.94,2.78,trim],
        [3.94,.55,flute],[4.03,.53,edge],[4.15,.33,limestone],[4.43,.33,flute],
        [4.51,.48,edge],[4.57,.62,flute],[4.68,1.52,flute],[4.76,1.76,limestone],
        [4.85,1.76,edge],[4.85,1.59,'#d8b371'],[4.82,1.53,'#b18c4e'],[4.82,.35,flute],
        [4.91,.24,edge],[5.17,.24,limestone],[5.22,.31,flute],[5.28,.39,limestone],
        [5.4,.84,flute],[5.48,.87,edge],[5.48,.76,'#ccb48d'],[5.47,.17,limestone],
        [5.72,.15,edge],[5.8,.26,flute],[5.86,.26,limestone],[5.89,.14,edge]
    ];
    for(let j=1;j<profile.length;j++){
        const [y0,r0]=profile[j-1], [y,r,c]=profile[j];
        for(let i=0;i<40;i++){
            const a=(i+.5)*tau/40;
            b.quad(point(r0,y0,i),point(r0,y0,i+1),point(r,y,i+1),point(r,y,i),c,'m',
                [(y-y0)*Math.sin(a),r0-r,(y-y0)*Math.cos(a)]);
        }
    }
    b.dome(cx,5.89,cz,.138,.11,edge,12);
    for(const [count,y,r,h,width] of [[18,1.94,1.111,.31,.121],[14,2.6,.572,.67,.08],
        [12,4.07,.317,.387,.046],[10,4.88,.22,.31,.04]]){
        for(let i=0;i<count;i++){
            const a=i*tau/count, x=cx+r*Math.sin(a), z=cz+r*Math.cos(a);
            b.cyl(x,y,z,width*.72,width,h,limestone,6);
            b.dome(x,y+h, z,width*1.15,width,edge,6);
        }
    }
    for(const [r,y] of [[2.94,4],[1.652,4.85]]){
        for(let i=0;i<12;i++){
            const a=i*tau/12;
            b.sphere(cx+r*Math.sin(a),y+.013,cz+r*Math.cos(a),.068,trim,{detail:0});
        }
    }
}

function lowerBasin(b,deck) {
    const outer=stoneEdge, inner=lowerPool;
    b.ring(outer,0,.34,flute);
    b.ring(outer,.34,.4,limestone);
    b.ring(inner,.14,.4,limestone,{inward:true});
    b.cap(outer,.4,edge,[inner]);
    const band=offset(inner,-1.45);
    b.cap(inner,.14,'#1f4660',[band]);
    b.cap(band,.14,tile,[deck]);
    // Brown rays alternate with the real nozzle locations. Keep the ends
    // inside the pool even where the two water rings are eccentric.
    for(let i=0;i<nozzles.length;i++) {
        const [x,z]=nozzles[i], [u,v]=nozzles[(i+1)%nozzles.length];
        const a=Math.atan2(z+v-2*cz,x+u-2*cx);
        const at=(r,w)=>[cx+r*Math.cos(a)-w*Math.sin(a),.146,cz+r*Math.sin(a)+w*Math.cos(a)];
        b.quad(at(9.12,-.841),at(9.12,.841),at(22.3,.151),at(22.3,-.151),
            '#825642','m',[0,1,0]);
        b.cyl(x,.146,z,.32,.37,.113,trim,8);
        b.cyl(x,.259,z,.145,.178,.094,'#413b34',8);
        b.cyl(x,.352,z,.057,.057,.038,'#b4975a',8);
    }
    b.cap(inner,.32,'#5bbec5',[deck],1,'fw');
    // The curb is low and follows the complete scalloped edge. No box over
    // the intervening pavement or the spaces between the neighbouring pools.
    b.colPolygon(outer,{y1:.4});
    b.grounds.push(outer);
    b.waterFootprints.push({sourceId:'r19943684',ring:inner,holes:[deck]});
}

function upperBasin(b,deck,pedestal,parts) {
    b.ring(deck,.14,1.4,'#928a79');
    // Each end of the split coincides with one endpoint of the straight
    // OSM dividing line. Only colour the granite, never the pool surface.
    for(const id of ['w1176895996','w1176895997']){
        const r=decks[id], tone=parts?.[id]?.[0]?.colour || WALL_TONES[id] || limestone;
        const outer=([x,z])=>deck.some(([u,v])=>Math.hypot(x-u,z-v)<.012);
        for(let k=0;k<r.length;k++){
            const p=r[k],q=r[(k+1)%r.length];
            if(!outer(p)||!outer(q))continue;
            const [x,z]=p,[u,v]=q;
            b.quad([x,1.4,z],[u,1.4,v],[u,1.7,v],[x,1.7,z],tone,'m',[x+u-2*cx,0,z+v-2*cz]);
        }
    }
    b.cap(deck,1.7,limestone,[upperPool]);
    b.ring(upperPool,1.55,1.7,flute,{inward:true});
    b.cap(upperPool,1.55,'#8fc0bc',[pedestal]);
    b.ring(pedestal,1.55,1.7,limestone);
    b.cap(pedestal,1.7,edge,[plinth]);
    b.cap(upperPool,1.687,'#4fb0c0',[pedestal],1,'fw');
    b.waterFootprints.push({sourceId:'r19943685',ring:upperPool,holes:[pedestal]});
    b.colPolygon(deck,{y0:.4,y1:1.7});
    b.colPolygon(plinth,{y0:1.7,y1:6});
    turnedStone(b);
}

// Short jets arc in from the perimeter. Build both spray ribbons into
// the existing jet buffers. No per-frame position writes or extra meshes.
export function bucurSpray(add,seedFor) {
    const pos=[], normal=[], uv=[], indices=[];
    const put=(x,y,z,u,v,nx,ny,nz)=>{
        pos.push(x,y,z); normal.push(nx,ny,nz); uv.push(u,v);
    };
    const arc=(x,z,a,length,peak,width,start=.365)=>{
        const sin=Math.sin(a),cos=Math.cos(a);
        for(let strip=0;strip<2;strip++){
            for(let j=0;j<=6;j++){
                const t=j/6, h=start+(.32-start)*t+4*peak*t*(1-t);
                for(const side of [-1,1]){
                    const w=width*side*(1+t);
                    put(x+length*cos*t-(strip?0:sin*w),h+(strip?w:0),z+length*sin*t+(strip?0:cos*w),
                        (side+1)/2,t,strip?-sin:0,strip?0:1,strip?cos:0);
                }
                if(j){const i=pos.length/3-4;indices.push(i,i+1,i+2,i+2,i+1,i+3);}
            }
        }
    };
    // Uniform spacing is an estimate from the aerial. Use the actual
    // perimeter at each angle, not a perfect circle centred on the spire.
    const rim=offset(lowerPool,-.46);
    for(let i=0;i<rim.length;i++){
        const [x,z]=rim[i],[u,v]=rim[(i+1)%rim.length];
        const count=Math.max(1,Math.round(Math.hypot(x-u,z-v)/.91));
        for(let j=0;j<count;j++){
            const t=(j+.5)/count, px=x*(1-t)+u*t,pz=z*(1-t)+v*t;
            arc(px,pz,Math.atan2(cz-pz,cx-px),2.23,.91,.025);
        }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    add(g,0,0,0,3,0,1);
    for(const [x,z] of nozzles) {
        const seed=seedFor(), h=2.3+.43*seed;
        add(new THREE.CylinderGeometry(.088,.045,h,6,1,true).translate(0,h/2,0),x,.35,z,0,seed,h);
        add(new THREE.LatheGeometry([[.03,h+.06],[.32,h*.78],[.83,.02]].map(([r,v])=>new THREE.Vector2(r,v)),8),
            x,.35,z,1,seed,h);
        add(new THREE.RingGeometry(.12,.93,10).rotateX(-Math.PI/2),x,.339,z,2,seed,h);
    }
}

// The shared water and jet materials control draining and the night display.
export function bucurFountain(b,parts){
    const deck=decks.w1176895995, pedestal=decks.w1176895992;
    lowerBasin(b,deck);
    upperBasin(b,deck,pedestal,parts);
}
