// Aperture on Fifth, 206 Fifth Ave N. See research/seattle-aperture.md.
// Offsets run left to right as viewed from the street. The lobby and
// live/work windows use physical rooms, not the generic retail rotation.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, inPoly } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { shopPane, shopPaneMaterial } from '../shop-pane.js';
import { spotWallColour } from '../wall-review.js';

const ID = 'w436966882';
const ring = [[172.6,74.8],[172.9,39.1],[138.7,39.1],[138.6,74.7]];
const steel = '#2b292d', red = '#ba3341', silver = '#c0c0c3', porcelain = '#ebe8de';
const panes = ['#476675','#486775','#688291','#385262','#425962','#65828b','#5a707c'];
const pitch = 2.775, sill = 6.025;

// [centre, width, lights]. The two principal faces have opposite handed
// plans. In the oblique January view, the end lights of the silver field
// continue right to the top even where the frontal view is blown out.
const john = {
    recess: [7.78,21.48], corridor: 22.37,
    bays: [[2.16,2.88,3],[6.43,1.83,2],[9.72,2.77,3],[14.37,2.77,3],
        [19.02,2.77,3],[25.29,1.84,2],[27.98,.91,1],[30.02,1.87,2],[32.12,1.87,2]],
};
const fifth = {
    recess: [10.86,24.53], corridor: 9.95,
    bays: [[2.13,1.87,2],[4.28,1.87,2],[6.98,1.84,2],[12.86,2.77,3],
        [17.63,2.77,3],[22.16,2.77,3],[26.84,1.86,2],[29.99,.91,1],
        [31.98,1.87,2],[34.08,1.87,2]],
};
const north = {
    recess: [6.68,24.27],
    bays: [[1.98,2.86,3],[5.31,.91,1],[8.41,2.67,3],[10.87,1.81,2],
        [15.51,2.71,3],[19.66,2.71,3],[22.82,1.81,2],[25.86,1.83,2],
        [28.71,.91,1],[31.75,2.86,3]],
};
const alley = {
    recess: [6.93,24.75], corridor: 25.64,
    bays: [[1.65,1.79,2],[3.74,1.79,2],[5.69,.91,1],[8.67,2.68,3],[13.24,2.68,3],
        [17.94,2.68,3],[22.56,2.68,3],[28.19,1.84,2],[31.32,1.86,2],[33.44,1.86,2]],
};

export function apertureSource(ctx) {
    if (ctx.data.id !== 'seattle-center') return;
    const b = ctx.data.buildings.find(b => b.id === ID);
    if (b?.k !== 'apartments' || b.addr !== '206 5th Avenue North' || b.h !== 20.8 || b.lv !== 6 ||
        b.shop || b.amenity || b.roof || b.roofTags || b.part || b.hasParts || b.holes?.length ||
        b.minH || b.minLv || JSON.stringify(b.poly) !== JSON.stringify(ring)) return;
    if (ctx.data.pois.some(p => (p.shop || p.craft || p.amenity) && inPoly(p.x,p.z,b.poly))) return;
    const member = ctx.extras.buildings?.sourceMembers.find(m => m.source === ID);
    if (!member || member.residual || member.holes?.length || member.minHeight > member.top - b.h ||
        JSON.stringify(member.footprint) !== JSON.stringify(ring)) return;
    return { b, base:member.top - b.h };
}

function point(f,x,y,d) {
    const [X,Z] = f.point(x,d);
    return [X,f.base+y,Z];
}

function sash(f, x, y, w, n, d, seed) {
    const h = n === 1 ? 1.53 : 2.08, light = w/n;
    if (n === 1) y += .55;
    f.box(x,y,w,h,d,d-.032,porcelain);
    f.panel(x,y+.054,w-.102,h-.108,d+.011,panes[seed%panes.length],
        seed%5 === 1 ? 'evening' : 'glass');
    if (seed%4 === 2) {
        const drop = .25 + (seed%6)*.138;
        f.panel(x,y+h-.055-drop,w-.11,drop,d+.021,'#aea9a0');
    }
    for (let j=1; j<n; j++) f.panel(x-w/2+light*j,y+.043,.052,h-.086,d+.038,porcelain);
    if (n === 1) return;
    const swing = x+(seed%2 ? 1 : -1)*(w-light)*.5;
    f.panel(x,y+.38,w-.086,.046,d+.034,porcelain);
    f.panel(swing,y+1.655,light-.062,.048,d+.037,porcelain);
    // Hinged lights project away from the aluminium reveal. A dark inner
    // opening plus a turned sash gives the open leaf a visible return.
    if (seed%19 === 7) {
        const a = swing-light*.5+.026;
        f.panel(swing,y+.436,light-.063,1.209,d+.051,'#172631');
        const leaf = streetWall(f.batch,f.point(a,d+.064),f.point(a+light*.652,d+.623),f.base);
        leaf.box(leaf.span/2,y+.42,leaf.span,1.24,.034,.068,porcelain);
        leaf.panel(leaf.span/2,y+.471,leaf.span-.101,1.137,.046,'#789599','glass');
    }
}

