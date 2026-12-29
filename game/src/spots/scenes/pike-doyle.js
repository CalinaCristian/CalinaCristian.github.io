// Existing Doyle Building. See research/pike-doyle.md for the two street
// elevations, entrance and transom photographs. Keep the OSM core intact.
import { CircleGeometry, RingGeometry } from '../../../vendor/three.module.min.js';
import { GeoBatch, M, inPoly } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { shopPane, shopPaneMaterial } from '../shop-pane.js';
import { spotWallColour } from '../wall-review.js';
import { signAtlas } from './sea-common.js';

const DOYLE = 'w231361934', SHOP = 'n2397493430', STUDIO = 'n2531232461';
const outline = [[-15.3,-88.8],[-28.6,-110.6],[-.1,-128],[13.3,-106.3],[12.6,-105.9]];
const frame = '#302c2b', iron = '#222529', trim = '#d7c5ac', reveal = '#806e5d', light = '#e3d3bc';
const glazing = ['#425268','#566475','#384755','#757573','#334252','#636d7a','#4a5058'];

export function doylePlan(ctx) {
    if (ctx.data.id !== 'pike-place') return;
    const b = ctx.data.buildings.find(b => b.id === DOYLE);
    if (b?.h !== 14.2 || b.lv !== 4 || b.k !== 'apartments' || b.part || b.minH || b.hasParts ||
        b.minLv || b.shop || b.amenity || b.roof || b.roofTags || b.addr !== '119 Pine Street' ||
        b.holes?.length || JSON.stringify(b.poly) !== JSON.stringify(outline)) return;
    const volume = ctx.extras.buildings?.sourceMembers?.find(m => m.source === DOYLE);
    if (!Number.isFinite(volume?.top) || volume.residual) return;
    const occupants = ctx.data.pois.filter(p => (p.shop || p.craft || p.amenity) && inPoly(p.x,p.z,b.poly));
    const shop = occupants.find(p => p.id === SHOP), studio = occupants.find(p => p.id === STUDIO);
    if (occupants.length !== 2 || shop?.shop !== 'clothes' || shop.name !== 'Pendleton' ||
        studio?.craft !== 'photographer' || !studio.name) return;
    return { b, base:volume.top - b.h, shop, studio };
}

// A single reusable set of arch profiles for the two elevations. The upper
// row has two semicircular lights under each larger moulded arch.
const half = new CircleGeometry(1,10,0,Math.PI);
const arch = new RingGeometry(.92,1,16,1,0,Math.PI);
const roundel = new CircleGeometry(1,10);
function windows(batch, f, count, stone) {
    const step = (f.span - .88) / count, pitch = step * .33, w = pitch - .12;
    function relief(shape,x,y,r,d,colour) {
        const [X,Z] = f.point(x,d);
        batch.add(shape,'paint',M(X,f.base+y,Z,0,f.yaw,0,r,r,1),colour);
    }
    // Wide square piers separate groups of four. A narrower engaged
    // column separates each pair, interrupted by the inset spandrels.
    for (let i=0; i<=count; i++) {
        const cx = .44+i*step, wide = !(i%2), width = wide ? .59 : .29;
        f.box(cx,3.36,width,8.12,.196,.15,wide ? trim : stone);
        f.box(cx,11.45,width+.12,.13,.259,.21,light);
        f.panel(cx,11.35,width,.075,.21,reveal);
        if (wide) {
            for (let j=1; j<16; j++) f.panel(cx,3.36+j*.497,width,.018,.211,'#a8937b');
            f.panel(cx,3.49,.29,7.74,.221,stone);
        }
        if (i && i<count) {
            relief(roundel,cx,12.52,.166,.118,reveal);
            relief(roundel,cx,12.52,.125,.147,trim);
        }
    }
    for (let i=0; i<count; i++) {
        const mid = .44 + (i+.5)*step + (i%2 ? -.092 : .092);
        for (let row=0; row<3; row++) {
            const y = [3.61,6.47,9.53][row], h = [2.26,2.48,1.98][row];
            const xw = w+pitch;
            f.box(mid,y-.115,xw+.15,.112,.265,.218,trim);
            if (row<2) {
                f.panel(mid,y+h+.09,xw,.34,.123,reveal);
                f.panel(mid,y+h+.126,xw-.07,.267,.146,trim);
            }
            f.box(mid,y,.102,h,.221,.175,light);
            for (const side of [-1,1]) {
                const x = mid+side*pitch/2, seed = (i*4+row*5+side+1)%glazing.length;
                const glass = glazing[seed], split = row===1 ? .69 : .53;
                f.panel(x,y,w,h,.12,frame);
                f.panel(x,y+.076,w-.146,h*split-.11,.145,glass);
                f.panel(x,y+h*split+.036,w-.146,h*(1-split)-.102,.145,
                    row===2 ? glazing[(seed+1)%7] : glass);
                if ((seed===3 || seed===5) && row!==2)
                    f.panel(x,y+h*.72,w-.146,h*.24,.16,'#988d7d');
                if (row===2) {
                    relief(half,x,y+h,w/2,.12,frame);
                    relief(half,x,y+h,w/2-.084,.145,glass);
                }
            }
        }
        relief(arch,mid,11.51,pitch+.225,.117,reveal);
        relief(arch,mid,11.51,pitch+.19,.152,light);
        relief(arch,mid,11.51,pitch+.07,.172,trim);
        relief(roundel,mid,12.08,.218,.123,reveal);
        relief(roundel,mid,12.08,.18,.171,light);
        relief(roundel,mid,12.08,.12,.201,stone);
    }
}

