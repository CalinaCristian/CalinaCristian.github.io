// Survey and limits of the exterior references in research/perlea.md.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, rng } from '../kit.js';
import { sourceRecord, triangulateSource } from '../source-buildings.js';
import { roofMesh } from '../../building-roofs.js';
import { spotWallColour } from '../wall-review.js';

const fronts = {
    w251681733: {build:gutenbergCorner, h:21.5, floors:7, roof:'flat',
        ring:[[-82.5,322.5],[-86.7,324.2],[-87.7,329],[-93.4,327.6],[-95.9,337],[-90.1,338.9],[-84.4,336.9],[-78,334.1]]},
    w163639751: {build:silfidelor, k:'apartments', h:22.3, floors:7, roof:'flat',
        ring:[[-65.4,303],[-65.1,311.3],[-58.8,311.3],[-59,314.3],[-64.4,315.8],[-59.5,325.8],[-49.1,321.7],[-47.1,319.2],[-47,316.8],[-49.5,303.6],[-54.4,302.9]]},
    w163639740: {build:gutenberg, h:23.2, floors:8, roof:'flat',
        ring:[[-82.5,322.5],[-78,334.1],[-59.5,325.8],[-64.4,315.8],[-67.8,317.7],[-69,316.8]]},
    w163639743: {build:perlea, h:12, floors:4, roof:'hipped',
        ring:[[-330.4,237.3],[-325.3,237.8],[-321.3,229.6],[-321.4,227.3],[-325.5,225.1],[-327,228.1],[-329.7,227.5],[-330.7,230.1],[-328.9,231.3],[-331.4,237.1]]},
    w39340326: {build:lazarIvory, lv:5,ring:[[-387.7,-48.8],[-390.9,-34.1],[-404.9,-37.1],[-401.4,-54.5]]},
    w39340327: {build:lazarOchre, lv:6,k:'apartments',ring:[[-391.2,-29.2],[-394.2,-14.6],[-410,-17.8],[-406.9,-32.5]]},
};

