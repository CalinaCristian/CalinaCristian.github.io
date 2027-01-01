// Primăria Municipiului București, seen across Regina Elisabeta from the park.
// Scale and divergences between the restoration plates and OSM in research/cismigiu-city-hall.md.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { canvas, canvasTexture, GeoBatch } from '../kit.js';
import { COL, polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';
import { streetWall } from '../street-wall.js';

const id='w198362240';
// Each visit projects the same OSM vertices onto its own decimetre grid.
// Match all of them before relying on the indexed wing and portico edges.
const parkRing=[[203.5,338],[187.1,338.3],[187,334],[178.5,334.2],[178.2,321.7],
    [182.8,321.6],[182.1,290.2],[173,290.4],[173.3,306.8],[141.2,307.5],
    [140.7,289.4],[131.3,289.6],[132.1,324.4],[135.6,324.3],[135.8,333.2],
    [124.5,333.5],[124.7,339.6],[111.9,339.9],[111.5,325],[114,324.9],
    [113.1,285.2],[109.9,285.3],[109.6,270.9],[143.8,270.1],[143.7,265.8],
    [166.1,265.3],[166.2,271],[202.5,270.2],[202.8,282.5],[200.9,282.5],
    [201.7,321.2],[203.2,321.2]];
const oldTownRing=[[-457.4,-295.4],[-473.7,-295],[-473.8,-299.4],[-482.3,-299.2],
    [-482.6,-311.7],[-478,-311.8],[-478.7,-343.2],[-487.9,-343],[-487.5,-326.6],
    [-519.7,-325.9],[-520.1,-344],[-529.5,-343.8],[-528.7,-309],[-525.2,-309.1],
    [-525,-300.1],[-536.3,-299.9],[-536.2,-293.8],[-549,-293.5],[-549.3,-308.4],
    [-546.8,-308.5],[-547.7,-348.2],[-551,-348.1],[-551.3,-362.5],[-517,-363.3],
    [-517.1,-367.6],[-494.7,-368.1],[-494.6,-362.4],[-458.3,-363.2],[-458.1,-350.9],
    [-460,-350.8],[-459.2,-312.2],[-457.6,-312.2]];
const ivory='#eadfcf', limestone='#d8cfc1', shadow='#a18b73', slate='#454953', lead='#303641';
const eaves=20.15, tower=26.22, ridge=37.1, top=ridge+1.76;

// Repeat only the joinery and the fine carved panels. Columns, vaults, sills,
// stepped fascia, individual roofs and their projecting eaves are all solid.
function details(wall) {
    const sheet=canvas(1024,1024), c=sheet.getContext('2d');
    function tile(i,bg,draw) {
        c.save(); c.translate(i%4*256,Math.floor(i/4)*256);
        c.fillStyle=bg; c.fillRect(0,0,256,256); draw(); c.restore();
    }
    function bar(x,y,w,h,col) {
        c.fillStyle=col; c.fillRect(x,y,w,h);
    }
    function arc(x,y,r,col,w) {
        c.beginPath(); c.arc(x,y,r,Math.PI,2*Math.PI);
        c.strokeStyle=col; c.lineWidth=w; c.stroke();
    }
    function rose(x,y,r) {
        for (const [size,col] of [[1,shadow],[.85,ivory],[.56,'#c6b49c'],[.3,'#eee5d9']]) {
            c.beginPath(); c.arc(x,y,size*r,0,Math.PI*2); c.fillStyle=col; c.fill();
        }
    }
    const iron='#28242a', reveal='#716453';
    function lights(x,y,w,h,cols,transom,colour) {
        const glass=c.createLinearGradient(0,y,0,y+h);
        glass.addColorStop(0,'#282831'); glass.addColorStop(.35,colour); glass.addColorStop(1,'#575b68');
        bar(x,y,w,h,iron);
        for (let i=0;i<cols;i++) {
            const l=x+8+i*(w-10)/cols;
            bar(l,y+8,(w-10)/cols-6,h-14,glass);
            bar(l,y+9,2,h-18,'#878587');
        }
        if(transom) bar(x,y+h*transom,w,7,iron);
        bar(x,y,w,6,'#211e22');
    }
    // Pierced stone base, then paired cellar lights.
    tile(0,'#c2b399',()=>{
        for(let j=0;j<5;j++)for(let i=0;i<8;i++) {
            const x=(i-1)*43+(j%2)*21, y=j*51;
            c.fillStyle=['#cdbd9f','#d9cdbb','#b7ac9d','#d4c1a7','#ccc3ad'][(i*3+j*j)%5];
            c.beginPath();c.moveTo(x,y+11);c.lineTo(x+20,y-2);c.lineTo(x+42,y+11);
            c.lineTo(x+42,y+50);c.lineTo(x+20,y+62);c.lineTo(x,y+50);c.fill();
        }
    });
    tile(1,limestone,()=>{
        for(const x of [12,138]) {
            bar(x,13,106,222,'#8e8074'); bar(x+6,29,93,198,'#32323a');
            bar(x+10,44,85,178,'#434651'); bar(x,227,106,9,ivory);
        }
    });
    // The ground floor has pointed, stepped hoods and barred windows.
    tile(2,wall,()=>{
        function hood(inset,top,col) {
            c.beginPath();c.moveTo(inset,250);c.lineTo(inset,top+61);
            c.bezierCurveTo(inset,top+30,104,top+14,128,top);
            c.bezierCurveTo(152,top+14,256-inset,top+30,256-inset,top+61);
            c.lineTo(256-inset,250);c.closePath();c.fillStyle=col;c.fill();
        }
        for(let k=0;k<3;k++) { hood(12+k*10,10+k*10,shadow); hood(15+k*10,13+k*10,ivory); }
        hood(49,46,reveal); hood(57,55,iron); c.clip();
        lights(53,52,150,206,2,.33,'#525262');
        for(let j=0;j<7;j++)bar(66+j*20,56,2.5,190,'#252125');
        for(let j=0;j<5;j++)bar(55,85+j*33,148,2,'#252125');
    });
    tile(3,ivory,()=>{
        bar(13,8,230,245,reveal); lights(23,16,210,231,2,.29,'#767885');
        bar(25,113,206,3,iron);
    });
    // Round-headed second-floor windows and the blind arches between them.
    for(const blind of [false,true]) tile(blind?5:4,wall,()=>{
        for(const [r,col,w] of [[109,shadow,9],[104,ivory,11],[96,'#bba590',4],[90,ivory,7],[75,'#c6b59c',4]])
            arc(128,125,r,col,w);
        for (const x of [25,231]) {
            bar(x-15,121,30,9,ivory);bar(x-13,130,26,12,'#b8a38e');rose(x,146,11);
        }
        for(const x of [33,223])rose(x,35,17);
        rose(128,15,9);
        const r=blind?42:60;
        c.beginPath();c.arc(128,125,r,Math.PI,2*Math.PI);c.lineTo(128+r,231);
        c.lineTo(128-r,231);c.closePath();c.fillStyle=reveal;c.fill();
        c.save(); c.clip();
        if(blind)bar(91,89,74,148,'#cfbea5');
        else lights(68,69,120,166,2,.32,'#777f92');
        c.restore();
        bar(116-r,231,2*r+24,9,ivory);bar(116-r,240,2*r+24,4,shadow);
    });
    tile(6,ivory,()=>{
        bar(14,12,228,228,reveal); lights(32,33,192,201,2,0,'#545967');
    });
    tile(7,limestone,()=>{
        for(let j=0;j<4;j++) {
            const x=8+j*61;
            bar(x,18,56,216,shadow);bar(x,28,52,206,ivory);
            bar(x+6,47,42,159,'#ccbba4');rose(x+27,125,20);
        }
    });
    tile(8,'#1d1d23',()=>{
        lights(14,23,228,225,2,.27,'#30323b');
        for(let j=0;j<2;j++)for(let i=0;i<5;i++) {
            const x=26+j*110+i*23;
            bar(x,19,5,226,'#12141b');bar(x,22,1.5,223,'#757476');
            for (let k=0;k<3;k++)arc(x+2,56+k*69,10,'#635c50',2);
        }
        for(const y of [73,147,217,227])bar(12,y,232,5,'#16171c');
    });
    tile(9,shadow,()=>lights(13,13,230,232,4,.31,'#808fa2'));
    tile(10,shadow,()=>lights(14,14,228,232,2,.35,'#6d7889'));
    tile(11,ivory,()=>{
        for(let i=0;i<9;i++) {
            const x=16+i*28;
            bar(x-8,12,16,152,'#b6a28e');rose(x,139,12);
            bar(x-11,181,22,60,'#c7b6a1');
        }
    });
    tile(12,slate,()=>{
        for(let j=0;j<20;j++)for(let i=0;i<20;i++) {
            const x=i*14+(j%2)*7-9, y=j*13;
            bar(x,y,13,12,['#505562','#4a5059','#444c5a','#4b5262'][(i*i+3*j)%4]);
            bar(x,y+10,13,2,'#383f4c');
        }
    });
    tile(13,shadow,()=>rose(128,128,116));
    tile(14,limestone,()=>{
        for(let i=0;i<8;i++) {
            const x=Math.cos(Math.PI*i/4), y=Math.sin(Math.PI*i/4);
            rose(128+82*x,128+82*y,26);
            rose(128+50*x,128+50*y,20);
        }
        rose(128,128,43);
    });
    // Match the adjoining paint under grazing sun as well as in shade.
    return new MeshStandardMaterial({map:canvasTexture(sheet),roughness:.55,metalness:.1});
}

function p(f,u,h,d) {
    const [x,z]=f.point(u,d);
    return [x,f.base+h,z];
}

function tile(batch,index,a,b,c,d) {
    const l=(index%4*256+5)/1024, t=1-(Math.floor(index/4)*256+5)/1024;
    const r=l+246/1024, btm=t-246/1024;
    batch.quad(a,b,c,d,'#ffffff','relief',[l,btm,r,btm,r,t,l,t]);
}

function panel(batch,f,index,u,h,w,height,d) {
    const lo=u-w/2, hi=u+w/2;
    tile(batch,index,p(f,lo,h,d),p(f,hi,h,d),p(f,hi,h+height,d),p(f,lo,h+height,d));
}

// A rectangular hip with an optional short ridge. Split the slate fields so
// each patch of the repeated cover has roughly the same physical scale.
function hip(batch,f,u,w,front,depth,y,h,crest=.18) {
    const a=u-w/2, b=u+w/2, back=front-depth, d=front-depth/2;
    f.box(u,y-.22,w,.22,front,depth,lead);
    const edge=[[a,front],[b,front],[b,back],[a,back]];
    const peak=[[u-crest/2,d+.09],[u+crest/2,d+.09],[u+crest/2,d-.09],[u-crest/2,d-.09]];
    for(let i=0;i<4;i++) {
        const n=Math.round((i%2?depth:w)/4), j=(i+1)%4;
        const at=(points,k,H)=>{
            const [x,z]=points[i], [X,Z]=points[j];
            return p(f,x+(X-x)*k/n,H,z+(Z-z)*k/n);
        };
        for(let k=0;k<n;k++)
            tile(batch,12,at(edge,k,y),at(edge,k+1,y),at(peak,k+1,y+h),at(peak,k,y+h));
    }
    f.box(u,y+h-.05,crest,.09,d+.12,.24,lead);
}

function eye(batch,f,u,y,d,r) {
    const q=(i,t)=>p(f,u-r*Math.cos(i*Math.PI/10),y+.72*r*Math.sin(i*Math.PI/10),d-t);
    for(let i=0;i<10;i++) {
        batch.quad(q(i,0),q(i+1,0),q(i+1,1.75),q(i,1.75),slate,'paint');
        f.quad(p(f,u,y,d),q(i+1,0),q(i,0),p(f,u,y,d),ivory);
    }
    f.box(u,y,1.04*r,.27*r,d+.016,.08,lead);
}

function cornice(batch,f,u,w,y,d) {
    const count=Math.ceil(w/4);
    for(let i=0;i<count;i++)panel(batch,f,11,u-w/2+(i+.5)*w/count,y-1.05,w/count,.45,d+.052);
    f.box(u,y-.62,w+.23,.23,d+.32,.41,limestone);
    f.box(u,y-.39,w+1.6,.24,d+.88,.97,ivory);
    f.box(u,y-.16,w+1.78,.16,d+.94,1.05,lead);
}

// The end pavilions each have a blind central niche and three attic lights.
// The gallery between each pavilion and the main entrance has five full bays.
function range(batch,f,offset,w,columns,corner=false,level=eaves) {
    const centre=offset+w/2, pitch=w/columns;
    const draw=(i,u,y,width,h,d)=>panel(batch,f,i,u,y,width,h,d);
    for(let j=0;j<columns;j++) {
        const u=offset+(j+.5)*pitch;
        draw(0,u,-.97,pitch,2.93,.025);
        if(corner && j===1) {
            draw(5,u,11.95,Math.min(pitch,3.56),4.23,.035);
            continue;
        }
        draw(1,u,.06,2.35,1.44,.08);
        draw(2,u,2.69,3.06,3.66,.08);
        draw(3,u,7.53,2.16,3.65,.032);
        draw(7,u,11.24,2.11,.68,.038);
        draw(4,u,11.95,Math.min(3.84,pitch),4.23,.051);
        f.box(u,2.58,2.37,.14,.21,.23,limestone);
        f.box(u,7.37,2.58,.19,.34,.37,ivory);
        for(const sign of [-1,1]) f.box(u+sign*.71,7.08,.24,.32,.23,.28,limestone);
    }
    const lights=corner?3:columns;
    for(let j=0;j<lights;j++) {
        const u=centre+(j-(lights-1)/2)*(corner?2.29:pitch);
        draw(6,u,16.97,2.2,2.28,.052);
        f.box(u,16.85,2.25,.13,.22,.23,ivory);
    }
    f.box(centre,1.54,w,.43,.15,.17,limestone);
    f.box(centre,1.96,w,.18,.24,.27,ivory);
    f.box(centre,2.12,w,.43,.088,.11,limestone);
    f.box(centre,16.3,w,.17,.16,.17,shadow);
    f.box(centre,16.47,w,.15,.26,.29,ivory);
    cornice(batch,f,centre,w,level+.18,0);
}

function wing(batch,front,side,cornerAtStart) {
    const end=11.74, w=front.span-end, u=cornerAtStart?end/2:front.span-end/2;
    const offset=cornerAtStart?end:0;
    range(batch,front,u-end/2,end,3,true);
    range(batch,front,offset,w,5);
    range(batch,side,0,side.span,3,true);
    hip(batch,front,offset+w/2,w+1.69,1,19.8,eaves+.28,8.52,w-6);
    hip(batch,front,u,end+2.05,1.17,side.span+1.91,eaves+.29,9.56);
    const [x,z]=front.point(u,1.17-(side.span+1.91)/2);
    batch.cyl(x,front.base+eaves+9.85,z,.12,.78,lead,'paint',7);
    batch.sphere(x,front.base+eaves+10.47,z,.24,.23,.24,slate,'paint',7,4);
    eye(batch,front,u,eaves+.3,1.14,1.12);
    eye(batch,side,side.span/2,eaves+.31,.9,1.02);
    for(const k of [.31,.69])eye(batch,front,offset+w*k,eaves+.29,.77,.79);
    const joint=cornerAtStart?end:front.span-end;
    const [gx,gz]=front.point(joint,.19);
    batch.cyl(gx,front.base-.83,gz,.079,eaves+.7,'#645e56','paint',7);
}

// Arch intrados and its stepped hood. The spring narrows in two shoulders
// beside each capital, then rises to the round crown in the middle.
function vault(f,u,pitch) {
    const path=[[-1.82,13.89],[-1.77,14.31],[-1.59,14.63],[-1.32,14.82]];
    for(let j=0;j<=16;j++) {
        const a=Math.PI*j/16;
        path.push([-1.32*Math.cos(a),15.26+1.64*Math.sin(a)]);
    }
    path.push([1.32,14.82],[1.59,14.63],[1.77,14.31],[1.82,13.89]);
    // The outer lip must meet its neighbour exactly over the column axis.
    const at=(i,t,d)=>p(f,u+path[i][0]*(1+(pitch/3.64-1)*t),path[i][1]+(path[i][1]-13.89)*.22*t,d);
    for(let i=0;i<path.length-1;i++) {
        const j=i+1;
        const face=(t,T,d,D,c)=>f.quad(at(i,t,d),at(j,t,d),at(j,T,D),at(i,T,D),c);
        f.quad(at(i,0,.22),at(i,0,-3.15),at(j,0,-3.15),at(j,0,.22),'#b09b81');
        face(0,.63,.22,.22,ivory);
        face(.63,.74,.22,.29,limestone);
        face(.74,.89,.29,.27,shadow);
        face(.89,1,.27,.15,ivory);
        f.quad(at(i,1,.15),at(j,1,.15),p(f,u+path[j][0]*pitch/3.64,18.2,.15),
            p(f,u+path[i][0]*pitch/3.64,18.2,.15),limestone);
    }
    // Narrow curved ribs pick up the light just inside the opening.
    for(const d of [-.21,-1.34,-2.52])for(let i=0;i<path.length-1;i++)
        f.quad(at(i,-.037,d),at(i,-.037,d-.11),at(i+1,-.037,d-.11),at(i+1,-.037,d),limestone);
}

function shaft(batch,f,u) {
    const [x,z]=f.point(u,-.44);
    f.box(u,7.71,1.34,.73,.28,1.59,limestone);
    for(const [start,r,h,tone,taper=1] of [
        [8.44,.68,.29,limestone],[8.73,.65,.19,ivory,.85],[8.92,.54,.26,shadow],
        [9.18,.56,.36,limestone],[9.54,.59,.18,ivory],[9.72,.55,3.01,ivory,.81],
        [12.73,.51,.13,limestone],[12.86,.54,.28,ivory,1.37],[13.14,.74,.21,limestone]])
        batch.cyl(x,f.base+start,z,r,h,tone,'paint',10,taper);
    f.box(u,13.35,1.44,.54,.34,1.52,ivory);
    panel(batch,f,11,u,13.34,1.48,.46,.362);
    f.box(u,13.79,1.55,.12,.38,1.62,limestone);
    panel(batch,f,14,u,16.62,1.13,1.13,.18);
    panel(batch,f,14,u,15.88,.67,.67,.18);
    panel(batch,f,14,u,15.31,.46,.46,.18);
    f.box(u,18.04,.24,.38,.34,.32,ivory);
}

function entrance(batch,f,wall) {
    const c=f.span/2, pitch=4.91, width=3*pitch, a=c-width/2, b=c+width/2;
    for(const [u,w] of [[a/2,a],[(f.span+b)/2,f.span-b]])range(batch,f,u-w/2,w,1,false,eaves+.43);
    // The OSM ring defines the full plinth. The loggia void above it runs
    // back to three groups of paired lights over tall glazed timber doors.
    f.box(c,7.17,width,.68,.34,3.6,limestone);
    f.box(c,7.85,width,.53,.42,.72,wall);
    f.box(c,8.36,width,.10,.46,.76,ivory);
    for(let j=0;j<=3;j++)shaft(batch,f,a+pitch*j);
    for(let j=-1;j<=1;j++) {
        const u=c+j*pitch;
        // The three iron gates sit behind projecting pale stone surrounds.
        f.box(u,-.99,4.21,7.15,.115,.14,limestone);
        panel(batch,f,8,u,-.86,2.89,5.52,.15);
        for(const sign of [-1,1]) {
            f.box(u+sign*1.66,-.97,.46,5.6,.51,.42,ivory);
            f.box(u+sign*1.51,4.18,.27,.54,.54,.44,limestone);
            f.box(u+sign*1.31,4.51,.35,.34,.58,.49,limestone);
            f.box(u+sign*1.83,4.5,.54,1.77,.39,.42,ivory);
            f.box(u+sign*1.97,4.13,.34,.22,.41,.45,ivory);
        }
        f.box(u,4.69,3.74,1.58,.44,.5,limestone);
        f.box(u,6.25,4.23,.14,.45,.48,ivory);
        // Heavy projecting corbels carry the three separate breastworks.
        f.box(u,4.96,2.12,.31,.67,.68,limestone);
        f.box(u,5.27,2.19,.32,.9,.91,ivory);
        f.box(u,5.59,2.28,2.63,1.06,1.08,limestone);
        f.box(u,8.22,2.42,.24,1.14,1.15,ivory);
        for(let i=-1;i<=1;i++) {
            f.box(u+i*.67,5.58,.12,1.25,1.094,.08,shadow);
            f.box(u+i*.67,6.78,.24,.25,1.112,.09,ivory);
            f.box(u+i*.67,6.81,.16,.15,1.132,.09,shadow);
        }
        f.panel(u,7.8,4.84,10.4,-3.115,'#a8957f');
        panel(batch,f,9,u,7.93,2.91,3.43,-3.055);
        f.box(u,11.36,3.24,.24,-2.95,.22,limestone);
        f.box(u,12.45,3.38,.18,-2.87,.28,ivory);
        for(const sign of [-1,1])panel(batch,f,10,u+sign*.93,12.82,1.54,2.19,-3.044);
        panel(batch,f,13,u,15.25,.93,.93,-3.025);
        vault(f,u,pitch);
    }
    // Deep side returns enclose the gallery. The upper tower is pulled back
    // slightly above the eaves of the adjoining ranges.
    for(const u of [a,b])f.box(u,7.74,.54,10.46,-.98,2.26,limestone);
    f.box(c,18.2,width,.49,.16,3.37,limestone);
    f.box(c,18.58,width+.48,.17,.42,.51,ivory);
    f.box(c,18.75,width,1.4,.037,3.24,wall);
    f.box(c,eaves,width+1.47,tower-eaves-.06,-.13,15.88,wall);
    f.box(c,20.51,width+1.77,.21,.16,.44,ivory);
    f.box(c,20.72,width+1.94,.10,.31,.56,lead);
    for(let i=-1;i<=1;i++) {
        const u=c+i*4.92;
        panel(batch,f,9,u,21.75,3.93,2.92,-.09);
        panel(batch,f,11,u,21.16,3.99,.37,-.081);
        f.box(u,21.54,4.13,.21,.17,.37,ivory);
        eye(batch,f,u*.84+c*.16,tower+.15,1.68,1.12);
    }
    cornice(batch,f,c,width+1.56,tower,0);
    f.box(c,tower-.4,20.57,.51,2.18,19.48,limestone);
    hip(batch,f,c,20.93,2.29,19.81,tower+.26,ridge-tower-.26,4.98);
    const d=-7.6;
    for(const i of [-1,1]) {
        const [x,z]=f.point(c+i*2.19,d);
        batch.cyl(x,f.base+ridge,z,.23,1.35,lead,'paint',8,.75);
        batch.sphere(x,f.base+ridge+1.42,z,.24,.34,.24,slate,'paint',8,5);
    }
    for(let i=-3;i<=3;i++) {
        const low=ridge+.37, h=.62-.04*i*i;
        f.box(c+i*.55,low,.12,h,d,.12,lead);
        f.box(c+i*.55,low+h,.63,.14,d,.16,lead);
    }
}

// The two mapped footways along the boulevard lie about 11 m apart.
// The default four-lane width adds parking on both sides and runs through
// the portico. Keep the centre line, all four lanes and the separate paths.
function frontageStreet({data,roadOpts}) {
    if(!roadOpts || !data.ways)return;
    const street=data.ways.find(w=>w.id==='w39725274');
    if(!street || street.width!=null || street.sidewalk!=='separate' ||
        street.lanes!=='4' || street.oneway!=='yes' || street.pts.length!==15)return;
    const [x,z]=street.pts[7];
    if(data.id==='cismigiu' ? x!==184.2 || z!==259.4 : x!==-476.6 || z!==-374)return;
    const {width,sides}=roadOpts;
    roadOpts.width=w=>w===street ? 10.2 : width?.(w);
    roadOpts.sides=w=>w===street ? ['walk','walk'] : sides?.(w);
    if(data.id==='buc-old-town'){
        // Keep the boulevard and side streets sharp beyond the Old Town crop.
        roadOpts.detailWays ??= new Set();
        for(const key of [street.id,'w23485969','w23486178'])roadOpts.detailWays.add(key);
    }
}

export function prepareCityHall(ctx) {
    const ring=ctx.data.id==='cismigiu' ? parkRing : ctx.data.id==='buc-old-town' ? oldTownRing : null;
    if(!ring || ctx.skipBuildings.has(id) || ctx.retiredSourceIds?.has(id))return;
    const b=ctx.data.buildings.find(v=>v.id===id);
    if(!b || !b.backdrop || b.k!=='yes' || b.amenity!=='townhall' || b.lv!==5 ||
        b.part || b.hasParts || b.holes?.length || b.h!=null || b.minH!=null || b.minLv!=null ||
        b.roof || b.roofH!=null || b.roofTags || b.estimatedHeight!=null || b.estimatedLevels!=null ||
        b.estimatedRoof || b.c || b.mat || b.rc || b.shop ||
        JSON.stringify(b.poly)!==JSON.stringify(ring))return;
    const wall=spotWallColour(b);
    if(!wall)return;
    frontageStreet(ctx);
    ctx.skipBuildings.add(id);
    ctx.exclude.push(b.poly);
    return ()=>{
        const {bottom,datum}=sourceRecord(b,0,ctx.ground);
        const batch=new GeoBatch();
        const edge=i=>streetWall(batch,b.poly[i+1],b.poly[i],datum,true);
        const middle=edge(24), centre=middle.span/2;
        const inset=[...b.poly.slice(0,25),middle.point(centre+7.365,0),middle.point(centre+7.365,-3.15),
            middle.point(centre-7.365,-3.15),middle.point(centre-7.365,0),...b.poly.slice(25)];
        batch.prism(b.poly,bottom,datum+7.71,wall,'paint');
        batch.prism(inset,datum+7.71,datum+eaves,wall,'paint');
        wing(batch,edge(22),edge(21),false);
        wing(batch,edge(26),edge(27),true);
        // Lesser returns into the side streets. The courtyards stay open.
        for(const i of [17,19,29,30]) {
            const f=edge(i);
            range(batch,f,0,f.span,Math.round(f.span/4.32));
            hip(batch,f,f.span/2,f.span+1.36,.97,16.71,eaves+.24,7.79,f.span-10);
        }
        for(const i of [23,25]) {
            const f=edge(i);
            range(batch,f,0,f.span,1,false,eaves+.49);
        }
        hip(batch,middle,centre,middle.span+1.64,-.55,22.53,eaves+.74,8.98,11.8);
        entrance(batch,middle,wall);
        const group=batch.build('cismigiu-city-hall',{matOverrides:{relief:details(wall)}});
        group.userData.source=id;
        ctx.add(group);
        ctx.colliders.push({...polyCollider(b.poly,bottom-30,datum+top),holes:[],source:id,sources:[id]});
        ctx.painter.poly(b.poly,COL.building,'none');
    };
}
