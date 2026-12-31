// Seattle Center Armory, 305 Harrison. See research/seattle-armory.md.
// Retain the source volume as a solid backing, including the deep foundation
// on the north slope. Only the facade and the street windows are authored.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, inPoly, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { shopPane, shopPaneMaterial, shopSlot } from '../shop-pane.js';
import { spotWallColour } from '../wall-review.js';

const id = 'w231764919';
const ring = [
    [-82.2,-68.6], [-79.3,-68.5], [-79.2,-70.2], [-70.7,-70.5], [-70.5,-69.7], [-67.7,-69.8],
    [-67.7,-58.4], [-70.1,-58.5], [-74.1,-58.5], [-78.6,-58.5], [-78.6,-57], [-93.5,-57],
    [-99.8,-57.1], [-99.8,-58.4], [-107.9,-58.4], [-115.2,-58.5], [-118.5,-58.5], [-122,-58.5],
    [-137.1,-58.5], [-137.1,-57], [-143.4,-57], [-157.4,-57], [-157.5,-64.6], [-157.5,-68.3],
    [-157.1,-68.6], [-153.9,-68.6], [-153.9,-73], [-153.9,-77.4], [-153.9,-81.7], [-153.8,-92.3],
    [-153.8,-102.4], [-153.7,-112], [-153.7,-114.2], [-153.8,-118.8], [-153.7,-121.3], [-153.7,-131.4],
    [-153.7,-137.6], [-155.3,-137.6], [-155.2,-159.9], [-125.7,-159.8], [-125.7,-161.5], [-117.8,-161.4],
    [-112.7,-161.4], [-109.7,-161.4], [-109.7,-159.6], [-79.7,-159.5], [-79.7,-148], [-79.7,-145],
    [-79.8,-136.6], [-82,-136.6], [-82.1,-116.9], [-82,-113.9], [-82,-111.5], [-82,-108.6],
    [-82,-106.6], [-82.2,-82.4], [-82.2,-79.1], [-82.2,-74.4], [-82.2,-72.9], [-82.2,-70.7],
];
const steel = '#303738', bronze = '#aa905f', metal = '#cccac1', coping = '#5e605d';
const panes = ['#4d636b','#597580','#495c66','#415861','#5d757d','#465e65'];
const signs = ['SEATTLE CENTER ARMORY','ARMORY','FOOD & EVENT HALL','SEATTLE CENTER','BLUE WATER TACO GRILL'];

export function armorySource(data) {
    if (data.id !== 'seattle-center') return;
    const b = data.buildings.find(b=>b.id===id);
    if (b?.name !== 'Seattle Center Armory' || b.addr !== '305 Harrison Street' ||
        b.k !== 'retail' || b.lv !== 4 || b.h !== 14.2 || b.shop || b.amenity ||
        b.hasParts || b.part || b.holes?.length || b.minH || b.minLv || b.roof || b.roofTags ||
        b.estimatedRoof || JSON.stringify(b.poly) !== JSON.stringify(ring)) return;
    return b;
}

function materials() {
    const brick = canvas(512,512), pen = brick.getContext('2d'), random = rng(305);
    pen.fillStyle='#b89f89';
    pen.fillRect(0,0,512,512);
    const colours = ['#834e42','#855143','#86493b','#80483b','#734337','#8e5140','#7a483b'];
    for (let j=0;j<32;j++) for (let i=0;i<8;i++) {
        const x=64*i+(j%2)*32;
        pen.fillStyle=colours[Math.floor(random()*colours.length)];
        pen.fillRect(x,j*16,62.5,14.8);
        if (x>448) pen.fillRect(x-512,j*16,62.5,14.8);
    }
    const sheet = canvas(1024,512), g = sheet.getContext('2d');
    g.fillStyle='#ffffff';
    g.textAlign='center';
    for (const [i,text] of signs.entries()) {
        g.font=i===1?'bold 105px Arial,sans-serif':'bold 87px Arial,sans-serif';
        g.fillText(text,512,i*102+83,i===1?500:1008);
    }
    const glass = new MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.12,emissive:'#e3b97f'});
    glass.userData.dayGlow = glass.emissiveIntensity = 0;
    glass.userData.nightGlow = .22;
    return { glass, 'pp-shop':shopPaneMaterial(),
        brick:new MeshStandardMaterial({map:canvasTexture(brick,{repeat:true}),roughness:.83}),
        letters:new MeshStandardMaterial({map:canvasTexture(sheet),alphaTest:.33,vertexColors:true}) };
}

