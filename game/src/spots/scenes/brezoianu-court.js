// Rear court and the two street houses at Brezoianu 53 and 55.
// See research/brezoianu-court.md for image dates and limits of the alignment.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { material, pane, plaster, pt, metal, wood, silver, shadow } from './courts-detail.js';

const court='w236193953',front='w236193983';
const yard=[[125.3,-141.1],[108,-132.5],[92.6,-154.2],[95.3,-156.5],[98.6,-159.3],
    [95.1,-164.9],[101.7,-171.9],[97.3,-180.6],[102.2,-186.8],[106.4,-179.1]];
const street=[[106.4,-179.1],[125.3,-141.1],[137.8,-147],[116.1,-184.9]];
const pale='#ddd9cc', plaster53='#a39a88', patina='#557064', baseStone='#71605a';
const match=(b,ring)=>b?.k==='apartments' && !b.backdrop && !b.part && !b.hasParts &&
    !b.name && !b.amenity && !b.shop && !b.mat && !b.c && !b.holes?.length &&
    b.h==null && b.lv==null && b.minLv==null && b.minH==null && !b.roof &&
    !b.roofTags && b.roofH==null && JSON.stringify(b.poly)===JSON.stringify(ring);

export function prepareBrezoianuCourt(ctx){
    if(ctx.data.id!=='cismigiu' || ctx.skipBuildings.has(court) || ctx.skipBuildings.has(front))return;
    const get=id=>ctx.data.buildings.find(b=>b.id===id);
    const lot=get(court),house=get(front);
    if(!match(lot,yard) || !match(house,street) || lot.estimatedHeight!=null || lot.reviewedFloors!=null ||
        lot.estimatedRoof || lot.estimatedLevels!=null || spotWallColour(lot) ||
        house.estimatedHeight!==25 || house.estimatedRoof!=='hipped' || house.reviewedFloors!==8)return;
    ctx.skipBuildings.add(court);
    ctx.exclude.push(lot.poly);
    return ()=>{
        const batch=new GeoBatch();
        const [a,b,c,d]=house.poly;
        const {datum,h,minH}=ctx.extras.buildings.geometryCache.volumes.find(v=>v.source===front&&!v.residual);
        const wall=(p,q)=>({...streetWall(batch,p,q,datum,true),batch});
        const f=wall(c,d),top=h-datum,bottom=minH-datum;
        // Wall length is 43.67 m. The shared seam is about 19 m from the south.
        const divide=19;
        house53(f,divide,bottom,top);
        house55(f,divide,f.span-divide,bottom,top,spotWallColour(house)??'#998576');
        twinLamp(ctx,f,divide+7.7);
        const rear=wall(a,b);
        // Only the short light return at the back of 53 projects into the
        // open court. It shares its eastern edge with the retained block.
        const point=(s,t)=>rear.point(rear.span-s,t);
        const wing=[point(5,0),point(14,0),point(14,4.6),point(5,4.6)];
        const roof=h-.47;
        batch.prism(wing,minH,roof-.19,'#b1a89a','paint');
        batch.prism(wing,roof-.19,roof,'#d4d2c9','paint');
        ctx.poly(wing,{source:court,sources:[court],y0:minH,y1:roof});
        const west=wall(wing[2],wing[3]);
        plaster(west,4.5,bottom,9,roof-datum-.2-bottom,.025,'#b6ad9b');
        for(let j=0;j<7;j++)for(const x of [1.53,4.5,7.47])
            pane(west,x,j*3.02+1.09,1.48,1.82,.05,j,silver);
        // Survey supports the canopy clusters and a lighter open patch in
        // the south. Individual tree locations and paving are approximate.
        ctx.painter.poly(lot.poly,'#777b59','grass');
        ctx.painter.poly([point(1,10.4),point(1,18.7),point(10.6,18.7),point(10.6,10.4)],'#bbb09c','slab');
        const stems=[];
        for(const [s,t,size] of [[11,10,1.18],[17.4,15.4,1.13],[21.9,7.3,1.28],[26,12.6,1.09],[31.4,7.1,.92]]){
            const [x,z]=point(s,t);
            if(ctx.trees.some(p=>Math.hypot(x-p.x,z-p.z)<3))continue;
            ctx.trees.push({x,z,s:size,kind:'broad'});
            stems.push([x,z]);
        }
        const group=batch.build('brezoianu-court',{castShadow:false,matOverrides:{detail:material()}});
        group.userData={wing,roof,stems,ids:[court,front]};
        ctx.add(group);
    };
}

function unit(f,x,y){
    f.box(x,y,.79,.52,.47,.438,'#c3bfaf');
    f.panel(x+.08,y+.061,.47,.404,.48,'#504f4d');
    for(let j=0;j<6;j++)f.panel(x+.08,y+.087+j*.064,.47,.017,.497,silver);
}

// The two opal globes sit over the pavement in the Property INDEX close-up.
function twinLamp(ctx,f,x){
    const d=1.48,[X,Z]=f.point(x,d), y=ctx.ground.heightAt(X,Z)-f.base;
    f.batch.rod(pt(f,x,y-.14,d),pt(f,x,y+4.26,d),.071,metal,'paint',8);
    f.batch.rod(pt(f,x-.89,y+4.08,d),pt(f,x+.89,y+4.08,d),.047,metal,'paint',6);
    for(const u of [x-.86,x+.86]){
        f.batch.rod(pt(f,u,y+3.72,d),pt(f,u,y+4.15,d),.157,metal,'paint',8,.045);
        f.batch.sphere(...pt(f,u,y+3.55,d),.248,.211,.248,'#dfdfd4','paint',10,6);
    }
    ctx.circle(X,Z,.093,4.3,{y:f.base+y,y0:f.base+y,y1:f.base+y+4.3});
}

