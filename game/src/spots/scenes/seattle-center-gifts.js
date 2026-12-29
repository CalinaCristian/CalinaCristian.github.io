// The two Thomas Street shops, facing the Space Needle. The existing Alweg
// elevations and the two 2025 pedestrian views are in seattle-center-gifts.md.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, inPoly } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const shops = [
    { id:'w231764922', name:'Essentially Seattle', height:8, reverse:true,
        ring:[[-23.7,-56.8],[-23.5,-67.3],[-19.7,-67.3],[-19.6,-69.2],[-14.4,-69.2],
            [-14.4,-67.3],[-11.9,-67.3],[-12,-61.6],[-12.1,-56.6]] },
    { id:'w373712573', name:'Expressly Northwest', height:7.6, lv:2,
        ring:[[-1.2,-68.9],[-1.2,-61.4],[14.2,-61.4],[14.2,-68.9],[.7,-68.9]] },
];

// Replace the generic ground-floor display faces through the same aperture
// hook as the Chihuly shop. The source plan still owns all masses and physics.
export function prepareGiftShops(data) {
    const plans = [], openings = [];
    if (data.id === 'seattle-center') for (const spec of shops) {
        const b = data.buildings.find(b => b.id === spec.id);
        if (!b || b.shop !== 'gift' || b.k !== 'yes' || b.name !== spec.name ||
            b.lv !== spec.lv || b.h !== (spec.lv ? spec.height : undefined) ||
            b.estimatedHeight || b.estimatedLevels || b.minH || b.minLv || b.roof || b.estimatedRoof || b.roofTags ||
            b.hasParts || b.part || b.holes?.length || JSON.stringify(b.poly)!==JSON.stringify(spec.ring) ||
            data.pois.some(p => (p.shop || p.amenity || p.craft) && inPoly(p.x,p.z,b.poly))) continue;
        const edges = b.poly.map((a,i) => {
            const z = b.poly[(i+1)%b.poly.length];
            return {source:b.id, a:spec.reverse?z:a, b:spec.reverse?a:z, foundation:true, relative:true, y1:4.3};
        });
        openings.push(...edges);
        plans.push({spec,b,edges});
    }
    return {openings, build(ctx) {
        if (!plans.length) return;
        const batch = new GeoBatch();
        for (const {spec,b,edges} of plans) {
            const member = ctx.extras.buildings.sourceMembers.find(m => m.source === b.id);
            if (!member) continue;
            const base = member.top - spec.height;
            const faces = edges.map(e => ({...streetWall(batch,e.a,e.b,base), batch}));
            const colour = spotWallColour(b);
            if (spec.reverse) essentially(faces,colour);
            else expressly(faces,colour);
        }
        ctx.add(batch.build('needle-gift-shops',{castShadow:false,matOverrides:{print:printMaterial()}}));
    }};
}

const charcoal = '#282e32', ivory = '#e5e2d0', teal = '#5ebcc3';
const ink = '#15425b', green = '#326752', amber = '#f6b756', coral = '#c95743';
const stock = [teal,ivory,ink,amber,green,coral,'#709bb5','#a2404a'];

