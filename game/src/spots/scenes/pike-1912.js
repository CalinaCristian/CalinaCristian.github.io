// Original Starbucks at 1912 Pike Place. Source registration, photo dates and
// measured-vs-estimated dimensions in game/research/pike-1912.md.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, inPoly } from '../kit.js';

const frame = '#203b34', edge = '#315345', pine = '#0c231e', brass = '#bc9452';
const half = 3.18, head = 3.12, depth = 9.6;
const reserve = 8.12;

// Project the tenant onto the first street edge of w367894553. +u points
// north-west in buildFacades. The shop's local +X points the opposite way.
export function coffeePlan(data) {
    const host = data.buildings.find(b => b.id === 'w367894553');
    if (data.id !== 'pike-place' || host?.k !== 'retail' || host.poly.length !== 8) return null;
    const pin = data.pois?.find(p => p.id === 'n2397461017');
    const [a,b] = host.poly, len = Math.hypot(b[0]-a[0], b[1]-a[1]);
    if (pin?.name !== 'Starbucks' || !inPoly(pin.x, pin.z, host.poly) || Math.abs(len - 19.49) > .1) return null;
    const fx = (b[1]-a[1])/len, fz = (a[0]-b[0])/len;
    const u = -(pin.x-a[0])*fz + (pin.z-a[1])*fx;
    const x = a[0] - fz*u, z = a[1] + fx*u;
    if (u < half || u + half > reserve || fx > -.6 || fz < .7) return null;
    for (const dir of [-1, 1]) if (!inPoly(x + dir*half*fz - depth*fx, z - dir*half*fx - depth*fz, host.poly)) return null;
    return { x, z, u, fx, fz, yaw: Math.atan2(fx,fz), reserve };
}

// The sampled hill gains nearly two metres behind the glazing. Cut the
// terrain under this solid building only. Stop at the inner face of the
// sidewalk and allow a terrain cell of clearance past the back display.
export function gradeCoffeeShop(ctx) {
    const p = coffeePlan(ctx.data);
    if (!p) return;
    const host = ctx.data.buildings.find(b => b.id === 'w367894553');
    const h0 = ctx.ground.heightAt(p.x + p.fx*.45, p.z + p.fz*.45);
    ctx.ground.mod((x,z,h) => {
        const dx = x-p.x, dz = z-p.z;
        if (Math.abs(dx)>15 || Math.abs(dz)>15) return h;
        const d = -dx*p.fx-dz*p.fz, across = dx*p.fz-dz*p.fx;
        if (d<.05 || d>depth+2.5 || Math.abs(across)>half+2 || !inPoly(x,z,host.poly)) return h;
        return Math.min(h,h0-.07);
    });
}

// Leave a physical opening in the facade. The old generic shop, solid wall,
// canopy and cafe furniture must not be present behind the new displays.
export function cutCoffeeFront(b, f, plan, bottom, top, floor, wall, key) {
    const point = (u, y) => [f.A[0] + u * f.ux, y, f.A[1] + u * f.uz];
    const piece = (l, r, lo, hi) => {
        if (lo >= hi) return;
        b.quad(point(r,lo), point(l,lo), point(l,hi), point(r,hi), wall, key,
            [r,lo,l,lo,l,hi,r,hi].map(v => v / 2.15));
    };
    const left = plan.u - half, right = plan.u + half;
    piece(0, left, bottom, top);
    piece(right, f.L, bottom, top);
    piece(left, right, bottom, floor);
    piece(left, right, floor + head, top);
}