function gate(f,x,w){
    f.panel(x,.02,w,2.82,.065,'#393535');
    for(let i=0;i<18;i++)f.panel(x+w*((i+.5)/18-.5),.04,.041,2.74,.092,'#8b8681');
    for(const y of [.08,1.8,2.7])f.box(x,y,w,.076,.115,.065,metal);
}

function house53(f,w,bottom,top){
    // Long strips of mixed timber and replacement frames. Some upper
    // loggias remain open, behind the same continuous concrete sill.
    plaster(f,w/2,bottom,w,top-bottom,.044,plaster53);
    plaster(f,w/2,bottom,w,3.23-bottom,.058,baseStone);
    for(const x of [3,7])gate(f,x,3.27);
    for(const x of [11.3,14.3])pane(f,x,.78,2.6,1.74,.076,2,wood);
    pane(f,17.1,.05,1.62,2.78,.081,0,metal);
    f.box(w/2,3.05,w,.25,.45,.48,shadow);
    const pitch=(top-3.31)/7;
    for(let j=0;j<7;j++){
        const y=3.3+j*pitch, d=j<5?.41:j===5?.21:.072;
        f.box(w/2,y,w,pitch-.03,d,d+.02,plaster53);
        plaster(f,w/2,y+.025,w-.03,pitch-.07,d+.022,plaster53);
        const bay=(w-2.34)/5;
        for(let k=0;k<5;k++){
            const x=1.17+(k+.5)*bay;
            if(j>=3 && j<=4 && k===1){
                f.panel(x,y+.6,bay,1.77,d+.045,'#393639');
                f.box(x,y+.59,bay,.72,d+.152,.128,plaster53);
            }else pane(f,x,y+.59,bay,1.8,d+.037,j+k,k===(j%3)?wood:pale,3);
            if(j<5 && (k===3 || (j+k)%5===0))unit(f,x-1,y+.035);
        }
        f.box(w/2,y+.53,w-2.26,.066,d+.16,.171,metal);
    }
}

function house55(f,offset,w,bottom,top,c){
    const mid=offset+w/2,bay=3.94,inner=w-2*bay;
    plaster(f,mid,bottom,w,top-bottom,.035,c);
    plaster(f,mid,bottom,w,3.24-bottom,.058,baseStone);
    for(let j=0;j<6;j++)f.panel(mid,.39+j*.478,w,.033,.075,shadow);
    gate(f,offset+2.22,3.75);
    for(const x of [mid-5.32,mid+5.45,mid+9.43]){
        pane(f,x,1.05,2.67,1.53,.087,0,wood,3);
        f.box(x,.96,2.81,.099,.231,.22,shadow);
        f.panel(x,.16,2.4,.19,.092,metal);
    }
    pane(f,mid+.52,.04,2.56,2.91,.082,2,metal);
    f.panel(mid-2.22,0,2.64,3,.106,'#452e25');
    for(let i=0;i<7;i++)f.box(mid-3.49+i*.426,.08,.073,2.85,.206,.124,baseStone);
    for(let j=0;j<=6;j++)f.box(mid-2.21,.08+j*.46,2.64,.07,.217,.136,baseStone);
    for(const x of [mid-3.89,mid+2.64,mid+7.56]){
        for(let j=0;j<=6;j++)f.box(x,.011+j*.451,.687,.433,.188,.201,'#79675d');
    }
    const pitch=(top-3.22)/7;
    for(let j=0;j<7;j++){
        const y=3.22+j*pitch;
        f.box(mid,y,inner,.125,j===6?.43:.225,.45,'#bfb09c');
        f.box(mid,y+.43,inner-.26,.073,.19,.183,shadow);
        f.box(mid,y+2.43,inner-.26,.094,.16,.164,'#c2b7a2');
        for(const side of [-1,1]){
            const x=mid+side*(w-bay)/2;
            pane(f,mid+side*(inner/2-2.19),y+.52,3.86,1.91,.068,j,j%3===1?wood:silver,3);
            if(j<6 && (side===1 || j%2===0))unit(f,mid+side*5.7,y+.018);
            if(j===6)continue;
            const open=(side<0 && j>=4)||(side>0 && j===1);
            f.box(x,y-.07,bay-.04,.142,.78,.79,'#8f8880');
            if(open){
                pane(f,x,y+.11,bay-.26,pitch-.21,.082,j,wood,3);
            }else{
                f.box(x,y+.08,bay-.13,pitch-.13,.606,.61,c);
                pane(f,x,y+.73,bay-.14,pitch-.78,.655,j+2,(j+side)%2===0?pale:metal,3);
            }
            const tint=j%3===0?patina:shadow;
            f.box(x,y+.79,bay-.09,.064,.78,.084,tint);
            for(let k=0;k<16;k++)f.panel(x+(k-7.5)*.237,y+.076,.034,.712,.755,tint);
        }
        for(let i=0;i<4;i++)pane(f,mid+(i-1.5)*1.78,y+.62,1.2,1.72,.068,j+i,i===2?wood:silver,1);
    }
}
