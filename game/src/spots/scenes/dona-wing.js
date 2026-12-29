// The demolished annex and replacement are different structures. Site,
// measurements and photographic limits are recorded in research/dona-wing.md.
import { Shape, Path, ExtrudeGeometry } from '../../../vendor/three.module.min.js';
import { footprintCoverage } from '../../building-parts.js';
import { GeoBatch, polyBox } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { streetWall } from '../street-wall.js';

const former = 'w678184262';
const trace = [[-263.3,-520.2],[-240.7,-510.2],[-245,-500.5],[-267.6,-510.5]];
const station = 'bucuresti-2026:dona-4';
const step = 3.56, eaves = step*4, roof = eaves+.59;
const charcoal = '#283245', steel = '#697789', reveal = '#172233';
const eye = [3.65,6.55], radius = 1.58;
// Metres east along the old northern wall, then south perpendicular to it.
// The north return is a floor shorter. The circular canopy projects above
// the entrance court. Neither the overhang nor the opening blocks walking.
const shell = [[8.9,4],[26.1,4],[26.1,16.1],[14.45,16.1],[14.45,21.8],
    [2.45,21.8],[1.68,20.2],[2.45,17.5],[1.68,15.9],[2.45,13.2],
    [1.68,11.6],[2.45,9.15],[8.9,9.15]];
const lower = [[8.9,.32],[26.1,.32],[26.1,4],[8.9,4]];
const groundRing = [lower[0],lower[1], ...shell.slice(2)];
const canopy = [[.88,3.84],[26.25,3.84],[26.25,16.25],[14.6,16.25],[14.6,21.94],[.88,21.94]];
const forecourt = [[.3,.22],[9,.22],[9,9.5],[.3,9.5]];

export function prepareDonaWing(ctx) {
    const d = ctx.data;
    if (d.id !== 'cismigiu') return;
    const old = d.buildings.find(b=>b.id===former);
    if (!old || !old.backdrop || old.k!=='yes' || old.part || old.hasParts || old.holes?.length ||
        old.amenity || old.name || old.addr || old.shop || old.c || old.mat || old.minH!=null ||
        old.h!=null || old.lv!=null || old.minLv!=null || old.roof || old.roofTags || old.roofH!=null ||
        old.estimatedHeight!=null || old.estimatedLevels!=null || old.estimatedRoof || old.reviewedFloors!=null ||
        ctx.skipBuildings.has(former) || ctx.retiredSourceIds?.has(former) ||
        JSON.stringify(old.poly)!==JSON.stringify(trace)) return;
    const road = d.ways.find(w=>w.id==='w23632949');
    if (!road?.pts.some(([x,z],i)=>x===-261.7 && z===-539 &&
        road.pts[i+1]?.[0]===-279 && road.pts[i+1]?.[1]===-494.7) ||
        !d.buildings.some(b=>b.id==='w230906670' && b.amenity==='police')) return;

    const [[x,z],[ex,ez]] = old.poly;
    const yaw = -Math.atan2(ez-z,ex-x), u = Math.cos(yaw), v = -Math.sin(yaw);
    const world = ([a,b])=>[x+u*a-v*b,z+v*a+u*b];
    const site = [[.3,.22],[26.25,.22],...canopy.slice(2)].map(world);
    const box = polyBox(site);
    // A new mapped structure or part in the yard supersedes this survey.
    for (const b of d.buildings) {
        if (b===old || !b.poly?.length) continue;
        const p=polyBox(b.poly);
        if (p.x1<box.x0 || p.x0>box.x1 || p.z1<box.z0 || p.z0>box.z1) continue;
        const {area,uncovered}=footprintCoverage(site,[b.poly]);
        if (area-uncovered>.001) return;
    }

    const current = {id:station,k:'civic',amenity:'police',name:'Secția 3',poly:groundRing.map(world),
        estimatedHeight:roof,estimatedRoof:'flat',backdrop:true};
    (ctx.retiredSourceIds ??= new Set()).add(former);
    ctx.extras.mapBuildings = (ctx.extras.mapBuildings || d.buildings).map(b=>b.id===former ? current : b);
    ctx.exclude.push(site);
    return () => {
        const {bottom,datum} = sourceRecord(current,0,ctx.ground);
        const b = new GeoBatch();
        // A single foundation avoids a shared wall at the two roof heights.
        b.prism(groundRing,bottom-datum,.12,'#656974');
        b.prism(groundRing,.12,3*step,'#344255','paint');
        b.prism(shell,3*step,eaves,'#344255','paint',{noTop:true});
        b.flat(lower,3*step+.015,'#b7b5af');
        curtain(b);
        portico(b);
        entrance(b,bottom-datum);
        const group = b.build('cismigiu-dona-wing');
        for (const m of group.children) m.geometry.rotateY(yaw).translate(x,datum,z);
        group.userData = {sourceId:station, retiredId:former, originalRing:old.poly, datum,
            roof, floors:4, oculus:world(eye)};
        ctx.painter.poly(forecourt.map(world),'#929397','slab');
        ctx.painter.poly(current.poly,'#818189','none');
        ctx.add(group);
        const collide = (ring,h)=>ctx.poly(ring,{source:station,sources:[station],holes:[],y0:bottom-30,y1:datum+h});
        collide(shell.map(world),eaves);
        collide(lower.map(world),3*step);
        collide(signBase.map(world),1.45);
        collide(seat.map(world),.81);
        collide(door.map(world),2.79);
    };
}

