// The southern courtyard clinic and the emergency hospital north of the lawn
// are different buildings. See research/veterinary-campus.md for the plan.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';
import { instituteDormers } from './veterinary-roofs.js';

const clinic = 'r12431908', hospital = 'w915944635';
const outlines = {
    [clinic]: [[-798.9,-313.5],[-742.7,-338.8],[-720.6,-288.1],[-777,-263.7]],
    [hospital]: [[-749.8,-508.5],[-720.9,-508],[-721.6,-462.5],[-752.7,-463],[-752.1,-500.2],[-749.9,-500.2]]
};
const yard = [[-778.8,-302.1],[-769.9,-280.9],[-749.1,-289.7],[-758.1,-310.8]];
const matches = (a,b) => a?.length===b.length && a.every(([x,z],i)=>x===b[i][0] && z===b[i][1]);
const up = ([x,z],h) => [x,h,z];
const sill = '#c3c0b6', reveal = '#5a5350', glass = '#394d58';

export function prepareVeterinaryCampus(ctx) {
    const rows = ctx.data.buildings.filter(b=>Object.hasOwn(outlines,b.id) && !ctx.skipBuildings.has(b.id)
        && b.k==='university' && b.lv===2 && !b.hasParts && !b.part && !b.layer && b.minH==null
        && b.minLv==null && b.h==null && !b.roof && !b.roofTags && b.roofH==null && !b.rc
        && !b.estimatedRoof && !b.estimatedHeight && matches(b.poly,outlines[b.id]) && spotWallColour(b)
        && (b.id===clinic ? b.holes?.length===1 && matches(b.holes[0],yard) : !b.holes?.length));
    if (!rows.length) return;
    for (const b of rows) {
        ctx.skipBuildings.add(b.id);
        ctx.exclude.push(b.poly);
    }
    return (roofData=ctx.data) => {
        const batch = new GeoBatch(), signs = [];
        instituteDormers(batch,ctx.ground,ctx.data,roofData);
        for (const b of rows) {
            const r = sourceRecord(b,0,ctx.ground);
            const roof = r.datum+r.height;
            const paint = spotWallColour(b);
            for (const ring of [r.ring,...r.holes]) for (let i=0;i<ring.length;i++) {
                // The court has opposite winding. The same frame always looks out.
                const a = ring[(i+1)%ring.length], end = ring[i];
                batch.quad(up(a,r.bottom),up(end,r.bottom),up(end,roof),up(a,roof),paint);
                const f = elevation(batch,a,end,r.datum);
                if (b.id===clinic && i===2 && ring===r.ring) pavilion(f,signs);
                else if (b.id===hospital && i===3) emergency(f,signs,paint);
                else returns(f,b.id===hospital);
            }
            if (b.id===clinic) {
                // Each wing runs to its matching court corners. No cap spans the hole.
                const inner = [0,3,2,1].map(i=>r.holes[0][i]);
                for (let i=0;i<4;i++) {
                    const j=(i+1)%4;
                    batch.flat([r.ring[i],r.ring[j],inner[j],inner[i]],roof,'#b3aa99');
                }
            } else batch.flat(r.ring,roof,'#595957');
            ctx.poly(r.ring,{holes:r.holes,source:b.id,sources:[b.id],y0:r.bottom-30,y1:roof});
        }
        const concrete = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.81,side:THREE.DoubleSide});
        ctx.add(batch.build('veterinary-campus',{castShadow:false,matOverrides:{concrete}}));
        const parked = rows.some(b=>b.id===clinic) ? forecourt(ctx) : [];
        if (rows.some(b=>b.id===hospital)) {
            // The coarse outer terrain otherwise reads as lawn all the way
            // to the entrance. Trace the existing service road and its spur.
            const lane = ctx.data.ways.find(w=>w.id==='w218134109' && w.k==='service' && w.surface==='asphalt');
            const loop = ctx.data.ways.find(w=>w.id==='w1240352787' && w.k==='service');
            if (lane) {
                ctx.painter.line(lane.pts,7.2,'#aea695','slab');
                ctx.painter.line(lane.pts,4.5,'#615e5d','asphalt');
            }
            if (loop) ctx.painter.line(loop.pts,3.8,'#615e5d','asphalt');
        }
        return {signs,parked};
    };
}

// The open end of the Forum III lot faces the old clinic. Keep a clear
// aisle down the middle and the entrance from Izvor free on the south.
function forecourt(ctx) {
    const lot = ctx.data.areas.find(a=>a.id==='w372655098' && a.amenity==='parking' && a.parking==='surface');
    if (!matches(lot?.poly,[[-753.7,-265.4],[-727.9,-276.8],[-714,-245.5],[-742.2,-232.7]])) return [];
    ctx.painter.poly(lot.poly,'#6c6864','asphalt');
    const [[x0,z0],[x1,z1]]=lot.poly;
    const yaw=Math.atan2(z0-z1,x1-x0), c=Math.cos(yaw), s=Math.sin(yaw);
    const at=(u,d)=>[x0+c*u+s*d,z0-s*u+c*d];
    const cars=[];
    for (const [u,d,kind,color] of [[2.9,5,'hatch',0x914445],[3,8,'sedan',0xc4c7c8],
            [3,14,'hatch',0x374451],[25,5,'sedan',0xbac1c4],[25,11,'hatch',0x535353]]) {
        const [x,z]=at(u,d);
        cars.push({x,z,kind,color,yaw:yaw+(u<14?1:-1)*Math.PI/2});
    }
    // Crowns on the strip between the parked row and the south wall.
    for (const [u,d,kind,s] of [[1,-4.7,'con',.89],[8,-5,'con',.64],[24,-4,'broad',1.12]]) {
        const [x,z]=at(u,d);
        if (!ctx.trees.some(t=>Math.hypot(t.x-x,t.z-z)<4)) ctx.trees.push({x,z,kind,s});
    }
    return cars;
}

