// Avenue Bellevue, north retail wing. See research/bellevue-avenue.md for
// the street photograph, two floor plans and the limits of the reconstruction.
import { assemblySignature, ringArea } from './building-parts.js';
import { signatureMatches } from './district-pack.js';
import { rgb, shadeRgb } from './geobuild.js';
import { triangulate } from './triangulate.js';
import { roofMesh } from './building-roofs.js';

const sources = ['w1223091246','w1223091251','w1223667608','w1223667609','w1223667610','w1223667611'];
const roles = ['outline','wing','back','stair','garden','service'];
const ceiling = 3.44; // 0.24 m road datum plus the reviewed 3.2 m covered-road clearance

// The layer=1 outline duplicates the upper part exactly. If left solid it consumes
// all five parts during overlap cutting, leaving a narrow tunnel through a shop.
export function fitAvenueCourt(records) {
    const group = sources.map(id => records.find(b => b.sourceId === id));
    if (group.some((b,i) => !b || b.skip || b.name || b.assembly || b.assemblyParts || b.holes.length ||
        b.roofProfile?.heightSource !== 'OSM building:levels estimate' || b.roofProfile.shape !== 'flat' ||
        b.roofProfile.raw?.['building:levels'] !== (i < 2 ? '2' : '1') ||
        i && b.roofProfile.raw?.['building:min_level'] !== (i === 1 ? '1' : '0'))) return false;
    const [outline,wing,...cores] = group;
    const parts = group.slice(1);
    if (!signatureMatches('h1:0aa325227ef194',assemblySignature(outline,parts))) return false;
    // Retain the native road, including its grade. A changed clearance or another
    // crossing means the dedicated one-band underside is no longer applicable.
    if (cores.some(b => b.passages?.length) || [outline,wing].some(b => !b.passages?.length ||
        b.passages.some(p => p.modelId !== 'avenue-square-covered-street' || p.widthM !== 6 || !(Math.abs(p.ceilingM-ceiling)<1e-6)))) return false;

    outline.skip = true;
    outline.assemblyPrimary = wing.i;
    outline.assemblyParts = outline.replacedByParts = parts.map(p => p.i);
    wing.minH = ceiling;
    wing.avenueGarden = cores[2].sourceId;
    wing.plazaShop = shopArc(records);
    group.forEach((b,i) => { b.avenueCourt = roles[i]; });
    // An entirely open soffit replaces both partial portal cuts. The original
    // reviewed road and passage audit remain available in the district record.
    for (const b of [outline,wing]) { b.passages = []; b.passageSolids = null; }
    return true;
}

const glass = rgb('#718181'), frame = rgb('#3d3935'), soffit = rgb('#e4d9c7');
const coping = rgb('#bbb9ae'), concrete = rgb('#b7afa1'), iron = rgb('#535250');

// Only the projected bays seen in the hotel's Fountain and Entrance
// panoramas. These belong to the separate curved ground-floor part on the
// south side, which keeps its native envelope, ceiling and collision.
const courtTurn=[[-568.5147,-429.6474],[-575.6738,-424.7354],[-576.8069,-425.9134],[-580.3715,-423.2129],
    [-583.8835,-419.9123],[-582.8554,-418.8232],[-583.7559,-417.8897],[-583.4782,-417.6341],
    [-586.8326,-414.0223],[-587.1178,-414.2668],[-587.9958,-413.2332],[-587.7256,-413.0221],
    [-590.6823,-409.1436],[-591.0875,-409.3325],[-591.838,-408.2434],[-591.5228,-407.9656],
    [-592.731,-406.043],[-594.0517,-403.8092]];

function shopArc(records) {
    const b=records.find(b=>b.sourceId==='w1223091249');
    if(!b || b.skip || b.name!=='InterContinental' || b.ring.length!==55 || b.minH!==0 || b.h!==3.6 ||
        b.holes.length || b.roofProfile?.raw?.['building:levels']!=='1') return;
    const ring=b.ring.slice(7,25);
    if(ring.some(([x,z],i)=>Math.hypot(x-courtTurn[i][0],z-courtTurn[i][1])>.002)) return;
    return ring;
}

