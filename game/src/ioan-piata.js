// Sfântul Ioan Piață, Unirii. The source is one church, split across the
// assembly and overlap passes. See research/ioan-piata.md for the elevations.
import { rgb, shadeRgb } from './geobuild.js';
import { WALL_TONES } from './building-wall-tones.js';
import { at, tau, mix, centre, scale, face, edge, skirt, wall, band, pyramid } from './heritage-masonry.js';

// Match original rings in the district's projected coordinates, before
// accepting any of the residual pieces. Height, min_height, roof and raw tags
// must still describe the surveyed parts. A changed group stays native.
const source = {
    w658283902: [17,0,"pyramid",{"roof:height":"1","roof:material":"zinc","roof:shape":"pyramidal"},[[-371.4709,29.4166],[-369.6027,36.2513],[-362.5913,34.3398],[-364.4594,27.5052]]],
    w658283903: [20,0,"dome",{"height":"20","roof:height":"2","roof:material":"zinc","roof:shape":"dome"},[[-367.9731,29.5722],[-368.6806,29.9612],[-369.245,30.5502],[-369.5948,31.2837],[-369.7061,32.0838],[-369.5789,32.8728],[-369.2053,33.5952],[-368.6329,34.1731],[-367.9174,34.5398],[-367.0191,34.6732],[-366.1288,34.5065],[-365.3498,34.0286],[-364.7774,33.3285],[-364.4753,32.4728],[-364.4833,31.5615],[-364.8012,30.7169],[-365.3975,30.0279],[-366.1845,29.5722],[-367.0827,29.4166]]],
    w1151976895: [18.3435,0,"pyramid",{},[[-360.8106,23.7267],[-376.5267,28.0275],[-376.1928,29.2277],[-382.306,30.8725],[-381.837,32.6172],[-382.8068,32.8728],[-382.9499,32.9062],[-383.8482,33.1507],[-385.3029,33.5285],[-385.0644,34.4509],[-383.8164,39.0518],[-383.562,39.9742],[-382.0913,39.5519],[-381.1931,39.3074],[-380.1199,39.0073],[-379.6191,40.9188],[-373.4344,39.274],[-372.9813,40.941],[-357.2651,36.6402],[-357.6865,35.1177],[-355.556,34.5621],[-355.9217,33.4063],[-354.6736,32.7395],[-353.7912,31.7504],[-353.2825,30.5391],[-353.203,29.2166],[-353.5607,27.9386],[-354.3159,26.8495],[-355.3811,26.0716],[-356.653,25.6826],[-357.9806,25.7271],[-358.3304,24.4268],[-360.4608,25.0047]]],
    w1474142642: [9,0,"gabled",{"height":"9","roof:height":"2","roof:material":"zinc","roof:shape":"gabled"},[[-382.306,30.8725],[-381.837,32.6172],[-381.1533,35.1511],[-380.7638,35.0288],[-380.3743,36.418],[-380.7797,36.5402],[-380.3584,38.1294],[-380.1119,39.0184],[-379.6191,40.9188],[-373.4344,39.274],[-357.6865,35.1177],[-355.556,34.5621],[-355.9217,33.4063],[-354.6736,32.7395],[-353.7912,31.7504],[-353.2825,30.5391],[-353.203,29.2166],[-353.5607,27.9386],[-354.3159,26.8495],[-355.3811,26.0716],[-356.653,25.6826],[-357.9806,25.7271],[-358.3304,24.4268],[-360.4608,25.0047],[-376.1928,29.2277]]],
    w1474142643: [12,0,"gabled",{"height":"12","roof:height":"2","roof:material":"zinc","roof:shape":"gabled"},[[-376.5267,28.0275],[-376.1928,29.2277],[-375.7159,30.9836],[-373.9749,37.307],[-373.4344,39.274],[-372.9813,40.941],[-357.2651,36.6402],[-357.6865,35.1177],[-360.4608,25.0047],[-360.8106,23.7267]]],
    w1474142644: [17,0,"dome",{"height":"17","roof:height":"2","roof:material":"zinc","roof:shape":"dome"},[[-379.786,32.5728],[-380.7797,34.4287],[-380.104,36.9292],[-378.1087,37.9627],[-375.8669,37.3292],[-374.913,35.5622],[-375.6046,33.0395],[-377.4409,31.9504]]],
    w1474142645: [12,7,"pyramidal",{"height":"12","min_height":"7","roof:height":"1","roof:material":"zinc","roof:shape":"pyramidal"},[[-381.837,32.6172],[-381.1533,35.1511],[-380.7797,36.5402],[-380.3584,38.1294],[-380.1199,39.0073],[-373.9749,37.307],[-375.7159,30.9836]]],
    w1474142646: [1.8,0,"flat",{"height":"1.8"},[[-383.8482,33.1507],[-383.6017,34.0508],[-382.7035,33.7952],[-382.9499,32.9062]]],
    w1474142647: [5,0,"flat",{"height":"5"},[[-383.4905,33.1284],[-383.5938,33.2285],[-383.6574,33.3507],[-383.6812,33.4841],[-383.6494,33.6174],[-383.5779,33.7286],[-383.4666,33.8175],[-383.3394,33.8619],[-383.2043,33.8508],[-383.0771,33.8064],[-382.9817,33.7174],[-382.9181,33.6174],[-382.8863,33.4952],[-382.8942,33.3729],[-382.9419,33.2618],[-383.0294,33.1618],[-383.1327,33.0951],[-383.252,33.0729],[-383.3792,33.084]]],
    w1474142648: [1,0,"flat",{"height":"1"},[[-383.8482,33.1507],[-383.6017,34.0508],[-383.3712,34.8732],[-383.1248,35.7734],[-382.8306,36.8958],[-382.5683,37.8182],[-382.3457,38.6628],[-382.0913,39.5519],[-381.1931,39.3074],[-380.1119,39.0184],[-380.7797,36.5402],[-381.1533,35.1511],[-381.837,32.6172],[-382.8068,32.8728],[-382.9499,32.9062]]],
    w1474142649: [1,0.5,"skillion",{"height":"1","min_height":"0.5","roof:direction":"255","roof:shape":"skillion"},[[-382.0913,39.5519],[-383.562,39.9742],[-383.8164,39.0518],[-382.3457,38.6628]]],
    w1474142650: [5,0,"flat",{"height":"5"},[[-383.0214,34.8621],[-383.1248,34.951],[-383.1884,35.0733],[-383.2043,35.2066],[-383.1725,35.34],[-383.1009,35.4622],[-382.9976,35.54],[-382.8624,35.5845],[-382.7273,35.5845],[-382.6001,35.5289],[-382.5047,35.4511],[-382.4411,35.3511],[-382.4093,35.2288],[-382.4252,35.1066],[-382.4729,34.9844],[-382.5524,34.8954],[-382.6637,34.8288],[-382.7829,34.8065],[-382.9022,34.8177]]],
    w1474142651: [1.8,0,"flat",{"height":"1.8"},[[-383.3712,34.8732],[-383.1248,35.7734],[-382.2265,35.5289],[-382.4729,34.6287]]],
    w1474142652: [5,0,"flat",{"height":"5"},[[-381.988,38.6517],[-382.0913,38.7406],[-382.1549,38.8629],[-382.1708,39.0073],[-382.139,39.1407],[-382.0675,39.2518],[-381.9642,39.3407],[-381.829,39.3741],[-381.6939,39.3741],[-381.5667,39.3296],[-381.4713,39.2407],[-381.4077,39.1407],[-381.3838,39.0184],[-381.3918,38.8962],[-381.4395,38.774],[-381.519,38.685],[-381.6303,38.6184],[-381.7495,38.5961],[-381.8767,38.6073]]],
    w1474142653: [1.8,0,"flat",{"height":"1.8"},[[-382.3457,38.6628],[-382.0913,39.5519],[-381.1931,39.3074],[-381.4395,38.4294]]],
    w1474142654: [5,0,"flat",{"height":"5"},[[-382.465,36.8958],[-382.5683,36.9958],[-382.6319,37.1181],[-382.6478,37.2514],[-382.616,37.3848],[-382.5445,37.4959],[-382.4411,37.5848],[-382.306,37.6293],[-382.1708,37.6182],[-382.0436,37.5737],[-381.9483,37.4848],[-381.8847,37.3848],[-381.8608,37.2626],[-381.8688,37.1403],[-381.9165,37.0292],[-381.996,36.9292],[-382.1072,36.8625],[-382.2265,36.8403],[-382.3457,36.8514]]],
    w1474142655: [1.8,0,"flat",{"height":"1.8"},[[-382.8147,36.9069],[-382.5683,37.8182],[-381.67,37.5737],[-381.9165,36.6624]]],
    w1474142656: [1,0.5,"skillion",{"height":"1","min_height":"0.5","roof:direction":"255","roof:shape":"skillion"},[[-383.6017,34.0508],[-385.0644,34.4509],[-385.3029,33.5285],[-383.8482,33.1507]]],
    w1474142657: [1.1,0,"skillion",{"height":"1.1","roof:direction":"255","roof:height":"1","roof:shape":"skillion"},[[-385.0644,34.4509],[-383.8164,39.0518],[-382.3457,38.6628],[-382.5683,37.8182],[-382.8306,36.8958],[-383.1248,35.7734],[-383.3712,34.8732],[-383.6017,34.0508]]],
    w1474143053: [6,5,"flat",{"height":"6","min_height":"5","roof:material":"zinc"},[[-383.8482,33.1507],[-382.9658,36.3513],[-382.0913,39.5519],[-381.1931,39.3074],[-380.1119,39.0184],[-380.7797,36.5402],[-381.1454,35.1511],[-381.837,32.6172]]],
    w1474245549: [7,4,"flat",{"height":"7","min_height":"4"},[[-381.1454,35.1511],[-380.7797,36.5402],[-380.3743,36.418],[-380.7638,35.0288]]],
    w1474245550: [7,4,"flat",{"height":"7","min_height":"4"},[[-381.1533,35.1511],[-380.7797,36.5402],[-380.3743,36.418],[-380.7638,35.0288]]],
};

