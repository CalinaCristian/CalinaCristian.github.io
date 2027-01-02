// Beecher's, 1600 Pike Place. Cardinal sheets A2.1 and A4.1, as-built photos
// and registration limits are linked in game/research/pike-beechers.md.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, inPoly, canvas, canvasTexture } from '../kit.js';

const FRAME = '#183938', TRIM = '#355453', EDGE = '#313432', STEEL = '#b6c3cf';
const registered = (ring, pts) => ring.length === pts.length &&
    ring.every(([x,z],i) => x === pts[i][0] && z === pts[i][1]);

// Limit this one-off interior to the surveyed part. The cheese shop point
// actually falls within the production room, not the retail counter.
export function dairyPlan(data, garden) {
    if (!garden || data.id !== 'pike-place') return;
    const { lower, canopy, upper } = garden;
    const pin = data.pois?.find(p => p.id === 'n2397485856');
    if (pin?.name !== "Beecher's Handmade Cheese" || pin.shop !== 'cheese' ||
        Number(pin.level || 0) !== 0 || !inPoly(pin.x,pin.z,lower.poly) ||
        !registered(lower.poly,[[-150.1,-86.1],[-159.5,-75.1],[-147.3,-64.4],[-141.4,-68.1],
            [-139.8,-69.2],[-141.2,-71.4],[-144,-75.9],[-142.2,-78.2],[-148.5,-84.6]]) ||
        !registered(upper.poly,[[-141.2,-71.4],[-144,-75.9],[-142.2,-78.2],[-148.5,-84.6],[-140.5,-93.4],[-130.8,-78]]) ||
        !registered(canopy.poly,[[-157.6,-77.3],[-159,-78.5],[-159.5,-79],[-161.9,-76.3],[-161.8,-75.4],
            [-161.8,-74.2],[-147.3,-61.5],[-139.9,-66],[-140.4,-66.7],[-141.4,-68.1],[-147.3,-64.4],[-159.5,-75.1]])) return;
    const [, [x,z], [ex,ez]] = lower.poly;
    const L = Math.hypot(ex-x,ez-z), dx = (ex-x)/L, dz = (ez-z)/L;
    return { lower, canopy, upper, pin, x, z, L, dx, dz };
}

function level(g, p) {
    return g.heightAt(p.x + p.dx*5.6 - p.dz*.42, p.z + p.dz*5.6 + p.dx*.42) + .055;
}

// The sampled Pine Street grade crosses the building. Leave both sidewalks
// untouched, including the door on the hill and the Stewart return.
export function gradeDairy(g, p) {
    const y = level(g,p);
    g.mod((x,z,h) => {
        if (x < -160 || x > -139 || z < -87 || z > -64) return h;
        const u=(x-p.x)*p.dx+(z-p.z)*p.dz, v=(x-p.x)*p.dz-(z-p.z)*p.dx;
        // Keep the Stewart brick return and both street corners intact.
        return u>.23 && v>.14 && v<11.3 && inPoly(x,z,p.lower.poly) ? Math.min(h,y-.28) : h;
    });
}

export function dairyFace(plan, src, f) {
    if (src !== plan?.lower) return;
    const edge = src.poly.indexOf(f.A);
    if (edge === 2 && f.B === src.poly[1]) return 'pike';
    if (edge === 3 && f.B === src.poly[2]) return 'pine';
}

// The high steel sashes are visible above the roof of the creamery even
// though these edges are shared with the low part at pedestrian height.
export function dairyLoft(b,f,roof,upper) {
    const edge = upper.poly.indexOf(f.A);
    if (![1,3].includes(edge) || f.B !== upper.poly[edge-1]) return;
    const at = (u,h,d) => [f.A[0]+f.ux*u+f.nx*d,roof+h,f.A[1]+f.uz*u+f.nz*d];
    const box = (u,h,d,w,t) => b.box(...at(u,h,d),w,t,.036,FRAME,'paint',f.yaw);
    const n = edge===1 ? 1 : 2, w=(f.L-.52)/n-.39;
    for(let i=0;i<n;i++) {
        const mid=.26+(i+.5)*(w+.39), l=mid-w/2, r=mid+w/2;
        b.quad(at(r,-3.13,.033),at(l,-3.13,.033),at(l,-.89,.033),at(r,-.89,.033),'#697e89','paint');
        for(let j=0;j<=4;j++) box(l+w*j/4,-3.14,.066,.063,2.28);
        for(let j=0;j<=4;j++) box(mid,-3.16+.56*j,.097,w+.08,.056);
    }
    for(let i=0;i<2*Math.round(f.L/.96);i++) {
        const step=f.L/(2*Math.round(f.L/.96)), a=i*step,c=a+step;
        const h=-.13*(i%2),j=-.13*((i+1)%2);
        b.quad(at(c,j-.076,.086),at(a,h-.076,.086),at(a,h+.05,.086),at(c,j+.05,.086),FRAME,'paint');
    }
}

