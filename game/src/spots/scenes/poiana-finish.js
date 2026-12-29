// Masonry and glazing shared by the Poiana Narciselor and Sabinelor streets.
// Only glazing contributes to the night mask. See research/poiana-narciselor.md.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { canvas, canvasTexture, rng } from '../kit.js';

function render(g,r) {
    // Lime wash, damp patches and runoff below sills. The two samples differ
    // in the amount of old render exposed on ARCEN 7405 and 7406.
    const p=g.createImageData(1024,384);
    for(let i=0;i<p.data.length;i+=4) {
        const t=r.range(216,270);
        p.data.fill(t,i,i+3);
        p.data[i+3]=255;
    }
    g.putImageData(p,0,0);
    for(let j=0;j<310;j++){
        const x=r()*1024, y=r()*365, size=r.range(2,x>512?27:17);
        const f=g.createRadialGradient(x,y,0,x,y,size);
        f.addColorStop(0,'rgba(92,89,82,.19)');f.addColorStop(1,'rgba(92,89,82,0)');
        g.fillStyle=f;
        g.fillRect(x-size,y-size,size*2,size*2);
        if(j%3===0){
            g.fillStyle=x>512?'rgba(97,93,79,.18)':'rgba(121,117,106,.10)';
            for(let i=0;i<32;i++) {
                const q=r.range(0,Math.PI*2), d=r()*size*.6;
                g.fillRect(x+d*Math.sin(q),y+d*Math.cos(q),r()*4,r()*4);
            }
        }
    }
    for(let j=0;j<830;j++){
        g.fillStyle='rgba(107,98,86,.075)';
        g.fillRect(r()*1024,r()*348,r.range(1,4),r()*38);
    }

    // Original abstract paint marks on dark street plinths.
    g.fillStyle='#6a625c'; g.fillRect(0,384,1024,162);
    g.save();g.beginPath();g.rect(0,387,1024,157);g.clip();
    const marks=['#aea9a5','#8a3940','#7b9897','#a8927d','#ce6e33','#b5afad','#a89b9a','#845776'];
    for(let i=0;i<465;i++){
        g.fillStyle='rgba(35,34,31,.13)';g.fillRect(r()*1024,r.range(386,539),r()*4,r()*13);
    }
    // Distinct clusters of angular and rounded strokes, leaving some of
    // the rough concrete exposed between them. No lettering or copied tags.
    for(const [l,w,y,h,k] of [[12,122,433,52,3],[119,156,415,51,0],[301,135,413,87,1],
        [455,137,411,111,4],[635,183,409,88,5],[860,127,426,55,7]]) {
        const n=3+k%3;
        for(let j=0;j<n;j++){
            const x=l+j*w/n, b=y+r()*18, d=w/n, a=1+(j%2);
            g.beginPath();
            g.moveTo(x-d*.18,b+h*.32);
            if ((k+j)%3===0) {
                g.lineTo(x+d,b);g.lineTo(x+d*.1,b+h);
                g.lineTo(x+d*.96,b+h*.5);g.lineTo(x+d*.44,b+h*.42);
            }else if((j+k)%3===1){
                g.bezierCurveTo(x+d*.1,b-h*.23,x+d*1.44,b+h*.21,x+d*.53,b+h*.43);
                g.quadraticCurveTo(x+d*1.58,b+h*.76,x+d*.1,b+h);
                g.lineTo(x+d*.24,b+h*.39);
            }else{
                g.lineTo(x+d*.32,b+h);
                g.bezierCurveTo(x+d*1.37,b+h,x+d*.95,b-h*.4,x+d*.22,b+h*.2);
            }
            for(const [t,c] of [[.26,'#27232d'],[.156,marks[k]],[.027,'#464345']]){
                g.lineWidth=h*t;g.strokeStyle=c;g.stroke();
            }
            for(let i=0;i<a;i++){
                g.fillStyle=marks[k];g.fillRect(x+i*4,b+h*.77,r()*3,r()*28);
            }
        }
    }
    for(let j=0;j<23;j++){
        const x=r()*990,y=r.range(399,528);
        g.beginPath();g.moveTo(x,y);
        for(let i=0;i<7;i++)g.lineTo(x+6*i+r()*15,y+r.range(-11,12));
        g.strokeStyle=j%2?'#cecbc4':'#3c3340';g.lineWidth=1.6;g.stroke();
    }
    g.restore();
}

