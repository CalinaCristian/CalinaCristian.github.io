// Slănic entrance courts. References and visibility limits in
// research/old-town-relief.md. Keep the existing hospital batch and passages.
import { streetWall } from '../street-wall.js';
import { oldTownWallPart } from './old-town-wall-part.js';

const limestone='#e9dfcb', timber='#50362c', brick='#ac6757';

function archedLight(f,x) {
    const y=1.24, spring=5.15, w=1.35;
    f.panel(x,y,w+.31,spring-y,.084,limestone);
    f.panel(x,y,w,spring-y,.1,timber);
    f.panel(x,y+.11,w-.22,spring-y-.18,.118,'#373c3e','glass');
    f.panel(x,y,.075,spring-y,.14,timber);
    for (const h of [2.57,3.94,4.52]) f.panel(x,h,w,.074,.132,timber);
    const point=(u,h,d)=>{
        const [X,Z]=f.point(x+u,d);
        return [X,f.base+spring+h,Z];
    };
    // Short segmental head over the timber transom, framed in pale stone.
    const arch=(j,r,rise)=>point(j*r,rise*(1-j*j),.1);
    for(let i=-3;i<3;i++){
        const a=i/3, b=(i+1)/3;
        const lo=arch(a,w/2,.34), hi=arch(b,w/2,.34);
        f.quad(lo,hi,arch(b,(w+.31)/2,.52),arch(a,(w+.31)/2,.52),limestone);
        f.quad(point(a*w/2,0,.1),point(b*w/2,0,.1),hi,lo,timber);
    }
    f.box(x,y-.14,w+.46,.14,.24,.22,limestone);
    f.box(x,5.44,.23,.34,.175,.15,limestone);
}

function courtWall(f,colour,projection,centre) {
    const w=f.span, mid=w/2;
    // Follow the parent past the child junction to the next clear course.
    // Otherwise the generic upper finish leaves just the tops of old sashes.
    f.box(mid,-.8,w,9.29,.043,.055,colour);
    f.box(mid,8.4,w,.18,.19,.2,limestone);
    f.panel(mid,-.8,w,1.6,.058,'#a9a090');
    for(let j=0;j<10;j++) f.panel(mid,.94+.54*j,w,.034,.064,'#9a8d7d');
    for(const [y,h,d] of [[.73,.17,.15],[6.12,.17,.19],[6.38,.26,.26]])
        f.box(mid,y,w,h,d,d+.01,limestone);
    if (projection) {
        if (centre) archedLight(f,mid);
        return;
    }
    // Tree cover hides part of the long run. Repeat the visible paired bays
    // at an estimated pitch inside the surveyed edge.
    for(let j=0;j<4;j++) {
        const x=w*(j+.5)/4;
        for(const u of [x-1,x+1]) archedLight(f,u);
    }
}

function landing(f,top,colour,j) {
    const w=f.span, mid=w/2;
    // Edge 2 already carries a narrow strip of the clinic facing. Keep its
    // visible flank clear and bring the landing forward of the thin render.
    const d=j===2 ? .116 : .045;
    f.box(mid,-.8,w,top+.8,d,d+.01,colour);
    f.panel(mid,-.8,w,1.58,d+.017,'#ada698');
    for(let i=0;i<6;i++) f.panel(mid,.95+i*.54,w,.032,d+.018,'#a99d8d');
    f.box(mid,9.69,w,.19,.23,.24,limestone);
    f.box(mid,12.32,w,.24,.28,.29,limestone);
    // The middle strip is BEHIND the link up to 9.2 m. Both the high light
    // and brick courses belong on the registered parent directly above it.
    if(j===1) {
        const x=mid+.58;
        f.panel(x,10.1,1.28,1.87,.078,limestone);
        f.panel(x,10.18,1.12,1.69,.097,timber);
        f.panel(x,10.27,.95,1.51,.115,'#373c3e','glass');
        f.panel(x,10.22,.07,1.61,.135,timber);
        f.box(x,10,1.44,.12,.2,.17,limestone);
    }
    if(j===2) for (const y of [10.19,11.24]) {
        f.panel(mid,y,w-.35,.51,.142,brick);
        for(let i=1;i<4;i++) f.panel(mid,y+i*.127,w-.35,.014,.154,'#d7b19b');
    }
}

export function addColteaRelief(ctx,B,shell,parent) {
    if (shell.id!=='r2184619' || ctx.skipBuildings.has(shell.id) || shell.poly.length!==102 || shell.holes.length!==2 ||
        parent.source!==shell.id || Math.abs(parent.h-parent.datum-13.6)>.001) return;
    const wing=oldTownWallPart(ctx,'w1474405989',11,1,[[371.3,-392],[342.4,-386.2]]);
    const bay=oldTownWallPart(ctx,'w1474405991',8,5,[[344.7,-394],[346.3,-396.3],[345.7,-399.2],[343,-400.4]]);
    const south=oldTownWallPart(ctx,'w1474384755',10,2,[[389.4,-328.9],[387.7,-328.6],[384.7,-328],[383.5,-327.8]]);
    for(const [part,edge] of [[wing,77],[bay,80],[south,59]]) {
        if (!part) continue;
        const run=part===south ? part.run.slice().reverse() : part.run;
        if (!run.every(([x,z],j)=>shell.poly[edge+j][0]===x && shell.poly[edge+j][1]===z)) continue;
        for(let j=0;j<run.length-1;j++){
            const upper=parent.surface.walls[edge+j];
            if (!upper.some(([a,b,lo,hi])=>a===0 && b===1 && Math.abs(lo-part.volume.h)<.001 && hi===parent.h)) continue;
            const f=streetWall(B,run[j],run[j+1],parent.datum,true);
            if (part===south) landing(f,parent.h-parent.datum,part.colour,j);
            else courtWall(f,part.colour,part===bay,j===1);
        }
    }
}
