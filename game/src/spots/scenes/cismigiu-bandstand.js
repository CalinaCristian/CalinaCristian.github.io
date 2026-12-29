// Grădina Cișmigiu, bandstand and the two kiosks north of it.
// See research/cismigiu-near.md for the photographed sides and estimates.
import { DoubleSide, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { canvas, canvasTexture, centroid, GeoBatch, inPoly } from '../kit.js';
import { spotWallColour } from '../wall-review.js';

const stage='w951763876', west='w951763877', east='w951763878';
const rings={
    [stage]:[[-76.2,-35.2],[-75.8,-33.7],[-75.8,-32.1],[-76.4,-30.6],[-77.4,-29.4],[-78.8,-28.5],[-80.4,-28.2],[-82,-28.3],[-83.4,-29],[-84.6,-30.1],[-85.4,-31.5],[-85.6,-33.2],[-85.3,-34.8],[-84.5,-36.2],[-83.3,-37.3],[-81.7,-37.9],[-80.1,-38],[-78.5,-37.5],[-77.2,-36.6]],
    [west]:[[-92.4,-62.8],[-92.2,-61.9],[-92.4,-60.9],[-92.8,-60.1],[-93.5,-59.4],[-94.4,-59],[-95.4,-58.8],[-96.3,-59],[-97.2,-59.5],[-97.9,-60.2],[-98.3,-61.2],[-98.4,-62.3],[-98.1,-63.3],[-97.4,-64.2],[-96.5,-64.7],[-95.5,-65],[-94.4,-64.8],[-93.5,-64.4],[-92.8,-63.7]],
    [east]:[[-69.7,-48.2],[-69.3,-47.3],[-69.1,-46.4],[-69.3,-45.4],[-69.7,-44.6],[-70.4,-43.9],[-71.2,-43.4],[-72.2,-43.3],[-73.1,-43.4],[-74.1,-43.9],[-74.8,-44.7],[-75.2,-45.7],[-75.2,-46.8],[-74.9,-47.8],[-74.3,-48.6],[-73.4,-49.2],[-72.3,-49.4],[-71.3,-49.3],[-70.4,-48.8]]
};
const cream='#f1e7d5', dark='#292528', timber='#49362a', wood='#74503c', pale='#e6daba', metal='#6b645f';
const lift=([x,z],h)=>[x,h,z];
const mix=([x,z],[u,v],t)=>[x+(u-x)*t,z+(v-z)*t];
const arc=([x,z],r,n,a=0)=>Array.from({length:n},(_,i)=>{
    const angle=a+Math.PI*2*i/n;
    return [x+r*Math.cos(angle),z+r*Math.sin(angle)];
});
const scale=(p,c,k)=>p.map(q=>mix(c,q,k));

function match(ctx,id){
    const b=ctx.data.buildings.find(v=>v.id===id);
    if(!b || b.k!=='yes' || b.part || b.hasParts || b.holes?.length || ctx.skipBuildings.has(id) ||
        b.minH!=null || b.minLv!=null || b.h!=null || b.lv!=null || b.estimatedHeight!=null ||
        b.estimatedLevels!=null || b.reviewedFloors!=null || b.rc || b.estimatedRoof || b.roofH!=null || b.roof || b.roofTags ||
        b.mat || b.c || b.shop || b.amenity || b.name || b.poly.length!==rings[id].length)return;
    if(b.poly.every(([x,z],i)=>x===rings[id][i][0] && z===rings[id][i][1]))return b;
}

// The sheet contains punched balusters, timber slats, the diamond roof
// cladding and two narrow luminaire strips. Night light never fills a wall.
function finish(){
    const sheet=canvas(512,512),mask=canvas(128,128);
    const g=sheet.getContext('2d'),e=mask.getContext('2d');
    g.fillStyle='#ffffff';g.fillRect(0,0,512,512);
    g.globalCompositeOperation='destination-out';
    for(let i=0;i<24;i++){
        const x=10+i*21.333;
        g.fillRect(x-1.04,1,2.08,129);
        for(const y of [17,70]){
            g.beginPath();
            g.moveTo(x,y-6);g.lineTo(x+4,y+2);g.lineTo(x+2,y+8);
            g.lineTo(x+3,y+39);g.lineTo(x-3,y+39);
            g.lineTo(x-2,y+8);g.lineTo(x-4,y+2);g.closePath();g.fill();
        }
    }
    g.globalCompositeOperation='source-over';
    for(let i=0;i<19;i++){
        g.fillStyle=i%3?'#b6ada0':'#cdc4b6';
        g.fillRect(i*27.5,137,1.88,123);
        g.fillStyle='#ede9d7';g.fillRect(i*27.5+2,137,3,123);
    }
    g.strokeStyle='#838389';g.lineWidth=2;
    for(let i=-7;i<28;i++)for(const s of [-1,1]){
        g.beginPath();g.moveTo(i*20,268);g.lineTo(i*20+s*114,390);g.stroke();
    }
    g.fillStyle='#f4f3ed';g.fillRect(0,396,512,116);
    for(let i=0;i<8;i++){
        g.fillStyle='#718cb4';g.fillRect(i*64,396,31,116);
    }
    g.fillStyle='#ffffff';g.fillRect(384,395,128,117);
    e.fillStyle='#000';e.fillRect(0,0,128,128);
    e.fillStyle='#ffe1a8';e.fillRect(98,101,12,25);
    e.fillStyle='#6bdfbb';e.fillRect(114,101,12,25);
    const m=new MeshStandardMaterial({map:canvasTexture(sheet),emissiveMap:canvasTexture(mask),
        emissive:'#fff',emissiveIntensity:0,alphaTest:.52,side:DoubleSide,vertexColors:true,roughness:.8});
    m.userData.dayGlow=0;m.userData.nightGlow=.53;m.name='bandstand-joinery';
    return m;
}

function panel(batch,a,b,c,d,colour,uv){
    if(!uv)return batch.quad(a,b,c,d,colour,'paint');
    const [u,v,U,V]=uv;
    batch.quad(a,b,c,d,colour,'trim',[u/512,1-V/512,U/512,1-V/512,U/512,1-v/512,u/512,1-v/512]);
}

function band(batch,lower,h,upper,H,c,uv){
    for(let i=0;i<lower.length;i++){
        const j=(i+1)%lower.length;
        panel(batch,lift(lower[j],h),lift(lower[i],h),lift(upper[i],H),lift(upper[j],H),c,uv);
    }
}

function between(batch,a,b,y,w,h,c){
    const [x,z]=mix(a,b,.5),dx=b[0]-a[0],dz=b[1]-a[1];
    batch.box(x,y,z,Math.hypot(dx,dz),h,w,c,'paint',Math.atan2(-dz,dx));
}

function pavilion(ctx,batch,b,deck){
    const p=b.poly,c=centroid(p),[x,z]=c,rail=spotWallColour(b)||'#443830';
    // The three treads track the existing two-edge arc in the northwest.
    const opening=p.slice(13,16);
    const treads=Array.from({length:4},(_,i)=>scale(opening,c,1+.063*i));
    const low=Math.min(...treads[3].map(q=>ctx.ground.heightAt(...q)));
    const rise=(deck-low)/4;
    for(let j=1;j<=3;j++){
        const ring=[...treads[j-1],...treads[j].slice().reverse()];
        const y=deck-rise*j;
        batch.prism(ring,low-.217,y,j%2?'#99958e':'#857f78','paint');
        ctx.ground.addFloor(ring,y);
    }
    const corners=[13,15,17,0,2,4,6,8,10,11].map(i=>mix(c,p[i],.971));
    const ceiling=deck+3.04;
    for(let j=0;j<corners.length;j++){
        const a=corners[j],q=corners[(j+1)%corners.length];
        const [X,Z]=a;
        batch.box(X,deck,Z,.136,3.114,.136,rail,'paint');
        batch.box(X,deck+.023,Z,.198,.169,.198,rail,'paint');
        batch.box(X,ceiling-.144,Z,.224,.14,.224,rail,'paint');
        if(j!==0){
            panel(batch,lift(q,deck+.087),lift(a,deck+.087),lift(a,deck+.826),lift(q,deck+.826),
                rail,[3,4,509,126]);
            between(batch,a,q,deck+.015,.141,.086,rail);
            between(batch,a,q,deck+.812,.169,.092,timber);
            const [X,Z]=mix(a,q,.5),dx=q[0]-a[0],dz=q[1]-a[1];
            ctx.box(X,Z,Math.hypot(dx,dz)*.5+.04,.103,Math.atan2(-dz,dx),{
                source:b.id,sources:[b.id],y0:low-.42,y1:deck+.9,wall:true});
        }
        between(batch,a,q,ceiling-.112,.102,.129,rail);
        // Two triangular brackets at each post, visible from inside the pavilion.
        for(const end of [corners[(j+corners.length-1)%corners.length],q]){
            batch.rod(lift(a,ceiling-.491),lift(mix(a,end,.177),ceiling-.066),.031,dark,'paint',4);
        }
    }
    // The darker overhanging eave runs beyond the posts. A closed soffit
    // above the stage conceals the roof interior without hiding the trusses.
    const eave=scale(corners,c,1.231),neck=scale(corners,c,.408);
    batch.prism(eave,ceiling,ceiling+.128,dark,'paint');
    band(batch,eave,ceiling+.124,neck,ceiling+.804,'#786b60');
    for(const [i,a] of eave.entries()){
        batch.rod(lift(a,ceiling+.128),lift(neck[i],ceiling+.815),.022,dark,'paint',4);
        const root=corners[i];
        batch.rod(lift(c,ceiling-.168),lift(root,ceiling-.035),.07,wood,'paint',4);
        batch.rod(lift(root,ceiling-.485),lift(a,ceiling+.014),.029,dark,'paint',4);
    }
    const skirt=scale(corners,c,.834);
    band(batch,skirt,ceiling+.347,scale(skirt,c,.988),ceiling+.461,metal);
    band(batch,scale(skirt,c,.988),ceiling+.461,neck,ceiling+.908,'#74675c');
    // Stepped lantern with ivory vertical boarding and tiny loft vents.
    for(let i=0;i<2;i++){
        const lower=scale(neck,c,i?.844:1),e=scale(lower,c,1.146);
        const y=ceiling+.801+i*.747;
        band(batch,lower,y,lower,y+.723,pale,[4,142,273,255]);
        batch.prism(e,y+.681,y+.755,metal,'paint');
        if(i===1)for(const [j,a] of lower.entries()){
            const q=lower[(j+1)%lower.length];
            const m=mix(c,mix(a,q,.5),1.013);
            const half=mix([0,0],[q[0]-a[0],q[1]-a[1]],.058);
            const A=[m[0]-half[0],m[1]-half[1]],B=[m[0]+half[0],m[1]+half[1]];
            panel(batch,lift(B,y+.047),lift(A,y+.047),lift(A,y+.124),lift(B,y+.124),dark);
        }
    }
    batch.cyl(x,ceiling+2.229,z,1.928,.761,'#66564c','paint',10,.035);
    batch.cyl(x,deck,z,.059,3.088,'#922e30','paint',10);
    const stripe=t=>[x+.062*Math.cos(t),deck+t*.033,z+.062*Math.sin(t)];
    for(let i=0;i<149;i++){
        const t=i*Math.PI/5,s=t+Math.PI/5;
        panel(batch,stripe(s),stripe(t),stripe(t).map((n,j)=>j===1?n+.087:n),
            stripe(s).map((n,j)=>j===1?n+.087:n),cream);
    }
    ctx.circle(x,z,.077,3.04,{source:b.id,y:deck});
}

const amber=[401,413,430,481],green=[462,419,493,490],boards=[4,142,273,255];

function kiosk(ctx,batch,b,deck){
    const c=centroid(b.poly),[x,z]=c,coffee=b.id===west;
    const stain=spotWallColour(b)||(coffee?'#644331':'#b73e34');
    const fringe=coffee?'#1e6054':cream,stripes=coffee?null:[2,400,380,502];
    const eave=deck+2.426,neck=scale(b.poly,c,.456);
    // The mapped circle covers the canopy. The counter leaves room for
    // pedestrians to approach under the awning on all four sides.
    band(batch,b.poly,eave-.114,b.poly,eave,fringe,stripes);
    band(batch,b.poly,eave,neck,eave+.379,fringe,stripes);
    const square=r=>arc(c,r*Math.SQRT2,4,Math.PI/4);
    const size=coffee?1.419:1.608;
    const wall=square(size),box=square(size+.303);
    ctx.poly(box,{source:b.id,sources:[b.id],holes:[],y0:deck-1,y1:eave+.36});
    batch.prism(wall,deck,deck+.962,stain,'paint');
    batch.prism(box,deck+.957,deck+1.035,coffee?wood:'#e8dcc5','paint');
    batch.prism(square(size-.56),deck+1.032,eave,timber,'paint');
    batch.prism(wall,eave-.363,eave+.103,timber,'paint');
    for(const [i,a] of wall.entries()){
        const q=wall[(i+1)%4];
        const pt=(t,d=0)=>mix(c,mix(a,q,t),1+d/size);
        const pane=(l,r,lo,hi,d,color,uv)=>{
            const A=pt(l,d),B=pt(r,d);
            panel(batch,lift(B,deck+lo),lift(A,deck+lo),lift(A,deck+hi),lift(B,deck+hi),color,uv);
        };
        // Frames, transoms and brackets supporting the projecting shelf.
        for(const t of [0,.27,.73]){
            const [X,Z]=pt(t);
            batch.box(X,deck,Z,.108,2.592,.108,coffee?'#37564b':timber,'paint');
            batch.rod(lift([X,Z],deck+.592),lift(pt(t,.277),deck+.963),.021,dark,'paint',4);
        }
        pane(.04,.96,.04,.91,.003,stain,boards);
        for(const t of [.075,.391,.817]){
            pane(t,t+.104,2.12,2.36,.008,'#ba9157',amber);
            pane(t+.046,t+.054,2.115,2.372,.013,timber);
            pane(t,t+.104,2.223,2.244,.013,timber);
        }
        if(coffee&&i===1){
            pane(.005,.994,1.035,2.091,.006,stain,boards);
            pane(.13,.46,1.21,1.972,.018,'#c16b20');
        }else if(coffee&&i===2){
            pane(.01,.981,1.035,2.091,.009,'#447aaa',boards);
        }else{
            // A recessed service hatch with two shelves, stacked cups
            // and different bottle heights behind the counter lip.
            pane(.015,.985,1.036,2.09,-.514,'#302728');
            between(batch,pt(.04,-.37),pt(.96,-.37),deck+1.516,.254,.042,wood);
            for(let k=0;k<11;k++){
                const [X,Z]=pt(.099+k*.08,k%3?-.369:-.1);
                const y=k%3?1.558:1.036,r=k%3?.049:.085;
                const colour=['#f1d8ae','#668a68','#b44f3d','#d2a249'][(i+k)%4];
                batch.cyl(X,deck+y,Z,r,.158+((i+k)%3)*.062,colour,'paint',6,k%3?.84:1.18);
            }
        }
        const [X,Z]=pt(.018,.119);
        batch.cyl(X,eave-.312,Z,.091,.189,dark,'paint',6,1.26);
        pane(-.005,.043,2.139,2.283,.233,'#edbc62',amber);
        batch.rod(lift(a,eave-.36),lift(mix(c,a,1.28),eave),.025,dark,'paint',4);
        pane(.009,.992,2.054,2.09,.053,coffee?'#9dddc2':cream,coffee?green:amber);
    }
    const collar=square(1.315),rim=square(1.377);
    batch.prism(collar,eave+.252,eave+.817,timber,'paint');
    batch.prism(rim,eave+.773,eave+.842,metal,'paint');
    for(const [i,a] of collar.entries()){
        const q=collar[(i+1)%4];
        for(let j=0;j<3;j++){
            const left=mix(c,mix(a,q,(j+.054)/3),1.013),right=mix(c,mix(a,q,(j+.946)/3),1.013);
            panel(batch,lift(right,eave+.395),lift(left,eave+.395),lift(left,eave+.732),
                lift(right,eave+.732),coffee?'#397568':pale);
        }
    }
    // Metal diamonds continue around the crown. A small cap closes the tip.
    for(let i=0;i<4;i++){
        const lat=i*Math.PI/8,hi=lat+Math.PI/8;
        band(batch,arc(c,1.299*Math.cos(lat),16),eave+.84+Math.sin(lat),
            arc(c,Math.max(.084,1.299*Math.cos(hi)),16),eave+.84+Math.sin(hi),
            '#b5b9c3',[0,270,106,386]);
    }
    batch.cyl(x,eave+1.829,z,.103,.124,metal,'paint',8,.56);
}

export function prepareBandstand(ctx){
    if(ctx.data.id!=='cismigiu')return;
    const records=[stage,west,east].map(id=>match(ctx,id)).filter(Boolean);
    if(!records.length)return;
    const clearances=[],aprons=[];
    // The photographed gravel next to the bandstand reaches the asphalt.
    // End the inferred aprons at the existing walks. Paint the mapped walks
    // over them later in the normal park pass, preserving the exact kerbs.
    const nearPath=(id,[a,b])=>ctx.data.ways?.find(w=>w.id===id&&w.k==='footway'&&
        w.pts.some(([x,z])=>x===a&&z===b));
    for(const b of records){
        ctx.skipBuildings.add(b.id);
        ctx.exclude.push(b.poly);
        if(b.id===stage&&nearPath('w753761842',[-92.7,-29.2])){
            const apron=[[-92.7,-29.2],[-91.9,-36.5],[-89,-42.6],[-83.5,-43.1],
                [-77,-41.8],[-73.8,-35],[-75.2,-28.6],[-81,-23.4]];
            aprons.push(apron);
        }
        if(b.id===west&&nearPath('w39300565',[-85.9,-68])){
            aprons.push([[-99.6,-66.2],[-91.2,-67.2],[-91,-59.8],[-92.6,-57.9],[-99.3,-58.3]]);
        }
        if(b.id===east&&nearPath('w39517726',[-62.5,-38.5])){
            aprons.push([[-76.2,-48.3],[-71.6,-50.8],[-67.4,-48],[-61,-40],
                [-64.9,-36.1],[-74.5,-40.6],[-76.8,-44.4]]);
        }
        clearances.push([...centroid(b.poly),b.id===stage?7.36:4.106]);
    }
    const hasApron=(x,z)=>x>-100&&x< -60&&z>-68&&z< -23&&aprons.some(p=>inPoly(x,z,p));
    return {
        hasApron,
        finish(){
            for(const p of aprons)ctx.painter.poly(p,'#ad9e86','dirt');
            const batch=new GeoBatch();
            for(const b of records){
                const levels=b.poly.map(q=>ctx.ground.heightAt(...q));
                const deck=Math.max(...levels)+(b.id===stage?.485:.054);
                batch.prism(b.poly,Math.min(...levels)-.23,deck,'#948f85','paint');
                ctx.ground.addFloor(b.poly,deck);
                ctx.painter.poly(scale(b.poly,centroid(b.poly),b.id===stage?1.338:1.235),b.id===stage?'#88847e':'#a69e90',b.id===stage?'asphalt':'slab');
                if(b.id===stage)pavilion(ctx,batch,b,deck);
                else kiosk(ctx,batch,b,deck);
            }
            const group=batch.build('cismigiu-bandstand',{matOverrides:{
                paint:new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.84}),
                trim:finish()
            }});
            group.userData.ids=records.map(b=>b.id);
            ctx.add(group);
        },
        clearInferredProps(){
            const keep=(t,source)=>(!hasApron(t.x,t.z)&&!clearances.some(([x,z,r])=>Math.hypot(t.x-x,t.z-z)<r))||
                source.some(([x,z])=>x===t.x&&z===t.z);
            ctx.trees=ctx.trees.filter(t=>keep(t,ctx.data.trees));
            ctx.lampPoints=ctx.lampPoints.filter(t=>t.noPost||keep(t,ctx.data.furniture.street_lamp));
        }
    };
}