// Only the sign lettering, small display cards and lamp lenses need UVs.
// All shelving, cases and merchandise are geometry in the shared paint draw.
function printMaterial() {
    const sheet = canvas(1024,512), g = sheet.getContext('2d');
    function shape(c,pts) {
        g.fillStyle=c; g.beginPath();
        for (const [x,y] of pts) g.lineTo(x,y);
        g.closePath(); g.fill();
    }
    g.fillStyle='#0079b5'; g.fillRect(0,0,1024,234);
    shape('#e9f3f6',[[806,150],[917,76],[936,69],[953,80],[965,78],[1024,132],[1024,212]]);
    shape('#96c3cd',[[864,150],[917,100],[928,121],[954,96],[989,143]]);
    g.fillStyle='#287550';g.beginPath();g.moveTo(0,126);
    g.quadraticCurveTo(555,255,960,132);g.lineTo(1024,168);g.lineTo(1024,230);
    g.lineTo(0,230);g.fill();
    for (const [x,h] of [[834,53],[858,76],[876,50],[903,37],[990,44]]) {
        for (let i=0;i<3;i++) shape('#287550',[[x,159-h+i*h*.22],[x-h*.19,159-h*.48+i*h*.26],[x+h*.19,159-h*.48+i*h*.26]]);
    }
    g.fillStyle='#d1e964';g.beginPath();g.moveTo(0,148);
    g.bezierCurveTo(418,221,661,213,895,156);g.quadraticCurveTo(968,146,1024,188);
    g.lineTo(1024,226);g.lineTo(0,226);g.fill();
    g.fillStyle='#ffffff';g.font='italic 111px Georgia,serif';g.fillText('Expressly',27,139,374);
    g.font='55px Arial,sans-serif';g.fillText('NORTHWEST',413,139,376);

    g.fillStyle='#474747';g.fillRect(0,240,1024,186);
    g.fillStyle='#e2734f';g.textAlign='center';g.font='bold 48px Arial,sans-serif';
    g.fillText('E S S E N T I A L L Y',512,303,454);
    g.fillStyle='#68becd';g.font='bold 97px Georgia,serif';g.fillText('S E A T T L E',512,393,530);
    for (const [i,x] of [68,183,841,956].entries()) {
        g.fillStyle='#24363e';g.beginPath();g.arc(x,337,51,0,Math.PI*2);g.fill();
        g.fillStyle=i%2?teal:ivory;
        if (i===1) {
            g.fillRect(x-4,309,8,55);g.fillRect(x-14,320,28,6);
            shape(teal,[[x-31,341],[x-8,356],[x+8,356],[x+31,341],[x+27,356],[x,369],[x-27,356]]);
            g.beginPath();g.arc(x,308,8,0,Math.PI*2);g.fill();
        } else if (i===2) {
            shape(teal,[[x-17,372],[x-10,328],[x-4,328],[x-7,372]]);
            shape(teal,[[x+17,372],[x+10,328],[x+4,328],[x+7,372]]);
            shape(teal,[[x-27,318],[x,311],[x+27,318],[x+18,329],[x-18,329]]);
            g.fillRect(x-2,298,4,69);
        } else {
            for (let k=0;k<3;k++) shape(i?teal:ivory,[[x,295+k*18],[x-17-k*6,328+k*18],[x+17+k*6,328+k*18]]);
            g.fillRect(x-4,364,8,10);
        }
    }
    g.fillStyle='#fff0bf';g.fillRect(0,429,1024,83);
    // Tall cards on the green posts with sky, hill and two bands of type.
    g.fillStyle='#1f99ba';g.fillRect(0,430,132,82);
    g.fillStyle='#c6dc53';g.fillRect(0,430,132,14);
    shape('#c6dc53',[[0,486],[93,467],[132,466],[132,470],[61,477],[0,494]]);
    g.fillStyle='#f9f7de';g.fillRect(19,435,95,3);g.fillRect(24,499,85,3);
    const map = canvasTexture(sheet);
    const m = new MeshStandardMaterial({map,emissive:'#ffe9cd',emissiveMap:map,roughness:.62});
    m.userData.dayGlow=.46;
    m.userData.nightGlow=.91;
    return m;
}

function at(f,x,y,d) {
    const [X,Z] = f.point(x,d);
    return [X,f.base+y,Z];
}
function print(f,x,y,w,h,d,top=450,bottom=490,left=top===450?161:0,right=1024) {
    const a=1-bottom/512,b=1-top/512;
    f.batch.quad(at(f,x-w/2,y,d),at(f,x+w/2,y,d),at(f,x+w/2,y+h,d),at(f,x-w/2,y+h,d),
        '#ffffff','print',[left/1024,a,right/1024,a,right/1024,b,left/1024,b]);
}

// Recessed display room, seen through all bays of a frontage. The continuous
// walls close the corners behind the posts even when looking along the glass.
function room(f,y,eastWindow=false) {
    const X=f.span/2;
    f.box(X,y-2.3,f.span,2.3,.035,2.71,'#75594a');
    f.box(X,y,f.span,3.58,-2.58,.1,'#735140');
    for (let x=.21;x<f.span;x+=.32) f.panel(x,y,.019,3.31,-2.561,'#493834');
    f.box(X,3.3,f.span,1.13,.054,2.71,'#584334');
    f.box(.035,y,.07,3.58,.05,2.69,'#62493c');
    if (!eastWindow) f.box(f.span-.035,y,.07,3.58,.05,2.69,'#62493c');
    for (let x=1; x<f.span-.1; x+=2.3) {
        const [X,Z]=f.point(x,-1.32);
        f.box(x,3.088,.027,.225,-1.318,.027,charcoal);
        f.batch.cyl(X,f.base+2.92,Z,.21,.18,'#9d6940','paint',8,.36);
        print(f,x,2.893,.34,.056,-1.152);
    }
    print(f,X,2.89,f.span-.22,.055,-2.55);
}

