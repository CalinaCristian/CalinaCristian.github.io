// Street elevations after redevelopment, see research/fremont-permit-heights.md.
// Keep the native shells, party walls, roof data, source IDs and collisions.
import { GeoBatch, distPolyline } from '../kit.js';
import { roadWidth } from '../osm.js';
import { FREMONT_PERMIT_HEIGHTS } from '../fremont-permit-heights.js';
import { spotWallColour } from '../wall-review.js';
import { streetWall } from '../street-wall.js';

const iron='#2e3033', ivory='#e1e1d9', concrete='#a7a6a1', blue='#68929e';
const dark='#262b31', bronze='#655244';

export function replacementHomes(ctx) {
    if (ctx.data.id!=='fremont-troll') return;
    const batch=new GeoBatch(), fronts=[];
    // a and b run from left to right when seen from the street.
    function face(id,a,b,rise=9.6) {
        const source=ctx.data.buildings.find(v=>v.id===id), p=FREMONT_PERMIT_HEIGHTS[id];
        if (!source || !p.matches(source) || source.estimatedRoof!=='flat' ||
            source.estimatedHeight!==p.h || source.reviewedFloors!==3 || source.c || source.mat) return;
        const wall=ctx.extras.buildings.sourceMembers.find(m=>m.source===id);
        if (!wall || wall.residual || !(wall.top>wall.minHeight+rise)) return;
        const f=streetWall(batch,source.poly[a],source.poly[b],wall.top-rise,true);
        f.floor=wall.minHeight-f.base;
        f.colour=spotWallColour(source);
        f.id=id;
        fronts.push(id);
        return f;
    }
    const row=['w1267615567','w1267615568','w1267615569','w1267615570'].map(id=>face(id,1,0));
    if (row.every(Boolean) && Math.max(...row.map(f=>f.base))-Math.min(...row.map(f=>f.base))<.025) {
        const street=ctx.data.ways.find(w=>w.id==='w10425972');
        for (const [i,f] of row.entries()) rowhouse(ctx,batch,f,i,street);
    } else fronts.length=0;

    // The paired entrances at Linden face west across a shared walk.
    for (const [id,a,b] of [['w1267615573',2,1],['w1267615574',1,0],['w1267615575',1,0]]) {
        const f=face(id,a,b);
        if (f) linden(ctx,f);
    }
    // The detached house faces N 36th. The two ends of the duplex face
    // the alley and the passage beside the detached house respectively.
    for (const [id,a,b,i] of [['w1267615540',2,1,0],['w1267615541',0,3,1],['w1343376901',2,1,2]]) {
        const f=face(id,a,b);
        if (f) north36(ctx,f,i);
    }
    for (const [id,a,b,i] of [['w1343376895',3,2,0],['w1343376896',0,3,1],['w1343376897',1,0,2]]) {
        const f=face(id,a,b);
        if (f) whitman(ctx,f,i);
    }
    if (!batch.tris) return;
    const group=batch.build('fremont-replacement-homes');
    group.userData.fronts=fronts;
    ctx.add(group);
}

