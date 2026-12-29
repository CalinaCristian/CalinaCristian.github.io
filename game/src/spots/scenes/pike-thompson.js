// First and Stewart. Five pairs of hotel floors turn above a street-level
// restaurant. See research/pike-thompson.md for the two outside elevations.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, inPoly } from '../kit.js';
import { shopPane, shopPaneMaterial } from '../shop-pane.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { signAtlas } from './sea-common.js';

const HOTEL = 'w206883222', NEST = 'n5818837455';
const plan = [[-132.8,-186.6],[-108.5,-165.5],[-89.7,-187],[-86.5,-190.7],[-100.1,-202.5],[-114.5,-186.1],[-125.1,-195.3]];
const frame = '#263540', fascia = '#e5e4dc', soffit = '#c9cbc5', dark = '#252528';
const reflections = ['#526f85','#5d7a8d','#567587','#375567','#476174','#678793','#465c76'];
const screen = ['#a2ada9','#aeb8b3','#c2c8bf','#9baaad','#91a4ad','#a7b5b6'];
const sill = 4.29, firstPair = 7.59, returnAt = 12.59;

export function thompsonSource(ctx) {
    if (ctx.data.id !== 'pike-place') return;
    const b = ctx.data.buildings.find(b => b.id === HOTEL);
    if (b?.addr !== '110 Stewart Street' || b.name !== 'Thompson Seattle' || b.k !== 'hotel' ||
        b.mat !== 'glass' || b.lv !== 11 || b.h !== 38.1 || b.roof || b.roofTags || b.part ||
        b.minH || b.minLv || b.hasParts || b.holes?.length || b.shop || b.amenity ||
        JSON.stringify(b.poly) !== JSON.stringify(plan)) return;
    const member = ctx.extras.buildings?.sourceMembers.find(m => m.source === HOTEL);
    if (!member || member.residual || member.holes?.length || !Number.isFinite(member.top) ||
        JSON.stringify(member.footprint) !== JSON.stringify(plan)) return;
    const tenants = ctx.data.pois.filter(p => (p.shop || p.amenity || p.craft) && inPoly(p.x,p.z,b.poly));
    if (tenants.length !== 1 || tenants[0].id !== NEST || tenants[0].amenity !== 'bar' ||
        tenants[0].name !== 'The Nest at Thompson Seattle') return;
    // Stewart climbs towards Second. Measure the visible floor at the low
    // corner but keep the last slab exactly at the native cached roof.
    const base = ctx.ground.heightAt(...b.poly[1]);
    if (!(base >= member.minHeight && base <= member.top-b.h)) return;
    return { b, base, height: member.top - base };
}

function curtainMaterial() {
    // Vertical folds are part of the shade, never projected onto the glass
    // or its neighbours. All the drawn curtains share one small swatch.
    const c = canvas(128,64), pen = c.getContext('2d');
    for (let x=0; x<128; x++) {
        const k = x*.47 + Math.sin(x*.21)*.38;
        const v = Math.round(226+15*Math.sin(k)+9*Math.cos(k*2.07));
        pen.fillStyle = 'rgb('+v+','+v+','+v+')';
        pen.fillRect(x,0,1,64);
    }
    const m = new MeshStandardMaterial({ map: canvasTexture(c), vertexColors:true, roughness:.38, metalness:.13,
        emissive:'#f7ce94', emissiveIntensity:0 });
    m.userData.dayGlow = 0;
    m.userData.nightGlow = .32;
    return m;
}

function glass(f,y,h,n,first,level,tone) {
    const w = f.span/n, pitch = h/2;
    for (let row=0; row<2; row++) {
        const bottom = y + row*pitch, floor = 2*level+row;
        for (let k=0; k<n; k++) {
            const x = (k+.5)*w, seed = (Math.floor(k/3)*23 + floor*37 + k*k)%101;
            const door = first && k%4===1;
            const tint = door ? tone : reflections[(Math.floor(k/2)+floor+level)%reflections.length];
            const drawn = first ? !door && seed%9>0 : seed%11===0;
            const shut = drawn && seed%4!==0;
            const curtain = screen[(Math.floor(k/3)+floor)%screen.length];
            f.panel(x,bottom,w+.002,pitch,0,shut?curtain:tint,shut?'drapes':'glazing');
            if (drawn && !shut) f.panel(x-w*.18,bottom+.04,w*.625,pitch-.08,.013,curtain,'drapes');
        }
        f.panel(f.span/2,bottom+pitch-.08,f.span,.08,.031,frame);
    }
    for (let j=1; j<n; j++) f.panel(w*j,y,.054,h,.043,frame);
    f.box(f.span/2,y,f.span,.102,.082,.103,fascia);
    f.panel(f.span/2,y+.124,f.span,.069,.054,frame);
    f.box(f.span/2,y+pitch-.067,f.span,.112,.075,.096,frame);
}

