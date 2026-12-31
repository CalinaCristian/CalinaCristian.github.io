// The candle shelter beside the north apse of Sfântul Anton.
// See research/anton-candles.md for the photographs and estimates.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const ring=[[208.1,118.3],[206.6,117.8],[206.1,123.1],[212,124.1],[213.2,124.6],
    [214.2,125.2],[221.8,131.9],[224.6,129.1],[221.3,126.8],[212.4,120.4]];
const iron='#2c3030', dark='#211917';

export function hasAntonCandles(b) {
    return b.id==='w658220828' && b.k==='yes' && !b.part && !b.hasParts && !b.holes?.length &&
        b.h==null && b.lv==null && b.minH==null && b.minLv==null &&
        !b.roof && b.roofH==null && !b.roofTags && b.estimatedRoof==='flat' &&
        b.estimatedHeight===3.75 && b.reviewedFloors===1 && b.poly?.length===ring.length &&
        ring.every(([x,z],i)=>b.poly[i][0]===x && b.poly[i][1]===z);
}

// A shared strip per bay, in metres vertically. Paint the thin joints and
// arch bricks here, with a separate strip for the icon and one for end piers.
function masonry(colour) {
    const sheet=canvas(768,1024), g=sheet.getContext('2d'), random=rng(828);
    g.fillStyle=colour;
    g.fillRect(0,0,768,1024);
    for (let i=0;i<3;i++) {
        g.save();
        g.translate(256*i,768);
        g.scale(1,-200);
        for (const y of [.04,.64,1.83,2.38,2.84,3.34]) {
            for (let k=0;k<3;k++) {
                for (let j=0;j<5;j++) {
                    const x=j*51+(k===1 ? -25 : 0);
                    g.fillStyle=random.pick(['#915943','#73483d','#81483a','#a36550']);
                    g.fillRect(Math.max(0,x),y+k*.072,Math.min(48,256-x,48+x),.055);
                }
                if (k===1) g.fillRect(230,y+.072,26,.055);
            }
        }
        g.fillStyle='#a15d47';
        for(const x of [117,130]) {
            g.fillRect(x,.28,9,.32);
            g.fillRect(x,2.07,9,.28);
        }
        if(i!==2) {
            const soot=g.createLinearGradient(0,.8,0,2.75);
            soot.addColorStop(0,'rgba(45,25,18,.08)');
            soot.addColorStop(.36,'rgba(38,28,24,.27)');
            soot.addColorStop(.82,'rgba(33,28,25,.79)');
            soot.addColorStop(1,'rgba(28,23,21,.53)');
            g.fillStyle=soot;
            g.fillRect(0,.8,256,2.3);
            // Radial brick joints follow two quarter circles and a low flat crown.
            for (const side of [-1,1]) {
                for(let k=0;k<6;k++) {
                    g.fillStyle=random.pick(['#532f26','#6b4639','#7c5140','#69473c']);
                    const at=(t,r)=>[128+side*(45+r*Math.cos(t)),1.41+r/200*Math.sin(t)];
                    const a=k*Math.PI/12,b=a+.232;
                    g.beginPath();
                    g.moveTo(...at(a,49));g.lineTo(...at(a,79));
                    g.lineTo(...at(b,79));g.lineTo(...at(b,49));
                    g.closePath();g.fill();
                }
            }
            for(let k=0;k<6;k++) g.fillRect(84+15*k,1.66,13,.145);
            for(const x of [1,229]) {
                g.fillStyle='#917765';
                g.fillRect(x,.88,26,.5);
            }
        }
        if(i===1) {
            // Small painted niche with a gilded halo and folded mantle.
            const oval=(x,y,a,b,fill)=>{
                g.fillStyle=fill;
                g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill();
            };
            g.fillStyle='#432e27';g.fillRect(62,1.98,132,.53);
            oval(128,2.51,66,.32,'#432e27');
            g.fillStyle='#455754';g.fillRect(71,2.03,114,.48);
            oval(128,2.51,57,.275,'#455754');
            oval(124,2.51,39,.194,'#c0994b');
            oval(124,2.50,21,.137,'#543c30');
            oval(124,2.49,14,.085,'#c29871');
            oval(125,2.38,13,.067,'#af9780');
            g.fillStyle='#713b32';g.beginPath();g.moveTo(73,2.04);g.lineTo(84,2.30);
            g.lineTo(118,2.37);g.lineTo(161,2.32);g.lineTo(183,2.04);g.fill();
            g.fillStyle='#dbc99b';g.translate(138,2.07);g.transform(1,-.0018,70,1,0,0);
            g.fillRect(0,0,24,.27);
        }
        g.restore();
    }
    // Fine mottling and traces of wax.
    for(let i=0;i<14000;i++) {
        g.fillStyle=i%2?'rgba(37,26,20,.13)':'rgba(255,240,207,.13)';
        g.fillRect(random()*768,random()*810,random()*4,random()*7);
    }
    return new MeshStandardMaterial({map:canvasTexture(sheet),roughness:.96});
}