// Souvenir tees on hangers, shelf stock and the freestanding display that
// flanks the west entrance. Offset successive rows inside the room.
function shirts(f,x,d,i) {
    for (const s of [-1,1]) f.box(x+s*.872,2.288,.028,1.03,d,.04,charcoal);
    f.box(x,2.28,1.9,.04,d,.055,charcoal);
    for (let j=0;j<3;j++) {
        const u=x+(j-1)*.594, c=stock[(i*3+j)%stock.length];
        f.box(u,2.08,.022,.23,d+.005,.044,ivory);
        f.box(u,1.45,.44,.65,d+.06,.108,c);
        for (const side of [-1,1]) {
            const [X,Z]=f.point(u+side*.236,d);
            f.batch.boxC(X,f.base+1.96,Z,.189,.239,.086,c,'paint',f.yaw,0,side*.53);
        }
        print(f,u,1.8,.289,.088,d+.071,10,211,754,1020);
    }
}

function rack(f,x,y,d,seed) {
    if (y>0) f.box(x,-.126,1.705,y+.126,d-.06,.39,'#635345');
    for (const s of [-1,1]) f.box(x+s*.846,y,.046,1.28,d,.41,'#554534');
    for (let i=0;i<=3;i++) {
        f.box(x,y+i*.41,1.73,.061,d+.018,.483,i===3?'#b89266':'#5e4c40');
        if(i===3) break;
        for (let j=0;j<5;j++) {
            const u=x+.32*(j-2), c=stock[(seed+i*5+j)%stock.length];
            const h=.19+((seed+j*5+i)%3)*.057;
            f.box(u,y+i*.41+.061,.273,h,d-.029,.251,c);
            f.panel(u,y+i*.41+.088,.176,.034,d-.018,ivory);
        }
    }
}

// The low solid sides use timber boarding. Upper side windows turn the
// pavilion corners. No apartment windows or extra stores appear on the back.
function side(f,height,c,glazed=false) {
    const X=f.span/2;
    f.box(X,-2,f.span,height+2,.047,.066,c);
    if (f.span<1.2) return;
    for (let y=.28;y<3.3;y+=.29) f.panel(X,y,f.span,.014,.055,'#4d5148');
    f.box(X,3.47,f.span,.184,.148,.108,charcoal);
    if (glazed) {
        const n = Math.round(f.span/1.45);
        for (let i=0;i<n;i++) {
            const w=f.span/n;
            f.panel((i+.5)*w,4.33,w-.062,1.69,.066,i%2?'#405461':'#31464f');
        }
        f.box(X,4.206,f.span,.142,.105,.07,charcoal);
    }
    f.box(X,height-.224,f.span,.224,.214,.219,charcoal);
}

