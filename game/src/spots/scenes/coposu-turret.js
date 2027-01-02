// Eastern backdrop shares the surveyed Bărăției/Coposu corner with Unirii.
import { Mesh, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { MeshBuilder } from '../../geobuild.js';
import { coposuPlan } from '../../coposu-parts.js';
import { drawCoposu } from '../../coposu-turret.js';
import { replacedBuildingParts } from '../hero-parts.js';
import { COL, polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';

export function prepareCoposuTurret(ctx) {
    const {data}=ctx;
    if (data.id!=='buc-old-town' || data.origin?.lat!==44.4313 || data.origin?.lon!==26.0995 ||
        data.projection?.mLat!==111120.67 || data.projection?.mLon!==79622.95) return;
    const plan=coposuPlan(data.buildings,true);
    if (!plan) return;
    const {base,ring,holes,drum,members}=plan, ids=members.map(b=>b.id);
    if (ids.some(id=>ctx.skipBuildings.has(id)||ctx.retiredSourceIds?.has(id)) ||
        replacedBuildingParts(data.buildings,new Set(ids)).size!==ids.length) return;
    for (const id of ids) ctx.skipBuildings.add(id);
    ctx.exclude.push(ring);
    return ()=>{
        const {datum,bottom}=sourceRecord(base,0,ctx.ground);
        const m=new MeshBuilder();
        const openings=drawCoposu(m,ring,holes,drum,plan.crown,bottom-datum);
        const mesh=new Mesh(m.build(),new MeshStandardMaterial({vertexColors:true,roughness:.86}));
        mesh.position.y=datum;
        mesh.name='coposu-turret';
        mesh.userData.sourceIds=ids;
        mesh.receiveShadow=mesh.castShadow=true;
        ctx.add(mesh);
        ctx.colliders.push({...polyCollider(ring,bottom,datum+13),holes,source:base.id},
            {...polyCollider(drum,datum+13,datum+15.2),holes:[],source:'w658450454'});
        ctx.painter.poly(ring,COL.building,'none');
        const labels=[];
        for (const source of ['n3462280487','n3503479426','n11191204148']) {
            const poi=data.pois?.find(p=>p.id===source);
            const o=poi && openings.get(poi.name);
            if(!o || Math.hypot(poi.x-o.x,poi.z-o.z)>2.5)continue;
            labels.push({source,text:poi.name,x:o.x,z:o.z,y:datum+o.centreY,
                yaw:Math.atan2(o.nx,o.nz),w:o.width,h:o.height,bg:o.bg,fg:o.fg,border:false});
        }
        return labels;
    };
}
