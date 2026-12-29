// Street elevations of the two buildings at Strada Ion Creangă 6.
// Sources, visible faces and estimates are documented in research/scoala-128.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const west = 'w167977425', east = 'w167977427', school = 'w1364045684';
const outlines = {
    [west]: [[-698.3,408.2],[-698.5,423.2],[-662.9,423.5],[-662.8,415.3],[-658,415.3],[-658,412.3],[-663.2,412.2],[-663.2,408.6]],
    [east]: [[-663.8,385.6],[-626.6,386],[-626.8,401.2],[-664.1,400.7]]
};
const chalk = '#edeadf', frame = '#e0e0d4', base = '#85483c', capping = '#666461', rail = '#6c2830';
const glass = ['#607680','#596769','#485761','#455763','#394853','#455562','#7d817c','#4e636b'];

function matches(b) {
    if (b.id !== west && b.id !== east) return false;
    if (b.id === west ? b.k !== 'school' || b.lv !== 4 : b.k !== 'yes' || b.lv != null) return false;
    return !b.hasParts && !b.part && !b.layer && !b.holes?.length &&
        b.minH == null && b.minLv == null && b.h == null && b.estimatedHeight == null && b.estimatedLevels == null &&
        !b.roof && !b.roofTags && b.roofH == null && !b.rc && !b.estimatedRoof && !b.c && !b.mat &&
        JSON.stringify(b.poly) === JSON.stringify(outlines[b.id]) && spotWallColour(b);
}

export function prepareScoala128(ctx) {
    if (ctx.data.id !== 'buc-parliament') return;
    const rows = ctx.data.buildings.filter(b => matches(b) && !ctx.skipBuildings.has(b.id));
    if (!rows.length) return;
    for (const b of rows) {
        ctx.skipBuildings.add(b.id);
        ctx.exclude.push(b.poly);
    }
    return () => {
        const batch = new GeoBatch(), signs = [];
        for (const b of rows) {
            const { datum, bottom, height } = sourceRecord(b, 0, ctx.ground);
            // Preserve the 4 mapped levels in the west. The three bands
            // on the eastern end wall are a height estimate, not OSM levels.
            const h = b.id === west ? height : 10.8;
            const ring = b.poly, wall = (i,j) => streetWall(batch,ring[i],ring[j],datum,true);
            batch.prism(ring,bottom,datum+h-.13,spotWallColour(b),'paint',{noTop:true});
            batch.prism(ring,datum+h-.13,datum+h,capping,'paint');
            ctx.poly(ring,{source:b.id,sources:[b.id],holes:[],y0:bottom,y1:datum+h});
            for (let i=0;i<ring.length;i++) {
                const j = (i+1)%ring.length;
                const w = b.id === west ? wall(i,j) : wall(j,i);
                w.box(w.span/2,bottom-datum,w.span,.38+datum-bottom,.04,.062,b.id===west ? base : '#ab8d6c');
            }
            if (b.id === west) {
                teachingBlock(wall,signs,ctx);
            } else {
                eastBlock(wall,ctx);
            }
        }
        const lot = ctx.data.areas?.find(a=>a.id===school && a.amenity==='school');
        if (rows.length===2 && lot && JSON.stringify(lot.poly.slice(5,7))==='[[-698.8,444.9],[-627,413.6]]')
            forecourt(ctx,batch,lot.poly[5],lot.poly[6]);
        ctx.add(batch.build('scoala-128',{castShadow:false}));
        return signs;
    };
}

// The windows are divided by transoms and two narrow opening sashes.
// Keep panes behind the pilasters and grilles with independent depths.
function light(w,x,y,width,h,i,bars=false) {
    w.panel(x,y,width,h,.023,frame);
    const dx = (width-.11)/3;
    for(let j=-1;j<=1;j++) {
        const key = (i*11+j+1) % glass.length;
        const u = x+j*dx;
        w.panel(u,y+.06,dx-.048,h-.12,.042,glass[key]);
        if(key===6)w.panel(u,y+.06,dx-.048,.38*h,.052,glass[1]);
    }
    w.panel(x,y+h*.7,width,.055,.061,frame);
    w.box(x,y-.06,width+.05,.075,.149,.17,'#969387');
    if (bars) {
        for (let j=-4;j<=4;j++) w.panel(x+j*width*.1,y,.028,h,.108,'#aea89d');
        w.panel(x,y+.28,width,.032,.117,'#aea89d');
    }
}