// Only lettering and the simplified round badge use the atlas. The display,
// including the room behind the door, is all geometry.
function lettering() {
    const c = canvas(1024, 512), g = c.getContext('2d');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const type = (text, x, y, font, colour, width) => {
        g.font = font; g.fillStyle = colour; g.fillText(text, x, y, width);
    };
    for (const [i, ch] of [...'STARBUCKS'].entries())
        type(ch, (i + .5) * 1024 / 9, 69, 'bold 112px Impact, Arial Black, sans-serif', '#fff1d2', 75);
    for (const [i, ch] of [...'1912'].entries())
        type(ch, (i + .5) * 128, 200, 'bold 112px Georgia, serif', '#f7dc9a', 89);
    type('CAPPUCCINO   ·   CAFFÈ', 256, 311, 'italic bold 40px Georgia, serif', '#f7edda', 480);
    type('LATTE   ·   ESPRESSO', 256, 392, 'italic bold 43px Georgia, serif', '#f7edda', 480);
    type('1971  ROAST', 256, 474, 'bold 51px Georgia, serif', '#ecd4af', 479);
    g.save(); g.translate(794, 323);
    const circle = (r, col) => {g.fillStyle = col; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();};
    const paper = '#f4e4c9', brown = '#42281f';
    for (const [r, ink] of [[185,paper],[178,brown],[125,paper],[119,brown]]) circle(r, ink);
    for (const [text, turn] of [['STARBUCKS', 1], ['COFFEE · TEA · SPICES', -1]]) {
        for (let i = 0; i < text.length; ++i) {
            g.save(); g.rotate(turn * (i - (text.length - 1)/2) * (turn === 1 ? .26 : .16));
            type(text[i], 0, -turn * 151, turn === 1 ? 'bold 43px Arial' : 'bold 28px Arial', paper, 32);
            g.restore();
        }
    }
    // Original bean motif in place of the illustrated brand mark.
    g.rotate(.46); g.fillStyle = paper; g.beginPath(); g.ellipse(0, 0, 58, 84, 0, 0, Math.PI*2); g.fill();
    g.strokeStyle = brown; g.lineWidth = 11; g.beginPath(); g.moveTo(4,-89); g.bezierCurveTo(-53,-7,52,-5,-4,89); g.stroke();
    g.restore();
    return new THREE.MeshBasicMaterial({ map: canvasTexture(c), alphaTest: .42, side: THREE.FrontSide });
}

const word = [0,0,1024,132], address = [0,137,512,124], medallion = [606,135,376,376];
function label(b, rect, x, y, z, w, h, angle = 0) {
    const [a, c, width, height] = rect, u = a/1024, v = 1-c/512, r = u+width/1024, t = v-height/512;
    const dx = w/2 * Math.cos(angle), dz = -w/2 * Math.sin(angle);
    b.quad([x-dx,y,z-dz], [x+dx,y,z+dz], [x+dx,y+h,z+dz], [x-dx,y+h,z-dz],
        '#ffffff', '1912-type', [u,t,r,t,r,v,u,v]);
}