function shaft(f,x) {
    // The red-banded stacks are glazed ends of corridors.
    f.box(x,5.105,1.745,15.66,.714,.674,steel);
    for (let j=0; j<5; j++) {
        const y = 5.754 + j*pitch;
        f.panel(x,y,1.59,pitch-.054,.738,j%2 ? '#466471' : '#537785','glass');
        if (j) f.box(x,y-.209,1.759,.264,.793,.165,red);
        f.panel(x+.254,y,.047,pitch-.033,.763,steel);
        f.panel(x-.273,y+.61,1.058,.053,.761,steel);
        f.panel(x+.521,y+1.77,.495,.045,.761,steel);
    }
    f.box(x,5.096,1.762,.713,.794,.168,red);
    f.panel(x,19.578,1.59,.622,.742,'#466471','glass');
    f.panel(x+.254,19.551,.047,.683,.765,steel);
    f.box(x,20.178,1.759,.594,.786,.184,red);
    f.box(x,20.753,1.77,.047,.805,.217,steel);
}

function apartments(f, plan, graphite) {
    const [a,b] = plan.recess, mid = (a+b)*.5;
    // Two returns and a continuous outer frame around the silver inset.
    // The darker wing's vertical joints run across the horizontal sill seams.
    f.box(f.span/2,5.109,f.span,15.666,.133,.115,silver);
    for (const [l,r] of [[0,a],[b,f.span]]) {
        f.box((l+r)/2,5.09,r-l,15.685,.331,.316,graphite);
        for (let u=l+.44; u<r-.06; u+=.44) f.panel(u,5.1,.012,15.669,.342,'#504c4b');
        for (let j=0; j<5; j++) f.panel((l+r)/2,sill+j*pitch-.209,r-l,.032,.35,'#373436');
    }
    f.box(mid,5.095,b-a,.512,.33,.308,graphite);
    f.box(mid,19.453,b-a,1.32,.33,.308,graphite);
    f.box(f.span/2,20.749,f.span,.051,.369,.359,steel);
    for (let i=0; i<5; i++) {
        const y = 5.625+i*pitch;
        for (let j=0; j<7; j++) f.panel(mid,y+j*pitch/7,b-a,.016,.151,'#929499');
        for (const [k,[x,w,n]] of plan.bays.entries()) {
            const inset = x>a && x<b;
            sash(f,x,sill+i*pitch,w,n,inset ? .197 : .405,i*17+k*31+Math.floor(f.span*7));
            if (inset && k && x-plan.bays[k-1][0]>4) {
                for (const dx of [-2.66,-1.98]) {
                    f.panel(x+dx,y+2.088,.523,.19,.17,steel);
                    f.panel(x+dx,y+2.161,.526,.132,.186,'#b0afb2');
                    f.panel(x+dx,y+.411,.162,.183,.17,'#575657');
                }
            }
        }
    }
    if (plan.corridor) shaft(f,plan.corridor);
}

function brickMaterial() {
    const sheet = canvas(512,512), pen = sheet.getContext('2d');
    pen.fillStyle = '#b5a692';
    pen.fillRect(0,0,512,512);
    const colours = ['#d8ccb9','#decdba','#d2c3b1','#d7c9b8','#dbcdbb'];
    for (let j=0; j<32; j++) for (let i=-1; i<=8; i++) {
        pen.fillStyle = colours[((i+1)*11+j*7+i*j*3)%5];
        pen.fillRect(64*i+(j%2)*32,j*16,62.8,14.9);
    }
    return new MeshStandardMaterial({map:canvasTexture(sheet,{repeat:true}), roughness:.86});
}

function ground(f) {
    const w = f.span, h = 6.79;
    f.box(w/2,-1.675,w,h,.048,.037,'#806d61');
    f.batch.quad(point(f,0,-1.675,.06),point(f,w,-1.675,.06),point(f,w,5.115,.06),
        point(f,0,5.115,.06),'#ffffff','brick',[0,0,w/2.46,0,w/2.46,h/2.46,0,h/2.46]);
    f.box(w/2,4.962,w,.12,.281,.258,'#745238');
}