export function prepareWestApartments(ctx) {
    if (ctx.data.id !== 'cismigiu') return;
    const lots = ctx.data.buildings.filter(b=>{
        const s=fronts[b.id];
        return s && !ctx.skipBuildings.has(b.id) && b.k===(s.k || 'yes') && !b.part && !b.hasParts &&
            !b.holes?.length && b.minLv==null && b.minH==null && b.h==null && !b.c && !b.shop &&
            !b.mat && !b.amenity && !b.roofTags && !b.roof && b.roofH==null && b.lv===s.lv &&
            b.estimatedHeight===s.h && b.reviewedFloors===s.floors && b.estimatedRoof===s.roof &&
            JSON.stringify(b.poly)===JSON.stringify(s.ring) && spotWallColour(b);
    });
    if (!lots.length) return;
    for (const lot of lots) {
        ctx.skipBuildings.add(lot.id);
        ctx.exclude.push(lot.poly);
    }
    // The long slab has a commercial exterior. Only the faces inside the
    // Perlea courtyard are residential. Keep the full OSM mass and physics.
    const slab=ctx.data.buildings.find(b=>b.id==='w163639755');
    const court=[[-345.4,245.8],[-336.8,246.4],[-332.5,246.7],[-310.7,245.1],
        [-308.6,240.3],[-302.9,236.1],[-305.6,233.5],[-308.7,236.1],
        [-312.4,232.4],[-325.3,222.1],[-328.9,219.2]];
    const openings=[];
    if (lots.some(b=>b.id==='w163639743') && slab?.estimatedHeight===21 && !slab.shop &&
        JSON.stringify(slab.poly.slice(7,18))===JSON.stringify(court)) {
        for (const i of [7,8,9,15,16]) openings.push({source:slab.id,a:slab.poly[i],b:slab.poly[i+1],
            foundation:true,relative:true,y0:0,y1:4.3});
    }
    const finish = () => {
        if(openings.length) {
            ctx.painter.poly(court,'#8c8680','slab');
            const walls=new GeoBatch(), {datum,bottom}=sourceRecord(slab,0,ctx.ground);
            for(const {a,b,replacedTriangles} of openings) {
                if(!replacedTriangles) continue;
                const dx=b[0]-a[0], dz=b[1]-a[1], w=Math.hypot(dx,dz), yaw=Math.atan2(-dz,dx);
                // These edges trace the inside of the U from west to east
                // then towards the northwest. The courtyard is on the left.
                const box=(u,y,v,width,h,d,c,key)=>walls.box(a[0]+(dx*u+dz*v)/w,datum+y,
                    a[1]+(dz*u-dx*v)/w,width,h,d,c,key,yaw);
                box(w/2,bottom-datum,0,w+.01,datum+4.303-bottom,.09,'#b7afa1');
                box(w/2,0,.058,w,.84,.083,'#645a51');
                box(w/2,4.18,.078,w,.13,.18,'#8f867b');
                const n=Math.max(1,Math.round(w/3.94));
                for(let i=0;i<n;i++) {
                    const u=(i+.5)*w/n;
                    box(u,1.19,.097,2.15,1.91,.122,'#443c34');
                    box(u,1.32,.173,1.94,1.65,.046,'#454849','glass');
                    for(const x of [-.35,.35]) box(u+x,1.29,.21,.057,1.76,.044,'#877665');
                    box(u,1.13,.124,2.29,.092,.32,'#7f796c');
                }
            }
            if (walls.tris) ctx.add(walls.build('perlea-inner-court'));
        }
        for (const lot of lots) {
            const r=sourceRecord(lot,0,ctx.ground), b=new GeoBatch();
            const colour=spotWallColour(lot), top=r.profile.eavesM, ground=r.datum;
            const atEdge=(from,to)=>{
                const [x,z]=r.ring[from], [x1,z1]=r.ring[to], width=Math.hypot(x1-x,z1-z);
                const dx=(x1-x)/width, dz=(z1-z)/width, yaw=Math.atan2(-dz,dx);
                const box=(u,y,v,w,h,d,c,key='concrete')=>{
                    b.box(x+dx*u-dz*v,ground+y,z+dz*u+dx*v,w,h,d,c,key,yaw);
                };
                function pane(u,y,v,w,h,n=2,trim='#544f47',tint='#495361') {
                    box(u,y,v,w,h,.07,trim);
                    box(u,y+.065,v+.049,w-.12,h-.13,.036,tint,'glass');
                    for (let i=1;i<n;i++) box(u-w*.5+w*i/n,y+.04,v+.076,.04,h-.08,.034,trim);
                    box(u,y-.053,v+.054,w+.083,.063,.185,'#8b8377');
                }
                return {box,pane,width};
            };
            b.prism(lot.poly,r.bottom,ground+.62,'#675f57','concrete',{noTop:true});
            b.prism(lot.poly,ground+.62,ground+top,colour);
            if (r.height>top) {
                const roof=roofMesh(lot.poly,[],r.profile,triangulateSource);
                for (const face of roof.faces) {
                    const [a,c,d]=face.map(([x,y,z])=>[x,y+ground,z]);
                    const up=(c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2]);
                    if (up>0) b.quad(a,c,d,d,'#766e68','roofs');
                    else b.quad(a,d,c,c,'#766e68','roofs');
                }
            }
            // A thin curved parapet follows the two sides of a mapped corner.
            const curve = (start,end) => {
                const a=r.ring[start], z=r.ring[end], dx=z[0]-a[0], dz=z[1]-a[1];
                const len=Math.hypot(dx,dz);
                const depth=Math.max(...r.ring.slice(start+1,end).map(([x,y])=>((y-a[1])*dx-(x-a[0])*dz)/len));
                const arc=(v)=>Array.from({length:17},(_,i)=>{
                    const t=i/16, r=.13+v+4*t*(1-t)*(depth+.74);
                    return [a[0]+t*dx-r*dz/len,a[1]+t*dz+r*dx/len];
                });
                const strip=[...arc(.15),...arc(0).reverse()];
                const slab=[...arc(.19),...r.ring.slice(start,end+1).reverse()];
                return (y,c,open=false)=>{
                    b.prism(slab,ground+y-.14,ground+y+.02,'#6b6258');
                    b.prism(strip,ground+y+.012,ground+y+(open ? .19 : .91),c);
                    b.prism(strip,ground+y+.91,ground+y+.97,'#574b42');
                    if(open) for(const [x,z] of arc(.075))
                        b.box(x,ground+y+.17,z,.04,.76,.04,'#4a3e35');
                };
            };
            fronts[lot.id].build(atEdge,top,colour,curve);
            const mesh=b.build('west-apartment-'+lot.id);
            mesh.userData.sourceId=lot.id;
            ctx.add(mesh);
            ctx.poly(lot.poly,{y0:r.bottom-30,y1:ground+r.height,source:lot.id,sources:[lot.id],holes:[]});
        }
    };
    return {finish,openings};
}

