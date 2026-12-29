// See research/fremont-linden.md. All guards are against the unmodified visit rows.
import { GeoBatch } from '../kit.js';
import { buildBuildings, buildingHeight, COL, polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const yard = 'w234930578', corner = 'w1359776604';
const footprints = {
    w234930578:[[-144.9,-127.7],[-139,-127.9],[-138.9,-124.5],[-144.9,-124.4]],
    w1267615580:[[-146.2,-165.9],[-146.1,-171.3],[-135.9,-171.2],[-136,-165.9]],
    w1267615581:[[-146.2,-160.5],[-146.2,-165.9],[-136,-165.9],[-136,-160.5]],
    w1267615578:[[-146.1,-152.7],[-146.1,-158.1],[-136.3,-158],[-136.3,-152.6]],
    w1267615579:[[-146.2,-147.3],[-146.1,-152.7],[-136.3,-152.6],[-136.4,-147.3]],
    w1267615576:[[-126.5,-166.7],[-126.5,-171.6],[-115.8,-171.5],[-115.9,-166.6]],
    w1267615577:[[-126.6,-161.8],[-126.5,-166.7],[-115.9,-166.6],[-115.9,-161.7]],
    w1267615582:[[-126.6,-156.9],[-126.6,-161.8],[-115.9,-161.7],[-115.9,-156.8]],
    w1267615583:[[-126.6,-149.9],[-126.6,-154.4],[-115.8,-154.3],[-115.8,-149.8]],
    w1267615584:[[-126.7,-145.4],[-126.6,-149.9],[-115.8,-149.8],[-115.9,-145.3]],
    w1267615585:[[-126.7,-140.8],[-126.7,-145.4],[-115.9,-145.3],[-115.9,-140.8]],
    w1359776604:[[-123.6,-96.6],[-113.4,-96.6],[-113.4,-72.3],[-123.6,-74.2]],
    w234930317:[[-78.7,-159.3],[-60.5,-159.5],[-60.5,-158.8],[-59.5,-158.8],[-59.5,-153.4],
        [-60.7,-153.3],[-60.6,-142.2],[-59.7,-142.2],[-59.7,-137.7],[-60.5,-137.7],[-60.5,-136.1],
        [-70.5,-136],[-70.5,-136.9],[-78.8,-136.8],[-78.8,-136.1],[-88.6,-136],[-88.6,-136.8],
        [-89.8,-136.8],[-89.8,-142.5],[-88.5,-142.5],[-88.6,-153.6],[-89.7,-153.6],[-89.8,-158.8],
        [-88.5,-158.8],[-88.5,-159.6],[-78.7,-159.7]],
    w234930764:[[-184.3,-146.9],[-184.3,-187.9],[-174.3,-187.9],[-174.3,-187],[-172.4,-187],
        [-172.4,-157.4],[-161.5,-157.4],[-161.5,-146.9]],
};
const groups = [
    ['w1267615580','w1267615581'], ['w1267615578','w1267615579'],
    ['w1267615576','w1267615577','w1267615582'], ['w1267615583','w1267615584','w1267615585'],
];
const apartments = ['w234930317','w234930764'];
const frame='#30343a', pale='#e7e4dc', wood='#966346';
const glass=['#455461','#60717a','#35404b'];

// Each wall runs left to right looking at its exterior. Thin seams are
// single quads. Projecting sills, railings and awnings have real depth.
function face(batch,a,b,base) {
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const u=(b[0]-a[0])/length, v=(b[1]-a[1])/length, yaw=Math.atan2(-v,u);
    const pt=(x,y,d)=>[a[0]+x*u-d*v,y+base,a[1]+x*v+d*u];
    const panel=(x,y,w,h,col,d=.021)=>batch.quad(pt(x-w/2,y,d),pt(x+w/2,y,d),
        pt(x+w/2,y+h,d),pt(x-w/2,y+h,d),col,'paint');
    const box=(x,y,w,h,col,depth,offset=depth/2)=>batch.box(...pt(x,y,offset),w,h,depth,col,'paint',yaw);
    function window(x,y,w,h,col=frame) {
        panel(x,y,w,h,col,.062);
        panel(x,y+.075,w-.15,h-.15,glass[Math.floor(x+2*y)%3],.08);
        if (w>1.65) panel(x+.1,y+.05,.065,h-.10,col,.095);
        if (h>1.5) panel(x,y+h-.42,w-.10,.06,col,.105);
        box(x,y-.065,w+.10,.085,col,.16);
    }
    function rail(x,y,w,d) {
        for (let i=0;i<=3;i++) box(x+(w-.05)*(i/3-.5),y,.043,.98,frame,.045,d);
        box(x,y+.98,w,.055,frame,.065,d);
        for(let i=1;i<=4;i++) box(x,y+.19*i,w,.027,frame,.03,d);
        if (d>.1) for(const s of [-1,1]) box(x+s*(w-.05)/2,y+.98,.046,.055,frame,d);
    }
    function joints(siding) {
        const step=siding ? .24:1.48;
        for (let y=step;y<9.31;y+=step) panel(length/2,y,length,siding ? .016:.036,'#56595a',.013);
        if (!siding) for(let x=1.85;x<length;x+=1.85) panel(x,0,.032,9.4,'#44464a',.018);
    }
    return {panel,box,window,rail,joints,length};
}

function entry(f,x,bottom,colour) {
    f.panel(x,bottom,1.17,2.42-bottom,frame,.072);
    f.panel(x,bottom+.06,.97,2.25-bottom,colour,.085);
    for (let j=0;j<3;j++) f.panel(x,.52+j*.56,.71,.36,'#29363f',.102);
    f.box(x+.39,.90,.05,.32,pale,.15);
}

// Fremont Lane, two pairs. The paired entrances are at the party wall.
function lane(f,i,south) {
    const sign=i===0?1:-1, door=f.length/2+sign*1.81, bay=f.length/2-sign*1.06;
    f.joints(south);
    f.panel(door,0,1.74,9.35,south?'#9a502b':'#754137',.032);
    f.box(door-sign*.85,0,.11,9.35,frame,.18);
    for (let j=0;j<3;j++) {
        f.window(bay,.54+3.1*j,2.64,1.91);
        f.panel(bay,1.14+3.1*j,2.62,.065,pale,.12);
        if(j) f.window(door,1.58+3.1*j,1.15,.55,pale);
    }
    entry(f,door,-.62,south?'#d8d9d2':'#a33426');
    f.box(door,2.62,1.72,.13,frame,.7);
    f.box(f.length/2,9.35,f.length,.20,'#b1b2ac',.22);
    f.rail(f.length/2,9.55,f.length-.16,-.12);
}

// Linden Avenue, older framed bays and the later balcony row.
function linden(f,south,middle) {
    const door=f.length-.82, x=(f.length-1.4)/2;
    f.joints(south);
    f.panel(door,-.6,1.41,9.95,south?pale:wood,.033);
    if (south) f.panel(.10,0,.20,9.35,pale,.033);
    for(let j=0;j<3;j++) {
        const y=.38+3.1*j;
        f.window(x,y,2.38,2.12);
        if (j) f.window(door,y+.82,.7,.86);
        if(j && south) {
            f.box(x,y-.18,2.56,.14,frame,.49);
            f.rail(x,y-.04,2.45,.44);
        }
    }
    entry(f,door,-.56,south?'#82969b':'#8a7967');
    f.box(door,2.76,1.53,.15,frame,.48);
    f.box(f.length/2,9.35,f.length,.20,south?frame:pale,.33);
    if(south) f.rail(f.length/2,9.55,f.length-.15,-.18);
    else if(middle) f.panel(x,2.6,2.52,.44,wood,.055);
}

function townhouses(ctx,batch,homes,n,solid) {
    const alley=n<2, south=n%2===1;
    const datum=Math.max(...homes.map(b=>sourceRecord(b,0,ctx.ground).datum))-.24;
    for(const [i,b] of homes.entries()) {
        const p=b.poly;
        solid(b,datum+9.55,spotWallColour(b),'#878484');
        const west=face(batch,p[1],p[0],datum), east=face(batch,p[3],p[2],datum);
        if (alley) lane(west,i,south);
        else linden(east,south,i===1);
        const rear=alley?east:west, w=rear.length;
        // The orange siding is on the street front. In MRN's aerial the
        // entire rear of the newer trio has the same muted blue-green finish.
        if (!alley && south) rear.panel(w/2,-.58,w,10.11,'#80948f',.007);
        rear.joints(south);
        for(let j=0;j<3;j++) {
            rear.window(w*.33,j*3.1+1.08,1.31,j===2 ? .7:1.30);
            rear.window(w*.72,j*3.1+1.08,.92,.77);
        }
        if (!south && !alley) {
            rear.box(w*.4,7.79,2.3,.11,frame,.44);
            if (i!==1) rear.panel(w*.36,8,1.55,1.43,wood,.036);
        }
        for(const [j,k,visible] of [[2,1,i===0],[0,3,i===homes.length-1]]) {
            if(!visible) continue; // no windows on party walls
            const end=face(batch,p[j],p[k],datum);
            end.joints(south);
            for(let level=0;level<3;level++) {
                end.window(end.length*.22,level*3.1+1.1,1.12,1.22);
                end.window(end.length*.70,level*3.1+1.41,.87,.75);
            }
            end.box(end.length/2,9.36,end.length,.19,frame,.12);
        }
        // Raised stair access and roof decks, scaled to each surveyed bay.
        const hood=alley?east:west;
        hood.box(w*.49,9.55,1.82,1.74,alley?(south?'#708587':'#724238'):spotWallColour(b),2.77,-2.1);
        hood.box(w*.49,11.29,1.96,.105,frame,2.87,-2.1);
        hood.box(w/2,9.55,w-.04,.26,frame,.12,-.07);
        if (i< homes.length-1) {
            const divider=face(batch,p[0],p[3],datum);
            divider.box(divider.length/2,9.55,divider.length-.23,.83,'#626369',.14);
        }
    }
}

function cornerRow(batch,p,datum) {
    const f=face(batch,p[2],p[1],datum), w=f.length/5;
    f.joints(true);
    // East elevation faces Linden, with the dark end bay uphill (north).
    f.panel(w*4.5,-1,w,10.32,'#51575a',.008);
    for(let j=0;j<5;j++) {
        const x=(j+.5)*w, dir=j%2?-1:1;
        for (const level of [0,1,2]) {
            const y=.63+level*3.06;
            f.window(x-dir*.81,y,1.62,1.66,pale);
            if (level) f.window(x+dir*1.03,y,1.15,1.66,pale);
        }
        entry(f,x+dir*1.03,-1.1,'#7c8587');
        f.box(x+dir*1.03,2.58,1.78,.10,frame,.76);
        f.rail(x,9.55,w-.12,-.10);
    }
    for (const [a,b] of [[1,0],[0,3],[3,2]]) {
        const side=face(batch,p[a],p[b],datum);
        side.joints(true);
        for (let x=2.2;x<side.length;x+=4.75) for(let j=0;j<3;j++) side.window(x,.84+j*3.06,1.38,1.32,pale);
    }
}

export function reserveLinden(ctx) {
    if(ctx.data.id!=='fremont-troll') return;
    const rows=new Map(ctx.data.buildings.map(b=>[b.id,b]));
    const matches=id=>{
        const b=rows.get(id);
        return b && !ctx.skipBuildings.has(id) && b.k==='yes' && !b.part && !b.hasParts && !b.holes?.length &&
            b.h==null && b.lv==null && b.minH==null && b.minLv==null && !b.estimatedHeight && !b.estimatedLevels &&
            !b.estimatedRoof && !b.roof && !b.roofTags && !b.roofH && !b.c && !b.rc && !b.mat &&
            !b.shop && !b.amenity && !b.name && JSON.stringify(b.poly)===JSON.stringify(footprints[id]) &&
            (id===yard || spotWallColour(b));
    };
    const terraces=groups.map(ids=>ids.every(matches)?ids.map(id=>rows.get(id)):[]);
    const blocks=apartments.filter(matches).map(id=>rows.get(id));
    const pad=matches(yard) && rows.get(yard), five=matches(corner) && rows.get(corner);
    const all=[...terraces.flat(),...blocks,pad,five].filter(Boolean);
    if(!all.length) return;
    for(const b of all) ctx.skipBuildings.add(b.id);
    return ()=>{
        const batch=new GeoBatch();
        function solid(b,top,wall,roof) {
            const {bottom}=sourceRecord(b,0,ctx.ground);
            batch.prism(b.poly,bottom,top,wall,'paint',{noTop:true});
            batch.flat(b.poly,top,roof,'paint');
            ctx.colliders.push({...polyCollider(b.poly,bottom-30,top),holes:[],source:b.id,sources:[b.id]});
        }
        // Keep the old procedural colours on this unverified low volume.
        if(pad) solid(pad,sourceRecord(pad,0,ctx.ground).datum+.10,'#b8afa0','#8a8784');
        for(const [n,homes] of terraces.entries()) if(homes.length) townhouses(ctx,batch,homes,n,solid);
        if(five) {
            const datum=sourceRecord(five,0,ctx.ground).datum-.32;
            solid(five,datum+9.55,spotWallColour(five),'#848488');
            cornerRow(batch,five.poly,datum);
        }
        if(pad||five||terraces.some(row=>row.length)) ctx.add(batch.build('fremont-linden'));
        if(blocks.length) {
            // The two steep-site apartment blocks keep the existing mass and
            // survey colours. Only the choice of ground-floor glazing changes.
            const buildings=blocks.map(b=>({...b,estimatedHeight:buildingHeight(b),k:'residential',c:spotWallColour(b)}));
            const result=buildBuildings({buildings},ctx.ground);
            result.group.name='fremont-linden-apartments';
            ctx.add(result.group);
            ctx.colliders.push(...result.colliders);
        }
        for(const b of all) ctx.painter.poly(b.poly,COL.building,'none');
    };
}
