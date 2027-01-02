// Square tower across the yard from the octagonal church drum.
// The OSM solids and their 0 / 9 / 14 m boundaries stay in the native plan.
// Details and photo sources in research/stavropoleos-belfry.md.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { at, plaster, poianaFinish } from './poiana-finish.js';

const ids=['w657432482','w1472656871','w1472434285'];
const square=[[-67.1,-40.5],[-66.4,-46],[-61.1,-45.3],[-61.8,-39.8]];
const gallery=[square[0],square[3],[-62.9,-30.9],[-68.2,-31.6],[-67.2,-39.4]];
const shade='#594333', timber='#462e21', trim='#e2cfad', iron='#302c27', shadow='#292620';
const rise=2.8, spring=14-rise;

export function prepareStavropoleosBelfry(ctx){
    if(ctx.data.id!=='buc-old-town')return;
    const [tower,cap,wing]=ids.map(id=>ctx.data.buildings.find(b=>b.id===id));
    function fits(b,p,h){
        return b?.part && b.k==='part' && b.h===h && !ctx.skipBuildings.has(b.id) && !b.holes?.length &&
            !b.c && !b.mat && b.lv==null && b.minLv==null && !b.roofTags && b.roofH==null &&
            !b.estimatedRoof && b.estimatedRoofRise==null && b.poly.length===p.length &&
            p.every(([x,z],i)=>x===b.poly[i][0] && z===b.poly[i][1]);
    }
    if(!fits(tower,square,9) || tower.minH!=null || tower.roof ||
        !fits(cap,[square[1],square[0],square[3],square[2]],14) ||
        cap.minH!==9 || cap.roof!=='dome' || cap.rc!=='#824e28')return;
    const side=fits(wing,gallery,4) && !wing.roof && wing.minH==null;
    // Supply the rise only to the render planner, leaving the extract, tags
    // and future measurements alone. The photographed rise is an estimate.
    return { ids:side?ids:ids.slice(0,2), estimatedRise:rise, build(backdrop){
        const original=ctx.data;
        ctx.data={...original,buildings:original.buildings.map(b=>b===cap?{...b,roofH:rise}:b)};
        try{return backdrop();}finally{ctx.data=original;}
    },finish(){
        const batch=new GeoBatch(), {datum,bottom}=sourceRecord(tower,0,ctx.ground);
        for(let i=0;i<4;i++){
            const f=Object.assign(streetWall(batch,square[(i+1)%4],square[i],datum,true),{batch});
            const c=f.span/2, lo=i>=2?5:bottom-datum;
            f.box(c,lo,f.span,9-lo,.045,.083,spotWallColour(tower));
            plaster(f,c,lo,f.span,9-lo,.051,spotWallColour(tower));
            f.box(c,9,f.span,spring-9,.045,.083,spotWallColour(cap));
            plaster(f,c,9,f.span,spring-9,.051,spotWallColour(cap));
            if(i<2){
                f.box(c,.09,1.13,.79,.094,.074,shade);
                f.panel(c,.16,.984,.654,.105,shadow);
                for(let j=-2;j<=2;j++)f.panel(c+.16*j,.16,.032,.668,.14,iron);
            }
            f.box(c,4.79,f.span,.161,.147,.122,trim);
            for(let j=-1;j<=1;j++){
                const x=c+j*.842;
                f.panel(x,5.08,.514,.891,.074,shade);
                f.panel(x,5.176,.36,.768,.087,shadow);
                arch(f,x,5.95,.32,.096,trim);
            }
            f.box(c,6.49,.882,.82,.131,.08,trim);
            f.panel(c,6.544,.754,.696,.143,shade);
            for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
                f.panel(c+j*.224,6.82+k*.208,.149,.144,.155,iron);
            }
            screen(f,c);
            for(let j=0;j<5;j++) {
                const w=f.span/5;
                arch(f,(j+.5)*w,10.25,w*.46,.133,shade);
                f.box(j*w+.058,10.055,.179,.25,.201,.152,shade);
            }
            f.box(c,10.803,f.span,.128,.194,.171,trim);
        }
        if(side)westGallery(Object.assign(streetWall(batch,wing.poly[0],wing.poly[3],datum,true),{batch}),wing,bottom-datum);
        helmet(batch,datum,cap.rc);
        const group=batch.build('stavropoleos-belfry',{castShadow:false,matOverrides:{
            finish:ctx.scene.getObjectByName('elisabeta-south:finish')?.material ?? poianaFinish('belfry-plaster'),
        }});
        group.userData={noFloor:true,sourceIds:this.ids};
        ctx.add(group);
        const eye=new Vector3();
        ctx.onUpdate((dt,s)=>{
            s.camera.getWorldPosition(eye);
            group.visible=(eye.x+64)**2+(eye.z+43)**2 < 182**2;
        });
    }};
}