// Return elevations outside the photographs use a simpler window rhythm.
function courtyard(w,ys,n) {
    const s=w.span/n;
    for (const y of ys) for (let i=0;i<n;i++) {
        const x=(i+.5)*s;
        w.panel(x,y,s*.81,1.73,.025,frame);
        w.panel(x,y+.07,s*.76,1.57,.046,glass[(i*3+2)%glass.length]);
        w.panel(x,y,.052,1.73,.07,frame);
        w.panel(x,y+1.14,s*.8,.05,.073,frame);
    }
}

function canopy(w,x,wide,ctx) {
    w.box(x,2.89,wide,.32,1.56,1.61,'#d9bd79');
    w.box(x,3.21,wide+.066,.074,1.63,1.66,capping);
    w.panel(x,.03,2.42,2.78,.064,frame);
    for (const side of [-1,1]) {
        w.panel(x+side*.565,.18,1.054,2.04,.088,'#37484c');
        w.panel(x+side*.565,2.29,1.054,.42,.088,'#536264');
        w.box(x+side*.126,.91,.046,.48,.173,.136,'#a59f91');
    }
    // Each door has a short landing. Step down to the local pavement,
    // including where the west end stands proud of the sloping verge.
    const delta=w.base+.085-ctx.ground.heightAt(...w.point(x,1.35));
    const n=Math.max(1,Math.ceil(delta/.163));
    for(let i=0;i<n;i++){
        const depth=i ? .307 : 1.08, d=1.08+.307*i;
        const y=.085-i*delta/n, [X,Z]=w.point(x,d-depth/2);
        w.box(x,-delta-.5,wide,y+delta+.5,d,depth,'#ac9d89');
        ctx.box(X,Z,wide/2,depth/2,w.yaw,{source:school,y0:w.base-delta-.5,y1:w.base+y});
    }
}

function teachingBlock(wall,signs,ctx) {
    const f=wall(1,2), n=12, pitch=f.span/n;
    for (let i=0;i<=n;i++) {
        const x=i===0 ? .12 : i===n ? f.span-.12 : i*pitch;
        f.box(x,.38,.24,13.09,.185,.21,chalk);
        if(i===n)continue;
        for (let j=0;j<4;j++) {
            if(i===0&&j===0)continue;
            light(f,(i+.5)*pitch,1.08+3.18*j,pitch-.42,1.87,i+3*j,j===0);
        }
    }
    canopy(f,pitch*.5,2.93,ctx);
    const x=pitch*.5;
    f.box(x,3.345,2.62,.77,.122,.145,'#2d3543');
    const [sx,sz]=f.point(x,.164);
    signs.push({x:sx,z:sz,y:f.base+3.72,yaw:f.yaw,w:2.54,h:.69,text:'ȘCOALA NR. 128',bg:'#2d3543',fg:'#fff5e1'});
    courtyard(wall(7,0),[1.08,4.26,7.44,10.62],11);
    // The gate-side entrance projects east of the classroom block.
    // Its burgundy sign sits on the blank face next to the yellow canopy.
    const door=wall(3,4), side=wall(2,3), cheek=wall(4,5);
    for(const w of [door,side,cheek,wall(6,7)]) {
        w.panel(w.span/2,.39,w.span,13.07,.015,chalk);
    }
    canopy(door,door.span*.5,3.74,ctx);
    for (const y of [4.34,7.52,10.7]) {
        door.panel(door.span*.5,y-.91,3.14,3.13,.021,'#e6cc8e');
        light(door,door.span*.5,y,2.95,1.78,Math.floor(y));
    }
    door.box(door.span*.5,2.77,2.49,.14,.16,.16,rail);
    for(let j=-5;j<=5;j++)door.panel(door.span*.5+.195*j,.06,.035,2.7,.19,rail);
    const u=cheek.span*.5;
    cheek.box(u,3.44,2.6,1.09,.136,.145,rail);
    const [cx,cz]=cheek.point(u,.166);
    signs.push({x:cx,z:cz,y:cheek.base+3.985,yaw:cheek.yaw,w:2.52,h:1.01,
        text:'ȘCOALA GIMNAZIALĂ',sub:'NR. 128',bg:'#8c2626',fg:'#efdbb3'});
}

