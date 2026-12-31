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
    const c = canvas(128,128), pen = c.getContext('2d');
    for (let x=0; x<128; x++) {
        const k = x*.47 + Math.sin(x*.21)*.38;
        const v = Math.round(207+34*Math.sin(k)+13*Math.cos(k*2.07));
        pen.fillStyle = 'rgb('+v+','+v+','+v+')';
        pen.fillRect(x,0,1,128);
    }
    const shadow = pen.createLinearGradient(0,0,0,128);
    shadow.addColorStop(0,'rgba(15,31,41,.7)');
    shadow.addColorStop(.11,'rgba(30,47,67,.12)');
    shadow.addColorStop(.72,'rgba(251,237,208,.21)');
    shadow.addColorStop(1,'rgba(27,40,43,.2)');
    pen.fillStyle = shadow;
    pen.fillRect(0,0,128,128);
    const m = new MeshStandardMaterial({ map: canvasTexture(c), vertexColors:true, roughness:.38, metalness:.13,
        emissive:'#f7ce94', emissiveIntensity:0 });
    m.userData.dayGlow = 0;
    m.userData.nightGlow = .32;
    return m;
}

function glazingMaterial() {
    // Sky near the head of each pane, deeper street tones near its foot.
    // Use the same neutral swatch on both elevations under their own tints.
    const c = canvas(64,128), pen = c.getContext('2d');
    const shade = pen.createLinearGradient(0,0,5,128);
    shade.addColorStop(0,'#a6b3c2');
    shade.addColorStop(.14,'#e1ebf9');
    shade.addColorStop(.55,'#fffefb');
    shade.addColorStop(.58,'#d4dcda');
    shade.addColorStop(1,'#717d82');
    pen.fillStyle = shade;
    pen.fillRect(0,0,64,128);
    return new MeshStandardMaterial({map:canvasTexture(c),vertexColors:true,roughness:.21,metalness:.24});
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
            f.panel(x,bottom,w,pitch,0,shut?curtain:tint,shut?'drapes':'glazing');
            if (drawn && !shut) f.panel(x-w*.18,bottom+.04,w*.625,pitch-.08,.013,curtain,'drapes');
        }
        f.panel(f.span/2,bottom+pitch-.112,f.span,.112,.031,frame);
        if (first) f.panel(f.span/2,bottom+.13,f.span,.074,.028,'#829897','glazing');
    }
    for (let j=1; j<n; j++) f.panel(w*j,y,.064,h,.043,frame);
    f.box(f.span/2,y,f.span,.102,.082,.103,fascia);
    f.panel(f.span/2,y+.1,f.span,.043,.054,frame);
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

function garden(ctx,batch,f,lo,hi) {
    // Keep the weathering steel lip level even as the sidewalk slopes.
    const w = hi-lo, x = (lo+hi)/2;
    const floor = Math.min(atGrade(ctx,f,lo),atGrade(ctx,f,hi))-.09;
    const top = Math.max(atGrade(ctx,f,lo),atGrade(ctx,f,hi))+.39;
    f.box(x,floor,w,top-floor,1.034,.79,'#89482e');
    f.box(x,top-.04,w,.045,1.041,.052,'#653925');
    f.box(x,top,w-.073,.017,.984,.68,'#433428');
    const plates = Math.ceil(w/2.5);
    for (let i=0; i<plates; i++) {
        f.panel(lo+(i+.5)*w/plates,floor,w/plates-.019,top-floor-.05,1.04,
            ['#995536','#995237','#8f492e','#a05738'][i%4]);
    }
    const [X,Z] = f.point(x,.639);
    ctx.box(X,Z,w/2,.395,f.yaw,{prop:true,h:top-floor,y:f.base+floor});
    const green = ['#5d7736','#87964a','#79833a','#657732','#607037'];
    const at = (u,y,d) => {
        const [X,Z] = f.point(u,d);
        return [X,f.base+top+y,Z];
    };
    // Vary each tuft's silhouette and spread along both axes. The outer
    // leaves bend towards the curb and the inner ones towards the windows.
    const count = Math.ceil(w*5);
    for (let i=0; i<count; i++) {
        const u = lo+w*(i+.5)/count, d = .39+.088*((i*11)%6);
        const height = .26+.06*Math.sin(i*1.82)+.057*Math.cos(i*.71);
        for (let j=0; j<4; j++) {
            const end = u+.19*Math.sin(i+j*1.65), tip = d+.127*Math.cos(i+j*1.65);
            const h = height*(1+.22*Math.sin(j*3.4+i));
            batch.quad(at(u-.064,.007,d),at(u+.064,.007,d),at(end+.012,h,tip),at(end-.012,h,tip),green[(i+j)%5],'paint');
        }
    }
}

