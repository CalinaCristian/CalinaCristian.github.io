// The service yard at Strada 11 Iunie 31. See research/iunie-garage.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const id='w1563442953';
const ring=[[452.9,578.1],[477,575.6],[479.7,598.4],[471.8,599.2],[470,586.3],
    [466.7,583.2],[461.4,583.7],[461.6,585.6],[453.6,586.5]];

function sectionalDoor(f,x,y) {
    const w=3.54, h=3.5;
    // A recessed run of pale panels with a black foot seal and dark reveals.
    f.panel(x,y-.09,w+.14,h+.16,.072,'#171825');
    f.panel(x,y+.09,w,h-.09,.082,'#717987');
    const step=(h-.09)/5;
    for(let i=0;i<5;i++){
        f.panel(x,y+.099+i*step,w,step-.018,.092,i===0?'#acb2b9':'#bbc4cd');
    }
    for(const u of [x-w/2-.064,x+w/2+.064]){
        f.box(u,y-.09,.085,h+.16,.164,.115,'#353440');
    }
    f.box(x,y+h+.02,w+.215,.084,.164,.115,'#373743');
    for(const dx of [-1.23,0,1.23]){
        const center=x+dx;
        f.panel(center,y+1.554,.786,.48,.105,'#c9cfd6');
        f.panel(center,y+1.582,.732,.424,.119,'#181924');
        f.panel(center,y+1.62,.652,.345,.13,
            (_,Y)=>Y>f.base+y+1.8?'#374458':'#161e2d');
    }
}

export function addIunieGarage(ctx) {
    if(ctx.data.id!=='buc-parliament' || ctx.skipBuildings.has(id))return;
    const b=ctx.data.buildings.find(q=>q.id===id);
    if(!b?.backdrop || b.k!=='yes' || b.estimatedHeight!==3.6 || b.reviewedFloors!==1 ||
        b.estimatedRoof!=='flat' || b.h!=null || b.lv!=null || b.part || b.hasParts ||
        b.minH!=null || b.minLv!=null || b.estimatedLevels!=null || b.layer || b.holes?.length ||
        b.roof || b.roofTags || b.roofH!=null || b.rc || b.c || b.mat || b.shop || b.amenity ||
        b.poly?.length!==ring.length || b.poly.some(([x,z],i)=>x!==ring[i][0] || z!==ring[i][1]))return;
    const v=ctx.extras.buildings?.geometryCache?.volumes.find(q=>q.source===id);
    const wall=spotWallColour(b);
    if(!wall || !v || v.residual || Math.abs(v.h-v.datum-3.6)>.001 || v.roofTop!==v.h)return;

    // The normal volume remains solid. Cover the generic house windows and
    // carry the cap down to meet each edge, including the re-entrant corners.
    const p=b.poly, batch=new GeoBatch(), bottom=v.minH-v.datum;
    for(let i=0;i<p.length;i++){
        const f=streetWall(batch,p[(i+1)%p.length],p[i],v.datum,true);
        f.box(f.span/2,bottom,f.span,3.48-bottom,.049,.061,wall);
        f.box(f.span/2,3.48,f.span,.15,.104,.118,'#383742');
    }
    // The lighter covering stops where the west end of the north wing turns blue.
    const seam=p[0].map((u,i)=>u+.295*(p[1][i]-u));
    batch.flat([p[0],seam,...p.slice(6)],v.h+.03,'#677b94','paint');
    batch.flat([seam,...p.slice(1,7)],v.h+.03,'#dad8cf','paint');

    const f=streetWall(batch,p[4],p[3],v.datum,true);
    for(const x of [f.span/2-1.98,f.span/2+1.98]){
        // The courtyard slopes below the highest terrain point under the roof.
        const y=ctx.ground.heightAt(...f.point(x,.12))-v.datum;
        sectionalDoor(f,x,y);
    }
    ctx.painter.poly([...p.slice(3),[450.4,586.5],[450.4,594.1],[439.7,594.1],
        [439.7,601.3],[447.4,602]],'#727170','asphalt');
    const group=batch.build('iunie-garage',{castShadow:false});
    group.userData.ids=[id];
    ctx.add(group);
}