function niche(batch,f,x,width,y,random) {
    const radius=width*.37;
    // Recessed arch behind the stone face.
    const at=(u,h,d)=>{
        const [a,b]=f.point(x+u,d);
        return [a,f.base+y+h,b];
    };
    f.panel(x,y+.89,2*radius,.53,.119,'#130f10');
    for (const s of [-1,1]) {
        const a=s*radius, l=s>0?.119:.18, r=s>0?.18:.119;
        f.quad(at(a,.89,l),at(a,.89,r),at(a,1.41,r),at(a,1.41,l),'#573a2d');
        f.panel(x+a+s*width*.041,y+.86,width*.084,.538,.18,'#968574');
        f.panel(x+a+s*width*.044,y+1.36,width*.126,.067,.19,'#b2a18d');
    }
    const arc=[[-1,0],[-.95,.13],[-.81,.215],[-.5,.25],[.5,.25],[.81,.215],[.95,.13],[1,0]];
    for(let j=1;j<arc.length;j++) {
        const [a,l]=arc[j-1], [b,r]=arc[j];
        const p=at(a*radius,1.41+l,.121),q=at(b*radius,1.41+r,.121);
        f.quad(at(a*radius,1.39,.121),at(b*radius,1.39,.121),q,p,'#140f0e');
        f.quad(p,q,at(b*radius,1.41+r,.18),at(a*radius,1.41+l,.18),dark);
    }
    f.panel(x,y+.77,2*radius+.055,.112,.177,'#73594c');
    f.box(x,y+.882,2*radius,.083,.314,.228,'#8b8e87');
    f.panel(x,y+.887,2*radius,.012,.316,'#514139');
    // Thin wax tapers and the tiny bright cores use two shared batches.
    for(let j=0,n=random.int(3,9);j<n;j++) {
        const u=(j+random.range(.25,.75))/n;
        const offset=(2*u-1)*radius*.93, h=random.range(.04,.175);
        const d=random.range(.17,.25);
        f.panel(x+offset,y+.96,.014,h,d,'#f4c572');
        batch.quad(at(offset-.011,.963+h,d),at(offset+.011,.963+h,d),
            at(offset+.003,1.005+h,d),at(offset-.002,1.005+h,d),j%2?'#ffb536':'#ffeb99','glow');
    }
}