function gutenbergCorner(edge,h,col,curve) {
    const balcony=curve(4,6), stair=edge(6,7), step=(h-.42)/7;
    const pale='#bfb6a5';
    for (const [a,b] of [[4,5],[5,6],[3,4]]) {
        const {box,pane,width:w}=edge(a,b);
        box(w/2,0,.06,w,step,.12,'#716658');
        for(let i=0;i<7;i++) {
            const y=i*step;
            if(a===3) {
                for(const x of [w*.22,w*.76]) pane(x,y+.94,.115,1.32,1.55,2,pale);
            } else if (i===6) {
                for(const x of [w*.29,w*.73]) pane(x,y+1.22,.075,1.05,.9,1,pale);
            } else pane(w/2,y+(i ? .7 : .14),.17,w-.54,i?1.68:2.47,4,'#665341');
        }
        box(w/2,h-.24,.13,w,.22,.32,'#726b62');
    }
    for(let i=1;i<=5;i++) balcony(step*i,col,i===5);
    const {box,pane}=stair;
    box(2.27,0,.32,3.15,h,.64,col);
    pane(2.24,3.82,.71,2.06,14.19,2,'#3e342c','#576674');
    for(let j=1;j<31;j++) box(2.24,3.82+j*.45,.81,2.03,.062,.04,'#4b4038');
    pane(2.26,.11,.71,2.1,2.53,2);
    for(const u of [1.83,2.66]) pane(u,18.96,.71,.24,2.24,1);
    for(let i=0;i<7;i++) pane(5.25,i*step+.86,.12,1.83,1.54,2,pale);
}

function silfidelor(edge,h,col,curve) {
    const balcony=curve(6,8), step=(h-.58)/7, trim='#d1c6af';
    for(const [a,b] of [[5,6],[6,7],[7,8],[8,9]]) {
        const {box,pane,width:w}=edge(a,b);
        box(w/2,0,.066,w,step,.132,'#847965');
        box(w/2,h-.35,.24,w,.32,.58,trim);
        for(let i=0;i<7;i++) {
            const y=i*step;
            if(a===5) {
                pane(2.12,y+.57,.15,2.98,1.98,3,trim);
                pane(7.54,y+.97,.148,2.33,1.52,2,trim);
                if(i && i<6) {
                    box(2.07,y-.1,.47,3.73,.2,.96,'#766f5d');
                    box(2.07,y+.08,.865,3.73,.82,.15,col);
                    box(2.07,y+.91,.865,3.76,.083,.19,trim);
                }
            } else if (a===8) {
                for(const u of [2.23,7.28,w-2]) pane(u,y+.86,.15,1.83,1.47,2,trim);
            } else pane(w/2,y+.76,.15,w-.53,1.47,2,trim);
        }
    }
    for(let i=1;i<7;i++) balcony(step*i,i===1?'#958a76':col);
}

