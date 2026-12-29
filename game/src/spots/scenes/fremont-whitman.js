// 3615 Whitman Avenue N. See research/fremont-whitman.md for the street,
// garden and point-cloud references. X east and Z south, in visit metres.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { spotWallColour } from '../wall-review.js';

const id = 'w234934608';
const ring = [[76.4,-69.7],[76,-69.7],[61.5,-69.9],[54.6,-70],[54.6,-72.2],[53.6,-72.2],
    [53.7,-77.9],[54.8,-77.9],[54.9,-85.1],[55.6,-85.1],[55.7,-86.1],[61.9,-86],[61.9,-84.8],
    [62.7,-84.8],[62.7,-85.9],[71.9,-85.7],[71.9,-84.5],[72.8,-84.5],[72.8,-85.9],
    [80,-85.8],[79.9,-77.7],[76.5,-77.7]];
const white = '#e8e8df', trim = '#d8d5c8', shade = '#b6b4aa', frame = '#312f32';
const levels = [.56, 3.39, 6.22], eaves = 9.06;

// A single filtered lap profile for clapboards and blinds. Filtering the
// very fine shadow avoids distant shimmer and thousands of strip triangles.
function laps() {
    const rgba = new Uint8Array(16*4).fill(255);
    for(const [i,value] of [143,202,223,230,235,239,243,247,249,251,252,253,254].entries())
        rgba.fill(value, i*4, i*4+3);
    const map=new THREE.DataTexture(rgba,1,16);
    map.wrapT=THREE.RepeatWrapping;
    map.generateMipmaps=true;
    map.minFilter=THREE.LinearMipmapLinearFilter;
    map.magFilter=THREE.LinearFilter;
    map.needsUpdate=true;
    return new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.81});
}

export function whitmanSource(ctx) {
    if (ctx.data.id !== 'fremont-troll' || ctx.skipBuildings.has(id) || ctx.retiredSourceIds?.has(id)) return;
    const b = ctx.data.buildings.find(r => r.id === id);
    if (b?.k !== 'yes' || b.addr !== '3615 Whitman Avenue North' || b.estimatedHeight !== 11 ||
        spotWallColour(b) !== white || JSON.stringify(b.poly) !== JSON.stringify(ring) ||
        Object.keys(b).some(k => !['id','k','addr','poly','estimatedHeight','_bb'].includes(k))) return;
    return b;
}

// Retain the signed source plan, party wall, map identity and collision.
// Replace only the generic skin on this exact volume. Each face has a top
// vertex. Reject the whole operation if any corner or triangle is missing.
function replaceSkin(group, top) {
    const corners = new Set(ring.map(([x,z]) => Math.round(x*10)*10000 + Math.round(z*10)));
    const changes = [];
    let roof = 0, walls = 0;
    for (const {geometry:g} of group.children) {
        if (!g?.index) continue;
        const p = g.attributes.position, idx = g.index.array, removed = [];
        const onRing = i => {
            const x=p.getX(i), z=p.getZ(i);
            return Math.abs(x*10-Math.round(x*10))<.001 && Math.abs(z*10-Math.round(z*10))<.001 &&
                corners.has(Math.round(x*10)*10000 + Math.round(z*10));
        };
        const atTop = i => Math.abs(p.getY(i)-top)<.0001;
        for(let j=0;j<idx.length;j+=3) {
            const a=idx[j], b=idx[j+1], c=idx[j+2];
            if (!(atTop(a)||atTop(b)||atTop(c)) || !onRing(a) || !onRing(b) || !onRing(c)) continue;
            if(atTop(a)&&atTop(b)&&atTop(c)) roof++;
            else walls++;
            removed.push(j);
        }
        if(removed.length) changes.push({g, removed});
    }
    if(roof!==ring.length-2 || walls!==ring.length*2) return false;
    for(const {g, removed} of changes) {
        const index=g.index.array, kept=[];
        let from=0;
        for(const i of removed) {
            for(;from<i;from++) kept.push(index[from]);
            from+=3;
        }
        for(;from<index.length;from++) kept.push(index[from]);
        g.setIndex(kept);
    }
    return true;
}

