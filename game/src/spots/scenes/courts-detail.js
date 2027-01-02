// Shared relief and surfaces for two Cișmigiu streets. Distances are
// relative to the original OSM wall and the terrain-settled source datum.
import { DoubleSide, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { canvas, canvasTexture, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

export const cream='#eadfc9',metal='#3d3937',iron='#262525',wood='#64392e',silver='#aaa399';
export const white='#f6f4ea',shadow='#63564f';

export function current(b,ring){
    return !!b && b.k==='yes' && b.backdrop && !b.name && !b.shop && !b.amenity && !b.c && !b.mat &&
        !b.part && !b.hasParts && !b.holes?.length && b.minH==null && b.minLv==null &&
        b.h==null && b.lv==null && !b.roofTags && !b.roof && b.roofH==null && b.estimatedLevels==null &&
        b.poly?.length===ring.length && ring.every(([x,z],i)=>b.poly[i]?.[0]===x && b.poly[i]?.[1]===z);
}

export function front(batch,b,v,i,j){
    const f=streetWall(batch,b.poly[i],b.poly[j],v.datum,true);
    return {...f,batch,top:v.h-v.datum,bottom:v.minH-v.datum,colour:spotWallColour(b)};
}

export function pt(f,x,y,d){
    const [X,Z]=f.point(x,d);
    return [X,f.base+y,Z];
}

export function sheet(f,x,y,w,h,d,c,u,v,U,V){
    const uv=[u/512,1-V/512,U/512,1-V/512,U/512,1-v/512,u/512,1-v/512];
    const a=x-w/2,b=x+w/2;
    f.batch.quad(pt(f,a,y,d),pt(f,b,y,d),pt(f,b,y+h,d),pt(f,a,y+h,d),c,'detail',uv);
}

export function plaster(f,x,y,w,h,d,c=f.colour){
    sheet(f,x,y,w,h,d,c,2,3,510,179);
}

export function pane(f,x,y,w,h,d,seed,frame=wood,count=2){
    f.panel(x,y,w,h,d,iron);
    f.panel(x,y+.028,w-.073,h-.06,d+.012,frame);
    const step=(w-.1)/count;
    const panes=seed%4===1?[1,4,1]:[0,2,3];
    for(let j=0;j<count;j++){
        const a=panes[(seed+j)%3]*64;
        sheet(f,x+step*(j-(count-1)/2),y+.091,step-.042,h-.184,d+.027,white,a+4,191,a+60,310);
    }
}

export function solidPanel(ctx,f,id,x,depth,w,thickness,top){
    const [X,Z]=f.point(x,depth-thickness/2);
    // The walker reserves "wall" for line segments with explicit endpoints.
    ctx.box(X,Z,w/2,thickness/2,f.yaw,{source:id,sources:[id],y0:f.base-1,y1:f.base+top});
}

export function material(){
    const sheet=canvas(512,512), mask=canvas(128,128), g=sheet.getContext('2d'), e=mask.getContext('2d');
    const r=rng(10786), pixels=g.createImageData(512,184);
    g.fillStyle='#fff';g.fillRect(0,0,512,512);
    e.fillStyle='#000';e.fillRect(0,0,128,128);
    for(let i=0;i<pixels.data.length;i+=4){
        pixels.data.fill(r.range(220,269),i,i+3);
        pixels.data[i+3]=255;
    }
    g.putImageData(pixels,0,0);
    for(let i=0;i<390;i++){
        const x=r()*512,y=r()*170;
        const rad=1+r()**6*23;
        const wash=g.createRadialGradient(x,y,0,x,y,rad);
        wash.addColorStop(0,'rgba(70,59,53,.18)');
        wash.addColorStop(1,'rgba(123,105,96,0)');
        g.fillStyle=wash;g.fillRect(x-rad,Math.max(y-rad,0),2*rad,Math.min(2*rad,183-y+rad));
        if(i%2)continue;
        g.fillStyle='rgba(70,58,49,.095)';g.fillRect(x,y,r()*2,Math.min(r()**5*78,182-y));
    }
    // Independent window light masks leave unlit blinds, plaster and iron.
    for(let i=0;i<5;i++){
        const x=i*64,light=i===1||i===4;
        const grad=g.createLinearGradient(x,188,x+17,315);
        grad.addColorStop(0,'#84929d');grad.addColorStop(.65,'#424651');grad.addColorStop(1,'#282524');
        g.fillStyle=grad;g.fillRect(x,187,64,128);
        if(light){
            e.fillStyle=i===1?'#f5d194':'#f7e1bb';e.fillRect(x/4+1,47,14,31);
        }
        for(let j=0;j<8;j++){
            g.fillStyle='rgba(207,203,190,'+(.37+.18*Math.cos(j))+')';
            g.fillRect(x+j*2,189,2,124);
        }
        const blind=[0,12,66,34,0][i];
        for(let j=0;j<blind;j+=3){
            g.fillStyle=i===2?'#654239':'#8f8171';g.fillRect(x,187+j,64,3);
            g.fillStyle='rgba(26,21,18,.51)';g.fillRect(x,188+j,64,1);
        }
        if(light&&blind){e.fillStyle='#000';e.fillRect(x/4,46,16,blind/4+1);}
    }
    // Repeating cast curls on the rail and gate. Alpha cuts clear holes.
    g.clearRect(322,185,190,133);
    g.lineWidth=2.4;g.strokeStyle='#fff';g.fillStyle='#fff';
    for(let j=0;j<6;j++){
        const x=337+j*31;
        g.fillRect(x-1.3,186,2.6,131);
        for(const side of [-1,1])for(const s of [1,-1]){
            const y=s>0?202:303;
            g.beginPath();g.moveTo(x,y+s*28);
            g.bezierCurveTo(x+19*side,y+s*14,x+18*side,y-s*4,x+8*side,y);
            g.bezierCurveTo(x+3*side,y+s*4,x+6*side,y+s*9,x+11*side,y+s*7);
            g.stroke();
        }
    }
    g.fillRect(322,189,190,4);g.fillRect(322,311,190,4);
    // Painted metalwork, inset panels and narrow address tiles.
    g.fillStyle='#ab976e';g.fillRect(0,324,130,188);
    g.strokeStyle='#603a30';g.lineWidth=4;
    g.beginPath();g.moveTo(65,324);g.lineTo(65,512);g.stroke();
    for(const d of [-1,1]){
        const x=65+d*26;
        for(const y of [348,417,486]){
            g.beginPath();g.moveTo(65,y+21);g.bezierCurveTo(65+d*52,y+14,65+d*54,y-24,x,y-15);
            g.bezierCurveTo(x-d*7,y-7,x+d*5,y+3,x+d*9,y-5);g.stroke();
            g.beginPath();g.moveTo(65,y+13);g.bezierCurveTo(65+d*31,y-2,65+d*3,y-14,65,y-20);g.stroke();
        }
    }
    for(const [j,text] of ['12','10 A','65','63'].entries()){
        const x=135+93*j;
        g.fillStyle='#25333d';g.fillRect(x,323,91,56);
        g.fillStyle='#efebe1';g.fillRect(x+5,328,81,46);
        g.fillStyle='#233341';g.textAlign='center';g.font='bold 32px serif';g.fillText(text,x+45,361,76);
    }
    // Low stained render crossed by faded abstract paint on Știrbei Vodă.
    g.fillStyle='#aaa39b';g.fillRect(136,384,376,128);
    g.lineCap='round';
    for(let j=0;j<10;j++){
        const x=148+j*35+r.range(-4,5),y=479-r()*19;
        g.beginPath();g.moveTo(x,y);
        if(j%3===0){
            g.lineTo(x+21,y-53);g.lineTo(x+28,y);
        }else if(j%3===1){
            g.bezierCurveTo(x+17,y-31,x+5,y-54,x+23,y-51);
            g.bezierCurveTo(x+40,y-32,x+1,y+22,x+37,y-12);
        }else{
            g.lineTo(x+2,y-52);
            g.bezierCurveTo(x+68,y-58,x+8,y-38,x+9,y-29);
            g.lineTo(x+31,y+9);
        }
        for(const [w,c] of [[30,'#352d35'],[22,['#888889','#929b9e','#aaa690','#665b72','#428479'][Math.floor(j/2)]],[2,'#a4a9a5']]){
            g.lineWidth=w;g.strokeStyle=c;g.stroke();
        }
        g.fillStyle='#575353';g.fillRect(x+9,y,1,3+r()*12);
    }
    g.lineWidth=1.7;
    for(let j=0;j<5;j++){
        const x=149+r()*310,y=402+r()*70;
        g.strokeStyle=j%2?'#393435':'#564171';g.beginPath();g.moveTo(x,y);
        for(let k=1;k<10;k++)g.lineTo(x+k*4,y+r.range(-13,16));
        g.stroke();
    }
    const mat=new MeshStandardMaterial({map:canvasTexture(sheet),vertexColors:true,side:DoubleSide,
        alphaTest:.45,roughness:.8,emissiveMap:canvasTexture(mask),emissive:'#fff',emissiveIntensity:0});
    mat.name='cismigiu-court-joinery';
    mat.userData.dayGlow=0;mat.userData.nightGlow=.5;
    return mat;
}