function at(f,x,y,d) {
    const [X,Z] = f.point(x,d);
    return [X,f.base+y,Z];
}
function grade(f,x) {
    return f.ctx.ground.heightAt(...f.point(x,.28))-f.base;
}
function label(f,i,x,y,w,h,d,c=steel,vertical=false) {
    const u=i===1 ? .25 : 0, v=1-(i*102+99)/512, t=1-i*102/512;
    const points=[at(f,x-w/2,y,d),at(f,x+w/2,y,d),at(f,x+w/2,y+h,d),at(f,x-w/2,y+h,d)];
    if (vertical) points.unshift(points.pop());
    f.batch.quad(...points,c,'letters',[u,v,1-u,v,1-u,t,u,t]);
}
// Vary the top course on the two rakes. Keep courses level all the way
// across the joint below each of the south steel windows.
function bricks(f,a,b,y,l,r=l) {
    const d=.163;
    f.batch.quad(at(f,a,y,d),at(f,b,y,d),at(f,b,r,d),at(f,a,l,d),'#ffffff','brick',
        [a/2.44,y/2.44,b/2.44,y/2.44,b/2.44,r/2.44,a/2.44,l/2.44]);
}

function sash(f,x,y,w,h,cols,rows,d=.19) {
    f.box(x,y,w,h,d,d-.119,steel);
    const span = (w-.132)/cols;
    for (let i=0;i<cols;i++) {
        const mid=x-w/2+.066+(i+.5)*span;
        f.panel(mid,y+.068,span-.033,h-.135,d+.023,panes[(Math.floor(x*3+y+30)+i*5)%panes.length],'glass');
    }
    for (let i=1;i<rows;i++) f.panel(x,y+h*i/rows,w-.08,.036,d+.047,steel);
    f.box(x,y-.068,w+.13,.087,d+.104,.176,metal);
}
function doors(f,x,y,w,h,leaves,c) {
    f.box(x,y-.05,w,h+.05,.201,.092,steel);
    const unit=(w-.12)/leaves;
    for (let i=0;i<leaves;i++) {
        const s=x+(i-(leaves-1)/2)*unit;
        f.panel(s,y+.05,unit-.02,h-.12,.232,c);
        f.panel(s,y+.21,unit-.133,1.922,.265,i%2?'#314045':'#384747','glass');
        f.panel(s,y+2.218,unit-.133,h-2.36,.265,'#25343b','glass');
        const u=s+(i%2?-1:1)*(unit/2-.15);
        f.box(u,y+.804,.036,.546,.339,.035,metal);
        for (const a of [.834,1.29]) f.box(u,y+a,.038,.035,.33,.114,metal);
    }
}
function pier(f,x,y,h,r) {
    const [X,Z]=f.point(x,.078);
    f.batch.cyl(X,f.base+y,Z,r,h,f.wall,'paint',28);
    for (let j=0;j<3;j++) {
        const level=f.base+y+h-.27-.47*j;
        f.batch.cyl(X,level,Z,r+.023,.075,'#999b96','paint',28);
        f.batch.cyl(X,level+.075,Z,r+.046,.066,f.wall,'paint',28);
    }
}

function banner(f,x,i) {
    const y=4.69,h=6.18;
    for (const a of [y+.14,y+h-.15]) f.box(x,a,.073,.105,1.19,1.075,steel);
    f.box(x,y,.167,h,1.311,.91,f.wall);
    for (const sign of [-1,1]) {
        const a=f.point(x,.856+sign*.455), b=f.point(x,.856-sign*.455);
        const side={...streetWall(f.batch,a,b,f.base),batch:f.batch};
        label(side,i,.455,y+(i===1?2.65:.94),.743,i===1?3.46:5.17,.099,steel,true);
        // Roundel at the foot of each projecting blade.
        for (const [r,d,c] of [[.31,.104,steel],[.169,.116,metal]]) {
            f.batch.rod(at(side,.455,y+.47,d-.02),at(side,.455,y+.47,d),r,c,'paint',18);
        }
    }
}

