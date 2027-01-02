// Calea Plevnei, by Autogara Augustina. Sources and limits in
// research/grozavesti-augustina.md. No substitute footprint or collider.
import { rgb, shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { roofFromFaces } from './dinamo-north.js';
import { wallTools } from './grozavesti-entrances.js';
import { signedArea, TILE } from './world-shared.js';

const plans = {
    w313782056: [7.67, 2, 'gabled', 5.8,
        [[459.8341,-740.7281],[439.5511,-722.2246],[445.9571,-715.2233],[453.7381,-722.3135],
            [451.8783,-724.3361],[464.3883,-735.7494],[463.6491,-736.5607]]],
    w539570118: [5.1, 1, 'gabled', 4.05,
        [[457.7359,-725.2141],[469.6021,-736.0383],[471.6129,-737.8498],[477.1923,-731.6931],[463.2676,-719.1129]]],
    w539570117: [3.2, 1, 'flat', 3.2,
        [[459.8341,-740.7281],[469.7611,-749.652],[476.477,-742.2284],[471.6129,-737.8498],
            [469.6021,-736.0383],[466.6614,-739.2834],[463.6491,-736.5607]]],
    w387598294: [4, 1, 'flat', 4,
        [[487.6756,-707.4441],[513.7925,-728.6814],[518.2353,-723.2359],[492.1106,-701.9986]]],
    w387598421: [2.9, 1, 'flat', 2.9,
        [[474.1801,-712.3561],[511.9168,-745.9847],[517.2816,-739.7613],[480.1251,-705.9327]]],
};
const white = rgb('#e7e4d9'), ink = rgb('#26252a'), red = rgb('#9e2434');
const glass = rgb('#536371'), metal = rgb('#535559');
const lerp = (a,b,t) => [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
const lift = ([x,z],y) => [x,y,z];

function wallFrame(mb,detail,ring,k,sign) {
    const [ax,az]=ring[k], [bx,bz]=ring[(k+1)%ring.length];
    const L=Math.hypot(bx-ax,bz-az), nx=(bz-az)*sign/L, nz=(ax-bx)*sign/L;
    const pt=(s,y,t=0)=>[ax+s*(bx-ax)/L+nx*t,y,az+s*(bz-az)/L+nz*t];
    return {...wallTools(mb,detail,{ax,az,bx,bz,L,nx,nz}), L,pt,nx,nz};
}

// Two long roofs beside the building materials shop. The colour changes
// run across each roof, with no change of height at the sheet joints.
function sheetRoof({ring:[a,b,c,d],h},long) {
    const breaks=long ? [0,.332,.903,1] : [0,.237,1];
    const tones=long ? ['#495c8c','#d1d1cd','#aaa99f'] : ['#8c8a80','#d2d1cb'];
    const faces=[], colours=[];
    for (const [j,tone] of tones.entries()) {
        const s=breaks[j], t=breaks[j+1], col=rgb(tone);
        const lo=lift(lerp(a,b,s),h), hi=lift(lerp(a,b,t),h);
        const p=lift(lerp(d,c,t),h), q=lift(lerp(d,c,s),h);
        faces.push([lo,hi,p],[lo,p,q]);
        colours.push(col,col);
    }
    return {...roofFromFaces(faces,[],[],0),colours};
}

// The street head occupies the entire first bay, with a red cross ridge
// and a blind side gable. Stop it at the step into the narrower brown wing.
function streetRoof(b,mb,col) {
    const [rear,a,c,d,e,f,g]=b.ring, h=b.roofProfile.eavesM;
    const cut=lerp(a,rear,.383), gable=lerp(c,d,.51);
    const apex=lift(gable,b.h), shoulder=lift(lerp(gable,lerp(a,cut,.51),.59),b.h);
    const [A,C,D,E,Q,F,G,R]=[a,c,d,e,cut,f,g,rear].map(p=>lift(p,h));
    const faces=[[A,C,apex],[A,apex,shoulder],[A,shoulder,Q],[Q,shoulder,apex],[Q,apex,E],
        [E,apex,D],[Q,E,F],[Q,F,G],[Q,G,R]];
    const colours=faces.map((_,i)=>rgb(i<6?'#ac403c':'#89675b'));
    mb.face3(C,D,apex,col,[c[1]-d[1],0,d[0]-c[0]]);
    return {...roofFromFaces(faces,[],[],0),colours};
}

// The three arches spring from one sill. Use solid reveals at the sides
// and a shallow curved archivolt above the dark glazing.
function archedWindow({panel,box,mb,detail,pt,nx,nz},s,r,top) {
    const out=[nx,0,nz], centre=pt(s,top,.07);
    const p=(j,radius,d)=>pt(s+radius*Math.cos(j*Math.PI/12),top+radius*.72*Math.sin(j*Math.PI/12),d);
    panel(s-r,s+r,3.46,top+.006,glass,.069);
    for (let i=0;i<12;i++) {
        mb.face3(centre,p(i,r,.07),p(i+1,r,.07),glass,out);
        detail.face4(p(i,r,.177),p(i,r+.14,.177),p(i+1,r+.14,.177),p(i+1,r,.177),white,out);
        detail.face4(p(i,r,.068),p(i,r,.177),p(i+1,r,.177),p(i+1,r,.068),metal,
            [-nx*Math.sin(i*Math.PI/12),-1,-nz*Math.sin(i*Math.PI/12)]);
    }
    for (const x of [s-r-.067,s+r+.067]) box(x,3.45,.13,top-3.45,.166,white);
    box(s,top-.035,r*2,.066,.091,ink,.109);
    if (r>.6) for (const u of [-.5,0,.5]) box(s+u*r,3.46,.038,top-3.46+r*.60,.064,ink,.103);
}

function shop(w,col,sign) {
    const {panel,box,pt,L,nx,nz,detail}=w;
    // Leave space for the recessed display and entrance under the upper bay.
    panel(0,L,2.72,5.8,col);
    panel(0,.65,.18,2.72,col);
    panel(5.12,L,.18,2.72,col);
    panel(.65,5.12,.18,2.72,ink,-.52);
    for (const s of [.65,5.12]) box(s,.18,.064,2.54,.595,metal,-.227);
    box(2.885,2.646,4.47,.074,.64,ink,-.20);
    box(2.885,.18,4.47,.224,.72,metal,-.16);
    box(2.885,.17,4.47,.113,.168,shadeRgb(col,.73),.28);
    for (const s of [1.48,4.28]) {
        // The flanking displays are covered with printed panels. Their small
        // copy is illegible, so use colour fields and the surrounding frame.
        box(s,.41,1.31,2.03,.39,ink,-.259);
        panel(s-.594,s+.594,.477,2.36,rgb('#725547'),-.052);
        panel(s-.594,s+.594,1.487,2.36,rgb('#503d3f'),-.045);
        box(s,1.418,1.286,.078,.133,metal,-.022);
        box(s-.19,1.59,.57,.56,.035,red,-.021);
        for (let j=0;j<4;j++) box(s-.19,1.665+j*.115,.428-.041*j,.029,.042,white,.01,detail);
    }
    for (const s of [.76,2.19,3.56,5.0]) box(s,.4,.139,2.31,.22,metal,-.036);
    for (const s of [.43,5.36]) {
        box(s,.48,.42,2.31,.139,red);
        for (let i=0;i<9;i++) box(s,.623+i*.245,.298,.049,.042,white,.147,detail);
    }
    box(2.88,.26,1.4,.16,.83,metal,-.11);
    box(2.86,.408,1.25,2.2,.065,ink,-.366);
    panel(2.32,3.42,.54,2.56,glass,-.316,TILE.glass);
    for(const s of [2.248,3.495]) box(s,.413,.058,2.112,.41,ink,-.19);
    box(3.27,1.24,.038,.39,.115,white,-.229);
    box(2.89,2.478,4.55,.486,.214,red);
    box(2.89,2.833,4.555,.104,.436,red);
    box(2.89,2.938,4.59,.06,.29,white);
    if (sign) {
        const [x,y,z]=pt(2.89,2.721,.23);
        sign(x,y,z,Math.atan2(nx,nz));
    }

    box(2.91,3.016,4.51,2.69,.535,col);
    box(2.91,2.971,4.68,.141,.684,white);
    panel(1.68,4.10,3.59,5.283,white,.539);
    panel(1.77,4.01,3.692,5.205,glass,.569);
    for (const s of [2.5,3.28]) box(s,3.68,.058,1.55,.075,white,.6);
    box(2.89,4.83,2.24,.054,.075,white,.598);
    box(2.89,3.535,2.71,.094,.22,white,.603);
    for (let i=0;i<11;i++) box(1.803+.216*i,3.206,.047,.321,.082,white,.564,detail);
    for (const s of [6.044,8.702]) archedWindow(w,s,.418,4.93);
    archedWindow(w,7.373,.774,4.93);
    box(7.37,3.357,3.79,.113,.268,white);
    for (const s of [6.99,7.367,7.744]) box(s,2.716,.219,.367,.077,white,.047,detail);
    box(7.37,.18,2.34,2.412,.122,white);
    panel(6.315,8.425,.18,2.47,ink,.133);
    for (let i=0;i<7;i++) box(6.494+i*.29,.28,.051,1.81,.05,metal,.164,detail);
    box(7.37,2.078,2.272,.065,.19,white);
    for (const s of [6.85,7.37,7.89]) box(s,2.137,.06,.28,.085,white,.155,detail);
    box(6.024,3.095,.53,.489,.33,white,.209);
    for (let j=0;j<5;j++) box(6.036,3.158+j*.078,.377,.036,.026,metal,.39,detail);
    box(L/2,5.66,L,.14,.28,white);
}

function house(w,k,col) {
    const {panel,box,L,detail}=w;
    if (k===2) {
        // Yellow base under the blank gable by the waiting area.
        panel(0,L,.18,2.06,rgb('#cda974'));
        panel(0,L,2.06,5.8,col);
        box(L/2,2.053,L,.041,.069,white);
        box(.56,2.42,.4,.234,.197,metal);
        box(.56,2.457,.303,.156,.021,white,.207,detail);
    } else if (k===4) {
        panel(0,L,.18,5.8,shadeRgb(col,.84));
        for (let i=0;i<4;i++) {
            const u=1.78+4.12*i;
            panel(u-.781,u+.781,3.31,4.87,white,.032);
            panel(u-.7,u+.7,3.39,4.79,glass,.056);
            box(u,3.39,.056,1.4,.084,white,.074);
            box(u,4.38,1.4,.048,.081,white,.071,detail);
            box(u,3.235,1.65,.085,.164,white);
        }
    } else {
        panel(0,L,.18,5.8,col);
    }
}

export function augustinaRoof(b,mb,detail,col,y0,sign) {
    const plan=plans[b.sourceId], p=b.roofProfile;
    if (!plan || !p || b.sourceColour || b.sourceRoofColour || b.skip || b.minH || b.assemblySurface ||
        b.overlapCut || b.assembly || b.holes?.length || b.passages?.length || b.flags&1 || y0!==.18) return null;
    const [height,levels,shape,eaves,ring]=plan;
    const measuredFloors=b.sourceId!=='w539570118' && b.sourceId!=='w387598294';
    if (b.h!==height || b.levels!==levels || p.totalM!==height || p.eavesM!==eaves || p.shape!==shape ||
        p.heightSource!==(measuredFloors?'OSM building:levels estimate':'oblique image review estimate') ||
        [p.raw,p.originalOSM].some(tags=>tags && ['height','min_height','roof:height','roof:shape','roof:angle',
            'roof:direction','roof:orientation','roof:levels'].some(k=>tags[k]!=null)) ||
        b.ring.length!==ring.length || b.ring.some(([x,z],i)=>Math.hypot(x-ring[i][0],z-ring[i][1])>.01)) return null;

    const street=b.sourceId==='w313782056', hall=b.sourceId==='w539570118', end=b.sourceId==='w539570117';
    // Honour the district's shared wall cuts with w539570117 and the paint
    // shop. A refreshed height may invalidate one side of the baked union.
    const lower=b.ring.map((_,k)=>{
        if (end && (k===3 || k===6) || b.sourceId==='w387598421' && k===3) return null;
        if (street && k===6 || hall && k===1) return 3.2;
        return y0;
    });
    if (b.sourceSurface) {
        const walls=b.sourceSurface.walls;
        if (walls?.length!==lower.length || walls.some((row,i)=>lower[i]===null ? row.length :
            row.length!==1 || row[0].t0!==0 || Math.abs(row[0].t1-1)>1e-7 ||
            row[0].y0!==lower[i] || row[0].y1!==eaves)) return null;
    }
    const orientation=Math.sign(signedArea(b.ring));
    b.ring.forEach((_,k)=>{
        if (lower[k]===null) return;
        const w=wallFrame(mb,detail,b.ring,k,orientation);
        if (lower[k]>y0) {
            w.panel(0,w.L,lower[k],eaves,col);
            return;
        }
        if (street) {
            if (k===1) shop(w,col,sign);
            else house(w,k,col);
            return;
        }
        const {panel,box,L}=w;
        if (end && k===1) {
            panel(0,L,y0,eaves,col);
            panel(.08,L-.08,eaves-.546,eaves-.072,rgb('#7d433b'),.025);
            for (const [s,width] of [[.38,.86],[3.03,1.12],[7.05,1.43]])
                panel(s,s+width,eaves-.471,eaves-.17,col,.042);
            box(L/2,eaves-.072,L,.072,.09,metal);
        } else {
            panel(0,L,y0,eaves,col,0,TILE.plain);
        }
        if (hall && (k===0 || k===1 || k===3)) box(L/2,eaves-.097,L,.097,.093,metal);
    });
    if (street) return streetRoof(b,mb,col);
    if (hall || end) return roofMesh(b.ring,[],p,triangulate);
    return sheetRoof(b,b.sourceId==='w387598421');
}

export function augustinaSite(id,colour) {
    return plans[id] && (colour || id==='w387598294' || id==='w387598421');
}