function shopFront(mb,ring,glassTile) {
    // Dark glass in place of temporary bright leasing wraps in the tour.
    const black=rgb('#28282a'), mirror=rgb('#626f71'), muted=rgb('#4b5050'), lamp=rgb('#f2d7a5');
    for(const i of [0,2,3,7,11,15,16]) {
        const [x,z]=ring[i], [a,b]=ring[i+1];
        const L=Math.hypot(x-a,z-b), dx=(a-x)/L, dz=(b-z)/L, nx=-dz, nz=dx;
        const point=(s,d)=>[x+dx*s+nx*d,z+dz*s+nz*d];
        const bay=(s,t,y,h,d,c=frame,tile=-1)=>mb.wall(...point(s,d),...point(t,d),y,h,nx,nz,c,0,(t-s)/5,0,.5,tile);
        const beam=(s,t,y,h,d,c)=>{
            const [u,v]=point((s+t)/2,d*.5);
            mb.box(u,y,v,t-s,h,d,-Math.atan2(dz,dx),c);
        };
        const start=.13, end=L-.13, n=Math.max(2,Math.round((end-start)/1.14));
        bay(start,end,.12,.24,.069,black);
        bay(start,end,.24,2.35,.067,mirror,glassTile+13*16);
        bay(start,end,2.35,2.68,.064,black);
        for(let k=0;k<4;k++) {
            const y=2.376+k*.075;
            bay(start,end,y,y+.025,.084,iron);
        }
        bay(start,end,2.68,3.49,.067,muted,glassTile+13*16);
        beam(start,end,2.64,.052,.105,black);
        beam(start,end,3.47,.072,.11,black);
        for(let k=0;k<=n;k++) {
            const s=start+(end-start)*k/n;
            beam(s-.031,s+.031,.18,3.35,.12,black);
            if(k===Math.ceil(n/2)) {
                beam(s-.116,s-.092,1.09,.72,.188,coping);
                beam(s+.092,s+.116,1.09,.72,.188,coping);
                const l=Math.max(start,s-1.04),r=Math.min(end,s+1.04);
                beam(l,r,2.28,.072,.128,black);
            }
        }
        if(i>=7) {
            beam(start,end,2.97,.078,1.01,muted);
            beam(start,end,3.05,.068,1.08,black);
            for(const s of [.31,end-.18]) {
                beam(s-.056,s+.056,2.90,.107,1.09,black);
                beam(s-.027,s+.027,2.88,.023,.98,lamp);
            }
        }
    }
}

// Bellevue Way entrance study. The proposal uses the same folded A on the
// long backing blade and the opposite stair end. The outer and inner strokes
// share a mitre. Give the strokes a real return when seen down the lane.
function gatewayMark(mb,a,b,nx,nz,centre,y,width,height,depth) {
    const dx = b[0]-a[0], dz = b[1]-a[1], len = Math.hypot(dx,dz);
    const at = (u,v,d)=>[a[0]+dx*(centre+u*width/len)+nx*d,y+v*height,
        a[1]+dz*(centre+u*width/len)+nz*d];
    const base = rgb('#332e2e');
    for (const side of [-1,1]) {
        const p = at(side*.5,0,depth), q = at(side*.285,0,depth);
        const r = at(0,.66,depth), s = at(0,1,depth);
        mb.face4(p,q,r,s,base,[nx,0,nz]);
        const tx = side*dx/len, tz = side*dz/len;
        mb.face4(p,s,at(0,1,depth-.064),at(side*.5,0,depth-.064),coping,[tx,0,tz]);
        mb.face4(q,r,at(0,.66,depth-.064),at(side*.285,0,depth-.064),iron,[-tx,0,-tz]);
    }
}

