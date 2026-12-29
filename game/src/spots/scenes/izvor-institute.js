// The institute is already in the OSM solid plan. Only fit the visible
// faces of the verified hip. See research/veterinary-campus.md.
import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const frame='#75513f', stone='#a48b80', coping='#8c7971', pipe='#514a44';
const glass=['#423b3a','#3e4041','#5d5450','#4c494b','#4a3e3a'];

function window(f,x,y,w,pattern){
    const h=1.48;
    f.panel(x,y,w,h,.047,'#7a6357');
    f.panel(x,y+.044,w-.116,h-.079,.062,frame);
    const tint=glass[pattern%glass.length];
    const centre=f.base+y+h*.56;
    f.panel(x,y+.115,w-.21,h-.23,.08,(_,Y)=>Y>centre?'#746962':tint);
    for(const sign of [-1,1])f.panel(x+sign*w*.203,y+.111,.065,h-.22,.093,frame);
    f.panel(x,y+1.01,w-.174,.082,.108,frame);
    f.box(x,y-.04,w+.096,.064,.172,.187,coping);
}

// Two projecting roof windows over the short wall. Close the cheeks
// into the hip, retaining the ridge as the highest point of the OSM core.
function dormer(batch,f,x){
    const wall=streetWall(batch,f.point(x-1.62,-.55),f.point(x+1.62,-.55),f.base+5.4);
    const shape=[[-1.62,.55],[1.62,.55],[1.62,2.75],[.71,3.72],[-.71,3.72],[-1.62,2.75]];
    const at=([u,v])=>f.point(x+u,-v);
    const ring=shape.map(at);
    batch.prism(ring,wall.base,wall.base+1.08,'#897c70','paint');
    batch.prism(ring,wall.base+1.08,wall.base+1.2,'#71675f','paint');
    batch.flat(ring,wall.base+1.205,'#c8c3bb','paint');
    wall.panel(1.62,.14,2.89,.88,.024,frame);
    for(let j=0;j<4;j++)wall.panel(.59+j*.69,.24,.61,.7,.041,glass[j]);
}

function entrance(batch,f,ground){
    const x=1.87;
    f.box(x,0,3.26,2.6,.89,.93,'#c6a291');
    f.panel(x,.15,1.7,2.16,.913,'#e6e0d8');
    for(const sign of [-1,1]){
        f.panel(x+sign*.407,.48,.72,1.38,.925,'#444141');
        f.panel(x+sign*.407,1.97,.72,.27,.924,'#696562');
    }
    f.box(x,2.34,3.44,.27,1.52,1.55,stone);
    f.box(x,2.6,3.45,.072,1.54,1.58,'#ead5c0');
    for(let j=0;j<2;j++)f.box(x,-.32,2.22-j*.13,.39+j*.09,1.63-j*.36,.62,'#a4988d');
    // The low planting strip stops short of the flag and doorway.
    f.box(5.99,-.28,4.97,.5,1.44,1.34,'#a07f72');
    f.box(5.99,.212,4.79,.034,1.34,1.12,'#655547');
    for(let j=0;j<13;j++){
        const [a,b]=f.point(3.85+j*.36,1.15);
        batch.cyl(a,f.base+.17,b,.014,.5,'#d1b8a6','paint',4);
        if(j%2===0){
            const [p,q]=f.point(3.85+j*.36,.75);
            batch.sphere(p,f.base+.46,q,.45,.26+.1*Math.sin(j),.36,'#404930','paint',5,3);
        }
    }
    f.box(6.01,.65,4.41,.032,1.18,.047,'#c3a89c');
    const post=x-1.29;
    const [px,pz]=f.point(post,1.76);
    const y=ground.heightAt(px,pz);
    batch.cyl(px,y,pz,.032,f.base+3.85-y,'#afa69b','paint',6);
    // Vertical tricolour, with a shallow fold pulled off the pole.
    const pt=(i,h)=>{
        const [a,b]=f.point(post+i*.217,1.79+[0,.12,.06,.16][i]);
        return [a,f.base+h-.125*i,b];
    };
    for(const [i,c] of ['#284682','#e1b94f','#af4a42'].entries()){
        const a=pt(i,2.45),b=pt(i+1,2.45),d=pt(i,3.76),e=pt(i+1,3.76);
        batch.quad(a,b,e,d,c,'paint');
        batch.quad(b,a,d,e,c,'paint');
    }
}

