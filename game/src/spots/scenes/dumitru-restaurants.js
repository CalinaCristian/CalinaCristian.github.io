// Sfântul Dumitru 3. See research/dumitru-restaurants.md for the different
// heights, tenant history and the distinction between the two street fronts.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { shopPane, shopPaneMaterial, shopSlot } from '../shop-pane.js';
import { plaster, poianaFinish, windowBay } from './poiana-finish.js';

const house='w657436879', tall='w1476179701', low='w1476179708', corner='w1476179712';
const ids=[house,tall,low,corner];
const offWhite='#f2eee6', iron='#232528', stone='#c4bfb5', lead='#585959';
const grill='n10775253395', district='n6638244685';

// The unmeasured parts cover the outline. Its short core closes the tiny
// sliver left by rounding the intermediate point of the western frontage.
// Only the actual parts determine the skyline and carry the detailed fronts.
const shapes=[
    [[-15.8,57.5],[-21,59.9],[-25.8,57.9],[-26.4,59.4],[-33.2,56.2],[-25.1,38.3],[-10.6,45],[-11.6,34.3],[-3.9,32.9],[3.9,31.3],[6,39.6],[6.7,42.6],[2.9,43.7],[4.2,48.5]],
    [[-15.8,57.5],[-10.4,47.3],[-1.2,43.5],[-3.9,32.9],[3.9,31.3],[6,39.6],[6.7,42.6],[2.9,43.7],[4.2,48.5]],
    [[-3.9,32.9],[-10.7,34.1],[-11.6,34.3],[-10.6,45],[-10.4,47.3],[-1.2,43.5]],
    [[-25.8,57.9],[-26.4,59.4],[-33.2,56.2],[-25.1,38.3],[-10.6,45],[-10.4,47.3],[-15.8,57.5],[-21,59.9]],
];

export function prepareDumitruRestaurants(ctx) {
    if(ctx.data.id!=='buc-old-town')return;
    const rows=ids.map(id=>ctx.data.buildings.find(b=>b.id===id));
    if(rows.some((b,i)=>!b || ctx.skipBuildings.has(b.id) || (i ? !b.part || b.k!=='part' : b.k!=='yes' || !b.hasParts || b.part) ||
        b.h!=null || b.lv!=null || b.minH!=null || b.minLv!=null || b.roof || b.roofTags || b.roofH!=null ||
        b.estimatedHeight!=null || b.estimatedLevels!=null || b.estimatedRoof || b.c || b.mat || b.holes?.length ||
        b.poly?.length!==shapes[i].length || shapes[i].some(([x,z],j)=>x!==b.poly[j][0] || z!==b.poly[j][1])))return;
    const tenants=[grill,district].map(id=>ctx.data.pois.find(p=>p.id===id));
    if(tenants.some(p=>p?.amenity!=='restaurant' || !p.name))return;
    const heights=[6.9,10.6,7,11];
    // Unchanged buildings can be shared with the next entry into the spot.
    // Keep the adaptation in the current scene's building array.
    const replacements=new Map();
    for(const [i,src] of rows.entries()){
        const b={...src,estimatedHeight:heights[i],estimatedRoof:i===3?'hipped':'flat'};
        if(i)b.reviewedFloors=i===1?3:2;
        rows[i]=b;
        replacements.set(src,b);
    }
    ctx.data.buildings=ctx.data.buildings.map(b=>replacements.get(b)??b);
    const gate=ctx.data.ways.find(w=>w.id==='w657436898' && w.k==='wall' && w.height==null &&
        w.min_height==null && w.pts?.length===2 && w.pts[0][0]===-11.6 && w.pts[0][1]===34.3 &&
        w.pts[1][0]===-21.1 && w.pts[1][1]===36);
    return {ids,gate,finish(signs) {
        const batch=new GeoBatch();
        function wall(idx,i,j) {
            const b=rows[idx], r=sourceRecord(b,0,ctx.ground);
            return Object.assign(streetWall(batch,b.poly[i],b.poly[j],r.datum,true),{
                batch,ctx,signs,colour:spotWallColour(b) || '#d9d7cd',bottom:r.bottom-r.datum,top:r.profile.eavesM,
            });
        }
        jeonjuu(wall(1,4,3),wall(2,0,2),tenants[0]);
        districtFronts(wall(3,4,3),wall(3,3,2),tenants[1],gate);
        if(gate)ironGate(ctx,batch,signs,gate,tenants[1]);
        const group=batch.build('dumitru-restaurant',{castShadow:false,matOverrides:{
            finish:ctx.scene.getObjectByName('elisabeta-south:finish')?.material ?? poianaFinish('dumitru-plaster'),
            'pp-shop':shopPaneMaterial(),
        }});
        group.userData.sourceIds=ids;
        group.userData.noFloor=true;
        ctx.add(group);
        const eye=new Vector3();
        ctx.onUpdate((dt,s)=>{
            s.camera.getWorldPosition(eye);
            group.visible=(eye.x+12)**2+(eye.z-40)**2 < 154**2;
        });
    }};
}

