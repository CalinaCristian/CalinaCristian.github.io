// Match the east edge of the Old Town backdrop to the Unirii drive.
import { Mesh, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { MeshBuilder } from '../../geobuild.js';
import { choralPlan } from '../../choral-plan.js';
import { choralApron, drawChoralTemple } from '../../templul-coral.js';
import { replacedBuildingParts } from '../hero-parts.js';
import { COL, polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';

export function prepareChoralTemple(ctx) {
    const {data}=ctx;
    if (data.id!=='buc-old-town' || data.origin?.lat!==44.4313 || data.origin?.lon!==26.0995 ||
        data.projection?.mLat!==111120.67 || data.projection?.mLon!==79622.95) return;
    const plan=choralPlan(data.buildings,true);
    if (!plan) return;
    const {base,ring,members}=plan, ids=members.map(b=>b.id);
    if (ids.some(id=>ctx.skipBuildings.has(id)||ctx.retiredSourceIds?.has(id)) ||
        replacedBuildingParts(data.buildings,new Set(ids)).size!==ids.length) return;
    for (const id of ids) ctx.skipBuildings.add(id);
    ctx.exclude.push(ring);
    return ()=>{
        const {datum,bottom}=sourceRecord(base,0,ctx.ground);
        const m=new MeshBuilder();
        drawChoralTemple(m,plan,bottom-datum);
        const steps=choralApron(m,plan,(x,z)=>ctx.ground.heightAt(x,z)-datum);
        ctx.colliders.push({...polyCollider(steps,bottom,datum+1.05),kind:'steps'});
        const mesh=new Mesh(m.build(),new MeshStandardMaterial({vertexColors:true,roughness:.86}));
        mesh.position.y=datum;
        mesh.name='templul-coral';
        mesh.userData.sourceIds=ids;
        mesh.receiveShadow=mesh.castShadow=true;
        ctx.add(mesh);
        ctx.colliders.push({...polyCollider(ring,bottom,datum+22),holes:[],source:base.id});
        ctx.painter.poly(ring,COL.building,'none');
    };
}
