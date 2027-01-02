// Western Avenue, north of the SkyBridge. Sources and estimates in research/wa18.md.
import { MeshBasicMaterial, MeshStandardMaterial, Vector3 } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const id='w231359028', name='MARKET HERITAGE CENTER';
const outline=[[-178.4,-17.3],[-182.3,-23.6],[-169,-30.7],[-164.7,-26.7],
    [-160.9,-21.3],[-165,-20],[-169.6,-22.4]];
const steel='#292729', trim='#514946', fin='#82786c', red='#a0372b';

export function prepareHeritage(ctx) {
    if(ctx.data.id!=='pike-place' || ctx.skipBuildings.has(id)) return;
    const site=ctx.data.buildings.find(b=>b.id===id);
    if(!site || site.k!=='yes' || site.name!=='Market Heritage Center' || site.tourism!=='information' ||
        site.part || site.hasParts || site.holes?.length || site.h!=null || site.lv!=null ||
        site.minH!=null || site.minLv!=null || site.roof || site.roofTags || site.roofH!=null ||
        site.c || site.mat || site.shop || site.amenity || site.estimatedHeight!=null ||
        JSON.stringify(site.poly)!==JSON.stringify(outline)) return;
    // Keep the original estimate used to sign the Pike Place source plan.
    site.h=4.6;
    site.lv=1;
    return {id,finish(){
        const v=ctx.extras.buildings?.geometryCache?.volumes?.find(v=>v.source===id);
        if(!v || v.residual || !Number.isFinite(v.datum) || v.h!==v.roofTop ||
            Math.abs(v.roofTop-v.datum-4.6)>.001 || v.surface.walls.length!==7 ||
            v.surface.walls.some(w=>w.length!==1 || w[0][0]!==0 || w[0][1]!==1 ||
                w[0][2]>v.datum || Math.abs(w[0][3]-v.h)>.001)) return;
        const b=new GeoBatch(), p=site.poly;
        const base=spotWallColour(site) || '#99948b';
        for(let i=0;i<p.length;i++) {
            const f=streetWall(b,p[(i+1)%p.length],p[i],v.datum,true);
            const front=i===2 || i===3, entry=i===4;
            const low=v.minH-v.datum;
            f.box(f.span/2,low,f.span,.48-low,front ? .316 : .075,front ? .328 : .087,base);
            f.box(f.span/2,.48,f.span,4.11,.026,.036,steel);
            if(front) display(b,f,i);
            else {
                // The steep return drops to the garage. Keep the source
                // foundation in place and continue the dark transom around it.
                const n=Math.max(2,Math.round(f.span/1.56));
                for(let j=0;j<n;j++) {
                    const x=f.span*(j+.5)/n;
                    f.panel(x,.57,f.span/n-.091,2.43,.061,'#475554');
                    f.panel(x,3.17,f.span/n-.083,.394,.061,'#73817e');
                    if(entry && j===n-1) {
                        const [X,Z]=f.point(x,.16), threshold=ctx.ground.heightAt(X,Z)-v.datum;
                        f.box(x,threshold,1.04,3.06-threshold,.102,.11,steel);
                        f.panel(x,threshold+.23,.92,2.69-threshold,.116,'#496564');
                        for(const dx of [-.5,.5]) f.box(x+dx,threshold,.077,3.06-threshold,.14,.11,red);
                        f.box(x+.25,threshold+.94,.046,.47,.187,.11,'#c0baae');
                    }
                }
                f.box(f.span/2,3.62,f.span,.18,.148,.181,trim);
                f.box(f.span/2,4.41,f.span,.19,.174,.205,steel);
            }
        }
        // Close the diverging ends at the bend and the two returns.
        for(const i of [2,3,4]) {
            const [x,z]=p[i];
            b.cyl(x,v.minH,z,.323,v.datum+.531-v.minH,base,'paint',12);
            b.cyl(x,v.datum+.528,z,.319,3.705,steel,'paint',12);
        }
        canopy(b,p,v.datum,ctx.ground);
        const glass=new MeshStandardMaterial({color:0x99bbc5,roughness:.12,metalness:.36,
            transparent:true,opacity:.21,depthWrite:false});
        const group=b.build('market-heritage',{castShadow:false,matOverrides:{glass,print:printMaterial()}});
        group.userData.noFloor=true;
        group.userData.ids=[id];
        ctx.add(group);
        const eye=new Vector3();
        ctx.onUpdate((_,s)=>{
            s.camera.getWorldPosition(eye);
            group.visible=(eye.x+169)**2+(eye.z+26)**2<140**2;
        });
        return {id,sign:name,top:v.roofTop};
    }};
}

