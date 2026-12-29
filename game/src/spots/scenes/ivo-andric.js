// Ivo Andric 8, ARCEN 4081. See research/old-town-courts.md for
// the limited view through the trees and the extent of the reconstruction.
import { GeoBatch, inPoly } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const id='w1071303658', ring=[[577.6,-303.4],[572,-314.4],[575.3,-315.9],[574.7,-317.7],
    [580.7,-320.4],[581.7,-318.4],[588.3,-321.2],[591.3,-313.1],[584.1,-309.2],[585.1,-307]];
const frame='#543729', oak='#704131', iron='#403c39', trim='#dec6a0', stone='#918373';

function casement(f,u,y,barred) {
    const w=1.21,h=1.78;
    f.panel(u,y-.06,w+.22,h+.16,.067,trim);
    f.panel(u,y,w,h,.079,'#443329');
    for(const side of [-1,1]){
        const x=u+side*.275;
        f.panel(x,y+.07,.493,h-.14,.086,barred?'#333333':'#40484d');
        f.panel(x,y+1.35,.493,.34,.093,barred?'#4b4943':'#65716f');
        f.box(u+side*.589,y,.067,h,.135,.065,frame);
    }
    f.box(u,y,.058,h,.129,.066,frame);
    f.box(u,y+1.29,w,.06,.143,.081,frame);
    f.box(u,y-.084,w+.26,.09,.212,.17,stone);
    if(barred){
        for(let i=-4;i<=4;i++) f.panel(u+i*.138,y,.024,h,.168,iron);
        for(const v of [.24,1.45]) f.box(u,y+v,w+.1,.026,.194,.034,iron);
    }
}

function porch(f) {
    const u=f.span*.5;
    // The concrete walk rises very slightly across the courtyard.
    for(let i=0;i<6;i++)f.box(u,-.15+i*.009,1.34,.189,2.21+i*1.076,1.071,'#ae9d88');
    for(let i=0;i<3;i++) f.box(u,i*.129-.18,2.16-i*.06,.305,1.17-.28*i,1.17-.28*i,stone);
    f.panel(u,.38,1.68,2.53,.068,'#493126');
    for(const s of [-1,1]){
        const x=u+s*.361;
        f.panel(x,.41,.696,2.39,.085,oak);
        for(const v of [.56,1.39]){
            f.panel(x,v,.546,.718,.1,frame);
            f.panel(x,v+.044,.46,.624,.116,'#623627');
        }
        for(const i of [-1,1]) f.panel(x+.141*i,2.21,.246,.433,.105,'#333330');
        f.box(u+.839*s,.38,.12,2.6,.16,.124,frame);
        f.box(u+1.07*s,2.51,.108,.5,.56,.51,frame);
    }
    f.box(u+.08,1.42,.074,.16,.152,.055,'#b78e55');
    f.box(u,2.927,2.64,.137,1.042,1.046,frame);
    f.box(u,3.064,2.72,.071,1.087,1.092,'#854435');
}

// Small groups of descending branches. Vary radius and phase around
// each trunk so there are gaps between the sprays, as in ARCEN 14530.
function spruce(batch,x,y,z,h,r) {
    batch.cyl(x,y-.12,z,.109,h,'#684530','paint',7,.21);
    batch.cyl(x,y-.08,z,r*.7,.108,'#786249','paint',12,.93);
    const shades=['#43512b','#586434','#697040','#334423'];
    for(let i=0;i<10;i++){
        const t=i/10, a0=t*15+x, b=y+h*(.22+t*.79), w=r*(1-.72*t*t);
        batch.cyl(x,b-h*.041,z,w*.47,h*.144,shades[(i+1)%4],'paint',6,0,0,a0);
        for(let j=0;j<8;j++){
            const a=a0+j*Math.PI/4, reach=w*(.91+.19*Math.cos(7*i+12*j));
            const dx=Math.cos(a)*reach, dz=Math.sin(a)*reach;
            const start=b+.09*Math.cos(5*j), drop=w*(.25-.39*t+.12*Math.sin(a));
            const p=(d,s)=>[x+d*dx-s*dz,start-d*drop,z+d*dz+s*dx];
            batch.rod(p(0,0),p(1,0),w*.158,shades[(i+j)%4],'paint',3,0);
            for(const side of [-1,1]){
                const tip=p(.87,side*.21);
                tip[1]-=w*(.078+.115*Math.cos(a*3+side));
                batch.rod(p(.37,0),tip,w*.117,shades[(i+j+side+4)%4],'paint',3,0);
            }
        }
    }
}

export function ivoAndricYard(ctx) {
    const b=ctx.data.buildings.find(v=>v.id===id);
    if(!b || ctx.data.id!=='buc-old-town' || ctx.skipBuildings.has(id) || ctx.retiredSourceIds?.has(id) ||
        !b.backdrop || b.k!=='yes' || b.part || b.hasParts || b.holes?.length || b.shop || b.amenity ||
        b.h!=null || b.lv!=null || b.minH!=null || b.minLv!=null || b.estimatedLevels!=null ||
        b.c || b.mat || b.roof || b.roofH!=null || b.roofTags || b.estimatedRoof!=='hipped' ||
        b.inventoryPin!==4081 || b.estimatedHeight!==9 || b.reviewedFloors!==2 ||
        b.poly?.length!==ring.length || !ring.every(([x,z],i)=>b.poly[i][0]===x && b.poly[i][1]===z) ||
        ctx.data.pois?.some(p=>(p.shop || p.amenity) && inPoly(p.x,p.z,b.poly))) return;
    const colour=spotWallColour(b);
    if(!colour) return;
    const batch=new GeoBatch(), {datum,profile}=sourceRecord(b,0,ctx.ground);
    // Keep the original solid, roof and collider. Only the stepped
    // courtyard elevation gets the plaster skin and timber joinery.
    const e=profile.eavesM, p=b.poly;
    for(let i=1;i<=5;i++){
        const f=streetWall(batch,p[i+1],p[i],datum,true), mid=f.span/2;
        f.box(mid,-.28,f.span,e+.28,.044,.055,colour);
        f.box(mid,-.29,f.span,.784,.078,.096,stone);
        f.box(mid,e-.207,f.span+.07,.214,.287,.32,'#8b5739');
        f.box(mid,e-.073,f.span+.1,.087,.317,.097,'#564439');
        if(i===5) porch(f);
        if(i%2){
            const bays=i===1 ? [mid] : [mid-1.57,mid+1.57];
            for(const u of bays){
                casement(f,u,3.976,false);
                if(i!==5)casement(f,u,.807,true);
            }
        }
        if(i===3 || i===1)f.box(.12,0,.072,e-.135,.139,.078,'#706962');
    }
    // These are visual details inside the off-route garden, outside
    // the walk boundary. No additional sources, fences or obstructions.
    for(const [x,z,h,r] of [[581.4,-323.8,7.3,1.64],[574.5,-320.6,6.6,1.47]])
        spruce(batch,x,ctx.ground.heightAt(x,z),z,h,r);
    const group=batch.build('ivo-andric-yard',{castShadow:false});
    group.userData.noFloor=true;
    ctx.add(group);
}
