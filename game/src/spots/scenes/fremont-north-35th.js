// The 2018 outline at 926 predates demolition. The newer OSM way covers
// the south home only. See research/fremont-north-35th.md for the north home.
import { footprintCoverage } from '../../building-parts.js';
import { GeoBatch, distPolyline, polyBox } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { buildBuildings, COL, roadWidth } from '../osm.js';

const former = 'w234934554', south = 'w1267615566';
const oldRing = [[83.1,42.9],[85.2,34.8],[86.5,35.1],[87.2,32.6],[93.6,34.2],[92.2,39.6],
    [93.6,39.9],[92.3,44.9],[90.2,44.3],[89.5,47.1],[83.4,45.5],[84.1,43.1]];
const currentRing = [[86.854,33.255],[92.799,34.510],[90.658,44.881],[84.461,43.475]];
const garage = 'w234934639';
const garageRing = [[98.4,37.2],[99.5,31.4],[103.3,32.2],[102.2,37.9]];

function occupied(data, old, ring) {
    const box = polyBox(ring);
    for (const b of data.buildings) {
        if (b === old || !b.poly?.length) continue;
        const p = polyBox(b.poly);
        if (p.x1 < box.x0 || p.x0 > box.x1 || p.z1 < box.z0 || p.z0 > box.z1) continue;
        const { area, uncovered } = footprintCoverage(ring, [b.poly]);
        if (area - uncovered > .001) return true;
    }
    return false;
}

// At 930 the detached garage is gone in the 2025 county orthophoto.
// Accept only this exact snapshot and the runtime bounds memo.
export function north35Apron(data) {
    if (data.id !== 'fremont-troll') return;
    const old = data.buildings.find(b => b.id === garage);
    if (!old || !old.backdrop || old.k !== 'yes' ||
        Object.keys(old).some(k => !['id', 'poly', 'k', 'backdrop', '_bb'].includes(k)) ||
        JSON.stringify(old.poly) !== JSON.stringify(garageRing) || occupied(data, old, garageRing)) return;
    return old;
}

// Only retire this exact obsolete, untagged-height record. An updated OSM
// outline, a mapped replacement or a part on this site invalidates the review.
export function north35Home(data) {
    if (data.id !== 'fremont-troll') return;
    const old = data.buildings.find(b => b.id === former);
    if (!old || old.addr !== '926 North 35th Street' || old.k !== 'yes' || old.part || old.hasParts ||
        old.holes?.length || old.shop || old.amenity || old.h || old.lv || old.minH || old.minLv ||
        old.roof || old.roofTags || old.c || JSON.stringify(old.poly) !== JSON.stringify(oldRing)) return;
    if (!data.buildings.some(b => b.id === south && b.addr === old.addr && !b.part)) return;
    if (occupied(data, old, currentRing)) return;
    return { id: 'seattle-2023:1270261431', addr: '928 North 35th Street', k: 'house',
        poly: currentRing.map(p => [...p]), estimatedHeight: 8.55, estimatedRoof: 'flat', backdrop: true };
}

