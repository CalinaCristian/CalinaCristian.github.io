// Vigilenței 3–5 and 7, seen in both Bucharest visits. Evidence and
// limitations of the architect's proposal are in research/vigilentei.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const profiles = {
    w172051235:[[-526.9,36.2],[-520.2,49.2],[-515.8,47.3],[-514.5,50.3],[-508,47.7],[-500.9,45],[-509.2,25.2],[-522.4,29.9]],
    w1270144063:[[-486.7,56.2],[-492.7,59.6],[-499.2,63.1],[-507.3,48.6],[-499.9,44.6],[-501.9,41],[-496.7,38.1]],
    w49480880:[[-497.2,69.1],[-488.2,59.5],[-478.8,68.3],[-487.8,77.8]]
};
const plaster='#e7dbbf', ivory='#f6ecd3', zinc='#565655', stone='#8f867a',
    metal='#515356', glass='#45505b', light='#7c8990', tile='#934738';
const lift=([x,z],y)=>[x,y,z];

export function prepareVigilentei(ctx) {
    // Projections differ slightly at the two scene origins.
    const palace=ctx.data.id==='buc-parliament';
    if(!palace && ctx.data.id!=='buc-old-town')return;
    const rows=Object.entries(profiles).map(([id,ring],i)=>{
        const b=ctx.data.buildings.find(w=>w.id===id);
        if(!b || b.k!==(i?'yes':'apartments') || b.poly.length!==ring.length ||
            b.part || b.hasParts || b.holes?.length || b.h!=null || b.lv!=null || b.minH!=null ||
            b.minLv!=null || b.estimatedHeight!=null || b.estimatedRoof || b.roof || b.roofH ||
            b.roofTags || ctx.skipBuildings.has(id))return;
        if(b.poly.every(([x,z],k)=>Math.abs(x-ring[k][0]-(palace?716.65:0))<.08 &&
            Math.abs(z-ring[k][1]+(palace?438.95:0))<.08))return b;
    });
    if(!rows.every(Boolean))return;
    for(const b of rows){
        ctx.skipBuildings.add(b.id);
        ctx.exclude.push(b.poly);
    }
    return ()=>{
        const batch=new GeoBatch();
        const heights=rows.flatMap(b=>b.poly.map(([x,z])=>ctx.ground.heightAt(x,z)));
        const y=Math.max(...heights), bottom=Math.min(...heights)-.32;
        const [house,wing,villa]=rows;
        const tone=spotWallColour(house);
        const wall=(a,b)=>streetWall(batch,a,b,y,true);
        const solid=(b,h,c,top)=>{
            batch.prism(b.poly,bottom,y+h,c,'paint',{noTop:true});
            ctx.poly(b.poly,{source:b.id,y0:bottom,y1:y+top});
        };
        solid(house,3.88,tone,7.65);
        batch.prism(house.poly,y+3.88,y+7.65,plaster,'paint',{noTop:true});
        batch.flat(house.poly,y+7.65,zinc,'paint');
        const p=house.poly;
        periodHouse(wall(p[0],p[1]),tone);
        for(const k of [1,2,3,4,5,6,7]){
            const w=wall(p[k],p[(k+1)%p.length]);
            bands(w);
            const n=Math.max(1,Math.floor(w.span/3.14));
            for(let j=0;j<n;j++)for(const h of [.96,4.67])
                casement(w,(j+.5)*w.span/n,h,1.09,2.08);
        }
        extension(batch,wing,wall,y,bottom,ctx);
        solid(villa,6.82,spotWallColour(villa),6.82);
        redRoof(batch,villa.poly,wall,y);
        ctx.add(batch.build('vigilentei'));
    };
}

