// Street-facing relief only. See research/domnita-anastasia.md.
import { DoubleSide, MeshStandardMaterial, Vector3 } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { SHOP_FLOOR_M } from '../source-facade.js';
import { SHARED_CENTRE } from '../shared-centre.js';

const ivory='#f1e8d7', stone='#e4d5bd', oak='#473831', bronze='#50473e', rust='#702d30';

// Both extracts stop their detailed road surface before this block.
// Keep the mapped approaches to the two ends of Domnița Anastasia.
export const domnitaWays=['w242610302','w665008030','w231242710','w231242709','w231246480','w252664532'];

// Four glazing variants, open ironwork and a repeating carved rosette.
// Keep night light in the panes, away from the surrounds and railings.
function details() {
    const sheet=canvas(512,512), mask=canvas(128,128);
    const g=sheet.getContext('2d'), m=mask.getContext('2d');
    m.fillStyle='#000';m.fillRect(0,0,128,128);
    for(let i=0;i<4;i++){
        const x=i*128, sky=g.createLinearGradient(x,0,x+70,250);
        sky.addColorStop(0,'#9ba4ad');sky.addColorStop(.57,'#48515c');sky.addColorStop(1,'#282628');
        g.fillStyle=sky;g.fillRect(x,0,128,250);
        if(i===1 || i===3){m.fillStyle='#fdb777';m.fillRect(x/4+1,1,30,60);}
        for(let k=0;k<[16,48,5,104][i];k+=3){
            g.fillStyle='rgba(220,211,194,'+(.45+.19*Math.sin(k*.41))+')';
            g.fillRect(x+k,3,3,244);
        }
        for(let j=0;j<6;j++){
            g.fillStyle='#16161844';g.fillRect(x+21*j,135+28*Math.sin(j+3*i),21,116);
        }
    }
    g.strokeStyle=g.fillStyle='#fff';
    for(const y of [262,276,394,409])g.fillRect(4,y,504,5);
    for(let j=0;j<8;j++){
        const x=32+64*j;
        g.fillRect(x-2,262,4,151);
        for(const s of [-1,1])for(const t of [-1,1]){
            g.beginPath();g.moveTo(x,338);
            g.bezierCurveTo(x+s*29,338+t*12,x+s*35,338+t*51,x+s*14,338+t*51);
            g.bezierCurveTo(x+s*6,338+t*48,x+s*8,338+t*38,x+s*16,338+t*40);
            g.lineWidth=4;g.stroke();
        }
        for(const [dy,c] of [[4,'#756250'],[0,'#fff8e6']]){
            g.fillStyle=c;
            for(let l=0;l<8;l++){
                const a=l*Math.PI/4;
                g.beginPath();g.ellipse(x+16*Math.sin(a),465+dy+16*Math.cos(a),5,13,-a,0,Math.PI*2);g.fill();
            }
        }
        g.fillStyle='#fff';
    }
    const mat=new MeshStandardMaterial({map:canvasTexture(sheet),vertexColors:true,side:DoubleSide,
        roughness:.59,alphaTest:.32,emissiveMap:canvasTexture(mask),emissive:'#ffffff',emissiveIntensity:0});
    mat.name='domnita-ironwork';mat.userData.dayGlow=0;mat.userData.nightGlow=.48;
    return mat;
}