// The face runs left to right as viewed from outside. Negative depths
// are inside the mapped outline, including both sides of each loggia.
function face(batch,base,i) {
    const [x,z]=ring[(i+1)%ring.length], [x1,z1]=ring[i];
    const w=Math.hypot(x1-x,z1-z), u=(x1-x)/w, v=(z1-z)/w, yaw=Math.atan2(-v,u);
    const pt=(s,y,d=0)=>[x+u*s-v*d,base+y,z+v*s+u*d];
    const box=(s,y,d,width,h,depth,c)=>batch.box(...pt(s,y,d),width,h,depth,c,'paint',yaw);
    const panel=(s,y,d,width,h,c)=>batch.quad(pt(s-width/2,y,d),pt(s+width/2,y,d),
        pt(s+width/2,y+h,d),pt(s-width/2,y+h,d),c,'paint');
    function siding(a,b,y0,y1,d=0,c=white,step=.146) {
        if (b<=a || y1<=y0) return;
        batch.quad(pt(a,y0,d),pt(b,y0,d),pt(b,y1,d),pt(a,y1,d),c,'clapboard',
            [0,y0/step,1,y0/step,1,y1/step,0,y1/step]);
    }
    function glass(s,y,width,h,d=0,blind=.25) {
        panel(s,y,d+.017,width,h,frame);
        const pane=width/2-.07;
        for(const side of [-1,1]) {
            const x=s+side*width*.246;
            const top=new THREE.Color(side<0?'#94b3c4':'#a7baca'), bottom=new THREE.Color('#384a52');
            panel(x,y+.055,d+.028,pane,h-.11,(_x,py)=>bottom.clone().lerp(top,(py-base-y)/h));
            const drop=(h-.11)*blind;
            if(drop>.03) siding(x-pane/2,x+pane/2,y+h-.055-drop,y+h-.055,d+.039,'#a8adb0',.058);
        }
        for(const dir of [-1,1]) panel(s+dir*(width/2-.023),y,d+.052,.046,h,frame);
        box(s,y-.025,d+.04,width+.072,.051,.109,trim);
    }
    return {w,pt,box,panel,siding,glass};
}

function loggia(f, width, depth, garden=false) {
    const {box,glass,siding} = f;
    for (const [i,y] of levels.entries()) {
        // The photograph shows an open return on the street and a narrow
        // end wall on the garden side. Both bays have side-facing glazing.
        const inner=garden?'#c4bfae':'#c9c4b6';
        siding(0,width,y,y+2.84,-depth,inner);
        glass(width*.55,y+.07,width*.60,2.09,-depth,.16*i);
        box(width-.033,y,-depth/2,.066,2.85,depth,inner);
        box(width-.076,y+.12,-depth*.53,.036,2.11,depth*.82,frame);
        box(width-.107,y+.18,-depth*.53,.031,1.97,depth*.74,'#455566');
        box(width-.132,y+.12,-depth*.53,.026,2.12,.038,frame);
        box(width/2,y-.124,-depth/2,width,.151,depth+.03,trim);
        box(width/2,y+.004,-.052,width,.644,.105,white);
        for (const v of [.135,.277,.422,.569]) box(width/2,y+v,.006,width,.014,.012,shade);
        box(width/2,y+.64,-.048,width,.046,.144,trim);
        for(const v of [.786,1.002]) box(width/2,y+v,-.052,width,.042,.041,frame);
        for(const s of [.14,width-.11]) box(s,y+.63,-.052,.04,.41,.04,frame);
        box(.083,y,-.097,.166,2.83,.194,trim);
        if(garden) {
            box(.044,y,-depth*.66,.088,2.83,depth*.68,inner);
        } else {
            box(.069,y,-depth/2,.138,.66,depth,white);
            for(const v of [.786,1.002]) box(.064,y+v,-depth/2,.043,.042,depth,frame);
        }
        box(width/2,y+2.695,-depth/2,.173,.045,.173,'#eadcbf');
    }
    box(width/2,eaves-.135,-depth/2,width,.13,depth+.04,trim);
}

