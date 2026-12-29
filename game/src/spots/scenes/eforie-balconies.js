// ARCEN 2611. Three ways form a single interwar street elevation.
// See research/eforie-balconies.md for the two views and survey limitations.
import * as THREE from '../../../vendor/three.module.min.js';
import { makeRoofProfile, roofMesh } from '../../building-roofs.js';
import { GeoBatch, polyArea, distPolyline } from '../kit.js';
import { roadWidth } from '../osm.js';
import { sourceRecord, triangulateSource } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';
import { shopPane, shopPaneMaterial } from '../shop-pane.js';

const ids = ['w167231771', 'w167231777', 'w167231748'];
const distance = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);

export function prepareEforie(ctx) {
    const ways = ids.map(id=>ctx.data.buildings.find(b=>b.id===id));
    if (ways.some((b,i)=>!b || b.k!=='yes' || b.poly.length!==[6,8,10][i] ||
        b.estimatedHeight!==21 || b.reviewedFloors!==9 || b.estimatedRoof!=='hipped' ||
        b.part || b.hasParts || b.holes?.length || b.roofTags || b.roofH!=null ||
        b.h!=null || b.lv!=null || b.minLv!=null || b.minH!=null || ctx.skipBuildings.has(b.id))) return;
    const [w,m,e] = ways.map(b=>b.poly);
    // Cancel the two shared property lines, keeping the rear steps and
    // every bend of the south frontage. A remap falls back to the source builder.
    if (distance(w[1],m[0]) || distance(w[2],m[7]) || distance(m[4],e[0]) ||
        distance(m[5],e[9]) || distance(m[6],e[8])) return;
    const ring = [w[3],w[4],w[5],w[0],...m.slice(0,5),...e.slice(1,9),m[7]];
    const area = Math.abs(polyArea(ring));
    const street = [w[3],w[2],m[6],e[7]];
    if (Math.abs(area-ways.reduce((s,b)=>s+Math.abs(polyArea(b.poly)),0))>.001 ||
        street[3][0]-street[0][0]<31 || street[3][0]-street[0][0]>32 ||
        street.some(([x,z],i)=>i && (x<=street[i-1][0] || Math.abs(z-street[i-1][1])>1))) return;
    for (const b of ways) {
        ctx.skipBuildings.add(b.id);
        ctx.exclude.push(b.poly);
    }
    // Wait for road and terrain settlement before sampling the common datum.
    return () => {
        const { datum,bottom } = sourceRecord({...ways[0],poly:ring},0,ctx.ground);
        const batch = new GeoBatch(), colour = spotWallColour(ways[1]);
        const plinth = 3.14, terrace = 18.5, top = ways[0].estimatedHeight;
        const upper = ring.map(([x,z],i)=>[x,z-(i===0 || i>=ring.length-3 ? 1.48 : 0)]);
        batch.prism(ring,bottom,datum+plinth,'#67564a','concrete',{noTop:true});
        batch.prism(ring,datum+plinth,datum+terrace,colour,'bond');
        const profile = makeRoofProfile({ tags:{'roof:height':'0.65'},ring:upper,shape:'hipped',
            triangulate:triangulateSource,height:top,heightIsTotal:true });
        batch.prism(upper,datum+terrace,datum+profile.eavesM,'#c1b7a6','concrete',{noTop:true});
        const mesh = roofMesh(upper,[],profile,triangulateSource);
        const world = ([x,y,z])=>[x,datum+y,z];
        for (const face of mesh.faces) {
            const [a,b,c]=face.map(world);
            const up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
            if (up>0) batch.quad(a,b,c,c,'#6c625c','roofs');
            else batch.quad(a,c,b,b,'#6c625c','roofs');
        }
        for (const wall of mesh.walls) batch.quad(...wall.map(world),'#b2a290');
        // The apron runs all the way from the shopfronts to the mapped
        // asphalt. The generic sidewalk alone leaves grass by the doors.
        const road=ctx.data.ways.find(w=>w.id==='w252664532' && w.sidewalk==='both');
        if (road) {
            const edge=street.map(([x,z])=>{
                const {cx,cz,d}=distPolyline(x,z,road.pts);
                const t=roadWidth(road)/2/d;
                return [cx+(x-cx)*t,cz+(z-cz)*t];
            });
            ctx.painter.poly([...street,...edge.reverse()],'#99938b','slab');
        }
        frontage(ctx,batch,street,datum,plinth,terrace);
        const group=batch.build('eforie-balconies',{ matOverrides:{
            bond:brickFinish(), 'pp-shop':shopPaneMaterial(),
        }});
        group.userData={ids,datum,top,area};
        ctx.add(group);
        for (const b of ways) ctx.poly(b.poly,{y0:bottom,y1:datum+top,source:b.id});
    };
}

// The prism has metre UVs. Eight bricks per two metres, staggered bond.
// Neutral relief keeps the surveyed wall colour in the vertex attribute.
function brickFinish() {
    const n=128, data=new Uint8Array(n*n*4);
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
        const row=y>>3, u=(x+8*(row%2))%n;
        const v=(!(u%16) || !(y%8)) ? 209 : 236+((u>>4)*17+row*13)%20;
        const i=4*(y*n+x);
        data[i]=data[i+1]=data[i+2]=v;
        data[i+3]=255;
    }
    const map=new THREE.DataTexture(data,n,n);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.repeat.set(.5,.75);
    map.generateMipmaps=true;
    map.magFilter=THREE.LinearFilter;
    map.minFilter=THREE.LinearMipmapLinearFilter;
    map.needsUpdate=true;
    return new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.94});
}