function curtain(b) {
    // Three folded, highly reflective bays along Dona. In the deep reveal
    // the slender fins run continuously past the black floor spandrels.
    const folded=['#8cafc4','#577791','#90acbf','#516a83','#95b4c8','#57758e'];
    const tint=['#5f8097','#6e8da2','#67879b','#4b6681','#68889c'];
    function face(a,end,levels,bay) {
        const f=streetWall(b,a,end,0,true);
        const fold=bay>=5 && bay<=10, court=bay===11 || bay===12;
        const bays=Math.max(1,Math.round(f.span/(fold ? 1.5 : court ? .95 : 1.35))), w=f.span/bays;
        for(let i=0;i<bays;i++) {
            const s=i*w;
            const fin=court ? .24 : fold ? .056 : .105;
            f.box(s,.13,.065,levels*step-.13,fin,fin+.015,charcoal);
            if(court) f.box(s,.13,.042,levels*step-.13,.26,.025,steel);
            for(let level=0;level<levels;level++) {
                const y=level*step, centre=s+w/2;
                const lit=court && (level===0 || ((level*3+i)%7===1 && bay===12));
                const pane=lit?'#d9ac73':fold?folded[bay-5]:tint[(i*3+level+bay)%5];
                const band=fold ? .24 : .91;
                f.panel(centre,y+.14,w-.03,step-band-.14,.025,pane,'glass');
                f.panel(centre,y+step-band,w-.03,band-.03,.023,fold?pane:reveal,'glass');
                if(!fold && (i+bay)%3===0) {
                    f.box(centre,y+1.33,w,.045,.064,.044,charcoal);
                    f.box(centre,y+.14,w,.039,.065,.045,charcoal);
                }
            }
        }
        if(bay===1) f.box(f.span,.13,.065,levels*step-.13,.105,.12,charcoal);
        for(let level=1;level<levels;level++) {
            f.box(f.span/2,step*level-.036,f.span,.067,.049,.045,reveal);
        }
    }
    for(let i=0;i<shell.length;i++) {
        if(i===0) continue; // the north return below the recessed fourth floor
        face(shell[(i+1)%shell.length],shell[i],4,i);
    }
    for(const i of [0,1,3]) face(lower[(i+1)%4],lower[i],3,13+i);
    const top=streetWall(b,shell[1],shell[0],3*step,true);
    const w=top.span/13;
    for(let i=0;i<13;i++) {
        top.panel((i+.5)*w,.14,w-.06,step-.85,.024,tint[i%5],'glass');
        top.box(i*w,.04,.06,step-.04,.11,.13,charcoal);
    }
}