function bands(w){
    const x=w.span/2;
    for(const [h,t,d,c] of [[0,.41,.06,stone],[3.67,.23,.11,ivory],[3.92,.1,.16,plaster],
        [7.36,.12,.085,ivory],[7.55,.18,.28,ivory],[7.73,.045,.31,zinc]])
        w.box(x,h,w.span+.024,t,d,d+.02,c);
}
function casement(w,x,h,width,height,d=0,door=false){
    const jamb=door?'#b4a999':ivory;
    w.panel(x,h-.08,width+.23,height+.21,d+.038,jamb);
    w.panel(x,h,width,height,d+.067,door?'#685744':glass);
    w.panel(x,h+height*.72,width-.1,height*.23,d+.09,light);
    w.panel(x,h,.065,height,d+.118,jamb);
    w.panel(x,h+height*.71,width,.056,d+.105,jamb);
    w.box(x,h-.08,width+.32,.09,d+.16,.19,stone);
    if(door)for(const s of [-1,1]){
        w.panel(x+s*width*.239,h+.14,width*.39,.63,d+.123,jamb);
        w.panel(x+s*width*.239,h+.91,width*.36,height-1.15,d+.135,'#322e2e');
        for(const dx of [-.09,.09])
            w.panel(x+s*width*.239+dx,h+.91,.018,height-1.15,d+.15,metal);
    }
}
function periodHouse(w,tone){
    bands(w);
    const x=w.span*.565;
    for(const [a,c] of [[.36,tone],[4.03,plaster]]){
        w.box(x,a,5.86,3.63,.24,.265,c);
        for(const j of [-1,1]){
            w.box(x+j*2.73,a,.52,3.67,.35,.21,c);
            for(let i=1;i<9;i++)w.panel(x+j*2.73,a+i*.41,.52,.031,.365,stone);
        }
    }
    for(let j=1;j<=7;j++) {
        w.panel(x,.37+j*.43,5.43,.019,.248,'#77a9a8');
        for(const [u,n] of [[(x-2.95)/2,x-2.95],[x+2.95+(w.span-x-2.95)/2,w.span-x-2.95]])
            w.panel(u,.37+j*.43,n,.022,.017,'#77a9a8');
    }
    for(const [h,t,d,c] of [[3.72,.22,.47,ivory],[3.94,.115,.53,plaster],[7.39,.16,.46,ivory],[7.56,.21,.6,ivory],[7.78,.07,.63,zinc]])
        w.box(x,h,6.02,t,d,d-.22,c);
    for(const sx of [-1.58,1.58]){
        casement(w,x+sx,.64,.57,2.51,.28);
        for(const h of [1.12,1.64,2.16,2.66])w.panel(x+sx,h,.57,.031,.41,metal);
        casement(w,x+sx,4.67,.82,2.12,.28);
    }
    casement(w,x,.18,1.37,2.91,.28,true);
    casement(w,x,4.43,1.42,2.36,.28);
    for(const sx of [-2.18,-.99,.99,2.18]){
        w.box(x+sx,4.14,.22,3,.428,.215,ivory);
        for(const h of [4.07,6.98])w.box(x+sx,h,.34,.15,.495,.26,stone);
    }
    for(const h of [.21,.075])w.box(x,h,2.42,.14,h>.1 ? .62 : .89,.73,stone);
    for(const u of [1.42,3.71,w.span-1.55]){
        casement(w,u,.96,1.19,2.13);
        casement(w,u,4.59,1.22,2.17);
        if(u<4) w.box(u,6.9,1.58,.16,.19,.22,ivory);
        else {
            const pt=(t,r,d)=>lift(w.point(u+r*Math.cos(t),d),w.base+6.74+r*Math.sin(t));
            for(let j=0;j<10;j++){
                const a=Math.PI*j/10,b=Math.PI*(j+1)/10;
                w.quad(pt(a,.72,.074),pt(b,.72,.074),pt(b,.61,.074),pt(a,.61,.074),ivory);
                w.quad(pt(a,.61,.069),pt(b,.61,.069),pt(a,0,.069),pt(a,0,.069),glass);
            }
        }
    }
}

// BIA Gociman sheet. The recessed upper storey follows the long street
// edge. The rear circulation core and end wall carry the lower overhang.
function extension(batch,b,wall,y,low,ctx){
    const p=b.poly,w=wall(p[3],p[2]), x=w.span/2;
    const inset=(t,d)=>w.point(t,-d);
    const wallColour=spotWallColour(b)||'#b1ac9f';
    const core=[p[0],p[1],inset(w.span,4.8),inset(0,4.8),...p.slice(4)];
    const pent=[p[0],p[1],inset(w.span,1.87),inset(0,1.87),...p.slice(4)];
    for(const [poly,a,z,c] of [[core,low,y+3.35,metal],[p,y+3.35,y+13.25,wallColour],[pent,y+13.25,y+16.36,stone]]){
        batch.prism(poly,a,z,c,'paint',{bottom:poly===p});
        ctx.poly(poly,{source:b.id,y0:a,y1:z});
    }
    const apron=[inset(0,4.8),inset(w.span,4.8),inset(w.span,-1.22),inset(0,-1.22)];
    batch.prism(apron,low,y+.07,'#8e8c85','paint');
    for(const u of [.37,x,w.span-.37]){
        const [X,Z]=inset(u,.44);
        batch.box(X,low,Z,.42,y+3.36-low,.46,metal,'paint',w.yaw);
        ctx.box(X,Z,.21,.23,w.yaw,{source:b.id,y0:low,y1:y+3.35});
    }
    for(const h of [3.35,6.65,9.95]){
        w.box(x,h,w.span,.23,.66,.69,plaster);
        const start=h===6.65?3.8:.72, end=h===6.65?w.span-.71:w.span-3.56;
        const n=7,d=(end-start)/n;
        for(let j=0;j<n;j++){
            const u=start+(j+.5)*d;
            w.panel(u,h+.29,d-.075,2.64,.055,j%3?glass:light);
            w.panel(u,h+.29,d-.04,.89,.614,'#859ca0');
        }
        w.box((start+end)*.5,h+1.19,end-start,.047,.65,.061,metal);
        w.box(x,h+3.18,w.span,.12,.66,.7,metal);
    }
    const top=wall(pent[3],pent[2]);
    for(let i=0;i<7;i++)casement(top,(i+.5)*top.span/7,13.84,1.64,1.87);
    top.box(x,16.3,w.span+.21,.16,.28,.32,zinc);
    for(const [a,b] of [[p[2],p[1]],[p[1],p[0]],[p[6],p[5]]]){
        const side=wall(a,b);
        for(let i=0;i<3;i++)casement(side,side.span*.61,4+i*3.3,1.87,1.91);
    }
}