export function dairyFront({ b, ctx, p, side, at, box, f, wall, letters, stats, roofY, low, S }) {
    const y = level(ctx.ground,p), L = f.L, west = side === 'pike';
    // u increases from Stewart to Pine, and uphill from Pike on the return.
    const rect = (a,c,v,h,depth,tone,d=.095) => box(L-(a+c)/2, y+v, depth, c-a, h, d, tone);
    const line = (u,v,h,w=.075) => rect(u-w/2,u+w/2,v,h,v > 3 ? .112 : .045,FRAME);
    const lite = (a,c,base,top) => {
        // Thin, tinted panes, sharing a batch on both streets. The original
        // generic shop material is opaque and must never cover this opening.
        const point = (u,v) => at(L-u, y+v, .006);
        b.quad(point(a,base),point(c,base),point(c,top),point(a,top),'#c5e2e5','dairy-glass');
    };
    // Include a below-grade skirt and a recessed lintel behind the fascia.
    const h = roofY-y, cap = west ? 2.74 : 3.54;
    rect(0,L,low-y,y-low,.008,wall,.065);
    rect(0,L,cap,h-cap,0,wall,.09);
    rect(0,L,cap-.12,.13,.058,FRAME);
    if (west) {
        // North door, open sectional grille and central recessed double door.
        rect(.4,1.37,0,.16,.043,FRAME);
        for (const u of [.4,1.37,5.24,5.96,7.92,9.86,12.0,13.99,L-.35]) line(u,0,2.67);
        line(6.96,0,2.34,.102);
        rect(5.98,7.92,2.23,.11,.06,TRIM);
        lite(.4,1.35,.16,2.6);
        lite(6,7.92,.09,2.56);
        rect(5.23,5.99,0,2.59,.021,FRAME,.19);
        rect(5.38,5.84,.7,.62,.128,'#eee5c9',.025);
        for (const u of [6.81,7.1]) rect(u-.016,u+.016,.855,.47,.16,STEEL,.047);
        for (let k=0;k<5;k++) rect(1.4,5.21,2.45+k*.055,.03,-.05,TRIM,.125);
        const windows = [[7.92,9.86],[10.25,12],[12,13.99],[13.99,L-.35]];
        for (const [a,c] of windows) lite(a,c,.54,2.63);
        rect(7.92,L-.3,0,.56,.019,FRAME,.078);
        rect(7.92,L-.3,.17,.26,.067,wall,.042);
        line(10.24,.1,2.52);
        const n = 8;
        for (let i=0;i<n;i++) {
            const a=.38+(L-.76)*i/n, c=.38+(L-.76)*(i+1)/n;
            rect(a,c,2.97,.9,.061,FRAME,.05);
            rect(a+.065,c-.065,3.04,.76,.094,'#546568',.03);
            for(let j=1;j<5;j++) line(a+(c-a)*j/5,3.035,.77,.033);
            rect(a,c,3.41,.045,.12,FRAME,.052);
        }
        // Project the right-aligned serif lettering onto the original wall.
        letters.push({S:{lettering:{...S.lettering,width:9.45,h:.59,fromTop:.63,out:.16,
            font:s=>`400 ${s}px Georgia, serif`}},f,roofY,u:5.28});
        stats.beechers = installDairy(ctx,p,y);
        stats.shopBays += 4;
    } else {
        // Three panes stand on a level dado. The walk obscures the bottom
        // progressively on Pine. The last opening is a raised service door.
        const end=L-1.41;
        rect(.33,L-.34,0,.98,.018,FRAME,.078);
        rect(.33,end,.14,.69,.068,wall,.045);
        rect(.33,end,2.82,.11,.067,FRAME);
        for (let i=0;i<=3;i++) line(.34+(end-.34)*i/3,.04,3.48,.1);
        for (let i=1;i<12;i++) line(.34+(end-.34)*i/12,2.89,.55,.045);
        rect(.34,end,3.15,.043,.055,FRAME);
        rect(end,L-.34,.83,2.65,.035,TRIM);
        rect(end+.14,L-.48,1.14,2.07,.094,'#364a51',.035);
        rect(end+.06,end+.101,1.65,.44,.117,STEEL,.08);
        rect(.45,.94,.38,.35,.108,'#abaea8',.028);
        lite(.34,end,.95,3.47);
        stats.shopBays += 2;
    }
    for (const u of west ? [.18,10.06,L-.17] : [.15,L-.17]) {
        rect(u-.17,u+.17,-.44,h+.405,.039,wall,.14);
        for (const du of [-.098,0,.098]) rect(u+du-.02,u+du+.02,.07,h-.14,.124,'#c49983',.047);
    }
    const n = 2*Math.round(L/.96);
    for (let i=0; i<n; ++i) {
        const a=L*i/n,c=L*(i+1)/n,v=roofY-.13*(i%2),w=roofY-.13*((i+1)%2);
        b.quad(at(c,w-.063,.15),at(a,v-.063,.15),at(a,v+.051,.15),at(c,w+.051,.15),FRAME,'paint');
        b.quad(at(c,w+.051,.15),at(a,v+.051,.15),at(a,v+.051,-.02),at(c,w+.051,-.02),FRAME,'paint');
    }
}