// Set the entrance back under the canopy. A short level landing crosses
// the grade, so the downhill riser has a little more concrete showing.
function entrance(ctx,batch,f,signs,x,step) {
    const grade = atGrade(ctx,f,x), landing = grade+.28, head = landing+2.12;
    const silver = '#9c9f95', bronze = '#79634e', black = '#151b20';
    const sign = (u,y,text,w,h,d) => {
        const [X,Z] = f.point(u,d);
        signs.push({text,x:X,y:f.base+y,z:Z,yaw:f.yaw,w,h,bg:'#101517',fg:'#fff6df',depth:.027,
            font: q => '400 '+q+'px Arial, sans-serif'});
    };
    // Two concrete treads and a dark mat. The backing wall is the same
    // sealed source solid as elsewhere in the hotel.
    const width = step-.14;
    f.box(x,grade-.16,width,landing-grade+.16,.815,.73,'#aaa99e');
    f.box(x,grade-.16,width,.297,1.15,.338,'#999990');
    f.box(x,landing,2.44,.009,.799,.647,black);
    const [X,Z] = f.point(x,.616);
    ctx.box(X,Z,width/2,.535,f.yaw,{prop:true,y:f.base+grade-.16,h:landing-grade+.16});
    f.box(x,landing,width,head-landing+.38,.116,.086,black);
    for (const s of [-1,1]) {
        const u = x+s*.534;
        const post = x+s*(width/2-.033);
        // Narrow fixed lights flank a pair of glass leaves. Let the
        // highlights show the profiles on the shaded side of Stewart.
        f.panel(x+s*1.4,landing+.047,.54,head-landing-.09,.132,'#445456','glazing');
        f.panel(u,landing+.047,.986,head-landing-.09,.142,'#26383e','glazing');
        for (const offset of [.036,1.064]) {
            f.box(x+s*offset,landing,.067,head-landing,.207,.11,frame);
            f.panel(x+s*offset,landing,.014,head-landing,.213,silver);
        }
        f.box(post,landing,.105,head-landing+.41,.321,.252,black);
        f.panel(post,landing,.024,head-landing+.41,.326,bronze);
        const [a,b] = f.point(x+s*.135,.263);
        batch.cyl(a,f.base+landing+.61,b,.016,.826,silver,'paint',8);
        for (const dy of [.675,1.37]) f.box(x+s*.135,landing+dy,.029,.025,.255,.119,silver);
    }
    // Warm vertical lights behind the dark door glass, seen through the
    // two central leaves. Keep the rail and pulls in front of the light.
    for (let i=0; i<13; i++) {
        const u = x-.69+i*.114;
        const top = head-.145-.048*(i%3), h = .065+.08*(1+Math.cos(i*1.7));
        f.panel(u,top,.006,head-top,.15,'#887050');
        f.panel(u,top-h,.016,h,.15,'#dfbd78','glow');
    }
    f.box(x,landing,width,.076,.237,.156,silver);
    f.box(x,head-.038,width,.078,.213,.131,black);
    f.panel(x,head+.043,width-.104,.344,.144,'#222f32','glazing');
    sign(x,head+.211,'1 1 0',.638,.296,.179);
    sign(x+step*.691,grade+1.35,'THE NEST   ↑',.832,.211,.194);
    const canopy = step+1.48, underside = head+.39;
    f.box(x,underside,canopy,.533,2.067,2.022,black);
    f.box(x,underside+.526,canopy+.071,.038,2.104,2.07,'#465156');
    f.box(x,underside-.02,canopy-.145,.025,2.013,1.891,'#584535');
    for (let i=-3; i<=3; i++) f.box(x+i*.69,underside-.037,.036,.018,2.021,1.894,black);
    for (const offset of [-1.74,-.345,.345,1.74]) {
        const [a,b] = f.point(x+offset,1.68);
        batch.cyl(a,f.base+underside-.043,b,.059,.03,'#ffe4b3','glow',10);
    }
    sign(x,underside+.264,'T H O M P S O N',canopy-.073,.492,2.079);
}

