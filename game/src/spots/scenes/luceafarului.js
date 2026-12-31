// Luceafărului 11, Lacassa gallery frames 1–3. The street elevation is
// attached to the long west edge. Keep the OSM core, roof and collider.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const id='w563983986', frame='#292726', reveal='#b5b0a6', seam='#bcb8af';
const front=[[-998.7,489.2],[-1000,489.8],[-1000.9,491],[-1003.5,499]];

// Insulated panels wrap around a three-light window on the left and a
// faceted bay on the right. Keep the glazing back from the panel face.
function pane(f,x,y,w,n,storey) {
    const h=2.17, dx=(w-.084)/n;
    f.panel(x,y,w,h,.024,frame);
    for(let i=0;i<n;i++){
        const top=(i+storey)%3===1?'#8297a5':'#70808e';
        f.panel(x+(i-(n-1)*.5)*dx,y+.085,dx-.066,h-.18,.04,
            (_,Y)=>Y>f.base+y+1?top:'#2d3438');
    }
    f.box(x,y-.033,w+.03,.058,.196,.2,frame);
    f.box(x,y+h-.092,w,.095,.057,.065,'#19191c');
}

function lacquer(f,base,top,c) {
    // The timber strip continues past the garage down to pavement level.
    f.box(3.76,base,1.19,top-base,.21,.22,'#9e805f');
    const grain=['#92765a','#ae8d6e','#9a7b60','#a28465','#8e765e'];
    for(let i=0;i<29;i++) {
        f.panel(3.185+i*.041,base,.038,top-base,.219,grain[(i*7)%5]);
    }
    for(const y of [1.59,3.5,4.38,6.55,7.27,9.44,10.16]) {
        f.panel(3.76,y,1.185,.021,.227,'#634833');
    }
    f.box(1.58,base,3.17,top-base,.018,.028,reveal);
    for(const [x,w] of [[.51,1.02],[3.12,.095]]) f.box(x,base,w,top-base,.153,.17,c);
    for(let j=0;j<4;j++) {
        const y=[1.29,4.38,7.27,10.16][j], z=j===0?base:y-.72;
        f.box(2.046,z,2.053,y-z,.153,.17,c);
        pane(f,2.046,y,2.053,3,j);
        if(j)f.panel(1.58,y-.715,3.16,.018,.162,seam);
    }
    f.box(2.046,3.46,2.053,.20,.153,.17,c);
    f.box(2.046,12.33,2.053,top-12.33,.153,.17,c);
    for(const x of [.51,1.702,2.391]) f.panel(x,12.33,.013,top-12.33,.165,seam);
}

function entrance(f,bottom,c) {
    const width=f.span-4.36, x=f.span-width/2;
    f.box(x,bottom,width,3.5-bottom,.035,.051,'#554f46');
    f.box(4.43,bottom,.15,3.5-bottom,.205,.221,c);
    f.box(f.span-.34,bottom,.68,3.5-bottom,.223,.234,c);
    f.panel(6.1,bottom,3.17,3.06-bottom,.052,'#2e2a25');
    f.panel(6.1,bottom,3.02,2.99-bottom,.066,'#928b7c');
    for(const y of [.42,.86,1.3,1.74])f.panel(6.1,y,3,.018,.079,'#625c54');
    for(const p of [4.555,7.652])f.box(p,bottom,.052,3.175-bottom,.111,.121,frame);
}

function bay(batch,f,c) {
    // Each light has its own outward normal. A closed sill and cap bridge
    // the shallow projection to the footprint, even at the two folds.
    const span=f.span, edge=[[4.35,.15],[5.69,.443],[7.045,.445],[span,.15]];
    batch.prism([f.point(4.35,-.016),...edge.map(([x,d])=>f.point(x,d)),f.point(span,-.016)],
        f.base+3.5,f.base+12.8,c,'paint',{bottom:true});
    for(let k=0;k<3;k++) {
        const w=streetWall(batch,f.point(...edge[k]),f.point(...edge[k+1]),f.base,true);
        const center=w.span/2, margin=(w.span-.87)/2;
        for(const x of [margin/2,w.span-margin/2])w.box(x,3.5,margin,9.3,.145,.16,c);
        for(let j=0;j<3;j++) {
            const y=4.38+j*2.89, z=j===0?3.5:y-.72;
            w.box(center,z,.87,y-z,.145,.16,c);
            pane(w,center,y,.87,1,j+k+1);
            if(j)w.panel(center,y-.715,w.span,.017,.158,seam);
        }
        w.box(center,12.33,.87,.47,.145,.16,c);
        w.box(center,12.78,w.span,.047,.155,.174,frame);
    }
}

export function addLuceafarului(ctx) {
    if(ctx.data.id!=='buc-parliament'||ctx.skipBuildings.has(id))return;
    const b=ctx.data.buildings.find(b=>b.id===id);
    if(!b?.backdrop || b.k!=='yes' || b.h!=null || b.lv!=null || b.part || b.hasParts ||
        b.c || b.mat || b.estimatedHeight!==12.8 || b.reviewedFloors!==4 || b.estimatedRoof!=='flat' ||
        b.poly.length!==7 || front.some(([x,z],i)=>b.poly[i+1][0]!==x || b.poly[i+1][1]!==z)) return;
    const v=ctx.extras.buildings?.geometryCache?.volumes.find(v=>v.source===id), c=spotWallColour(b);
    if(!v || v.residual || Math.abs(v.h-v.datum-12.8)>.001 || v.roofTop!==v.h || !c)return;
    const batch=new GeoBatch(), bottom=v.minH-v.datum, top=v.h-v.datum;
    // Suppress stock windows on the two narrow north-west return strips.
    for(let i=0;i<2;i++) {
        const s=streetWall(batch,front[i],front[i+1],v.datum,true);
        s.box(s.span/2,bottom,s.span,top-bottom,.043,.06,c);
    }
    const f=streetWall(batch,front[2],front[3],v.datum,true);
    lacquer(f,bottom,top,c);
    entrance(f,bottom,c);
    bay(batch,f,c);
    f.box(2.175,top-.03,4.35,.055,.226,.24,frame);
    const group=batch.build('luceafarului-eleven',{castShadow:false});
    group.userData.ids=[id];
    ctx.add(group);
}