// Cover the source window texture before putting the measured elevation over it.
function finish(f,colour=f.colour) {
    const w=f.span;
    f.panel(w/2,f.floor,w,9.59-f.floor,.045,colour);
    if (f.floor<0) f.panel(w/2,f.floor,w,.04-f.floor,.061,concrete);
    f.box(w/2,9.47,w,.13,.22,.24,iron);
}
function light(f,x,y,w,h,depth,frame=ivory,n=2,bar=0) {
    const d=depth+.046;
    f.box(x,y,w,h,d,.087,frame);
    const mid=f.base+y+h*.5;
    for(let j=0;j<n;j++) {
        const u=x+w*((j+.5)/n-.5);
        f.panel(u,y+.054,w/n-.082,h-.108,d+.017,(_,Y)=>Y<mid?'#344047':'#7795a3');
    }
    if (bar>0) f.panel(x,y+bar,w,.055,d+.036,frame);
    f.box(x,y-.046,w+.035,.047,d+.091,.149,frame);
}
function door(f,x,paint,trim,d=.075) {
    f.box(x,0,1.13,2.36,d,.082,trim);
    f.panel(x,.042,.98,2.25,d+.02,paint);
    for (let i=0;i<4;i++) f.panel(x,.42+i*.483,.68,.252,d+.036,'#4d595e');
    f.box(x+.38,.93,.042,.22,d+.116,.093,'#adb1ad');
}
function lap(f,x,y,w,h,d,colour) {
    f.panel(x,y,w,h,d,colour);
    for (let u=y+.21;u<y+h-.03;u+=.21) f.panel(x,u,w,.021,d+.013,'#8b755e');
}
function rowhouse(ctx,batch,f,i,street) {
    const w=f.span, end=i===0||i===3, sign=i%2===0?1:-1;
    const entry=w/2+sign*(w/2-.765), glass=w/2-sign*(w/2-1.22);
    const accent=w/2+sign*(w/2-.553);
    finish(f);
    // The corner bays sit forward of the white panels, with a continuous
    // dark reveal and three stacked lights in each upper storey.
    f.box(glass,3.02,2.44,5.98,.32,.302,iron);
    for (const y of [3.13,6.01]) {
        light(f,glass,y,2.22,2.68,.34,ivory,2,.449);
        f.panel(glass,y+2.17,2.22,.054,.425,ivory);
    }
    if (end) {
        for (let j=0;j<5;j++) f.panel(accent,3.43+j*1.16,1.045,.031,.064,'#97948f');
    } else {
        lap(f,accent,3.04,1.08,6.43,.062,'#ae6248');
    }
    f.box(w/2,8.99,w,.105,.424,.45,iron);
    f.box(w/2,2.93,w,.142,.74,.76,iron);
    light(f,glass,.43,1.43,2.26,.093,ivory,2,1.66);
    f.panel(entry,0,1.5,2.91,.073,dark);
    door(f,entry,iron,'#414346',.104);
    for (const s of [-1,1]) f.box(entry+.678*s,0,.123,2.98,.695,.717,'#33383c');
    const y=f.base;
    const ground=(x,z)=>ctx.ground.heightAt(x,z)-y;
    const grade=ground(...f.point(entry,3.32));
    const bottom=Math.min(grade-.36,f.floor);
    const n=Math.max(1,Math.ceil(-grade/.18)), rise=-grade/n, run=1.31+n*.26;
    const stone='#95928d';
    f.box(w/2,bottom,w,-bottom,1.32,1.34,stone);
    for (let j=0;j<n;j++) {
        const v=1.32+(j+1)*.26;
        f.box(entry,bottom,1.32,-j*rise-bottom,v,.264,stone);
        f.box(entry,-j*rise-.039,1.35,.04,v+.024,.258,'#c1bdb1');
    }
    const rail=(u,v,h)=>{const [x,z]=f.point(u,v);return [x,y+h,z];};
    const post=entry-sign*.659, edge=sign>0?.025:w-.025;
    for (const h of [.22,.39,.56,.73,.92]) {
        const a=rail(post,1.28,h);
        batch.rod(rail(edge,1.28,h),a,.018,iron,'paint',5);
        batch.rod(a,rail(post,run,h+grade),.018,iron,'paint',5);
    }
    for (const u of [edge,post]) f.box(u,0,.05,.95,1.32,.057,iron);
    f.box(post,grade-.18,.05,1.13,run+.04,.06,iron);
    const block=(u,lo,hi,width,top)=>{
        const [x,z]=f.point(u,(lo+hi)/2);
        ctx.box(x,z,width*.5,(hi-lo)*.5,f.yaw,{source:f.id,y0:y+bottom,y1:y+top,detail:'35th-terrace'});
    };
    block(w/2,0,1.32,w,.94);
    block(entry,1.32,run,1.33,.94);
    // Cast concrete planters sit to one side of each entrance stair.
    const planter=(edge+post)*.5, length=Math.abs(edge-post)-.15;
    f.box(planter,bottom,length,-bottom-.21,2.44,1.14,concrete);
    f.panel(planter,-.46,length,.019,2.465,'#737575');
    block(planter,1.32,2.44,length,-.21);
    for (let j=0;j<7;j++) {
        const [x,z]=f.point(planter+length*(j-3)/8,1.89+.18*Math.sin(j*2.5));
        batch.sphere(x,y-.11,z,.264,.25+.14*Math.cos(j*3+i),.287,j%2?'#657443':'#78805b','paint',6,4);
    }
    if (street) {
        const [x,z]=f.point(entry,run-.16);
        const {cx,cz,d}=distPolyline(x,z,street.pts), t=1-(roadWidth(street)*.5+.62)/d;
        if (t>0) ctx.painter.line([[x,z],[x+(cx-x)*t,z+(cz-z)*t]],1.33,'#a5a198','slab');
    }
}