// Old Town stores a subset of the same OSM ways in a different metric
// projection. Twelve small members fall below that extract's size cutoff.
// Only fill them in when all retained outlines still describe this church.
export function ioanVisitPlan(data) {
    if (data.id!=='buc-old-town' || data.origin?.lat!==44.4313 || data.origin?.lon!==26.0995 ||
        data.projection?.mLat!==111120.67 || data.projection?.mLon!==79622.95) return;
    const {mLat,mLon}=data.projection;
    const project=([x,z])=>[(x/79494.71453776045+.0095)*mLon,(z/111132+.0016)*mLat];
    const ids=['w1151976895','w658283902','w658283903','w1474142642','w1474142643',
        'w1474142644','w1474142645','w1474142648','w1474142657','w1474143053'];
    const existing=data.buildings.filter(b=>Object.hasOwn(source,b.id));
    const byId=new Map(existing.map(b=>[b.id,b]));
    if (existing.length!==ids.length || ids.some(id=>!byId.has(id))) return;
    const parts=new Map();
    for (const [sourceId,[h,minH,,tags,original]] of Object.entries(source)) {
        const projected=original.map(project), b=byId.get(sourceId);
        if (b) {
            // One short segment of the landing is simplified in both
            // enclosing visit rings on the decimetre grid.
            const expected=projected.map(p=>p.map(v=>Math.round(v*10)/10))
                .filter(([x,z])=>x!==372.9 || z!==210.7);
            if (!b.backdrop || (sourceId===ids[0] ? !b.hasParts || b.part : !b.part) ||
                b.holes?.length || b.levels || b.roofTags || b.estimatedHeight!=null ||
                b.h!==(tags.height==null?undefined:h) || (b.minH??0)!==minH ||
                b.roof!==tags['roof:shape'] || (b.roofH??0)!==Number(tags['roof:height']||0) ||
                b.poly?.length!==expected.length ||
                expected.some(([x,z],i)=>x!==b.poly[i][0] || z!==b.poly[i][1])) return;
        }
        const ring=b?.poly || projected, riseM=Number(tags['roof:height']||0);
        const roofProfile={riseM,eavesM:h-riseM};
        if (b?.roof==='gabled') {
            const [x,z]=ring[0], [x1,z1]=ring.at(-1), length=Math.hypot(x1-x,z1-z);
            const nx=(z-z1)/length, nz=(x1-x)/length;
            const across=ring.map(([a,b])=>nx*a+nz*b);
            Object.assign(roofProfile,{axis:[nx,nz],low:Math.min(...across),high:Math.max(...across)});
        }
        parts.set(sourceId,{sourceId,h,minH,ring,c:centre(ring),roofProfile,colour:'#e3d8c1'});
    }
    const court=courtEdges(parts,id=>data.buildings.find(b=>b.id===id)?.poly);
    return {ids,parts,byId,base:byId.get(ids[0]),court};
}

