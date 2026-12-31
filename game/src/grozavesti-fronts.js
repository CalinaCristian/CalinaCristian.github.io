// Measured outlines and the street and aerial views in grozavesti-sections.md.
// Coordinates along each facade are measured from the first OSM vertex.
import { rgb, shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { signedArea, TILE } from './world-shared.js';
import { triangulate } from './triangulate.js';
import { pointInPolygon } from './util.js';
import { emitYardWall } from './grozavesti-yards.js';

const trim=rgb('#dedbd0'), metal=rgb('#494e51'), shade=rgb('#35363a');
const green=rgb('#2c625e'), pink=rgb('#bd7564');

function facade(mb,detail,b,k,{ax,az,bx,bz,L,nx,nz}) {
    const dx=(bx-ax)/L, dz=(bz-az)/L, rot=Math.atan2(-dz,dx);
    const pt=(s,y,d)=>[ax+s*dx+d*nx,y,az+s*dz+d*nz];
    function panel(l,r,y,t,d,col) {
        mb.face4(pt(l,y,d),pt(r,y,d),pt(r,t,d),pt(l,t,d),col,[nx,0,nz]);
    }
    function box(l,r,y,t,d,col,mesh=detail) {
        const [x,,z]=pt((l+r)/2,0,d/2-.01);
        mesh.box(x,y,z,r-l,t-y,d+.02,rot,col);
    }
    // A single bay of the regular window atlas retains its day/night response.
    function pane(l,r,y,t,d,tint=trim) {
        const u=k*23+Math.round(l),v=(b.i%127)+Math.round(y);
        mb.face4(pt(l,y,d),pt(r,y,d),pt(r,t,d),pt(l,t,d),tint,[nx,0,nz],TILE.bloc+8,
            [[u+.042,v+.137],[u+.202,v+.137],[u+.202,v+.356],[u+.042,v+.356]]);
    }
    function ribbon(l,r,y,t,n,d=.06,tint=trim) {
        const w=(r-l)/n;
        for(let i=0;i<n;i++) pane(l+i*w,l+(i+1)*w,y,t,d,tint);
    }
    return {panel,box,pane,ribbon};
}

function office(mb,detail,b,k,face,lo,hi,wall) {
    const {L}=face;
    const {box,panel,pane,ribbon}=facade(mb,detail,b,k,face);
    const red=rgb('#aa635a');
    if (lo>1) {
        if (k===0) panel(L*.36,L*.77,lo,hi,.025,red);
        ribbon(.9,L-.9,lo+.32,hi-.68,Math.ceil(L/2),.065,green);
        return;
    }
    if(k===0 || k===1) {
        const left=k===1 ? 0 : L*.735, right=k===1 ? L*.59 : L;
        // The lower walls return behind the two piers in entranceCourt().
        box(left,right,4.35,5.14,.25,pink,mb);
        box(left,right,5.14,13.95,.32,metal,mb);
        for (let row=0;row<3;row++) {
            const y=5.25+row*2.86;
            ribbon(left+.13,right-.13,y,y+2.71,k===1?7:3,.365,green);
            panel(left+.13,right-.13,y,y+.53,.375,green);
        }
        if(k===1) {
            for(const y of [7.98,10.84]) {
                const l=L*.36,r=L*.50;
                box(l,r,y,y+.14,.85,wall);
                for(const t of [.34,.63,.98]) panel(l,r,y+t,y+t+.054,.89,trim);
                for(const x of [l,l+.5*(r-l),r-.06]) panel(x,x+.06,y+.14,y+1,.9,metal);
            }
            for(let row=0;row<4;row++) {
                const y=row*3.32+1.1;
                ribbon(L*.61,L-.34,y,y+(row===0?2.5:1.69),5);
            }
        } else {
            panel(L*.36,L*.736,.23,hi,.026,red);
            for(let row=0;row<4;row++){
                const y=1.55+row*3.26;
                for (const x of [L*.43,L*.6]) pane(x,x+1.16,y,y+2.14,.07,green);
                ribbon(.85,L*.33,y,y+2.18,3,.06,green);
                if(row>0) {
                    box(.3,L*.344,y-.18,y,.74,wall);
                    for(const dy of [.52,.94]) box(.35,L*.34,y+dy,y+dy+.052,.8,metal);
                }
            }
        }
        box(.02,L-.02,hi,hi+.14,.15,metal,mb);
        panel(.03,L-.03,hi+.14,hi+.86,.07,shadeRgb(green,.81));
        box(.01,L-.01,hi+.86,hi+.92,.12,metal);
    } else {
        for(let row=0;row<4;row++) ribbon(1,L-1,row*3.3+1.1,row*3.3+2.96,Math.ceil(L/2.65));
    }
}

// The open stair belongs to the street corner at Plevnei and Doamna Despina.
// Interpolate the two mapped edges so the recess and the solid bands meet at
// the same coordinates even on the slightly skewed source quadrilateral.
function entranceCourt(b,mb,detail,wall) {
    const [a,b0,c,d]=b.ring;
    const at=(u,v)=>[0,1].map(j=>(1-v)*((1-u)*b0[j]+u*c[j])+v*((1-u)*a[j]+u*d[j]));
    const rect=(l,r,y,t)=>[at(l,y),at(r,y),at(r,t),at(l,t)];
    const x=.59,z=.265, h=4.35;
    const recess=rect(0,x,0,z);
    const ground=[a,at(0,z),at(x,z),at(x,0),c,d];
    const slabs=[ground];
    function wallRun(v,w,col) {
        const [ax,az]=v,[bx,bz]=w,L=Math.hypot(bx-ax,bz-az);
        const nx=(az-bz)/L,nz=(bx-ax)/L;
        mb.wall(ax,az,bx,bz,0,h,nx,nz,col);
        return facade(mb,detail,b,0,{ax,az,bx,bz,L,nx,nz});
    }
    wallRun(a,ground[1],wall);
    const rear=wallRun(ground[1],ground[2],shadeRgb(pink,.76));
    wallRun(ground[2],ground[3],shadeRgb(wall,.68));
    wallRun(ground[3],c,wall);
    rear.panel(2.8,7.8,1.05,3.93,.045,metal);
    rear.ribbon(3,7.6,1.24,3.76,4,.087,green);
    mb.face4(...recess.map(([u,v])=>[u,h,v]),shadeRgb(wall,.77),[0,-1,0]);
    const rot=Math.atan2(b0[1]-c[1],c[0]-b0[0]);
    for(const f of [.045,.534]) {
        const [u,v]=at(f,.04);
        mb.box(u,0,v,.76,h,.76,rot,trim);
        slabs.push(rect(f-.021,f+.021,.021,.059));
    }
    // A low landing under the entry. Only the staircase obstructs the porch.
    for(let i=0;i<7;i++) {
        const [u,v]=at(.294,.099+i*.025);
        mb.box(u,0,v,4.62,.18*(i+1),.52,rot,shadeRgb(wall,.91));
    }
    const bands=[{y0:0,y1:h,polys:slabs},{y0:h,y1:b.h,polys:[b.ring]}];
    for(let i=0;i<7;i++) bands.push({y0:0,y1:.18*(i+1),polys:[rect(.167,.421,.086+i*.025,.111+i*.025)]});
    return bands;
}

// The two flat decks meet the same vertical return. Use the cut-out on
// the terrace for both rendering and walking queries.
export function emitGrozavestiDecks(b,mb,detail,wall) {
    const an=b.sourceId==='w1217713450', plevnei=b.sourceId==='w529355527';
    if ((!an && !plevnei) || !b.reviewedHeight || b.minH || b.assembly || b.overlapCut ||
        b.holes?.length || b.passages?.length || b.sourceColour || b.sourceRoofColour ||
        b.roofProfile?.shape!=='flat' || b.h!==(an?13.2:17.8)) return null;
    const outline=b.ring, [x,z]=outline[1];
    if (outline.length!==(an?25:4) || Math.hypot(x-(an?-731.6:709.88),z-(an?240.6:-450.65))>.1) return null;
    const dx=an ? .968 : .748, dz=an ? .251 : .664;
    const local=(s,t)=>[x+dx*s+dz*t,z+dz*s-dx*t];
    const upper=an ? [local(8,-13),local(8,-42),local(71,-42),local(71,-13)]
        : [local(1.4,18),local(1.4,2.4),local(16.8,2.4),local(16.8,18)];
    if (upper.some(([u,v])=>!pointInPolygon(u,v,outline))) return null;
    const base=an?7.6:14.42;
    const cap=(ring,holes,h)=>roofMesh(ring,holes,{...b.roofProfile,eavesM:h,totalM:h},triangulate);
    const low=cap(outline,[upper],base),top=cap(upper,[],b.h);
    const bands=plevnei ? entranceCourt(b,mb,detail,wall) : undefined;
    for(const [ring,y,h] of [[outline,0,base],[upper,base,b.h]]){
        const sign=signedArea(ring)>0?1:-1;
        for(let k=0;k<ring.length;k++){
            const [ax,az]=ring[k], [bx,bz]=ring[(k+1)%ring.length];
            const L=Math.hypot(bx-ax,bz-az),nx=sign*(bz-az)/L,nz=sign*(ax-bx)/L;
            const face={ax,az,bx,bz,L,nx,nz};
            const bottom=plevnei && !y && k<2 ? 4.35 : y;
            mb.wall(ax,az,bx,bz,bottom,h,nx,nz,wall,0,L/6,0,(h-bottom)/6,TILE.plain+16*7);
            if (!an) office(mb,detail,b,k,face,y,h,wall);
            else if(L>1.5) {
                const {box,ribbon,panel}=facade(mb,detail,b,k,face);
                box(0,L,h-.4,h,.31,trim,mb);
                if(y>0){
                    panel(.03,L-.03,y+.2,h-.42,.025,rgb('#ae8269'));
                    ribbon(.68,L-.68,h-2.34,h-.86,Math.ceil(L/2.1));
                } else if(L>4) {
                    const n=Math.ceil(L/4.6);
                    ribbon(.45,L-.45,1.05,h-.87,n*2);
                    for(let i=1;i<n;i++)box(i*L/n-.16,i*L/n+.16,.2,h-.4,.3,trim);
                }
            }
        }
    }
    if(an) {
        // Two files of five roof monitors on the raised auditorium block.
        for (let i=0;i<5;i++) for(const t of [-22,-33]) {
            const [u,v]=local(23+i*8,t);
            const rot=-Math.atan2(dz,dx);
            mb.box(u,b.h,v,4.65,1.65,6.8,rot,rgb('#8596a0'));
            mb.box(u,b.h+1.65,v,4.84,.14,6.96,rot,trim);
            for(const side of [-1,1]) for(const s of [-2.25,0,2.25]) {
                detail.box(u+dx*s-dz*side*3.4,b.h,v+dz*s+dx*side*3.4,.12,1.65,.13,rot,trim);
            }
        }
    } else {
        for (const [s,t,height] of [[4.2,9,3.26],[7,7,2.42],[11,12,3.15],[14,8,2.3]]) {
            const [u,v]=local(s,t);
            detail.box(u,b.h,v,.08,height,.08,0,metal);
            detail.box(u+.1,b.h+height-1.24,v,.23,1.26,.15,0,trim);
        }
    }
    return {faces:low.faces.concat(top.faces),walls:[],wallNormals:[],bands,
        heightAt(u,v,r) { return top.heightAt(u,v,r) ?? low.heightAt(u,v,r); }};
}

const runs={
    w458458369: [7,645.74,-526.37,6.4,'mansard'],
    w529355520: [4,685.11,-491.48,9.21,'house'],
    w539570307: [4,700.95,-475.63,4.65,'corner'],
    w784590439: [6,640.46,-467.69,5.35,'exchange'],
    w529355536: [4,639.47,-460.38,12.35,'silo'],
    w529355522: [4,689.40,-421.58,4.61,'gate'],
    w399596702: [8,684.52,-385.95,8.3,'barracks'],
    w1217774934:[10,-509.8,273.8,9.65,'jg'],
    w191047731:[8,-446.1,232.5,10.2,'jd'],
    w191047730:[17,-460.7,269.1,7.35,'jh'],
    w1217774935:[9,-514.3,262.8,12.65,'je'],
    w28240564:[8,-316.6,164.6,10.6,'gym'],
};
export function emitGrozavestiWall(b,k,mb,detail,face,wall) {
    if (emitYardWall(b,k,mb,detail,face,wall,facade)) return true;
    const spec=runs[b.sourceId];
    if (!spec || b.minH || b.assembly || b.overlapCut ||
        b.holes?.length || b.passages?.length || b.sourceColour || b.sourceRoofColour ||
        b.ring.length!==spec[0] || Math.hypot(b.ring[0][0]-spec[1],b.ring[0][1]-spec[2])>.11 ||
        Math.abs(face.h-spec[3])>.01) return false;
    if (spec[4]==='mansard' ? b.levels!==2 || b.roofProfile?.shape!=='mansard' : !b.reviewedHeight) return false;
    const {ax,az,bx,bz,L,h,y0,nx,nz}=face,kind=spec[4];
    const {box,panel,pane,ribbon}=facade(mb,detail,b,k,face);
    const belt=shadeRgb(wall,.8);
    mb.wall(ax,az,bx,bz,y0,h,nx,nz,wall,0,L/5,0,h/5,TILE.plain+16*6);
    if (L<=1) return true;
    if(kind==='jg'||kind==='jd'||kind==='jh'||kind==='gym'||kind==='je') {
        const spine=kind==='je',gym=kind==='gym', low=kind==='jh';
        const bays=Math.max(1,Math.round(L/(spine?2.85:4.75)));
        const rows=spine?3:low?2:1;
        const base=gym ? 3.65 : low||spine ? .58 : 1.24;
        const top=h-(spine ? .4 : low ? .78 : gym ? 1.9 : 2.8);
        box(0,L,h-.32,h,.16,belt,mb);
        if(L<3.4) return true;
        if(kind==='jg' && k===1) {
            // The west face is a solid end wall with a narrow strip of glass.
            ribbon(.35,L-.35,h-2.1,h-.6,bays*2);
            return true;
        }
        for(let j=0;j<rows;j++){
            const step=(top-base)/rows, y=base+j*step;
            ribbon(.23,L-.23,y+.15,y+step-.3,bays*2,.055,spine?trim:rgb('#aebcc0'));
            if(!spine) panel(.21,L-.21,y+step*.48,y+step*.48+.09,.083,trim);
            if(j>0)box(.01,L-.01,y-.26,y+.14,.165,wall,mb);
        }
        // The slender vertical concrete blades line the lawn west of JE.
        for(let j=1;j<bays;j++) {
            const x=L*j/bays;
            box(x-.104,x+.104,base,spine?h:top,spine && k===6 ? .82 : .18,trim,mb);
        }
        return true;
    }
    const dark=rgb('#6d5348');
    box(0,L,.12,.67,.08,belt,mb);
    box(0,L,h-.26,h,.25,belt,mb);
    if(kind==='mansard') {
        panel(0,L,.24,3.28,.035,rgb('#a55c46'));
        const n=Math.max(1,Math.round(L/3.3));
        for(let i=0;i<n;i++) {
            const x=(i+.5)*L/n, w=Math.min(.8,L/n*.35);
            if(k===1 && i===2)panel(x-w,x+w,.25,2.91,.066,dark);
            else pane(x-w,x+w,.93,2.86,.069);
            pane(x-w,x+w,4,5.87,.071);
        }
        box(.02,L-.02,3.22,3.42,.13,trim,mb);
    } else if(kind==='corner') {
        if(k===1 || k===2){
            // A small window beside the blank advertising panel at the crossing.
            if(k===1) {
                pane(L*.63,L*.71,1.79,2.84,.06);
                box(.3,L*.54,1.2,3.91,.15,metal,mb);
                panel(.42,L*.54-.12,1.32,3.79,.18,trim);
            } else ribbon(1,L-1,.87,3.15,3);
        }
    } else if(kind==='house') {
        for(const [row,y] of [1.1,4.38,7.32].entries()) {
            const n=row===2?3:4;
            for(let j=0;j<n;j++){
                const x=L*(j+.5)/n;
                pane(x-.77,x+.77,y,y+(row===2?1.2:1.85),.05);
                box(x-.9,x+.9,y-.13,y,.18,belt);
            }
        }
    } else if(kind==='gate'){
        for(let j=0;j<4;j++){
            const x=(j+.5)*L/4;
            box(x-.135,x+.135,.51,h-.3,.13,dark,mb);
            box(x-.23,x+.23,h-.96,h-.82,.17,dark);
        }
        box(0,L,h-1.06,h-.97,.11,dark,mb);
    } else if(kind==='exchange') {
        const n=Math.round(L/3.1);
        box(0,L,h-.5,h-.37,.19,trim,mb);
        if(k===1)for(let j=0;j<n;j++){
            const x=L*(j+.5)/n;
            if(j===4) panel(x-.76,x+.76,.23,3.43,.045,dark);
            else pane(x-.64,x+.64,1.03,3.34,.05);
            for(const sg of [-1,1]){
                const p=x+sg*.77;
                box(p-.09,p+.09,.86,3.46,.15,trim);
            }
            box(x-.98,x+.98,.81,1,.19,belt);
            // Shallow segmental hood, laid out as a fan of quadrilaterals.
            const arc=(i,r)=>{const a=Math.PI*i/10, u=x+r*Math.cos(a),y=3.4+.45*r*Math.sin(a);
                return [ax+(bx-ax)*u/L+nx*.11,y,az+(bz-az)*u/L+nz*.11];};
            for(let i=0;i<10;i++) detail.face4(arc(i,.7),arc(i,.92),arc(i+1,.92),arc(i+1,.7),trim,[nx,0,nz]);
        }
    } else if(kind==='silo'){
        for(const y of [3.25,6.25,9.42])box(0,L,y,y+.15,.1,belt,mb);
        if (k===0 || k===2) {
            for(let i=0;i<8;i++) {
                const x=L*(i+.5)/8;
                for(const y of [1.33,4.24,7.36])pane(x-.49,x+.49,y,y+1.45,.06);
                panel(x-.66,x+.66,10.14,11.19,.055,shade);
                if(i>0)box(x-L/16-.12,x-L/16+.12,.56,h-.32,.1,belt);
            }
            if(k===0)box(2,L-2,4,4.23,1.6,dark,mb);
        }
    } else if(kind==='barracks') {
        box(0,L,3.98,4.16,.12,belt,mb);
        const n=Math.round(L/3.45);
        for(let i=0;i<n;i++) {
            const x=L*(i+.5)/n;
            for(const y of [1.3,5.06]) {
                panel(x-.89,x+.89,y-.11,y+2.29,.042,shadeRgb(wall,1.07));
                pane(x-.73,x+.73,y,y+2.13,.087);
                box(x-.84,x+.84,y-.13,y,.21,trim);
                box(x-.8,x+.8,y+1.51,y+1.60,.14,trim);
            }
        }
    }
    return true;
}

// JD and JG have independent rows of roof lights. The long axes are at
// right angles. Check the full pad before submitting it to the roof batch.
export function campusRoofLights(b,roof) {
    const jd=b.sourceId==='w191047731';
    if (!jd && b.sourceId!=='w1217774934') return 0;
    const [n,x,z,h]=runs[b.sourceId];
    if (!b.reviewedHeight || b.h!==h || b.roofProfile?.shape!=='flat' ||
        b.ring.length!==n || b.holes?.length || b.sourceRoofColour ||
        Math.hypot(b.ring[0][0]-x,b.ring[0][1]-z)>.11) return 0;
    const [a,c]=b.ring[jd?0:2], dx=.966, dz=.259, rot=-Math.atan2(dz,dx);
    const at=(u,v)=>[a+dx*u+dz*v,c+dz*u-dx*v];
    let count=0;
    for(let j=0;j<(jd?6:7);j++)for(let side=0;side<2;side++){
        const u=jd?10.8+j*5.64:12+side*13.4, v=jd?11+side*7:3.8+j*5.85;
        if (![-1,1].every(s=>[-1,1].every(t=>pointInPolygon(...at(u+s*2.41,v+t*2.01),b.ring)))) continue;
        const [px,pz]=at(u,v);
        roof.box(px,h,pz,4.8,.45,4,rot,metal);
        roof.box(px,h+.45,pz,4.42,.68,3.66,rot,rgb('#909e9f'));
        count++;
    }
    return count;
}