// Positions along the north side of the access lane and its opposite wall
// come from p.10 of the leasing plan. Keep all relief shallow enough that the
// original four solid footprints still describe the collision envelopes.
function returnWall(role,i,len,wall,bar,col,joint) {
    const door = (u,span,count) => {
        const bay = span/count;
        bar(u,.24,span+.13,2.42,.047,iron);
        for (let k=0;k<count;k++) {
            const t = u+(k+.5-count/2)*bay/len;
            bar(t,.265,bay-.035,2.32,.079,joint);
            bar(t+(k===0 ? 1 : -1)*(bay*.5-.14)/len,1.16,.042,.34,.12,coping);
        }
    };
    wall(0,.36,joint);
    if (role==='service') {
        wall(.36,2.8,col);
        wall(2.8,ceiling,soffit);
        if (len>.5) bar(.5,2.79,len,.63,.12,soffit);
        if (i===7) door(.5,2.14,2);
        if (i===1) bar(.52,1.57,.29,.24,.04,iron);
    } else if (role==='stair') {
        wall(.36,ceiling,col);
        // Exit shown against the west jamb on the north face. There is no
        // visible outdoor flight or open stair on the carriageway side.
        if (i===3) door(.11,1.06,1);
        for (let k=1,n=Math.ceil(len/1.9);k<n;k++) bar(k/n,.36,.018,ceiling-.36,.034,joint);
    } else {
        wall(.36,ceiling,col);
        if (i!==3) return;
        // The mapped edge runs east to west. Three square posts separate
        // the recessed bays between the end blocks in the measured plan.
        for (const u of [.317,.48,.644]) bar(u,.24,.62,ceiling-.24,.17,soffit);
        for (const u of [.236,.398,.562,.724]) {
            const span = .127*len;
            bar(u,.39,span,2.95,.047,joint);
            for (let k=0;k<3;k++) bar(u+(k-1)*span/3/len,.42,span/3-.03,2.89,.079,col);
        }
        bar(.084,.24,len*.165,ceiling-.24,.19,soffit);
    }
}

// Six round supports read from the leasing plan, aligned to the mapped stair,
// service and garden returns. Keep both the mesh and its collision off the road.
function columns(mb,collision) {
    for (const [x,z] of [[-589.7,-438.3],[-558.8,-446.6],[-552.2,-446.6],[-545.6,-446.6],[-539.6,-446.6],[-533.5,-446.6]]) {
        const r = .24;
        const poly = Array.from({length:10},(_,i) => [x+r*Math.cos(i*Math.PI/5),z+r*Math.sin(i*Math.PI/5)]);
        poly.forEach(([u,v],i) => {
            const [a,b] = poly[(i+1)%poly.length];
            const len = Math.hypot(a-u,b-v);
            mb.wall(u,v,a,b,0,ceiling,(b-v)/len,(u-a)/len,soffit);
        });
        collision.push({x,z,poly,holes:[],r,hw:r,hd:r,h:ceiling,angle:0,minH:0,prop:true,kind:'pier'});
    }
}

// The finished plaza photograph shows a screened return behind the round
// west pier. End it at the curved garden core, south of the through road.
// This is a thin screen inside the upper outline, not a new OSM building.
function gardenScreen(mb,collision) {
    const x0=-592.88, x1=-584.255, z=-440.24;
    const width=x1-x0, centre=(x1+x0)/2, stone=rgb('#9d8e77'), dark=rgb('#383335');
    mb.box(centre,.05,z,width,ceiling-.05,.18,0,stone);
    for (const [a,b] of [[-589.42,-588.74],[-587.52,-584.54]]) {
        mb.wall(a,z+.107,b,z+.107,.55,3.22,0,1,dark);
        for (let j=0;j<11;j++) {
            const lo=.59+j*.236;
            mb.face4([a,lo,z+.197],[b,lo,z+.197],[b,lo+.102,z+.112],[a,lo+.102,z+.112],
                iron,[0,1,1]);
        }
    }
    for(const y of [.94,1.84,2.74]) mb.wall(x0,z+.106,-589.49,z+.106,y,y+.023,0,1,iron);
    collision.push({x:centre,z,hw:width/2,hd:.2,r:Math.hypot(width/2,.2),angle:0,
        h:ceiling,minH:0,y0:0,y1:ceiling,kind:'avenue-screen'});
}