// The shop name stays attached to the mapped tenant even if the data changes.
function sign(f,p,x,y,w,h,d) {
    const [X,Z]=f.point(x,d);
    (f.ctx.extras.fittedShopIds ??= new Set()).add(p.id);
    const i=f.signs.findIndex(s=>s.source===p.id);
    if(i!==-1)f.signs.splice(i,1);
    f.signs.unshift({source:p.id,text:p.name,x:X,z:Z,y:f.base+y,w,h,yaw:f.yaw,bg:iron,fg:offWhite,border:false});
}

function opening(f,p,x,y,w,h,panes) {
    const [a,b]=f.point(x,.158);
    shopPane(f.ctx,f.batch,a,f.base+y,b,f.yaw,w,h,shopSlot([p],p.x,p.z));
    // Split the frame outside the pane so the camera still sees into the room.
    for(let i=0;i<=panes;i++)f.box(x+w*(i/panes-.5),y,.048,h,.228,.096,iron);
    for(const t of [.2,.45,.7,.83])f.panel(x,y+h*t,w,.033,.213,iron);
    f.box(x,y-.07,w+.1,.076,.26,.169,lead);
}

function courses(f,y) {
    const c=f.span/2;
    f.box(c,f.bottom,f.span,y-f.bottom,.071,.121,f.colour);
    plaster(f,c,f.bottom,f.span,y-f.bottom,.085);
    f.box(c,y-.34,f.span,.21,.184,.168,offWhite);
    f.box(c,y-.13,f.span,.096,.254,.242,stone);
    f.box(c,y-.034,f.span,.06,.254,.249,lead);
}

function lights(f,x,y,width,h,ratios,seed) {
    const k=width/ratios.reduce((n,v)=>n+v,0);
    let a=x-width/2;
    for(const [i,r] of ratios.entries()) {
        const w=r*k;
        windowBay(f,a+w/2,y,w-.185,h,.099,w>1.26?2:1,seed+i,iron);
        f.panel(a+w/2,y+h*.71,w-.17,.07,.165,y>7?stone:iron);
        f.box(a,y-.04,.207,h+.09,.202,.136,offWhite);
        a+=w;
    }
    f.box(a,y-.04,.163,h+.09,.202,.136,offWhite);
    f.box(x,y+h+.04,width+.37,.162,.236,.181,stone);
    f.box(x,y+h+.202,width+.51,.082,.288,.231,offWhite);
}

function jeonjuu(e,w,p) {
    for(const f of [e,w]) {
        const c=f.span/2;
        courses(f,f.top);
        f.box(c,f.bottom,f.span,2.9-f.bottom,.116,.102,iron);
        f.box(c,2.67,f.span,.246,.256,.214,'#353638');
        f.panel(c,3.27,f.span,.505,.116,'#898581');
        f.box(c,3.21,f.span,.08,.214,.172,stone);
        for(const x of (f===e?[1.28,3.01,4.74,6.47]:[.43,1.52,3.33,4.42,5.72,7.14])) {
            f.box(x,3.27,.184,.551,.187,.098,offWhite);
        }
        f.box(c,3.806,f.span,.083,.243,.164,offWhite);
    }
    lights(e,3.875,3.9,5.19,2.04,[1,1,1],0);
    lights(e,3.875,7.37,4.75,2.02,[1,1,1],1);
    lights(w,2.425,3.9,3.99,2.04,[.6,1,.6],3);
    lights(w,6.43,3.9,1.42,2.04,[1],0);
    opening(e,p,3.42,.094,4.29,2.37,7);
    opening(w,p,1.91,.102,3.53,2.35,6);
    opening(w,p,5.9,.108,2.15,2.34,4);
    for(const [f,x,width] of [[e,6.758,2.276],[w,4.26,.954]]) {
        f.box(x,.015,width,2.63,.181,.093,iron);
        for(let i=0;i<17;i++)f.panel(x,.19+i*.143,width,.013,.193,lead);
    }
    sign(e,p,6.76,2.09,2.21,.56,.223);
    e.panel(7.76,1.9,.124,.386,.232,'#c42f26');
    for(let j=0;j<2;j++)e.box(2+j*.19,.9,.038,.39,.299,.098,stone);
}