function stacks(batch,first,stewart,height,tone) {
    const span = first.span, anchor = stewart.point(returnAt,0);
    const corner = first.point(span,0), band = (height-firstPair)/5;
    // The recessed pairs leave the pale vertical courtyard wall visible.
    // Use one common 3D corner for both panes, with no intersecting skins.
    first.panel(2.68,sill,5.36,height-sill,.095,soffit);
    first.panel(1.62,sill,1.08,height-sill,.112,'#354247','glazing');
    for (let i=0; i<5; i++) {
        const wide = i%2===0, y = firstPair+i*band;
        const start = wide ? 0 : 4.72;
        const left = first.point(start,wide?2.54:.21);
        const tip = first.point(span+(wide?1.44:.24),wide ? .24 : 1.98);
        const right = stewart.point(returnAt,.204);
        const west = streetWall(batch,left,tip,first.base);
        const south = streetWall(batch,tip,right,first.base);
        glass(west,y,band,wide?28:24,true,i,tone);
        glass(south,y,band,10,false,i,tone);
        // Close the projecting plate on both sides. All cap triangles end
        // at the source footprint. Neither an extra storey nor a roof cut.
        const back = first.point(start,0);
        const at = ([x,z],dy) => [x,first.base+y+dy,z];
        for (const [a,b,c,d] of [[left,tip,corner,back],[tip,right,anchor,corner]]) {
            batch.quad(at(a,band),at(b,band),at(c,band),at(d,band),fascia,'paint');
            batch.quad(at(d,0),at(c,0),at(b,0),at(a,0),soffit,'paint');
        }
        for (const [a,b] of [[back,left],[right,anchor]]) {
            batch.quad(at(a,0),at(b,0),at(b,band),at(a,band),soffit,'paint');
        }
        west.panel(.054,y,.11,band,.031,frame);
        south.panel(.049,y,.1,band,.033,frame);
    }
}

// Vertically ribbed dark cladding behind the glass corner along Stewart.
// Group the punched windows in stacks, leaving deep full-height piers.
function side(f,height) {
    const width = f.span/5, pitch = (height-sill)/11;
    f.box(f.span/2,sill,f.span,height-sill,.129,.128,'#39343b');
    for (let i=0; i<5; i++) {
        const x = (i+.5)*width;
        f.box(x+.36,sill,width-.9,height-sill,.265,.16,'#574d50');
        f.panel(x-.11,sill,.026,height-sill,.284,'#373135');
        for (let j=0; j<11; j++) {
            const y = sill+j*pitch, glass = reflections[(i*3+j)%reflections.length];
            f.panel(x-width*.382,y+.142,.77,pitch-.207,.143,glass,'glazing');
            f.panel(x+.36,y,width-.91,.048,.286,'#41393a');
        }
    }
    f.box(f.span/2,height-.17,f.span,.17,.302,.19,frame);
}

function atGrade(ctx,f,u,d=.32) {
    return ctx.ground.heightAt(...f.point(u,d))-f.base;
}

function garden(ctx,batch,f) {
    // The actual planter has a continuous horizontal lip on First. Let
    // the front face bury into the sloping sidewalk, including the ends.
    const lo = 5.53, hi = f.span-.29, w = hi-lo, x = (lo+hi)/2;
    const floor = Math.min(atGrade(ctx,f,lo),atGrade(ctx,f,hi))-.09;
    const top = Math.max(atGrade(ctx,f,lo),atGrade(ctx,f,hi))+.39;
    f.box(x,floor,w,top-floor,1.034,.79,'#995639');
    f.box(x,top-.04,w,.045,1.041,.052,'#653925');
    f.box(x,top,w-.073,.068,.984,.68,'#48422a');
    for (let i=1; i<8; i++) f.panel(lo+i*w/8,floor,.023,top-floor-.05,1.052,'#6a4331');
    const [X,Z] = f.point(x,.639);
    ctx.box(X,Z,w/2,.395,f.yaw,{prop:true,h:top-floor,y:f.base+floor});
    const green = ['#5d7736','#87964a','#79833a','#657732','#607037'];
    const at = (u,y,d) => {
        const [X,Z] = f.point(u,d);
        return [X,f.base+top+y,Z];
    };
    for (let i=1; i<175; i++) {
        const u = lo+w*i/175, h = .24+.032*((i*7)%6), d = .42+.082*((i*11)%7);
        const end = u+.19*Math.sin(i*2.11);
        batch.quad(at(u-.127,.035,d),at(u+.126,.035,d),at(end+.033,h,d+.095),at(end-.032,h,d+.095),green[i%5],'paint');
    }
}