// The two suspended, stepped canopies meet along the corner diagonal.
// Polygon union equals the actual L-shaped w396819740 with no new posts.
export function dairyCover(b,sh,p,y) {
    const poly = p.canopy.poly;
    for (const [ring,h] of [[poly.slice(0,7).concat(poly.slice(10)),y+2.93],[poly.slice(6,11),y+3.81]]) {
        b.prism(ring,h,h+.18,'#d9d9ce','paint');
        sh.prism(ring,h,h+.18,EDGE,'concrete');
        ring.forEach(([x,z],i) => {
            const [X,Z] = ring[(i+1)%ring.length], w=Math.hypot(X-x,Z-z);
            const yaw=Math.atan2(z-Z,X-x);
            b.box((x+X)/2,h-.09,(z+Z)/2,w+.015,.36,.135,FRAME,'paint',yaw);
            b.box((x+X)/2,h+.054,(z+Z)/2,w+.018,.043,.147,'#85918b','paint',yaw);
        });
    }
    const [a,b0,c] = poly.slice(9), reach = [poly[6],poly[7]];
    for (const [from,to,n,height,pike] of [[c,b0,21,y+2.93,true],[b0,a,10,y+3.81,false]]) {
        const dx = (to[0]-from[0])/n, dz=(to[1]-from[1])/n;
        for (let i=0;i<n;i++) {
            const x=from[0]+dx*(i+.5),z=from[1]+dz*(i+.5);
            const end = pike ? [x-p.dz*2.18,z+p.dx*2.18] :
                reach[0].map((v,j)=>v+(reach[1][j]-v)*(i+.5)/n);
            b.rod([x,height-.016,z],[end[0],height-.016,end[1]],.026,FRAME,'paint',5);
            if (i%4===1) {
                b.cyl((x+end[0])/2,height-.07,(z+end[1])/2,.062,.031,'#fff5d5','glow',8);
            }
            if (pike ? (i===0 || i===12 || i===20) : (i===0 || i===9))
                b.rod([x,y+4.74,z],[end[0],height+.15,end[1]],.018,EDGE,'paint',5);
        }
    }
}