function frontage(ctx,batch,street,base,plinth,terrace) {
    const runs=street.slice(1).map((p,i)=>distance(p,street[i]));
    const length=runs.reduce((a,b)=>a+b);
    const point=(s,d)=>{
        let i=0;
        while(i<2 && s>runs[i]) s-=runs[i++];
        const [x,z]=street[i], [u,v]=street[i+1];
        const yaw=Math.atan2(z-v,u-x);
        return [x+s*Math.cos(yaw)+d*Math.sin(yaw),z-s*Math.sin(yaw)+d*Math.cos(yaw),yaw];
    };
    function box(s,d,y,w,depth,h,c,key='concrete') {
        const [x,z,yaw]=point(s,d);
        batch.box(x,base+y,z,w,h,depth,c,key,yaw);
    }
    // Flat inserts face the street. Their backs are always inside the frame.
    function insert(s,d,y,w,h,c,key='concrete') {
        const [x,z,yaw]=point(s,d), dx=Math.cos(yaw)*w/2, dz=-Math.sin(yaw)*w/2;
        batch.quad([x-dx,base+y,z-dz],[x+dx,base+y,z+dz],
            [x+dx,base+y+h,z+dz],[x-dx,base+y+h,z-dz],c,key);
    }
    const steel='#484441', trim='#cabfae', light='#e3d9c7', dark='#51473d';
    const pier=3.6, span=length-pier*2, pitch=(terrace-plinth)/7;
    const glass=['#36404a','#49545a','#505051','#33373b','#575754'];
    function pane(s,y,w,h,index,d=0) {
        box(s,d+.055,y,w,.14,h,index%4?trim:dark);
        insert(s,d+.16,y+.065,w-.14,h-.13,glass[index%5],'glass');
        insert(s-.09,d+.19,y+.05,.051,h-.1,light);
        if(index%3===1) insert(s,d+.18,y+h-.34,w-.14,.036,trim);
        if(index%5===0) insert(s,d+.17,y+.08,w-.16,h*(index%2 ? .38 : .65),'#918880','glass');
        box(s,d+.13,y-.055,w+.17,.29,.082,'#95897c');
    }
    for(let j=0;j<7;j++) {
        const y=plinth+j*pitch;
        pane(pier*.53,y+.58,1.51,1.19,j);
        pane(length-pier*.53,y+.58,1.51,1.19,j+3);
        for(let k=0;k<8;k++) {
            const s=pier+(k+.5)*span/8;
            const door=k%4===1 || k%4===2;
            pane(s,y+(door ? .12 : .58),door ? 1.96 : 1.62,door ? 1.72 : 1.26,j*7+k);
        }
        // One slab across all three parcels, a recessed soffit and open rails.
        let a=0;
        for (const l of runs) {
            const s0=Math.max(a,pier), s1=Math.min(a+l,length-pier);
            if (s1>s0) {
                const s=(s0+s1)/2,w=s1-s0;
                box(s,.51,y-.04,w+.02,1.12,.145,'#776e64');
                box(s,1.08,y-.025,w+.02,.085,.14,'#b0a392');
                box(s,1.02,y+.86,w+.02,.055,.062,steel);
                box(s,1.02,y+.71,w+.02,.042,.036,steel);
                box(s,1.02,y+.19,w+.02,.048,.04,steel);
            }
            a+=l;
        }
        for(let k=0;k<=32;k++) box(pier+k*span/32,1.02,y+.09,.033,.043,.78,steel);
        for(const k of [[2,6],[3],[1,7],[2,4],[5],[0,7],[2,6]][j]) {
            const s=pier+(k+.08)*span/8;
            box(s,.28,y+.2,.65,.38,.47,'#c9c1ad');
            for(let i=-2;i<=2;i++) insert(s-.07,.49,y+.4+i*.062,.32-Math.abs(i)*.03,.04,'#645e55');
        }
        for(const k of [[4],[],[6],[4,6],[],[7],[1,4]][j]) {
            const s=pier+k*span/8;
            box(s,.84,y+.6,.89,.24,.19,'#8f5842');
            for(let i=-1;i<=1;i++)
                batch.sphere(...plantPoint(s+i*.24,y+.81),.19,.12,.13,i?'#5c6538':'#405735','concrete',5,3);
        }
        for(const s of [pier,length-pier]) box(s,.51,y+.86,.054,1.04,.062,steel);
    }
    function plantPoint(s,y) {
        const [x,z]=point(s,.85);
        return [x,base+y,z];
    }
    for(let k=0;k<9;k++) pane((k+.5)*length/9,terrace+.21,2.21,1.23,k,-1.48);
    // Ground floor glazing, a central entry and physical displays. No
    // current trade is documented for the windows in either visit extract.
    for(let k=0;k<9;k++) {
        const w=length/9, s=w*(k+.5);
        if (k===4) {
            box(s,.09,.02,w-.2,.23,2.79,dark);
            for(const q of [-.54,.54]) {
                box(s+q,.24,.07,1.03,.09,2.52,'#433932');
                box(s+q,.31,.43,.86,.065,1.94,'#273034','glass');
                box(s+q*.39,.38,.88,.063,.088,.48,trim);
            }
        } else {
            const [x,z,yaw]=point(s,.23);
            shopPane(ctx,batch,x,base+.19,z,yaw,w-.27,2.27,9);
            box(s,.14,2.51,w-.22,.24,.42,k%3?'#b6a798':'#524743');
        }
        box(s+w*.5-.12,.16,-.23,.21,.4,3.35,trim);
        box(s,.22,2.97,w+.02,.57,.17,'#8a7a66');
    }
}