function windows(g,e) {
    for(let i=0;i<6;i++){
        const x=i*128;
        const grad=g.createLinearGradient(x,556,x+17,821);
        grad.addColorStop(0,i%3?'#98aaba':'#8e969d');
        grad.addColorStop(.45,'#526169');grad.addColorStop(1,'#262828');
        g.fillStyle=grad;g.fillRect(x,556,128,265);
        g.fillStyle='rgba(28,30,26,.39)';
        for(let j=0;j<4;j++)g.fillRect(x+32*j,746-12*((i+j)%4),32,115);
        if(i===1 || i===3 || i===4) {
            e.fillStyle=i===4?'#f5ddbb':'#ffd492';
            e.fillRect(x+4,560,120,256);
            const glow=e.createLinearGradient(x,560,x,813);
            glow.addColorStop(0,'rgba(4,3,2,.12)');glow.addColorStop(.4,'rgba(4,3,2,0)');
            glow.addColorStop(1,'rgba(4,3,2,.52)');
            e.fillStyle=glow;e.fillRect(x+4,560,120,256);
        }
        const drape=[0,31,0,117,18,61][i];
        for(let k=0;k<drape;k+=3){
            g.fillStyle='rgba(211,201,180,'+(.52+.23*Math.cos(k*.43))+')';
            g.fillRect(x+k,557,3,264);
            e.fillStyle='rgba(0,0,0,'+(.31+.18*Math.sin(k*.43))+')';
            e.fillRect(x+k,557,3,264);
        }
        const blind=[0,0,86,22,36,125][i];
        g.fillStyle=i===5?'#674937':'#a69681';
        g.fillRect(x,556,128,blind);
        for(let j=0;j<blind;j+=6) {
            g.fillStyle='rgba(37,33,33,.54)';g.fillRect(x,556+j,128,2);
        }
        e.fillStyle='#000';e.fillRect(x,556,128,blind);
    }
    // Condenser grille and the diamond lattice on the central door.
    g.fillStyle='#d2caba';g.fillRect(773,558,241,155);
    g.strokeStyle='#433f3b';g.lineWidth=3;
    for(let i=4;i<68;i+=6) {
        g.beginPath();g.arc(855,635,i,0,Math.PI*2);g.stroke();
    }
    g.fillStyle='#908a80';for(let i=0;i<17;i++)g.fillRect(936,578+7*i,58,4);
    g.fillStyle='#38342f';g.fillRect(775,717,249,111);
    for(let j=0;j<7;j++)for(let k=0;k<3;k++){
        const x=791+j*35,y=735+k*37;
        g.strokeStyle='#a29e92';g.lineWidth=1.5;
        g.beginPath();g.moveTo(x,y-18);g.lineTo(x+17.5,y);g.lineTo(x,y+18);
        g.lineTo(x-17.5,y);g.closePath();g.stroke();
    }
}

function signs(g) {
    g.fillStyle='#ece4d5';g.fillRect(0,841,256,159);
    g.fillStyle='#1a533e';g.textAlign='center';g.font='bold 46px serif';g.fillText('BOHEMIA',128,908,242);
    g.fillStyle='#833048';g.font='bold 42px sans-serif';g.fillText('Tea House',128,963);
    g.fillStyle='#181918';g.fillRect(262,840,248,184);
    for(let i=0;i<17;i++){
        g.fillStyle=i%3?'#333432':'#45423e';g.fillRect(265+i*15,841,5,182);
        g.fillStyle='#0c0d0e';g.fillRect(269+i*15,841,4,182);
    }
    g.fillStyle='#647078';g.fillRect(515,843,247,181);
    for(let i=0;i<10;i++)for(let j=0;j<7;j++){
        g.fillStyle=(i+j)%3?'#91a6ad':'#92a0a2';
        g.fillRect(517+i*25,845+j*26,22,23);
        g.fillStyle='#c1c6bf';g.fillRect(517+i*25,845+j*26,19,3);
    }
    g.fillStyle='#554339';g.fillRect(776,845,248,178);
    for(let j=0;j<25;j++){
        g.fillStyle='#362621';g.fillRect(778,849+j*7,245,2);
    }
}