// A single local batch faces Pike. X runs south from Stewart, -Z goes into
// the shop. See the registered equipment footprints on permit sheet A2.1.
function installDairy(ctx,p,y) {
    const b = new GeoBatch(), k='room', wood='#955431', dark='#503024', tile='#e7e8d9';
    const box = (x,d,h,w,l,v,color,angle=0) => b.box(x,h,-d,w,v,l,color,k,angle);
    const cyl = (x,d,h,r,v,tone,n=12) => b.cyl(x,h,-d,r,v,tone,k,n);
    const rod = (a,c,r=.044,tone=STEEL) => b.rod(a,c,r,tone,k,6);
    const plan = p.lower.poly.map(([x,z])=>[(x-p.x)*p.dx+(z-p.z)*p.dz,(z-p.z)*p.dx-(x-p.x)*p.dz]);
    b.prism(plan,-.38,.008,'#8e6451',k);
    b.prism(plan,3.84,3.97,'#ded9c9',k);
    // Slatted café wall, strip flooring, duct plenum and honey-coloured counter.
    box(.104,6.78,.01,.2,13.3,3.82,dark);
    for(let i=0;i<50;i++) box(.217,1.83+.22*i,.74,.026,.212,1.96,i%3 ? '#673e2f' : '#5d392c');
    for(let i=0;i<23;i++) box(.17+i*.34,6.44,.011,.338,12.85,.02,['#b7794c','#b16e46','#bf7c54'][i%3]);
    box(4,12.67,0,8.1,.16,3.84,'#c9bbb0');
    box(5.66,12.55,0,2.05,.06,2.47,'#716356');
    for(const u of [5.19,6.13]) {
        box(u,12.48,.11,.85,.085,2.27,'#91887b');
        box(u,12.41,1.36,.42,.033,.78,'#48403a');
    }
    for(let j=0;j<3;++j) {
        box(2.17,12.46,.67+j*.59,3.95,.31,.073,dark);
        for(let i=0;i<8;i++) box(.62+i*.44,12.38,.751+j*.59,.28,.17,.297,
            ['#b98f5a','#6a4032','#d6bf87','#282630'][(i+j)%4]);
    }
    box(.29,6.46,1.08,.146,9.46,.86,tile);
    box(.58,6.74,2.72,.81,11.74,.87,'#b6a16a');
    rod([1.1,3.39,-.45],[1.1,3.39,-11.9],.214,'#ddd6c4');
    rod([4.06,3.51,-.69],[4.06,3.51,-12.4],.07,STEEL);
    for (const x of [1.97,6.42]) for(let i=0;i<3;i++) {
        const d = 2.2+3.7*i;
        cyl(x,d,2.93,.015,.85,EDGE,6);
        b.cyl(x,2.76,-d,.184,.18,'#fcf2d6',k,10,.47);
        b.cyl(x,2.745,-d,.168,.023,'#ffeac3','glow',10);
    }
    box(2.65,6.36,.045,1.02,9.5,.873,dark);
    box(1.31,1.921,.045,2.64,.672,.899,wood);
    for (let i=0;i<9;i++) box(3.17,2.15+i,.135,.048,.991,.79,i%2 ? wood : '#995938');
    box(2.69,6.38,.923,1.19,9.6,.086,STEEL);
    box(1.407,1.93,.936,2.72,.85,.08,STEEL);
    // Lit food case with wedges and tins.
    for (const d of [1.57,2.3]) {
        box(1.525,d,1.437,2.44,.046,.056,STEEL);
        for (const x of [.315,1.55,2.72]) box(x,d,1.009,.033,.033,.442,STEEL);
    }
    for (let j=0;j<2;j++) for(let i=0;i<9;i++){
        const x=.456+.247*i,d=1.744+j*.364;
        b.prism([[x-.108,-d+.094],[x+.101,-d+.078],[x-.081,-d-.11]],1.019,1.136+.036*((j+i)%3),
            ['#ebc681','#efdcab','#e7cb8c'][(i+j)%3],k);
    }
    for (let j=0;j<6;j++) {
        cyl(2.81,2.64+.26*j,1.01,.085,.175,j%2 ? '#d4c98b' : STEEL);
        cyl(2.81,2.64+.26*j,1.186,.084,.032,EDGE);
    }
    box(2.51,3.28,1.13,.46,.38,.45,EDGE);
    box(2.56,3.04,1.29,.33,.024,.199,'#879898');
    // Timber kick and inset panels, two displays on black splayed legs.
    box(1.34,1.566,.048,2.707,.05,.074,dark);
    for (let i=0;i<4;i++) box(.39+.62*i,1.577,.169,.563,.034,.705,'#a4623e');
    for (const d of [3.51,5.35]) {
        box(3.58,d,.997,.76,1.63,.105,wood);
        box(3.59,d,.201,.55,1.4,.071,EDGE);
        for (const s of [-1,1]) rod([3.83,.042,-d+s*.68],[3.72,1.08,-d+s*.5],.027,EDGE);
        for (let i=0; i<5; i++) {
            const color = ['#e7be45','#b6372b','#dbae73'][i%3];
            box(3.6,d-.55+.28*i,.287,.292,.212,.236,color);
            box(3.63,d-.55+.28*i,1.103,.22,.196,.213+.036*i,color);
        }
    }
    for (let i=0;i<3;i++) {
        const x=1.74+i*.454;
        cyl(x,1.417,.041,.145,.026,STEEL,10);
        cyl(x,1.417,.044,.023,.96,STEEL,8);
        if (i>0) for (const s of [-1,1])
            rod([x-.227,.285,-1.417],[x-.227+.227*s,.939,-1.417],.029,'#c8a265');
    }
    // Draw menu rules and the viewing-window instructions at their real scale.
    const cards = canvas(512,256), c = cards.getContext('2d');
    c.fillStyle='#30282a'; c.fillRect(0,0,512,256);
    c.textAlign='center'; c.font='22px Georgia'; c.fillStyle='#ffe9ce'; c.fillText("BEECHER'S",256,39);
    for (let j=0;j<2;j++) {
        c.fillStyle='#dfbb76'; c.fillRect(22+j*253,59,192,6);
        for(let i=0;i<12;i++) {
            c.fillStyle= i%4 ? '#bdaea4' : '#ede5d9';
            c.fillRect(21+j*253,76+i*14,127+(i*41)%71,i%4 ? 2 : 4);
        }
    }
    b.quad([.64,1.98,-2.38],[2.45,1.98,-2.38],[2.45,2.94,-2.38],[.64,2.94,-2.38],'#ffffff','menu');
    for(const x of [.75,2.37]) cyl(x,2.38,2.94,.014,.89,EDGE,5);
    // Glazed partition and public observation counter with six round seats.
    box(7.88,6.48,.013,.23,12.11,1.03,tile);
    box(7.56,6.41,1.036,.89,9.336,.093,dark);
    box(7.88,6.47,2.99,.22,12.11,.85,tile);
    box(7.88,6.47,2.86,.24,12.11,.132,dark);
    for(let i=0;i<7;i++) {
        const d=1.17+i*1.77;
        box(7.88,d,1.04,.21,.11,1.89,dark);
        if(i===6) continue;
        box(7.8,d+.819,2.32,.024,.61,.38,'#efe9d4');
        box(7.788,d+.819,2.577,.027,.58,.066,'#3b4346');
        cyl(6.56,2.1+i*1.29,.041,.141,.047,EDGE);
        cyl(6.56,2.1+i*1.29,.08,.047,.622,STEEL);
        cyl(6.56,2.1+i*1.29,.68,.2,.081,dark);
    }
    box(8.25,.606,.004,.41,1.42,2.85,FRAME,-.65);
    box(7.075,.59,.07,1.939,.066,.147,FRAME);
    for (const x of [6.11,7.08,8.015]) box(x,.56,0,.065,.095,2.37,TRIM);
    // Production room. The drain table is parallel to the interior windows.
    // Its rounded front stands separately from the rectangular Pine St vat.
    box(13.98,9.068,0,5.09,.151,3.84,'#8997a1');
    box(16.735,8.52,0,1.72,.153,3.84,'#9eaaad',.295);
    for(const y of [1.14,2.84,3.01]) box(13.5,8.946,y,4.523,.086,.038,STEEL);
    for(const x of [12.65,15.55]) {
        box(x,8.75,.23,1.35,.32,1.484,'#505f6d');
        for (let i=0;i<4;i++) box(x,8.543,.25+.337*i,1.26,.17,.259,'#427393');
    }
    box(9.46,11.01,.01,3.3,.14,3.83,tile);
    box(11.05,10.072,0,.082,1.856,3.82,tile);
    const drain = Array.from({length:9},(_,i)=>[9.76-.818*Math.cos(i*Math.PI/8),-1.36+.817*Math.sin(i*Math.PI/8)]);
    drain.push([10.577,-6.833],[8.942,-6.833]);
    b.prism(drain,.324,1.093,'#7b858a',k);
    for (const h of [.337,.96,1.073]) {
        for(let i=1;i<drain.length;i++) {
            const [x,d]=drain[i-1], [a,c]=drain[i];
            rod([x,h,d],[a,h,c],.021,'#c4cccf');
        }
    }
    const pool = drain.map(([x,z])=>[9.76+(x-9.76)*.914,.979*z-.09]);
    b.flat(pool,1.102,'#cfc6a1',k);
    for(let j=0;j<2;j++) for(let i=0;i<8;i++)
        box(9.48+.62*j,1.44+i*.505,1.118,.514,.404,.143+(i%3)*.023,i%2?'#fff0b7':'#fbeac0',.07*Math.sin(i*j+.83*i));
    for(const [x,d] of [[9.76,1.22],[9.76,6.7],[14.38,1.07],[14.38,6.94]]) {
        for (const s of [-1,1]) cyl(x+s*.623,d,.026,.057,.32,'#7d8993',8);
        cyl(x,d,.39,.071,1.644,STEEL,10);
        box(x,d,1.895,.543,.383,.506,'#c6d2d7');
        box(x,d-.197,1.97,.273,.027,.144,'#343c42');
    }
    box(9.76,3.92,1.811,.228,5.494,.25,'#a0adb6');
    box(14.38,4.019,.317,1.895,6.238,1.008,'#73808b');
    for (const h of [.33,1.29]) box(14.38,4.019,h,1.923,6.259,.036,'#c1cdd1');
    // Inset seams, drain elbow and agitator controls on the steel vessel.
    for (const s of [-1,1]) {
        box(14.38+s*.79,.894,.35,.029,.021,.94,STEEL);
        box(14.38+s*.941,4.019,.718,.019,6.24,.043,'#a7adb2');
    }
    rod([13.871,.676,-.988],[13.871,.676,-.475],.064);
    rod([13.871,.676,-.475],[13.871,.182,-.475],.062);
    box(13.871,.76,.518,.27,.062,.043,'#9d322a');
    for (const x of [9.76,14.38]) {
        const d=x<10?1.021:.87;
        box(x,d,1.922,.463,.009,.047,'#556065');
        for(const s of [-1,1]) box(x+s*.194,d-.013,1.989,.034,.031,.073,s===1?'#7fbc65':'#931f2b');
        box(x,d-.009,2.204,.312,.009,.092,'#365061');
    }
    box(14.38,4.019,1.318,1.733,6.08,.027,'#f1df98');
    box(14.38,4.019,1.909,.224,5.978,.244,'#9aabb5');
    for(const s of [-1,1]) {
        box(14.38+s*.924,4.019,1.303,.095,6.2,.073,'#e4ebef');
        rod([14.38,1.88,-2.37],[14.38+s*.659,1.35,-2.37],.037);
        rod([9.76,1.81,-5.69],[9.76+s*.686,1.178,-5.69],.034);
        for (let i=0;i<4;i++) {
            const x=12+s*3.45,d=1.25+i*2.1;
            cyl(x,d,3.226,.018,.614,EDGE,6);
            b.cyl(x,3.04,-d,.17,.19,'#fff7e9',k,10,.52);
            b.cyl(x,3.026,-d,.161,.019,'#fff9eb','glow',10);
        }
    }
    // Production tank, pipework and stacked draining moulds.
    cyl(9.52,9.42,.065,1.3,3.632,'#8c959b',20);
    for (const y of [.21,1.89,3.54]) cyl(9.52,9.42,y,1.317,.06,'#7d8e9e',20);
    for(const x of [11.27,13.24,14.68]) {
        rod([x,.23,-8.52],[x,3.24,-8.52],.059);
        rod([x,3.24,-8.52],[x,3.24,-1.87],.059);
        rod([x,3.24,-1.87],[x,2.441,-1.87],.059);
    }
    for(let j=0;j<2;j++) for(let i=0;i<6;i++) cyl(12.07+.473*j,7.61,.086+.261*i,.211,.207,'#ece7d2',10);
    // Baked directional light for both rooms, warm in the café and cooler
    // through the production windows, without per-frame lights or callbacks.
    const room = b.parts.get(k);
    for(let i=0;i<room.col.length;i+=3) {
        const x=room.pos[i], h=room.pos[i+1], d=-room.pos[i+2], cafe=x<7.92;
        const light=(.68+.4*room.nor[i+1]+.21*room.nor[i+2]+.214*room.nor[i])
            *(.47+.53*Math.min(1,Math.max(0,h)))*(.99-.033*d+.092*Math.cos(d*2.63));
        room.col[i] *= light*(cafe?1:.93);
        room.col[i+1] *= light*(cafe ? .87 : .98);
        room.col[i+2] *= light*(cafe ? .69 : 1);
    }
    const group=b.build('beecher',{castShadow:false,matOverrides:{
        room:new THREE.MeshBasicMaterial({vertexColors:true}),
        menu:new THREE.MeshBasicMaterial({map:canvasTexture(cards)})
    }});
    group.name='beechers-creamery';
    group.position.set(p.x,y,p.z);
    group.rotation.y=Math.atan2(-p.dz,p.dx);
    ctx.add(group);
    return { pin:p.pin.id, floor:y, triangles:b.tris };
}
