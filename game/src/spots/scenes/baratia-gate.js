import { Mesh, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { MeshBuilder } from '../../geobuild.js';
import { baratiaGatePlan, emitBaratiaGate, arcadeLettering } from '../../baratia-gate.js';
import { replacedBuildingParts } from '../hero-parts.js';
import { COL, polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';

export function prepareBaratiaGate(ctx) {
    const {data}=ctx;
    if (data.id!=='buc-old-town' || data.origin?.lat!==44.4313 || data.origin?.lon!==26.0995 ||
        data.projection?.mLat!==111120.67 || data.projection?.mLon!==79622.95) return;
    const plan=baratiaGatePlan(data.buildings,true);
    if(!plan)return;
    const {base,house,ids}=plan;
    if (ids.some(id=>ctx.skipBuildings.has(id)||ctx.retiredSourceIds?.has(id)) ||
        replacedBuildingParts(data.buildings,new Set(ids)).size!==ids.length) return;
    for (const id of ids) ctx.skipBuildings.add(id);
    ctx.exclude.push(base.poly,house.poly);
    return ()=>{
        const {datum,bottom}=sourceRecord(base,0,ctx.ground);
        const arcade=sourceRecord(house,1,ctx.ground);
        const low=Math.min(bottom,arcade.bottom);
        const mb=new MeshBuilder(), supports=[];
        emitBaratiaGate(plan,mb,supports,low-datum,arcade.datum-datum);
        const mesh=new Mesh(mb.build(),new MeshStandardMaterial({vertexColors:true,roughness:.86}));
        mesh.position.y=datum;
        mesh.name='baratia-gate';
        mesh.userData.sourceIds=ids.slice();
        mesh.receiveShadow=mesh.castShadow=true;
        ctx.add(mesh);
        for (const {poly,minH,h,sourceId} of supports) {
            const floor=sourceId===house.id ? arcade.datum : datum;
            const collider=polyCollider(poly,minH?floor+minH:low,floor+h);
            ctx.colliders.push({...collider,holes:[],source:sourceId});
            if(!minH)ctx.painter.poly(poly,COL.building,'none');
        }
        // Project the two mapped shops onto their own transoms. The outer
        // Old Town sign atlas also serves these shopfronts beyond the walk.
        const a=house.poly[7],b=house.poly[0],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
        const labels=[];
        for (const source of ['n3462280486','n7942344847']) {
            const poi=data.pois?.find(p=>p.id===source);
            const slot=poi && arcadeLettering(poi.name,L);
            if (!slot || Math.abs(((poi.x-a[0])*dx+(poi.z-a[1])*dz)/L-slot.centre)>.5) continue;
            labels.push({source,text:poi.name,x:a[0]+(dx*slot.centre-dz*.161)/L,
                z:a[1]+(dz*slot.centre+dx*.161)/L,y:arcade.datum+slot.y+.13,
                yaw:Math.atan2(-dz,dx),w:slot.width,h:.285,bg:'#202936',fg:'#fff2d9',border:false});
        }
        return labels;
    };
}