function facade(batch,a,b,v,wall) {
    const f=streetWall(batch,a,b,v.datum,true), w=f.span;
    function pt(x,y,d){const [X,Z]=f.point(x,d);return [X,y+v.datum,Z];}
    function strip(x,y,z,d,h,c,l,t,r,bottom,end=d){
        const uv=[l,512-bottom,r,512-bottom,r,512-t,l,512-t].map(u=>u/512);
        batch.quad(pt(x,y,d),pt(z,y,end),pt(z,y+h,end),pt(x,y+h,d),c,'detail',uv);
    }
    function band(y,h,d,c){f.box(w/2,y,w,h,d,d+.008,c);}
    function relief(x,y,len,h,c){strip(x-len/2,y,x+len/2,.172,h,c,1,426,511,506);}
    function balcony(x,y,len,c){
        const l=x-len/2,r=x+len/2;
        f.box(x,y-.13,len+.08,.13,.84,.87,c===rust ? stone : wall);
        strip(l,y,r,.81,.78,c,1,258,511,418);
        for(const p of [l,r])strip(p,y,p,.14,.78,c,1,258,250,418,.81);
    }
    // Segmental heads, shallow returns and timber transoms.
    function opening(x,y,len,h,i,trim=ivory,frame=oak,rise=.09){
        const radius=len/2, top=y+h-rise, u=(i%4)*128;
        f.panel(x,y,len,top-y,.101,frame);
        strip(x-radius+.053,y+.045,x+radius-.053,.114,top-y-.056,'#fff',u+6,4,u+122,245);
        f.panel(x,y,.048,h,.125,frame);
        f.panel(x,top-(top-y)*.23,len,.052,.127,frame);
        // The sill and arch close the jamb ends, so omit both caps.
        for(const s of [-1,1]){
            f.panel(x+s*(radius+.045),y,.09,top-y,.149,trim);
            for(const edge of [0,.09]){
                const a=x+s*(radius+edge), right=(s>0)===(edge>0);
                const l=right?.149:.061, r=right?.061:.149;
                f.quad(pt(a,y,l),pt(a,y,r),pt(a,top,r),pt(a,top,l),trim);
            }
        }
        f.box(x,y-.062,len+.24,.065,.183,.19,trim);
        if(!rise){f.box(x,top,len+.23,.095,.155,.16,trim);return;}
        const n=rise>.25?10:4;
        const arc=(j,off)=>pt(x-(radius+off)*Math.cos(Math.PI*j/n),
            top+(rise+off)*Math.sin(Math.PI*j/n),off?.149:.113);
        for(let j=0;j<n;j++){
            const p=arc(j,0),q=arc(j+1,0);
            f.quad([p[0],v.datum+top-.016,p[2]],[q[0],v.datum+top-.016,q[2]],q,p,'#58606a');
            f.quad(p,q,arc(j+1,.09),arc(j,.09),trim);
        }
    }
    // A thin street parapet can rise into the pitched roof envelope.
    function body(y,top,c){
        band(y,top-y,.062,c);
        band(top-.13,.13,.229,c);band(top-.215,.086,.151,c);
    }
    return {...f,wall,w,m:w/2,top:v.h-v.datum,band,body,balcony,opening,relief,strip,pt};
}

function corner(f,side) {
    const {m,w,wall,opening,band}=f;
    f.body(-.49,5.53,wall);
    band(2.68,.08,.147,'#b5aba1');
    band(.08,.15,.116,bronze);
    if(side===1){
        // Close the outside corner where perpendicular mouldings separate.
        f.box(w,0,.123,5.48,.087,.2,wall);
        opening(m,2.96,1.57,2.03,0,ivory,oak,0);
        opening(m,.05,1.84,2.43,3,ivory,oak,.78);
        f.balcony(m,2.89,2.34,'#201d20');
        f.box(m,5.51,2.08,.34,.16,.45,wall);
        f.box(m,5.81,2.23,.11,.23,.55,wall);
        for(const s of [-1,1]){
            f.box(m+s*1.12,5.47,.27,.49,.22,.49,wall);
            f.box(m+s*1.08,2.48,.104,.31,.47,.5,bronze);
            f.box(m+s*(m-.17),.12,.065,5.19,.135,.112,'#676669');
        }
        f.relief(m,5.56,1.5,.266,stone);
        return;
    }
    const west=side===2, n=west?5:4;
    const span=west ? w*.84 : w;
    for(let i=0;i<n;i++){
        const x=span*(i+.5)/n;
        opening(x,3.07,west?1.2:.91,1.78,i,ivory,'#9a7769');
        if(!west || i<2)opening(x,i===1?.04:.27,west?1.72:1.32,i===1?2.38:2.15,i+1,ivory,oak,.61);
        else opening(x,.69,1.18,1.7,i+1);
    }
    if(west){
        const x=(span+w)/2;
        opening(x,2.99,1.18,1.78,1,wall,oak);
        opening(x,.03,1.38,2.27,2,stone,oak,0);
    }
}