// Broad, irregular clipped crowns on a continuous bed. Lower rings
// penetrate the soil so the stems are never suspended on sloping ground.
function hedge(batch,drive,ground){
    const bed=[drive.point(2.94,.14),drive.point(20.13,.14),drive.point(20.13,1.9),drive.point(2.94,1.9)];
    const level=drive.base+.115;
    batch.prism(bed,Math.min(...bed.map(p=>ground.heightAt(...p)))-.17,level,'#5d5146','paint');
    const widths=[.71,1.01,1.08,1,.74,.38,.015];
    const heights=[-.09,.15,.48,.74,.92,.99,1];
    for(let j=0;j<9;j++){
        const height=2.29+.135*Math.sin(j*1.89)+.11*Math.cos(j*1.6);
        const x=4.02+j*1.84+.13*Math.cos(j*2.43);
        const section=(r,a)=>{
            const t=a*Math.PI/4+j*.41;
            const rad=widths[r]*(1+.055*Math.cos(2*t+j+r));
            const [X,Z]=drive.point(x+1.06*rad*Math.cos(t),1+.82*rad*Math.sin(t));
            return [X,level+height*heights[r]+.063*rad*Math.sin(3*t+j),Z];
        };
        const tone=(_,h)=>h-level<.48?'#20281d':h-level<1.6?'#2f3d25':j%3?'#435035':'#515a3e';
        const rings=widths.map((_,r)=>Array.from({length:8},(_,n)=>section(r,n)));
        for(let n=0;n<8;n++)for(let r=0;r<6;r++){
            const next=(n+1)%8;
            batch.quad(rings[r][n],rings[r+1][n],rings[r+1][next],rings[r][next],tone,'paint');
        }
        batch.flat(rings[6].map(([x,,z])=>[x,z]),level+height,tone,'paint');
    }
}

export function addIzvorInstitute(ctx,roofData){
    const data=ctx.data;
    const i=data.buildings.findIndex(b=>b.id==='w170810039');
    const b=roofData.buildings[i];
    // veterinaryRoofData only creates a copy for the exact source geometry,
    // known level count and an untagged roof.
    if(data.id!=='buc-parliament'||i<0||data.buildings[i]===b||b?.id!=='w170810039'||
        b.estimatedRoof!=='hipped'||ctx.skipBuildings.has(b.id)||b.shop||b.amenity||b.mat||b.c)return;
    const r=sourceRecord(b,i,ctx.ground);
    const batch=new GeoBatch(), tint=spotWallColour(b)||'#d8bcae';
    const y=r.datum, base=r.bottom-y;
    const side=index=>{
        const f=streetWall(batch,b.poly[index],b.poly[index+1],y,true);
        const x=f.span*.5;
        f.panel(x,base,f.span,5.4-base,.018,tint);
        f.panel(x,base,f.span,.32-base,.036,'#927469');
        f.box(x,2.59,f.span,.075,.102,.119,'#b5998b');
        f.box(x,5.19,f.span,.144,.146,.17,'#b69e90');
        f.box(x,5.333,f.span,.066,.187,.2,coping);
        return f;
    };
    const front=side(10), drive=side(11);
    for(const i of [5,6,7,8,9])side(i);
    entrance(batch,front,ctx.ground);
    for(let j=0;j<4;j++){
        const x=2.18+2.62*j;
        window(front,x,3.2,1.43,j);
        if(j===1||j===2)window(front,x,.76,1.43,j+1);
    }
    for(const x of [2.18,7.42])dormer(batch,front,x);
    for(let j=0;j<18;j++){
        const x=(j+.5)*drive.span/18;
        for(const floor of [0,1])window(drive,x,floor?3.2:.76,1.26,(j+floor*2)%5);
    }
    for(const [f,x] of [[front,8.38],[drive,.21],[drive,16.12],[drive,32.29],[drive,48.13]])
        f.box(x,base,.094,5.36-base,.156,.161,pipe);

    hedge(batch,drive,ctx.ground);
    const road=ctx.data.ways.find(w=>w.id==='w218134104'&&w.k==='service'&&w.surface==='asphalt');
    if(road){
        const corners=[front.point(0,.02),front.point(0,3.55),front.point(front.span,3.55),
            drive.point(0,2.7),drive.point(drive.span,2.7),drive.point(drive.span,0),b.poly[11]];
        ctx.painter.poly(corners,'#b8a694','slab');
    }
    ctx.add(batch.build('izvor-institute',{castShadow:false}));
}