// Continuous bands of glazing interrupted by open balconies near the roof.
function gutenberg(edge,h,col) {
    const {box,pane,width:w}=edge(1,2);
    const mid=w/2, side=3.41, span=w-2*side, rail='#d1caba';
    box(mid,0,.05,w,2.82,.10,'#7e7065');
    box(mid,h-.22,.19,w+.19,.22,.55,'#817d72');
    for (let i=0;i<8;i++) {
        const y=.27+i*(h-.34)/8;
        for(const x of i ? [side*.5,w-side*.5] : [w-side*.5]) pane(x,y+.83,.14,2.55,1.49,3,rail);
        const open=i===6 || i===4;
        for (const s of [-1,1]) {
            const x=mid+s*span*.25, width=span*.5;
            const recess=open || !i;
            box(x,y+.42,.07,width,2.16,.11,'#56504b');
            pane(x,y+.72,recess ? .18 : .61,width-.13,1.75,6,rail,i%3?'#596470':'#4c5a63');
            if (!i) continue;
            box(x,y-.13,.38,width,.92,.77,col);
            box(x,y+.79,.41,width,.064,.83,'#e4dbcc');
            for (const sign of [-1,1]) box(x+sign*(width*.5-.054),y+.86,.36,.1,2,.72,col);
            if (open) box(x,y+2.49,.38,width,.23,.78,'#968f83');
        }
    }
    pane(1.72,.08,.25,1.93,2.51,2,'#383a34','#30393b');
}

function perlea(edge,h,col) {
    // Three forward-facing edges of the stepped front, in order from the garage.
    const a=edge(4,5), stair=edge(6,7), wing=edge(8,9);
    const base='#635648', trim='#cbc0b0', dy=(h-2.98)/3;
    for (const {box,width} of [a,stair,wing]) {
        box(width/2,0,.046,width,2.87,.09,base);
        box(width/2,2.84,.12,width,.14,.25,'#756c61');
        box(width/2,h-.14,.09,width,.14,.22,'#776b5c');
    }
    const garage=a.width*.5;
    a.box(garage,.03,.115,2.66,2.66,.14,'#443b32');
    a.pane(garage,.08,.225,2.47,2.45,2,'#31362d','#3c5148');
    stair.pane(1.22,.05,.151,1.34,2.41,3,base,'#403c34');
    for (const x of [.7,2.31,5.21]) wing.pane(x,1.23,.13,1.06,1,2,trim);
    for (let i=0;i<3;i++) {
        const y=3+i*dy;
        a.pane(garage,y+.62,.058,1.46,1.33,3,trim);
        stair.pane(stair.width*.5,y+.43,.062,1.64,1.51,3,trim);
        wing.pane(5.23,y+.62,.058,1.45,1.34,2,trim);
        if (i===2) wing.pane(2.14,y+.71,.058,2.8,1.21,4,trim);
        else {
            wing.box(2.08,y,.04,3.97,dy,.08,'#65584a');
            wing.pane(2.12,y+.03,.137,3.36,2.16,5,base);
            wing.box(2.04,y-.12,.42,4.02,.16,.85,col);
            wing.box(3.99,y,.4,.14,dy,.79,col);
            for (const y0 of [y+.05,y+.91]) wing.box(2.02,y0,.79,3.95,.12,.17,trim);
            for (let j=0;j<15;j++) wing.box(.18+.257*j,y+.16,.79,.092,.75,.126,trim);
        }
    }
    wing.box(2.04,3+2*dy-.12,.42,4.02,.16,.85,col);
}

function lazarIvory(edge,h,col) {
    const {box,pane,width:w}=edge(1,0), dy=(h-.34)/5;
    box(w/2,h-.23,.18,w,.23,.53,'#6a635a');
    box(9.7,.03,.075,10.4,h-.38,.15,'#665b4f');
    pane(12.88,.05,.22,2.3,2.95,2,'#4e4134');
    pane(7.72,.51,.2,5.8,2.41,10,'#ada597');
    for(let j=1;j<7;j++) box(7.72,.51+j*.34,.294,5.79,.04,.03,'#b3aba4');
    for (let i=0;i<5;i++) {
        const y=.1+i*dy;
        pane(2.24,y+1.11,.06,2.42,1.46,2,'#50463c');
        if (i===0) continue;
        for(let j=0;j<3;j++) {
            const x=6.32+3.24*j;
            pane(x,y+.69,i===2 ? .203 : .885,3.04,2.42,2,'#beb7aa');
            box(x,y,.52,3.24,1.01,.97,i===3?'#918471':'#ab9985');
            box(x,y+1,1,3.24,.054,.102,'#524b46');
            if(i===2 || i===3) {
                box(x+.89,y+.43,1.12,.71,.46,.34,'#d2cbb8');
                box(x+.89,y+.51,1.30,.53,.31,.04,'#898680');
            }
        }
    }
    for (let j=0;j<=3;j++) box(4.70+j*3.24,dy, .61,.18,h-dy-.34,1.02,col);
}