function lobby(ctx,batch,f,alongFirst,signs) {
    const n = alongFirst ? 8 : 9, step = f.span/n;
    f.box(f.span/2,-.71,f.span,sill+.71,.096,.089,dark);
    const sign = (x,y,text,w,h,d) => {
        const [X,Z] = f.point(x,d);
        signs.push({text,x:X,y:f.base+y,z:Z,yaw:f.yaw,w,h,bg:'#202020',fg:'#e9e0cb',depth:.04,
            font: q => '600 '+q+'px Arial, sans-serif'});
    };
    for (let i=0; i<n; i++) {
        const x = step*(i+.5), w = step-.114, floor = atGrade(ctx,f,x);
        const doors = !alongFirst && i===4;
        const dining = alongFirst && [2,3,5,6].includes(i);
        const lower = floor+.152, h = 3.43-lower;
        if (dining) {
            const [X,Z] = f.point(x,.153);
            shopPane(ctx,batch,X,f.base+lower,Z,f.yaw,w,h,6);
        } else {
            f.panel(x,lower,w,h,.151,alongFirst && i!==0?'#4f655c':'#3b4849','glazing');
            f.panel(x,lower,.068,h,.194,frame);
        }
        f.panel(x,3.51,w,.61,.158,'#304140','glazing');
        f.box(x,3.415,step,.095,.236,.169,frame);
        f.box(i*step,-.4,.125,sill+.4,.262,.209,frame);
        if (doors) {
            for (const s of [-1,1]) {
                const u = x+s*.59;
                f.box(u,floor-.19,1.18,3.118-floor,.244,.103,dark);
                f.panel(u,floor+.06,.99,2.78-floor,.265,'#32464a','glazing');
                f.box(u-s*.421,floor+.81,.041,.764,.381,.128,'#ad996d');
            }
            f.box(x,3.54,step+2.48,.18,1.76,1.7,dark);
            sign(x,3.181,'T H O M P S O N',3.14,.431,.331);
            sign(x+step*.691,2.05,'THE NEST   ↑',1.064,.272,.292);
        }
    }
    f.box(f.span/2,4.094,f.span,.196,.312,.296,frame);
    if (alongFirst) garden(ctx,batch,f);
}

export function buildThompson(ctx) {
    const source = thompsonSource(ctx);
    if (!source) return;
    const { b,base,height } = source, p = b.poly;
    const batch = new GeoBatch(), signs = [];
    const first = streetWall(batch,p[0],p[1],base,true);
    const stewart = streetWall(batch,p[1],p[3],base,true);
    const south = streetWall(batch,stewart.point(returnAt,0),p[3],base,true);
    stacks(batch,first,stewart,height,spotWallColour(b));
    side(south,height);
    for (const [f,start,end] of [[first,0,first.span],[stewart,0,returnAt]]) {
        const w = end-start, mid = (start+end)/2;
        f.box(mid,sill,w,firstPair-sill,.124,.112,frame);
        for (let i=0; i<Math.round(w/1.25); i++) {
            const unit = w/Math.round(w/1.25);
            f.panel(start+unit*(i+.5),sill+.1,unit-.071,firstPair-sill-.166,.152,
                i%4===0?'#385156':'#687974','glazing');
        }
        f.box(mid,sill,w,.114,.384,.377,fascia);
    }
    lobby(ctx,batch,first,true,signs);
    lobby(ctx,batch,stewart,false,signs);
    const group = batch.build('thompson-seattle',{castShadow:false,matOverrides:{
        glazing:new MeshStandardMaterial({vertexColors:true,roughness:.27,metalness:.24}),
        drapes:curtainMaterial(),'pp-shop':shopPaneMaterial(),
    }});
    group.add(signAtlas(signs,{name:'thompson-lobby',ppm:180,night:.59}));
    ctx.add(group);
    return p => p.id===NEST || (p.kind==='hotel' && p.name===b.name && inPoly(p.x,p.z,b.poly));
}