function eastBlock(wall,ctx) {
    const f=wall(3,2), side=wall(2,1);
    for(const w of [side,wall(0,3)]) {
        for(const x of [.21,w.span-.21])w.box(x,.38,.42,10.29,.103,.14,chalk);
        for(const y of [3.23,6.62,10.28])w.panel(w.span/2,y,w.span,.39,.057,chalk);
    }
    canopy(side,side.span*.54,5.36,ctx);
    const n=12, pitch=f.span/n;
    for(let i=0;i<=n;i++){
        const u=i===0 ? .19 : i===n ? f.span-.19 : i*pitch;
        f.box(u,.38,.38,10.29,.121,.137,chalk);
        if(i===n)continue;
        light(f,(i+.5)*pitch,1.18,pitch-.44,1.95,2*i,true);
        // Clerestory glazing high above a broad solid yellow band.
        const x=(i+.5)*pitch;
        light(f,x,7.73,pitch-.45,2.08,i+3);
        for(let r=1;r<=4;r++)f.panel(x,7.73+r*.388,pitch-.45,.036,.108,'#a6a29c');
    }
    f.panel(f.span/2,3.12,f.span,.65,.078,chalk);
    f.panel(f.span/2,10.26,f.span,.41,.078,chalk);
    courtyard(wall(1,0),[1.18,7.73],12);
}

// In the street views the burgundy fence is set in a pale, stepped plinth.
// Two gates lead to the entrance projection and the eastern drive.
function forecourt(ctx,batch,start,end) {
    const face=streetWall(batch,start,end,0), at=face.point;
    const ground=(u,d)=>ctx.ground.heightAt(...at(u,d));
    const westGate=42, eastGate=face.span-2.25;
    const runs=[[0,westGate-2.1],[westGate+2.1,face.span-4.5]];
    for(const [left,right] of runs){
        const n=Math.ceil((right-left)/2.62), pitch=(right-left)/n;
        for(let i=0;i<n;i++){
            const a=left+i*pitch, b=a+pitch, x=(a+b)*.5;
            const [ax,az]=at(a,0), [bx,bz]=at(b,0);
            const ay=ground(a,0), by=ground(b,0), y=Math.max(ay,by)+.43, lo=Math.min(ay,by)-.32;
            face.box(x,lo,pitch,y-lo,.135,.27,'#e3c883');
            face.box(x,y,pitch,.075,.155,.31,'#dbd0aa');
            face.box(a,y-.12,.088,1.88,.045,.09,rail);
            if(i===n-1)face.box(b,y,.088,1.76,.045,.09,rail);
            for (const dy of [.21,1.53])face.box(x,y+dy,pitch,.055,.051,.092,rail);
            // Thin two-sided pickets. Keep the posts and rails three-dimensional.
            for (let j=1;j<13;j++) {
                const u=a+j*pitch/13;
                face.panel(u,y+.071,.038,1.627,.013,rail);
                face.panel(u,y+.071,-.038,1.627,-.013,rail);
            }
            ctx.collider({wall:true,ax,az,bx,bz,nx:(az-bz)/pitch,nz:(bx-ax)/pitch,
                y0a:lo,y0b:lo,y1a:y+1.76,y1b:y+1.76,source:school});
        }
    }
    ctx.painter.line([at(westGate,0),[-660.42,415.18]],3.1,'#a29786','slab');
    ctx.painter.line([at(eastGate,0),[-623.9,405.8],[-623.9,393.8],[-627,393.8]],3.7,'#827968','asphalt');
    ctx.painter.line([at(42,-5.65),at(68,-5.65)],7.4,'#ada08c','slab');
    for(const u of [6,16,23,31,47,59,69]){
        const [x,z]=at(u,-2.67);
        if(!ctx.trees.some(t=>Math.hypot(t.x-x,t.z-z)<3.7))ctx.trees.push({x,z,s:u%2 ? 1 : .84,kind:'broad'});
    }
    // Low rows of clipped shrubs stand behind the fence in the school photograph.
    for (const u of [9,12,15,18,21,24,27,30,33]) {
        const [x,z]=at(u,-4.85), y=ground(u,-4.85);
        for (let j=-1;j<=1;j++) {
            const [px,pz]=at(u+j*.68,-4.85);
            batch.sphere(px,y+.46,pz,.83,.63+(u%4)*.045,.67,
                ['#536337','#565f32','#46542a'][j+1],'paint',6,4);
        }
        ctx.box(x,z,1.46,.64,face.yaw,{source:school,y0:y-.25,y1:y+1.1});
    }
    for(const u of [51,63]){
        const [x,z]=at(u,-6.12), y=ground(u,-6.12);
        for (const dx of [-.72,.72])face.box(u+dx,y-.17,.099,.65,-5.89,.46,'#34302d');
        for (let j=0;j<4;j++) {
            face.box(u,y+.48,1.8,.057,-5.858-j*.135,.113,'#65452e');
            face.box(u,y+.57+j*.104,1.8,.086,-6.31,.078,'#715039');
        }
        for(const dx of [-.72,.72])face.box(u+dx,y+.4,.087,.59,-6.375,.076,'#34302d');
        ctx.box(x,z,.9,.29,face.yaw,{source:school,y0:y-.17,y1:y+1});
    }
}
