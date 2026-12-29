// One mapped L-shaped Petrom outline, two neighbouring visit projections.
// Site survey and the canopy/store distinction in research/splai-petrom.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { signAtlas } from '../buc.js';
import { spotWallColour } from '../wall-review.js';

const plans = {
    'buc-old-town': [[-534.6,-224.1],[-527.2,-223.5],[-527,-226.2],[-517.2,-225.4],[-517.9,-215.9],[-535.1,-217.3]],
    cismigiu: [[126.3,409.3],[133.6,409.9],[133.8,407.2],[143.7,407.9],[142.9,417.5],[125.8,416.1]],
};

export function splaiPlan(data) {
    const station=data.buildings.find(b=>b.id==='w167231768');
    if (!plans[data.id] || !station || station.k!=='yes' || station.amenity!=='fuel' || station.name!=='Petrom' ||
        station.h!=null || station.lv!=null || station.roof || station.roofH!=null || station.roofTags ||
        station.minH!=null || station.minLv!=null || station.part || station.hasParts || station.holes?.length ||
        station.estimatedHeight!=null || JSON.stringify(station.poly)!==JSON.stringify(plans[data.id])) return;
    const [a,b,c,d,e,f]=station.poly;
    // Extend the rear edge of the canopy to meet the east wall.
    const dx=b[0]-a[0], dz=b[1]-a[1];
    const t=((b[0]-d[0])*dz-(b[1]-d[1])*dx)/((e[0]-d[0])*dz-(e[1]-d[1])*dx);
    const seam=[d[0]+t*(e[0]-d[0]),d[1]+t*(e[1]-d[1])];
    return {station,shop:[b,c,d,seam],canopy:[a,seam,e,f]};
}

export function prepareSplai(ctx) {
    const site=splaiPlan(ctx.data);
    if (!site || ctx.skipBuildings.has(site.station.id)) return;
    const {station,shop,canopy}=site, source=station.id;
    ctx.skipBuildings.add(source);
    const face=streetWall(null,canopy[3],canopy[2],0);
    const apron=[face.point(-1.5,3.1),face.point(face.span+1.5,3.1),
        face.point(face.span+1.5,-6.74),face.point(-1.5,-6.74)];
    const prior=ctx.roadOpts.apron;
    if (ctx.data.ways.some(w=>w.id==='w659166316' && w.k==='service'))
        (ctx.roadOpts.detailWays ??= new Set()).add('w659166316');
    ctx.roadOpts.apron=w=>w.id==='w659166316' && w.k==='service' ? apron : prior?.(w);
    return () => {
        const B=new GeoBatch(), signs=[], g=ctx.ground;
        const samples=station.poly.map(([x,z])=>g.heightAt(x,z));
        const y=Math.max(...samples), low=Math.min(...samples)-.18;
        const cladding=spotWallColour(station)||'#d6d5cd', yellow='#f0c31d', blue='#144375';
        const f=streetWall(B,canopy[3],canopy[2],y);
        const sign=(wall,u,v,d,w,h,text,bg,fg)=>{
            const [x,z]=wall.point(u,d);
            signs.push({x,y:y+v,z,yaw:wall.yaw,w,h,text,bg,fg,border:false,
                font:size=>'800 '+size+'px Arial, sans-serif'});
        };

        // The shop occupies only the northern projection. Leave an open
        // lane between its windows and the long island of four pumps.
        B.prism(shop,low,y+4,cladding,'paint');
        ctx.poly(shop,{source,y0:low,y1:y+4});
        const front=streetWall(B,shop[0],shop[3],y), w=front.span;
        front.box(w/2,.1,w,3.83,.045,.055,'#282e31');
        for(let i=0;i<8;i++) {
            const x=w*(i+.5)/8;
            front.panel(x,.18,w/8-.07,2.27,.075,i===3?'#49565a':'#323e41','glass');
            front.panel(x,3.23,w/8-.07,.56,.075,'#526066','glass');
        }
        front.box(w/4,2.46,w/2,.74,.15,.16,'#922432');
        front.box(w*.75,2.46,w/2,.74,.15,.16,yellow);
        sign(front,w*.75,2.83,.16,3,.53,'PETROM',yellow,'#152d54');

        B.prism(canopy,y+4.53,y+4.72,cladding,'paint',{bottom:true});
        B.prism(canopy,y+4.72,y+5.68,yellow,'paint');
        ctx.poly(canopy,{source,y0:y+4.53,y1:y+5.68});
        sign(f,2.85,5.2,.016,3.72,.7,'PETROM',yellow,'#143563');
        const end=streetWall(B,canopy[0],canopy[3],y);
        sign(end,end.span/2,5.2,.016,3.67,.69,'PETROM',yellow,'#143563');

        const island=f.span/2;
        f.box(island,low-y,f.span-.65,.16+y-low,-2.57,1.19,'#8e9090');
        const [ix,iz]=f.point(island,-3.165);
        ctx.box(ix,iz,(f.span-.65)/2,.595,f.yaw,{source,y0:low,y1:y+.16});
        for(let j=0;j<5;j++){
            const x=.88+j*(f.span-1.76)/4;
            f.box(x,.16,.64,4.37,-2.82,.7,cladding);
            const [X,Z]=f.point(x,-3.17);
            ctx.box(X,Z,.32,.35,f.yaw,{source,y0:y+.16,y1:y+4.53});
            if (j<4) {
                const u=x+(f.span-1.76)/8;
                f.box(u,.16,1.05,1.83,-2.86,.59,'#d7d6d1');
                f.box(u,.28,.96,.84,-2.83,.06,yellow);
                f.panel(u,1.27,.73,.47,-2.82,'#262d32');
                f.panel(u,1.48,.48,.17,-2.81,'#9cb7af');
                for (const side of [-1,1]){
                    f.box(u+.87*side,.16,.19,2.72,-2.9,.49,blue);
                    f.box(u+.62*side,.53,.083,1.77,-2.79,.09,'#202022');
                }
                f.box(u,2.04,2,1.08,-2.73,.89,blue);
                sign(f,u,2.58,-2.71,.8,.76,String(4-j),blue,'#fff');
                const [px,pz]=f.point(u,-3.17);
                ctx.box(px,pz,.97,.44,f.yaw,{source,y0:y+.16,y1:y+3.12});
            }
        }
        ctx.painter.poly(apron,'#676663','asphalt');
        ctx.add(B.build('splai-petrom'));
        ctx.add(signAtlas(signs,{name:'splai-petrom-boards',night:.43}));
    };
}