function whitman(batch,base,low) {
    const front=face(batch,base,19), inner=face(batch,base,21);
    const {siding,glass,box,w}=front, split=3.52;
    siding(0,w,low,levels[0]);
    siding(split,w,levels[0],eaves);
    loggia(front,split,1.91);
    for (const [i,y] of [low+.73,...levels].entries()) {
        glass(4.89,y+.48,1.77,1.62,0,[.77,.06,.14,.81][i]);
        glass(6.81,y+.48,1.77,1.62,0,[.7,.1,.06,.69][i]);
    }
    box(w-.058,low,.042,.095,eaves-low,.085,trim);
    const side=face(batch,base,20);
    side.siding(0,side.w,low,levels[0]);
    side.siding(0,side.w-1.91,levels[0],eaves);
    for (const y of levels) side.glass(.71,y+.49,1.02,1.48);

    // The left stack has thin black pickets in place of the solid half walls.
    const rail=4.17;
    inner.siding(0,inner.w,low,eaves);
    for (const [i,y] of levels.entries()) {
        inner.glass(rail/2,y+.052,3.14,2.12,0,.12);
        inner.glass(6.16,y+.57,1.76,1.39,0,[.34,.23,.08][i]);
        inner.box(rail/2,y-.171,.697,rail,.19,1.50,trim);
        for(const v of [.084,1.083]) inner.box(rail/2,y+v,1.421,rail,.052,.052,frame);
        for(let j=0;j<=31;j++) {
            const s=.043+(rail-.086)*j/31;
            if(j%10===0||j===31) inner.box(s,y,1.422,.044,1.11,.046,frame);
            else inner.panel(s,y+.09,1.422,.031,1,frame);
        }
        for(const s of [.039,rail-.039]) {
            for(const v of [.084,1.083]) inner.box(s,y+v,.702,.048,.051,1.42,frame);
            for(let j=1;j<11;j++) {
                const d=j*.129;
                const p=[inner.pt(s,y+.08,d),inner.pt(s,y+.08,d+.039),inner.pt(s,y+1.08,d+.039),inner.pt(s,y+1.08,d)];
                batch.quad(...p,frame,'paint');
                batch.quad(...p.reverse(),frame,'paint');
            }
        }
        if(i===1) for(const s of [1.15,2.62,3.49]) {
            inner.box(s,y+.107,1.072,.67,.25,.26,'#a46541');
            batch.sphere(...inner.pt(s,y+.4,1.069),.387,.172,.18,'#546633','paint',6,4);
        }
    }
    // Garage and narrow service door on the lower, downhill storey.
    inner.box(5.786,-2.455,.055,2.923,2.57,.113,'#6b6867');
    for(let j=0;j<4;j++) inner.panel(5.786,-1.963+j*.49,.123,2.92,.019,'#4d4947');
    for (const s of [5.13,6.44]) inner.glass(s,-.434,1.147,.349,.118,0);
    inner.box(7.635,-2.45,.055,.72,2.41,.112,'#514f50');
    inner.panel(7.635,-2.397,.127,.653,2.292,'#736c69');
    inner.box(7.378,-1.361,.15,.041,.173,.087,frame);
    inner.box(5.8,.106,.105,3.1,.115,.242,trim);
    inner.box(6.2,.784,.115,.11,.185,.24,frame);
    // Black street numerals on the door in the NWMLS street view.
    for(const [j,bars] of ['abgcd','afgecd','bc','afgcd'].entries()) {
        const s=5.625+j*.116;
        for(const key of bars) {
            const k='abcdefg'.indexOf(key), flat=k===0||k===3||k===6;
            inner.panel(s+(flat?0:k<3?.032:-.032),-.721+[.103,.052,0,0,0,.052,.052][k],
                .139,flat?.076:.012,flat?.012:.057,frame);
        }
    }
}