function arch(f,x,y,r,w,colour){
    const p=(angle,radius)=>at(f,x+radius*Math.cos(angle),y+radius*Math.sin(angle)*.78,.159);
    for(let j=0;j<8;j++){
        const a=Math.PI*j/8,b=Math.PI*(j+1)/8;
        f.quad(p(a,r),p(a,r+w),p(b,r+w),p(b,r),colour);
    }
}

function screen(f,c){
    f.box(c,7.328,2.75,2.52,.079,.061,shade);
    f.panel(c,7.414,2.578,2.355,.088,'#1e2626');
    for(let i=1;i<=7;i++)f.panel(c,7.4+i*.298,2.59,.038,.125,iron);
    for(let i=-3;i<=3;i++)f.panel(c+i*.346,7.408,.036,2.33,.132,'#464843');
    f.box(c,7.279,2.956,.16,.286,.25,'#997e5e');
    for(const side of [-1,1]){
        const x=c+side*1.36;
        f.box(x,7.44,.183,2.152,.18,.144,trim);
        f.box(x,9.344,.328,.144,.244,.198,trim);
        f.box(x-side*.108,9.495,.43,.24,.182,.163,trim);
        f.box(x-side*.212,9.712,.531,.166,.207,.161,trim);
    }
    f.box(c,9.861,2.548,.086,.198,.163,trim);
}

function westGallery(f,wing,bottom){
    const c=f.span/2;
    f.box(c,bottom,f.span,4-bottom,.067,.117,spotWallColour(wing));
    plaster(f,c,bottom,f.span,4-bottom,.086,spotWallColour(wing));
    for(let i=0;i<6;i++)arch(f,(i+.5)*f.span/6,3.04,f.span/12-.066,.108,trim);
    for(const x of [c-2.25,c+2.25]){
        f.panel(x,1.14,1.02,1.39,.114,shade);
        f.panel(x,1.23,.88,1.215,.127,shadow);
        for(let i=-2;i<=2;i++)f.panel(x+.159*i,1.23,.028,1.224,.154,leadColour);
        f.box(x,1.061,1.105,.086,.172,.098,shade);
    }
    f.box(c,3.838,f.span,.146,.386,.41,timber);
    f.box(c,3.977,f.span,.089,.432,.484,'#94432b');
}

const leadColour='#5f574b';
// Eight roof facets over a broad, dark soffit. Courses taper towards the
// crown. The native dome remains inside the shell, at the same summit.
function helmet(batch,y,clay) {
    const cx=-64.1, cz=-42.9;
    const xy=(i,r)=>{
        const a=Math.PI*(i+.5)/4+.13;
        return [cx+r*Math.sin(a),cz+r*Math.cos(a)];
    };
    const rim=Array.from({length:8},(_,i)=>xy(i,4.16));
    batch.prism(rim,y+spring-.294,y+spring+.006,timber,'paint',{bottom:true});
    const point=(i,a,r)=>{
        const [x,z]=xy(i,r);
        return [x,y+spring+(rise-.018)*Math.sin(a),z];
    };
    for(let i=0;i<8;i++){
        for(let j=0;j<10;j++){
            const a=Math.asin(j/10),b=Math.asin((j+1)/10);
            const r=4.03*Math.cos(a),end=4.03*Math.cos(b);
            const v=point(i,a,r),w=point(i+1,a,r),u=point(i+1,b,end),t=point(i,b,end);
            batch.quad(v,w,u,t,[clay,'#9d5134','#914830'][(i*2+j)%3],'paint');
            if(j<9){
                batch.rod(v,t,.049,'#b06849','paint',5);
                batch.rod(v,w,.024,'#713c2a','paint',4);
            }
        }
    }
}
