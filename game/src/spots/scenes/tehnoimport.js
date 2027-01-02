// Strada Doamnei 5. See research/tehnoimport.md for the rounded corner,
// the two balcony stacks and the adaptation of the shared edge.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { shopPane, shopPaneMaterial, shopSlot } from '../shop-pane.js';
import { face, plaster, poianaFinish } from './poiana-finish.js';

const outline='w1111594380';
const drum='w1159208932', returnId='w1159208938';
const heights=[35,38,18,27,24,21,18,21,24,27];
const parts=heights.map((_,i)=>'w11592089'+(32+i));
const seam=[7.1,-290.3],low=[7.2,-288.6],high=[6.2,-302.4];
const same=(a,b)=>a?.[0]===b[0] && a?.[1]===b[1];

export function prepareTehnoimport(ctx){
    if(ctx.data.id!=='buc-old-town')return;
    const get=id=>ctx.data.buildings.find(b=>b.id===id);
    const parent=get(outline),rows=parts.map(get);
    if(!parent?.backdrop || parent.k!=='apartments' || !parent.hasParts || parent.h!==35 || parent.lv!==11 ||
        parent.poly.length!==22 || !same(parent.poly[8],low) || !same(parent.poly[9],high) ||
        [parent,...rows].some(b=>!b || b.roof || b.roofTags || b.roofH!=null || b.holes?.length ||
            b.c || b.mat || ctx.skipBuildings.has(b.id)) ||
        rows.some((b,i)=>!b.part || b.k!=='part' || b.h!==heights[i] || b.lv!=null ||
            (b.minH??0)!==(i===1?35:0) || b.minLv!=null))return;
    const circle=rows[0].poly,side=rows[6].poly;
    if(circle.length!==28 || side.length!==7 || !same(circle[15],seam) || !same(side[5],seam) ||
        !same(circle[16],low) || !same(side[4],low) || !same(side[3],high) ||
        !same(side[6],circle[14]) || !same(rows[2].poly[0],[-5.6,-282]) ||
        !same(rows[2].poly[1],[-14.4,-286.5]))return;
    // The two adjacent parts share one vertex rounded 23 mm outside their
    // parent edge. Use the same interpolated coordinate for both. Keep a
    // 1 mm clearance to avoid a zero-width spur on the narrower return.
    const u=(seam[1]-low[1])/(high[1]-low[1]);
    const point=[low[0]+u*(high[0]-low[0])-.001,seam[1]];
    const aligned=rows.map(b=>b.id===drum||b.id===returnId?
        {...b,poly:b.poly.map(v=>same(v,seam)?point:v)}:b);
    const mapping=new Map(aligned.map(r=>[r.id,r]));
    return {build(backdrop){
        const original=ctx.data;
        ctx.data={...original,buildings:original.buildings.map(r=>mapping.get(r.id)??r)};
        try{return backdrop();}finally{ctx.data=original;}
    },finish(signs){
        const datum=sourceRecord(parent,0,ctx.ground).datum;
        const batch=new GeoBatch();
        const wall=(b,i,j)=>Object.assign(streetWall(batch,b.poly[i],b.poly[j],datum,true),
            {batch,colour:spotWallColour(b)});
        const shop=ctx.data.pois.find(p=>p.id==='n2458169172' && p.shop==='convenience');
        // Repeated strip windows track each short chord of the actual curve.
        for(let edge=0;edge<circle.length;edge++){
            const f=wall(aligned[0],(edge+1)%circle.length,edge),c=f.span/2;
            const front=edge>=16 && edge<=22;
            // Above the highest occupied setback the cylinder is free on
            // all sides. The two exposed shoulders extend down to 18 m.
            const base=front?-.54:edge===15 || edge===23 ?18:27;
            f.box(c,base,f.span+.021,34.986-base,.064,.081,f.colour);
            plaster(f,c,Math.max(0,base),f.span,34.98-Math.max(0,base),.073);
            f.panel(c,33.38,f.span,1.55,.106,'#bbb5a7');
            for(let j=0;j<10;j++){
                if(4.34+j*3.067<base)continue;
                const y=4.34+j*3.067, seed=(edge*5+j*7)%13;
                const u=6+(seed%6)*128;
                f.panel(c,y,f.span,1.404,.102,'#433f39');
                face(f,c,y+.074,f.span*.933,1.27,.117,'#c4c5be',u,575,u+116,729);
                if(seed===1 || seed===8)face(f,c,y+.107,f.span*.92,1.23,.132,'#bdb2a4',784,851,1015,1018);
                f.box(c,y-.078,f.span+.044,.099,.156,.077,'#463d34');
                if(seed===3)face(f,c+.36,y-.54,.69,.437,.161,'#e3dbcd',775,559,1011,709);
            }
            if(!front)continue;
            const retail=shop && edge<=19;
            f.panel(c,.02,f.span,3.624,.089,'#514c45');
            if(retail){
                const [x,z]=f.point(c,.152);
                shopPane(ctx,batch,x,datum+.16,z,f.yaw,f.span-.155,2.53,shopSlot([shop],shop.x,shop.z));
                f.box(c,2.74,f.span+.12,.29,.519,.475,'#953334');
                (ctx.extras.fittedShopIds ??=new Set()).add(shop.id);
            }else{
                face(f,c,.186,f.span-.37,2.44,.113,'#c0c1be',6,570,122,817);
            }
            f.box(c,3.5,f.span+.102,.147,.257,.21,'#68574b');
        }
        const centre=wall(aligned[0],21,18),[x,z]=centre.point(centre.span/2,1.139);
        signs.unshift({text:'TEHNOIMPORT',source:outline,x,z,y:datum+6.555,w:5.79,h:.822,
            yaw:centre.yaw,bg:'#766455',fg:'#faf7e8',border:false});
        balconies(wall(rows[2],1,0));
        balconies(wall(aligned[6],4,3));
        for(const [i,a,b] of [[7,4,3],[8,4,3],[9,4,3]]){
            const f=wall(rows[i],a,b),c=f.span/2,h=heights[i];
            // Solid end panels over the Academiei neighbour. Only the upper
            // part is visible in the 2021 oblique photograph.
            f.box(c,17.3,f.span,h-17.3,.049,.071,f.colour);
            plaster(f,c,17.31,f.span,h-17.39,.063);
            f.box(c,h-.09,f.span,.084,.126,.149,'#534e47');
        }
        const group=batch.build('tehnoimport',{castShadow:false,matOverrides:{
            finish:ctx.scene.getObjectByName('elisabeta-south:finish')?.material ?? poianaFinish('tehnoimport-masonry'),
            'pp-shop':shopPaneMaterial(),
        }});
        group.userData={sourceIds:[outline,...parts],noFloor:true};
        ctx.add(group);
        const eye=new Vector3();
        ctx.onUpdate((dt,s)=>{
            s.camera.getWorldPosition(eye);
            group.visible=(eye.x+2)**2+(eye.z+291)**2 < 210**2;
        });
    }};
}

function balconies(f){
    const x=f.span/2;
    f.box(x,3.27,f.span,14.73,.099,.153,f.colour);
    for(let i=0;i<5;i++){
        const y=3.31+i*2.916;
        f.panel(x,y,f.span-.28,2.81,.116,'#382f2b');
        for(let j=0;j<4;j++) {
            const u=6+(i+j)%6*128;
            face(f,(j+.5)*f.span/4,y+.37,f.span*.199,2.17,.128,'#aaa29a',u,565,u+112,815);
        }
        f.box(x,y,f.span,1.02,.58,.51,f.colour);
        plaster(f,x,y+.013,f.span-.024,.99,.588);
        f.box(x,y+1.03,f.span,.082,.62,.55,'#39322a');
    }
}
