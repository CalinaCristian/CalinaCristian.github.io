// Only the tall wing of Justiției 57 is mapped. See parliament-south.md.
import { MeshStandardMaterial, DoubleSide } from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const id='w239902333', graphite='#595a5c', frame='#29272a', fascia='#f0f0ed';

function glazing(f,x,y,w,n,step=0) {
    f.panel(x,y,w,2.31,.095,frame);
    const pane=(w-.084)/n;
    for(let i=0;i<n;i++){
        const tint=(i+step)%4===0?'#aeb3b4':'#7894aa';
        f.panel(x+(i-(n-1)/2)*pane,y+.068,pane-.061,2.17,.108,
            (_,Y)=>Y>f.base+y+1?tint:'#273338');
    }
    f.box(x,y-.037,w+.06,.063,.162,.182,frame);
}

function railing(batch,f,a,b,y,depth) {
    const point=(x,d,h)=>{
        const [X,Z]=f.point(x,d);
        return [X,f.base+h,Z];
    };
    const panel=(x,d,u,v)=>batch.quad(point(x,d,y),point(u,v,y),
        point(u,v,y+.95),point(x,d,y+.95),'#b7dbeb','guard');
    const n=Math.ceil((b-a)/1.38), dx=(b-a)/n;
    for(let i=0;i<n;i++)panel(a+i*dx+.01,depth,a+(i+1)*dx-.01,depth);
    for(const x of [a,b])panel(x,.09,x,depth);
    f.box((a+b)/2,y+.946,b-a,.026,depth+.021,.038,'#a1a5a7');
}

function run(batch,f,a,b,depth) {
    const w=b-a,x=(a+b)/2;
    for(let i=1;i<=5;i++){
        const y=3*i;
        f.box(x,y-.24,w,.3,depth,.04+depth,fascia);
        if(i===1){
            f.box(x,y+.06,w,1,depth,.108,'#dad9d2');
            for(const u of [a+.055,b-.055])f.box(u,y+.06,.11,1,depth-.108,depth-.108,'#dad9d2');
        }else railing(batch,f,a+.026,b-.026,y+.06,depth-.043);
        // Flush downlights. The cylinder sides would be hidden in the slab.
        for(const u of [x-w*.22,x+w*.22]){
            const at=(p,q)=>{
                const [X,Z]=f.point(u+p,depth*.58+q);
                return [X,f.base+y-.253,Z];
            };
            f.quad(at(-.088,-.088),at(.088,-.088),at(.088,.088),at(-.088,.088),'#605f5c');
        }
        glazing(f,x-.97,y+.099,3.6,4,i);
        glazing(f,b-1.05,y+.099,1.22,1,i+1);
    }
    for(const u of [x-.88,b-1.65])glazing(f,u,.044,2.67,3);
}

export function addJustitieiGarden(ctx) {
    if(ctx.data.id!=='buc-parliament' || ctx.skipBuildings.has(id))return;
    const b=ctx.data.buildings.find(q=>q.id===id);
    if(!b || b.estimatedHeight!==18 || b.reviewedFloors!==6 || b.estimatedRoof!=='flat' ||
        b.k!=='yes' || b.h!=null || b.lv!=null || b.part || b.hasParts || b.mat || b.c ||
        b.poly.length!==4 || b.poly[0][0]!==158.8 || b.poly[0][1]!==243.7 ||
        b.poly[3][0]!==173.1 || b.poly[3][1]!==276)return;
    const v=ctx.extras.buildings?.geometryCache?.volumes.find(v=>v.source===id), c=spotWallColour(b);
    if(!v || v.residual || Math.abs(v.h-v.datum-18)>.001 || v.h!==v.roofTop || !c)return;
    const bottom=v.minH-v.datum, batch=new GeoBatch();
    const f=streetWall(batch,b.poly[0],b.poly[3],v.datum,true);
    const end=streetWall(batch,b.poly[1],b.poly[0],v.datum,true);
    for(const face of [f,end]){
        face.box(face.span/2,bottom,face.span,3-bottom,.042,.059,graphite);
        face.box(face.span/2,3,face.span,15,.042,.059,c);
    }
    // Garden side. Continuous solid lower parapets and open upper guards.
    for(const x of [10.45,23.23])f.box(x,2.72,.68,15.28,1.26,1.276,c);
    for(let i=1;i<=5;i++){
        const y=3*i;
        for(const x of [7.38,20.9]) f.box(x,y+.063,4.21,2.69,.069,.08,graphite);
        glazing(f,25.08,y+.26,1.91,2,i);
    }
    run(batch,f,.07,10.11,1.57);
    run(batch,f,10.79,22.89,1.57);
    run(batch,f,26.42,f.span-.09,1.33);
    // The far end of the north return is hidden in the garden view.
    glazing(end,end.span-1.42,.045,1.58,1);
    for(let i=1;i<=5;i++){
        const y=3*i;
        glazing(end,end.span-1.49,y+.355,2.47,2,i);
        glazing(end,end.span-5.32,y+.355,1.71,2,i+1);
    }
    const guard=new MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.44,
        depthWrite:false,roughness:.16,metalness:.12,side:DoubleSide});
    guard.forceSinglePass=true;
    const group=batch.build('justitiei-west',{castShadow:false,matOverrides:{guard}});
    group.userData.ids=[id];
    ctx.add(group);
}