function winslow(ctx,batch,base,low) {
    const yard=face(batch,base,5), north=face(batch,base,7), split=3.49;
    yard.siding(0,yard.w,low,levels[0]);
    yard.siding(split,yard.w,levels[0],eaves);
    loggia(yard,split,1.51,true);
    north.siding(0,north.w,low,eaves);
    for(const [i,y] of levels.entries()) {
        yard.glass(4.549,y+.516,1.673,1.627,0,[.72,.095,.13][i]);
        north.glass(1.759,y+.556,1.825,1.296,0,.22);
        north.glass(5.892,y+.53,.928,1.417,0,.09);
    }
    yard.box(1.746,3.056,.15,3.49,.189,.349,'#7a5843');
    for(let k=0;k<28;k++) yard.panel(.065+k*.123,3.057,.328,.045,.183,'#cea780');
    for(const s of [1.26,2.755]) yard.panel(s,.114,.021,.316,.266,frame);
    // A short stair runs out to the common yard alongside the lower deck.
    for(let i=0;i<3;i++) {
        const x=53.424-.265*i, y=levels[0]-.156*i;
        batch.box(x,base-.2,-73.841,.265,y+.2,.807,'#8e6c53','paint');
        batch.box(x,base+y,-73.841,.276,.033,.844,'#b7885f','paint');
        ctx.ground.addFloor([[x-.133,-74.26],[x+.133,-74.26],[x+.133,-73.42],[x-.133,-73.42]],base+y+.033);
    }
}

function roof(batch,base) {
    const dark='#555350', fascia='#aca89f';
    const cap=(x,y,z)=>[x,base+y,z];
    // Main east–west ridge and the shallower shed above the easterly bay.
    const ridge=-77.93, west=53.34, east=76.761;
    for(const z of [-86.477,-69.354]) {
        const sign=z>ridge?1:-1;
        const a=cap(west,11,ridge), b=cap(east,11,ridge), c=cap(east,eaves,z), d=cap(west,eaves,z);
        batch.quad(...(sign>0?[d,c,b,a]:[a,b,c,d]),dark,'paint');
        const soffit=(sign>0?[a,b,c,d]:[d,c,b,a]).map(([x,y,z])=>[x,y-.041,z]);
        batch.quad(...soffit,trim,'paint');
        batch.box((west+east)/2,base+eaves-.139,z,east-west,.139,.099,fascia,'paint');
        for(const x of [west,east]) {
            batch.rod(cap(x,eaves-.059,z),cap(x,10.915,ridge),.075,fascia,'paint',5);
        }
    }
    batch.box(78.285,base+eaves-.053,-81.761,4.064,.171,8.718,fascia,'paint');
    batch.box(78.1,base+eaves-.183,-81.761,4.277,.134,8.541,trim,'paint');
    batch.box(76.99,base+eaves-.096,-71.837,1.869,.14,4.723,trim,'paint');
    // Gable end, clipped along the two exact steps in the OSM contour.
    const upper = i=>{
        const f=face(batch,base,i);
        const yAt=z=>11-Math.abs(z-ridge)*(11-eaves)/(z<ridge?8.547:8.576);
        const y0=yAt(f.pt(0,0)[2]), y1=yAt(f.pt(f.w,0)[2]);
        batch.quad(f.pt(0,eaves),f.pt(f.w,eaves),f.pt(f.w,y1),f.pt(0,y0),white,'clapboard',
            [0,eaves/.146,1,eaves/.146,1,y1/.146,0,y0/.146]);
    };
    for(const i of [21,7,6,5,4,3]) upper(i);
    // The ridge continues over the inward step at the eastern end.
    const front=face(batch,base,21);
    batch.quad(front.pt(8,eaves),front.pt(16.49,eaves),front.pt(16.49,eaves+.066),
        front.pt(8,10.97),white,'clapboard',[0,eaves/.146,1,eaves/.146,1,(eaves+.066)/.146,0,10.97/.146]);
    for(const s of [7.192,7.633]) {
        front.panel(s,9.911,.028,.401,.517,frame);
        for(let i=0;i<8;i++) front.panel(s,9.912+i*.064,.044,.39,.017,'#716a63');
    }
    // Three cross gables, with continuous valleys running up the north
    // pitch. Peak placement follows the 2021 LiDAR scan across that return.
    for(const i of [10,14,18]) {
        const f=face(batch,base,i), m=f.w/2, a=f.pt(0,eaves), b=f.pt(f.w,eaves);
        const crown=f.pt(m,10.16), valley=f.pt(m,10.16,-4.88);
        const bottom=eaves/.146, peak=10.16/.146;
        batch.quad(a,b,f.pt(m+.01,10.16),f.pt(m-.01,10.16),white,'clapboard',
            [0,bottom,1,bottom,1,peak,0,peak]);
        // Steeply rising cross caps taper into the long roof.
        const l=f.pt(0,eaves-.019,-4.88), r=f.pt(f.w,eaves-.019,-4.88);
        batch.quad(a,crown,valley,l,dark,'paint');
        batch.quad(crown,b,r,valley,dark,'paint');
        for(const point of [a,b]) batch.rod(point,crown,.073,trim,'paint',5);
    }
}