function pane(ctx,f,x,y,w,layout) {
    const h = 2.306-y;
    if (layout) {
        const [X,Z] = f.point(x,.153);
        shopPane(ctx,f.batch,X,f.base+y,Z,f.yaw,w,h,9,layout);
        ctx.extras.shopBays.at(-1).fixedLayout = true;
    } else {
        f.panel(x,y,w,h,.152,'#486064','glass');
        f.panel(x,y+.064,w-.085,h*.61,.162,'#778989');
    }
    const n = Math.max(2,Math.round(w/1.16));
    for (let j=0; j<=n; j++) f.panel(x-w/2+j*w/n,y,.055,h,.201,steel);
    for (const top of [y,2.249]) f.panel(x,top,w,.064,.196,steel);
}

function transom(f,x,w,n) {
    f.panel(x,2.611,w,2.211,.13,'#314a50','glass');
    for (let j=0; j<n; j++) {
        const mid = x-w/2+w*(j+.5)/n;
        f.panel(mid,3.34,w/n-.042,1.417,.148,j%2 ? '#344d56' : '#405362','glass');
        f.panel(mid,4.581,w/n-.041,.131,.157,'#253942');
    }
    for (let j=0; j<=n; j++) f.box(x-w/2+w*j/n,2.586,.07,2.266,.191,.153,steel);
    f.panel(x,3.314,w,.072,.188,steel);
    f.panel(x,2.312,w+.095,.307,.192,red);
    f.panel(x,4.8,w+.09,.109,.176,steel);
}

function canopy(f,x,w,marquee) {
    const d = marquee ? 1.79 : .98;
    f.box(x,2.445,w,.167,d,d-.032,steel);
    for (const s of [-1,1]) {
        const end = x+s*(w/2-.24);
        f.batch.rod(point(f,end,2.609,d-.14),point(f,end,3.534,.139),.027,steel,'paint',5);
    }
    if (marquee) {
        const n = Math.round(w/.241);
        for (let i=0; i<n; i++) f.panel(x-w/2+w*(i+.5)/n,2.491,.081,.082,d+.027,'#ffebc1','evening');
    }
}

function door(f,x,y,w,handle=1) {
    f.box(x,y-.046,w,2.397-y,.118,.1,steel);
    f.panel(x,y+.068,w-.127,2.17-y,.133,'#2e403e','glass');
    f.panel(x,y+.271,w-.134,1.68-y,.148,'#39505a','glass');
    f.panel(x,y+.27,w-.101,.052,.167,steel);
    f.panel(x,1.93,w-.105,.064,.163,steel);
    f.box(x+handle*w*.36,y+.83,.038,.646,.251,.105,'#beb3a3');
    f.box(x,y-.02,w+.097,.064,.32,.291,'#b7a698');
}

function grade(ctx,f,x) {
    const [X,Z] = f.point(x,.3);
    return ctx.ground.heightAt(X,Z)-f.base;
}

function liveWork(ctx, f) {
    for (const [i,x] of [3.51,9.4,15.42,21.36].entries()) {
        const y = grade(ctx,f,x);
        transom(f,x,4.59,4);
        pane(ctx,f,x-.61,y+.303,3.34,[14,0,15,0][i]);
        door(f,x+1.685,y,1.149);
        canopy(f,x+1.685,1.665,false);
        // Low patio guards between the four individual entries.
        for (const h of [.128,.91]) f.box(x-.66,y+h,3.55,.049,.374,.055,steel);
        for (let j=0; j<=16; j++) f.panel(x-2.41+j*.219,y+.157,j%8 ? .019 : .045,.775,.355,steel);
    }
    const y = grade(ctx,f,26.34);
    transom(f,26.34,3.267,3);
    pane(ctx,f,26.34,y+.208,3.25,0);
}

function commonRoom(ctx,f) {
    const y = grade(ctx,f,16.683);
    transom(f,16.683,8.635,7);
    pane(ctx,f,14.71,y+.102,4.505,13);
    pane(ctx,f,19,y+.102,3.977,14);
    canopy(f,16.683,8.88,true);
    const level = grade(ctx,f,22.764);
    door(f,22.764,level,1.311);
    for (const x of [25.911,30.858]) {
        transom(f,x,3.247,3);
        pane(ctx,f,x,grade(ctx,f,x)+.156,3.23,0);
    }
    transom(f,9.28,3.633,3);
    pane(ctx,f,9.28,grade(ctx,f,9.28)+.15,3.64,0);
}

function lobby(ctx,f,west) {
    const x = west ? f.span-2.497 : 2.497;
    const y = grade(ctx,f,x);
    transom(f,x,4.971,4);
    const side = west ? -1 : 1;
    pane(ctx,f,x+side*1.073,y+.105,2.765,west?14:15);
    door(f,x-side*.88,y,1.021,-side);
    door(f,x-side*1.95,y,1.021,side);
    f.box(x+side*2.707,y+.94,.172,.294,.146,.105,steel);
    f.panel(x+side*2.707,y+1.015,.131,.067,.162,'#bcb3a1');
    canopy(f,x,5.013,true);
}

