// Pasajul Francez and Covaci 13, measured elevations and photos in
// research/lipscani-profiles.md. Scale the bay rhythm to each OSM edge.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const ring=[[212.6,77.8],[231.7,52],[237.2,56],[218.4,82.1],[217.3,83.3],[213.3,80.3]];
const stone='#e4e0da', shade='#b6b1ad', shadow='#948e89', wood='#544842', metal='#383634';
const glass=['#31363b','#444447','#343237','#3d4041','#282d32'];

// Worn lime finish from the pre-screen photographs. The mapped colour
// tints this shared surface. Concentrate chips below the lower moulding.
function plaster() {
    const sheet=canvas(512,512), g=sheet.getContext('2d'), random=rng(14114);
    const wash=g.createLinearGradient(0,0,0,512);
    wash.addColorStop(0,'#d5d0ce'); wash.addColorStop(.08,'#fafafa');
    wash.addColorStop(.63,'#ffffff'); wash.addColorStop(1,'#cdc6c0');
    g.fillStyle=wash; g.fillRect(0,0,512,512);
    for (let i=0;i<220;i++) {
        const x=random()*512,y=random()*512;
        const streak=g.createLinearGradient(x,y,x,y+90);
        streak.addColorStop(0,'rgba(95,81,63,.055)');
        streak.addColorStop(1,'rgba(95,81,63,0)');
        g.fillStyle=streak; g.fillRect(x,y,1+random()*22,90);
    }
    for(let i=0;i<92;i++) {
        const x=random()*512, y=358+random()*154, r=3+10*random();
        g.fillStyle=i%3 ? 'rgba(154,117,94,.18)' : 'rgba(244,236,219,.26)';
        for(let j=0;j<45;j++) g.fillRect(x+(random()-.5)*r,y+(random()-.5)*r*1.8,1+random()*3,1+random()*2);
    }
    const pixels=g.getImageData(0,0,512,512);
    for(let i=0;i<pixels.data.length;i+=4) {
        const grain=22*random()-11;
        for(let c=0;c<3;c++) pixels.data[i+c]+=grain;
    }
    g.putImageData(pixels,0,0);
    return new MeshStandardMaterial({map:canvasTexture(sheet,{repeat:true}),vertexColors:true,roughness:.97});
}

export function covaciThirteenFits(b) {
    return b.id==='w658204333' && b.k==='yes' && !b.part && !b.hasParts && !b.holes?.length &&
        b.h==null && b.lv==null && b.minH==null && b.minLv==null &&
        !b.roof && b.roofH==null && !b.roofTags && b.estimatedRoof==='skillion' &&
        b.estimatedHeight===11.35 && b.reviewedFloors===2 && b.poly.length===ring.length &&
        ring.every(([x,z],i)=>b.poly[i][0]===x && b.poly[i][1]===z);
}

function upper(f,x,i,{blind=false,door=false,front=false}={}) {
    const bottom=door ? 4.94 : 5.75, w=front ? 1.2 : 1.25;
    // The arch has only a shallow rise over a rectangular fanlight.
    f.panel(x,9.05,w+.19,.42,.084,shade);
    f.panel(x,9.10,w+.09,.32,.098,stone);
    f.panel(x,9.155,w-.05,.21,.112,'#d5d2d1');
    f.panel(x,bottom-.035,w+.26,8.08-bottom,.086,shade);
    f.panel(x,bottom,w,8.04-bottom,.108,blind ? '#c4c0ba' : wood);
    const crown=t=>8.04+.106*(1-t*t);
    for(let j=0;j<6;j++) {
        const arch=(k,rise)=>{
            const t=k/3-1, [a,b]=f.point(x+t*(w+.26)/2,.134);
            return [a,f.base+crown(t)+rise,b];
        };
        f.quad(arch(j,-.036),arch(j+1,-.036),arch(j+1,.104),arch(j,.104),stone);
    }
    for (const sign of [-1,1]) {
        f.box(x+sign*(w+.1)/2,bottom,.10,8.025-bottom,.139,.095,stone);
        if (!door) {
            f.box(x+sign*.43,5.30,.18,.325,.17,.12,shade);
            f.box(x+sign*.43,5.34,.11,.25,.181,.018,stone);
        }
        if(blind) continue;
        const centre=x+sign*w*.236;
        f.panel(centre,bottom+.085,w*.433,7.47-bottom-.085,.119,glass[i%glass.length]);
        f.panel(centre,7.525,w*.433,.454,.12,glass[(i+1)%glass.length]);
        f.panel(centre-.24,bottom+.12,.022,7.44-bottom-.12,.128,shade);
    }
    if(!door) {
        f.box(x,5.585,w+.36,.075,.238,.198,shade);
        f.box(x,5.657,w+.44,.09,.265,.235,stone);
    }
}