export function ioanPiataPlan(records) {
    const parts = new Map(), members = new Set();
    for (const b of records) {
        const ref = source[b.sourceId];
        if (!ref) continue;
        if (b.passages?.length || b.holes?.length || b.underground || b.shrunk || b.canopy) return;
        members.add(b);
        if (b.derivedFrom != null) continue;
        const [h, min, roof, tags, ring] = ref;
        const raw = b.roofProfile?.originalOSM;
        if (!raw || Object.keys(raw).length !== Object.keys(tags).length ||
            Object.keys(tags).some(k => raw[k] !== tags[k]) || parts.has(b.sourceId) ||
            b.h !== h || b.minH !== min || b.roof !== roof || b.levels ||
            b.ring.length !== ring.length || ring.some(([x,z],i) => x !== b.ring[i][0] || z !== b.ring[i][1])) return;
        parts.set(b.sourceId,b);
    }
    if (parts.size !== Object.keys(source).length) return;
    const base = parts.get('w1151976895'), pier = parts.get('w658283902');
    const current = new Map([...parts.values()].map(b => [b.i,b]));
    if (!base.skip || !pier.skip || base.assemblyParts?.length !== 20 ||
        !base.assemblyParts.every(i => current.has(i)) ||
        base.assemblyPrimary !== parts.get('w1474142642').i) return;
    for (const b of members) {
        if (b.assembly?.some(v => !members.has(v)) || b.overlapCutBy?.some(i => !current.has(i))) return;
        if (b.derivedFrom != null && (current.get(b.derivedFrom)?.sourceId !== b.sourceId || b.skip)) return;
    }
    const court=courtEdges(parts,id=>records.find(b=>b.sourceId===id && !b.skip && b.derivedFrom==null)?.ring);
    return { parts, members, base, court };
}

const zinc = rgb('#9b948b'), seam = rgb('#766e67'), ivory = rgb('#eee7d9'), shadow = rgb('#b2a898');
const iron = rgb('#302e2f'), dark = rgb('#352923'), wood = rgb('#5a3826'), oak = rgb('#85603f');
const gold = rgb('#bf9a59'), brass = rgb('#876638'), blue = rgb('#273553'), up = [0,1,0];
const tone = b => rgb(b.sourceColour || (b.reviewedColour && b.colour) || WALL_TONES[b.sourceId] || b.colour);