// The north end is uphill. Fit the assessor's porch and projecting floor
// inside the measured outer ring. The roof and collision keep their datum.
function north35Walls(ctx, home, member) {
    const batch = new GeoBatch(), base = member.top - home.estimatedHeight;
    const low = member.minHeight - base, top = member.top - base, projection = 4.52;
    const [nw,ne,se,sw] = home.poly;
    const lerp = (a,b,t) => a.map((x,i) => x + t*(b[i]-x));
    const front = .914 / 10.54, porch = 1.829 / 10.54;
    const left = lerp(nw,sw,front), right = lerp(ne,se,front);
    const west = lerp(sw,nw,porch), sill = lerp(sw,se,.35);
    const corner = lerp(west,lerp(se,ne,porch),.35);
    const white = '#e3e2dd', grey = '#79767b', seam = '#59575b', trim = '#e8e7e1';
    const dark = '#36353b', glass = '#425568';
    function face(a,b,y,end,colour) {
        const f = streetWall(batch,a,b,base);
        f.panel(f.span/2,y,f.span,end-y,0,colour);
        return f;
    }
    function light(f,x,y,w,h,colour=glass) {
        f.box(x,y,w,h,.043,.044,trim);
        f.panel(x,y+.045,w-.09,h-.09,.052,colour);
    }
    function soffit(poly) {
        batch.quad(...poly.map(([x,z])=>[x,base+projection,z]),'#716e70','paint');
    }

    // Two slot windows, three smaller lights and a bank of tall lights
    // above the projecting soffit face the paved approach from the alley.
    const alley = face(right,left,low,projection,grey);
    const upper = face(ne,nw,projection,top,grey);
    soffit([nw,ne,right,left]);
    for (const [f,y,end] of [[alley,low,projection],[upper,projection,top]]) {
        for (const t of [.32,.7]) f.panel(t*f.span,y,.022,end-y,.009,seam);
        for (let h=y+.98;h<end-.08;h+=1.06) f.panel(f.span/2,h,f.span,.021,.012,seam);
    }
    for (const t of [.31,.55]) light(alley,alley.span*t,1.23,.77,.23);
    for (const t of [.16,.5,.75]) light(alley,alley.span*t,3.08,.66,.49,'#647684');
    for (const t of [.17,.5,.81]) light(upper,upper.span*t,5.08,.77,1.98);
    upper.panel(.5*upper.span,6.07,.69,.052,.061,trim);

    // Lower southwest corner opens into the porch under the third floor.
    const south = face(sill,se,low,projection,white);
    const recess = face(west,corner,low,projection,'#c4c2bc');
    face(corner,sill,low,projection,white);
    const facade = face(sw,se,projection,top,white);
    soffit([west,corner,sill,sw]);
    recess.box(1.1,-1.48,1.04,2.35,.052,.06,dark);
    recess.panel(1.1,-1.41,.88,2.21,.066,'#65574d');
    recess.box(1.1,.99,1.89,.085,.84,.86,dark);
    for (const y of [-1.03,1.98]) light(south,.85,y,.89,1.76);
    for (const x of [1.39,3.11]) light(facade,x,5.14,.89,1.82);
    south.box(1.63,low,.066,projection-low,.081,.085,trim);
    facade.box(1.63+.35*facade.span,projection,.066,top-projection,.081,.085,trim);

    const east = face(se,right,low,projection,white);
    const eastTop = face(se,ne,projection,top,white);
    light(east,2.23,-1.18,1.06,2.12,'#655348');
    light(east,5.75,-1.1,.62,1.02);
    for (const [f,y] of [[east,2.12],[eastTop,5.23]]) {
        light(f,2.24,y,.84,1.66);
        light(f,6.25,y+.24,.56,1.27);
    }
    const side = face(left,west,low,projection,grey);
    const sideTop = face(nw,sw,projection,top,grey);
    for (const x of [2.1,4.85]) light(side,x,2.38,.68,1.14);
    for (const x of [3,6.61]) light(sideTop,x,5.42,.73,1.41);

    // An inset solid parapet with a dark metal cap surrounds the flat deck.
    // Join the corners on shared vertices, including the non-square returns.
    const inset = (a,b) => lerp(lerp(a[0],a[1],.024),lerp(b[0],b[1],.024),.014);
    const inner = [inset([nw,ne],[sw,se]), inset([ne,nw],[se,sw]),
        inset([se,sw],[ne,nw]), inset([sw,se],[nw,ne])];
    for (let i=0;i<4;i++) {
        const j=(i+1)%4, a=home.poly[j], b=home.poly[i];
        face(a,b,top,top+.78,i===0||i===3 ? grey : white);
        face(a,b,top+.78,top+.85,dark);
        face(inner[i],inner[j],top,top+.85,'#666367');
        batch.quad(...[a,b,inner[i],inner[j]].map(([x,z])=>[x,member.top+.85,z]),dark,'paint');
    }
    approach(ctx,batch,alley);
    return batch.build('fremont-928-walls');
}

// The approach is in the backdrop. Stop both plank screens at the alley
// margin and keep the walkable collision outline independent of this trim.
function approach(ctx,batch,wall) {
    const way = ctx.data.ways.find(w => w.id==='w6325231' && w.service==='alley');
    if (!way) return;
    const ends = [.12,wall.span-.12];
    const reach = ends.map(u => distPolyline(...wall.point(u,0),way.pts).d - roadWidth(way)/2);
    if (reach.some(d=>d<3 || d>5)) return;
    const [a,b] = ends.map((u,i)=>wall.point(u,reach[i]));
    const poly = [wall.point(ends[0],0),a,b,wall.point(ends[1],0)];
    if (occupied(ctx.data,ctx.data.buildings.find(b=>b.id===former),poly)) return;
    ctx.painter.poly(poly,'#a5a19b','slab');
    for (let i=0;i<2;i++) {
        const start=wall.point(ends[i],1), end=wall.point(ends[i],reach[i]-.13);
        const f=streetWall(batch,start,end,0);
        const ground=u=>ctx.ground.heightAt(...f.point(u,0));
        for (let j=0;j<3;j++) {
            const u=j*f.span/2;
            f.box(u,ground(u)-.04,.095,1.59,.05,.1,'#62534a');
        }
        for (let j=0;j<2;j++) {
            const u=(j+.5)*f.span/2, y=ground(u);
            for (let k=-1;k<10;k++) {
                const shade=['#89735e','#806b59','#917f6e'][(k+i+j+1)%3];
                f.box(u,y+.145*k,f.span/2-.09,.137,.025,.05,shade);
            }
        }
    }
}

export function north35Backdrop(ctx, options) {
    const home = north35Home(ctx.data), apron = north35Apron(ctx.data);
    if (!home && !apron) return ctx.osmBackdrop(options);
    // The signed plan still owns the OSM rows. Retire only the obsolete
    // standalone volumes at emission and keep both maps consistent.
    const retired = ctx.retiredSourceIds ??= new Set();
    if (home) retired.add(former);
    if (apron) retired.add(garage);
    ctx.osmBackdrop(options);
    if (apron) ctx.painter.poly(apron.poly, COL.concreteRoad, 'slab');
    ctx.extras.mapBuildings = ctx.data.buildings.filter(b => b !== apron)
        .map(b => home && b.id === former ? home : b);
    if (!home) return;
    const building = buildBuildings({ buildings: [home] }, ctx.ground);
    building.group.name = 'fremont-928';
    ctx.painter.poly(home.poly, COL.building, 'none');
    const shell = building.group.getObjectByName('osm-buildings:f-house');
    const [member] = building.sourceMembers;
    if (shell && member?.source === home.id && !member.residual && building.sourceMembers.length === 1) {
        building.group.remove(shell);
        shell.geometry.dispose();
        building.group.add(north35Walls(ctx, home, member));
    }
    ctx.add(building.group);
    ctx.colliders.push(...building.colliders);
}
