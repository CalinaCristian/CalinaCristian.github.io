// Surveyed elevations by the Arc. See research/arc-homes.md.
// The two surveyed sections of a joined outline share an internal edge.
// No duplicate facade or roof is emitted by the ordinary city pass.
import { Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping } from '../../../vendor/three.module.min.js';
import { GeoBatch, polyArea } from '../kit.js';
import { sourceRecord, sourceBuildingProfile, triangulateSource } from '../source-buildings.js';
import { roofMesh } from '../../building-roofs.js';
import { spotWallColour } from '../wall-review.js';
import { schoolElevation } from './arcul-school.js';

const plans = {
    w162545115: [4,244.84,-84.6,17.1,9,villa],
    w496849738: [10,378.11,-406.8,-223.5,7,marasti],
    w496849765: [6,-198,-377.1,-73.4,7,sanatescu],
    w1157428528: [5,162.005,-250.4,20.1,null,ruin],
    w501046937: [6,-102.92,379,71.8,6,alexandrina],
    w384221127: [4,137.67,334.3,119,9,uruguay],
    w580708746: [12,373.615,-425.3,-57.9,9,sharedSanatescu],
    w384221086: [10,178.95,278.9,75.6,12,sontu],
    w389742094: [4,147.645,-359,-82.2,null,brickHouse],
    w162545102: [4,-326.96,-134.9,226.9,8,redDormers],
    w162545125: [7,-151.07,-138.6,215.2,10,whiteTerrace],
    w162545131: [8,280.075,-120.5,240.2,10,clucerului78],
    w497994453: [6,204.87,-89.5,164.9,10,clinic],
    w162545121: [6,-268.575,-111.9,199.7,10,courtEnd],
    w384221082: [4,211.905,-114.8,175,10,ochreVilla],
    w384221080: [4,215.215,-85,188.8,7,plumVilla],
    w389741982: [4,243.865,-435.9,-302.2,16,marastiRear],
    w203592791: [5,361.555,-255.1,321.9,31,racota,'apartments'],
    w488056483: [13,485.095,-235.7,300.7,23.5,racotaCourt,'apartments'],
};

// Each of these outlines represents two addresses with distinct wall
// finishes. Neither is counted as an individual wall swatch.
const mixed = new Set(['w580708746','w384221086']);

function matches(b) {
    const plan = plans[b.id];
    if (b.h!=null || b.part || b.hasParts || b.holes?.length ||
        b.minH!=null || b.minLv!=null || b.roofTags || b.roof || b.roofH!=null || b.rc || b.shop || b.amenity) return false;
    if (!plan) return !!schoolElevation(b);
    const [n,area,x,z,height] = plan;
    if (mixed.has(b.id) && (b.c || b.mat)) return false;
    if (height) {
        if (b.k!==(plan[6]??'yes') || b.lv!=null || b.estimatedHeight!==height) return false;
    } else if (plan[5]===ruin ? b.k!=='abandoned' || b.lv!==1 : b.k!=='detached' || b.lv!==2) return false;
    return b.poly?.length===n && b.poly[0][0]===x && b.poly[0][1]===z && Math.abs(polyArea(b.poly)-area)<.001;
}

// Size the finish in metres across openings and adjacent wall pieces.
// A small repeating surface, filtered down to its average from across the road.
function plaster() {
    let value=49331;
    const sample=()=>((value=(Math.imul(value,1664525)+1013904223)>>>0)/4294967296)-.5;
    const n=256, pixels=new Uint8Array(4*n*n);
    const grain=Float32Array.from({length:n*n},sample);
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
        let v=215+grain[y*n+x]*21;
        for(const size of [4,16,64]) {
            const l=Math.floor(x/size), r=(l+1)%(n/size);
            const a=Math.floor(y/size), b=(a+1)%(n/size);
            const u=(x%size)/size, t=(y%size)/size;
            const mix=row=>grain[row*n+l]*(1-u)+grain[row*n+r]*u;
            v+=11*((1-t)*mix(a)+t*mix(b));
        }
        const off=(y*n+x)*4;
        pixels.fill(v,off,off+3);
        pixels[off+3]=255;
    }
    const map=new DataTexture(pixels,n,n);
    map.generateMipmaps=true;
    map.magFilter=LinearFilter;
    map.minFilter=LinearMipmapLinearFilter;
    map.wrapS=map.wrapT=RepeatWrapping;
    map.needsUpdate=true;
    const m=new MeshStandardMaterial({map,roughness:.91,vertexColors:true,color:new Color().setScalar(255/215)});
    m.name='spot-concrete';
    return m;
}

