// Furnished window bays. Dimensions in metres, +Z faces the street. All
// surfaces, including stock on shelves, are triangles. The local shop lights
// are baked into vertex colours so a busy street needs no extra point lights.
import * as THREE from '../vendor/three.module.min.js';

export const BAY_W = 3.4, BAY_H = 2.4;
const WOOD = '#a36741', DARK = '#352523', BRASS = '#d49c55', CREAM = '#f5e6c9';
const STOCK = ['#c7833d','#ebcf98','#9b392c','#466664','#768e88','#5c4234','#e8dfc4','#3a4857'];
const PAINT = ['#275c51','#993f2c','#9c7357','#622b2f','#456242','#284c58','#783b26','#447480','#337d76','#475964','#534343','#27424a','#447570','#594237','#a76d4d','#506b58','#566778','#35414f'];
// A mapped tenant with order screens and a separate pickup window.
export const KOMO_KIOSK = PAINT.length, KOMO_SEATS = KOMO_KIOSK + 1, KOMO_PICKUP = KOMO_KIOSK + 2;
PAINT.push('#ffb825', '#a44930', '#364449');
export const GRILL = PAINT.length, DESSERT_CASE = GRILL+1, SHAWARMA = GRILL+2;
PAINT.push('#503c31','#b75832','#393735');
export const GROCERY = PAINT.length, PRODUCE = GROCERY+1;
PAINT.push('#ba5729','#35644b');
export const REFORMER = PAINT.length, TOWER = REFORMER+1;
PAINT.push('#282521','#584535');
export const SKIS = PAINT.length, BOOTS = SKIS+1, BOARDS = SKIS+2;
PAINT.push('#2a505d','#824433','#314661');
export const SHOWROOM = PAINT.length, SALES_DESK = SHOWROOM+1, SIDE_DISPLAY = SHOWROOM+2;
PAINT.push('#38536c','#254664','#344352');
export const LAYOUTS = PAINT.length;

// The 7.22 m continuous window on Strada Crișului shows a dark
// crossover in profile. Work in metres before scaling to the shared bay.
function sideDisplay({box,quad,distant}) {
    const scale=BAY_W/7.22, point=(x,y,z)=>[(x+.22)*scale,y,z];
    const block=(x,y,z,w,h,d,c,k)=>box((x+.22)*scale,y,z,w*scale,h,d,c,k);
    const ink='#131b24', paint='#37495a', rim='#b6c4d0', glass='#283846';
    block(0,.02,-1.21,4.75,.028,1.85,'#454952');
    block(0,.216,-1.16,4.48,.59,1.62,paint);
    block(0,.174,-1.16,4.49,.117,1.65,ink);
    block(0,.203,-.318,2.16,.056,.04,rim);
    // Successive sections from bonnet to rear hatch.
    const profile=[[-2.24,.806,.825],[-2.06,.85,.907],[-1.29,.885,.985],
        [-.428,.93,1.488],[.01,.943,1.542],[1.39,.965,1.514],
        [1.86,.985,1.442],[2.168,.97,1.13],[2.24,.806,.829]];
    const edge=(i,t,side=1)=>{
        const [x,y,h]=profile[i];
        return point(x,y+(h-y)*t,-1.16+side*(.814-.23*(h-y)*t));
    };
    for(let i=1;i<profile.length;i++){
        const a=i-1, b=i;
        quad(point(profile[a][0],.805,-.35),point(profile[b][0],.805,-.35),edge(b,0),edge(a,0),paint,.92);
        quad(edge(a,0),edge(b,0),edge(b,1),edge(a,1),i<3 || i===8 ? paint : ink,1);
        quad(edge(b,0,-1),edge(a,0,-1),edge(a,1,-1),edge(b,1,-1),ink,.8);
        quad(edge(a,1),edge(b,1),edge(b,1,-1),edge(a,1,-1),i===3 ? glass:paint,1.21);
        if(i>=3 && i<=7) {
            const pane=(j,t,dx)=>{
                const p=edge(j,t);
                p[0]+=dx*scale; p[2]+=.009;
                return p;
            };
            quad(pane(a,.08,.036),pane(b,.08,-.036),pane(b,.91,-.036),pane(a,.91,.036),glass,1.21);
        }
    }
    // The solid ends and far side keep the room closed when looking down
    // at the car through either end of the wide window.
    for(const [i,side] of [[0,1],[profile.length-1,-1]]){
        quad(edge(i,0,-side),edge(i,0,side),edge(i,1,side),edge(i,1,-side),paint,.85);
    }
    block(-2.244,.392,-1.16,.047,.341,1.051,rim);
    block(-2.277,.418,-1.16,.025,.29,.985,ink);
    for(const s of [-1,1]){
        block(-2.26,.617,-1.16+s*.666,.042,.136,.266,'#dce4ed',1.4);
        block(.482,1.535,-1.16+s*.53,1.85,.042,.054,rim);
        for(const x of [-.361,1.298]) block(x,1.469,-1.16+s*.53,.11,.066,.055,ink);
    }
    block(-2.115,.65,-.337,.302,.094,.044,'#e2ebec',1.5);
    block(2.089,.735,-.333,.34,.128,.052,'#ca3035');
    block(-.906,.883,-.286,.224,.112,.25,paint);
    for(const x of [-.112,1.066]) block(x,.811,-.336,.171,.034,.042,rim);
    if(!distant) for(const x of [-.941,.03,1.081]) block(x,.288,-.348,.012,.505,.011,ink);
    const n=distant ? 12:24;
    for(const x of [-1.454,1.421]){
        const arc=(i,r,z)=>point(x+r*Math.cos(2*Math.PI*i/n),.389+r*Math.sin(2*Math.PI*i/n),z);
        for(let j=0;j<n;j++){
            const k=j+1;
            quad(arc(j,.344,-.277),arc(j,.344,-.561),arc(k,.344,-.561),arc(k,.344,-.277),ink,.9);
            quad(arc(j,.344,-.277),arc(k,.344,-.277),arc(k,.232,-.277),arc(j,.232,-.277),ink,.75);
            quad(arc(j,.232,-.277),arc(k,.232,-.277),arc(k,.195,-.27),arc(j,.195,-.27),rim,1.2);
            quad(arc(j,.195,-.27),arc(k,.195,-.27),arc(k,.041,-.252),arc(j,.041,-.252),j%2 ? '#39434b':rim,1);
        }
        block(x,.348,-.27,.084,.082,.048,rim);
    }
    block(-2.9,0,-.815,.39,.044,.42,ink);
    block(-2.9,.044,-.815,.118,.78,.12,rim);
    block(-2.9,.824,-.815,.43,.288,.052,'#e5e9ec');
}