function redRoof(batch,p,wall,y){
    const f=wall(p[0],p[3]), rear=wall(p[2],p[1]);
    const gable=(w,a,b)=>{
        const mid=w.span*(w===f ? .68 : .32);
        const peak=lift(w.point(mid,0),y+9.46);
        const left=lift(a,y+6.82), right=lift(b,y+6.82);
        w.quad(left,right,peak,peak,ivory);
        if(w===f){
            const v=(u,h)=>lift(w.point(u,.34),y+h);
            const breaks=[[0,6.82],[mid,9.46],[w.span,6.82]];
            for(let i=1;i<breaks.length;i++){
                const [l,a]=breaks[i-1], [r,b]=breaks[i];
                w.quad(v(l,a-.09),v(r,b-.09),v(r,b+.09),v(l,a+.09),metal);
            }
        }
        return peak;
    };
    const tip=gable(f,p[0],p[3]), far=gable(rear,p[2],p[1]);
    for(const [i,j] of [[0,1],[3,2]]){
        const edge=lift(p[i],y+6.82), end=lift(p[j],y+6.82);
        if(i===0)batch.quad(edge,tip,far,end,tile,'paint');
        else batch.quad(end,far,tip,edge,tile,'paint');
    }
    for(const w of [f,rear,wall(p[1],p[0]),wall(p[3],p[2])]){
        for(const h of [.75,3.88]){
            w.box(w.span/2,h-.44,w.span,.11,.14,.18,stone);
            if(w!==f)for(const u of [.34,.59,.77])casement(w,u*w.span,h,1.04,1.91);
        }
        w.box(w.span/2,6.68,w.span,.15,.19,.23,metal);
    }
    const mid=f.span*.68;
    const bay=(h,col)=>f.box(mid,h,7.45,.135,.46,.51,col);
    f.box(mid,.06,7.25,6.62,.29,.34,ivory);
    for(const h of [.45,3.51,6.76])bay(h,stone);
    for(const h of [.97,4.12]){
        for(const j of [-.7,.7])casement(f,mid+j,h,1.02,1.95,.31);
    }
    for(const d of [-.53,.53]){
        const u=mid+d;
        casement(f,u,7.09,.76,.72);
        const p=(t,r)=>lift(f.point(u+r*Math.cos(t),.087),y+7.81+r*Math.sin(t));
        for(let i=0;i<8;i++){
            const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
            f.quad(p(a,.49),p(b,.49),p(b,.38),p(a,.38),stone);
            f.quad(p(a,.38),p(b,.38),p(a,0),p(a,0),glass);
        }
    }
    const entry=4.02;
    casement(f,entry,.56,1.38,2.47,0,true);
    casement(f,entry,4.05,1.47,1.9);
    for(let i=0;i<4;i++)f.box(entry,i*.14,2.04,.14,1.29-i*.29,1.34-i*.29,stone);
    f.box(entry,3.17,2.32,.065,1.24,1.3,metal);
    for(const u of [entry-.93,entry+.93])
        batch.rod(lift(f.point(u,1.15),y+3.21),lift(f.point(u,0),y+3.56),.025,metal,'paint',6);
    for(let j=0;j<4;j++)f.box(entry-.9+j*.6,6.11,.09,.55,.39,.43,metal);
    // Faceted stair turret in the north corner of the street frontage.
    const [X,Z]=f.point(1.64,-1.27);
    const turret=(h,r,t,c,rt=r)=>batch.cyl(X,y+h,Z,r,t,c,'paint',8,rt/r,0,f.yaw+Math.PI/8);
    turret(.01,1.92,7.37,ivory);
    const faceAt=(t)=>{
        const a=t*Math.PI/4+Math.PI/8;
        return f.point(1.64+1.92*Math.sin(a),-1.27+1.92*Math.cos(a));
    };
    const side=wall(faceAt(-2),faceAt(-1));
    for(const h of [.81,3.11,5.63])casement(side,side.span/2,h,.66,1.22);
    for(const h of [2.65,5.25,7.36])turret(h,2.03,.16,stone);
    turret(7.515,2.24,.12,metal);
    turret(7.635,2.18,1.075,tile,.85);
    turret(8.71,.88,.22,tile,.47);
    turret(8.93,.056,.59,metal);
    for(const h of [2.56,5.16,7.27])turret(h,2.05,.09,ivory);
}