export function prepareArcHomes(ctx) {
    const sites = ctx.data.buildings.filter(b=>matches(b) && !ctx.skipBuildings.has(b.id) &&
        (spotWallColour(b) || mixed.has(b.id)));
    for (const b of sites) {
        ctx.skipBuildings.add(b.id);
        ctx.exclude.push(b.poly);
        if(b.id==='w203592791' && ctx.roadOpts){
            const front=wall({datum:0},b.poly[3],b.poly[2]);
            const {roads,pad}=racotaRoads(front,ctx.data.ways);
            ctx.roadOpts.extraWays=roads;
            ctx.roadOpts.apron=w=>w.id==='w23623282' && roads.includes(w) ? pad : null;
        }
    }
    return () => {
        if (!sites.length) return;
        const matOverrides={concrete:plaster()};
        const parked=[];
        for (const b of sites) {
            const r = sourceRecord(b,0,ctx.ground), batch = new GeoBatch();
            const sections = [];
            function solid(ring,h,shape='flat',roofColour='#736f67') {
                const {profile} = sourceBuildingProfile({poly:ring, estimatedHeight:h, estimatedRoof:shape});
                const eave = profile.eavesM;
                if (shape==='flat') batch.flat(ring,r.datum+h,roofColour);
                else {
                    const mesh = roofMesh(ring,[],profile,triangulateSource);
                    const world = ([x,y,z]) => [x,r.datum+y,z];
                    for (const face of mesh.faces) {
                        const [a,b,c] = face.map(world);
                        const up = (b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
                        if (up>0) batch.quad(a,b,c,c,roofColour);
                        else batch.quad(a,c,b,b,roofColour);
                    }
                    for (const q of mesh.walls) batch.quad(...q.map(world),spotWallColour(b) || roofColour);
                }
                sections.push({ring, h});
                return eave;
            }
            const build = plans[b.id]?.[5] ?? schoolElevation(b);
            build({batch, solid, p:b.poly, col:spotWallColour(b), datum:r.datum, painter:ctx.painter,
                parked, ways:ctx.data.ways, roads:ctx.roads, ground:ctx.ground,
                bottom:r.bottom-r.datum, height:r.height, sections},wall);
            const group = batch.build('arc-'+b.id,{matOverrides});
            group.userData.sourceId = b.id;
            ctx.add(group);
            for (const {ring,h} of sections)
                ctx.poly(ring,{y0:r.bottom-30,y1:r.datum+h,source:b.id,sources:[b.id],holes:[]});
        }
        return parked;
    };
}

// Local horizontal coordinate runs left to right when viewed from the street.
// All reveals terminate at the same plane as their adjoining wall patches.
function wall(s,a,b) {
    const {batch,datum,col,bottom} = s;
    const w = Math.hypot(b[0]-a[0],b[1]-a[1]), dx = (b[0]-a[0])/w, dz = (b[1]-a[1])/w;
    const at = (x,y,d=0)=>[a[0]+x*dx-d*dz, datum+y, a[1]+x*dz+d*dx];
    const corners = (l,r,y,t,d)=>[at(l,y,d),at(r,y,d),at(r,t,d),at(l,t,d)];
    const panel = (l,r,y,t,c=col,d=0,key='concrete')=>{
        if (r>l && t>y) batch.quad(...corners(l,r,y,t,d),c,key,[l,y,r,y,r,t,l,t].map(v=>v/3.6));
    };
    const box = (l,r,y,t,d,depth,c=col)=>batch.box(...at((l+r)/2,y,d),r-l,t-y,depth,c,'concrete',Math.atan2(-dz,dx));
    function opening(l,r,y,t,glass,depth,divisions) {
        const rim = corners(l,r,y,t,0), back = corners(l,r,y,t,-depth);
        for (let i=0;i<4;i++) {
            const j=(i+1)%4;
            batch.quad(rim[i],rim[j],back[j],back[i],i===0?'#e7e4da':'#a6a29a');
        }
        const shutter = glass==='shutter';
        panel(l,r,y,t,shutter?'#85898b':glass,-depth,shutter?'concrete':'glass');
        if (shutter) {
            for (let v=y+.11;v<t;v+=.11) panel(l,r,v,v+.013,'#606365',-.04);
        } else {
            const frame='#e3dfd3',d=-depth+.024;
            for(let i=0;i<=divisions;i++) {
                const mid=l+.035+(r-l-.07)*i/divisions;
                panel(mid-.035,mid+.035,y,t,frame,d);
            }
            for (const v of [y,t-.06]) panel(l+.07,r-.07,v,v+.06,frame,d+.006);
        }
        if (y>.32) box(l-.04,r+.04,y-.075,y,.025,.21,'#706c62');
    }
    // Windows in a row share a head. The entry reaches down to the threshold.
    function row(lo,hi,y,t,bays,shade=col,rise=0) {
        let start=0;
        for (const [mid,width,fill='#39464f',parts=2,depth=.145,base=y] of bays) {
            const l=mid-width/2,r=mid+width/2;
            panel(start,l,lo,hi,shade);
            panel(l,r,lo,base,shade);
            opening(l,r,base,t,fill,depth,parts);
            if (rise) {
                // The intrados and fanlight turn together. The plaster above
                // the opening terminates at the same curve on each segment.
                const arc=j=>[mid-width*.5*Math.cos(Math.PI*j/10),t+rise*Math.sin(Math.PI*j/10)];
                for (let j=0;j<10;j++) {
                    const [x,a]=arc(j),[z,b]=arc(j+1);
                    batch.quad(at(x,a),at(z,b),at(z,hi),at(x,hi),shade);
                    batch.quad(at(x,a),at(x,a,-depth),at(z,b,-depth),at(z,b),'#a49a87');
                    batch.quad(at(x,t,-depth),at(z,t,-depth),at(z,b,-depth),at(x,a,-depth),fill,'glass');
                    batch.rod(at(x,a,.016),at(z,b,.016),.046,'#f0e7d4','concrete',5);
                }
            } else panel(l,r,t,hi,shade);
            start=r;
        }
        panel(start,w,lo,hi,shade);
    }
    return {at,w,panel,box,row,bottom};
}


// Clucerului court and the rear block at Mărăști 41. Numbered sides follow
// the source rings. Some are wound the other way round from their neighbours.
function elevations(s,shape,roof,make,terrace) {
    const {p,solid} = s;
    const top=terrace ? terrace.level : solid(p,s.height,shape,roof);
    if (terrace) {
        s.batch.flat(p,s.datum+top,roof);
        s.batch.flat(terrace.upper,s.datum+s.height,roof);
        s.sections.push({ring:p,h:s.height});
    }
    const reversed=polyArea(p)>0;
    for (let i=0;i<p.length;i++) {
        const a=p[i],b=p[(i+1)%p.length];
        const f=reversed?wall(s,b,a):wall(s,a,b);
        make(f,top,i);
    }
}

function balcony(f,mid,width,y,depth,iron=true) {
    const {box}=f, l=mid-width/2, r=mid+width/2;
    box(l-.09,r+.09,y-.155,y,depth/2,depth+.08,'#e8dfce');
    if (!iron) {
        box(l,r,y,y+.74,depth,.13,'#ddd6c7');
        box(l,r,y+.74,y+.8,depth,.155,'#635247');
        for(const m of [l,r])box(m-.06,m+.06,y,y+.74,depth/2,depth,'#ddd6c7');
        return;
    }
    const rail='#383538', n=Math.ceil(width/.16);
    for(let i=0;i<=n;i++) {
        const m=l+width*i/n;
        box(m-.015,m+.015,y,y+.88,depth,.035,rail);
    }
    for(const h of [.1,.72,.87]){
        box(l-.02,r+.02,y+h,y+h+.034,depth,.055,rail);
        for(const m of [l,r])box(m-.02,m+.02,y+h,y+h+.034,depth/2,depth,rail);
    }
}

// House widths and floor counts differ, but the returns use the same system
// of punched openings as the front. Pass explicit offsets for each family.
function courtRows(f,top,count,centres,width,{arch=0,entry=-1,trim=false,doors=[],colour}={}) {
    const step=top/count;
    for(let i=0;i<count;i++){
        const base=i*step;
        const bays=centres.map((m,j)=>{
            const door=i===0 && j===entry;
            const full=door || (i>0 && doors.includes(j));
            return [f.w*m,width,door?'#503929':(j+i)%3?'#354147':'#485254',
                width>2.1?3:2,door ? .23:.16,base+(full ? .08:step*.26)];
        });
        f.row(i?base:f.bottom,base+step,base+.6,base+step*.83-arch,bays,colour,arch);
        if(trim && i)f.box(0,f.w,base-.09,base+.04,.043,.16,'#e8dcc5');
    }
}

function dormer(s,f,mid,top,w,rise,tile) {
    const {at,box,panel}=f, {batch}=s;
    // Embed the cheeks behind the slope and close the front and rear gables.
    const left=mid-w/2,right=mid+w/2,z=-.23;
    box(left,right,top-.02,top+rise*.64,z-.8,1.6,s.col);
    panel(left+.2,right-.2,top+.13,top+rise*.56,'#424247',z+.014,'glass');
    panel(mid-.03,mid+.03,top+.12,top+rise*.58,'#dfd4c6',z+.027);
    const peak=at(mid,top+rise,z),end=at(mid,top+rise,z-1.6);
    for(const sign of [-1,1]){
        const u=mid+sign*(w/2+.09),e=at(u,top+rise*.64,z),back=at(u,top+rise*.64,z-1.6);
        const foot=at(mid,top+rise*.64,z);
        const rear=at(mid,top+rise*.64,z-1.6);
        batch.quad(...(sign>0?[back,rear,end,end]:[rear,back,end,end]),s.col);
        batch.quad(...(sign>0?[peak,e,back,end]:[e,peak,end,back]),tile);
        batch.quad(...(sign>0?[foot,e,peak,peak]:[e,foot,peak,peak]),s.col);
        batch.rod(peak,e,.06,'#5b3630','concrete',5);
    }
}

function redDormers(s) {
    const tile='#964539';
    elevations(s,'hipped',tile,(f,h,i)=>{
        const long=i===1||i===3;
        courtRows(f,h,2,long?[.1,.26,.42,.58,.74,.9]:[.19,.5,.81],1.79,
            {entry:i===1?2:-1,trim:true,doors:long?[2,3]:[]});
        eaves(f,h,.46);
        if(long){
            for(const x of [.22,.76]) dormer(s,f,f.w*x,h,3.85,1.82,tile);
            const m=f.w*.51,w=Math.min(12,f.w*.55);
            balcony(f,m,w,h/2+.03,1.12);
            f.box(m-w/2,m+w/2,h/2+.03,h/2+.48,1.07,.107,'#563c3c');
            f.box(m-w/2-.08,m+w/2+.08,h/2+.48,h/2+.57,1.06,.185,tile);
        } else dormer(s,f,f.w*.51,h,2.48,1.24,tile);
    });
}

function whiteTerrace(s) {
    elevations(s,'flat','#989c99',(f,h,i)=>{
        if(i===0) {
            courtRows(f,h,3,[.16,.33,.76],2.28,{entry:2});
            f.box(.63*f.w,.91*f.w,2.71,2.91,.86,1.8,'#c5c6bd');
        } else if(i===2) courtRows(f,h,3,[.29,.74],1.65);
        else f.panel(0,f.w,s.bottom,h);
        f.box(0,f.w,h-.36,h,.025,.19,'#e9e6de');
        f.box(0,f.w,h,h+.16,-.086,.175,'#d6d3cc');
        if(!i){
            f.box(.51*f.w,.68*f.w,h,h+.46,-2.87,1.31,'#d8d6ce');
            f.box(.51*f.w+.1,.68*f.w-.1,h+.46,h+.52,-2.87,1.13,'#67717c');
        }
    });
}

// Return both arms of a balcony around a mapped corner. A chamfer links
// the two rail lines. The slab and the parapet meet over the same contour.
function cornerBalcony(s,left,right,runL,runR,y,depth,parapet) {
    const a=left.w-runL,b=runR;
    const xyz=[left.at(a,y),left.at(a,y,depth),left.at(left.w-.38,y,depth),
        right.at(.38,y,depth),right.at(b,y,depth),right.at(b,y),right.at(0,y)];
    const slab=xyz.map(([x,,z])=>[x,z]), base=s.datum+y;
    s.batch.prism(slab,base-.15,base,'#e6ded0','concrete',{bottom:true});
    for(let j=0;j<5;j++) {
        const a=xyz[j], b=xyz[j+1], w=Math.hypot(b[0]-a[0],b[2]-a[2]);
        const at=(t,h)=>[a[0]+t*(b[0]-a[0]),base+h,a[2]+t*(b[2]-a[2])];
        const bar=(lo,hi,d,c)=>s.batch.box(...at(.5,lo),w+.018,hi-lo,d,c,'concrete',Math.atan2(a[2]-b[2],b[0]-a[0]));
        if(parapet) {
            bar(0,.68,.108,'#dfd9d1');
            bar(.68,.74,.14,'#f2eee4');
        } else {
            const n=Math.ceil(w/.17);
            for(let k=0;k<n;k++)s.batch.box(...at(k/n,0),.029,.87,.029,'#363632');
            bar(.12,.15,.04,'#363632');
            bar(.8,.86,.048,'#363632');
        }
    }
}

function clucerului78(s) {
    const cocoa='#67504b', upper=s.p.map(pt=>interp(pt,[-110,252],.22));
    for (let i=0;i<upper.length;i++) {
        const f=wall(s,upper[(i+1)%upper.length],upper[i]),w=f.w;
        if (w<4) f.panel(0,w,7.8,s.height,cocoa);
        else {
            const n=Math.max(1,Math.floor(w/3.45));
            f.row(7.8,s.height,8.37,9.58,Array.from({length:n},(_,k)=>
                [(k+.5)*w/n,1.81,'#37414c',2,.143]),cocoa);
        }
        f.box(0,w,s.height-.12,s.height,.065,.17,'#dbd6cb');
    }
    elevations(s,'flat','#aaa59c',(f,h,i)=>{
        const {w,row}=f;
        if(w<4.8){ f.panel(0,w,s.bottom,h);return; }
        const front=i===1||i===2;
        const n=front?4:Math.max(1,Math.floor(w/3.75));
        for(let j=0;j<3;j++){
            const y=j*2.6;
            row(j?y:s.bottom,y+2.6,y+.69,y+2.16,Array.from({length:n},(_,k)=>
                [(k+.5)*w/n,Math.min(w/n*.68,front?3.15:1.77),'#39424a',2,.21,
                    y+(front&&j&&k%2===0 ? .09 : .69)]),
                j&&front?cocoa:s.col);
        }
    },{level:7.8,upper});
    const a=wall(s,s.p[3],s.p[2]),b=wall(s,s.p[2],s.p[1]);
    for(let i=1;i<=3;i++) cornerBalcony(s,a,b,a.w-.3,b.w-.35,2.6*i+.025,1.05,true);
}

// A lower pitch surrounds an inset pavilion above two full stories at 82E.
// Keep the fire-wall notch at the rear of the original OSM ring.
function clinic(s) {
    const {batch,p,datum,bottom}=s, tile='#803f45', cream='#efe3cc', pipe='#554342';
    const at=([x,z],y)=>[x,datum+y,z];
    function roof(ring,centre,y,top,factor) {
        const inner=ring.map(a=>interp(a,centre,factor));
        for(let i=0;i<ring.length;i++) {
            const j=(i+1)%ring.length;
            batch.quad(at(ring[j],y),at(ring[i],y),at(inner[i],top),at(inner[j],top),tile);
            batch.rod(at(ring[i],y),at(inner[i],top),.044,'#693334','concrete',5);
            const count=Math.ceil(Math.hypot(ring[j][0]-ring[i][0],ring[j][1]-ring[i][1])/.41);
            for(let k=1;k<count;k++){
                const r=k/count;
                batch.rod(at(interp(ring[i],ring[j],r),y),at(interp(inner[i],inner[j],r),top),
                    .014,'#924b4e','concrete',4);
            }
        }
        batch.flat(inner,datum+top,tile);
    }
    function fascia(f,h){
        f.box(-.53,f.w+.53,h-.22,h-.035,.25,.57,cream);
        f.box(-.55,f.w+.55,h-.06,h+.044,.31,.57,pipe);
    }
    const near=wall(s,p[5],p[4]), left=wall(s,p[0],p[5]);
    const point=(u,v)=>[0,2].map(k=>near.at(u,0,-v)[k]);
    const pavilion=[point(.22,5.76),point(6.32,5.76),point(6.32,.24),point(.22,.24)];
    // Proceed counter-clockwise in plan as seen in x,z coordinates.
    roof(p,[-80.4,164.5],6.24,7.58,.48);
    roof(pavilion,point(3.27,3),8.86,s.height,.94);
    s.sections.push({ring:p,h:s.height});
    function gallery(f,x,w,y,d,depth=.12) {
        balcony(f,x,w,y,d);
        const l=x-w/2,r=x+w/2;
        f.box(l-.13,r+.13,y-.28,y-.12,d*.48,d+.09,cream);
        for(const m of [l+.26,x,r-.26])f.box(m-depth,m+depth,y-.5,y-.27,d*.32,d*.74,cream);
    }
    for(let i=0;i<4;i++) {
        const f=wall(s,pavilion[(i+1)%4],pavilion[i]);
        const b=i>=2?[.245,.5,.755]:[.28,.72];
        f.row(6.18,8.86,6.63,7.99,b.map(x=>[f.w*x,1.07,'#53606a',2,.14]),s.col,.49);
        fascia(f,8.86);
        if(i>=2)gallery(f,f.w/2,f.w*.8,6.42,.96);
    }
    for(let i=0;i<p.length;i++) {
        const f=i===4?near:i===5?left:wall(s,p[(i+1)%p.length],p[i]);
        const {w,row,box}=f;
        if(i===5||i===4){
            const front=i===5;
            const bays=front?[[.125,.96],[.265,.96],[.405,.96],[.73,1.95]]:
                [[.132,1.42],[.316,.93],[.423,.93],[.62,1.58],[.797,1.62]];
            const panes=bays.map(([x,width],j)=>[w*x,width,!front&&j===3?'#604335':'#3e4449',width<1?1:2,.19,
                !front&&j===3 ? .58 : .8]);
            row(bottom,3.18,.8,2.84,panes);
            row(3.18,6.24,3.6,4.99,bays.map(([x,width],j)=>
                [w*x,width,'#444e55',width<1?1:2,.18,(front?j===3:j>=3)?3.26:3.65]),s.col,.56);
            for(const [x,width] of bays) {
                for(const sign of [-1,1]){
                    const m=w*x+width/2*sign;
                    for(const y of [.8,3.65])box(m-.045,m+.045,y,y<1?2.84:4.99,0,.105,'#724d36');
                }
                if(front || x!==.62)box(w*x-width/2-.1,w*x+width/2+.1,.685,.8,.06,.28,'#765243');
            }
            gallery(f,w*(front ? .73:.703),w*(front ? .31:.359),3.27,.94);
            const centre=front?w*.265:w*.132,span=front?1.85:1.17;
            box(centre-span,centre+span,2.94,3.16,.32,.71,cream);
            box(centre-span-.05,centre+span+.05,3.16,3.28,.33,.75,tile);
            box(.02,w-.02,bottom,.43,.027,.088,'#bca894');
            box(w-.5,w-.38,bottom,6.15,.088,.125,pipe);
        } else if(w<5)f.panel(0,w,bottom,6.24);
        else courtRows(f,6.24,2,[.19,.5,.81],1.37,{arch:.47});
        fascia(f,6.24);
    }
    const m=near.w*.62;
    for(let j=0;j<6;j++)near.box(m-1.25,m+1.25,bottom,.12*j-.02,1.84-j*.33,.34,'#aa846d');
    const mid=near.at(m,0,0),end=near.at(m,0,4.5);
    s.painter?.line([[mid[0],mid[2]],[end[0],end[2]]],2.66,'#b4a293','slab',{cap:'butt'});
    // Tall, narrow evergreens either side of the large front window.
    for(const x of [left.w*.529,left.w*.92]){
        batch.cyl(...left.at(x,bottom,1.04),.085,1.31,'#4a372b');
        for(let j=0;j<3;j++)batch.sphere(...left.at(x,1.19+j*1.12,1.04),
            .46-.082*j,1.49,.47-.09*j,['#38492a','#445b31','#536935'][j],'concrete',9,6);
    }
}

function courtEnd(s) {
    elevations(s,'hipped','#b16646',(f,h,i)=>{
        if(f.w<4)f.panel(0,f.w,s.bottom,h);
        else {
            courtRows(f,h,3,[.19,.52,.83],f.w>12?2.25:1.26,{entry:i===0?1:-1,doors:i===0?[1]:[]});
            if (i===0){
                const x=f.w*.52;
                for (const y of [h/3+.06,h*2/3+.06]){
                    f.box(x-1.79,x+1.79,y-.17,y,.42,.94,'#dbd6cd');
                    for(let j=-1;j<=1;j++)f.box(x+j*1.74-.03,x+j*1.74+.03,y,y+.89,.86,.065,'#756e62');
                    for(let j=1;j<=6;j++)f.box(x-1.78,x+1.78,y+.145*j,y+.145*j+.04,.86,.072,'#dad7cf');
                    for (const sign of [-1,1])f.box(x+sign*1.74-.04,x+sign*1.74+.04,y+.82,y+.91,.42,.88,'#cccac3');
                }
                dormer(s,f,x,h,2.96,1.37,'#b16646');
            }
        }
        eaves(f,h,.36);
    });
}

function ochreVilla(s) {
    const tile='#ba6844';
    elevations(s,'hipped',tile,(f,h,i)=>{
        const {w}=f;
        const long=i===0||i===2;
        courtRows(f,h,3,long?[.12,.31,.5,.69,.88]:[.16,.38,.62,.84],1.32,
            {arch:.46,entry:i===3?1:-1,trim:true,doors:i===2?[0]:i===3?[3]:[]});
        if(i===2||i===3){
            const x=i===2 ? .17 : .78;
            if(i===3){
                const right=wall(s,s.p[3],s.p[2]);
                cornerBalcony(s,f,right,4.17,4.37,h/3+.05,.87,true);
                cornerBalcony(s,f,right,4.03,4.25,2*h/3+.05,.74,false);
            }
            dormer(s,f,w*x,h,2.67,1.44,tile);
        }
        eaves(f,h,.5);
    });
}

function plumVilla(s) {
    const tile='#5e464a';
    elevations(s,'hipped',tile,(f,h,i)=>{
        const {w,box}=f;
        courtRows(f,h,2,i%2?[.18,.5,.82]:[.14,.38,.62,.86],1.73,
            {entry:i===3?1:-1,doors:i===3?[1]:i===2?[1,2]:[]});
        box(0,w,h*.5-.062,h*.5+.086,.043,.16,'#694e4a');
        if(i===2||i===3) {
            balcony(f,w*.5,4.76,h*.5+.11,.64);
            dormer(s,f,w*.5,h,3.12,1.26,tile);
        }
        eaves(f,h,.41);
    });
}

function marastiRear(s) {
    elevations(s,'hipped','#996055',(f,h,i)=>{
        if(i!==2) return courtRows(f,h,5,[.15,.38,.62,.85],1.24);
        const {w,row,box}=f, step=h/5;
        for(let k=0;k<5;k++) {
            const y=k*step;
            const band=k===3, n=band?9:4;
            const bays=Array.from({length:n},(_,j)=>[(j+.5)*w/n,band?w/n-.13:1.94,
                k===4?'#394352':'#455058',band?1:2,.19]);
            row(k?y:s.bottom,y+step,y+step*.24,y+step*.82,bays,k===4?'#767b80':s.col);
            if(k>=3)box(0,w,y-.06,y+.08,.087,.25,'#d4d0c5');
        }
        eaves(f,h,.29);
    });
}

// Nicolae Racotă. The 76A balcony fronts are continuous, with thin dividers
// between individual glazed enclosures. Across the court some remain open.
function loggia(f,l,r,y,h,d,colour,glazed,seed) {
    const {box,panel}=f, white='#e6e5dc', w=r-l;
    box(l-.04,r+.04,y-.094,y+.054,d/2,d+.08,'#d4d2cc');
    box(l,r,y+.054,y+.98,d-.068,.125,colour);
    box(l-.01,r+.01,y+.98,y+1.04,d-.04,.16,white);
    for(const x of [l+.033,r-.033])box(x-.048,x+.048,y+.054,y+(glazed?h-.094:.98),d/2,d,white);
    if(!glazed)return;
    const n=Math.max(2,Math.round(w/.8));
    for(let i=0;i<n;i++){
        const a=l+w*i/n,b=l+w*(i+1)/n;
        const shade=['#4d5c62','#586368','#7b817d','#49545d','#53606a'][(seed*17+i+Math.floor(i/3))%5];
        panel(a,b,y+1.04,y+h-.1,shade,d-.071,'glass');
        panel(a+.01,a+.07,y+1.04,y+h-.096,white,d-.014);
    }
    if(seed%3!==1)panel(l+.075,r-.075,y+h-.52,y+h-.469,white,d-.026);
    box(l,r,y+h-.155,y+h-.095,d-.047,.147,white);
}

function condenser(f,x,y,d) {
    f.box(x-.354,x+.354,y,y+.48,d+.16,.335,'#ccc9bf');
    f.box(x-.26,x+.097,y+.046,y+.426,d+.337,.028,'#767677');
    for(let i=1;i<5;i++)f.panel(x-.26,x+.097,y+.078*i,y+.078*i+.017,'#aaa9a6',d+.36);
}

// Two mapped streets beyond the near-road cut and the apron seen from 76A.
function racotaRoads(front,ways) {
    const roads=[
        ['w23623282',4.4,[[-235.9,367.2],[-223.1,346.4],[-222.7,344.2],[-223.9,342.4],
            [-234.8,336.6],[-238.9,337.9],[-249.2,332.2],[-251.1,332.1],[-252.9,332.9],[-269.3,355.4]]],
        ['w118972468',4.2,[[-204.5,385.2],[-224.6,372.7],[-235.9,367.2],[-250.3,361.5],
            [-269.3,355.4],[-309.1,346.6],[-324.2,342.5],[-343.4,333.3]]],
    ].filter(([id])=>!ways?.some(w=>w.id===id)).map(([id,width,pts])=>({
        id,width,pts,surface:'asphalt',k:id==='w23623282'?'service':'residential',
        ...(id==='w118972468'?{lanes:'1',oneway:'yes'}:{}),
    }));
    const pt=(u,d)=>{const [x,,z]=front.at(u,0,d);return [x,z];};
    const pad=[pt(0,2.79),pt(front.w+2.7,2.79),pt(front.w+2.7,10.69),pt(0,10.69)];
    return {pt,roads,pad};
}

function racotaApron(s,front) {
    if(!s.painter)return;
    const {roads,pt}=racotaRoads(front,s.ways);
    const native=s.roads?.roads.some(r=>r.w.id==='w23623282') && roads.some(r=>r.id==='w23623282');
    const paint=(p,w)=>s.painter.line(p,w,'#615f5f','asphalt',{cap:'butt'});
    const pads=[pt(0,6.74),pt(front.w+2.7,6.74)];
    s.painter.line([pt(0,1.45),pt(front.w+3,1.45)],3.1,'#b4aea3','slab',{cap:'butt'});
    for(const {width,pts} of roads)s.painter.line(pts,width+2.06,'#a9a59c','slab');
    s.painter.line([pt(front.w+1.37,.2),[-258.8,341]],2.25,'#a9a59c','slab');
    if(!native){
        paint(pads,7.9);
        for(const {width,pts} of roads)paint(pts,width);
    }
    for(let i=0;i<=5;i++) {
        const u=.32+i*2.74;
        if(native)s.roads.marks.push({q:[pt(u-.05,3.36),pt(u-.05,8.12),pt(u+.05,8.12),pt(u+.05,3.36)],c:[199,191,171]});
        else s.painter.line([pt(u,3.36),pt(u,8.12)],.105,'#e5e0d6','asphalt',{cap:'butt'});
    }
    const yaw=Math.atan2(s.p[3][1]-s.p[2][1],s.p[2][0]-s.p[3][0]);
    for(const [i,kind,color] of [[0,'hatch',0x89939b],[1,'sedan',0x303642],[3,'small-suv',0x444b50]]){
        const [x,z]=pt(.32+(i+.5)*2.74,5.77);
        s.parked.push({x,z,yaw,kind,color});
    }
}

function racota(s) {
    const step=s.height/11;
    elevations(s,'flat','#978f86',(f,h,i)=>{
        const {w,row,box}=f;
        const entrance=i===1, end=i===2, side=i===0;
        const n=end?4:entrance||side?3:Math.floor(w/3.36);
        for(let k=0;k<11;k++){
            const y=step*k;
            const bays=Array.from({length:n},(_,j)=>{
                const door=entrance && !k && j===0;
                const vent=entrance && k && !j;
                return [(j+.5)*w/n,door?2.37:vent ? .46:1.91,door?'#6b4436':'#414f57',
                    vent?1:2,.16,y+(door ? .07:vent?1.22:.82)];
            });
            row(k?y:s.bottom,y+step,y+.77,y+step-.4,bays);
            if(!k)continue;
            if(end||side||entrance){
                const l=end ? .81:side ? .075:w/n+.14, r=end?w-1.15:entrance?w-.075:w-1.37;
                const coral=end?k%3===0:k%3===1;
                loggia(f,l,r,y,step,end ? .86:.67,coral?'#c57065':'#d8d8d4',true,k+i);
                if(end)for(const ratio of [.26,.5,.74]){
                    const x=l+ratio*(r-l);
                    box(x-.047,x+.047,y+.012,y+.97,.89,.14,'#e2e0da');
                }
                if((k+2*i)%4===1)condenser(f,r-1.05,y+.33,end ? .86:.67);
            }
        }
        box(entrance?w/n:0,w,s.bottom,.4,.022,.087,'#958678');
        box(0,w,h-.19,h+.018,-.027,.23,'#b3aba1');
        if(entrance) {
            box(.16,w/n+.41,2.43,2.64,.89,1.83,'#c8bfae');
            for(const x of [.39,w/n+.2])box(x-.035,x+.035,s.bottom,2.45,1.65,.07,'#7a776c');
            box(.17,w/n+.39,s.bottom,.07,.93,1.93,'#99958a');
        }
    });
    const top=wall(s,s.p[3],s.p[2]);
    racotaApron(s,top);
    top.box(4.55,10.48,s.height,s.height+2.17,-10.84,5.35,'#c7c2b9');
    top.box(4.39,10.64,s.height+2.17,s.height+2.38,-10.84,5.69,'#79746f');
    for(const x of [5.42,6.63,7.84])top.box(x,x+.68,s.height+.91,s.height+1.61,-8.14,.084,'#656361');
}

function racotaCourt(s) {
    const step=s.height/8;
    elevations(s,'flat','#8e8b82',(f,h,i)=>{
        const {w,box,row}=f;
        if(w<2.85){f.panel(0,w,s.bottom,h);return;}
        const court=i===8||i===10||i===12;
        const n=Math.max(1,Math.floor(w/3.34));
        for(let k=0;k<8;k++){
            const y=step*k,door=i===4 && !k;
            const gallery=court||i===4||i===1;
            row(k?y:s.bottom,y+step,y+.8,y+step-.41,Array.from({length:n},(_,j)=>
                [(j+.5)*w/n,Math.min(2.49,w/n*.71),door&&!j?'#504338':'#455057',2,.19,
                    y+((door&&!j || gallery&&k&&j===n-1) ? .08:.81)]));
            if(!k)continue;
            if(gallery){
                const gl=((i+5*k)%7)<2;
                const l=(i===12 ? .06:.18)*w,r=.96*w;
                loggia(f,l,r,y,step,.95,'#e3e0d6',gl,i+k);
                f.panel(l+.05,r-.05,y+.54,y+.95,'#81a8a2',.968);
                if((k+2*i)%5===3)condenser(f,l+.57,y+.18,.99);
            }
        }
        if(i===4)box(.17,w/n-.17,2.51,2.69,.72,1.56,'#c8bfae');
        box(0,w,s.bottom,.44,.024,.093,'#989284');
        box(0,w,h-.18,h,.025,.17,'#ebe4d3');
    });
}

function villa(s) {
    const {p,batch,bottom} = s;
    const h=s.solid(p,9);
    for (let i=0;i<4;i++) {
        const {w,panel,box,row,at} = wall(s,p[(i+1)%4],p[i]);
        const court=i===2;
        if (i%2) panel(0,w,bottom,h);
        else for (let j=0;j<3;j++) {
            const bays=[];
            for (const [k,x] of (court?[.11,.25,.39,.56,.72,.87]:[.13,.29,.46,.65,.83]).entries()) {
                if (court && k===0 && j===0) bays.push([x*w,1.52,'#272e32',2,.27,.08]);
                else if (court && k===0 && j===2) bays.push([x*w,.9,'shutter',1,.11,j*3+1.48]);
                else bays.push([x*w,1.93,court && !j?'shutter':['#3d4952','#525a62','#455868'][(k+j)%3]]);
            }
            row(j?j*3:bottom,3*j+3,3*j+.84,3*j+2.31,bays);
        }
        for (const y of [2.87,5.87,8.78]) box(0,w,y,y+.09,.04,.105);
        box(-.19,w+.19,8.88,h,.09,.20,'#f0eade');
        if (!court) continue;
        const door=w*.11;
        box(door-1.09,door+1.09,2.52,2.65,.69,1.43,'#6a6964');
        box(door-.92,door+.92,-.13,.08,.28,.62,'#847e72');
        for (const d of [-1,1]) batch.rod(at(door+d*.91,2.53,1.24),at(door+d*.91,2.03),.032,'#3f4340','concrete',5);
        // External service run above the shutters, stepping down on the right.
        const pipe=(a,b)=>batch.rod(at(...a,.058),at(...b,.058),.032,'#c2a157','concrete',6);
        pipe([w*.20,2.55],[w*.96,2.55]);pipe([w*.96,2.55],[w*.96,.32]);
        for (const [x,y] of [[.31,1.34],[.635,1.2],[.636,1.98],[.465,4.18],[.635,6.44]]) {
            const m=x*w;
            box(m-.40,m+.40,y,y+.56,.19,.39,'#bdbdb6');
            batch.rod(at(m-.075,y+.28,.386),at(m-.075,y+.28,.415),.223,'#494e50','concrete',12);
            for(let j=-2;j<=2;j++) box(m-.285,m+.13,y+.26+j*.069,y+.28+j*.069,.424,.024,'#9f9d92');
        }
    }
}

const interp = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
function plain(s,a,b,h,n=0,lo=s.bottom) {
    const {w,row,panel} = wall(s,a,b);
    if (!n || w<2.8) return panel(0,w,lo,h);
    const count = Math.max(1,Math.floor(w/3.25)), step=h/n;
    const bays = Array.from({length:count},(_,i)=>[(i+.5)*w/count,1.57]);
    for (let j=0;j<n;j++) row(j?step*j:lo,step*(j+1),step*(j+.29),step*(j+.78),bays);
}

function marasti(s) {
    const {p,solid,bottom,col} = s, cut=interp(p[0],p[1],.55);
    const h=solid([cut,...p.slice(1,7)],7,'hipped'), top=solid([p[0],cut,...p.slice(6)],9);
    // The recessed loggia bears on four narrow piers. The front parapet
    // screens the pitched roof while the terrace at the back rises above it.
    const {w,row,box,panel}=wall(s,p[4],p[3]);
    row(bottom,3.17,.86,2.57,[[w*.23,1.95],[w*.79,1.42,'#242929',2,.42,.05]]);
    row(3.17,6.16,3.68,5.77,[[w*.39,w*.61,'#423e35',4,.89]]);
    for(let i=1;i<4;i++) {
        const x=w*(.085+.61*i/4);
        box(x-.08,x+.08,3.68,5.77,-.41,.91,col);
    }
    panel(0,w,6.16,6.52);
    box(0,w,6.48,6.60,-.1,.44,'#c5b58e');
    for(const y of [5.86,6.22]) box(0,w,y,y+.044,.032,.079,'#bbaa87');
    for(const end of [wall(s,p[5],p[4]),wall(s,p[3],p[2])]) {
        if(h<6.52) end.panel(0,end.w,h,6.52);
        end.box(0,end.w,6.48,6.6,-.11,.41,'#c5b58e');
    }
    plain(s,cut,p[0],top,3);plain(s,p[0],p[9],top,3);
    for(let i=9;i>6;i--) plain(s,p[i],p[i-1],top,3);
    plain(s,p[6],cut,top,0,h-.01);
    for(let i=3;i>0;i--) plain(s,p[i],i===1?cut:p[i-1],h,2);
    plain(s,p[5],p[4],h,2);plain(s,p[6],p[5],h);

}

function sanatescu(s) {
    const {p,solid,bottom} = s, cut=interp(p[5],p[4],.30);
    // Short face to the street and a taller rear addition. The OSM
    // shoulder provides the only measured break between those sections.
    const h=solid([p[0],p[1],p[2],cut,p[5]],7,'hipped');
    const top=solid([p[2],p[3],p[4],cut],10,'hipped');
    const {w,row,box}=wall(s,p[5],p[0]);
    for(let j=0;j<2;j++) {
        const y=j*h/2;
        row(j?y:bottom,y+h/2,y+.69,y+h/2-.34,[[w*.18,2.27],[w*.5,1.63],[w*.81,2.22]]);
    }
    box(0,w,h-.12,h,.02,.16,'#6e625f');
    plain(s,p[0],p[1],h);plain(s,p[1],p[2],h);plain(s,cut,p[5],h);
    plain(s,p[2],p[3],top,3);plain(s,p[3],p[4],top,3);plain(s,p[4],cut,top,3);
    plain(s,cut,p[2],top,0,h-.05);
}

function uruguay(s) {
    const {p,solid,bottom}=s;
    const h=solid(p,9), {w,row,box}=wall(s,p[3],p[2]);
    const red='#b36b50';
    // Survey photo 28746. A solid brick projection at the ramp,
    // a continuous top setback and a darker recessed living-room bay.
    for (let j=0;j<3;j++) {
        const y=3*j;
        row(j?y:bottom,y+3,y+.74,y+2.25,[
            [w*.13,1.04,'#393634',1,.14,j?y+.74:.06],
            [w*.37,2.25,'#403b38',3],[w*.773,j===2?2.41:3.15,'#413e3e',3,j?.22:.63],
        ]);
        const trim=(l,r,lo,hi)=>box(l,r,y+lo,y+hi,.106,.236,red);
        if(j<2) {
            const x=w*.37;
            trim(x-2,x-1.16,0,3);trim(x+1.16,x+2,0,3);
            trim(x-1.16,x+1.16,0,.73);trim(x-1.16,x+1.16,2.28,3);
            trim(w*.13-.84,w*.13-.55,0,3);trim(w*.13+.55,w*.13+.84,0,3);
        }
        box(w*.55,w,y+.12,y+.19,.054,.13,'#d1c1b3');
    }
    box(w*.60,w*.95,3.64,3.71,.28,.61,'#55483f');
    for (const v of [3.93,4.10]) box(w*.61,w*.94,v,v+.034,.52,.04,'#3a3433');
    for (const u of [.61,.775,.94]) box(w*u-.02,w*u+.02,3.71,4.13,.52,.04,'#3a3433');
    for (const v of [2.88,5.92]) box(0,w,v,v+.036,.043,.104,'#aba295');
    for (let z=.15;z<5.97;z+=.102) {
        const y=z%3, x=w*.37;
        if(y<.7 || y>2.29) box(x-1.97,x+1.97,z,z+.012,.229,.025,'#9c5943');
        else for(const side of [-1,1]) box(x+side*1.57-.395,x+side*1.57+.395,z,z+.012,.229,.025,'#9c5943');
    }
    box(w*.055,w,8.83,9.05,-.025,.29,'#978374');
    for(let i=0;i<10;i++) {
        const x=w*(.10+i*.095);
        box(x,x+.027,9,9.51,-.51,.034,'#413d39');
    }
    for (const z of [9.28,9.5]) box(w*.10,w*.96,z,z+.026,-.51,.04,'#413d39');
    plain(s,p[2],p[1],h,3);plain(s,p[1],p[0],h,3);plain(s,p[0],p[3],h,3);
}

function eaves(f,h,overhang=.39) {
    const {w,box}=f;
    box(-overhang,w+overhang,h-.19,h-.054,(overhang-.08)*.5,overhang+.08,'#46392e');
    box(-overhang,w+overhang,h-.057,h+.028,overhang*.52,overhang+.04,'#704336');
    box(-overhang,w+overhang,h-.16,h-.04,overhang+.025,.09,'#504d47');
}

function alexandrina(s) {
    const {p,solid,bottom}=s, cut=interp(p[5],p[4],.40);
    // The notch separates the narrow tower from a single-storey side wing.
    const tile='#854b3c', top=solid([p[0],p[1],p[2],cut,p[5]],6,'hipped',tile);
    const h=solid([p[2],p[3],p[4],cut],3.95,'hipped',tile);
    const tower=wall(s,p[0],p[1]), {w,row,box}=tower;
    for(let j=0;j<2;j++){
        const y=top*j/2;
        row(j?y:bottom,y+top/2,y+.62,y+top/2-.32,j?[[w/2-.43,.58,'#423833',1],[w/2+.43,.58,'#423833',1]]:[[w/2,1.31,'#322e2d',1]]);
        box(w/2-1,w/2+1,y+.44,y+.55,.05,.24,'#e0c194');
    }
    for(const f of [tower,wall(s,p[1],p[2]),wall(s,p[5],p[0]),wall(s,cut,p[5]),wall(s,p[2],cut)]) eaves(f,top);
    box(.17,.78,top-.9,top-.43,.14,.3,'#a49e8f');
    s.batch.rod(tower.at(.46,top-.66,.29),tower.at(.46,top-.66,.32),.18,'#48433b','concrete',12);
    for(const x of [.12,w-.09]) box(x-.045,x+.045,.05,top-.12,.072,.112,'#58514b');
    box(w/2-.84,w/2+.84,top/2+.34,top/2+.55,.21,.38,'#76543b');
    for(let i=0;i<8;i++) box(w/2-.79+i*.21,w/2-.58+i*.21,top/2+.54,top/2+.71+.033*(i%3),.2,.25,
        i%2?'#495632':'#5e6a38');
    const side=wall(s,p[2],p[3]);
    side.row(bottom,h,.6,h-.36,[[1,1.24,'#393331',1,.28,.06],[side.w*.65,2.16]]);
    for(const f of [side,wall(s,p[3],p[4]),wall(s,p[4],cut)]) eaves(f,h);
    side.box(.08,2.00,h-.34,h-.2,.42,.96,'#51463e');
    side.box(.21,1.76,.08,h-.42,-.164,.06,'#563823');
    for (let i=0;i<2;i++) side.box(.34,1.64,.27+i*.99,.98+i*.99,-.106,.09,'#64452e');
    side.box(1.46,1.56,1.11,1.15,-.04,.1,'#c5ae79');
    const dormer=side.w*.59;
    side.box(dormer-.47,dormer+.47,h-.015,h+.53,-.66,.88,'#744937');
    side.panel(dormer-.33,dormer+.33,h+.07,h+.40,'#332b23',-.20);
    for(const dir of [-1,1]) {
        const top=side.at(dormer,h+.81,-.048), low=side.at(dormer+dir*.68,h+.41,-.048);
        const ridge=side.at(dormer,h+.81,-1.64), eave=side.at(dormer+dir*.68,h+.41,-1.64);
        s.batch.quad(...(dir>0?[top,low,eave,ridge]:[low,top,ridge,eave]),tile);
        const foot=side.at(dormer,h+.41,-.048);
        s.batch.quad(...(dir>0?[foot,low,top,top]:[low,foot,top,top]),'#643b2e');
        s.batch.rod(top,low,.057,'#61352c','concrete',5);
    }
    plain(s,p[1],p[2],top);plain(s,p[5],p[0],top,2);
    plain(s,cut,p[5],top,2);plain(s,p[2],cut,top,0,h-.01);
    plain(s,p[3],p[4],h,1);plain(s,p[4],cut,h,1);
}

function ruin(s) {
    const {p,batch,col,bottom,height:h}=s;
    const {w,box,at}=wall(s,p[0],p[4]);
    // OSM abandoned, one level. There is open sky above the wall and
    // daylight in the arch. A low site barrier closes the street edge.
    s.sections.push({ring:p,h});
    for(let i=0;i<4;i++){
        const f=wall(s,p[i+1],p[i]);
        f.box(0,f.w,bottom,i===2?h*.87:h,-.13,.26,col);
    }
    const mid=w*.58, r=.82, spring=2.01;
    box(0,mid-r,bottom,h,-.14,.28,col);
    box(mid+r,w*.78,bottom,h,-.14,.28,'#b9ad85');
    box(w*.78,w*.94,3.18,h,-.14,.28,'#817e70');
    box(w*.94,w,bottom,h,-.14,.28,col);
    for(let i=0;i<12;i++){
        const point=j=>[mid-r*Math.cos(j*Math.PI/12),spring+r*Math.sin(j*Math.PI/12)];
        const [a,ya]=point(i),[b,yb]=point(i+1);
        batch.quad(at(a,ya),at(b,yb),at(b,h),at(a,h),'#b9ad85');
        batch.quad(at(a,h,-.28),at(b,h,-.28),at(b,yb,-.28),at(a,ya,-.28),col);
        batch.quad(at(a,ya),at(a,ya,-.28),at(b,yb,-.28),at(b,yb),'#746e62');
    }
    batch.quad(at(mid-r,h),at(mid+r,h),at(mid+r,h,-.28),at(mid-r,h,-.28),col);
    box(0,w,bottom,1.51,.09,.11,'#888886');
}

// Two addresses per source. The solid break is approximate. The individual
// survey pins and frontages determine which slopes and colours belong together.
function sharedSanatescu(s) {
    const {p,solid,bottom}=s, cut=interp(p[0],p[1],.69);
    const a={...s,col:'#aa9078'}, b={...s,col:'#c8c7c1'};
    const lower=solid([p[0],cut,p[6],p[7],p[10],p[11]],6,'hipped','#795950');
    const annex=solid(p.slice(7,11),4,'hipped');
    const upper=solid([cut,...p.slice(1,7)],9,'hipped');
    // 54. End portico on the right, timber windows and light stone string courses.
    const front=wall(a,cut,p[0]), w=front.w;
    front.row(bottom,lower,1.17,3.04,[[.24*w,2.35],[.65*w,2.38],[w-.99,1.04,'#563826',1,.26,.08]]);
    front.box(0,w-1.54,.64,.74,.036,.12,'#dfc9b5');
    front.box(0,w,lower-.17,lower,.04,.19,'#675045');
    front.box(w-2.1,w,3.16,3.4,.47,1.05,'#796556');
    for(const x of [w-1.98,w-.12]) front.box(x-.09,x+.09,.03,3.16,.83,.18,'#c4aa92');
    plain(a,p[0],p[11],lower,1);plain(a,p[11],p[10],lower);
    plain(a,p[10],p[7],lower,0,annex-.01);plain(a,p[7],p[6],lower);
    for(let i=7;i<10;i++) plain(a,p[i+1],p[i],annex,1);
    // 56. The recessed left wall and outer stair glazing rise above no. 54.
    plain(b,p[1],cut,upper,2);plain(b,p[2],p[1],upper);
    const left=wall(b,p[3],p[2]);
    left.row(bottom,upper,.58,upper-.65,[[1.1,.76,'#515454',1],[left.w*.65,3.1,'#6c777b',3]]);
    left.box(2.05,left.w,upper*.48,upper*.48+.19,.09,.24,'#b0afa6');
    for(let i=3;i<6;i++) plain(b,p[i+1],p[i],upper,2);
    plain(b,cut,p[6],upper,0,lower-.01);
}

function sontu(s) {
    const {p,solid,bottom}=s, h=solid(p,12,'hipped'), mid=interp(p[9],p[0],.55);
    // The small stair notch separates the warm north half (7) from the
    // pale south frontage (5). Retain one contiguous pitched roof.
    const north={...s,col:'#e3d4b5'},south={...s,col:'#dcdcd6'};
    const right=wall(north,p[3],p[1]), left=wall(south,p[8],p[7]);
    for (let j=0;j<3;j++) {
        const base=h*j/3, top=h*(j+1)/3;
        for(const f of [left,right]) f.row(j?base:bottom,top,base+.86,top-.57,[[f.w*.28,1.48],[f.w*.72,1.54]]);
    }
    eaves(left,h,.52);eaves(right,h,.52);
    for(let i=0;i<3;i++) {
        const y=i*h/3;
        const stair=wall(s,p[6],p[4]);
        stair.panel(.9,1.61,y+.23,y+h/3-.32,'#494b51',.039,'glass');
        stair.box(.7,.78,y,y+h/3,.06,.13,'#cec3b7');
    }
    for(const f of [left,right]) {
        f.box(.12,.22,.05,h-.17,.07,.136,'#766b5e');
        f.box(0,f.w,.12,.44,.04,.093,'#b3a797');
        f.box(0,f.w,h-.38,h-.34,.064,.13,'#bdb0a1');
    }
    right.box(.8,3.4,3.23,3.42,.44,.93,'#a77c74');
    right.box(.8,3.4,3.42,4.05,.86,.11,'#c39888');
    for (const x of [.8,3.29]) right.box(x,x+.11,3.42,4.05,.38,.85,'#c39888');
    plain(north,p[1],p[0],h,2);plain(north,p[0],mid,h,2);
    plain(south,mid,p[9],h,3);plain(south,p[9],p[8],h,3);
    for(let i=3;i<7;i++) plain(i<5?north:south,p[i+1],p[i],h);
}

function brickHouse(s) {
    // Keep the two OSM levels. Treat the doors below as an exposed base.
    const {p,bottom,height:h,col}=s;
    s.solid(p,h);
    const {w,panel,row,box}=wall(s,p[1],p[0]);
    const base=1.71, frame='#bdc0be';
    row(bottom,base,.06,1.58,[[w*.22,3.06,'#4b3d36',3],[w*.48,3.06,'#4b3d36',3]],'#908880');
    for (let j=0;j<2;j++) {
        const y=base+j*(h-base)/2;
        row(y,y+(h-base)/2,y+.64,y+1.88,[[w*.19,1.86,'#423d38'],[w*.45,3.73,'#4d4543',4]]);
        for(const [a,b] of [[0,.126],[.254,.321],[.578,.652]]) box(w*a,w*b,y,y+(h-base)/2,.045,.125,frame);
    }
    box(0,w*.652,h-.42,h,.05,.14,frame);
    box(0,w*.652,base+(h-base)/2-.11,base+(h-base)/2+.10,.064,.16,'#e2ddcf');
    box(0,w*.652,base-.21,base,.05,.14,frame);
    // Narrow horizontal courses on the end panel visible from Sănătescu.
    for(let y=base+.08;y<h-.02;y+=.105) panel(w*.653,w,y,y+.014,'#aa896e',.035);
    box(0,w,h-.16,h,.099,.224,col);
    plain(s,p[0],p[3],h);plain(s,p[3],p[2],h,2);plain(s,p[2],p[1],h,2);
}