// The adjoining six-level house has stacked ochre bays in a dark frame.
function lazarOchre(edge,h,col) {
    const {box,pane,width:w}=edge(1,0), dy=(h-.26)/6, dark='#59433b';
    box(w/2,.02,.16,w,h-.02,.32,dark);
    pane(2.6,.07,.41,2.23,2.93,2,'#413b38');
    for (const x of [6.5,10.1,13.1]) pane(x,.66,.42,2.66,2.14,3);
    for (let i=1;i<=5;i++) {
        const y=.07+i*dy;
        for(const x of [2.18,w-2.18]) {
            pane(x,y+.1,.4,3.32,2.85,3);
            box(x,y,.66,3.95,.94,.95,dark);
            box(x,y+.94,1.08,3.91,.09,.16,'#897266');
        }
        box(w/2,y,.68,w-8.57,dy-.06,1.24,col);
        for(const s of [-1,1]) pane(w/2+s*1.63,y+.81,1.36,1.21,1.82,1,dark);
    }
    for(const y of [dy,3*dy,5*dy,h-.41]) box(w/2,y,.85,w-.18,.4,1.25,dark);
}

// Cișmigiu Park Residence, block B. See research/cismigiu-residence.md.
const residenceRing = [[-460.5,-82.8],[-411.4,-58.6],[-419.7,-42],[-428,-46.1],
    [-428.6,-44.9],[-460.9,-60.9],[-460.3,-62.2],[-468.7,-66.3]];

export function prepareParkResidence(ctx) {
    if (ctx.data.id !== 'cismigiu') return;
    const lot = ctx.data.buildings.find(b => b.id === 'w1478732491');
    if (!lot || ctx.skipBuildings.has(lot.id) || !lot.backdrop || lot.k !== 'yes' ||
        lot.part || lot.hasParts || lot.holes?.length || lot.minLv != null || lot.minH != null ||
        lot.h != null || lot.lv != null || lot.estimatedHeight != null || lot.estimatedLevels != null ||
        lot.reviewedFloors != null || lot.estimatedRoof || lot.roofTags || lot.roof || lot.roofH != null ||
        lot.c || lot.shop || lot.mat || lot.amenity || JSON.stringify(lot.poly) !== JSON.stringify(residenceRing)) return;
    const colour = spotWallColour(lot);
    if (!colour) return;
    ctx.skipBuildings.add(lot.id);
    ctx.exclude.push(lot.poly);
    // Settle after the roads. The massing estimate belongs only to this
    // shell, without creating literal height or floor tags in the source.
    return () => {
        const floor = 3.17, base = .38, roof = base + 6 * floor;
        const r = sourceRecord({...lot,estimatedHeight:roof,estimatedRoof:'flat'},0,ctx.ground);
        const b = new GeoBatch();
        b.prism(r.ring,r.bottom,r.datum+base,'#76685a','concrete',{noTop:true});
        b.prism(r.ring,r.datum+base,r.datum+roof,colour,'facing',{noTop:true});
        b.flat(r.ring,r.datum+roof,'#b6ab9b');
        const decks = residenceDetails(b,r,colour,base,floor,roof);
        const group = b.build('cismigiu-park-residence',{matOverrides:{
            facing:residenceBrick(), balusters:residenceIron(),
        }});
        group.userData = {sourceId:lot.id, datum:r.datum, floors:6, roof, decks};
        ctx.add(group);
        ctx.poly(lot.poly,{y0:r.bottom-30,y1:r.datum+roof,source:lot.id,sources:[lot.id],holes:[]});
    };
}