// Type on the roof and six illustrated interpretive panels share a small
// sheet. The lettering follows the curved edge, one upright glyph at a time.
function printMaterial(){
    const sheet=canvas(1024,512), g=sheet.getContext('2d');
    g.fillStyle='#f6f0da';g.font='bold 69px Arial';g.textAlign='center';
    g.lineWidth=4;g.strokeStyle='#262224';
    for(let i=0;i<name.length;i++) {
        g.strokeText(name[i],(i+.5)*46,66,41);
        g.fillText(name[i],(i+.5)*46,66,41);
    }
    const timeline=[
        [1907,'Opening day','Farmers sell','directly to Seattle.'],
        [1909,'Athenian Inn','A new restaurant','opens its doors.'],
        [1912,'Corner Market','An early tenant','is Three Girls Bakery.'],
        [1918,'City Fish','Seattle takes on','rising fish prices.'],
        [1971,'Initiative 1','Voters protect','the Market.'],
        [2017,'MarketFront','The new waterfront','overlook opens.']
    ];
    const inks=['#6d896a','#c78352','#ab5550','#4c7270','#446773','#427f89'];
    for(let i=0;i<6;i++) {
        const [date,title,a,b]=timeline[i];
        g.save();g.translate(i*170,96);
        g.fillStyle='#e9dfc5';g.fillRect(0,0,170,416);
        g.fillStyle=inks[i];g.fillRect(0,0,170,213);
        g.fillStyle='#f6eecf';g.font='bold 11px Arial';
        g.fillText('P I K E   P L A C E',85,27);
        g.font='bold 53px Georgia';g.fillText(date,85,96);
        g.strokeStyle=g.fillStyle;g.lineWidth=5;
        g.beginPath();
        if(i===0) {
            g.arc(77,160,25,0,Math.PI*2);
            g.ellipse(103,133,17,7,-.52,0,Math.PI*2);
        } else if(i===1){
            g.arc(77,153,30,0,Math.PI);g.fillRect(41,183,82,4);
            g.moveTo(99,146);g.arc(108,157,12,-2.3,1.9);g.stroke();
        } else if(i===2) {
            for(let k=0;k<3;k++) g.ellipse(53+31*k,152,10,35,.46,0,Math.PI*2);
        } else if(i===3){
            g.ellipse(92,153,36,17,-.19,0,Math.PI*2);
            g.moveTo(62,159);g.lineTo(36,149);g.lineTo(41,178);
        } else if(i===4) {
            g.strokeRect(51,125,63,59);g.moveTo(62,152);g.lineTo(79,169);g.lineTo(112,130);g.stroke();
        } else {
            g.moveTo(25,148);g.lineTo(82,125);g.lineTo(140,148);
            for(let j=0;j<4;j++) g.fillRect(37+30*j,148,5,36);
        }
        if(i!==4) g.fill();
        g.fillStyle=inks[i];g.font='bold 24px Georgia';g.fillText(title,85,260,152);
        g.fillRect(52,285,66,3);
        g.fillStyle='#332d29';g.font='16px Arial';g.fillText(a,85,322,152);g.fillText(b,85,345,152);
        g.fillStyle=inks[i];
        g.fillRect(0,394,170,22);g.restore();
    }
    return new MeshBasicMaterial({map:canvasTexture(sheet),alphaTest:.38});
}

