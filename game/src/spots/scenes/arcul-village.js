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
    w525462864:['yes',124.33,2,2.97,6.81,'gable','lodge'],
    w537327579:['yes',-74.88,0,3.12,6.18,'half-hip','cut'],
    w537327577:['yes',-234.965,3,3.36,8.05,'tin','inn'],
    w537327573:['yes',-89.91,1,3.16,6.92,'pale','hutula'],
    w525462874:['yes',-39.605,0,2.36,3.57,'gable','wax'],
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

function roof(batch,ring,base,top,cover,lip,wallColour,open=false) {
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
    const colour=tile?'#99604c':straw?'#594536':metal?'#676969':cover==='pale'?'#a49684':'#726b63';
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
        if(open) {
            batch.quad(b,a,hips[i],hips[i],tone(wallColour,.5));
            const g=elevation(batch,corners[i],corners[j],base+thick), n=18;
            const rise=x=>(top-base-thick)*(1-Math.abs(x/g.w*2-1));
            for(let j=0;j<n;j++) {
                const x=g.w*j/n+.006, xx=g.w*(j+1)/n-.006;
                const l=rise(x), r=rise(xx);
                batch.quad(g.at(x,0,.018),g.at(xx,0,.018),g.at(xx,r,.018),g.at(x,l,.018),
                    tone(wallColour,.8+.045*((j*7)%11)),'wood',[0,0,.069,0,.069,r/2,0,l/2]);
            }
        }
    }
    // One underside and a dark fascia, even at an oblique upward view.
    if(!open) batch.quad(...corners.slice().reverse().map(p=>up(p,base)), '#44382c');
    for(let i=0;i<4;i++) {
        const j=(i+1)%4, lo=up(corners[i],base+thick), hi=up(corners[j],base+thick);
        batch.quad(up(corners[i],base),up(corners[j],base),hi,lo,tone(colour,.70));
        if (gable && i%2) {
            for(const point of [lo,hi]) batch.rod(point,hips[i],.078,'#644337','concrete',5);
            continue;
        }
        const span=gap(corners[i],corners[j]);
        if(open) batch.quad(hi,lo,hips[i],hips[j],'#50372b');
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

// The Cut house has a short sloping cap above the paired loft vents.
// The same end points close the plaster, the tile courses and the cap.
function cutRoof(batch,[a,b,c,d],base,top,wall) {
    const len=gap(a,b), lip=.31/gap(a,d), red='#866045';
    const from=(u,v,y)=>up(mix(mix(a,b,u),mix(d,c,u),v),y);
    const lo=[from(0,-lip,base),from(1,-lip,base),from(1,1+lip,base),from(0,1+lip,base)];
    const hi=lo.map(([x,y,z])=>[x,y+.13,z]);
    const peak=[from(0,.5,top),from(1,.5,top)];
    const ridge=[from(.92/len,.5,top),from(1-.92/len,.5,top)];
    const edge=(i,t)=>{
        const end=(i===0 || i===3)?0:1;
        return t<.75 ? mix(hi[i],peak[end],t) :
            mix(mix(hi[i],peak[end],.75),ridge[end],4*t-3);
    };
    batch.quad(...lo.slice().reverse(),'#41382e');
    for(let i=0;i<4;i++) {
        const j=(i+1)%4;
        batch.quad(lo[i],lo[j],hi[j],hi[i],i%2?'#e5ddc7':'#514036');
        if(i%2) {
            const left=edge(i,.75), right=edge(j,.75), tip=edge(i,1);
            batch.quad(hi[i],hi[j],right,left,wall);
            batch.quad(left,right,tip,tip,red,'shingles');
            for(const k of [i,j]) batch.rod(hi[k],edge(k,.75),.064,red,'concrete',5);
        } else {
            for(let n=0;n<16;n++) {
                const t=n/16, end=(n+1)/16;
                const a=edge(i,t), b=edge(j,t), u=edge(i,end), v=edge(j,end);
                const c=mix(a,u,.10), d=mix(b,v,.10);
                batch.quad(a,b,d,c,tone(red,.47),'roofs');
                batch.quad(c,d,v,u,tone(red,.84+.043*(n%5)),'shingles',
                    [0,0,4.2,0,4.2,.14,0,.14]);
            }
        }
    }
}

function cutHouse(f,side) {
    const {face,box,w}=f, cream='#e9dfc5';
    if(side===3) {
        // The short end faces the gate. Two shutters and two paired
        // attic vents flank the small cross beneath the clipped ridge.
        for(const x of [w*.31,w*.69]) {
            box(x,.89,.055,.89,1.36,.13,cream);
            for(const d of [-1,1]) {
                const s=x+d*.19;
                f.wood(s-.182,s+.182,.94,2.18,.132,'#54281e',true);
                for(let j=0;j<9;j++) face(s-.146,s+.146,1.04+.124*j,1.066+.124*j,.143,'#82503c');
            }
        }
        for(const x of [w/2-.49,w/2+.49]) {
            box(x,4.16,.055,.8,.73,.14,cream);
            for(const d of [-1,1]) face(x+d*.17-.123,x+d*.17+.123,4.26,4.77,.135,'#322921');
        }
        box(w/2,3.97,.061,.051,.47,.14,cream);
        box(w/2,4.25,.061,.24,.055,.14,cream);
    } else if(side===0) {
        // Keep the five openings and cream doors within the
        // shorter mapped return. Use the reference's left to right order.
        for(const u of [.095,.465,.575,.675]) windowFrame(f,w*u,1.08,.69,1.05,cream);
        for(const u of [.366,.78]) {
            const x=w*u;
            box(x,.17,.064,1.12,2.15,.16,cream);
            face(x-.45,x+.45,.19,2.2,.155,'#b9a581');
            face(x-.38,x-.08,1.63,2.05,.165,'#403a30');
            box(x+.29,1.05,.19,.14,.043,.08,'#725c40');
        }
        windowFrame(f,w*.889,1.08,.69,1.05,cream,true);
        face(w-.38,w-.14,1.35,1.78,.019,'#36302b');
    }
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

// The white trim wraps two sides. The southeast porch has two
// pierced panels, a door in between and one panel around the corner.
function hutula(batch,f,h,side) {
    const {w,box,wood,face}=f, trim='#f3ece0', frame='#644433', rail='#7b654f';
    for (const x of [.09,w-.09]) box(x,.29,.012,.18,h-.29,.054,trim);
    face(0,w,h-.19,h,.048,trim);
    if(side===0) {
        for(const x of [w*.17,w*.63]) windowFrame(f,x,.92,x<w/2?.97:1.53,1.61,frame);
        box(w*.30,.29,.013,.2,h-.29,.054,trim);
        return;
    }
    if(side===3) return;
    const panel=(l,r)=>{
        face(l,r,.27,h-.1,.085,'#2c2a25');
        wood(l,r,.32,1.03,.106,rail);
        for(let j=0;j<6;j++) {
            const x=l+(j+.5)*(r-l)/6, y=.67;
            wood(x-.016,x+.016,.33,1.03,.127,rail,true);
            for(const d of [-1,1]) {
                const X=x+.079*d, p=(a,b)=>f.at(X+a,y+b,.135);
                batch.quad(p(-.058,0),p(0,-.174),p(.058,0),p(0,.174),'#332b24');
            }
            wood(x-.017,x+.017,1.07,2.59,.126,rail,true);
            const half=(r-l)/12;
            f.beam(x-half,2.38,x,2.24,.143,.018,rail);
            f.beam(x,2.24,x+half,2.38,.143,.018,rail);
        }
        for(const y of [.32,1.03,1.18,2.38,2.61,h-.12])
            box((l+r)/2,y,.142,r-l,.07,.085,rail);
        for(const x of [l+.052,r-.052]) box(x,.28,.118,.105,h-.28,.16,rail);
        for(let j=0;j<16;j++) {
            const x=l+(j+.5)*(r-l)/16;
            wood(x-.033,x+.033,2.65,h-.12,.123,rail,true);
        }
    };
    if(side===1) {
        windowFrame(f,.167*w,1.04,1.26,1.42,frame);
        const mid=.663*w;
        panel(.34*w,mid-.59);
        panel(mid+.59,w);
        box(mid,.19,.148,1.18,.115,.34,'#afa389');
        box(mid,.298,.113,1.18,.094,.25,'#cabfad');
        face(mid-.59,mid+.59,.392,h,.076,'#554434');
        face(mid-.46,mid+.46,.392,h-.3,.086,'#746353');
        face(mid-.38,mid+.38,1.45,h-.51,.107,'#1f2220');
    } else {
        panel(0,w*.236);
        windowFrame(f,.594*w,1.04,1.14,1.42,frame);
    }
}

// Sebeșu de Jos. Fit the press, flue and open bay to the narrow OSM
// width. The opposite long walls are not quite parallel.
function waxPress(batch,ring,r,wall,h,ridge) {
    const [a,b,c,d]=ring, base=r.datum;
    const corner=(u,v)=>mix(mix(b,c,u),mix(a,d,u),v);
    const P=(u,v,y)=>up(corner(u,v),base+y);
    const timber='#976039', lime='#d9cdbb', inset=.115;
    const lining=(u,l,t)=>batch.quad(P(u,l,0),P(u,t,0),P(u,t,h+.445),P(u,l,h+.445),lime);
    // Vary course heights and tilt the mortar joints using the bay's
    // own coordinates, so opposite stones share the same joints.
    const stonework=f=>{
        const rows=12, stride=h/rows;
        const level=(j,x)=>j*stride+(j===0||j===rows?0:.035*Math.sin(j*7.5)*(2*x/f.w-1));
        for(let j=0;j<rows;j++) {
            let x=0, k=0;
            while(x<f.w-.025) {
                const l=x;
                x=Math.min(f.w,x+.235+.235*(1+Math.sin(4.13*k+2.73*j)));
                const a=l+.008, b=x-.008;
                const lo=level(j,l)+.007, hi=level(j+1,l)-.007;
                const low=level(j,x)+.007, high=level(j+1,x)-.007;
                const s=Math.min(.05,(b-a)*.21), shade=.6+((k*7+j*3)%11)*.067;
                const pt=(u,y)=>f.at(u,y,.022);
                batch.quad(pt(a,lo+s),pt(b-s,low),pt(b,high-s*.66),pt(a+s*.7,hi),tone(wall,shade));
                k++;
            }
        }
    };
    for(const i of [0,2,3]) {
        const f=elevation(batch,ring[i],ring[(i+1)%4],base);
        f.face(0,f.w,r.bottom-base,h,0,tone(wall,.46));
        f.face(0,f.w,h,h+(i===3?.12:.24),0,'#715440');
        stonework(f);
        if(i===2) windowFrame(f,.26*f.w,1.29,.33,.55,'#714d33');
    }
    const front=elevation(batch,b,c,base), w=front.w;
    for(const u of [0,1-inset]) {
        front.face(u*w,(u+inset)*w,r.bottom-base,h,0,tone(wall,.46));
        stonework(elevation(batch,corner(u,0),corner(u+inset,0),base));
    }
    lining(inset,0,1);
    lining(1-inset,1,0);
    batch.quad(P(inset,1,0),P(1-inset,1,0),P(1-inset,1,h+.12),P(inset,1,h+.12),lime);
    batch.quad(P(0,0,.02),P(1,0,.02),P(1,1,.02),P(0,1,.02),'#917966');
    front.face(0,w,r.bottom-base,.02,0,'#917966');
    for(const sign of [0,1]) {
        const x=sign===0?inset:1-inset;
        const room=elevation(batch,corner(x,sign),corner(x,1-sign),base);
        if(sign===0) woodenDoors(room,.39*room.w,.035,.84,1.86);
        windowFrame(room,(sign===0?.22:.74)*room.w,1.29,.33,.55,'#8c745a');
    }
    // White firebox, flue and the two uprights around the press screw.
    const {box}=front;
    box(.25*w,.02,-3.28,.45,.51,1.56,lime);
    box(.204*w,.53,-2.64,.218,h-.38,.24,lime);
    for(const d of [-3.69,-3.06]) batch.cyl(...front.at(.25*w,.54,d),.148,.03,'#31291e','concrete',9);
    for(const s of [-1,1]) box(.586*w+s*.13,.02,-3.85,.13,2.33,.37,timber);
    for(const y of [.05,1.83,2.28]) box(.586*w,y,-3.85,.44,.12,.43,'#6d492f');
    box(.586*w,.92,-4.17,.154,.26,1.78,'#896642');
    box(.586*w,.04,-5.82,.42,.18,4.12,'#775034');
    for(let n=0;n<=11;n++) {
        const v=n/11;
        for(const u of [0,1])
            batch.rod(P(u,v,h+.025),P(.5,v,ridge-.076),.058,'#a37a50','concrete',5);
    }
    roof(batch,ring,base+h,base+ridge,'gable',.155,'#ad7851',true);
}

// Hanul Galben, facing the northwest bend. The posts and muntins
// sit ahead of the dark glass. Nothing is textured with the photo.
function innVeranda(f,count,h) {
    const {w,wood,face,box}=f, pitch=w/count;
    for(let i=0;i<count;i++) {
        const l=i*pitch, r=l+pitch;
        wood(l,r,.18,.91,.024,'#70402b');
        for(let j=0;j<3;j++) {
            const p=l+j*pitch/3;
            wood(p+.06,p+pitch/3-.06,.29,.80,.046,'#92583b');
        }
        for(let j=0;j<4;j++) {
            const p=l+j*pitch/4;
            face(p,p+pitch/4,.91,h,.033,(i*7+j)%5===1?'#3c4646':'#293134');
            if(j) wood(p-.028,p+.028,.91,h,.071,'#865236',true);
        }
    }
    for(let j=0;j<5;j++) {
        const y=.91+j*(h-.99)/4;
        wood(0,w,y-.036,y+.036,.09,'#754127');
    }
    for(let i=0;i<=count;i++) box(i*pitch,.17,.057,.138,h-.17,.14,'#70452e');
}

function inn(batch,ring,r,colour,h,ridge) {
    const [a,b,c,d]=ring, width=gap(a,b), depth=gap(a,d), base=r.datum;
    // Preserve the slight taper of the mapped footprint on both slopes.
    const plan=(s,v)=>mix(mix(a,b,s/width),mix(d,c,s/width),v/depth);
    const p=(s,v,y)=>up(plan(s,v),base+y);
    const metal='#838b90', seam='#515e65', under='#4a392f';
    const fold=2.28, knee=4.26, apex=depth*.5;
    const eaves=[[-.84,h+.12],[fold,knee],[apex,ridge],[depth+.55,h+.12]];
    for(let j=0;j<4;j++) {
        const f=elevation(batch,ring[j],ring[(j+1)%4],base);
        f.face(0,f.w,r.bottom-base,.19,0,'#8e8273');
        f.face(0,f.w,.19,h,0,j===0?under:colour);
        // The folded roof has already risen above the window heads at
        // each wall. Close the strip up to the underside of that slope.
        if(j===0 || j===2) {
            const [v,y]=eaves[j], [end,top]=eaves[j+1];
            const roofY=y+(top-y)*((j===0?0:depth)-v)/(end-v);
            f.face(0,f.w,h,roofY-.084,0,under);
        }
        if(j===0) {
            innVeranda(f,8,h);
            for(const x of [.11,width*.51,width-.11]) {
                batch.rod(f.at(x,h,.72),f.at(x,h-.52,.17),.047,seam,'concrete',6);
                batch.rod(f.at(x,h-.52,.17),f.at(x,.15,.17),.047,seam,'concrete',6);
            }
        } else if(j%2) {
            const first=j===1, next=ring[(j+1)%4];
            const start=first?ring[j]:mix(next,ring[j],fold/f.w);
            const end=first?mix(ring[j],next,fold/f.w):next;
            innVeranda(elevation(batch,start,end,base),1,h);
        }
    }
    for(let j=0;j<3;j++) {
        const [v,y]=eaves[j], [z,t]=eaves[j+1], left=-.39, right=width+.39;
        batch.quad(p(left,v,y),p(right,v,y),p(right,z,t),p(left,z,t),metal,'roofs');
        batch.quad(p(left,z,t-.105),p(right,z,t-.105),p(right,v,y-.105),p(left,v,y-.105),under);
        for(let k=0;k<=25;k++) {
            const s=left+(right-left)*k/25;
            batch.rod(p(s,v,y),p(s,z,t),.018,seam,'concrete',4);
        }
        for(const s of [0,width]) {
            const l=s===0?z:v, u=s===0?v:z, a=s===0?t:y, b=s===0?y:t;
            const trim=s===0?left:right;
            batch.quad(p(trim,l,a-.105),p(trim,u,b-.105),p(trim,u,b),p(trim,l,a),seam);
            batch.quad(p(s,l,h),p(s,u,h),p(s,u,b-.084),p(s,l,a-.084),colour);
        }
    }
    for(const [v,y] of [eaves[0],eaves[3]])
        batch.rod(p(-.39,v,y-.057),p(width+.39,v,y-.057),.09,seam,'concrete',7);
    // Each dormer closes against the steep roof plane. Its ridge ends
    // exactly where that plane reaches the same elevation.
    function dormer(centre,w,v,shoulder,top,large) {
        const l=centre-w/2, u=centre+w/2;
        const y=knee+(ridge-knee)*(v-fold)/(apex-fold);
        const at=height=>fold+(apex-fold)*(height-knee)/(ridge-knee);
        const f=elevation(batch,plan(l,v),plan(u,v),base);
        const fill=large?colour:'#8f5837';
        f.face(0,f.w,y,shoulder,0,fill);
        batch.quad(p(l,v,shoulder),p(u,v,shoulder),p(centre,v,top),p(centre,v,top),fill);
        for(const s of [l,u]) {
            const outer=p(s,v,shoulder), tip=p(s,at(shoulder),shoulder);
            const near=p(centre,v,top), far=p(centre,at(top),top);
            if(s===l) {
                batch.quad(outer,tip,p(s,v,y),p(s,v,y),fill);
                batch.quad(outer,near,far,tip,metal,'roofs');
            } else {
                batch.quad(p(s,v,y),tip,outer,outer,fill);
                batch.quad(near,outer,tip,far,metal,'roofs');
            }
            batch.rod(outer,near,.065,seam,'concrete',5);
        }
        for(const j of large?[.286,.713]:[.5])
            windowFrame(f,j*f.w,y+(large?.24:.14),large?.85:.36,large?1.20:.43,'#633a25');
    }
    dormer(width/2,4.36,fold,6.34,7.78,true);
    for(const u of [.17,.83]) dormer(u*width,1.22,fold+.36,5.33,5.86,false);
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
    if(style==='hutula') return hutula(batch,f,wall,side);
    if(style==='cut') return cutHouse(f,side);
    if(style==='shed' || style==='range') return;
    if(style==='lodge') {
        // Stable passage opens on both long elevations. The exterior
        // remains solid as the exhibit interior is outside the visit.
        if(side===0 || side===2) woodenDoors(f,w*(side===0?.53:.47),.11,3.37,2.51,2);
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
        if (s?.[6]==='hutula' && (b.poly[1]?.[0]!==20.7 || b.poly[1]?.[1]!==-431.1 ||
            b.poly[2]?.[0]!==28.4 || b.poly[2]?.[1]!==-426)) return false;
        if (s?.[6]==='wax' && (b.poly[1]?.[0]!==36.9 || b.poly[1]?.[1]!==-417.3 ||
            b.poly[2]?.[0]!==39 || b.poly[2]?.[1]!==-415.7)) return false;
        if (s?.[6]==='cut' && (b.poly[0]?.[0]!==22.6 || b.poly[0]?.[1]!==-397.7 ||
            b.poly[1]?.[0]!==13.7 || b.poly[1]?.[1]!==-387.5)) return false;
        if (s?.[6]==='inn' && (b.poly[3]?.[0]!==15.8 || b.poly[3]?.[1]!==-257.6 ||
            b.poly[0]?.[0]!==4.6 || b.poly[0]?.[1]!==-245.9)) return false;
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
            else if(style==='inn') inn(batch,ring,r,wall,h,ridge);
            else if(style==='wax') waxPress(batch,ring,r,wall,h,ridge);
            else {
                if(style==='canton') roadHouse(batch,ring,r,wall,h);
                else for(let i=0;i<4;i++) facade(batch,ring[i],ring[(i+1)%4],r,wall,h,style,i);
                const roofRing=cover==='gable' || gap(ring[0],ring[1])>=gap(ring[1],ring[2])?ring:ring.slice(1).concat([ring[0]]);
                if(style==='cut') cutRoof(batch,roofRing,r.datum+h,r.datum+ridge,wall);
                else roof(batch,roofRing,r.datum+h,r.datum+ridge,cover,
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