function apron(ctx,f,a,b,d) {
    ctx.painter.poly([f.point(a,0),f.point(b,0),f.point(b,d),f.point(a,d)],'#9b9791','slab');
}

function landing(ctx,f,x,width) {
    const lo=ctx.ground.heightAt(...f.point(x,2)) - f.base;
    const n=Math.max(1,Math.ceil(-lo/.177)), rise=Math.max(0,-lo)/n;
    const bottom=Math.min(f.floor,lo-.26), depth=.86+n*.26;
    f.box(x,bottom,width,-bottom,.86,.88,concrete);
    for(let j=0;j<n;j++){
        const d=.86+(j+1)*.26;
        f.box(x,bottom,width,-bottom-j*rise,d,.264,'#938c83');
        f.box(x,-j*rise-.052,width+.032,.056,d+.024,.26,'#c5c1b8');
    }
    const [X,Z]=f.point(x,depth/2);
    ctx.box(X,Z,width/2,depth/2,f.yaw,{source:f.id,y0:f.base+bottom,y1:f.base+.025,detail:'entry-steps'});
}

function linden(ctx,f) {
    const w=f.span, c=w*.5, single=w<7;
    finish(f);
    const middle=single?1.42:2.62;
    const bay=(w-middle)*.5;
    for(const sign of [-1,1]){
        const x=c+sign*(w-bay)*.5;
        f.box(x,0,bay,6.35,.315,.325,f.colour);
        lap(f,x,0,bay,6.35,.336,f.colour);
        f.box(x,6.29,bay,.11,.545,.57,'#c5ae82');
        light(f,x,1.14,Math.min(2.08,bay*.76),1.43,.38,ivory,single?1:2);
        light(f,x,3.72,Math.min(2.94,bay*.83),2.27,.38,ivory,single?1:3,.79);
        light(f,c+sign*(single?1.19:1.48),7.18,single?.94:1.75,1.26,.075,ivory,single?1:2);
    }
    for(let x=.095;x<w;x+=.39)f.panel(x,6.43,.025,3.02,.068,'#ad9369');
    for(let x=c-middle*.5+.09;x<c+middle*.5;x+=.39)f.panel(x,2.94,.025,3.51,.064,'#a68f70');
    f.box(c,2.88,middle,.128,.73,.74,f.colour);
    for(const s of single?[0]:[-1,1])door(f,c+s*.64,'#dad7c9',ivory,.113);
    if(f.id==='w1267615573') {
        apron(ctx,f,0,w,3.35);
        landing(ctx,f,c,middle);
    } else {
        apron(ctx,f,0,w,1.64);
        f.box(c,f.floor,middle,-f.floor,.65,.67,concrete);
    }
    f.box(c,9.39,w,.184,.494,.514,'#c1aa83');
}