// One long room. Merchandise sits behind the left display and the service
// counter runs back on the right. A row of pendant lights recedes with it.
function coffeeRoom(b) {
    const box = (x,y,z,w,h,d,ink) => b.box(x,y,z,w,h,d,ink,'1912-room');
    const mug = (x,y,z,ink) => {
        b.cyl(x,y,z,.064,.14,ink,'1912-room',8,1.08);
        b.cyl(x,y+.141,z,.053,.003,'#634735','1912-room',8);
        box(x+.077,y+.029,z,.042,.077,.024,ink);
    };
    const bag = (x,y,z,ink) => {
        box(x,y,z,.19,.29,.115,ink);
        box(x,y+.29,z,.173,.039,.065,'#ad8153');
        box(x,y+.107,z+.061,.139,.105,.013,'#e6cfaa');
        box(x,y+.16,z+.071,.109,.018,.008,'#51342b');
    };
    box(0,-.17,-4.78,6.45,.15,9.7,'#4d372b');
    const boards = ['#785036','#664932','#815939','#684630'];
    for (let j = 0; j < 30; ++j) box((j-14.5)*.212,-.022,-4.78,.208,.036,9.64,boards[(j*7)%4]);
    box(0,0,-depth,6.5,3.18,.13,'#4c3527');
    box(0,3.11,-4.76,6.44,.11,9.64,'#5d4433');
    for (const side of [-1,1]) {
        box(side*3.19,0,-4.78,.12,3.15,9.6,'#805536');
        for (let i=0; i<5; i++) {
            const z = -1.3 - 1.7*i;
            box(side*3,0,z,.3,2.4,1.58,'#51311f');
            for (let level=0; level<3; ++level) {
                const y = .85 + level*.5;
                box(side*2.89,y,z,.48,.055,1.65,'#ac774e');
                for (let j=0; j<5; ++j)
                    box(side*2.78,y+.055,z+(j-2)*.29,.18,.2+.05*((level+j)%3),.21,
                        ['#c39863','#b96f4d','#d8bd8d','#385147','#f7ebce'][(level+i+j)%5]);
            }
        }
        for (const z of [-.72,-2.72,-4.72,-6.72,-8.72]) {
            const x=side*1.76;
            b.cyl(x,2.77,z,.012,.35,'#2b2522','1912-room',5);
            b.cyl(x,2.64,z,.194,.15,'#ceaf86','1912-room',12,.27);
            b.cyl(x,2.63,z,.158,.018,'#fff0ca','glow',12);
        }
    }
    for (let i=0; i<4; ++i) {
        const x=(i-1.5)*1.39;
        box(x,1.37,-9.49,1.29,.84,.08,'#272a26');
        for(let j=0; j<5; ++j) box(x,2.08-j*.13,-9.44,.92-j*.06,.027,.018,'#c9bc99');
        box(x,0,-9.11,1.37,.95,.77,'#4b2e1d');
        box(x,.95,-9.11,1.39,.073,.8,'#ba9257');
        for (const dx of [-.4,0,.4]) b.cyl(x+dx,1.025,-9.14,.113,.29,'#978267','1912-room',8);
    }
    // Low glass-front display tables with raised risers.
    for (const side of [-1,1]) {
        const x=side*1.96;
        box(x,0,-.67,1.92,.88,.78,'#593422');
        box(x,.88,-.67,2,.05,.82,'#b27d4c');
        box(x,.93,-.91,1.95,.28,.27,'#774e30');
        for (let i=0; i<6; ++i) {
            const u=x+(i-2.5)*.304;
            if (side<0) {
                bag(u,1.21,-.91,['#554434','#28493f','#8a562f'][i%3]);
                mug(u,.93,-.50,i%2?'#e6d3b9':'#829689');
            } else {
                b.cyl(u,1.21,-.91,.074,.3,i%2?'#855743':'#ede1c4','1912-room',9,1.02);
                b.cyl(u,1.51,-.91,.078,.02,'#4b3728','1912-room',9);
                mug(u,.93,-.50,i%2?'#bfa266':'#f5eee2');
            }
        }
    }
    box(-1.95,.01,-3.15,1.46,2.12,.55,'#412b23');
    for (let row=0; row<3; ++row) {
        const y=.56+row*.46;
        box(-1.95,y,-2.81,1.51,.063,.49,'#97643e');
        for (let i=0; i<5; ++i) bag(-1.95+(i-2)*.26,y+.064,-2.75,i%2?'#a05e41':'#3d624e');
    }
    label(b,[0,439,512,72],-1.95,1.96,-2.854,1.28,.17);
    box(1.81,.01,-5.48,1.48,.99,6.52,'#694128');
    box(1.81,1,-5.48,1.62,.085,6.64,'#cc9b65');
    for (const z of [-3.45,-5.58]) {
        box(1.73,1.085,z,.81,.48,.95,'#9c9387');
        box(1.73,1.18,z+.49,.72,.24,.052,'#302929');
        for(const x of [1.55,1.91]) mug(x,1.086,z+.64,'#f0d9bc');
    }
    for (const z of [-2.46,-4.14,-6.18,-8.25]) {
        box(0,3.01,z,6.32,.12,.092,'#35241b');
        b.cyl(0,2.91,z,.075,.1,'#fff4da','glow',8);
    }
}