function essentially(faces,colour) {
    const f=faces[8], x=f.span/2;
    for (const [i,s] of faces.entries()) if (s!==f) side(s,8,colour,i===0 || i===7);
    // Exposed side frames turn the front corners. A separate lower frame
    // carries the awning, outside of the upper band of clerestory lights.
    for (const [i,sign] of [[0,-1],[7,1]]) {
        const s=faces[i], edge=sign<0?s.span:0;
        const fromEdge=d=>edge+sign*d;
        s.box(fromEdge(2.38),7.593,4.76,.214,.793,.799,'#a53f25');
        s.box(fromEdge(2.38),7.807,4.76,.166,.82,.845,charcoal);
        s.box(fromEdge(2.36),3.315,4.72,.148,.63,.697,charcoal);
        for (const d of [.159,1.552,2.923,4.296]) {
            s.box(fromEdge(d),-1,.114,8.677,.156,.121,charcoal);
        }
        for (const d of [.847,2.233]) {
            s.panel(fromEdge(d),.217,1.281,2.83,.074,'#364749');
            s.box(fromEdge(d),.128,1.3,.116,.118,.081,teal);
            const [X,Z]=s.point(fromEdge(d),.117);
            s.batch.boxC(X,s.base+5.146,Z,.058,2.059,.06,'#a6a397','paint',s.yaw,0,.56*sign);
        }
    }
    room(f,-.126);
    // Red underside and long overhanging fascia across four upper lights.
    f.box(x,3.3,f.span,4.7,.068,.074,'#484441');
    f.box(x,7.61,f.span+1.38,.23,1.089,1.15,'#a53f25');
    f.box(x,7.823,f.span+1.42,.177,1.15,1.22,charcoal);
    f.box(x,5.82,f.span-.128,1.751,.174,.136,charcoal);
    print(f,x,5.873,f.span-.28,1.638,.187,246,418);
    for (let i=0;i<4;i++) {
        const w=(f.span-.32)/4, u=.16+(i+.5)*w;
        f.box(u,3.876,w-.04,1.944,.139,.095,'#989994');
        f.panel(u,3.993,w-.185,1.733,.157,i%2?'#37444b':'#2a343a');
        const [X,Z]=f.point(u+.86,.193);
        f.batch.boxC(X,f.base+4.861,Z,.047,1.865,.055,'#aea691','paint',f.yaw,0,.243);
    }
    f.box(x,3.31,f.span+.7,.21,1.24,1.276,charcoal);
    f.box(x,3.51,f.span+.72,.078,1.261,1.3,'#777e79');
    f.box(x,3.588,f.span,.245,.133,.102,'#252527');
    for (const s of [-1,1]) {
        const col=x+s*(x-.102), pane=x+s*(x-1.888);
        f.box(col,-1,.198,8.795,.227,.235,charcoal);
        f.box(pane,-1.16,3.39,1.223,.156,.22,teal);
        for (const p of [-1,1]) f.box(pane+p*1.58,.063,.23,3.25,.144,.18,teal);
        f.box(pane,.063,3,.295,.151,.18,teal);
        // Fixed glazing at either side of the wide sliding entrance.
        f.box(pane,.35,.07,2.96,.066,.106,charcoal);
        f.box(pane,3.06,3.16,.247,.153,.18,teal);
        shirts(f,pane,-1.89,s<0?0:2);
        rack(f,pane,.02,-.71,s<0?1:4);
    }
    // A dark back wall behind the open doors, with a second merchandise
    // rail and service counter behind the books on the rolling stand.
    f.panel(x,.01,4.57,2.846,-2.531,'#473636');
    shirts(f,x+.43,-2.27,3);
    f.box(x+.325,-.126,2.553,1.24,-1.83,.672,'#5e3d34');
    f.box(x+.325,1.114,2.671,.09,-1.79,.76,'#ba9056');
    f.box(x+.731,1.204,.431,.26,-2,.132,charcoal);
    rack(f,x-.69,-.125,-.097,2);
    f.box(x+2.833,-.12,1.053,1.163,-.065,.646,'#cb7835');
    f.box(x+2.833,1.043,1.154,.084,-.063,.694,'#efcb81');
    f.panel(x+2.833,.55,.562,.234,-.054,'#e8dab5');
    for (let i=0;i<7;i++) {
        const u=x+2.383+i*.15;
        f.box(u,1.127,.129,.533,-.17,.17,'#90b6c4');
        f.box(u,1.66,.078,.052,-.19,.079,ivory);
        f.panel(u,1.249,.114,.102,-.158,'#dee6e9');
    }
}

// The flanking window opens into the very same room as the two doors,
// without a seam or a second shop inserted across the threshold.
function eastEnd(f,c,recess) {
    f.box(f.span/2,3.216,f.span,4.384,.057,.074,'#c4bea8');
    f.box(f.span/2,7.358,f.span,.242,.2,.22,ivory);
    f.box(f.span/2,3.22,f.span,.22,.183,.198,charcoal);
    const bay=2.6-recess;
    f.box(recess+bay/2,-1.46,bay,2.686,.083,.16,c);
    f.box(recess+bay/2,1.226,bay,.087,.143,.186,charcoal);
    for (const u of [recess+.055,2.536]) f.box(u,1.294,.109,1.967,.094,.123,'#303c36');
    f.box((f.span+2.59)/2,-1.5,f.span-2.59,4.761,.074,.11,c);
    f.box(5.974,-.692,1.42,2.78,.117,.048,charcoal);
    f.panel(5.974,-.62,1.275,2.53,.136,'#546456');
    f.box(6.441,.13,.041,.36,.186,.056,ivory);
    for (const u of [.74,2.12,3.5]) {
        f.panel(u,4.234,1.27,2.57,.07,'#3d535d');
        f.box(u,4.827,1.29,.055,.096,.036,ivory);
    }
}