// The prism already supplies metre UVs. The bond repeats every sixteen
// stretchers and 32 courses, across the two short returns as well.
function residenceBrick() {
    const w=512, h=256, data=new Uint8Array(w*h*4), random=rng(1478732491);
    const mix=Array.from({length:16*32},()=>random());
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        const row=y>>3, u=(x+16*(row%2))%w, n=mix[16*row+(u>>5)];
        const p=4*(y*w+x), joint=!(u%32) || !(y%8);
        const tone=n<.14 ? .59+n : .82+n*.18;
        const grain=random()*14;
        data[p]=joint ? 104 : Math.min(255,252*tone+grain);
        data[p+1]=joint ? 143 : Math.min(255,232*tone+grain+18*n);
        data[p+2]=joint ? 177 : Math.min(255,252-55*n+grain);
        data[p+3]=255;
    }
    const map=new THREE.DataTexture(data,w,h);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.repeat.set(1/(16*.235),1/(32*.078));
    map.magFilter=THREE.LinearFilter; map.minFilter=THREE.LinearMipmapLinearFilter;
    map.generateMipmaps=true; map.anisotropy=4; map.needsUpdate=true;
    return new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.91});
}

// Open metalwork on three sides of each slab. A cutout for the closely
// spaced pickets keeps the projected slab, top rail and posts in geometry.
function residenceIron() {
    const data=new Uint8Array(64*4).fill(255);
    for(let i=0;i<64;i++) if(i%16>=4) data[i*4+3]=0;
    const map=new THREE.DataTexture(data,64,1);
    map.wrapS=THREE.RepeatWrapping; map.magFilter=THREE.LinearFilter;
    map.generateMipmaps=true; map.minFilter=THREE.LinearMipmapLinearFilter;
    map.needsUpdate=true;
    return new THREE.MeshStandardMaterial({map,alphaTest:.33,side:THREE.DoubleSide,
        vertexColors:true,roughness:.55,metalness:.25});
}