// Mitre the two profiles around the shared corner, so adjacent horizontal
// returns never paint the same patch of roof. The top lands at source height.
function cornice(f, pine, mitre, stone) {
    const path = [[.06,12.85],[.27,12.85],[.27,13.06],[.39,13.06],
        [.39,13.27],[1.49,13.43],[1.49,13.57],[1.58,13.57],[1.58,13.79],[0,13.79]];
    const at = (u,d,h) => {
        const [x,z] = f.point(u,d);
        return [x,f.base+h,z];
    };
    const ends = ([d,h]) => [at(pine?-d*mitre:0,d,h),at(pine?f.span:f.span+d*mitre,d,h)];
    for (let i=1; i<path.length; i++) {
        const [a,b] = ends(path[i-1]), [c,d] = ends(path[i]);
        const colour=[reveal,trim,stone,light][i%4];
        f.quad(a,b,d,c,colour);
        if (path[i][1] > path[i-1][1]) {
            // Cap the free end of each riser, including the sloping soffit.
            const u=pine?f.span:0;
            const back=at(u,0,path[i-1][1]), upper=at(u,0,path[i][1]);
            if (pine) f.quad(back,upper,d,b,colour);
            else f.quad(back,a,c,upper,colour);
        }
    }
    const n = Math.round(f.span/.36);
    for (let i=0; i<n; i++) {
        const x=(i+.5)*f.span/n;
        f.box(x,13.08,.175,.18,.566,.194,trim);
        if (i%2===0) f.box(x,13.775,.136,.216,1.42,.17,stone);
    }
    f.box(f.span/2,13.79,f.span,.41,.096,.12,stone);
}

function entrance(batch,f,mid,width) {
    const at=(u,h,d) => {
        const [x,z]=f.point(u,d);
        return [x,f.base+h,z];
    };
    f.box(mid,.01,width,2.83,.104,.087,iron);
    // Central glass pair, glazed sidelights, stone bases and metal pulls.
    for (const s of [-1,1]) {
        const pane = mid+s*width*.37;
        f.panel(mid+s*width*.12,.09,width*.24-.059,2.59,.123,'#354046');
        f.box(mid+s*.102,1.01,.045,.58,.213,.099,'#c7b288');
        f.panel(pane,.217,width*.26-.07,2.46,.169,'#51616a');
        f.box(pane,.01,width*.26,.235,.216,.13,trim);
        f.box(mid+s*.24*width,.211,.082,2.47,.197,.11,iron);
        f.box(pane,.254,width*.21,.27,.226,.052,'#756f66');
        for (let j=-3;j<=3;j++) {
            const u=pane+j*width*.024, h=.862+.063*((j+3)*3%5), d=.18+(j+3)*.005;
            const tip=u+j*width*.012;
            f.quad(at(u-.065,.52,d),at(u+.065,.52,d),at(tip+.003,h,d),at(tip-.003,h,d),
                j%2 ? '#4a5c39' : '#273926');
        }
    }
    // Suspended marquee with translucent-looking lights under a dark rim.
    f.box(mid,2.92,width+.94,.145,1.54,1.495,iron);
    const unit = (width+.74)/25;
    for (let i=0; i<25; i++)
        f.box(mid+(i-12)*unit,2.64,unit-.031,.28,1.47,.088,'#9ca6a3');
    for (const s of [-1,1]) {
        f.box(mid+s*(width/2+.32),2.647,.061,.28,1.48,1.36,iron);
        batch.rod(at(mid+s*(width/2+.32),3.045,1.44),
            at(mid+s*(width/2+.4),3.87,.112),.025,iron,'paint',5);
    }
}

