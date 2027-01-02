import { Mesh, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { MeshBuilder, rgb } from '../../geobuild.js';
import { yardFront, yardFitsWalls, yardElevation } from '../../mosilor-yard.js';
import { baiaFront, emitBaia } from '../../baia-corner.js';
import { polyCollider } from '../osm.js';
import { spotWallColour } from '../wall-review.js';

// Preserve the baked surface and roof plan. Bind relief only to complete
// exposed edges, and use each structure's own terrain-relative datum.
export function addMosilorYard(ctx) {
    const volumes=ctx.extras.buildings?.geometryCache?.volumes;
    if(!volumes)return;
    const mb=new MeshBuilder(),ids=[];
    for(const v of volumes) {
        if (v.residual || !['w1472489656','w1410523444','w1410523443'].includes(v.source))continue;
        const b=ctx.data.buildings.find(b=>b.id===v.source);
        if(!b || b.holes?.length || ctx.skipBuildings.has(b.id) || ctx.retiredSourceIds?.has(b.id))continue;
        const site=yardFront(b.id,b.poly,v.roofTop-v.datum), tone=spotWallColour(b);
        if(!tone||!v.surface?.walls||!yardFitsWalls(site,v.surface.walls,v.minH,v.h,v.datum))continue;
        for(let j=0;j<site.points.length-1;j++){
            const gate=yardElevation(mb,b.id,b.poly,site.start+j,v.minH,v.datum,v.h,rgb(tone));
            if(gate)ctx.colliders.push(polyCollider(gate,v.minH,v.datum+2.53));
        }
        ids.push(b.id);
    }
    if(!ids.length)return;
    const mesh=new Mesh(mb.build(),new MeshStandardMaterial({vertexColors:true,roughness:.89}));
    mesh.name='mosilor-yard';
    mesh.userData.sourceIds=ids;
    mesh.castShadow=mesh.receiveShadow=true;
    ctx.add(mesh);
}

export function addBaiaCorner(ctx) {
    const mb=new MeshBuilder(),ids=[];
    for(const v of ctx.extras.buildings?.geometryCache?.volumes||[]) {
        if(v.residual || !v.surface?.walls || (v.source!=='w658582898' && v.source!=='w658582902'))continue;
        const b=ctx.data.buildings.find(b=>b.id===v.source);
        if(!b || b.holes?.length || ctx.skipBuildings.has(b.id) || ctx.retiredSourceIds?.has(b.id))continue;
        const site=baiaFront(b.id,b.poly,v.roofTop-v.datum,v.h,v.surface.walls,v.datum);
        const tone=spotWallColour(b);
        if(!site || !tone)continue;
        emitBaia(mb,site,b.poly,v.datum,4.3,rgb(tone));
        ids.push(b.id);
    }
    if(!ids.length)return;
    const mesh=new Mesh(mb.build(),new MeshStandardMaterial({vertexColors:true,roughness:.89}));
    mesh.name='baia-corner';
    mesh.userData.sourceIds=ids;
    mesh.castShadow=mesh.receiveShadow=true;
    ctx.add(mesh);
}