function corner(ctx,west,south) {
    // Join the two light-studded rain hoods. The two wall runs are
    // slightly skew, so use their measured ends rather than a square.
    const a = west.point(west.span,1.79), b = south.point(0,1.79);
    const face = streetWall(west.batch,a,b,west.base);
    const top = [a,b,south.point(0,0)];
    west.batch.prism(top,west.base+2.446,west.base+2.611,steel,'paint',{bottom:true});
    for (let i=0; i<10; i++) {
        face.panel((i+.5)*face.span/10,2.491,.081,.082,.026,'#ffebc1','evening');
    }
    south.box(-.091,-.08,.23,5.147,.219,.244,steel);
    south.box(-.126,5.077,.434,15.707,.337,.366,'#514d4a');
    // John Street's source footway leaves a strip of default lawn
    // against the building. Continue the paving to the doors.
    ctx.painter.poly([south.point(-.88,0),south.point(south.span,0),
        south.point(south.span,3.19),south.point(-.88,3.19)],'#a59e93','slab');
}

function service(f, east) {
    const lights = east ? [2.92,8.66,13.404,18.14,22.71,26.39,30.1,33.06] :
        [3.36,8.43,11.67,15.21,19.3,23.2,26.72,30.69];
    for (const x of lights) {
        f.panel(x,2.721,2.137,1.879,.137,'#38484f','glass');
        f.panel(x,2.719,.055,1.88,.149,steel);
    }
    if (!east) {
        for (const x of [3.36,8.43,11.67,15.21,19.3]) f.panel(x,-.46,2.145,2.64,.149,steel);
        return;
    }
    for (const [x,w] of [[3.07,2.649],[8.695,2.614],[13.445,3.04],[20.74,1.54],[31.83,5.486]]) {
        f.panel(x,-1.08,w,3.272,.159,'#544f49');
        f.panel(x,-1.04,w-.15,3.128,.171,'#7c7975');
        for (let i=0; i<15; i++) f.panel(x,i*.208-.94,w-.16,.026,.194,steel);
    }
}

function sign(f) {
    // The red blade spans two upper floors on the Fifth & John corner.
    const sheet = canvas(128,1024), pen = sheet.getContext('2d');
    pen.textAlign = 'center';
    pen.fillStyle = '#fff4e8';
    pen.font = '78px sans-serif';
    for (const [i,letter] of [...'APERTURE'].entries()) pen.fillText(letter,64,94+i*108);
    pen.font = '33px sans-serif';
    pen.fillText('ON',64,923);
    pen.fillText('FIFTH',64,979);
    const map = canvasTexture(sheet);
    const material = new MeshStandardMaterial({ map, alphaTest:.45, emissiveMap:map, emissive:0xffe6c7 });
    material.userData.dayGlow = .16;
    material.userData.nightGlow = .79;
    const blade = streetWall(f.batch,f.point(f.span-.317,.939),f.point(f.span+.37,.283),f.base);
    const x = blade.span/2;
    for (const y of [5.89,10.46]) f.box(f.span-.133,y,.098,.082,.698,.494,steel);
    blade.box(x,4.323,blade.span,6.629,0,.146,'#962734');
    blade.panel(x,4.388,.807,6.522,.017,'#ffffff','letters');
    return material;
}

export function buildAperture(ctx) {
    const plan = apertureSource(ctx);
    if (!plan) return;
    const {b,base} = plan;
    const batch = new GeoBatch(), graphite = spotWallColour(b);
    const [east,northFace,west,south] = b.poly.map((a,i) => ({
        ...streetWall(batch,a,b.poly[(i+1)%4],base,true), batch,
    }));
    for (const [f,spec] of [[east,alley],[northFace,north],[west,fifth],[south,john]]) {
        ground(f);
        apartments(f,spec,graphite);
        if (f !== south) f.box(-.147,5.081,.348,15.703,.335,.359,graphite);
    }
    liveWork(ctx,west);
    commonRoom(ctx,south);
    lobby(ctx,west,true);
    lobby(ctx,south,false);
    corner(ctx,west,south);
    service(east,true);
    service(northFace,false);
    const evening = new MeshStandardMaterial({vertexColors:true,roughness:.44,emissive:'#fac683',emissiveIntensity:0});
    evening.userData.nightGlow = .53;
    evening.userData.dayGlow = 0;
    const letters = sign(west);
    const group = batch.build('aperture-on-fifth',{castShadow:false,matOverrides:{
        glass:new MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.18}),
        evening, letters, brick:brickMaterial(), 'pp-shop':shopPaneMaterial(),
    }});
    ctx.add(group);
}
