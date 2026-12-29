// Muzeul Național al Satului. Reuse the full OSM outline for each
// building, including its skew. Dimensions above the ground are estimates
// from the museum descriptions and ground views in research/arc-village.md.
import { Color, DataTexture, LinearMipmapLinearFilter, LinearFilter, MeshStandardMaterial, RepeatWrapping } from '../../../vendor/three.module.min.js';
import { GeoBatch, polyArea } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

// Signed area guards the orientation of the eaves and the photographed side.
// Columns: original type, area, front edge, wall, ridge, cover, exterior.
const sites = {
    w1480204939:['yes',-285.095,0,3.97,7.43,'shake','school'],
    w537327575:['yes',76.045,0,6.13,9.34,'tile','canton'],
    w537327580:['yes',105.45,2,2.74,7.22,'shake','poienile'],
    w277782527:['yes',-25.565,0,2.8,4.96,'gable','range'],
    w525462864:['yes',124.33,3,2.97,6.81,'gable','lodge'],
    w277782394:['house',49.735,3,2.39,5.84,'shake','workshop'],
    w277782425:['house',-18.66,2,2.05,4.61,'shake','granary'],
    w277782507:['yes',-29.18,1,2.18,3.58,'tile','kitchen'],
    w277782447:['house',52.225,3,2.55,6.65,'thatch','cottage'],
    w277782431:['house',-86.74,3,2.35,6.48,'shake','stable'],
    w277782479:['house',-12.4,1,1.81,3.23,'shake','shed'],
    w277782487:['shed',141.785,1,2.80,7.92,'shake','barn'],
    w277782449:['house',98.64,1,2.95,7.85,'shake','ieud'],
    w277782472:['house',-89.37,3,2.77,7.35,'shake','bancu'],
    w277782528:['house',194.45,1,3.08,6.83,'shake','sant'],
    w277782564:['yes',-64.92,1,3.10,7.20,'thatch','serel'],
    w277782579:['yes',-121.08,3,2.95,5.10,'sheet','afumati'],
    w277782588:['house',152.125,3,3.35,6.45,'shake','soveja'],
};

