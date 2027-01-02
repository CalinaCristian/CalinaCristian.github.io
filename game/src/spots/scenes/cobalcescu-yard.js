// Two courtyards on the west side of Cișmigiu. Alignment and photo limits
// in research/cobalcescu-yard.md. Keep each replacement independent.
import { DoubleSide, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { roofMesh } from '../../building-roofs.js';
import { GeoBatch, canvas, canvasTexture, rng } from '../kit.js';
import { sourceRecord, triangulateSource } from '../source-buildings.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { current, material, pt, plaster, pane, iron, wood, cream } from './courts-detail.js';

const sites={
    w1478732489:{ring:[[-415.5,-80.1],[-421.5,-67.7],[-407.2,-60.9],[-404.9,-66.1],[-412.9,-70.1],[-409.6,-77.3]],
        draw:courtHouse, height:9.4, roof:'hipped'},
    w1478732490:{ring:[[-421.6,-94.8],[-429.3,-78.6],[-420.1,-74.3],[-417,-80.9],[-419.3,-82],[-414.8,-91.6]],
        draw:brickHouse, height:14.72, roof:'flat'},
};

export function prepareCobalcescu(ctx){
    if(ctx.data.id!=='cismigiu')return;
    const lots=ctx.data.buildings.filter(b=>{
        const site=sites[b.id];
        return site && !ctx.skipBuildings.has(b.id) && current(b,site.ring) && spotWallColour(b) &&
            b.estimatedHeight==null && b.reviewedFloors==null && !b.estimatedRoof;
    });
    if(!lots.length)return;
    for(const b of lots){
        ctx.skipBuildings.add(b.id);
        ctx.exclude.push(b.poly);
    }
    return ()=>{
        const batch=new GeoBatch(), buildings=[];
        const matOverrides={detail:material()};
        for(const b of lots){
            const {draw,height,roof}=sites[b.id];
            const r=sourceRecord({...b,estimatedHeight:height,estimatedRoof:roof},0,ctx.ground);
            const wall=(i,j)=>({...streetWall(batch,b.poly[i],b.poly[j],r.datum),batch});
            draw(ctx,batch,r,wall,spotWallColour(b),matOverrides);
            ctx.poly(b.poly,{source:b.id,sources:[b.id],y0:r.bottom-30,y1:r.datum+height});
            buildings.push({id:b.id,datum:r.datum,height});
        }
        const group=batch.build('cobalcescu-yard',{matOverrides});
        group.userData={buildings};
        ctx.add(group);
    };
}

const green='#204f48', sage='#396960', chalk='#e6e3d9';
function drawPorch(ctx,f,id,mats){
    const x=f.span-1.26, w=1.95, d=1.74;
    const [X,Z]=f.point(x,d/2);
    ctx.box(X,Z,w/2,d/2,f.yaw,{y0:f.base-1,y1:f.base+5.75,source:id,sources:[id]});
    f.box(x,-.58,w,1.86,d,d+.06,'#c6c5b6');
    f.box(x,1.28,w+.18,.19,d+.1,d+.13,chalk);
    f.box(x,5.47,w+.22,.13,d+.13,d+.15,iron);
    f.box(x,5.6,w+.33,.08,d+.19,d+.23,'#63736e');
    pane(f,x,1.47,1.37,3.15,.05,3,green);
    pane(f,x,.14,.74,.9,d+.02,3);
    // A separate glazed plane sits behind the leadwork. Leave the side
    // door clear of the three stone bands beneath the main windows.
    mats.porch=new MeshStandardMaterial({color:'#8badab',transparent:true,opacity:.28,
        depthWrite:false,roughness:.17,side:DoubleSide});
    const face=(a,b,bays,door)=>{
        const s={...streetWall(f.batch,a,b,f.base),batch:f.batch};
        const step=s.span/bays;
        s.panel(s.span/2,2.56,s.span,2.89,-.032,'#ffffff','porch');
        s.box(s.span/2,1.46,s.span,1.1,.016,.064,green);
        for(let i=0;i<=bays;i++)s.box(i*step,1.47,.055,4.02,.05,.097,iron);
        for(const y of [1.51,2.48,2.59,3.05,3.91,4.98,5.4])s.box(s.span/2,y,s.span,.042,.033,.054,iron);
        for(let i=0;i<bays;i++){
            const col=(i+1)%3;
            const mid=(i+.5)*step;
            if(i%2===0){
                s.box(mid+step/2,1.58,step*2-.15,.8,.045,.042,sage);
                s.box(mid+step/2,1.61,step*2-.22,.73,.063,.043,green);
            }
            const tile=(u,v,r,c)=>{
                s.quad(pt(s,u-r,v,.021),pt(s,u,v-r,.021),pt(s,u+r,v,.021),pt(s,u,v+r,.021),c);
            };
            for(const y of [2.83,5.2]){
                const c=['#1b639a','#c17728','#0a7249','#9e2c26'];
                for(let side=0;side<4;side++){
                    const corners=[[0,-.18],[step*.43,0],[0,.18],[-step*.43,0]];
                    const p=i=>pt(s,mid+corners[i][0],y+corners[i][1],.019);
                    const a=pt(s,mid,y,.019);
                    s.quad(a,p(side),p((side+1)%4),a,c[(side+i)%4]);
                }
            }
            if(i%2===0){
                tile(mid+step/2,4,.21,iron);
                tile(mid+step/2,4,.16,['#124387','#186039','#e1a641'][col]);
            }
        }
        if(door)s.box(.2,2.38,.23,.032,.1,.076,'#ad895f');
    };
    const p=(u,z)=>f.point(x+u,z);
    face(p(-w/2,d),p(w/2,d),4,false);
    face(p(-w/2,0),p(-w/2,d),4,true);
    face(p(w/2,d),p(w/2,0),4,false);
    const edge=x-w/2;
    for(let j=0;j<8;j++){
        const h=1.47-j*.19;
        f.box(edge-.155-j*.31,-.45,.31,h+.45,1.45,1.16,'#aeaa9e');
        f.box(edge-.167-j*.31,h-.055,.333,.055,1.47,1.2,chalk);
        f.box(edge-.15-j*.31,h,.03,.87,1.415,.032,iron);
    }
    const [sx,sz]=f.point(edge-1.24,.87);
    ctx.box(sx,sz,1.24,.58,f.yaw,{y0:f.base-.6,y1:f.base+1.47,source:id,sources:[id]});
    for(const y of [2.12,2.42])f.batch.rod(pt(f,edge,y,1.4),pt(f,edge-2.45,y-1.5,1.4),.022,iron,'paint',6);
}

// The perforated concrete boundary follows the line of No. 19, beside
// the gate in photos 1 and 2. Keep the right-hand leaf open for walkers.
function yard(ctx,f,id){
    const d=18.24, batch=f.batch;
    const fence={...streetWall(batch,f.point(-.3,d),f.point(16.2,d-.04),ctx.ground.heightAt(...f.point(9,d))),batch};
    const stone='#c6c0af', cap='#8d8678';
    const block=(s,x,w,h,t)=>{
        const [X,Z]=s.point(x,0);
        ctx.box(X,Z,w/2,t/2,s.yaw,{source:id,sources:[id],y0:s.base-1,y1:s.base+h});
    };
    for(const [lo,hi] of [[0,7.12],[11.84,16.5]]){
        const x=(lo+hi)/2,w=hi-lo,n=Math.round(w/.356);
        fence.box(x,-.51,w,1.42,.135,.27,cap);
        fence.box(x,.91,w,.07,.156,.312,stone);
        fence.box(x,1.61,w,.2,.148,.296,stone);
        fence.box(x,1.81,w,.075,.17,.34,cap);
        for(let j=1;j<n;j++)fence.box(lo+w*j/n,.98,.196,.63,.108,.216,stone);
        for(const u of [lo,hi]){
            fence.box(u,-.5,.371,2.63,.19,.38,stone);
            fence.box(u,2.13,.437,.094,.225,.45,cap);
        }
        block(fence,x,w+.36,2.13,.338);
    }
    fence.box(8.94,-.12,3.29,1.88,.043,.086,'#438076');
    fence.box(8.94,-.12,3.29,.47,.052,.104,green);
    for(let i=0;i<=22;i++)fence.box(7.3+.149*i,.29,.021,1.62,.075,.149,iron);
    for(const y of [.44,.92,1.7])fence.box(8.94,y,3.31,.038,.083,.166,iron);
    for(let j=0;j<11;j++){
        const x=7.44+j*.298;
        for(const i of [-1,1]){
            const [a,b,c]=[[x,.693],[x+i*.129,.85],[x,1.009]].map(([p,q])=>pt(fence,p,q,.075));
            batch.rod(a,b,.013,iron,'paint',4);
            batch.rod(b,c,.013,iron,'paint',4);
        }
    }
    block(fence,8.94,3.29,1.91,.15);
    // Roof eaves, steps, drive and trees are in the same metre frame.
    const pave=points=>ctx.painter.poly(points.map(([x,z])=>f.point(x,z)),'#afa899','slab');
    pave([[1.2,0],[8.96,0],[9.1,7.85],[11.95,17.98],[6.69,17.98],[6.16,9.1],[4.48,4.4],[1.2,3]]);
    pave([[-.7,18],[20.38,18],[20.41,20.7],[-.7,20.7]]);
    for(const [u,v,s] of [[.37,15.6,1.11],[3.78,15.5,1.18],[13.8,15.5,1.17],[14.69,12.2,.9],[1.04,6.9,.94]]){
        const [x,z]=f.point(u,v);
        if(!ctx.trees.some(t=>Math.hypot(t.x-x,t.z-z)<2.2))ctx.trees.push({x,z,s,kind:'broad'});
    }
}

function courtHouse(ctx,batch,r,wall,colour,mats){
    const eaves=r.profile.eavesM, top=r.datum+eaves;
    batch.prism(r.ring,r.bottom,top,'#c9cfcc','paint',{noTop:true});
    for(const face of roofMesh(r.ring,[],r.profile,triangulateSource).faces){
        const [a,b,c]=face.map(([x,y,z])=>[x,y+r.datum,z]);
        const up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
        batch.quad(a,up>0?b:c,up>0?c:b,a,'#766256','roofs');
    }
    const f=wall(3,4), side=wall(4,5);
    for(const s of [f,side]){
        const u=s.span/2;
        plaster(s,u,-.12,s.span,eaves+.12,.012,colour);
        s.box(u,eaves-.24,s.span,.2,.44,.47,'#6a4430');
        s.box(u,eaves-.09,s.span,.105,.5,.52,'#7e837b');
        for(let i=.2;i<s.span;i+=.64)s.box(i,eaves-.4,.091,.16,.38,.43,wood);
        for(const [x,y] of [[.19,-.12],[s.span-.23,5.12]])
            batch.rod(pt(s,x,y,.09),pt(s,x,eaves-.16,.09),.049,'#b0a589','paint');
        for(const x of s===f?[1.16,4.02]:[2.45,4.62,6.77]){
            pane(s,x,.19,1.02,.9,.033,2);
            pane(s,x,2.32,1.24,1.94,.038,3);
            for(const [j,w] of [1.51,1.62,1.72].entries()){
                s.box(x,2.11+j*.061,w,.069,.092+j*.05,.13+j*.05,chalk);
                s.box(x,4.26+j*.058,w,.064,.09+j*.036,.1+j*.036,chalk);
            }
            if(s!==side)continue;
            // Pointed fanlights and radiating fretwork over the return.
            const apex=pt(s,x,5.43,.031),base=pt(s,x,4.44,.031);
            for(const sign of [-1,1]){
                const a=pt(s,x+sign*.57,4.44,.031),b=pt(s,x+sign*.48,4.85,.031);
                const pts=sign===1?[base,a,b,apex]:[base,apex,b,a];
                batch.quad(...pts,'#8b7760','paint');
                for(let j=1;j<=3;j++)batch.rod(pt(s,x,4.45,.058),
                    pt(s,x+sign*(.62-j*.105),4.51+j*.22,.058),.03,chalk,'paint',5);
            }
        }
    }
    const u=f.span-2.47;
    for(const [d,rad,c] of [[.049,.47,wood],[.068,.437,'#b4af98'],[.083,.392,'#655c53']])
        batch.rod(pt(f,u,6.15,d-.022),pt(f,u,6.15,d),rad,c,'paint',24);
    f.box(u,5.75,.065,.8,.115,.046,wood);
    drawPorch(ctx,f,r.source.id,mats);
    yard(ctx,f,r.source.id);
}

function runningBond(){
    const sheet=canvas(384,256), g=sheet.getContext('2d'), rand=rng(1478732490);
    g.fillStyle='#fff';g.fillRect(0,0,384,256);
    for(let row=0;row<32;row++)for(let j=-1;j<16;j++){
        const n=Math.round(rand.range(215,255));
        g.fillStyle='rgb('+n+','+(n-4)+','+(n-7)+')';
        g.fillRect(24*j+12*(row%2),row*8,23,7);
    }
    const map=canvasTexture(sheet,{repeat:true,aniso:4});
    map.repeat.set(1/(16*.24),1/(32*.078));
    return new MeshStandardMaterial({map,vertexColors:true,roughness:.9});
}

function brickHouse(ctx,batch,r,wall,colour,mats){
    const q=r.ring,y=r.datum, f=wall(5,0), side=wall(4,5), wing=wall(3,4);
    mats.bond=runningBond();
    // The balcony recess is a cut into the actual prism. A separate sill
    // and floor slab bridge the 1.12 m void at each occupied level.
    const notch=[...q,f.point(4.46,0),f.point(4.46,-1.12),f.point(6.4,-1.12),f.point(6.4,0)];
    batch.prism(q,r.bottom,y+3.44,'#895743','bond',{noTop:true});
    batch.prism(notch,y+3.44,y+13.52,colour,'bond',{noTop:true});
    batch.prism(q,y+13.52,y+14.72,colour,'bond',{noTop:true});
    batch.flat(q,y+14.72,'#76685d','paint');
    const raise=(s,x,w,y,h)=>{
        const a=x-w/2,b=x+w/2;
        const ring=[s.point(a,-.07),s.point(b,-.07),s.point(b,-.34),s.point(a,-.34)];
        batch.prism(ring,s.base+y,s.base+y+h,colour,'bond');
        s.box(x,y+h,w+.09,.07,.015,.409,wood);
    };
    raise(f,3.18,f.span-1.7,14.72,.63);
    raise(wall(0,1),4.5,8.98,14.72,1.47);
    raise(f,5.42,2.26,13.34,1.52);
    const rails=(s,x,y,w,d)=>{
        for(const dx of [-1,0,1])s.box(x+dx*(w/2-.066),y,.051,.9,d-.056,.05,wood);
        for(let j=0;j<4;j++)s.box(x,y+.09+j*.243,w,.119,d,.088,'#863c29');
    };
    // Warm metal joinery continues around the two corner windows.
    const corner=(s,x,y,dir,i)=>{
        pane(s,x,y,2,1.54,.057,i,wood);
        for(const dy of [-.19,1.54])s.box(x,y+dy,2.38,.19,.286,.31,cream);
        s.box(x+dir*1.09,y,.18,1.54,.286,.31,cream);
    };
    for(let i=0;i<3;i++){
        const y=3.44+i*3.36;
        corner(f,1,y+.93,1,i);
        corner(side,side.span-1,y+.93,-1,i);
        for(const dy of [.74,2.47])f.box(-.02,y+dy,.54,.19,.286,.54,cream);
        f.box(.0,y+.93,.144,1.54,.092,.174,wood);
        pane(f,5.43,y+.22,1.78,2.37,-1.096,i+2,wood);
        for(const x of [4.34,6.52])f.box(x,y,.24,3.36,.21,.25,cream);
        f.box(5.43,y,2.42,.27,.33,1.47,cream);
        f.box(5.43,y+2.88,2.42,.48,.26,1.41,cream);
        rails(f,5.43,y+.27,2.14,.215);
        pane(wing,1.27,y+.25,1.72,2.2,.02,i,wood);
        wing.box(1.29,y,2.39,.23,.49,.53,cream);
        rails(wing,1.28,y+.23,2.23,.42);
        for(const x of [2.35,5.74])pane(side,x,y+.92,1.48,1.54,.034,i);
    }
    pane(f,5.4,1.91,1.8,1.29,.035,2,wood);
    f.panel(.94,-.07,1.92,2.65,.03,'#27302e');
    for(let i=0;i<12;i++)f.panel(.077+i*.157,.04,.146,2.4,.05,'#39423e');
    f.box(1.57,1.11,.056,.43,.114,.09,'#b6ad94');
    f.box(.95,2.53,2.22,.16,.76,.8,'#736f65');
    for(const s of [f,side])rails(s,s===f?1:side.span-1,14.72,2,.01);
    batch.rod(pt(f,3.02,-.12,.091),pt(f,3.02,3.45,.091),.038,'#baa481','paint');
}