// Local u runs to the viewer's right and d out of the wall. Thin window
// dividers are strips in the same mesh as the deeper concrete bands.
function elevation(batch,[x,z],[x1,z1],y) {
    const width = Math.hypot(x1-x,z1-z), c=(x1-x)/width, s=(z1-z)/width;
    const yaw=Math.atan2(-s,c);
    const at=(u,h,d)=>[x+u*c-d*s,y+h,z+u*s+d*c];
    const band=(u,h,w,t,d,col)=>batch.box(...at(u,h,d/2),w,t,d,col,'concrete',yaw);
    const pane=(u,h,w,t,d,col)=>batch.quad(at(u-w/2,h,d),at(u+w/2,h,d),at(u+w/2,h+t,d),at(u-w/2,h+t,d),col);
    function sign(u,h,d,w,t,text,bg,fg,sub) {
        const [x,y,z]=at(u,h,d);
        return {x,y,z,yaw,w,h:t,text,bg,fg,sub,border:false,font:q=>'600 '+q+'px Arial, sans-serif'};
    }
    band(width/2,6.98,width,.21,.085,'#9d9d96');
    band(width/2,-.59,width,1.03,.055,'#928d83');
    return {width,band,pane,sign};
}

function returns({width,band,pane},isHospital) {
    if (width<5.1) return;
    const n=Math.floor((width-1.5)/3.6), pitch=(width-1.5)/n;
    for (let i=0;i<n;i++) {
        const u=.75+pitch*(i+.5), w=Math.min(pitch*.72,2.65);
        for (const y of [1.04,4.18]) {
            pane(u,y,w,1.59,.04,glass);
            pane(u,y,.09,1.59,.066,isHospital?reveal:sill);
            pane(u,y+1.21,w,.07,.066,isHospital?reveal:sill);
            band(u,y-.11,w+.12,.1,.12,sill);
        }
    }
}

function pavilion({width,band,pane,sign},signs) {
    const red='#a95645', white='#e2e0d8';
    const n=20, pitch=(width-2.4)/n;
    band(width/2,3.13,width,.56,.24,white);
    band(width/2,3.7,width,.10,.32,sill);
    for (let i=0;i<n;i++) {
        const u=1.2+pitch*(i+.5);
        pane(u,3.84,pitch,1.63,.025,red);
        pane(u,5.72,pitch-.25,.42,.038,red);
        pane(u,3.84,pitch*.67,1.63,.06,white);
        pane(u,3.97,i%4===1?.83:1.45,1.39,.095,i%3===0?'#647782':'#455867');
        pane(u,3.97,.065,1.39,.124,white);
        if (i===9 || i===10) continue;
        pane(u,1.03,pitch*.75,1.69,.04,glass);
        pane(u,2.31,pitch*.75,.07,.075,white);
        pane(u,1.03,.085,1.69,.075,white);
        band(u,.93,pitch*.75+.12,.10,.13,sill);
    }
    const mid=width/2;
    band(mid,2.82,7.7,.24,.88,'#b6b5b0');
    pane(mid,.1,5.55,2.68,.072,'#663d36');
    for (let i=-2;i<=2;i++) {
        pane(mid+i*1.09,.25,.97,1.81,.108,glass);
        pane(mid+i*1.09,2.19,.97,.47,.108,'#62747d');
    }
    signs.push(sign(mid,6.55,.085,19.6,.74,'FACULTATEA DE MEDICINĂ VETERINARĂ','#d9d9d3','#625c53'));
}

function emergency({width,band,pane,sign},signs,paint) {
    // The public guide shows the west entrance on the left, followed by
    // recessed vertical openings under one continuous strip of glass.
    const ink='#3e3832', centre=width*.56;
    const span=width-2.5;
    pane(width/2,4.21,span,1.94,.05,glass);
    for (let i=0;i<=24;i++) {
        const u=1.25+i*span/24;
        pane(u,4.21,.105,1.94,.087,ink);
        if (i<24 && i%4===0) pane(u+span/48,4.21,span/24-.15,1.93,.068,'#516570');
    }
    band(width/2,4.09,span+.15,.11,.13,ink);
    band(width/2,3.23,width,.85,.37,paint);
    pane(4.35,.22,6.3,2.96,.04,reveal);
    for (let i=0;i<5;i++) pane(1.88+i*1.23,.34,1.10,2.33,.09,glass);
    band(4.32,3.07,7.35,.14,.79,'#bfac8a');
    const step=(width-9.7)/14;
    for (let i=0;i<14;i++) {
        const u=8.28+step*(i+.5);
        pane(u,1.01,step*.69,2.17,.06,ink);
        pane(u,1.13,step*.56,1.96,.095,glass);
        band(u-step*.44,.89,step*.27,2.34,.28,paint);
        band(u,.93,step*.66,.08,.16,sill);
    }
    signs.push(sign(centre,3.66,.41,13.1,.82,'SPITALUL UNIVERSITAR DE URGENȚĂ','#f1ecdf','#1f4168','Prof. univ. dr. Alin Bîrțoiu'));
}
