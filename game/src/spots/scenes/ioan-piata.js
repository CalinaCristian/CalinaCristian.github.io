// Share the church at Brătianu 39 with the Unirii district.
import { Mesh, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { MeshBuilder } from '../../geobuild.js';
import { buildingColour } from '../../building-colours.js';
import { ioanVisitPlan, drawIoanPiata, drawIoanCourt } from '../../ioan-piata.js';
import { replacedBuildingParts } from '../hero-parts.js';
import { COL, polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

export function prepareIoanPiata(ctx) {
    const plan=ioanVisitPlan(ctx.data);
    if (!plan) return;
    const {base,ids,byId,parts}=plan;
    if (ids.some(id=>ctx.skipBuildings.has(id) || ctx.retiredSourceIds?.has(id)) ||
        replacedBuildingParts(ctx.data.buildings,new Set(ids)).size!==ids.length) return;
    for (const [id,b] of byId) {
        const part=parts.get(id);
        part.sourceColour=spotWallColour(b);
        if (b.rc) part.roofColour=buildingColour({'roof:colour':b.rc},'roof');
        ctx.skipBuildings.add(id);
    }
    ctx.exclude.push(base.poly);
    return ()=>{
        const {datum,bottom}=sourceRecord(base,0,ctx.ground);
        const mb=new MeshBuilder(), supports=[];
        drawIoanPiata(plan,mb,supports,bottom-datum);
        const gate=drawIoanCourt(mb,plan,(x,z)=>ctx.ground.heightAt(x,z)-datum);
        if (gate) ctx.colliders.push({...polyCollider(gate.poly,bottom,datum+gate.h),kind:'gate'});
        const mesh=new Mesh(mb.build(),new MeshStandardMaterial({vertexColors:true,roughness:.88}));
        mesh.position.y=datum;
        mesh.name='ioan-piata';
        mesh.userData.sourceIds=ids.slice();
        mesh.receiveShadow=mesh.castShadow=true;
        ctx.add(mesh);
        for (const {poly,minH,h,sourceId} of supports) {
            const low=minH ? datum+minH : bottom;
            ctx.colliders.push({...polyCollider(poly,low,datum+h),holes:[],source:sourceId});
        }
        ctx.painter.poly(base.poly,COL.building,'none');
    };
}