// Preserve the gable direction and the split return around the eastern
// apse. Each slope follows its own half of the actual outer polygon.
function gable(m,b,from,col) {
    const p=b.ring, r=b.roofProfile, [nx,nz]=r.axis, mid=(r.low+r.high)*.5;
    const along=([x,z])=>x*nx+z*nz-mid;
    const y=q=>b.h-r.riseM*Math.min(1,Math.abs(along(q))/(r.high-mid));
    const ridge=[];
    for (let i=0;i<p.length;i++) {
        const a=p[i], end=p[(i+1)%p.length], d=along(a), e=along(end);
        ridge.push(a);
        if(d*e<0)ridge.push(mix(a,end,d/(d-e)));
    }
    const centreline=centre(p), roof=b.roofColour ? rgb(b.roofColour) : zinc;
    for(let i=0;i<ridge.length;i++){
        const a=ridge[i], q=ridge[(i+1)%ridge.length];
        const f=edge(m,a,q,centreline);
        m.face4(at(a,from),at(q,from),at(q,y(q)),at(a,y(a)),col,f.n);
    }
    for(const s of [-1,1]){
        const half=ridge.filter(q=>s*along(q)>=-1e-6);
        const c=centre(half);
        for(let j=0;j<half.length;j++) {
            const a=half[j], q=half[(j+1)%half.length];
            m.face3(at(a,y(a)),at(q,y(q)),at(c,y(c)),roof,up);
        }
    }
}

// The east drum is circular. The western belfry has eight straight faces.
// Both have zinc domes over the actual OSM ring and arched apertures.
function tower(m,b,from,bell) {
    const r=b.ring,c=centre(r),e=b.roofProfile.eavesM,col=tone(b);
    const metal=b.roofColour ? rgb(b.roofColour) : zinc;
    // Continue below the roof intersection to avoid a daylight gap at the eaves.
    wall(m,r,from-.69,e,col);
    band(m,r,from,.16,1.047,ivory);
    band(m,r,e-.49,.19,1.055,ivory);
    band(m,r,e-.30,.27,1.119,ivory);
    for(let i=0;i<r.length;i++) {
        const f=edge(m,r[i],r[(i+1)%r.length],c),w=Math.min(1.05,f.len*.56);
        const bottom=from+.23, h=e-.68-bottom;
        f.recess(0,bottom,w,h,.025,bell?dark:rgb('#222530'));
        if(bell) {
            for(let j=1;j<=10;j++) f.panel(0,bottom+(h-w/2)*j/11,w,.046,.046,wood);
        } else {
            f.panel(0,bottom,.031,h,.04,brass);
            for(let j=1;j<=5;j++) f.panel(0,bottom+(h-w/2)*j/6,w,.04,.042,seam);
        }
    }
    let prev=scale(r,c,1.12), prevY=e;
    for(let j=1;j<=6;j++) {
        const a=j*Math.PI/13, top=e+(b.h-e)*Math.sin(a), next=scale(r,c,Math.cos(a));
        skirt(m,prev,prevY,next,top,metal);
        for(let i=0;i<r.length;i++) {
            const k=(i+1)%r.length;
            const p=scale([prev[i],mix(prev[i],prev[k],.024)],c,1.009);
            const q=scale([next[i],mix(next[i],next[k],.024)],c,1.009);
            m.face4(at(p[0],prevY),at(p[1],prevY),at(q[1],top),at(q[0],top),seam,up);
        }
        prev=next; prevY=top;
    }
    pyramid(m,prev,prevY,b.h,seam);
    cross(m,c,b.h,1);
}

function cross(m,[x,z],base,s) {
    const arm=(u,y,w,h)=>m.box(x+.259*u*s,base+y*s,z+.966*u*s,w*s,h*s,.102*s,.262-Math.PI/2,iron);
    arm(0,-.055,.105,1.23);
    arm(0,.72,.93,.099);
    for(const dx of [-.425,.425]) arm(dx,.65,.115,.238);
    arm(0,1.026,.214,.104);
    arm(0,.12,.4,.066);
}

// A folded arcaded band runs around the chancel. Place each panel on its
// actual facet so the curved wall and the central window stay registered.
function envelope(m,parts) {
    const p = n=>parts.get('w14741426'+n);
    const nave=p(43), lower=p(42), neck=p(45);
    gable(m,lower,0,tone(lower));
    gable(m,nave,0,tone(nave));
    for(const b of [lower,nave]) {
        const r=b.ring, c=centre(r), h=b.roofProfile.eavesM;
        band(m,r,h-.42,.16,1.015,ivory);
        band(m,r,h-.26,.25,1.026,ivory);
        band(m,r,h-.062,.064,1.03,seam);
        for(let i=0;i<r.length;i++) {
            const f=edge(m,r[i],r[(i+1)%r.length],c);
            if(b===lower && i>=12 && i<=20){
                f.recess(0,5.04,f.len-.27,1.55,.017,null);
                f.box(0,4.83,f.len+.035,.18,.014,.19,ivory);
                f.box(0,4.74,f.len+.02,.09,.018,.113,shadow);
                f.recess(0,1.32,f.len-.27,3.34,.022,i===16 ? wood : null);
                if(i===16) {
                    f.recess(0,1.47,.79,3.05,.06,blue,wood);
                    for(let j=1;j<5;j++) f.panel(0,1.48+j*.52,.76,.049,.09,oak);
                    f.panel(0,1.46,.059,2.97,.11,oak);
                    f.box(0,1.3,1.05,.1,.08,.25,ivory);
                }
            } else if (b===nave && f.len>14){
                for(let j=-4;j<=4;j++){
                    const u=f.len*j/9;
                    f.recess(u,7.44,f.len/9-.29,2.11,.014,null);
                    f.recess(u,1.39,1.22,5.54,.01,j%2===0?null:blue);
                    if(j%2) {
                        f.panel(u,1.43,.055,5.43,.036,oak);
                        for(let k=1;k<6;k++) f.panel(u,1.45+.81*k,1.21,.06,.044,wood);
                        f.box(u,1.29,1.47,.13,.05,.26,ivory);
                    }
                }
                f.box(0,7.14,f.len,.19,.065,.22,ivory);
                f.box(0,.18,f.len,1,.04,.13,shadow);
            }
        }
    }
    wall(m,neck.ring,7,11,tone(neck));
    band(m,neck.ring,10.72,.27,1.053,ivory);
    pyramid(m,neck.ring,11,12,neck.roofColour ? rgb(neck.roofColour) : zinc);
    tower(m,p(44),11.5,true);
    // The square eastern drum support has no tagged total height. In the
    // street photographs the square stops below the ring of narrow windows.
    const pier=parts.get('w658283902');
    wall(m,pier.ring,10,12.19,tone(pier));
    pyramid(m,pier.ring,12.19,13.19,pier.roofColour ? rgb(pier.roofColour) : zinc);
    tower(m,parts.get('w658283903'),12.78,false);
}