// Two planted areas split around the path over the motor court. These are
// measured in the original Bellevue plane and require the signed assembly
// checked by fitAvenueCourt. Nothing extends into either tower or the street.
const gardens = [
    { tone:'#737942', panels:[[-567.02,-440.35]], ring:[
        [-589.25,-447.29],[-570.13,-447.29],[-570.13,-443.17],[-564.5,-443.17],
        [-560.58,-438.34],[-557.96,-436.63],[-553.94,-435.32],[-567.52,-435.32],
        [-569.93,-438.54],[-571.64,-439.35],[-574.76,-439.85],[-579.09,-439.85],
        [-579.29,-442.97],[-585.73,-442.97],[-585.73,-438.74],[-589.25,-437.74],
        [-592.17,-442.97],[-589.25,-444.68],
    ]},
    { tone:'#727541', panels:[[-549.61,-440.65],[-531.97,-440.55]], ring:[
        [-560.68,-445.58],[-531,-445.58],[-531,-441.26],[-524.36,-441.26],
        [-524.36,-435.93],[-530.9,-435.93],[-530.9,-435.32],[-549.91,-435.32],
        [-553.33,-436.63],[-556.15,-438.34],[-558.57,-441.26],
    ]},
];

function courtRoof(mb,b) {
    const surface = (outer,holes,col)=>{
        const {pts,tris} = triangulate(outer,holes);
        const at = i=>[pts[i][0],b.h,pts[i][1]];
        for (const [u,v,w] of tris) mb.face3(at(u),at(v),at(w),col,[0,1,0]);
    };
    if (b.sourceRoofColour) return surface(b.ring,[],rgb(b.sourceRoofColour));
    // Share each edge between surfaces and keep the three pale panels flush.
    // The orthophoto gives their plan but no reliable height.
    surface(b.ring,gardens.map(g=>g.ring),rgb('#a5a48c'));
    for (const {ring,panels,tone} of gardens) {
        const cuts = panels.map(([x,z])=>[[x-.9,z-.58],[x+.9,z-.58],[x+.9,z+.58],[x-.9,z+.58]]);
        surface(ring,cuts,rgb(tone));
        for (const cut of cuts) surface(cut,[],soffit);
    }
}