export function poianaFinish(name='poiana-masonry'){
    const sheet=canvas(1024,1024), mask=canvas(256,256);
    const g=sheet.getContext('2d'), e=mask.getContext('2d');
    e.fillStyle='#000';e.fillRect(0,0,256,256);e.scale(.25,.25);
    render(g,rng(7406));windows(g,e);signs(g);
    const m=new MeshStandardMaterial({map:canvasTexture(sheet),vertexColors:true,roughness:.74,
        emissiveMap:canvasTexture(mask),emissive:'#ffffff',emissiveIntensity:0});
    m.name=name;
    m.userData.dayGlow=0;
    m.userData.nightGlow=.52;
    return m;
}

const wood='#503628', iron='#3c3733', stone='#b9ad96';
const metal='#a19f99', white='#efede4';

export function at(f,x,y,d) {
    const [X,Z]=f.point(x,d);
    return [X,f.base+y,Z];
}

export function face(f,x,y,w,h,d,c,u,v,U,V) {
    const a=x-w/2,b=x+w/2;
    const uv=[u/1024,1-V/1024,U/1024,1-V/1024,U/1024,1-v/1024,u/1024,1-v/1024];
    f.batch.quad(at(f,a,y,d),at(f,b,y,d),at(f,b,y+h,d),at(f,a,y+h,d),c,'finish',uv);
}

export function plaster(f,x,y,w,h,d,c=f.colour){
    const u=f.ochre?517:5;
    face(f,x,y,w,h,d,c,u,4,u+500,380);
}

// A solid-sided bay with a separate weathered surface. Rear walls remain
// behind recesses. Blind heights vary independently of the frames.
export function bay(f,x,y,w,h,d,c=f.colour) {
    f.box(x,y,w,h,d-.012,d,c);
    plaster(f,x,y,w,h,d,c);
}

export function windowBay(f,x,y,w,h,d,n,seed,frame=wood,shutter=0) {
    f.panel(x,y,w,h,d+.014,iron);
    f.panel(x,y+.028,w-.066,h-.059,d+.025,frame);
    const step=(w-.098)/n;
    // Keep lighting coherent across a room. Vary blinds, never switch on
    // isolated panes in the same frame and never light masonry.
    const lit=(seed*3+Math.floor(x*2)+Math.floor(y))%5<2;
    const panes=lit?[1,4,3]:[0,2,5];
    for(let j=0;j<n;j++){
        const u=panes[(seed+j)%3]*128+6;
        face(f,x+(j-(n-1)/2)*step,y+.084,step-.048,h-.163,d+.037,white,u,563,u+116,814);
    }
    if(shutter)face(f,x,y+h-shutter,w-.065,shutter,d+.054,white,782,851,1015,1018);
    f.box(x,y-.047,w+.096,.073,d+.126,.145,frame===wood?'#86664d':stone);
}

export function air(f,x,y,d){
    f.box(x,y,.75,.474,d+.362,.377,'#b8b3a9');
    face(f,x,y+.023,.702,.43,d+.374,white,775,560,1011,709);
}

export function pipe(f,x,d,top){
    const [X,Z]=f.point(x,d);
    f.batch.cyl(X,f.base+f.bottom,Z,.054,top-f.bottom,metal,'paint',7);
    for(let y=.37;y<top;y+=3.3)f.panel(x,y,.143,.052,d+.067,iron);
}

export function paving(f,ctx) {
    // Fill the narrow gap between the source pavement and the house only.
    // Sample local grade on both sides and keep clear of the carriageway.
    const point=(x,d)=>{
        const [X,Z]=f.point(x,d);
        return [X,ctx.ground.heightAt(X,Z)+.058,Z];
    };
    const reach=x=>{
        let d=3.37;
        while(d>.15 && ctx.onRoad(...f.point(x,d),.15)) d-=.18;
        return d;
    };
    const n=Math.ceil(f.span/1.4);
    for(let i=0;i<n;i++){
        const a=f.span*i/n,b=f.span*(i+1)/n;
        const l=reach(a), r=reach(b);
        if(Math.min(l,r)<=.15 || ctx.onRoad(...f.point((a+b)/2,(l+r)/2),.12))continue;
        f.quad(point(a,l),point(b,r),point(b,0),point(a,0),'#958f87');
    }
}