function streetFrame(b, plan) {
    const box = (x,y,z,w,h,d,col=frame,ry=0) => b.box(x,y,z,w,h,d,col,'paint',ry);
    const lamp = (x, y, z) => b.cyl(x,y,z,.067,.095,'#fff1c7','glow',10);
    // Jointed green bulkheads and angled returns to the recessed opening.
    for (const side of [-1,1]) {
        const x = side*2.01;
        box(x,-.11,.016,2.29,.85,.12);
        box(x,.72,.06,2.34,.07,.18,edge);
        box(x,.045,.09,2.29,.074,.053,edge);
        for (const s of [-1,1]) {
            box(x+s*.542,.175,.09,.96,.45,.05,pine);
            box(x+s*.542,.217,.122,.87,.357,.031,frame);
        }
        for (const x0 of [side*.87,side*3.11]) box(x0,0,.033,.112,head,.14);
        const tilt = -side * Math.atan2(.686, .225);
        box(side*.762,-.067,-.327,.75,.803,.088,frame,tilt);
        box(side*.762,.72,-.327,.75,.055,.145,edge,tilt);
        box(side*.645,0,-.686,.112,head,.13);
        box(side*.346,2.416,-.681,.055,.638,.084);
        box(x,1.09,-.167,2.09,.205,.032,'#392822');
        label(b,[0,side<0?273:353,512,76],x,1.11,-.148,1.98,.167);
        for (const tx of [1.19,2.46]) {
            const u=tx*side;
            b.cyl(u,2.848,-.13,.009,.295,brass,'paint',5);
            b.cyl(u,2.75,-.13,.13,.103,brass,'paint',10,.42);
            lamp(u,2.731,-.13);
        }
    }
    box(0,3.014,0,6.43,.148,.184);
    box(0,2.668,.052,6.35,.071,.117,edge);
    box(0,2.33,-.688,1.29,.095,.136);
    box(0,2.43,-.697,1.236,.527,.065,pine);
    box(0,2.43,-.637,.052,.536,.07);
    label(b,address,0,2.493,-.588,1.156,.33);
    // An inward-open door is kept inside the footprint and away from the line.
    box(.582,.025,-1.24,.091,.302,1.09);
    for (const z of [-.744,-1.753]) box(.582,.295,z,.082,2.023,.074);
    box(.582,2.251,-1.24,.081,.073,1.09);
    b.cyl(.515,.843,-1.625,.016,.35,brass,'paint',8);
    box(0,.011,-.35,1.31,.021,.718,brass);
    box(1.984,1.84,-.184,2.158,.56,.033,'#382721');
    label(b,medallion,1.98,1.666,-.159,.963,.963);

    // The upper word is on the glazed transom at the wall. A different,
    // perpendicular sign hangs from the soffit facing people along the queue.
    const w = reserve, cx = plan.u - w/2;
    box(cx,3.228,1.173,w,.162,2.39,'#d4c9ad');
    for (let j=0; j<29; j++) box(cx+(j-14)*w/29,3.169,1.17,.04,.068,2.329,'#9c907d');
    box(cx,3.138,2.371,w,.28,.112);
    box(cx,3.223,2.433,w,.038,.034,edge);
    for (const x of [-2.88,0,2.88]) {
        b.rod([x,3.388,2.28],[x,4.68,.06],.018,pine,'paint',6);
        if (x) lamp(x,3.026,1.82);
    }
    box(0,4.01,.028,6.52,.802,.104);
    for(let i=-4; i<=4; i++) box(i*.69,4.05,.095,.643,.677,.044,i%2?'#334b51':'#3b5256');
    label(b,word,0,4.039,.136,6.201,.678);
    box(0,2.456,1.177,.046,.523,1.536,'#38211a');
    for (let i=-1; i<=1; ++i) {
        const z = 1.177 + .49*i;
        if (i) b.cyl(0,2.973,z,.012,.252,pine,'paint',6);
        for (const s of [1,-1]) label(b,medallion,s*.028,2.476,z,.484,.484,s*Math.PI/2);
    }
}

export function installCoffeeShop(ctx, plan, floor) {
    const batch = new GeoBatch();
    coffeeRoom(batch);
    streetFrame(batch, plan);
    // Fixed warm interior fill. Bake the shelf shading into the existing
    // vertex colours once, avoiding a new set of point lights per pendant.
    const room = batch.parts.get('1912-room');
    for (let i=0; i<room.col.length; i+=3) {
        const x = Math.abs(room.pos[i]), y = room.pos[i+1], z = room.pos[i+2];
        const light = (.75 + .29*room.nor[i+1] + .11*room.nor[i+2] - .115*room.nor[i])
            * (1 + .046*z) * (1 - .13*Math.max(0, x-1.8))
            * (.78 + .21*Math.min(1,Math.max(y,0)) + .08*Math.cos((z+.72)*Math.PI));
        room.col[i] *= light;
        room.col[i+1] *= light*.91;
        room.col[i+2] *= light*.76;
    }
    const group = batch.build('starbucks-front', { castShadow:false, matOverrides:{
        '1912-type': lettering(), '1912-room':new THREE.MeshBasicMaterial({vertexColors:true})
    } });
    group.name = 'original-starbucks';
    group.position.set(plan.x, floor, plan.z);
    group.rotation.y = plan.yaw;
    ctx.add(group);
    ctx.extras.pike1912 = { ...plan, floor, triangles:batch.tris };
}