// The window is a shallow cutaway. Show the nose and cabin of a display
// car receding into the building, at the scale of a real shop window.
function dealership(showCar,{box,quad,distant}) {
    const ink='#162432', silver='#b7c6d4', paint='#426581', black='#12191f';
    box(0,1.76,-2.146,3.36,.06,.052,'#edf6ff',2);
    if (!showCar) {
        // Swatches behind the sales desk, a visitor chair and a monitor.
        const chips=[paint,'#b1b1ac','#922f2f','#4d5459','#ebebe1','#242f44'];
        box(-.57,.82,-2.1,1.92,.8,.09,ink);
        for (let j=0;j<6;j++) box(-1.17+.6*(j%3),.92+Math.floor(j/3)*.32,-2,.52,.254,.05,chips[j]);
        box(-.48,0,-1.2,1.65,.74,.59,'#45505b');
        box(-.48,.74,-1.2,1.78,.062,.7,'#f2f2f1');
        box(-.18,.802,-1.23,.077,.26,.07,ink);
        box(-.18,.939,-1.23,.54,.351,.06,black);
        box(-.18,.968,-1.192,.485,.293,.018,'#3a5970');
        box(.96,0,-.79,.54,.39,.59,ink);
        box(.96,.39,-.79,.59,.11,.62,'#957058');
        box(.96,.5,-1.05,.59,.37,.1,'#957058');
        return;
    }
    box(0,.012,-1.27,1.98,.021,1.73,'#454952');
    // Front fascia, grille surround, bumper, tyres, and a small specification stand.
    box(0,.215,-1.27,1.87,.514,1.71,paint);
    box(0,.151,-.49,1.83,.102,.196,black);
    box(0,.17,-.373,1.57,.035,.05,silver);
    box(0,.343,-.41,.928,.352,.074,silver);
    box(0,.361,-.365,.878,.317,.034,ink);
    if (!distant) for (let i=-6;i<=6;i++) box(.064*i,.372,-.34,.013,.29,.022,'#647c90');
    box(0,.274,-.316,.46,.107,.041,'#edf3fa');
    box(1.24,0,-.57,.32,.036,.32,ink);
    box(1.24,.036,-.57,.072,.66,.072,silver);
    box(1.24,.696,-.57,.334,.23,.052,'#eff0ed');
    for (const s of [-1,1]) {
        box(s*.698,.49,-.394,.392,.179,.069,black);
        box(s*.698,.539,-.35,.36,.088,.036,'#e3f1ff',1.8);
        box(s*.735,.315,-.398,.277,.072,.065,ink);
        box(s*.929,.935,-1.68,.233,.108,.17,paint);
        box(s*.914,.894,-1.68,.164,.041,.082,ink);
        const steps=distant ? 8 : 16;
        const wheel=(j,x,r)=>[s*x,.342+r*Math.sin(j*2*Math.PI/steps),-1.075+r*Math.cos(j*2*Math.PI/steps)];
        for (let j=0;j<steps;j++) {
            const a=s>0 ? j+1:j, b=s>0 ? j:j+1;
            quad(wheel(b,.719,.31),wheel(b,.955,.31),wheel(a,.955,.31),wheel(a,.719,.31),black,1);
            quad(wheel(a,.955,.31),wheel(b,.955,.31),wheel(b,.955,.203),wheel(a,.955,.203),black,.78);
            quad(wheel(a,.955,.203),wheel(b,.955,.203),wheel(b,.955,.031),wheel(a,.955,.031),silver,j%2 ? .49:1);
        }
        box(s*.95,.311,-1.075,.016,.062,.062,ink);
    }
    // Narrow the bonnet and roof as they recede. Join the rake of the
    // windscreen directly to the bonnet, keeping the dark side glass inset.
    const stations=[[-.415,.729,.935],[-.6,.852,.922],[-1.215,.906,.884],[-1.838,1.406,.725],[-2.17,1.426,.716]];
    for(let i=1;i<stations.length;i++){
        const [z,y,w]=stations[i-1], [v,h,r]=stations[i];
        const tint=i===3 ? '#334a60':paint;
        quad([-w,y,z],[w,y,z],[r,h,v],[-r,h,v],tint,1.18);
        quad([w,.727,z],[r,.727,v],[r,h,v],[w,y,z],i>2 ? ink:paint,.91);
        quad([-r,.727,v],[-w,.727,z],[-w,y,z],[-r,h,v],i>2 ? ink:paint,.82);
    }
}