export function antonCandles(ctx,b) {
    if (!hasAntonCandles(b)) return;
    const v=ctx.extras.buildings.geometryCache.volumes.find(vol=>vol.source===b.id);
    if (!v || Math.abs(v.h-v.datum-3.75)>.001) return;
    const batch=new GeoBatch(), random=rng(658220828);
    const p=b.poly;
    for (let i=1;i<=6;i++) {
        const f=streetWall(batch,p[i],p[i+1],v.datum,true);
        const at=(x,y,d)=>{
            const [a,b]=f.point(x,d);
            return [a,f.base+y,b];
        };
        const n=[0,4,5,1,1,8,3][i], w=f.span/n;
        const lo=v.minH-v.datum;
        // The paving falls towards the west. Keep the brick courses level
        // through the bend and step down at the west return only.
        const y=i===1 ? -.55 : -.065;
        for (let j=0;j<n;j++) {
            const x=w*(j+.5);
            const end=i===6, icon=i===3 || (i===1 && j===1);
            const start=(end?2:icon?1:0)/3+.001, stop=start+1/3-.002;
            const bottom=1-(768-200*(lo-y))/1024,top=1-(768-200*(3.75-y))/1024;
            batch.quad(at(j*w,lo,.089),at((j+1)*w,lo,.089),
                at((j+1)*w,3.75,.089),at(j*w,3.75,.089),
                '#ffffff','masonry',[start,bottom,stop,bottom,stop,top,start,top]);
            if (end) continue;
            niche(batch,f,x,w,y,random);
            if (icon || j%3===0) {
                f.box(x,y+1.796,.37,.034,.195,.12,'#523831');
                for (let k=-1;k<=1;k++) {
                    const height=k===0 ? .158 : .097;
                    f.panel(x+.09*k,y+1.83,.073,height,.147,k===0?'#df9024':'#b6331d');
                    f.panel(x+.09*k,y+1.83+height,.074,.012,.15,'#d2a35a','glow');
                }
            }
        }
        const x=f.span/2;
        f.box(x,lo,f.span,Math.max(.06,-.7-lo),.105,.105,'#746457');
        f.box(x,2.69,f.span,.08,.26,.26,dark);
        f.box(x,2.77,f.span,.13,.31,.31,'#754e3e');
        f.box(x,3.66,f.span,.09,.152,.152,iron);
        if (i===6) continue;
        // Mitre the iron canopy at the footprint corners so the roof panels
        // meet above the narrow path without crossing each other.
        const joint=k=>{
            if(k===1 || k===6) return 0;
            const [x,z]=p[k], [l,a]=p[k-1], [r,h]=p[k+1];
            const u=x-l, v=z-a, m=r-x, n=h-z;
            return (u*n-v*m)/(Math.hypot(u,v)*Math.hypot(m,n)+u*m+v*n);
        };
        const left=1.03*joint(i), width=f.span-1.03*joint(i+1)-left;
        const rise=s=>3.05+.44*(i===3 ? s : i===4 ? 1-s : 1-Math.abs(2*s-1));
        const frames=n%2===0 ? n : n+1;
        for(let j=0;j<frames;j++) {
            const s=j/frames, t=(j+1)/frames;
            const l=left+s*width, r=left+t*width, a=rise(s), h=rise(t);
            const lt=at(l,a,1.03), rt=at(r,h,1.03);
            const lb=at(s*f.span,a+.16,0), rb=at(t*f.span,h+.16,0);
            f.quad(lt,rt,rb,lb,'#80999c');
            f.quad(rb,rt,lt,lb,'#465a5a');
            f.quad(at(l,2.86,1.03),at(r,2.86,1.03),rt,lt,'#455658');
            f.quad(at(l,a-.045,1.04),at(r,h-.045,1.04),rt,lt,iron);
            f.panel(l+.016,2.85,.032,a-2.85,1.043,iron);
            f.quad(at(l,a-.045,1.03),lt,lb,at(s*f.span,a+.115,0),iron);
            f.quad(at(s*f.span,a+.115,0),lb,lt,at(l,a-.045,1.03),iron);
        }
        f.box(left+width/2,2.8,width,.064,1.05,.062,iron);
        if(i===1) {
            f.box(f.span,lo,.18,3.69-lo,.18,.26,'#8e7868');
            f.box(left+width/2,3.47,.046,.28,1.056,.047,iron);
            f.box(left+width/2,3.595,.21,.043,1.055,.046,iron);
        }
    }
    const group=batch.build('anton-candles',{
        matOverrides:{masonry:masonry(spotWallColour(b) || '#c9c6be')},
    });
    group.userData.source=b.id;
    ctx.add(group);
}