function north36(ctx,f,i){
    const c=f.span*.5,w=f.span;
    finish(f);
    lap(f,c,0,w,3.08,.08,'#d3cec5');
    f.box(c,3.04,w,6.42,.279,.305,f.colour);
    for(const u of [1.67,4.04])f.panel(u,3.06,.025,6.39,.294,'#8e8075');
    for(let k=0;k<4;k++)f.panel(c,4.24+k*1.3,w,.027,.298,'#998f84');
    if(i===0){
        apron(ctx,f,0,w,3.12);
        landing(ctx,f,2.35,1.31);
        for(const [a,b] of [[.15,1.64],[3.06,w-.15]]){
            f.box((a+b)/2,f.floor,b-a,-f.floor,.826,.84,concrete);
            for(const x of [a,b])f.box(x,0,.066,1.035,.805,.067,iron);
            for(let y=.13;y<1.04;y+=.147)f.box((a+b)/2,y,b-a,.024,.795,.041,iron);
            f.box((a+b)/2,1.01,b-a,.047,.811,.068,iron);
        }
        f.box(c,3.02,w,.176,.91,.93,dark);
        f.box(c,2.97,w,.058,.89,.91,'#9e6d46');
        door(f,2.35,'#496574',ivory,.13);
        light(f,1.08,.8,1.23,1.54,.148,ivory,1);
        light(f,4.52,.64,1.82,1.76,.148,ivory,1);
        for (const y of [3.98,6.96]){
            light(f,1.16,y,.91,1.76,.323,ivory,1);
            light(f,4.62,y,1.69,1.76,.323,ivory,1);
        }
        for(const x of [3.18,w-.22])f.box(x,3.16,.102,5.79,.42,.139,dark);
    }else if (i===1){
        light(f,c+.86,4.65,3.21,.665,.331,ivory,1);
        f.panel(c+.18,4.65,.073,.665,.417,ivory);
        for(const x of [2.18,5.02])light(f,x,7.03,.816,1.63,.331,ivory,1);
    }else{
        light(f,c+.43,4.68,3.26,.63,.331,ivory,1);
    }
}

function whitman(ctx,f,i){
    const c=f.span*.5, w=f.span;
    finish(f);
    for(let u=.19;u<w;u+=.369)f.panel(u,.04,.026,9.39,.069,bronze);
    const x=i===0?w*.741:i===1?w*.22:w*.72;
    f.box(x,0,1.99,9.44,.097,.106,i===2?'#344549':blue);
    f.box(c,9.31,w+.31,.18,.64,.66,'#484547');
    for(const y of i===2?[3.92,6.98]:[.82,3.92,6.98])light(f,x,y,1.92,1.68,.116,iron);
    if(i===0){
        light(f,w*.263,6.91,1.92,1.68,.106,iron);
        // Exposed plinth at the parking court.
        apron(ctx,f,-.32,w+.79,6.25);
        for(const u of [.62,c,w-.62])f.box(u,-.64,.112,.26,.186,.19,iron);
        f.box(c,-.467,w-.97,.079,.161,.138,'#abaaa1');
    }else{
        const entry=i===1?w*.69:1.14;
        f.box(entry,2.65,1.66,.126,.602,.612,dark);
        f.box(entry,0,1.21,2.42,.151,.159,iron);
        f.panel(entry,.025,1.02,2.27,.172,i===1?'#90b9c1':'#505c62');
        f.panel(entry-.21,.365,.136,1.64,.189,'#3f535c');
        f.box(entry+.39,.98,.064,.138,.257,.109,iron);
        if(i===2){
            light(f,c-.295,.49,1.53,1.96,.101,iron,1);
            apron(ctx,f,.39,1.93,4.3);
            // Horizontal cedar boards stop short of the entrance path.
            const start=2.04, end=w+.14, u=(start+end)/2, d=2.48;
            const grade=x=>ctx.ground.heightAt(...f.point(x,d))-f.base;
            const floor=Math.min(grade(start),grade(end));
            for(const x of [start,u,end])f.box(x,floor-.12,.083,1.24,d,.095,iron);
            for(let j=0;j<6;j++)
                f.box(u,floor+.071+j*.174,end-start,.155,d+.067,.069,['#9b6643','#a77752','#93634d'][j%3]);
            const [X,Z]=f.point(u,d);
            ctx.box(X,Z,(end-start)/2,.08,f.yaw,{source:f.id,y0:f.base+floor-.12,y1:f.base+floor+1.12,detail:'whitman-fence'});
        }
    }
}