function districtFronts(front,west,p,gate) {
    for(const f of [front,west]) {
        const c=f.span/2;
        courses(f,f.top);
        f.box(c,3.64,f.span,.114,.194,.137,stone);
        f.box(c,4.16,f.span,.061,.232,.172,offWhite);
    }
    lights(front,3.36,4.23,4.38,2.08,[.7,1,.7],2);
    lights(front,10.9,4.23,3.7,2.08,[.7,1,.7],0);
    front.box(10.9,front.bottom,6.7,3.57-front.bottom,.114,.093,iron);
    for(const x of [9.32,12.48])opening(front,p,x,.128,3.05,2.97,4);
    if(!gate)sign(front,p,10.9,3.29,2.33,.4,.238);
    const c=west.span/2;
    for(let i=-3;i<=3;i++){
        const x=c+2.69*i;
        lights(west,x,4.23,1.87,2.21,[1],i+6);
        windowBay(west,x,1.08,1.04,1.83,.111,2,i+4,iron);
    }
    west.box(c,3.78,7.85,.37,1.04,1,offWhite);
    west.box(c,4.82,7.85,.076,1.03,.075,iron);
    for(let i=-13;i<=13;i++)west.panel(c+i*.292,4.15,.037,.67,1,iron);
    for(const x of [c-3.8,c+3.8]) {
        west.box(x,3.39,.35,.39,.842,.806,stone);
        west.box(x,4.14,.071,.715,1.024,.074,iron);
    }
    for(let i=-3;i<=3;i++){
        const x=c+i*2.69;
        west.box(x,.989,1.27,.133,.276,.209,lead);
        west.box(x,1.11,1.22,.076,.259,.147,'#415435');
    }
    for(const x of [c-5.85,c+5.85]) {
        west.box(x,2.9,7.21,.201,.512,.482,iron);
        west.box(x,3.099,7.21,.077,.527,.483,lead);
    }
}

// w657436898 runs through the dark gate and the front of the glazed
// terrace. Keep the original collision line and the full mapped length.
function ironGate(ctx,batch,signs,gate,p) {
    const [[ax,az],[bx,bz]]=gate.pts;
    const ya=ctx.ground.heightAt(ax,az), yb=ctx.ground.heightAt(bx,bz);
    // Continue the footway to the low wing instead of grass behind the bars.
    ctx.painter.poly([[ax,az],[bx,bz],[-25.1,38.3],[-10.6,45]],'#88827b','slab');
    const f=Object.assign(streetWall(batch,...gate.pts,Math.min(ya,yb)),{ctx,batch,signs});
    const x=(ax+bx)/2,z=(az+bz)/2;
    ctx.collider({wall:true,ax,az,bx,bz,y0a:ya-1,y0b:yb-1,y1a:ya+3.15,y1b:yb+3.15,x,z,r:f.span/2+.5});
    f.box(1.78,-.2,3.56,.38,.115,.246,lead);
    f.box(2.96,.17,1.19,.32,.124,.266,stone);
    for(const u of [.08,1.224,2.37,3.55])f.box(u,.1,.128,3.19,.087,.135,iron);
    for(const y of [.46,.74,1.82,2.58,2.77,3.17])f.box(1.78,y,3.56,.078,.063,.099,iron);
    for(let i=0;i<3;i++)for(let j=1;j<=9;j++){
        const u=.08+i*1.157+j*.116;
        f.box(u,.19,.031,2.76,.038,.047,iron);
        f.box(u,2.81,.06,.089,.051,.071,lead);
    }
    const width=f.span-3.62, c=f.span-width/2;
    f.box(c,-.35,width,.61,.097,.314,lead);
    f.box(c,2.61,width,.34,.137,.253,iron);
    for(const u of [c-width*.25,c+width*.25])opening(f,p,u,.264,width/2-.104,2.35,3);
    for(const u of [3.67,c,f.span-.06])f.box(u,.152,.093,2.644,.184,.226,iron);
    f.box(c,2.783,width+.09,.174,.458,.568,iron);
    // The canvas falls from the back beam to the edge of the terrace.
    const pt=(u,y,d)=>{const [a,b]=f.point(u,d);return [a,f.base+y,b];};
    f.quad(pt(3.58,2.95,.44),pt(f.span,2.95,.44),pt(f.span,3.39,-2.2),pt(3.58,3.39,-2.2),'#34373c');
    f.box(c,2.921,width,.054,.471,.512,lead);
    sign(f,p,c,2.766,1.89,.295,.473);
}