function residenceDetails(b,r,colour,base,step,roof) {
    const {ring,datum}=r, iron='#242a30', edge='#676769';
    const sky=['#819ba8','#6b808f','#657886','#b2a58f','#839094'].map(c=>new THREE.Color(c));
    const sill=['#435056','#485156','#494c54','#62564b','#494d4c'].map(c=>new THREE.Color(c));
    const decks=[];
    // Faces run left to right as seen from the courtyard. Positive depth
    // points outwards, including on the short stepped returns.
    function face(i) {
        const [x,z]=ring[i], [ex,ez]=ring[(i+7)%8], w=Math.hypot(ex-x,ez-z);
        const dx=(ex-x)/w, dz=(ez-z)/w, yaw=Math.atan2(-dz,dx);
        const pt=(s,h,d)=>[x+dx*s-dz*d,datum+h,z+dz*s+dx*d];
        const xy=(s,d)=>[x+dx*s-dz*d,z+dz*s+dx*d];
        const box=(s,h,d,l,a,t,c=iron)=>b.box(...pt(s,h,d),l,a,t,c,'concrete',yaw);
        function pane(s,y,width,height,n=1,transom=false) {
            const left=s-width/2, right=left+width, low=y+.065, high=y+height-.06;
            box(s,y,.064,width,height,.14);
            // Leave the dark aluminium backing visible in the gaps between
            // panes. Reflected sky is strongest at the upper edge.
            const hue=Math.round(s*4+y*6)%sky.length;
            for(let j=0;j<n;j++) {
                const l=left+j*width/n+(j ? .032 : .063);
                const h=left+(j+1)*width/n-(j===n-1 ? .063 : .032);
                const top=sky[hue].clone().multiplyScalar(1+.13*Math.sin(s+j*2));
                const tint=(_,v)=>v>datum+low+.1 ? top : sill[hue];
                b.quad(pt(l,low,.15),pt(h,low,.15),pt(h,high,.15),pt(l,high,.15),tint,'glass');
            }
            if(transom) {
                const mid=low+.36*height;
                b.quad(pt(left,mid,.171),pt(right,mid,.171),pt(right,mid+.053,.171),pt(left,mid+.053,.171),iron);
            }
            box(s,y-.036,.095,width+.067,.039,.216,'#313233');
        }
        function rail(a,c,y,height=1.01) {
            const A=xy(...a), B=xy(...c), length=Math.hypot(B[0]-A[0],B[1]-A[1]);
            const n=Math.round(length/.128)/4;
            const corner=(p,h)=>[p[0],datum+y+h,p[1]];
            b.quad(corner(A,.035),corner(B,.035),corner(B,height),corner(A,height),
                iron,'balusters',[0,0,n,0,n,1,0,1]);
            const angle=Math.atan2(A[1]-B[1],B[0]-A[0]);
            for(const rise of [.041,height])
                b.box((A[0]+B[0])*.5,datum+y+rise-.028,(A[1]+B[1])*.5,length+.04,.055,.066,iron,'concrete',angle);
            box(a[0],y,a[1],.063,height,.063);
        }
        function balcony(s,y,width,d1,d2,unit=0,cap=false) {
            const l=s-width/2, h=s+width/2;
            const slab=[xy(l,-.025),xy(h,-.025),xy(h,d2),xy(l,d1)];
            b.prism(slab,datum+y-(cap ? .36 : .24),datum+y,edge,'concrete',{bottom:true,noTop:true});
            b.flat(slab,datum+y,cap?'#c5c2bd':'#b1a391');
            if(cap) return;
            decks.push({face:i,y,slab});
            const a=[l+.075,.09], c=[l+.075,d1-.08], d=[h-.075,d2-.08], e=[h-.075,.09];
            rail(a,c,y); rail(c,d,y); rail(d,e,y);
            if(unit) {
                const u=s+unit*(width*.5-.4);
                box(u,y,.95,.32,.115,.63,'#777978');
                box(u,y+.11,.95,.41,.68,.86,'#d4d3c9');
                box(u,y+.23,1.395,.31,.46,.04,'#5c5c58');
                for(let j=0;j<5;j++) {
                    const v=y+.26+j*.085;
                    b.quad(pt(u-.155,v,1.425),pt(u+.155,v,1.425),
                        pt(u+.155,v+.024,1.425),pt(u-.155,v+.024,1.425),'#c7c9c4');
                }
                if(i===5) {
                    const x=s+unit*(width*.5-.07);
                    box(x,y+.02,.72,.09,step-.25,1.33,iron);
                    for(let j=0;j<11;j++) box(x-unit*.056,y+.02,.13+j*.115,.038,step-.25,.04,'#4c5156');
                }
            }
        }
        return {w,pt,xy,box,pane,rail,balcony};
    }

    const front=face(5), rear=face(1), left=face(7), right=face(3);
    const center=front.w/2;
    for(let j=0;j<=6;j++) {
        const y=base+step*j, cover=j===6;
        // B.1.2 and B.1.6 flank the two projecting centre apartments.
        for(const [end,side] of [[left,1],[right,-1]]) {
            const u=end.w/2-side*1.04;
            if(!cover) {
                end.pane(u,y+.055,3.68,2.41,4);
                end.pane(end.w/2+side*3.26,y+.4,1.11,2.03,2,true);
            }
            if(j) end.balcony(u,y,4.95,2.25,2.25,-side,cover);
        }
        for(const sign of [-1,1]) {
            const at=t=>sign===-1?t:front.w-t;
            if(!cover) {
                front.pane(at(2.88),y+.055,4.35,2.41,5);
                front.pane(at(6.85),y+.41,.56,2.0,1,true);
                if(j===5) front.pane(at(11.23),y+.055,4.13,2.41,5);
                else for(const u of [9.17,13.35]) {
                    front.pane(at(u),y+.4,.76,2.03,1,true);
                    front.pane(at(u+1.26),y+.4,1.16,2.03,1,true);
                }
            }
            if(j) front.balcony(at(2.88),y,5.35,2.72,2.72,sign,cover);
            // Only the uppermost apartments have the extra pair over
            // the bedroom windows. The flat hoods project one storey up.
            if(j>=5) front.balcony(at(11.23),y,5.48,2.72,2.72,0,cover);
        }
        if(!j) {
            front.pane(center,y,2.78,2.68,3);
            for(const u of [center-1.62,center+1.62]) {
                front.box(u,y+1.6,.14,.09,.49,.25);
                front.box(u,y+1.78,.27,.23,.34,.21,'#ecd4a8');
                front.box(u,y+2.12,.27,.275,.08,.25);
            }
            front.box(center,y+2.79,.69,3.75,.17,1.42,edge);
        }
        // The B.1.1 plan tapers towards the west, clear of the
        // neighbouring rear wall. The opposite B.0.5 garden ends below.
        for(const side of [-1,1]) {
            const pos=t=>side<0?t:rear.w-t;
            if(!cover) {
                rear.pane(pos(2.28),y+.47,2.04,1.94,2,true);
                rear.pane(pos(6.29),y+(side===1 ? .065 : .47),2.15,side===1?2.36:1.94,2,true);
                rear.pane(pos(11.61),y+.055,4.42,2.41,5);
                rear.pane(pos(16.07),y+.45,.59,1.98,1,true);
                for(const u of [18.43,22]) {
                    rear.pane(pos(u),y+.4,.74,2.03,1,true);
                    rear.pane(pos(u+1.29),y+.4,1.13,2.03,1,true);
                }
            }
            if(j) rear.balcony(pos(11.61),y,5.42,side<0?1.14:2.45,side<0?2.45:1.14,0,cover);
        }
        if(j) rear.balcony(rear.w-4.57,y,7.85,1.12,1.12,0,cover);
        if(cover) continue;
        for(const end of [face(0),face(2)]) {
            end.pane(end.w/2-.81,y+.67,.54,1.73,1,true);
            end.pane(end.w/2+1.21,y+.52,1.48,1.88,2,true);
        }
    }
    // Open roof terrace, railing inside the parapet, white planters
    // and the slatted steel pergola flanking the brick stair enclosure.
    for(let i=0;i<8;i++) {
        const e=face(i);
        e.box(e.w*.5,roof,-.108,e.w+.025,.19,.24,'#b4aba0');
        e.box(e.w*.5,roof+.188,-.109,e.w+.035,.05,.27,'#4e5153');
        e.rail([0,-.1],[e.w,-.1],roof+.238);
    }
    const stair=[front.xy(center-2.02,-.04),front.xy(center+2.02,-.04),
        front.xy(center+2.02,-9.75),front.xy(center-2.02,-9.75)];
    b.prism(stair,datum+roof,datum+roof+3.04,colour,'facing');
    front.box(center,roof+3.04,-4.89,4.15,.105,9.87,'#484a4e');
    front.box(center,roof+.64,-.005,.74,2.05,.09);
    for(const s of [-1,1]) {
        const x=center+s*12.84;
        for(const v of [-2.35,-7.67]) {
            front.box(x,roof+2.77,v,21.85,.235,.2);
            for(let m=0;m<=4;m++) front.box(x+(m-2)*5.38,roof,v,.19,2.77,.19);
        }
        for(let m=0;m<33;m++) front.box(x+(m-16)*.66,roof+2.79,-5.01,.145,.145,5.23);
        for(let m=0;m<7;m++) {
            const u=center+s*(3.06+m*3.27), d=m>=5?-2.1:-.69;
            front.box(u,roof,d,.84,.69,.77,'#e6e4dd');
            front.box(u,roof+.69,d,.75,.02,.68,'#50453a');
            for(let j=0;j<7;j++) {
                const a=u+j*2.4, h=.6+.24*Math.sin(3.1*u+j*1.27);
                const stem=front.pt(u+.19*Math.cos(a),roof+.69,d+.17*Math.sin(a));
                const tip=front.pt(u+.35*Math.cos(a),roof+.69+h,d+.3*Math.sin(a));
                b.rod(stem,tip,.145,j%2?'#647639':'#93964e','concrete',5,.035);
            }
        }
    }
    return decks;
}