export function shopGeometry(slot, distant = false) {
    let part = 0;
    const p = [], c = [], idx = [], parts = [], accent = PAINT[slot], colours = new Map();
    let state = slot + 123;
    const rand = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
    const stock = () => STOCK[Math.floor(rand() * STOCK.length)];
    // Warm radial pools around the pendant fittings, darker edges at the
    // junctions of walls and floor. Divide long surfaces to sample the light.
    function vertex(x,y,z,colour,k) {
        let rgb = colours.get(colour);
        if (!rgb) { rgb = new THREE.Color(colour); colours.set(colour, rgb); }
        const r = (Math.abs(x)-.89)**2 + (y-1.78)**2 + (z+1.22)**2;
        const light = k * (.51 + .72 / (.58 + r)) * (.64 + Math.min(.36, y)) * (1 - .16 * Math.abs(x));
        p.push(x,y,z); parts.push(part);
        c.push(rgb.r * light, rgb.g * light * .90, rgb.b * light * .76);
    }
    function quad(a,b,d,e,col,k) {
        const i = p.length / 3;
        for (const v of [a,b,d,e]) vertex(...v,col,k);
        idx.push(i,i+1,i+2,i,i+2,i+3);
    }
    // Box centre in plan, height measured from the bottom.
    function box(x,y,z,w,h,d,col,k=1) {
        // Keep the same silhouettes and material palette in the next block.
        // Cull small stock, handles and trim, never the window framing.
        if (distant && part !== 3 && part !== 6 && w < .18 && h < .23) return;
        const l=x-w/2, r=x+w/2, t=y+h, f=z+d/2, b=z-d/2;
        const A=[l,y,f], B=[r,y,f], C=[r,t,f], D=[l,t,f], E=[l,y,b], F=[r,y,b], G=[r,t,b], H=[l,t,b];
        quad(A,B,C,D,col,k);
        if (!distant) quad(F,E,H,G,col,k*.72);
        quad(E,A,D,H,col,k*.78); quad(B,F,G,C,col,k*.61);
        quad(D,C,G,H,col,k*1.34); quad(E,F,B,A,col,k*.44);
    }
    // Ruled rings with independently adjustable radii. Closed top and base.
    function lathe(x,y,z,profile,col,aspect=1,sides=8,k=1) {
        if (distant) {
            const r = Math.max(...profile.map(pair => pair[1]));
            if (r < .09) return;
            box(x,y+profile[0][0],z,r*1.75,profile.at(-1)[0]-profile[0][0],r*aspect*1.75,col,k);
            return;
        }
        const start=p.length/3;
        for (const [dy,r,band=col] of profile) for(let j=0;j<sides;j++) {
            const a=2*Math.PI*j/sides;
            vertex(x+r*Math.cos(a),y+dy,z+r*aspect*Math.sin(a),band,k*(.84+.16*Math.sin(a)-.22*Math.cos(a)));
        }
        const end=start+sides*(profile.length-1);
        for (let j=0;j<sides;j++) {
            const next=(j+1)%sides;
            for(let base=start;base<end;base+=sides) {
                // Duplicate rings mark a hard colour boundary, with no
                // overlapping label shell to shimmer through the bottle.
                const i = (base-start)/sides;
                if (profile[i][0]===profile[i+1][0] && profile[i][1]===profile[i+1][1]) continue;
                const a=base+j,b=base+next;
                idx.push(a,a+sides,b, b,a+sides,b+sides);
            }
            if(j>0 && j<sides-1) idx.push(start,start+j,start+next,end,end+next,end+j);
        }
    }
    const pot=(x,y,z,r,h,col)=>lathe(x,y,z,[[0,r*.7],[h*.87,r],[h,r*.95]],col);
    function plant(x,y,z,s,flower=false) {
        pot(x,y,z,.13*s,.22*s,'#b86b48');
        if (distant) {
            box(x,y+.21*s,z,.32*s,.43*s,.3*s,'#719550');
            for(let i=0;i<9;i++) rand(); // keep subsequent stock identical
            return;
        }
        for(let i=0;i<9;i++){
            const a=i*2.4, X=x+Math.sin(a)*.23*s, Z=z+Math.cos(a)*.2*s, Y=y+s*(.48+.27*rand());
            const col=i%2?'#476128':'#719550', r=.045*s;
            const base=[x,y+s*.16,z], tip=[X,Y,Z], L=[(X+x)/2-r,Y-.16*s,(Z+z)/2], R=[(X+x)/2+r,Y-.18*s,(Z+z)/2];
            quad(base,R,tip,L,col,1.3); quad(base,L,tip,R,col,.8);
            if(flower) lathe(X,Y,Z,[[-r,.015],[0,r*1.4],[r,r*.7]],['#e15756','#f2b54d','#efe0c7','#ec8a96'][i%4],1,5,1.68);
        }
    }
    function bottle(x,y,z,h,col) {
        const r=h*.15;
        lathe(x,y,z,[[0,r],[h*.15,r],[h*.15,r,CREAM],[h*.47,r,CREAM],
            [h*.47,r],[h*.64,r],[h*.78,r*.41],[h,r*.4]],col,1,7);
    }
    function loaf(x,y,z,r) {
        lathe(x,y,z,[[0,r*.74],[r*.34,r],[r*.63,r*.7],[r*.71,r*.35]],'#d88b39',.77,8,1.23);
        for(const a of [-1,0,1]) box(x+a*r*.27,y+.65*r,z,.012,r*.07,r*.5,'#fff0c2');
    }
    function shelf(x,y,z,w) {
        box(x,y-.042,z,w,.042,.316,WOOD);
        if (!distant) box(x,y-.026,z+.156,w,.022,.022,BRASS);
        box(x,y-.062,z+.126,w*.95,.017,.025,'#ffda95',3.6);
    }
    // Make the border and picture out of adjacent faces. Superimposing
    // thin boxes here made the backing show through the mat at a distance.
    function panel(x,y,z,w,h,col,frame,side=0) {
        const point = (u,v,d) => [x+(side?-side*d:u),y+v,z+(side?side*u:d)];
        function ring(inset,depth) {
            const r=w/2-inset, b=inset, t=h-inset;
            return [point(-r,b,depth),point(r,b,depth),point(r,t,depth),point(-r,t,depth)];
        }
        const edge = Math.min(.046,w*.09,h*.1), mat = edge*1.95;
        const outer = ring(0,0), front = ring(0,.054), inner = ring(edge,.054), print = ring(mat,.044);
        if (distant) { quad(...front,col,1); return; }
        for(let i=0;i<4;i++) {
            const j=(i+1)%4;
            quad(outer[i],outer[j],front[j],front[i],frame,.65);
            quad(front[i],front[j],inner[j],inner[i],frame,1);
            quad(inner[i],inner[j],print[j],print[i],CREAM,1);
        }
        quad(...print,col,1);
    }
    function cabinet(x,z,w,h,d) {
        box(x,0,z-.035,w,h,d-.07,DARK);
        for(let i=-1;i<=1;i++) {
            const u=x+i*w*.317;
            box(u,.039,z+d/2-.022,w*.307,h-.086,.084,accent);
            box(u,h-.132,z+d/2+.046,w*.11,.021,.052,BRASS);
        }
        box(x,h-.027,z,w+.06,.054,d+.10,CREAM);
    }
    // Only inward faces meet the opening. Box end caps would lie on the
    // solid facade at z=0, or project through it at the floor and ceiling.
    const strips = distant ? 2 : 10, width = BAY_W / strips;
    const komo = slot===KOMO_KIOSK || slot===KOMO_SEATS || slot===KOMO_PICKUP || slot===GRILL;
    const dealer = slot===SHOWROOM || slot===SALES_DESK || slot===SIDE_DISPLAY;
    const rear = -2.19, backPaint = dealer?'#88929e':slot===3 || slot===13?'#654333':slot===8?'#ecf3e9':slot===11 || slot===17 || komo?'#343a40':slot===12?'#80968c':slot===15?'#98806c':'#dabc98';
    for(let i=0;i<strips;i++) {
        const l=i*width - BAY_W*.5, r=l+width;
        quad([l,0,0],[r,0,0],[r,0,rear],[l,0,rear],dealer ? (i%2?'#93989d':'#9ea4aa') : i%2?'#9c744e':'#8e6544',1.34);
        quad([l,BAY_H,rear],[r,BAY_H,rear],[r,BAY_H,0],[l,BAY_H,0],'#beb1a0',.44);
        quad([l,0,rear],[r,0,rear],[r,BAY_H,rear],[l,BAY_H,rear],backPaint,1);
    }
    for(const s of [-1,1]) {
        const x=s*BAY_W/2, a=s>0?rear:0, b=s>0?0:rear;
        quad([x,0,a],[x,0,b],[x,BAY_H,b],[x,BAY_H,a],dealer ? '#ccd1d6':'#b3997c',s>0?.78:.61);
        if (slot===6 || slot===12 || slot===16 || slot===10) {
            for(const z of [-1.55,-.68]) panel(s*1.69,.81,z,.56,.76,accent,WOOD,s);
        }
        if (dealer || komo || slot===GROCERY || slot===PRODUCE || slot===REFORMER || slot===TOWER ||
            slot===SKIS || slot===BOOTS || slot===BOARDS) {
            box(s*.84,2.33,-1.06,1.36,.07,.24,'#242f34');
            box(s*.84,2.30,-1.06,1.29,.03,.19,'#fff1da',4);
            continue;
        }
        part=4;
        box(s*.89,1.98,-1.14,.016,.42,.016,DARK);
        lathe(s*.89,1.82,-1.14,[[0,.164],[.09,.12],[.16,.038]],slot===8?CREAM:BRASS,1,12);
        lathe(s*.89,1.8,-1.14,[[0,.095],[.02,.154]],'#ffe6af',1,12,5);
        part=0;
    }
    if (slot===SIDE_DISPLAY) {
        sideDisplay({box,quad,distant});
    } else if (dealer) {
        dealership(slot===SHOWROOM,{box,quad,distant});
    } else if (slot===SKIS || slot===BOARDS) {
        // Upright boards on a rack. The tips curve toward the window,
        // with waisted edges and bindings clear of the face.
        const ski=slot===SKIS, rail='#273036', radius=ski ? .085 : .23;
        const colours=['#2e6979','#c34b2e','#eba845','#253949','#779784'];
        box(0,0,-.96,2.92,.19,.63,rail);
        box(0,.19,-.97,2.88,.035,.59,'#b88055');
        for(const x of [-1.34,1.34]) box(x,.21,-1.18,.043,1.33,.043,rail);
        for(const y of [.33,1.44]) box(0,y,-1.18,2.74,.08,.07,rail);
        for(let j=0;j<5;j++) for(let k=0;k<(ski?2:1);k++){
            const x=(j-2)*.555+(ski?(k-.5)*.204:0), z=-1.06;
            const h=(ski?1.86:1.72)-Math.abs(j-2)*.073, ink=colours[j];
            const profile=[[0,.53,.035],[.06,1,0],[h*.45,.81,0],[h-.18,1,0],[h-.055,.88,.065],[h,.43,.102]];
            if (distant) box(x,.225,z,radius*1.8,h,.046,ink);
            else {
                const pair=([y,r,d],offset)=>[x+offset*radius*r,.225+y,z+d];
                for(let i=1;i<profile.length;i++){
                    const a=profile[i-1], b=profile[i];
                    quad(pair(a,-1),pair(a,1),pair(b,1),pair(b,-1),i===2?ink:i===3?accent:CREAM,1);
                }
                box(x,h-.12,z+.012,radius*1.67,.043,.018,CREAM);
            }
            for (const y of (ski ? [.81,1.075] : [.75,1.29])) {
                box(x,y,z+.048,radius*1.27,.091,.107,rail);
                if(!distant) box(x,y+.044,z+.103,radius*1.03,.039,.077,'#adafa9');
            }
        }
    } else if (slot===BOOTS) {
        cabinet(0,-.74,2.2,.51,.55);
        for(let j=0;j<3;j++){
            const y=.53+j*.49, z=j?-1.68:-.7;
            if (j) shelf(0,y,z,2.94);
            for(let i=0;i<4;i++){
                const x=(i-1.5)*(j ? .65 : .51), col=stock();
                box(x,y+.019,z,.29,.118,.41,'#272626');
                box(x,y+.13,z+.054,.274,.085,.32,col);
                lathe(x,y+.17,z-.06,[[0,.139],[.066,.118],[.218,.14],[.236,.14,'#312f34']],col,1,7);
                if (!distant) for(const h of [.09,.147]) box(x,y+.17+h,z+.063,.205,.028,.047,CREAM);
            }
        }
    } else if (slot===REFORMER || slot===TOWER) {
        // Floreasca, Strada Turbinei 16. The two machines share a carriage
        // and rails. The tower has a taller frame with a spring bar.
        const tower=slot===TOWER, steel='#aba49a', pad='#292929', beech='#c4aa8f';
        panel(0,.38,-2.18,2.78,1.8,tower?'#766e65':'#938b81',accent);
        for (const x of [-1.53,1.53]) box(x,.12,-2.09,.046,2.16,.032,'#ffd599',3.4);
        for(const s of [-1,1]) {
            const z=-.98+s*.345;
            for (const x of [-1.06,1.06]) {
                box(x,0,z,.096,.32,.084,beech);
                box(x,0,z,.103,.042,.091,pad);
            }
            box(0,.28,z,2.34,.14,.082,beech);
            box(0,.42,z,2.29,.032,.045,steel);
            box(-.61,.57,-.98+s*.206,.134,.18,.105,pad);
            box(.97,.42,z,.047,.52,.046,steel);
            box(-1.08,.42,z,.047,tower?1.48:.35,.046,steel);
        }
        for (const x of [-1.13,1.13]) box(x,.28,-.98,.08,.14,.61,beech);
        box(-.14,.44,-.98,1.26,.14,.681,pad);
        box(-.88,.445,-.98,.22,.16,.33,pad);
        box(.97,.915,-.98,.075,.076,.76,pad);
        for(let i=0;i<4;i++) box(.785,.37,-1.17+.126*i,.6,.024,.025,i%2?steel:'#a4553c');
        if(tower) {
            box(-1.08,1.86,-.98,.046,.05,.72,steel);
            for(const s of [-1,1]) box(-1.08,1.21,-.98+s*.248,.018,.66,.018,pad);
            box(-1.08,1.17,-.98,.061,.071,.55,beech);
            for(let i=0;i<3;i++) lathe(.68+i*.26,0,-1.78,[[0,.095],[.75+.085*i,.095]],i===1?pad:accent);
        } else {
            plant(-1.37,0,-1.63,1.41);
            lathe(1.15,0,-1.65,[[0,.12],[.09,.25],[.27,.32],[.45,.25],[.54,.12]],'#917e71',1,12);
        }
    } else if (komo) {
        const steel = '#343c42', white = '#fff9ed', gold = slot===GRILL?'#eb642b':'#ffb825', oak = '#c99660';
        // Recessed menu panels and floor-standing ordering terminals.
        function menu(x,y,z,w,h) {
            box(x,y,z,w,h,.085,steel);
            box(x,y+.06*h,z+.058,.9*w,h*.88,.032,white,1.12);
            box(x,y+h*.78,z+.088,w*.90,h*.16,.032,gold,1.22);
            if (distant) return;
            // A small meal pictogram and two order buttons. Keep artwork
            // in one plane with disjoint strokes to avoid depth flicker.
            function strip(u,v,a,b,colour) {
                const l=x+w*u, r=l+w*a, low=y+h*v, high=low+h*b, f=z+.112;
                quad([l,low,f],[r,low,f],[r,high,f],[l,high,f],colour,1.22);
            }
            const red='#bb3f29', bun='#dc8330';
            strip(-.34,.32,.42,.065,bun);
            strip(-.36,.39,.46,.068,'#57362a');
            strip(-.35,.46,.44,.04,'#699337');
            strip(-.34,.50,.42,.075,bun);
            strip(-.30,.575,.34,.033,bun);
            strip(-.24,.608,.22,.019,bun);
            strip(.15,.32,.20,.18,red);
            for(let j=0;j<4;j++) strip(.155+j*.049,.50,.038,.118+.055*Math.sin(j*1.75),gold);
            strip(-.29,.84,.43,.036,steel);
            strip(-.29,.70,.34,.024,steel);
            strip(-.29,.657,.49,.014,steel);
            strip(-.34,.13,.30,.095,'#126058');
            strip(.04,.13,.30,.095,red);
        }
        if (slot===KOMO_KIOSK) {
            // KOMO Plaza. White double-post kiosk and a separate payment
            // unit on the right, as seen in the restaurant photograph.
            for(let i=-7;i<=7;i++) box(i*.195,.05,-2.12,.17,1.23,.10,oak);
            box(0,1.28,-2.12,3.06,.075,.16,'#614833');
            for (const x of [-1.04,0,1.04]) {
                box(x,1.355,-2.12,.085,.94,.09,'#704e33');
                box(x,2.28,-1.61,.24,.04,.22,white,1.6);
            }
            for (const x of [-.69,.69]) {
                box(x,0,-.94,.54,.033,.45,steel);
                for(const dx of [-.108,.108])box(x+dx,.033,-.94,.054,.847,.078,white);
                box(x,.84,-.956,.609,1.174,.135,white);
                menu(x,.89,-.854,.54,1.012);
                box(x,1.922,-.878,.298,.078,.038,'#252323');
                box(x+.49,0,-.79,.347,.769,.418,white);
                box(x+.49,.769,-.79,.355,.129,.42,steel);
                if(distant)continue;
                box(x+.49,.798,-.569,.18,.041,.013,'#060809');
                box(x+.49,.898,-.753,.186,.075,.191,'#192329');
                box(x+.49,.973,-.753,.14,.008,.139,'#8fc4cd',1.3);
                box(x+.489,.898,-.978,.347,.168,.027,white);
                box(x+.38,.693,-.558,.057,.072,.038,'#bd3d2a');
            }
        } else if (slot===KOMO_SEATS) {
            box(0,.46,-1.90,3.18,.65,.30,accent);
            box(0,0,-1.74,3.18,.46,.63,'#76402c');
            box(0,.42,-1.68,3.20,.09,.64,oak);
            for(const x of [-.90,.90]) {
                lathe(x,0,-1,[[0,.26],[.055,.24],[.08,.049],[.72,.049]],steel);
                box(x,.72,-1,1.03,.065,.69,white);
                pot(x+.24,.785,-1,.049,.14,white);
                lathe(x,0,-.34,[[0,.22],[.047,.20],[.06,.044],[.42,.044],[.43,.21],[.49,.21]],gold,1,12);
                panel(x,1.33,-2.16,1.20,.75,oak,steel);
            }
        } else if (slot===GRILL) {
            for (const x of [-.96,0,.96]) menu(x,1.49,-2.05,.94,.65);
            cabinet(0,-.92,3.02,.94,.64);
            box(-.82,.967,-.94,.48,.34,.23,steel);
            box(-.82,1.01,-.807,.43,.26,.05,'#577575');
            for (const x of [.04,.83]) {
                box(x,.967,-.91,.73,.037,.45,'#ece4d0');
                lathe(x-.105,1.004,-.91,[[0,.135],[.06,.146],[.064,.16,'#648338'],[.135,.15,'#58301b'],
                    [.15,.165,'#dc993e'],[.185,.14],[.24,.081],[.25,.03]],'#d28238',1,10);
                pot(x+.17,1.004,-.91,.084,.25,CREAM);
            }
        } else {
            for (const x of [-.94,0,.94]) menu(x,1.48,-2.05,.92,.61);
            cabinet(-.24,-.93,2.36,.96,.65);
            box(-.24,.62,-.558,2.30,.12,.05,gold);
            for (const x of [-.90,.17]) {
                box(x,.987,-.88,.21,.28,.15,oak);
                box(x,1.267,-.88,.22,.049,.14,'#b9824b');
                pot(x+.21,.987,-.82,.054,.16,white);
            }
        }
    } else if (slot===GROCERY || slot===PRODUCE) {
        // Deep chilled cabinet and dry goods shelving. A row of stock becomes
        // a single carton group at distance, keeping the shop occupied.
        const produce = slot===PRODUCE, side = produce ? -1 : 1;
        const steel = '#364448', white = '#ebf2eb';
        const goods = ['#b94831','#366b54','#dad4ac','#5392a2','#ecae45','#834434'];
        const fridge = 1.04*side;
        box(fridge,0,-1.95,1.04,2.17,.28,steel);
        for (const s of [-1,1]) box(fridge+s*.49,0,-1.61,.06,2.17,.4,steel);
        box(fridge,1.94,-1.61,.92,.23,.4,white,1.7);
        box(fridge,0,-1.61,.92,.19,.4,steel);
        for (let j=0;j<5;j++) {
            const y=.25+j*.33, col=goods[j];
            box(fridge,y-.056,-1.61,.92,.056,.4,white,1.32);
            if (distant) box(fridge,y,-1.58,.82,.24,.14,col);
            else for (let i=-2;i<=2;i++) bottle(fridge+i*.17,y,-1.56,.266,i<1?col:goods[j+1]);
        }
        for (let j=0;j<4;j++) {
            const y=.43+j*.435;
            shelf(-.55*side,y,-1.96,1.88);
            for (let i=0;i<4;i++) {
                const x=(-1.22+i*.45)*side, col=goods[(i+2*j)%goods.length], h=.24+.09*((i+j)%2);
                if (distant) box(x,y,-1.94,.41,h,.2,col);
                else for (const dx of [-.105,.105]) {
                    box(x+dx,y,-1.94,.19,h,.2,col);
                    box(x+dx,y+h*.53,-1.832,.14,.064,.014,CREAM);
                }
            }
        }
        if (produce) {
            for (let row=0;row<2;row++) for (let i=-1;i<=1;i++) {
                const x=i*.92, z=-.5-row*.58, y=.53+row*.27;
                box(x,0,z,.83,y,.5,accent);
                for(const h of [-.13,-.04]) box(x,y+h,z+.26,.87,.076,.036,WOOD);
                const col = ['#81a534','#feb335','#bc3f2b'][(i+1+row)%3];
                if (distant) box(x,y,z,.72,.14,.38,col);
                else for(let k=-2;k<=2;k++) for(const dz of [-.1,.1]) {
                    lathe(x+k*.155,y,z+dz,[[0,.04],[.072,.075],[.14,.044]],col,1,6,1.45);
                }
            }
        } else {
            cabinet(-.33,-.65,2.38,.79,.57);
            box(-.33,.44,-.283,2.29,.23,.028,CREAM);
            box(.44,.82,-.65,.08,.27,.09,steel);
            box(.44,1.04,-.65,.45,.26,.075,steel);
            box(.44,1.075,-.603,.36,.18,.016,'#86d5cd',1.45);
            for(let j=0;j<4;j++) box(-1.26+j*.238,.82,-.58,.207,.21,.21,goods[j]);
        }
    } else if (slot===DESSERT_CASE) {
        cabinet(0,-.84,2.9,.66,.78);
        for (const y of [.69,1.02,1.35]) {
            box(0,y,-.84,2.87,.04,.65,CREAM);
            box(0,y+.04,-.526,2.87,.041,.03,BRASS);
            for (const x of [-1.38,1.38]) box(x,y+.04,-.55,.036,.29,.036,BRASS);
            if (distant) {
                box(0,y+.04,-.78,2.62,.16,.40,y===1.02?'#d38a43':'#64362c');
            } else for(let i=-5;i<=5;i++) {
                const x = i*.236, light = (i+6)%4===0 || (y===1.02 && i>0);
                for (const z of [-.71,-.98]) {
                    box(x,y+.04,z,.206,.132,.21, light?'#ca8744':'#673626');
                    box(x,y+.172,z,.213,.023,.215, i%3===0?'#f0d6ad':light?'#d5a757':'#42291e');
                }
            }
        }
        for (const x of [-.9,0,.9]) {
            shelf(x,1.75,-2,.87);
            for (const s of [-.22,.22]) box(x+s,1.75,-2,.39,.27,.26,s>0?'#fa943c':'#fff1d5');
        }
    } else if (slot===SHAWARMA) {
        const steel='#989b9a';
        for(const x of [-.96,0,.96]) {
            panel(x,1.87,-2.16,.92,.46,'#232121',steel);
            for(let i=0;i<4;i++) box(x,1.986+i*.06,-2.09,.58-i*.044,.022,.02,i===3?'#e29948':CREAM);
        }
        cabinet(0,-.83,3.04,.85,.62);
        for (const x of [-.81,.81]) {
            box(x,.877,-1.66,.81,.056,.61,steel);
            box(x,1.75,-1.71,.79,.063,.58,steel);
            box(x,.933,-1.9,.64,.817,.12,'#e45c2c',1.4);
            lathe(x,.933,-1.56,[[0,.024],[.817,.024]],steel);
            lathe(x,1,-1.56,[[0,.13],[.13,.17],[.27,.18,'#af6936'],[.45,.22],[.62,.26,'#ce804c'],[.68,.195]],'#8f502a',1,12);
            for (let i=-1;i<=1;i++) {
                box(x+i*.43,.877,-.81,.41,.077,.40,steel);
                box(x+i*.43,.954,-.81,.35,.08,.34,['#719243','#ca492b','#e7be6f'][i+1]);
            }
        }
    } else if (slot===11 || slot===17) { // bookmakers: monitors, a staffed counter or terminals
        for(const x of [-.98,0,.98]) {
            panel(x,1.34,-2.16,.90,.55,'#23414d','#1e2229');
            for(let i=0;i<3;i++) for (const a of [-1,1])
                box(x+a*.18,1.49+i*.10,-2.066,i===1?.22:.29,.035,.052,i===2?'#e2b858':'#82a89e');
        }
        if (slot===11) {
            cabinet(-.38,-1.12,2.37,.94,.55);
            for (const x of [-1.07,.26]) {
                box(x,.958,-1.18,.045,.21,.06,DARK);
                box(x,1.06,-1.2,.41,.26,.06,'#292b31');
            }
            box(1.17,0,-1.95,.7,2.04,.22,DARK);
        } else for(const x of [-1,0,1]){
            box(x,0,-1.44,.56,.70,.42,DARK);
            panel(x,.71,-1.54,.57,.54,'#6d91a4',DARK);
            lathe(x,0,-.75,[[0,.22],[.055,.16],[.07,.043],[.51,.043],[.52,.19],[.6,.19]],'#745545');
        }
    } else if(slot===12) { // service bay
        for(const y of [.83,1.22,1.62]) {
            shelf(-.54,y,-1.92,1.95);
            for(let i=0;i<9;i++) bottle(-1.38+.21*i,y,-1.93,.22+.09*rand(),stock());
        }
        cabinet(-.47,-1.09,2.18,.95,.61);
        for(const x of [-1.08,-.37,.34]) {
            lathe(x,0,-.47,[[0,.19],[.05,.18],[.07,.04],[.63,.04]],BRASS);
            lathe(x,.63,-.47,[[0,.18],[.07,.175]],accent);
            pot(x,.98,-1.09,.067,.11,CREAM);
        }
        plant(1.14,0,-1.6,1.9);
    } else if(slot===13) { // upholstered banquette and a shared rectangular table
        box(0,.05,-1.73,2.77,.42,.66,accent);
        for(let j=-2;j<=2;j++) box(j*.55,.46,-1.99,.539,.63,.19,'#33514c');
        box(0,.72,-1.03,2.32,.056,.76,WOOD);
        for(const x of [-.9,.9]) box(x,0,-1.06,.085,.72,.58,DARK);
        for(const x of [-.77,0,.77]) {
            lathe(x,.78,-.95,[[0,.14],[.022,.18]],CREAM);
            bottle(x+.27,.78,-1.18,.33,'#49523c');
        }
        for(let i=-6;i<=6;i++) box(i*.212,1.17,-2.12,.061,.91,.11,WOOD);
    } else if(slot===14) { // staggered plinths
        for(const i of [-1,0,1]) {
            const y=.85-i*.21,z=-.93+i*.34;
            box(i*.72,0,z,.63,y,.61,'#ddc29f');
            pot(i*.72,y,z,.20,.43,stock());
        }
        panel(.44,1.12,-2.16,1.6,.79,'#68544c',BRASS);
        plant(-1.19,0,-1.77,1.93);
    } else if(slot===15) { // lobby with timber screens, a reception desk and planting
        for(let j=-7;j<=0;j++) box(j*.21,0,-2.09,.102,2.4,.14,WOOD);
        box(.83,0,-2.09,1.15,2.08,.19,DARK);
        box(.83,.07,-1.95,.98,1.94,.11,'#536967');
        box(.49,.76,-1.84,.03,.38,.12,BRASS);
        cabinet(-.65,-1.28,1.59,.96,.58);
        pot(-.37,1,-1.24,.086,.14,accent);
        plant(1.22,0,-.79,1.95);
    } else if(slot===16) { // shelving with a low window display
        for(let j=0;j<4;j++) {
            const y=.22+j*.49;
            shelf(.42,y,-1.93,2.14);
            for(let i=0;i<6;i++) box(-.45+i*.35,y,-1.91,.285,.22+.22*rand(),.25,stock());
        }
        cabinet(.42,-.71,1.78,.45,.66);
        for(let i=0;i<5;i++) box(-.18+i*.3,.485,-.7,.21,.15+.18*rand(),.24,stock());
        plant(-1.15,0,-1.32,2.15);
    } else if (slot===2) { // rail, coats, shoes and folded knitwear
        box(0,1.92,-1.78,2.94,.033,.035,BRASS);
        for(const x of [-1.41,1.41]) box(x,0,-1.78,.025,1.93,.03,DARK);
        for(let i=0;i<9;i++){
            const x=-1.19+i*.29, col=stock(), bottom=.37+rand()*.4;
            box(x,1.78,-1.78,.016,.14,.018,BRASS);
            lathe(x,bottom,-1.78,[[0,.14],[.36,.109],[1.61-bottom,.137],[1.79-bottom,.059]],col,1.36,6);
            box(x,bottom,-1.593,.014,1.68-bottom,.018,DARK);
        }
        part=1;
        cabinet(-.59,-.57,1.54,.48,.58);
        for(const x of [-1,-.57,-.14]) for(let i=0;i<4;i++) box(x,.51+i*.077,-.53,.36,.072,.3,stock());
        part=2;
        plant(1.23,0,-.69,1.65);
    } else if(slot===6 || slot===10) { // bistro seating or salon stations
        for(const s of [-1,1]){
            part=0;
            const x=s*.81;
            panel(x,.72,-2.16,1.07,1.23,slot===10?'#9ab0ba':accent,BRASS);
            if(slot===6){
                part=5;
                lathe(x,.76,-.98,[[0,.49],[.05,.49]],CREAM,1,14);
                box(x,0,-.98,.09,.76,.09,DARK);
                plant(x,.81,-.98,.63,true);
                for(const a of [-1,1]) {
                    pot(x+a*.29,.815,-.94,.057,.118,CREAM);
                    lathe(x+a*.31,.812,-1.16,[[0,.105],[.019,.14]],CREAM);
                }
            } else {
                cabinet(x,-1.87,1.31,.63,.38);
                for(let i=0;i<4;i++) bottle(x-.5+i*.113,.66,-1.82,.23,stock());
            }
            for(const a of (slot===10?[0]:[-1,1])){
                const X=x+a*.56, z=slot===10?-.79:-.91;
                lathe(X,0,z,[[0,.234],[.04,.23],[.055,.045],[.43,.045]],'#6c6663');
                box(X,.43,z,.46,.106,.45,accent);
                box(X+a*.19,.498,z+(a?0:.19),a?.088:.46,.47,a?.45:.088,accent);
            }
        }
    } else {
        cabinet(0,-1.95,3.15,.48,.38);
        for(const s of [-1,1]){
            const x=s*.794;
            for(const edge of [-.777,.777])box(x+edge,.51,-2,.04,1.61,.3,DARK);
            for(let j=0;j<4;j++){
                const y=.54+j*.408;
                shelf(x,y,-1.956,1.55);
                const n=[7,5,0,10,3,12,0,5,9,7][slot];
                for(let i=0;i<n;i++){
                    const u=x+(i-(n-1)/2)*1.42/n, z=-1.948+rand()*.045;
                    if(slot===3) bottle(u,y,z,.25+.1*rand(),['#546737','#96352b','#a96f31'][i%3]);
                    else if(slot===1) loaf(u,y,z,.12);
                    else if(slot===4) plant(u,y,z,.485,true);
                    else if(slot===7 || (slot===0 && j%2===1)) pot(u,y,z,.085,.139+rand()*.095,stock());
                    else {
                        const h=.18+rand()*.18,w=1.27/n,col=slot===8?'#eeeeec':stock();
                        // At street-block distance the label is about one
                        // pixel. Keep the carton volume and its seeded tint.
                        if (distant) box(u,y,z,w,h,.173,col);
                        else {
                            box(u,y,z,w,h*.58,.173,col);
                            box(u,y+h*.58,z,w,.037,.173,slot===8?accent:CREAM);
                            box(u,y+h*.58+.037,z,w,h*.42-.037,.173,col);
                        }
                    }
                }
            }
        }
        if(slot===4) {
            for(let i=-2;i<3;i++) plant(i*.61,0,i%2?-.46:-.89,1.2+rand()*.72,true);
        } else {
            part=1;
            cabinet(-.32,-.628,2.13,.67,.61);
            if(slot===0){
                box(-.62,.7,-.64,.86,.39,.4,'#b54234');
                box(-.62,.69,-.42,.77,.3,.045,'#524843');
                box(-.62,.93,-.384,.8,.063,.06,'#dbb770');
                for(let i=-1;i<=1;i++) {
                    pot(-.62+i*.23,.70,-.32,.067,.098,CREAM);
                    pot(-.62+i*.2,1.09,-.62,.073,.083,CREAM);
                }
                box(.152,.71,-.58,.23,.35,.27,DARK);
                lathe(.152,1.06,-.58,[[0,.062],[.16,.134],[.18,.134]],'#a88661');
            } else {
                for(let i=0;i<5;i++) {
                    const x=i*.39-1.09;
                    if(slot===1) {
                        box(x,.699,-.62,.384,.024,.55,'#834931');
                        for(const z of [-.48,-.76]) loaf(x,.723,z,.17);
                    }
                    else if(slot===3) bottle(x,.701,-.622,.32+rand()*.16,stock());
                    else if(slot===7) pot(x,.7,-.62,.14,.21+rand()*.23,stock());
                    else if(slot===5) for(let j=0;j<=i;j++)box(x,.7+j*.057,-.582,.31,.051,.28,stock());
                    else {
                        const h=.18+rand()*.25;
                        const col=slot===8?'#dce9db':stock();
                        box(x,.7,-.55,.255,h*.55,.231,col);
                        box(x,.7+h*.55,-.55,.255,.052,.231,slot===8?accent:CREAM);
                        box(x,.752+h*.55,-.55,.255,h*.45-.052,.231,col);
                    }
                }
            }
            part=2;
            plant(1.23,0,-.79,1.59);
            part=0;
            if(slot===8){
                box(0,1.26,-1.475,.55,.19,.077,'#41ce89',1.8);
                box(0,1.08,-1.47,.19,.55,.078,'#41ce89',1.8);
                box(0,1.63,-1.47,.024,.77,.02,BRASS);
            }
        }
    }
    part=0;
    // Recess the frame behind the glass. Rails meet the jambs, and the
    // sliding mullion stops at each rail instead of sharing its front face.
    const jamb=.057, rail=.06, transom=1.946, frameZ=-.073, frameDepth=.096;
    for(const s of [-1,1]) box(s*(BAY_W-jamb)/2,0,frameZ,jamb,BAY_H,frameDepth,DARK);
    part=6;
    for(const y of [0,transom,BAY_H-rail])box(0,y,frameZ,BAY_W-2*jamb,rail,frameDepth,DARK);
    part=3;
    box(-.28,rail,frameZ,.047,transom-rail,frameDepth,DARK);
    box(-.28,transom+rail,frameZ,.047,BAY_H-transom-2*rail,frameDepth,DARK);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
    geometry.setAttribute('furnishing',new THREE.Uint8BufferAttribute(parts,1));
    geometry.setIndex(idx); geometry.computeVertexNormals(); geometry.computeBoundingSphere();
    return geometry;
}