// Each end of the south court has a food tenant near the outside doors.
// Sample the actual window against the in-building POIs just as the stock
// wall does. Other food counters are inside the hall, away from the glass.
function southCourt(f,tenants) {
    const m=f.span/2;
    for (const sign of [-1,1]) {
        const x=m+(sign<0?-15.17:16.51), y=grade(f,x), w=sign<0?2.17:3.21;
        const [X,Z]=f.point(x,.221), slot=shopSlot(tenants,X,Z);
        f.box(x,y-.067,w+.174,2.082-y,.193,.082,bronze);
        if (slot===6) {
            shopPane(f.ctx,f.batch,X,f.base+y+.154,Z,f.yaw,w,2.015-y-.154,slot);
            f.ctx.extras.shopBays.at(-1).fixedLayout=true;
            if (sign<0 && tenants.some(p=>p.id==='n3725336125' && shopSlot([p],X,Z)===6)) {
                f.box(1.242,1.037,2.105,.864,.264,.134,'#236464');
                label(f,4,1.242,1.231,2.046,.445,.283,'#ffffff');
            }
        } else sash(f,x,y+.128,w,1.887-y,2,2,.212);
        for (const off of [sign<0?12.75:13.145,8.69]) {
            const u=m+sign*off, sill=grade(f,u);
            doors(f,u,sill,off>12?2.365:4.51,2.015-sill,off>12?2:4,bronze);
        }
        const px=m+sign*3.685;
        pier(f,px,grade(f,px)-.237,2.362-grade(f,px),1.351);
    }
    const bottom=grade(f,m);
    doors(f,m,bottom,4.81,2.112-bottom,4,metal);
    f.box(m,2.109,9.936,.483,1.495,1.407,f.wall);
    label(f,0,m,2.108,6.421,.483,1.514);
    for (const x of [-1.84,-.62,.62,1.84]) {
        f.batch.cyl(...at(f,m+x,2.081,.965),.133,.037,steel,'paint',12);
        f.batch.cyl(...at(f,m+x,2.068,.965),.102,.021,'#ecd8ad','paint',12);
    }
}

function south(f,tenants) {
    const m=f.span/2;
    southCourt(f,tenants);
    bricks(f,0,f.span,2.604,4.176);
    // The sloping trim fits below the unchanged roof edge of the OSM solid.
    for (const s of [-1,1]) {
        const end=m+s*m, inner=m+s*8.586;
        if (s<0) bricks(f,end,inner,4.176,10.68,11.965);
        else bricks(f,inner,end,4.176,11.965,10.68);
        const a=at(f,end,11.325,.231),b=at(f,m,14.094,.231);
        f.batch.rod(a,b,.085,coping,'paint',8);
        for (let j=0;j<4;j++) f.box(m+s*12.76,4.164+j*1.72,8.846,.144,.323,.214,f.wall);
        banner(f,m+s*3.079,s<0?1:2);
    }
    // Tall steel lights in three banks, with the fifth tier cut down on
    // the outer two. Projecting white bars run across glass and brick.
    for (const s of [-1,0,1]) {
        const x=m+s*6.384;
        for (let j=0;j<5;j++) {
            const y=4.202+j*1.72;
            sash(f,x,y,4.422,j===4 && s ? .818 : 1.628,9,j===4 && s?2:4,.236);
            if (j || !s) f.box(x,y-.079,4.87,.136,.383,.247,f.wall);
        }
    }
}

function north(f) {
    const m=f.span/2, y=grade(f,m)+.836;
    bricks(f,.19,f.span-.19,y+7.531,12.691);
    bricks(f,m-3.821,m+3.821,y+3.526,y+7.531);
    f.box(m,1.589,6.605,12.445,.195,.091,f.wall);
    f.box(m,1.633,1.472,10.118,.348,.17,f.wall);
    f.box(m,11.731,1.497,.113,.377,.204,coping);
    for (const s of [-1,1]) {
        f.box(m+s*5.722,12.663,4.412,.174,.301,.18,coping);
        for (const a of [2.26,6.588]) sash(f,m+s*1.705,a,1.688,2.194,5,6,.257);
        f.box(m+s*1.656,9.624,2.603,1.517,.336,.264,f.wall);
        f.box(m+s*1.656,11.141,2.603,.118,.351,.209,steel);
        const x=m+s*4.673;
        pier(f,x,y-.913,4.436,1.878);
        // The Art Moderne eagles face the doorway. Their folded feathers
        // step outwards from a bend above the head, then back to the pier.
        for (let k=0;k<4;k++) {
            const d=1.467-.158*k;
            const a=at(f,x-s*(1.132-.29*k),y+3.624,d);
            const b=at(f,x-s*(1.811-.287*k),y+5.016,d);
            const c=at(f,x+s*(.047+.214*k),y+8.161-.351*k,d);
            f.batch.rod(a,b,.219,f.wall,'paint',6);
            f.batch.rod(b,c,.219,f.wall,'paint',6);
        }
        f.box(x-s*1.421,y+3.498,.814,1.289,1.846,1.258,f.wall);
        f.box(x-s*1.835,y+4.541,.676,.391,1.892,.776,metal);
        const rail=m+s*1.872;
        for (const [v,d] of [[0,.368],[.704,1.722]]) {
            f.batch.rod(at(f,rail,y-v,d),at(f,rail,y+.864-v,d),.032,metal,'paint',6);
        }
        f.batch.rod(at(f,rail,y+.864,.368),at(f,rail,y+.16,1.722),.033,metal,'paint',6);
    }
    doors(f,m,y,5.026,3.407,4,metal);
    f.box(m,y+3.376,6.563,.311,.904,.809,f.wall);
    label(f,1,m,y+4.134,3.648,.743,.186,'#f2efe8');
    for (let k=0;k<5;k++) f.box(m,y-(k+1)*.17,6.054,.178,.589+k*.313,.588+k*.313,'#a09c91');
}

