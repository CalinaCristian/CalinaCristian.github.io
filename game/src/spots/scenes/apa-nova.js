// Strada Aristide Demetriade 2. The west and south street walls share a
// corner, but only the west face has blue ribbons. See research/apa-nova.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const trim = '#dfdfd5', blue = '#79a0b6';
const glass = ['#45555d','#65767c','#515959','#736d66','#879194','#58666a'];

function windowBay(f, x, y, width, height, panes, seed) {
    f.panel(x,y,width,height,.105,trim);
    const step = (width-.065)/panes;
    for (let i=0;i<panes;i++) {
        const cx=x+(i-(panes-1)/2)*step;
        f.panel(cx,y+.06,step-.064,height-.12,.12,glass[(seed+i)%glass.length],'glass');
    }
    f.box(x,y-.052,width+.12,.065,.22,.17,'#aca99d');
}

function condenser(f, x, y) {
    f.box(x,y,.76,.48,.43,.36,'#bdbbb0');
    for (let i=-3;i<=3;i++) {
        const length=2*Math.sqrt(.202**2-(i*.056)**2);
        f.panel(x-.083,y+.214+i*.056,length,.049,.446,'#575852');
    }
    f.panel(x-.083,y+.208,.065,.065,.463,'#bdbbb0');
}

// Clip both diagonals of the grille at the jambs and sill.
function screen(f,x,y,w,h) {
    for (const slope of [-.55,.55]) {
        const point=(u,v)=>{
            const [a,b]=f.point(x+u,.183+slope*.014);
            return [a,f.base+y+v,b];
        };
        for (let start=-w;start<w;start+=.26) {
            const a=(-w/2-start+.014)/slope, b=(w/2-start-.014)/slope;
            const low=Math.max(0,Math.min(a,b)), high=Math.min(h,Math.max(a,b));
            if (high-low<.02) continue;
            const u=start+slope*low,v=start+slope*high;
            f.quad(point(u-.014,low),point(u+.014,low),point(v+.014,high),point(v-.014,high),'#c1c2b6');
        }
    }
}

function ribbons(f,h) {
    const w=f.span;
    for (let j=0;j<4;j++) {
        const y=h*[.102,.38,.58,.78][j], tall=h*(j ? .105 : .18);
        const end=w*(j===3 ? .8 : .883);
        f.panel(end/2,y,end-.018,tall,.079,j ? blue : '#658c9e');
        for (let i=0;i<5;i++) {
            const x=w*(.095+i*.119);
            if (j) {
                windowBay(f,x,y,1.67,tall,2,i+j*2);
                if (i!==3 || j===2) condenser(f,x+(i%2 ? -.51 : .44),y-.56);
            } else {
                // Two short grated openings in the deep lower band.
                for (const sill of [y,y+tall*.7]) {
                    windowBay(f,x,sill,1.74,tall*.3,2,i);
                    for (let k=-5;k<=5;k++) f.panel(x+k*.14,sill,.025,tall*.3,.154,'#797e7c');
                }
            }
        }
        const vent=w*.703;
        f.panel(vent,y+tall-.36,2.75,.36,.101,'#515859');
        for (let i=-4;i<=4;i++) f.panel(vent+i*.29,y+tall-.33,.15,.29,.121,'#97998f');
        f.box(vent,y+tall-.04,2.9,.06,.24,.19,'#666763');
    }
    windowBay(f,w*.66,h*.102,1.65,.73,2,2);
    condenser(f,w*.807,h*.15);
}

function entrance(f,h,foot) {
    const pitch=f.span/5, bay=pitch*.72, sill=h*.146;
    f.box(f.span/2,foot,f.span-.04,sill-foot,.094,.063,'#b4795a');
    f.box(f.span/2,sill-.06,f.span,.084,.15,.096,'#c6b5a5');
    for (let i=0;i<5;i++) {
        const x=(i+.5)*pitch;
        f.panel(x,h*.34,bay,h*.535,.082,blue);
        for (let j=0;j<2;j++) windowBay(f,x,h*(.54+j*.245),bay,h*.117,3,i*3+j);
        if (i) {
            windowBay(f,x,sill,bay,h*.218,3,i);
            f.panel(x,h*.298,bay,.093,.148,trim);
            screen(f,x,sill,bay,h*.218);
            f.box(x-pitch/2,sill,.072,h*.75,.17,.13,'#95918b');
            for (const row of [.46,.78]) condenser(f,x-pitch/2,h*row);
        } else {
            windowBay(f,x,.025,2.55,h*.223,4,1);
            f.panel(x,h*.155,2.55,.105,.141,'#a49e96');
            f.box(x,h*.229,3.94,.16,.65,.62,'#b79c8f');
            windowBay(f,x,h*.34,bay-.44,h*.073,3,0);
            for (const dx of [-.74,.69]) condenser(f,x+dx,h*.25);
        }
    }
    f.box(f.span/2,h*.926,f.span,.16,.44,.41,trim);
}

export function apaNovaFront(ctx) {
    const b=ctx.data.buildings.find(b=>b.id==='w996909635');
    if (!b || b.lv!==4 || b.poly?.length!==8) return;
    const v=ctx.extras.buildings.geometryCache.volumes.find(v=>v.source===b.id);
    const wall=spotWallColour(b);
    if (!v || !wall) return;
    const batch=new GeoBatch(), h=v.h-v.datum, foot=v.minH-v.datum;
    const west=streetWall(batch,b.poly[2],b.poly[3],v.datum);
    const south=streetWall(batch,b.poly[3],b.poly[4],v.datum);
    if (Math.abs(west.span-28.4)>.15 || Math.abs(south.span-24.18)>.15 ||
        Math.cos(west.yaw+2.115)<.999 || Math.cos(south.yaw+.543)<.999) return;
    for (const f of [west,south]) f.box(f.span/2,foot,f.span,h-foot,.054,.08,wall);
    ribbons(west,h);
    entrance(south,h,foot);
    const group=batch.build('apa-nova',{castShadow:false});
    group.userData.noFloor=true;
    ctx.add(group);
}