// The original upper office sits over the green lower extension. See sheet
// A-4. The east entry and six paired bays share one continuous showroom.
function expressly(faces,colour) {
    const f=faces[1], x=f.span/2;
    for (const [i,s] of faces.entries()) if (s!==f && i!==2) side(s,7.6,colour);
    // The southeast pair of doors is diagonal (foundation detail 2/A-3).
    // Recess only the frame inside the rectangular source footprint.
    const recess=1.42;
    const door=streetWall(f.batch,f.point(f.span-recess,0),faces[2].point(recess,0),f.base);
    door.batch=f.batch;
    eastEnd(faces[2],colour,recess);
    room(f,.056,true);
    f.box(x,3.3,f.span,4.3,.065,.086,'#d0cfb5');
    f.box(x,7.262,f.span+.33,.338,.257,.293,'#dbd7bf');
    f.box(x,7.492,f.span+.386,.108,.293,.363,'#8c8981');
    for (let j=0;j<18;j++) {
        const w=(f.span-.228)/18, u=.114+(j+.5)*w;
        f.panel(u,4.42,w-.066,2.665,.097,j%3?'#415661':'#37434a');
        if (j===0 || j===13 || j===16) {
            f.box(u,5.14,w-.042,.071,.13,.067,ivory);
            f.box(u,6.544,w-.027,.076,.131,.067,ivory);
        }
    }
    f.box(6.14,4.446,10.035,2.476,.236,.169,'#343e41');
    print(f,6.14,4.486,9.928,2.382,.249,2,220);
    // Ribbed standing seam metal over the south-facing display windows.
    const end=f.span-recess+.15;
    const slope=(a,b,h,c) => f.quad(at(f,a,3.537+h,1.14),at(f,b,3.537+h,1.14),
        at(f,b,4.372+h,.041),at(f,a,4.372+h,.041),c);
    slope(-.18,end+.22,0,'#547572');
    for (const u of [-.177,end+.217]) {
        const a=at(f,u,3.514,.042), b=at(f,u,3.538,1.14), c=at(f,u,4.371,.042);
        const d=at(f,u,3.514,1.14);
        if (u<0) f.quad(a,d,b,c,'#49615d');
        else f.quad(a,c,b,d,'#49615d');
    }
    for (let j=0;j*.46<end+.26;j++) slope(j*.46-.131,j*.46-.079,.039,'#264c4d');
    f.box(end/2,3.218,end+.464,.325,1.152,1.18,'#353639');
    f.box(end/2,3.48,end+.517,.084,1.193,.127,'#202825');
    const pitch=(f.span-recess-.25)/6, low=.056;
    for (let j=0;j<6;j++) {
        const u=.142+(j+.5)*pitch;
        f.box(u,-1.46,pitch-.002,2.707,.079,.197,colour);
        f.box(u,1.217,pitch,.094,.128,.162,'#364842');
        f.box(u,3.058,pitch,.16,.121,.155,'#33453f');
        f.box(u,1.31,.052,1.751,.049,.148,charcoal);
        for (let i=0; i<2; i++) {
            const mid=u+(.5*i-.25)*pitch, r=pitch*.25;
            for (const s of [-1,1]) {
                const p=[mid-r,.68], q=[mid,.68+s*r];
                for (const [a,b] of [[p,q],[q,[mid+r,.68]]]) {
                    const [X,Z]=f.point((a[0]+b[0])/2,.086);
                    f.batch.boxC(X,f.base+(a[1]+b[1])/2,Z,r*Math.SQRT2,.024,.014,
                        '#435c51','paint',f.yaw,0,Math.atan2(b[1]-a[1],r));
                }
            }
        }
        if(j===0 || j===2 || j===5) {
            rack(f,u,.867,j===2?-.746:-1.16,j+2);
        } else {
            shirts(f,u,-1.118,j+1);
            f.box(u,.056,1.88,1.26,-.668,.79,'#6d4a30');
            f.box(u,1.316,1.961,.07,-.637,.84,'#c19565');
            for (const s of [-1,1]) {
                f.box(u+s*.502,1.386,.347,.185,-.66,.151,ivory);
                f.panel(u+s*.502,1.415,.303,.122,-.651,stock[j+s]);
            }
        }
    }
    for (let j=0;j<=6;j++) {
        const u=.142+j*pitch;
        f.box(u,-1.46,.223,4.736,.202,.259,'#504d40');
        if (j>0) print(f,u,1.18,.202,1.701,.215,434,506,1,130);
    }
    const w=door.span, u=w/2;
    for (const x of [0,u,w]) door.box(x,low,.094,3.228,.113,.147,'#3c443e');
    for (const j of [-1,1]) {
        door.box(u+j*.135,.952,.048,.442,.15,.065,ivory);
        door.box(u+j*w*.25,low,w*.5,.286,.052,.141,charcoal);
    }
    door.box(u,2.789,w,.093,.101,.117,'#39453b');
    door.box(u,3.216,w,.1,.1,.16,'#39453b');
    print(door,u,2.889,.464,.156,.073);
    const back=f.span-w/2;
    f.panel(back,.06,w,2.775,-2.49,'#413326');
    f.panel(back,2.2,1.077,.265,-2.434,'#76512d');
    f.box(back-1.739,.057,.743,.946,-1.71,.571,'#664734');
    f.box(back-1.739,1.003,.776,.07,-1.686,.598,'#c2a066');
    f.box(back-1.711,1.073,.349,.282,-1.911,.148,charcoal);
}