// Each horizontal brick band wraps the end of a tower. The vertical
// stairwell lights interrupt both stripes on the west return.
const rows = [5.011,10.019];
function tower(f,street) {
    const m=f.span/2;
    for (const y of rows) {
        bricks(f,0,f.span,y,y+1.725);
        if (street) for(let j=0;j<3;j++) sash(f,m+3*(j-1),y+.061,2.657,1.61,4,3);
    }
    if (street) {
        for (let j=0;j<3;j++) sash(f,m+3*(j-1),.816,2.657,1.902,4,3);
        return;
    }
    f.box(m,2.309,5.913,11.591,.205,.153,f.wall);
    for (const s of [-1,1]) for (const y of [2.507,6.419,10.377]) {
        sash(f,m+s*2.017,y,1.426,2.343,3,5,.236);
    }
    for (const s of [-1,0,1]) f.box(m+s*.315,2.309,.226,11.771,.421,.258,f.wall);
}

function westEntry(f) {
    const x=f.span-8.768, y=grade(f,x), h=3.18;
    doors(f,x,y,8.226,h,8,steel);
    f.box(x,y+h,9.357,.285,1.945,1.857,steel);
    for (const a of [-4,0,4]) f.batch.rod(at(f,x+a,y+3.401,1.808),
        at(f,x+a,y+6.828,.164),.037,steel,'paint',6);
    label(f,3,x,y+4.963,2.098,.253,.218);
    label(f,1,x,y+4.177,3.187,.842,.218);
    label(f,2,x,y+3.886,2.348,.291,.218);
}
function side(f,west) {
    const unit=f.span/13;
    for(let i=0;i<13;i++) {
        const x=(i+.5)*unit;
        for (const y of rows) sash(f,x,y,unit-1.023,1.726,6,3);
        if (west && i>=10 && i<12) continue;
        if (!west && (i===1 || i===7)) {
            const y=grade(f,x);
            doors(f,x,y,4.102,3.391,4,steel);
            f.box(x,y+3.391,4.556,.217,1.011,.873,coping);
        } else if (i%3!==0) sash(f,x,.353,unit-1.217,2.297,6,4);
    }
    if(west) westEntry(f);
}
function northWing(f) {
    const count=Math.round(f.span/4.23), unit=f.span/count;
    for (const y of rows) bricks(f,0,f.span,y,y+1.746);
    for (let j=0;j<count;j++) {
        const x=(j+.5)*unit;
        for (const y of rows) sash(f,x,y+.018,2.892,1.692,5,3);
        for (const y of [-4.885,-.601]) sash(f,x,y,2.064,2.471,4,5);
    }
}

export function buildArmory(ctx,b) {
    if (!b) return;
    const source=ctx.extras.buildings?.sourceMembers.find(v=>v.source===id);
    if (!source || source.residual || source.holes?.length ||
        JSON.stringify(source.footprint)!==JSON.stringify(ring)) return;
    const wall=spotWallColour(b), batch=new GeoBatch(), base=source.top-b.h;
    // Merge the almost collinear OSM segments along each long wall. The
    // deviation is under 11 cm and the cladding returns into the solid.
    const edge=(a,z)=>({...streetWall(batch,b.poly[z],b.poly[a],base,true),ctx,batch,wall});
    const ends=[0,1,2,3,4,5,6,9,10,12,13,18,19,21,23,24,25,36,37,38,39,40,43,44,45,48,49,0];
    const faces=new Map();
    for (let i=0;i<ends.length-1;i++) {
        const f=edge(ends[i],ends[i+1]), m=f.span/2, bottom=source.minHeight-base;
        faces.set(ends[i],f);
        f.box(m,bottom,f.span,b.h-bottom,.134,.255,wall);
        f.box(m,b.h-.145,f.span,.145,.186,.247,coping);
    }
    south(faces.get(13),ctx.data.pois.filter(p=>inPoly(p.x,p.z,b.poly)));
    north(faces.get(40));
    for (const i of [10,19]) tower(faces.get(i),true);
    for (const i of [5,21]) tower(faces.get(i),false);
    for (const i of [0,23,24]) {
        const f=faces.get(i);
        for (const y of rows) bricks(f,0,f.span,y,y+1.725);
    }
    for (const i of [6,37,38,44,45]) northWing(faces.get(i));
    side(faces.get(25),true);
    side(faces.get(49),false);
    ctx.add(batch.build('seattle-center-armory',{castShadow:false,matOverrides:materials()}));
}