function gate(f,x,y,w,h) {
    f.box(x,y,w+.22,h+.12,.112,.08,shadow);
    f.panel(x,y,w,h,.13,'#37312d');
    for(let i=0;i<13;i++) f.panel(x+(i-6)*w/13,y,.026,h,.15,'#655e59');
    for(let i=1;i<9;i++) f.panel(x,y+i*h/9,w,.018,.16,'#524b45');
    f.box(x,y,.059,h,.184,.062,metal);
    f.box(x,y+h,w+.28,.108,.19,.16,stone);
}

export function covaciThirteen(ctx,b) {
    const v=ctx.extras.buildings.geometryCache.volumes.find(vol=>vol.source===b.id);
    if (!v) return;
    const batch=new GeoBatch(), p=b.poly, base=v.datum, h=v.h-base;
    const wall=(l,r)=>streetWall(batch,p[l],p[r],base,true);
    const side=wall(1,0), bevel=wall(0,5), front=wall(5,4), end=wall(4,3);
    const colour=spotWallColour(b);
    for(const f of [side,bevel,front,end]) {
        const x=f.span/2;
        const at=(s,y)=>{const [a,b]=f.point(s,.056);return [a,y,b];};
        const repeat=f.span/6;
        batch.quad(at(0,v.minH),at(f.span,v.minH),at(f.span,v.h),at(0,v.h),
            colour,'plaster',[0,0,repeat,0,repeat,1,0,1]);
        f.box(x,v.minH-base,f.span,base+.26-v.minH,.081,.06,shadow);
        for (const [y,depth] of [[3.05,.126],[4.88,.208],[8.85,.139],[h-.32,.21]]) {
            f.box(x,y-.062,f.span,.062,depth-.022,depth,shade);
            f.box(x,y,f.span,.085,depth,depth,stone);
        }
        f.box(x,h-.2,f.span,.104,.286,.27,stone);
        f.box(x,h-.096,f.span,.096,.333,.33,shadow);
    }
    gate(front,front.span*.45,-.17,1.80,2.61);
    upper(front,front.span*.27,1,{front:true});
    upper(front,front.span*.65,4,{front:true});
    upper(bevel,bevel.span/2,1,{blind:true});
    gate(bevel,bevel.span/2,-.16,1.17,2.18);
    for(const x of [.22,front.span-.22]) {
        for(let i=0;i<9;i++) front.box(x,5.05+i*.494,.392,.454,.127,.107,stone);
    }
    const pitch=side.span/14;
    for(let i=0;i<14;i++) {
        const x=(i+.5)*pitch;
        upper(side,x,i,{door:i===6,blind:i===12});
        if(i) {
            side.box(x-pitch/2,5.02,.389,4.58,.105,.079,shade);
            for(let j=0;j<9;j++) side.panel(x-pitch/2,5.08+j*.498,.341,.462,.124,stone);
        }
        if(i<7) {
            side.panel(x,3.18,1.39,.72,.068,shade);
            side.panel(x,3.22,1.31,.64,.074,colour);
        }
        if (i>=1 && i<=4) {
            side.box(x,.41,1.48,2.54,.102,.08,shadow);
            side.panel(x,.5,1.37,2.36,.118,glass[i]);
            side.panel(x,.5,.065,2.36,.129,wood);
        } else if (i>=8 && i<=10) {
            side.box(x,1.54,1.57,.62,.092,.06,shadow);
            side.panel(x,1.6,1.45,.50,.112,glass[i%5]);
            side.panel(x,1.6,.055,.50,.13,wood);
        }
    }
    // The survey shows infill at the south end and the balcony slab over
    // the middle pair. Omit the missing ironwork in the passage photograph.
    const infill=side.span*.923;
    side.box(infill,.19,3.67,1.63,.084,.051,shadow);
    side.panel(infill,.245,3.55,1.53,.096,'#b7b1aa');
    side.box(infill,.22,.088,1.59,.109,.063,shade);
    const balcony=side.span*.505;
    side.box(balcony,4.69,4.70,.21,1,.989,shade);
    side.box(balcony,4.87,4.76,.089,1.034,1.022,stone);
    for(const u of [-2.07,2.07]) side.box(balcony+u,4.24,.24,.45,.59,.58,shadow);
    const group=batch.build('covaci-thirteen',{matOverrides:{plaster:plaster()}});
    group.userData.source=b.id;
    ctx.add(group);
}