// Three small original colour studies suggest the doorway mosaics.
// The church identifies the outer subjects as Peter and Paul.
// Narrow inlaid strips on the door panels and the halo fields. These are
// original small-scale motifs, with no photographic textures on the mesh.
function inlay(m,f) {
    const pale = rgb('#c49460'), wine=rgb('#863d35'), umber=rgb('#422e26'), leaf=rgb('#c39754');
    const ribbon=(x,y,u,v,w,d,col)=>{
        const k=w/(2*Math.hypot(u-x,v-y)), dx=(y-v)*k, dy=(u-x)*k;
        m.face4(f.pt(x+dx,y+dy,d),f.pt(x-dx,y-dy,d),f.pt(u-dx,v-dy,d),f.pt(u+dx,v+dy,d),col,f.n);
    };
    for(const s of [-1,1]) {
        const x=s*1.68;
        // Folded mantle and tiny hexagonal stars on the dark field.
        for(let i=0;i<4;i++){
            ribbon(x-.165+i*.096,3.57,x+.24-i*.121,3.03,.031,.174,leaf);
            ribbon(x-.171+i*.082,2.13,x+.16-i*.035,2.88,.02,.179,i%2?gold:oak);
            for(const k of [-1,1]) f.round(x+k*.404,3.03+i*.229,.021,.029,.151,leaf,0,tau,5);
        }
        f.round(x,3.917,.114,.128,.168,pale);
        f.round(x,3.814,.084,.079,.176,umber);
        for(const k of [-1,1]) f.panel(x+.048*k,3.922,.044,.018,.182,umber);
        f.panel(x,3.123,.023,.124,.195,brass);
        f.panel(x,3.19,.104,.022,.199,brass);
        // The four small carved rosettes below the tall door panels.
        const u=s*.315;
        for(const y of [1.37,1.99]){
            for(let i=0;i<8;i++){
                const a=i*Math.PI/4;
                ribbon(u,y,u+.154*Math.cos(a),y+.168*Math.sin(a),.031,.368,oak);
            }
            f.round(u,y,.063,.059,.373,brass,0,tau,8);
        }
        for(const k of [-1,1]) {
            f.panel(u+.224*k,2.367,.017,.912,.368,brass);
            ribbon(u+.135*k,2.49,u,3.034,.029,.378,oak);
        }
        f.arch(u,3.087,.218,.021,.374,brass);
        f.round(u,3.034,.098,.11,.374,oak);
        for(let j=0;j<11;j++){
            const a=(.72+j*.038)*s;
            ribbon(a,1.13+j*.194,a+.04*s,1.207+j*.194,.022,.273,gold);
            ribbon(a+.04*s,1.207+j*.194,a,1.29+j*.194,.022,.273,oak);
        }
        // Above the door.
        ribbon(.10*s,3.987,.262*s,3.842,.119,.215,wine);
        ribbon(.266*s,3.86,.415*s,4.112,.031,.212,gold);
        f.round(.43*s,4.121,.044,.057,.22,pale,0,tau,6);
        f.panel(.056*s,4.19,.042,.019,.239,dark);
        for(let i=1;i<=4;i++) f.round(s*(.213+i*.089),4.15-.031*i,.018,.021,.192,leaf,0,tau,5);
    }
    f.round(0,4.165,.097,.119,.229,pale);
    f.round(0,4.076,.084,.071,.234,umber);
    f.panel(0,3.81,.101,.187,.238,brass);
    f.panel(0,3.895,.263,.044,.241,gold);
}