function lobby(ctx,batch,f,alongFirst,signs) {
    const n = alongFirst ? 8 : 9, step = f.span/n;
    f.box(f.span/2,-.71,f.span,sill+.71,.096,.089,dark);
    for (let i=0; i<n; i++) {
        const x = step*(i+.5), w = step-.114, floor = atGrade(ctx,f,x);
        const doors = !alongFirst && i===4;
        const dining = alongFirst && [2,3,5,6].includes(i);
        const lower = floor+.152, h = 3.43-lower;
        if (doors) {
            entrance(ctx,batch,f,signs,x,step);
        } else if (dining) {
            const [X,Z] = f.point(x,.153);
            shopPane(ctx,batch,X,f.base+lower,Z,f.yaw,w,h,6);
        } else {
            const curtain = alongFirst ? i!==0 : i===0;
            for (let j=-1; j<=1; j++) {
                const u = x+j*w/3, drawn = curtain && j!==-1;
                const tint = reflections[(i+2*j+6)%reflections.length];
                f.panel(u,lower,w/3,h,.151,drawn?'#93b2a1':tint,drawn?'drapes':'glazing');
            }
        }
        if (!doors) {
            f.panel(x,3.51,w,.61,.158,'#304140','glazing');
            f.box(x,3.415,step,.095,.236,.169,frame);
            f.box(x,lower-.064,w,.064,.215,.111,frame);
            for (const s of [-1,1]) {
                const u = x+s*w/6;
                f.box(u,lower,.043,4.09-lower,.203,.064,frame);
                f.panel(u,lower,.012,h,.207,'#8c9891');
            }
        }
        f.box(i*step,-.4,.125,sill+.4,.262,.209,frame);
    }
    f.box(f.span/2,4.094,f.span,.196,.312,.296,frame);
    if (alongFirst) garden(ctx,batch,f,5.53,f.span-.29);
    else garden(ctx,batch,f,.38,3.95);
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
            const clear = i%4===0 || f===stewart;
            f.panel(start+unit*(i+.5),sill+.1,unit-.071,firstPair-sill-.166,.152,
                clear?'#385156':'#bbbfab',clear?'glazing':'drapes');
        }
        f.box(mid,sill,w,.114,.384,.377,fascia);
        f.panel(mid,sill+.15,w,.087,.164,'#88a299','glazing');
    }
    lobby(ctx,batch,first,true,signs);
    lobby(ctx,batch,stewart,false,signs);
    // Close the exposed ends of both projected faces at the source corner.
    // The corner post and plate reach each return even from pavement level.
    const corner = d => [p[1],first.point(first.span,d),stewart.point(0,d)];
    batch.prism(corner(.264),base-.22,base+firstPair,frame,'paint');
    batch.prism(corner(.384),base+sill,base+sill+.114,fascia,'paint',{bottom:true});
    const group = batch.build('thompson-seattle',{castShadow:false,matOverrides:{
        glazing:glazingMaterial(),
        drapes:curtainMaterial(),'pp-shop':shopPaneMaterial(),
    }});
    group.add(signAtlas(signs,{name:'thompson-lobby',ppm:180,glow:.34,night:1.2}));
    ctx.add(group);
    return p => p.id===NEST || (p.kind==='hotel' && p.name===b.name && inPoly(p.x,p.z,b.poly));
}
