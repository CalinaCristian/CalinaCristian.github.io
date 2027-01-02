// The two observable faces behind Bl. A1. See research/regina-service.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const id='w287227484', ring=[[-112.4,619.2],[-91.6,620.2],[-77.3,631.4],
    [-82.7,646.2],[-101.5,645.4],[-117.8,633.7]];

function finish(f,bottom,wall,n,seam) {
    f.box(f.span/2,bottom,f.span,7.92-bottom,.054,.071,wall);
    // Feather narrow joints across both panel edges to limit aliasing when
    // the return is seen obliquely through the trees on Gazelei.
    const pitch=f.span/n;
    for(let i=1;i<n;i++){
        const x=i*pitch, [a,b]=f.point(x,.074);
        const tint=(X,Y,Z)=>Math.hypot(X-a,Z-b)<.03?seam:wall;
        for(const offset of [-.032,.032])f.panel(x+offset,bottom,.064,7.92-bottom,.074,tint);
    }
    f.box(f.span/2,7.92,f.span,.08,.118,.13,'#565350');
}

function westEntrance(f,y) {
    // Only the dark entrance and its red projection are clear below the
    // light panels. Leave the hidden bays without invented shop windows.
    const x=3.65;
    f.box(x,y-.25,3.74,3.16,.093,.06,'#72989f');
    f.panel(x,y-.24,1.82,2.89,.111,'#2c3e46');
    f.panel(x,y+2.65,2.12,.18,.126,'#546569');
    for(const dx of [-1,1]){
        f.box(x+dx*.943,y-.23,.085,2.9,.174,.1,'#49616b');
        f.panel(x+dx*1.423,y-.22,.846,1.02,.117,'#566c78');
    }
    f.box(x,y+2.89,4.35,.165,1.14,1.11,'#76222b');
    f.box(x,y+2.906,4.36,.185,1.17,.062,'#ab1530');
}

export function addReginaService(ctx) {
    if(ctx.data.id!=='buc-parliament' || ctx.skipBuildings.has(id))return;
    const b=ctx.data.buildings.find(q=>q.id===id);
    if(!b?.backdrop || b.k!=='yes' || b.h!=null || b.lv!=null || b.part || b.hasParts ||
        b.estimatedHeight!=null || b.estimatedRoof || b.estimatedLevels!=null || b.reviewedFloors ||
        b.minH!=null || b.minLv!=null || b.layer || b.holes?.length || b.roof || b.roofTags ||
        b.roofH!=null || b.c || b.mat || b.shop || b.amenity || b.poly?.length!==ring.length ||
        b.poly.some(([x,z],i)=>x!==ring[i][0] || z!==ring[i][1]))return;
    const v=ctx.extras.buildings?.geometryCache?.volumes.find(q=>q.source===id);
    const wall=spotWallColour(b);
    if(!wall || !v || v.residual || Math.abs(v.h-v.datum-8)>.001 || v.roofTop!==v.h)return;
    const p=b.poly, batch=new GeoBatch(), bottom=v.minH-v.datum;
    const north=streetWall(batch,p[1],p[0],v.datum,true);
    const west=streetWall(batch,p[0],p[5],v.datum,true);
    finish(north,bottom,wall,23,'#5c534e');
    finish(west,bottom,'#c8cbca',17,'#a2a7ab');
    westEntrance(west,ctx.ground.heightAt(...west.point(3.65,.15))-west.base);
    const group=batch.build('regina-service',{castShadow:false});
    group.userData.ids=[id];
    ctx.add(group);

    const aisle=ctx.data.ways.find(q=>q.id==='w287308533');
    const road=ctx.data.ways.find(q=>q.id==='w116574090');
    if(aisle?.service==='parking_aisle' && aisle.pts.length===7 && road?.k==='service' &&
        aisle.pts[5][0]===-86.9 && aisle.pts[5][1]===608.5 &&
        aisle.pts[6][0]===-119.9 && aisle.pts[6][1]===608.3 &&
        road.pts[2]?.[0]===-120.7 && road.pts[2]?.[1]===635.9){
        ctx.painter.poly([road.pts[2],p[5],p[0],p[1],aisle.pts[5],aisle.pts[6]],'#7d7973','asphalt');
    }
}