function portal(m,f) {
    f.box(0,1,1.406,2.55,.064,.19,brass);
    for(const s of [-1,1]) {
        const x=s*1.68;
        f.recess(x,1.87,1.21,2.52,.048,brass);
        f.recess(x,1.97,1.03,2.31,.084,blue,gold);
        f.round(x,3.91,.229,.229,.123,gold);
        f.round(x,3.91,.142,.177,.144,oak);
        f.round(x,3.97,.126,.117,.161,rgb('#663922'));
        f.round(x,2.94,.36,.81,.13,s>0?rgb('#445643'):rgb('#844b35'));
        f.panel(x-.06,2.13,.47,1.46,.146,s<0?rgb('#a07e49'):rgb('#516951'));
        f.panel(x+.15,2.16,.044,1.43,.17,gold);
        f.panel(x+.04,3.12,.23,.26,.18,oak);
        f.panel(x+.06,3.14,.193,.216,.188,gold);
        f.box(s*.666,1,.59,2.53,.202,.17,brass);
        f.box(s*.318,1,.63,2.45,.277,.092,wood);
        for(let j=0;j<3;j++) {
            const y=1.1+j*.62;
            f.panel(s*.315,y,.489,j<2?.54:1.02,.332,oak);
            f.panel(s*.315,y+.045,.406,j<2?.45:.92,.341,dark);
            f.round(s*.315,y+(j===2?.53:.27),.161,j===2?.392:.187,.355,wood);
        }
        f.box(s*.076,2.07,.032,.171,.35,.073,gold);
    }
    f.box(0,3.43,1.87,.3,.192,.27,brass);
    for(let j=-7;j<=7;j++) f.round(j*.122,3.58,.037,.062,.336,gold,0,tau,6);
    f.round(0,3.76,.84,.77,.145,blue,0,Math.PI);
    f.arch(0,3.76,.83,.09,.177,gold);
    f.round(0,4.19,.19,.19,.186,gold);
    f.round(0,4.18,.119,.145,.2,oak);
    f.panel(0,3.76,.47,.29,.186,rgb('#823e30'));
    f.round(0,7.22,1.68,1.42,.069,blue,0,Math.PI,22);
    for(let j=-3;j<=3;j++){
        const h=1.17-.054*j*j;
        f.panel(j*.414,7.22,.38,h-.18,.105,[oak,blue,rgb('#7e4530'),rgb('#526450')][(j+3) & 3]);
        f.round(j*.414,7.22+h-.137,.143,.143,.123,gold);
        f.round(j*.414,7.22+h-.14,.087,.116,.134,oak);
    }
    for(const [r,col] of [[1.66,shadow],[1.74,ivory],[1.84,shadow],[1.94,ivory]])f.arch(0,7.22,r,.11,.161,col);
    f.box(0,7.07,3.91,.147,.084,.243,ivory);
    for(const s of [-1,1]) {
        f.recess(s*4.25,1.28,1.404,4.91,.06,null);
        f.box(s*3.27,.15,.117,8.13,.155,.112,seam);
        for(const y of [1.45,3.56,6.29]) f.box(s*3.27,y,.159,.071,.169,.153,iron);
        f.box(s*4.26,.15,1.84,.82,.033,.103,shadow);
    }
    for (const [y,n,w,h] of [[6.08,6,1.065,1.017],[9.28,6,1.01,1.314]]) {
        for(let j=0;j<n;j++)f.recess((j-2.5)*w,y,w-.23,h,.04,null);
        f.box(0,y+h+.076,6.62,.109,.045,.22,ivory);
    }
}