function grounds(ctx,batch) {
    const g=ctx.ground;
    const shrubs = [[80.49,-78.68,.48,1.24],[80.61,-79.34,.56,1.32],[80.7,-80,.55,1.17],
        [81.5,-78.64,.65,.665],[78.69,-72.42,1.28,.856],[82.8,-72.69,1.025,.5],
        [81.41,-85.32,.77,.68],[82.58,-84.79,.58,.46]];
    for(const [i,[x,z,r,h]] of shrubs.entries()) {
        const y=g.heightAt(x,z);
        batch.sphere(x,y+h*.79,z,r,h,r*.85,i===5?'#65412e':'#476337','paint',6,5);
        batch.sphere(x-.121,y+h*1.165,z-.072,r*.826,h*.824,r*.707,i===5?'#7f493b':'#566d37','paint',6,3);
    }
    ctx.painter.poly([[76.43,-74.015],[76.43,-77.66],[86.89,-77.63],[86.9,-73.18]],'#77777a','asphalt');
    // Lower rockery and the steps visible between the two properties.
    for(let j=0;j<7;j++) {
        const x=82.287+.143*Math.sin(j), z=-81.568-.547*j;
        batch.sphere(x,g.heightAt(x,z)+.12,z,.384,.304,.373,j%2?'#726e63':'#686860','paint',6,4);
    }
    const upper=g.heightAt(79.78,-86.66)+.632;
    for(let i=0;i<3;i++) {
        const x=81.928-.672*i, y=g.heightAt(x,-87.67)-.32;
        batch.box(x,y,-87.67,.664,upper-y,.589,'#766e60','paint');
        batch.box(x,upper,-87.67,.668,.068,.597,'#9a998d','paint');
    }
    for(let i=0;i<6;i++) {
        const x=82.19-i*.314, z=-86.72, y=g.heightAt(x,z)-.278;
        const h=(upper-y)*(i+1)/6;
        batch.box(x,y,z,.315,h,1.239,'#918c7c','paint');
        batch.box(x,y+h,z,.319,.035,1.26,shade,'paint');
        g.addFloor([[x-.157,-87.35],[x+.157,-87.35],[x+.157,-86.09],[x-.157,-86.09]],
            Math.max(y+h+.035,g.heightAt(x,z)));
    }
    const a=82.238,b=80.565;
    batch.rod([a,g.heightAt(a,-87.31)+.881,-87.31],[b,upper+.856,-87.31],.052,white,'paint',6);
    for(let i=0;i<15;i++) {
        const x=a+(b-a)*i/14, y=g.heightAt(a,-87.31)+(upper-g.heightAt(a,-87.31))*i/14;
        batch.box(x,y-.09,-87.31,.042,.962,.042,white,'paint');
    }
    ctx.painter.poly([[47.89,-85.83],[54.61,-85.83],[54.6,-72.18],[47.89,-72.18]],'#627844','grass');
    // The Winslow yard sits above the lane. Fence follows the garden grade.
    const fence=(x0,z0,x1,z1)=>{
        const l=Math.hypot(x1-x0,z1-z0), n=Math.ceil(l/1.91), angle=Math.atan2(z0-z1,x1-x0);
        for(let j=0;j<n;j++) {
            const x=x0+(x1-x0)*(j+.5)/n, z=z0+(z1-z0)*(j+.5)/n, y=g.heightAt(x,z);
            const p=(s,h,d=0)=>[x+Math.cos(angle)*s+Math.sin(angle)*d,y+h,z-Math.sin(angle)*s+Math.cos(angle)*d];
            const strip=(a,b,lo,hi,t,col)=>{
                const pts=[p(a,lo),p(a+t,lo),p(b+t,hi),p(b,hi)];
                batch.quad(...pts,col,'paint');
                batch.quad(...pts.reverse(),col,'paint');
            };
            batch.box(x,y-.283,z,l/n+.012,1.763,.084,'#987e65','paint',angle);
            for(let k=0;k<11;k++) {
                const at=(k-5)*l/(11*n);
                for(const d of [-.051,.051]) {
                    const pts=[p(at,-.16,d),p(at+.014,-.16,d),p(at+.014,1.48,d),p(at,1.48,d)];
                    batch.quad(...(d>0?pts:pts.reverse()),'#79624e','paint');
                }
            }
            batch.box(x,y+1.461,z,l/n+.032,.093,.104,'#765039','paint',angle);
            batch.box(x,y+1.874,z,l/n+.032,.063,.099,'#765039','paint',angle);
            for(let k=0;k<8;k++) for(const s of [-1,1]) {
                const at=(k-3.5)*l/(8*n);
                strip(at-s*.105,at+s*.105,1.513,1.89,.042,'#90735b');
            }
        }
        ctx.box((x0+x1)/2,(z0+z1)/2,l/2,.065,angle,{prop:true,h:1.94});
    };
    fence(47.82,-72.11,47.82,-85.77);
    fence(47.82,-85.77,55.64,-85.77);
    fence(47.82,-72.11,52.107,-72.11);
}