function stores(ctx,batch,f,pine) {
    const width = (f.span-.8)/(pine?5:4), centre=f.span/2;
    // Door and frame take about one fifth of the eastern Pendleton bay.
    const doorway = (width-.8)*.21;
    const signAt = (x,y,d,text,w,h,bg) => {
        const [X,Z] = f.point(x,d);
        return { x:X,z:Z,y:f.base+y,text,w,h,bg,yaw:f.yaw,fg:'#eee8d8',depth:.04 };
    };
    f.box(centre,3.04,f.span,.38,.19,.154,trim);
    f.box(centre,3.33,f.span,.12,.283,.24,light);
    f.panel(centre,3.075,f.span,.04,.218,reveal);
    const groups = pine ? [[-2,1],[-1,1],[1,1],[2,1]] : [[-1.25,1.5],[1.25,1.5]];
    for (const [offset,multiplier] of groups) {
        const x=centre+offset*width, span=width*multiplier-.8;
        const clothed = pine && offset>0, door = pine && offset===1;
        const panes = door ? span-doorway : span;
        const from = x-span/2;
        f.box(x,.06,span,2.96,.125,.095,iron);
        f.box(from+panes/2,-.085,panes,.365,.17,.145,trim);
        if (clothed) {
            // One room per display. Mullions divide the glazing only.
            const [X,Z]=f.point(from+panes/2,.157);
            shopPane(ctx,batch,X,f.base+.305,Z,f.yaw,panes-.081,2.235,2);
            const stripes=['#34445b','#aa623e','#e1b04a','#ab5d47','#364461'];
            for (const [j,c] of stripes.entries())
                f.panel(from+panes/2,2.598+j*.07,panes-.08,.07,.155,c);
        } else {
            // The former bank has dark glass and no visible merchandise.
            f.panel(x,.305,panes-.072,2.235,.154,'#414953');
            f.panel(x,.312,panes-.072,.28,.165,'#374046');
            f.panel(x,2.57,span,.39,.155,'#554a42');
        }
        for (const t of door ? [.4,.8] : [.25,.5,.75])
            f.box(from+t*panes,.285,.074,2.69,.212,.105,iron);
        if (door) {
            const u=x+(span-doorway)/2;
            f.panel(u,.1,doorway-.13,2.33,.163,'#494445');
            f.box(u,2.81,doorway+.19,.21,.465,.36,iron);
            f.box(u-doorway*.34,.955,.044,.51,.276,.119,'#ac9173');
        }
    }
    entrance(batch,f,centre,width-.8);
    if (!pine) return;
    const badge=centre+width*.5, door=centre+1.5*width-.4-doorway/2;
    return [signAt(badge,1.68,.169,'DOYLE',.58,.385,'#544739'),
        signAt(door,2.16,.194,'117',.25,.148,'#494445'),
        signAt(door,2.912,.499,'PENDLETON',1.18,.18,'#232932')];
}

export function buildDoyle(ctx) {
    const plan=doylePlan(ctx);
    if (!plan) return;
    const {b,base,shop,studio}=plan, stone=spotWallColour(b);
    const batch=new GeoBatch(), p=b.poly;
    const pine=streetWall(batch,p[2],p[1],base,true);
    const east=streetWall(batch,p[3],p[2],base,true);
    const mitre=Math.tan((pine.yaw-east.yaw)/2);
    for (const f of [pine,east]) {
        f.box(f.span/2,-1.86,f.span,15.65,.074,.12,stone);
        windows(batch,f,f===pine?10:8,stone);
        cornice(f,f===pine,mitre,stone);
    }
    stores(ctx,batch,east,false);
    const signs=stores(ctx,batch,pine,true);
    const [x,z]=pine.point(pine.span/2-(pine.span-.8)/10,.165);
    signs.push({text:studio.name,x,y:base+1.64,z,yaw:pine.yaw,w:.69,h:.205,bg:'#544739',depth:.04});
    const group=batch.build('doyle',{castShadow:false,matOverrides:{'pp-shop':shopPaneMaterial()}});
    group.add(signAtlas(signs,{name:'doyle-directory',ppm:205,night:.5}));
    ctx.add(group);
    (ctx.extras.fittedShopIds ??= new Set()).add(shop.id);
    return new Set([shop.id,studio.id]);
}