// The arcade is hollow. The front infill and the curved soffit share the
// same endpoints, leaving a view of the recessed doors from either side.
function porch(m,f,u,shafts,lintel,stair,cheeks) {
    const y=5, depth=2.086, cornice=tone(lintel);
    f.box(0,5.626,6.65,.37,depth/2,depth,cornice);
    for(let j=0;j<3;j++) {
        const lo=u[j]+.286, hi=u[j+1]-.286, centre=(lo+hi)/2;
        const arc=a=>[centre-(hi-lo)*.5*Math.cos(a),y+.621*Math.sin(a)];
        for(let k=0;k<12;k++){
            const [x1,y1]=arc(k*Math.PI/12), [x2,y2]=arc((k+1)*Math.PI/12);
            for(const d of [0,depth])m.face4(f.pt(x1,y1,d),f.pt(x2,y2,d),f.pt(x2,5.626,d),
                f.pt(x1,5.626,d),cornice,d?f.n:f.n.map(v=>-v));
            m.face4(f.pt(x1,y1,0),f.pt(x2,y2,0),f.pt(x2,y2,depth),f.pt(x1,y1,depth),shadow,[0,-1,0]);
        }
        if(j!==1) {
            // The two outer gates are fixed. The central opening is clear.
            for(let i=0;i<=7;i++){
                const x=lo+(hi-lo)*i/7;
                f.box(x,1,.023,1.03,2.123,.038,iron);
                f.round(x,2.059,.029,.05,2.13,iron,0,tau,6);
                if(i<7)for(let k=0;k<4;k++) {
                    const mid=x+(hi-lo)/14;
                    const r=.066, p=(dx,dy)=>f.pt(mid+dx,1.22+k*.197+dy,2.144);
                    const q=(i,w)=>p(Math.cos(i*Math.PI/2)*w,Math.sin(i*Math.PI/2)*w*1.21);
                    for(let t=0;t<4;t++) m.face4(q(t,r),q(t+1,r),q(t+1,r+.012),q(t,r+.012),iron,f.n);
                }
            }
            for(const h of [1.09,1.92,2]) f.box(centre,h,hi-lo,.032,2.13,.04,iron);
        }
    }
    for(let j=0;j<4;j++){
        const x=u[j], outer=j===0||j===3, shift=j===0?-.044:j===3?.044:0;
        f.box(x+shift,5,outer?.66:.572,.626,depth/2,depth,cornice);
        f.round(x,5.70,.125,.125,2.102,shadow);
        f.round(x,5.70,.112,.112,2.117,ivory);
        if(!outer) {
            f.box(x,5.23,.127,.2,2.191,.117,iron);
            f.panel(x,5.256,.071,.132,2.262,rgb('#fae0ae'));
            f.box(x,5.43,.16,.048,2.189,.154,iron);
            f.box(x,5.48,.031,.13,2.17,.093,iron);
        }
        const b=shafts[j],c=centre(b.ring);
        // Shallow flutes sit in the existing round OSM shafts.
        wall(m,b.ring,1.8,4.59,tone(b));
        for(let k=0;k<b.ring.length;k++){
            const a=b.ring[k],d=b.ring[(k+1)%b.ring.length];
            const p=mix(c,a,1.01),q=mix(c,mix(a,d,.184),1.01),n=[a[0]-c[0],0,a[1]-c[1]];
            m.face4(at(p,1.88),at(q,1.88),at(q,4.53),at(p,4.53),shadeRgb(tone(b),.86),n);
        }
        band(m,b.ring,1.8,.097,1.123,ivory);
        band(m,b.ring,4.5,.09,1.092,gold);
        skirt(m,b.ring,4.59,scale(b.ring,c,1.18),4.89,gold);
        f.box(x,4.89,.93,.11,1.607,.96,ivory);
        for(let i=-3;i<=3;i++){
            f.round(x+i*.113,4.77,.048,.127,2.084,i%2?gold:brass,0,tau,6);
        }
    }
    f.box(0,5.89,6.74,.114,2.04,.26,ivory);
    f.box(0,6,6.63,.31,2.015,.125,cornice);
    for(let i=-12;i<=12;i++){
        f.round(.262*i,6.178,.062,.079,2.084,shadow,0,tau,6);
        f.box(.262*i,6.245,.19,.092,2.048,.132,ivory);
    }
    const a=f.pt(0,0,2.016);
    cross(m,[a[0],a[2]],6.32,.665);

    // Terminate each tread at the edge of the smooth ramp.
    const stone=tone(stair), run=1.505, first=3.595, left=-2.39, right=1.53;
    for (let j=0;j<6;j++) {
        const h=stair.h*(j+1)/6, d=first-run*((j+.5)/6);
        f.box((right+left)/2,0,right-left,h,d,run/6,shadeRgb(stone,.89));
        f.box((right+left)/2,h-.039,right-left,.039,d+.01,.28,stone);
    }
    for (const [lo,hi,cheek] of [[right,2.39,null],[2.39,3.33,cheeks[1]],[-3.33,left,cheeks[0]]]) {
        const y0=cheek?.minH ?? .027, y1=cheek?.h ?? stair.h;
        const p=(x,t,h=0)=>f.pt(x,y0+(y1-y0)*t+h,first-run*t);
        const colour=cheek ? tone(cheek) : iron;
        m.face4(p(lo,0),p(hi,0),p(hi,1),p(lo,1),colour,up);
        for (const x of [lo,hi]) {
            const v=p(x,0),w=p(x,1);
            m.face4(v,w,[w[0],0,w[2]],[v[0],0,v[2]],cheek?shadow:iron,
                [(x===lo?-1:1)*f.n[2],0,(x===lo?1:-1)*f.n[0]]);
        }
        f.panel((lo+hi)/2,0,hi-lo,y0,first,colour);
        const x=cheek?(lo+hi)/2:lo, h=cheek ? .653 : .71;
        for(let i=0;i<=5;i++) f.box(x,p(x,i/5)[1],.033,h,first-run*i/5,.039,iron);
        for (const v of (cheek?[h,h-.22]:[h])) {
            m.face4(p(x-.026,0,v),p(x+.026,0,v),p(x+.026,1,v),p(x-.026,1,v),iron,up);
            for(const sign of [-1,1]){
                const u=x+sign*.026;
                m.face4(p(u,0,v-.038),p(u,0,v),p(u,1,v),p(u,1,v-.038),iron,[sign*f.n[2],0,-sign*f.n[0]]);
            }
        }
    }
}

// The front gate slides across the left side of the opening in the
// January 2026 view. Its ends are the two corners along Brătianu, not
// the corners of the church. Validate them in the landing's local frame.
function courtEdges(parts,getRing) {
    const landing=parts.get('w1474142648').ring;
    const a=landing[12],b=landing[9],mid=mix(a,b,.5);
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    const point=(u,d)=>[mid[0]+(dx*u-dz*d)/len,mid[1]+(dz*u+dx*d)/len];
    const left=getRing('w1448367605'),right=getRing('w1524375502');
    const near=(p,u,d)=>p && Math.hypot(p[0]-point(u,d)[0],p[1]-point(u,d)[1])<.18;
    if (!near(left?.[0],-6.43,12.61) || !near(left[12],-7.23,.81) ||
        !near(right?.[15],2.87,11.3) || !near(right[16],4.05,6.66)) return;
    return {front:[left[0],right[15]],rear:[point(-7.17,-.05),point(4.99,-.05)]};
}