export function emitAvenueCourt(b,mb,collision,tones,glassTile,roof=mb) {
    const start = mb.ic, wing = b.avenueCourt === 'wing';
    const {ring,c:[x,z]} = b;
    const sign = Math.sign(ringArea(ring));
    const tone = b.sourceColour || tones[b.sourceId] || b.colour;
    const col = tone ? rgb(tone) : concrete;
    const joint = shadeRgb(col,.54);
    if (wing) {
        const {pts,tris} = triangulate(ring);
        const at = i=>[pts[i][0],ceiling,pts[i][1]];
        for (const [u,v,w] of tris) mb.face3(at(u),at(v),at(w),soffit,[0,-1,0]);
        courtRoof(roof,b);
        columns(mb,collision);
        gardenScreen(mb,collision);
        if (b.plazaShop) shopFront(mb,b.plazaShop,glassTile);
    }
    ring.forEach(([x0,z0],i) => {
        const [x1,z1] = ring[(i+1)%ring.length];
        const dx = x1-x0, dz = z1-z0, len = Math.hypot(dx,dz);
        const nx = sign*dz/len, nz = -sign*dx/len;
        const wall = (lo,hi,colour,panes=0) => mb.wall(x0,z0,x1,z1,lo,hi,nx,nz,colour,
            0,panes/4,0,1,panes ? 14*16+glassTile : -1);
        const bar = (u,y,w,h,d,colour) => mb.box(x0+dx*u+nx*d*.4,y,z0+dz*u+nz*d*.4,
            w,h,d,-Math.atan2(dz,dx),colour);
        if (wing) {
            const panes = Math.max(1,Math.round(len/1.38));
            // The panelled garden core continues across the curved wing on
            // the return directly above it. The other front bays are glazed.
            const panel = i === 2;
            if (panel) {
                const cladding = tones[b.avenueGarden] ? rgb(tones[b.avenueGarden]) : col;
                const dy = (b.h-.54-ceiling)/6;
                for (let j=0; j<6; j++) {
                    const y = ceiling+j*dy;
                    wall(y,y+.024,joint);
                    wall(y+.024,y+dy,j<5 ? cladding : frame);
                }
            } else {
                wall(ceiling,ceiling+.4,frame);
                wall(ceiling+.4,b.h-.86,glass,panes);
                for (let j=0; j<4; j++) {
                    const y = b.h-.86+j*.08;
                    wall(y,y+.025,iron);
                    wall(y+.025,y+.08,frame);
                }
            }
            wall(b.h-.05,b.h,coping);
            const inner=i<8 || i===34;
            const inlay=(s,t,y,h,d,c)=>mb.wall(x0+s*dx+nx*d,z0+s*dz+nz*d,
                x0+t*dx+nx*d,z0+t*dz+nz*d,y,y+h,nx,nz,c);
            if (inner && !panel) {
                // Slim transoms and the deep projecting bronze fins on the
                // courtyard. All projections sit above vehicle clearance.
                for(const y of [3.89,4.74,5.76,6.33]) inlay(0,1,y,.052,.039,frame);
            }
            for (let k=0; k<panes; k++) {
                if (!panel) {
                    const s=(k+.04)/panes, d=inner ? .297 : .162;
                    const u=s-.0475/len, v=s+.0475/len;
                    inlay(u,v,ceiling,b.h-.55-ceiling,d,col);
                    // Merged soffit and cornice hide both ends of each fin.
                    for (const e of [-1,1]) {
                        const px=x0+s*dx+e*.0475*dx/len, pz=z0+s*dz+e*.0475*dz/len;
                        mb.wall(px,pz,px+nx*d,pz+nz*d,ceiling,b.h-.55,e*dx/len,e*dz/len,col);
                    }
                    if (inner) inlay(s-.025/len,s+.025/len,ceiling+.19,b.h-.91-ceiling,d+.013,joint);
                }
                const u = k/panes, v = (k+1)/panes, t = u+.022/len;
                mb.wall(x0+u*dx,z0+u*dz,x0+t*dx,z0+t*dz,b.h-.54,b.h-.05,nx,nz,joint);
                mb.wall(x0+t*dx,z0+t*dz,x0+v*dx,z0+v*dz,b.h-.54,b.h-.05,nx,nz,col);
            }
        } else if (b.avenueCourt === 'garden') {
            wall(0,.64,iron);
            for (let j=0; j<5; j++) {
                const y = .64+j*.56;
                wall(y,y+.025,joint);
                wall(y+.025,y+.56,col);
            }
        } else {
            returnWall(b.avenueCourt,i,len,wall,bar,col,joint);
            if (b.avenueCourt==='back' && i===3)
                gatewayMark(mb,ring[i],ring[0],nx,nz,.084,.28,4.6,3.1,.22);
            if (b.avenueCourt==='stair' && !i)
                gatewayMark(mb,ring[i],ring[1],nx,nz,.5,1.91,1.04,.86,.061);
        }
    });
    collision.push({ x,z,poly:ring,holes:b.holes,r:Math.max(...ring.map(([u,v]) => Math.hypot(u-x,v-z))),
        hw:(b.x1-b.x0)/2,hd:(b.z1-b.z0)/2,angle:0,sourceId:b.sourceId,minH:b.minH,h:b.h,
        y0:b.minH,y1:b.h,roofHeightAt:roofMesh(ring,b.holes,b.roofProfile,triangulate).heightAt });
    return (mb.ic-start)/3;
}