function narrow(f,red){
    const {m,w,wall,top,band,box}=f;
    const low=SHOP_FLOOR_M, high=top+.39, trim=red?'#8a7669':ivory, pitch=w*.268;
    f.body(low,high,wall);
    const rise=(high-low)/(red?2:1);
    for(let j=0;j<(red?2:1);j++){
        const y=low+j*rise+.31;
        band(y-.26,.087,.174,trim);
        for(let i=-1;i<=1;i++){
            const x=m+i*pitch, span=pitch*.69, h=rise*.58;
            f.opening(x,y+(i?.24:0),span,h-(i?.24:0),j+i+2,trim,red?rust:oak,0);
            box(x,y+h+.115,span+.39,.078,.207,.218,trim);
            if(red && i)f.relief(x,y-.052,span+.16,.246,'#a4836c');
        }
        f.balcony(m,y-.043,pitch*1.19,red?rust:'#372e2c');
    }
    for(const s of [-1,1]){
        box(m+s*(m-.214),low,.16,high-low-.25,.151,.17,trim);
        box(m+s*(m-.214),high-.55,.287,.19,.21,.235,trim);
        if(!red)f.panel(m+s*1.68,high-.66,.72,.25,.109,bronze);
    }
    if(red)f.relief(m,high-.73,w-.4,.42,'#967663');
    else {
        box(m,high-1.23,w-.89,.113,.205,.23,ivory);
        for(let i=0;i<14;i++)box((i+.5)*w/14,high-.38,.063,.16,.226,.238,bronze);
        for(const s of [-1,1]){
            const p=(x,dy)=>f.pt(m+s*x,high-1.106+dy,.19);
            if(s>0)f.quad(p(0,.33),p(.94,0),p(.94,.084),p(0,.414),ivory);
            else f.quad(p(.94,0),p(0,.33),p(0,.414),p(.94,.084),ivory);
            box(m+s*.84,low+.53,.103,rise-1.76,.159,.17,ivory);
        }
        box(m,high-.95,.27,.48,.238,.25,'#a78768');
    }
}

function museum(f){
    const {w,m,band,wall,opening}=f;
    f.body(-1.48,6.45,wall);
    for(let i=0;i<13;i++) f.panel(m,.17+i*.442,w,.018,.078,'#ae9b81');
    band(2.62,.119,.226,stone);
    band(5.78,.088,.174,stone);
    for(let j=0;j<5;j++){
        f.relief((j+.5)*w/5,5.875,w/5,.31,stone);
        for(const s of [-1,1]){
            const i=2*j+(s===1?1:0), x=w*(j+.5+s*.218)/5;
            opening(x,3.17,.98,2.04,i,ivory,oak);
            f.box(x,5.432,1.43,.096,.198,.21,stone);
            f.panel(x,2.847,.985,.246,.096,'#8a5b49');
            f.relief(x,2.844,.982,.244,'#c59e7b');
            if(i<4)f.strip(x-.49,3.17,x+.49,.14,1.95,bronze,4,259,259,417);
            if(j===1)continue;
            const door=i===9;
            opening(x,door?-1.5:.46,door?.98:1.24,door?3.77:1.81,i,stone,oak,.135);
            f.strip(x-.48,door?-1.43:.48,x+.48,.135,door?3.54:1.63,bronze,4,259,258,417);
        }
    }
    opening(w*.3,-1.5,2.38,3.92,2,ivory,oak,.42);
    f.panel(w*.3,-1.45,2.32,3.45,.132,'#352724');
    f.strip(w*.3-1.16,-1.43,w*.3+1.16,.14,3.42,bronze,4,259,508,417);
}

const streets={
    w1151081659:[[0,1,6.61],[1,2,4.98],[2,3,18.8]],
    w1151081658:[[0,1,4.9]],
    w1151081657:[[0,1,7.14]],
    w79427454:[[1,0,17.55]]
};

export function domnitaAnastasia(ctx){
    const batch=new GeoBatch(), fronts=[];
    const solids=ctx.extras.buildings.geometryCache.volumes;
    for(const b of ctx.data.buildings){
        const edges=streets[b.id], site=SHARED_CENTRE[b.id];
        if(!edges || b.estimatedHeight!==site.h || b.estimatedRoof!==site.roofShape ||
            b.reviewedFloors!==site.floors || b.c || b.mat || b.holes?.length ||
            !site.accepts(ctx.data.id,{...b,estimatedHeight:null,estimatedRoof:null}))continue;
        const v=solids.find(v=>v.source===b.id);
        const wall=spotWallColour(b);
        if(!v || !wall || v.residual || Math.abs(v.roofTop-v.datum-site.h)>.001)continue;
        const faces=edges.map(([a,z])=>facade(batch,b.poly[a],b.poly[z],v,wall));
        if(faces.some((f,i)=>Math.abs(f.w-edges[i][2])>.15))continue;
        if(edges.length===3)faces.forEach(corner);
        else if(b.id==='w79427454')museum(faces[0]);
        else narrow(faces[0],b.id==='w1151081658');
        fronts.push(b.id);
    }
    if(!fronts.length)return;
    const group=batch.build('domnita-anastasia',{castShadow:false,matOverrides:{detail:details()}});
    group.userData.noFloor=true;
    group.userData.fronts=fronts;
    ctx.add(group);
    const eye=new Vector3(), {center}=group.children[0].geometry.boundingSphere;
    ctx.onUpdate((dt,s)=>{
        s.camera.getWorldPosition(eye);
        group.visible=eye.distanceToSquared(center)<190*190;
    });
}
