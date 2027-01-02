// Visit adapter for the day centre shared with the Unirii district.
import { Mesh, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { MeshBuilder } from '../../geobuild.js';
import { SCAUNE_ID, scauneVisitFits, scauneVolumes, emitScauneHouse } from '../../scaune-house.js';
import { replacedBuildingParts } from '../hero-parts.js';
import { COL, polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';

const ids=[SCAUNE_ID,'w1182204624','w1182204625','w1182204627','w1182204628'];

export function prepareScauneHouse(ctx) {
    const list=ctx.data.buildings;
    if(ctx.data.id!=='buc-old-town' || !scauneVisitFits(list) ||
        ids.some(id=>ctx.skipBuildings.has(id) || ctx.retiredSourceIds?.has(id)) ||
        replacedBuildingParts(list,new Set(ids)).size!==ids.length)return;
    const b=list.find(b=>b.id===SCAUNE_ID);
    const parts=scauneVolumes(b.poly);
    if(parts.length!==2)return;
    for(const id of ids)ctx.skipBuildings.add(id);
    ctx.exclude.push(b.poly);
    return ()=>{
        const {datum,bottom}=sourceRecord(b,0,ctx.ground);
        const mb=new MeshBuilder();
        emitScauneHouse(mb,b.poly,bottom-datum);
        const mesh=new Mesh(mb.build(),new MeshStandardMaterial({vertexColors:true,roughness:.9}));
        mesh.position.y=datum;
        mesh.name='scaune-house';
        mesh.userData.sourceIds=ids.slice();
        mesh.receiveShadow=mesh.castShadow=true;
        ctx.add(mesh);
        for(const [i,{ring,top}] of parts.entries()) {
            const source=ids[i];
            ctx.colliders.push({...polyCollider(ring,bottom-30,datum+top),holes:[],source,
                sources:i?[source]:ids.filter(id=>id!==ids[1])});
        }
        ctx.painter.poly(b.poly,COL.building,'none');
    };
}