function portico(b) {
    // Extrude a true opening with a lined return. Clip each underside
    // louvre to the circle instead of painting a dark spot on a solid lid.
    const s=new Shape(), hole=new Path(), [cx,cz]=eye;
    for (const [i,[x,z]] of canopy.entries()) {
        if(i===0) s.moveTo(x,-z); else s.lineTo(x,-z);
    }
    s.closePath();
    hole.absarc(cx,-cz,radius,0,2*Math.PI,false);
    s.holes.push(hole);
    const g=new ExtrudeGeometry(s,{depth:roof-eaves,bevelEnabled:false,curveSegments:24});
    g.rotateX(-Math.PI/2).translate(0,eaves,0);
    b.add(g,'paint',null,(x,y,z,nx,ny)=>ny<-.9?'#414858':ny>.9?'#c6c1b8':'#afb4bb');
    g.dispose();
    for(let z=4;z<9.14;z+=.24) {
        const dx=Math.sqrt(Math.max(0,(radius+.06)**2-(z-cz)**2));
        const strip=(a,c)=>b.box((a+c)/2,eaves-.095,z,c-a,.095,.044,'#8c939d','paint');
        if(dx===0) strip(.93,8.87);
        else { strip(.93,cx-dx); strip(cx+dx,8.87); }
    }
    for(let x=1;x<1.66;x+=.24) b.box(x,eaves-.095,15.5,.047,.095,12.7,steel,'paint');
}

const signBase=[[7.6,4.33],[8.94,4.33],[8.94,8.96],[7.6,8.96]];
const seat=[[6.93,5.62],[7.6,5.62],[7.6,7.58],[6.93,7.58]];
const door=Array.from({length:24},(_,i)=>[3.81+1.12*Math.cos(i*Math.PI/12),9.17+1.12*Math.sin(i*Math.PI/12)]);
function entrance(b,bottom) {
    b.prism(signBase,bottom,1.45,'#c8c9ca');
    const f=streetWall(b,signBase[0],signBase[3],0);
    // Raised brushed steel lettering, in the same batch as the frames.
    const glyphs={S:'74717',E:'74747',C:'74447',T:'72222',I:'22222',A:'75755',
        3:'71717',P:'75744',O:'75557',L:'44447'};
    for (const [i,c] of [...'SECTIA 3 POLITIE'].entries()) {
        if(c===' ') continue;
        for (let row=0;row<5;row++) {
            const mask=+glyphs[c][row];
            const count=mask===7 ? 1 : 3, width=mask===7 ? .192 : .064;
            for (let col=0;col<count;col++) if(mask&(4>>col)) {
                f.box(.454+i*.25+(col-(count-1)/2)*.064,.95+(4-row)*.065,width,.065,.065,.067,'#41464c');
            }
        }
    }
    // Steel slats below the lettering. Extend the legs through the sloped
    // ground so that they stay planted on the conformed terrain.
    for(const z of [5.82,7.38]) {
        b.box(7.49,bottom,z,.06,.81-bottom,.063,charcoal,'paint');
        b.box(7.01,bottom,z,.06,.39-bottom,.063,charcoal,'paint');
        b.box(7.25,.34,z,.55,.054,.065,charcoal,'paint');
    }
    for(let i=0;i<6;i++) b.box(7.005+.08*i,.394,6.6,.065,.032,1.96,charcoal,'paint');
    for(let i=0;i<4;i++) b.box(7.435,.525+.074*i,6.6,.05,.055,1.96,charcoal,'paint');
    b.prism(door,bottom,2.61,'#9c886c','glass');
    b.cyl(3.81,2.61,9.17,1.17,.18,charcoal,'paint',24);
    b.cyl(3.81,.025,9.17,1.14,.1,charcoal,'paint',24);
    for(let i=12;i<=23;i+=2) {
        const [x,z]=door[i];
        b.cyl(x,.1,z,.036,2.51,reveal,'paint',8);
    }
    for (const x of [5.13,6.23,7.33]) b.box(x,.13,9.045,.074,2.54,.19,reveal,'paint');
    b.box(6.23,2.65,9.045,2.27,.12,.19,charcoal,'paint');
    for(const x of [6.11,6.35]) b.box(x,.85,8.88,.034,.51,.135,'#b0aaa3','paint');
}