// Terrain heights are local to the church mesh in the visit. The district
// is flat. One layer of tessellated stone avoids any coplanar decals.
export function drawIoanCourt(m,{court},ground=()=>0,blocked) {
    if (!court) return;
    const {front:[a,b],rear:[p,q]}=court;
    const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
    const nx=-dz/len, nz=dx/len;
    const point=(u,d)=>[a[0]+nz*u+nx*d,a[1]-nx*u+nz*d];
    if (blocked) for(let i=0;i<=12;i++) if (blocked(...point(i*len/12,0),.12)) return;
    const localY=k=>ground(k[0],k[1]);
    const slab=rgb('#b5a596'), edgeStone=rgb('#8c7e72');
    const tile=(u,v)=>{
        const k=mix(mix(p,q,u),mix(a,b,u),v);
        return at(k,localY(k)*Math.min(1,v*2)+.025);
    };
    for (let j=0;j<17;j++) for (let i=0;i<14;i++) {
        const shade=.962+((j*43+i*23+i*j*7)%11)*.007;
        const c=i===0 || i===13 || j===16 ? edgeStone : shadeRgb(slab,shade);
        m.face4(tile(i/14,j/17),tile((i+1)/14,j/17),
            tile((i+1)/14,(j+1)/17),tile(i/14,(j+1)/17),c,up);
    }
    const width=len*.576, gate=face(m,a,nx,nz);
    const y=Math.max(localY(a),localY(point(width,0)))+.046;
    const post=(u,w,h)=>{
        const bottom=localY(point(u,0));
        gate.box(u,bottom,w,y+h-bottom,0,w,iron);
    };
    for (const u of [.09,width/2,width-.06]) {
        post(u,.095,2.79);
        gate.box(u,y+2.795,.118,.05,0,.118,iron);
    }
    for (const t of [0,.18,1.14,2.46,2.64]) gate.box(width/2,y+t,width,.041,0,.062,iron);
    for (let i=1;i<36;i++) if (i!==18) {
        const u=i*width/36;
        gate.box(u,y,.026,2.746,0,.024,iron);
        gate.box(u,y+2.735,.041,.063,0,.041,iron);
        if (i%3===0) {
            gate.box(u,y+1.1,.065,.108,0,.061,brass);
            gate.box(u,y+.89,.034,.46,0,.034,iron);
            gate.box(u,y+1.244,.19,.029,0,.036,iron);
        }
    }
    for(const u of [width*.25,width*.75]) {
        gate.arch(u,y+1.42,.42,.027,.028,iron);
        gate.box(u,y+1.42,.046,.69,0,.045,iron);
        gate.box(u,y+1.94,.247,.034,0,.046,iron);
    }
    const [x,z]=point(width/2,0), hw=width/2, hd=.066;
    return {x,z,hw,hd,r:Math.hypot(hw,hd),angle:Math.atan2(nx,nz),minH:0,h:2.86,
        poly:[point(0,-hd),point(width,-hd),point(width,hd),point(0,hd)],
        prop:true,kind:'gate',estimated:true};
}

export function drawIoanPiata({parts},m,collision,foundation=0) {
    const start=m.ic, part=n=>parts.get('w14741426'+n);
    const landing=part(48),piers=[46,51,55,53].map(part),shafts=[47,50,54,52].map(part);
    const a=landing.ring[12], b=landing.ring[9];
    const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
    const f=face(m,mix(a,b,.5),-dz/len,dx/len);
    const u=shafts.map(k=>((k.c[0]-a[0])*dx+(k.c[1]-a[1])*dz)/len-len/2);
    if (foundation<0) for (const b of [part(42),part(43),landing])
        wall(m,b.ring,foundation,0,tone(b));
    envelope(m,parts);
    wall(m,landing.ring,0,1,tone(landing));
    m.flatFan(landing.ring,1,tone(landing));
    for(let i=0;i<4;i++) {
        const k=piers[i];
        wall(m,k.ring,1,1.8,tone(k));
        m.flatFan(k.ring,1.8,tone(k));
        f.panel(u[i],1.12,.79,.628,2.113,shadow);
        f.panel(u[i],1.14,.743,.582,2.125,ivory);
        f.panel(u[i],1.18,.66,.48,2.142,tone(k));
    }
    portal(m,f);
    inlay(m,f);
    porch(m,f,u,shafts,parts.get('w1474143053'),part(57),[part(56),part(49)]);
    // Keep the source support intervals rather than erecting a solid
    // collider over the entire parent polygon or across its arch openings.
    for(const b of parts.values()){
        if (b.sourceId==='w1151976895') continue;
        const {ring:poly,minH,h,sourceId}=b;
        const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);
        const hw=(Math.max(...xs)-Math.min(...xs))/2,hd=(Math.max(...zs)-Math.min(...zs))/2;
        collision.push({x:Math.min(...xs)+hw,z:Math.min(...zs)+hd,hw,hd,r:Math.hypot(hw,hd),
            poly,holes:[],minH,h,y0:minH,y1:h,angle:0,sourceId});
    }
    return (m.ic-start)/3;
}