const mix = (a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const gap = (a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const tone = (c,f)=>new Color(c).multiplyScalar(f);
const up = ([x,z],y)=>[x,y,z];

// One repeatable grain shared by both groups. The UV axis follows the
// timber length on walls and the fall line on a shingled or thatched roof.
// Only the grain is synthetic. Survey colours remain in the vertex buffer.
function fibreMaterials() {
    const n=256, pixels=new Uint8Array(n*n*4);
    let seed=179;
    const random=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296);
    for(let i=0;i<n;i++) {
        let line=(random()-.5)*62;
        for(let j=0;j<n;j++) {
            if(j%32===0) line=(random()-.5)*62;
            const off=(i+n*j)*4;
            const grain=197+line+55*(random()-.5)+14*Math.cos(i*6+j*.1);
            pixels.fill(Math.min(255,grain),off,off+3);
            pixels[off+3]=255;
        }
    }
    const materials={};
    for(const key of ['wood','roofs','shingles']) {
        const data=key==='shingles'?pixels.slice():pixels;
        if(key==='shingles') {
            // Rows of shakes run down the sloping faces. A fine shadow on
            // each joint filters away cleanly in the mip chain at distance.
            for(let j=0;j<n;j++) for(let i=0;i<n;i+=16) {
                const off=(i+n*j)*4;
                data.fill(84,off,off+3);
            }
        }
        const map=new DataTexture(data,n,n);
        map.wrapS=map.wrapT=RepeatWrapping;
        map.magFilter=LinearFilter;
        map.minFilter=LinearMipmapLinearFilter;
        map.generateMipmaps=true;
        map.needsUpdate=true;
        const m=new MeshStandardMaterial({map,vertexColors:true,roughness:.9,color:new Color().setScalar(1.29)});
        m.name=key==='wood'?'spot-wood':'roofs';
        materials[key]=m;
    }
    return materials;
}

function roof(batch,ring,base,top,cover,lip,wallColour) {
    // Start with the long eave. Opposing hips end at the same ridge
    // point on square buildings, retaining a single continuous cap.
    const [a,b,c,d]=ring, len=gap(a,b), width=gap(a,d);
    const plane = (u,v)=>mix(mix(a,b,u),mix(d,c,u),v);
    const U=lip/len, V=lip/width;
    const corners=[plane(-U,-V),plane(1+U,-V),plane(1+U,1+V),plane(-U,1+V)];
    const gable=cover==='gable', t=gable?0:Math.min(.49,.47*width/len);
    const left=up(plane(t,.5),top), right=up(plane(1-t,.5),top);
    const hips=[left,right,right,left], straw=cover==='thatch', metal=cover==='sheet';
    const tile=cover==='tile'||gable;
    const colour=tile?'#99604c':straw?'#594536':metal?'#676969':'#726b63';
    const thick=straw ? .29:.12, n=metal?1:Math.ceil((top-base)/(straw ? .18:.30));
    if(gable) for(const i of [1,3]) {
        const j=(i+1)%4;
        // Close the end up to the actual roof plane including the lip.
        // The short ridge of a hip must not leave a daylight gap here.
        const a=up(corners[i],base+thick), b=up(corners[j],base+thick);
        // End closures follow the wall. Continue the bargeboards through
        // the overhang instead of letting a hip slope over the whole end.
        hips[i]=hips[j]=up(plane(i===1?1+U:-U,.5),top);
        batch.quad(a,b,hips[i],hips[i],wallColour);
    }
    // One underside and a dark fascia, even at an oblique upward view.
    batch.quad(...corners.slice().reverse().map(p=>up(p,base)), '#44382c');
    for(let i=0;i<4;i++) {
        const j=(i+1)%4, lo=up(corners[i],base+thick), hi=up(corners[j],base+thick);
        batch.quad(up(corners[i],base),up(corners[j],base),hi,lo,tone(colour,.70));
        if (gable && i%2) {
            for(const point of [lo,hi]) batch.rod(point,hips[i],.078,'#644337','concrete',5);
            continue;
        }
        const span=gap(corners[i],corners[j]);
        const u=([x,,z])=>((hi[0]-lo[0])*(x-lo[0])+(hi[2]-lo[2])*(z-lo[2]))/span;
        const L=k=>mix(lo,hips[i],k/n), R=k=>mix(hi,hips[j],k/n);
        for (let k=0;k<n;k++) {
            const v=(k*7+i*9)%13, shade=straw ? .87+.014*v:.86+.023*v;
            const l=L(k), r=R(k), ll=L(k+1), rr=R(k+1);
            // Face the sky, including the very last triangle of a hip.
            const inset=metal?0:straw ? .022:.08;
            const e=mix(l,ll,inset), f=mix(r,rr,inset);
            if (!metal) batch.quad(l,r,f,e,tone(colour,straw ? .71:.47),'roofs');
            const unit=straw?1.63:tile?3.2:2.56, y=k*.17;
            const across=p=>u(p)/unit+(k%2)/32;
            const uv=[across(e),y,across(f),y,across(rr),y+.17,across(ll),y+.17];
            batch.quad(e,f,rr,ll,tone(colour,shade),metal||straw?'roofs':'shingles',uv);
        }
        if(metal && i%2===0) {
            // Folded seams divide a long metal sheet into vertical strips.
            const count=Math.max(1,Math.ceil((len-width)/.65));
            for(let k=0;k<=count;k++) {
                const p=mix(lo,hi,(U+t+(1-2*t)*k/count)/(1+2*U));
                batch.rod(p,mix(hips[i],hips[j],k/count),.022,'#92918c','concrete',4);
            }
        }
    }
}

function elevation(batch,a,b,base) {
    const w=gap(a,b), dx=(b[0]-a[0])/w, dz=(b[1]-a[1])/w;
    const at=(x,y,d)=>[a[0]+dx*x-dz*d,base+y,a[1]+dz*x+dx*d];
    const face=(l,r,y,t,d,c)=>batch.quad(at(l,y,d),at(r,y,d),at(r,t,d),at(l,t,d),c);
    const box=(x,y,d,width,h,depth,c)=>batch.box(...at(x,y,d),width,h,depth,c,'concrete',Math.atan2(-dz,dx));
    const beam=(x,y,u,v,d,r,c)=>batch.rod(at(x,y,d),at(u,v,d),r,c,'concrete',4);
    function wood(l,r,y,t,d,c,vertical=false) {
        const u=(r-l)/2.5, v=(t-y)/2.5;
        const uv=vertical?[0,0,u,0,u,v,0,v]:[0,0,0,u,v,u,v,0];
        batch.quad(at(l,y,d),at(r,y,d),at(r,t,d),at(l,t,d),c,'wood',uv);
    }
    return {w,at,face,box,beam,wood};
}

const timber='#583827';
function windowFrame(f,x,y,w,h,frame,shutters=false) {
    f.box(x,y-.07,.071,w+.17,h+.15,.16,frame);
    f.face(x-w/2,x+w/2,y,y+h,.16,'#242e35');
    f.face(x-.025,x+.025,y,y+h,.173,frame);
    f.face(x-w/2,x+w/2,y+h*.54,y+h*.54+.044,.18,frame);
    f.box(x,y-.13,.11,w+.28,.075,.27,frame);
    if(shutters) for(const d of [-1,1]) f.box(x+d*(w*.71+.09),y-.04,.09,w*.4,h+.06,.11,timber);
}

function porch(f,h,n,d,rail,wood) {
    const spacing=(f.w-.26)/(n-1);
    f.box(f.w/2,.16,d/2,f.w,.19,d+.07,'#8e7761');
    f.box(f.w/2,h-.20,d,f.w,.20,.20,wood);
    for(let i=0;i<n;i++) {
        const x=.13+spacing*i;
        f.box(x,.31,d,.14,h-.5,.14,wood);
        for (const dir of [-1,1]) if(i+dir>=0 && i+dir<n)
            f.beam(x,h-.69,x+dir*.54,h-.17,d,.07,wood);
        if(rail && i<n-1 && i!==Math.floor((n-1)/2)) {
            f.box(x+spacing/2,1.02,d,spacing,.11,.12,wood);
            if(rail==='ieud') {
                for(let j=1;j<13;j++) f.box(x+spacing*j/13,.35,d,.105,.67,.06,wood);
            } else f.box(x+spacing/2,.35,d,spacing,.67,.06,rail==='afumati'?'#c7a159':wood);
        }
    }
}

function woodenDoors(f,x,y,w,h,n=1) {
    const boards=Math.ceil(w/.165);
    f.box(x,y,.08,w+.15,h+.09,.18,'#422e1d');
    for(let i=0;i<boards;i++) {
        const start=x-w*.5+i*w/boards;
        f.wood(start,start+w/boards-.012,y,y+h,.184,tone('#67432c',.78+.07*((i*5)%8)),true);
    }
    for(let i=0;i<n;i++) {
        const centre=x+((i+.5)/n-.5)*w;
        for(const z of [.16,.81]) f.box(centre,y+h*z,.211,w/n-.07,.105,.066,'#533621');
    }
}

// Cantonul de drum. The long northeast side has a single arched bay.
// Model the stair within the survey ring. The passage and
// top floor are scenery, as is the rest of this end of the museum.
function roadHouse(batch,ring,r,colour,h) {
    const walls=ring.map((p,i)=>elevation(batch,p,ring[(i+1)%4],r.datum));
    const [front,end,back,left]=walls, {at,box,face,w}=front;
    const floor=3.04, depth=1.86, z=-depth, stone='#958f84';
    for(const f of [left,end,back]) {
        const cut=f===left?f.w-depth:f.w;
        f.face(0,f.w,r.bottom-r.datum,.32,0,stone);
        f.face(f===end?depth:0,f.w,.32,floor,0,colour);
        f.face(f===end?depth:0,cut,floor,h,0,colour);
    }
    for(const f of [end,left]) {
        windowFrame(f,f.w/2,.61,.84,1.87,timber);
        windowFrame(f,f.w/2,3.82,.84,1.81,timber);
    }
    windowFrame(left,left.w-.91,.63,.81,1.83,timber);
    // The original polygon is slightly skewed. Join the back of the
    // veranda to the actual return points to avoid vertical slivers.
    const inset=mix(ring[0],ring[3],depth/left.w), far=mix(ring[1],ring[2],depth/end.w);
    const inner=elevation(batch,inset,far,r.datum);
    inner.face(0,inner.w,floor,h,0,colour);
    woodenDoors(inner,inner.w*.25,floor,1.03,2.12);
    woodenDoors(inner,inner.w*.68,floor,1.02,2.15);
    const low=.76, high=w*.55, spring=2.69;
    face(0,low,r.bottom-r.datum,floor,0,colour);
    face(high,w,r.bottom-r.datum,floor,z,colour);
    face(low,high,r.bottom-r.datum,floor,z,colour);
    box((low+high)/2,r.bottom-r.datum,z/2,high-low,.15-(r.bottom-r.datum),depth,stone);
    const edge=theta=>[low+(high-low)*Math.sin(theta),.15+(spring-.15)*Math.cos(theta)];
    for(let i=0;i<18;i++) {
        const [a,y]=edge(Math.PI*i/36), [b,t]=edge(Math.PI*(i+1)/36);
        batch.quad(at(a,y,0),at(b,t,0),at(b,floor,0),at(a,floor,0),colour);
        batch.quad(at(a,y,0),at(a,y,z),at(b,t,z),at(b,t,0),'#ada69b');
    }
    batch.quad(at(low,.15,0),at(low,.15,z),at(low,spring,z),at(low,spring,0),colour);
    box(2.25,.16,z+.07,1.18,2.14,.17,'#433222');
    box(2.25,.19,z+.18,.97,1.95,.08,'#695140');
    box(high/2,floor-.14,z/2,high,.16,depth+.13,'#a39c8e');
    box(high/2,floor,-.12,high,.86,.27,colour);
    box(high/2,floor+.86,-.12,high+.07,.068,.31,'#716155');
    box(.14,floor,z/2,.28,.86,depth,colour);
    for(const x of [.34,high-.28,w-.43]) for(const dx of [-.13,.13]) {
        const b=x+dx;
        box(b,floor,-.10,.125,h-floor,.14,timber);
        front.beam(b,h-.7,b+(x>w*.62?-.56:.56),h-.1,-.10,.068,timber);
    }
    // The right post pair lands on the side of the stair. The upper
    // platform overhangs the flight and needs its own support.
    box(w-.43,floor-.17,-.13,.85,.18,.51,timber);
    for(const x of [w-.56,w-.30]) box(x,.06,-.10,.125,floor-.23,.14,timber);
    box(w/2,h-.17,-.10,w,.17,.21,timber);
    for(let i=0;i<19;i++) box((i+.5)*w/19,h-.095,z/2,.079,.095,depth+.91,timber);
    const a=high, b=w, y0=.89, y1=floor+.88;
    // A low solid parapet slopes down in front of the enclosed treads.
    batch.quad(at(a,r.bottom-r.datum,0),at(b,r.bottom-r.datum,0),at(b,y0,0),at(a,y1,0),colour);
    front.beam(a,y1,b,y0,0,.089,stone);
    for(let i=0;i<15;i++) {
        const step=(b-a)/15, t=floor*(1-i/15);
        box(a+step*(i+.5),0,z*.5,step,t,depth-.06,'#aba299');
        box(a+step*(i+.5),t-.06,z*.5,step+.015,.066,depth-.04,stone);
    }
}

// The central projection in the school outline is open in the 2023
// photograph. The wall continues across its back, behind the timber truss.
function school(batch,p,r,colour,h,peak) {
    const base=r.datum, wood='#533e31', frame='#667267';
    const ring=[p[0],p[1],p[2],p[7]];
    roof(batch,ring,base+h,base+peak,'shake',.55,colour);
    for(let i=0;i<p.length;i++) {
        if(i>=3 && i<=5) continue;
        const f=elevation(batch,p[i],p[(i+1)%8],base);
        f.face(0,f.w,r.bottom-base,.36,0,'#918c7e');
        f.face(0,f.w,.36,h,0,colour);
        if(i===2 || i===6) {
            const x0=i===2?f.w-8.92:.84;
            for(let j=0;j<3;j++) {
                const x=x0+j*2.68+1.25;
                windowFrame(f,x,1.18,2.12,2.21,frame);
                for(const u of [-.51,.51]) f.face(x+u-.031,x+u+.031,1.18,3.39,.198,frame);
                for(const y of [1.68,2.91]) f.face(x-1.06,x+1.06,y,y+.047,.21,frame);
            }
        }
    }
    const entry=elevation(batch,p[3],p[6],base);
    entry.face(0,entry.w,r.bottom-base,h,0,colour);
    woodenDoors(entry,entry.w*.5,.31,1.50,2.89,2);
    for(const x of [.53,entry.w-.53]) windowFrame(entry,x,1.11,.56,2.17,frame);
    batch.prism(p.slice(3,7),r.bottom,base+.31,'#8a8477');
    const f=elevation(batch,p[4],p[5],base), {w,box,at,beam}=f;
    const ridge=h+1.98;
    for(const s of [0,1]) {
        const x=s?w-.13:.13;
        box(x,.29,-.12,.18,h-.29,.19,wood);
        beam(x,h-.94,x+(s?-1:1)*.92,h-.11,-.12,.07,wood);
        const a=at(s?w+.46:-.46,h-.23,.42), b=at(w*.5,ridge,.42);
        const c=at(w*.5,ridge,-6.4), d=at(s?w+.46:-.46,h-.23,-6.4);
        batch.quad(...(s?[b,a,d,c]:[a,b,c,d]),'#655952','shingles');
        batch.quad(...(s?[c,d,a,b]:[d,c,b,a]),'#4a3627');
        batch.rod(a,b,.099,wood,'concrete',6);
    }
    box(w/2,h-.27,-.11,w+.25,.19,.22,wood);
    for(let j=0;j<24;j++) {
        const x=w*j/24;
        const height=u=>ridge-Math.abs(u-w/2)*(ridge-h+.23)/(w*.5+.46);
        const b=x+w/24;
        batch.quad(at(x,h-.13,.017),at(b,h-.13,.017),at(b,height(b),.017),at(x,height(x),.017),
            tone(wood,1+.086*(j*5%6)),'wood');
    }
}

function facade(batch,a,b,record,colour,wall,style,side) {
    const f=elevation(batch,a,b,record.datum), {w,face,box}=f;
    const logs=['poienile','barn','shed','stable','workshop','ieud','sant'].includes(style), blue=style==='cottage';
    const plinth=style==='serel' ? .79:blue ? .34:.29;
    face(0,w,record.bottom-record.datum,plinth,0,blue?'#bf9a71':'#8b8379');
    if(logs) {
        const n=Math.ceil((wall-plinth)/.18), step=(wall-plinth)/n;
        for(let i=0;i<n;i++) {
            const y=plinth+step*i;
            face(0,w,y,y+.018,0,tone(colour,.51));
            f.wood(0,w,y+.018,y+step,0,tone(colour,.85+.04*((i*5+side*3)%9)));
        }
    } else if(style==='granary' || style==='kitchen') {
        const boards=Math.ceil(w/.19);
        const wood=style==='granary'?colour:timber;
        const [l,r]=style==='granary'?[0,w]:[[w*.49,w],[0,w],[0,w*.51],[0,0]][side];
        face(0,w,plinth,wall,0,style==='granary'?'#302520':colour);
        if(r>l) {
            face(l,r,plinth,wall,.016,'#312116');
            const count=Math.max(1,Math.round(boards*(r-l)/w));
            for(let i=0;i<count;i++) f.wood(l+(r-l)*i/count,l+(r-l)*(i+1)/count-.01,plinth,wall,.039,
                tone(wood,.84+.055*((i*17)%7)),true);
        }
    } else face(0,w,plinth,wall,0,colour);
    if(blue) face(0,w,plinth,.63,.018,'#b68a48');
    if(style==='shed' || style==='range') return;
    if(style==='lodge') {
        if(side===0) woodenDoors(f,w*.53,.11,2.41,2.51,2);
        return;
    }
    if(style==='poienile') {
        if(side===0) {
            windowFrame(f,w*.32,.97,.89,1.04,'#917255');
            woodenDoors(f,w*.73,.24,1.02,2.12);
        }
        return;
    }
    if(style==='stable') {
        if(side===0) {
            woodenDoors(f,w*.51,.18,2.35,1.98,2);
            windowFrame(f,w*.23,1.24,.4,.34,timber);
        }
        return;
    }
    if(style==='workshop') {
        if(side===0) {
            face(w*.12,w*.56,plinth,wall-.13,.03,'#dedacf');
            windowFrame(f,w*.33,.93,.51,.76,timber);
            woodenDoors(f,w*.68,plinth,1,1.8);
        }
        return;
    }
    if(style==='kitchen') {
        if(side===0) {
            windowFrame(f,w*.125,1.03,.43,.49,timber);
            woodenDoors(f,w*.345,plinth-.09,.81,1.78);
        }
        return;
    }
    if(style==='barn' || style==='granary') {
        if(side===0) {
            if(style==='barn') woodenDoors(f,w*.5,.15,3.8,2.43,2);
            else {
                woodenDoors(f,w*.5,plinth,.91,1.43);
                face(w*.47,w*.53,1.86,1.975,.06,'#2c221c');
            }
        }
        return;
    }
    const frame=blue?'#304a89':style==='afumati'?'#813d28':timber;
    if(side!==0) {
        if(blue && side===3) windowFrame(f,w*.43,1.04,.42,.65,frame);
        if(style==='bancu' && side===2) windowFrame(f,w*.62,1.16,.42,.53,timber);
        if(style==='ieud' && side!==2) porch(f,wall,4,.61,'ieud',frame);
        return;
    }
    if(style==='afumati') {
        // This elevation runs from the open porch to the enclosed end.
        for(const u of [.14,.33,.48]) windowFrame(f,w*u,.96,1.22,1.31,frame);
        for(const u of [.235,.615]) woodenDoors(f,w*u,plinth-.11,1.04,2.11);
        const end=w*.56;
        const part={...f,w:end};
        porch(part,wall,6,.78,'afumati',frame);
        for(const u of [.82,.92]) windowFrame(f,w*u,1.42,.31,.42,timber);
        return;
    }
    const x=blue?w*.67:w*.5;
    box(x,plinth-.13,.064,.98,1.98,.145,frame);
    for(let i=0;i<6;i++) face(x-.425+i*.145,x-.299+i*.145,plinth-.02,plinth+1.73,.15,tone(timber,1.15+.09*(i%3)));
    box(x+.31,plinth+.84,.19,.14,.05,.08,'#c1a272');
    if(blue) {
        for(const u of [.16,.37]) windowFrame(f,w*u,1.04,.51,.60,frame);
        return;
    }
    if(style==='serel') {
        windowFrame(f,w*.24,1.46,.65,.76,frame);
        porch(f,wall,4,.76,false,timber);
        return;
    }
    const paired=w>12;
    for(const u of paired?[.127,.293,.707,.873]:[.22,.78])
        windowFrame(f,w*u,1.03,.87,1.09,frame,style==='soveja');
    if(style==='soveja') {
        porch(f,wall,7,.78,'soveja',timber);
        for(let i=0;i<6;i++) {
            const pitch=(w-.26)/6, l=.13+pitch*i;
            for(let j=0;j<5;j++) {
                const p=l+pitch*j/5, q=p+pitch/5, mid=(p+q)/2;
                for(const u of [p,q]) f.beam(u,wall-.20,mid,wall-.54,.79,.032,'#886349');
            }
        }
    } else if(style==='ieud' || style==='sant')
        porch(f,wall,style==='ieud'?6:8,.78,style,frame);
}

export function prepareVillage(ctx) {
    const matches=ctx.data.buildings.filter(b=>{
        const s=sites[b.id];
        return s && !ctx.skipBuildings.has(b.id) && b.k===s[0] && b.poly.length===(s[6]==='school'?8:4) &&
            Math.abs(polyArea(b.poly)-s[1])<.001 && !b.holes?.length && !b.part && !b.hasParts &&
            b.h==null && b.lv==null && b.minH==null && b.minLv==null && b.roofH==null &&
            !b.roofTags && !b.rc && !b.roof && !b.c && !b.mat && !b.shop && !b.amenity && spotWallColour(b);
    });
    for (const b of matches) { ctx.skipBuildings.add(b.id); ctx.exclude.push(b.poly); }
    return () => {
        const clusters=new Map();
        for(const b of matches) {
            const [,area,edge,h,ridge,cover,style]=sites[b.id];
            const r=sourceRecord(b,0,ctx.ground), direction=area>0?-1:1;
            const ring=Array.from({length:4},(_,i)=>b.poly[(edge+(area>0?1:0)+4+i*direction)%4]);
            const key=ring[0][1]<-430?'north':'south';
            if(!clusters.has(key)) clusters.set(key,{batch:new GeoBatch(),ids:[]});
            const {batch,ids}=clusters.get(key);
            ids.push(b.id);
            const wall=spotWallColour(b);
            if(style==='school') school(batch,b.poly,r,wall,h,ridge);
            else {
                if(style==='canton') roadHouse(batch,ring,r,wall,h);
                else for(let i=0;i<4;i++) facade(batch,ring[i],ring[(i+1)%4],r,wall,h,style,i);
                const roofRing=cover==='gable' || gap(ring[0],ring[1])>=gap(ring[1],ring[2])?ring:ring.slice(1).concat([ring[0]]);
                roof(batch,roofRing,r.datum+h,r.datum+ridge,cover,
                    ['soveja','ieud','sant','afumati','serel'].includes(style)?1.03:.52,wall);
            }
            ctx.poly(b.poly,{source:b.id,sources:[b.id],holes:[],y0:r.bottom-30,y1:r.datum+ridge});
        }
        if(!clusters.size) return;
        const matOverrides=fibreMaterials();
        for (const [key,{batch,ids}] of clusters) {
            const group=batch.build('village-'+key,{matOverrides});
            group.userData.sourceIds=ids;
            ctx.add(group);
        }
    };
}