export function whitman3615(ctx) {
    if (!whitmanSource(ctx)) return;
    const built=ctx.extras.buildings;
    const member=built.sourceMembers.find(m=>m.source===id);
    const neighbour=built.sourceMembers.find(m=>m.source==='w1343376898');
    if (!member || member.residual || member.holes.length ||
        !neighbour?.footprint.some(([x,z])=>x===61.5 && z===-69.9) ||
        !neighbour.footprint.some(([x,z])=>x===76 && z===-69.7) ||
        !replaceSkin(built.group,member.top)) return;
    const batch=new GeoBatch(), base=member.top-11, low=member.minHeight-base;
    // Keep the remaining faces on their original edges. No glazing on the
    // shared southern wall or the narrow reveals between the gables.
    for(let i=0;i<ring.length;i++) {
        if([5,7,19,20,21].includes(i)) continue;
        const f=face(batch,base,i);
        f.siding(0,f.w,i===1?neighbour.top-base:low,eaves);
        if(i===10 || i===14) {
            for(const [j,y] of levels.entries()) {
                f.glass(f.w*.27,y+.69,1.376,1.12,0,.135*j);
                f.glass(f.w*.73,y+.717,1.174,1.06,0,.255);
            }
        }
    }
    whitman(batch,base,low);
    winslow(ctx,batch,base,low);
    roof(batch,base);
    grounds(ctx,batch);
    const group=batch.build('whitman-3615',{matOverrides:{clapboard:laps()}});
    group.userData.source=id;
    ctx.add(group);
}