function display(b,f,k) {
    const L=f.span;
    // Recessed display panels hang between the concrete sill and the
    // transom. The glass and the folded red jambs stand in front of them.
    f.box(L/2,.47,L,.074,.364,.354,'#c7bfae');
    f.panel(L/2,.56,L,2.58,.047,'#53615c');
    f.box(L/2,3.05,L,.13,.365,.36,steel);
    f.box(L/2,3.61,L,.099,.38,.365,red);
    f.panel(L/2,3.188,L,.416,.289,'#97aaa7');
    f.box(L/2,3.714,L,.548,.375,.36,trim);
    for(let j=0;j<4;j++) {
        const x=.063+j*(L-.126)/3;
        f.box(x,.533,.084,3.105,.384,.11,steel);
        if(j===0 || j===3) f.box(x,.54,.097,2.45,.286,.275,red);
    }
    for(let j=0;j<3;j++) {
        const x=(j+.5)*L/3,idx=(3-k)*3+j, y=.78+(idx%3)*.07;
        const w=1.09, d=.134+(idx%2)*.085;
        for(const u of [x-.39,x+.39]) f.box(u,y+1.96,.017,3.056-y-1.96,d,.017,fin);
        f.box(x,y,w,1.97,d,.048,'#c6bfae');
        const u=(idx*170+2)/1024,U=(idx*170+168)/1024;
        const at=(a,h)=>{const [X,Z]=f.point(x+a,d+.012);return [X,f.base+y+h,Z];};
        b.quad(at(-.53,.016),at(.53,.016),at(.53,1.954),at(-.53,1.954),'#ffffff',
            'print',[u,.006,U,.006,U,.807,u,.807]);
        f.box(x,3.213,.22,.035,.405,.17,'#fff0c9');
    }
    f.panel(L/2,.54,L,2.508,.326,'#ffffff','glass');
}

function canopy(b,p,base,ground) {
    // Project a shallow, continuous bow over the two facets facing Western.
    const f=streetWall(b,p[4],p[2],base);
    const at=(t,y,d)=>{
        const [x,z]=f.point(t*f.span,d+2.56*t*(1-t));
        return [x,base+y,z];
    };
    const n=32, lo=4.235, hi=4.602;
    for(let j=0;j<n;j++) {
        const a=j/n,c=(j+1)/n;
        for(const [y,h,d,col] of [[lo,hi,1.37,trim],[lo,lo+.053,1.4,steel],[hi-.05,hi,1.41,fin]])
            b.quad(at(a,y,d),at(c,y,d),at(c,h,d),at(a,h,d),col,'paint');
        b.quad(at(a,lo,-.32),at(c,lo,-.32),at(c,lo,1.37),at(a,lo,1.37),steel,'paint');
        b.quad(at(a,hi,1.37),at(c,hi,1.37),at(c,hi,-.32),at(a,hi,-.32),trim,'paint');
        b.rod(at(a,lo-.044,.04),at(a,lo-.044,1.35),.05,fin,'paint',4);
        b.rod(at(a,4.679,1.135),at(c,4.679,1.135),.031,steel,'paint',5);
    }
    for(const t of [0,1]) {
        const [a,c]=t?[1.37,-.32]:[-.32,1.37];
        b.quad(at(t,lo,a),at(t,lo,c),at(t,hi,c),at(t,hi,a),trim,'paint');
        const [x,,z]=at(t,0,1.06);
        const y=ground.heightAt(x,z)-.16;
        b.cyl(x,y,z,.072,base+lo-y,steel,'paint',8);
    }
    for(let j=0;j<name.length;j++) {
        if(name[j]===' ')continue;
        const t=.5+(j+.5-name.length/2)*.037;
        const u=(46*j+.7)/1024,U=(46*(j+1)-.7)/1024;
        b.rod(at(t,4.56,1.135),at(t,4.76,1.135),.02,steel,'paint',4);
        b.quad(at(t-.016,4.666,1.17),at(t+.016,4.666,1.17),at(t+.016,5.142,1.17),
            at(t-.016,5.142,1.17),'#ffffff','print',[u,.84,U,.84,U,1,u,1]);
    }
}
