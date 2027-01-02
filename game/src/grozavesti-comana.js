// Strada Comana 3 and 3A. Plans, photographs and estimates in research/grozavesti-comana.md.
import { rgb, shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { TILE } from './world-shared.js';
import { wallTools } from './grozavesti-entrances.js';

const plans={
    w1465185449:[12.36,4,'flat',12.36,16,
        [[980.8592,-1257.4808],[988.2666,-1251.0907],[996.3496,-1260.7147],[988.823,-1267.1715]]],
    w1465185448:[10.06,3,'gabled',9.47,48,
        [[984.4596,-1271.15],[980.4141,-1266.3825],[978.753,-1267.7939],[971.0276,-1258.7033],
            [976.3924,-1254.158],[988.1633,-1268.0161]]]
};
const matches=(b,ring)=>b.ring.length===ring.length &&
    ring.every(([x,z],i)=>Math.abs(b.ring[i][0]-x)<.0001 && Math.abs(b.ring[i][1]-z)<.0001);
const iron=rgb('#222932'), zinc=rgb('#454955'), white=rgb('#d6dbe2'), pane=rgb('#53687a');
const grey=rgb('#8f9090'), dark=rgb('#302e2f');
const mix=([x,z],[u,v],f)=>[x+(u-x)*f,z+(v-z)*f];

// First and last point always run left to right when looking at the face.
function frame(a,b,mb,detail) {
    const [ax,az]=a,[bx,bz]=b, L=Math.hypot(bx-ax,bz-az), nx=(az-bz)/L, nz=(bx-ax)/L;
    const bar=(u,y,h,reverse)=>{
        const x=ax+(bx-ax)*u/L+.022*nx, z=az+(bz-az)*u/L+.022*nz;
        const dx=.012*(bx-ax)/L, dz=.012*(bz-az)/L;
        detail.wall(x-dx,z-dz,x+dx,z+dz,y,y+h,nx,nz,iron);
        if (reverse) detail.wall(x-dx,z-dz,x+dx,z+dz,y,y+h,-nx,-nz,iron);
    };
    return {L,bar,...wallTools(mb,detail,{ax,az,bx,bz,nx,nz,L})};
}
function rail({L,box,bar},y,terrace=false) {
    const ht=.95;
    for (const h of [y+.054,y+ht-.048]) box(L/2,h,L,.042,.045,iron);
    // The narrow pickets are batched quads. A player can see both faces
    // on the accessible terrace, only the outer face of the loggias.
    const n=Math.ceil(L/.165);
    for (let j=0;j<n;j++) bar((j+.5)*L/n,y,ht,terrace);
}

function office(b,mb,detail,col,y0) {
    // The rear is 15 cm narrower than the street edge. Interpolate between
    // both OSM ends so that the driveway void, balcony returns and roof meet.
    const [d,c,a,f]=b.ring;
    const p=(x,z)=>mix(mix(a,f,x),mix(c,d,x),z);
    const rect=(x,u,z,v)=>[p(x,z),p(u,z),p(u,v),p(x,v)];
    const side=(x,z,u,v)=>frame(p(x,z),p(u,v),mb,detail);
    const row=(x,u,z)=>side(x,z,u,z);
    const skin=(x,u,z,y,h,t)=>{const w=row(x,u,z);w.panel(0,w.L,y,h,t);};
    const floor=(x,u,z,v,y,t,under=false)=>{
        const points=rect(x,u,z,v).map(([xx,zz])=>[xx,y,zz]);
        mb.face4(...points,t,[0,under?-1:1,0]);
    };
    const unlit=shadeRgb(white,.53);
    const top=9.69, left=.628, right=.941, ceiling=2.97;
    const street=row(0,1,0);
    for (const sideWall of [side(0,1,0,0),side(1,0,1,1)]) sideWall.panel(0,sideWall.L,y0,top,col,0,TILE.plain);

    // The plans show a private vehicle passage through the right-hand bay,
    // with a side entrance. The road graph is intentionally unchanged.
    skin(0,left,0,y0,ceiling,col);
    skin(right,1,0,y0,ceiling,col);
    skin(left,0,1,y0,ceiling,white);
    skin(1,right,1,y0,ceiling,white);
    for (const jamb of [side(left,0,left,1),side(right,1,right,0)]) {
        jamb.panel(0,jamb.L,y0,ceiling,unlit,0,TILE.plain);
        jamb.box(jamb.L/2,y0,jamb.L,.155,.048,zinc);
    }
    const jamb=side(left,0,left,1);
    jamb.panes(3.13,4.24,y0,2.38,1,1,iron,.026);
    jamb.box(4.09,1.03,.044,.38,.074,white,.134,detail);
    floor(left,right,0,1,ceiling,unlit,true);
    floor(left,right,0,1,y0+.012,rgb('#827e79'));
    street.panes(.78,street.L*.31,.25,2.76,3,1,pane,.039);
    street.box(street.L*.955,.36,.34,.54,.057,grey);
    street.panel(.926*street.L,.969*street.L,.865,.95,white,.045);

    function balcony(x,u,z,v,y,h) {
        const back=row(x,u,v);
        back.panel(0,back.L,y,h,unlit);
        if (u>x) back.panes(.225,back.L-.22,y+.04,h-.16,3,1,pane,.027);
        else {
            back.panel(.225,back.L-.22,y+.04,h-.16,pane,.027,TILE.glass);
            for (const f of [.33,.67]) back.panel(f*back.L-.033,f*back.L+.033,y+.04,h-.16,iron,.05);
        }
        const dir=Math.sign(u-x);
        // The rear has a continuous balcony, without party walls at the jogs.
        const start=u>x || x===.971 ? z : .918, end=u>x || u===.029 ? z : .918;
        if (start!==v) { const w=side(x,start,x,v); w.panel(0,w.L,y,h,unlit); }
        if (end!==v) { const w=side(u,v,u,end); w.panel(0,w.L,y,h,unlit); }
        floor(x,u,z,v,y,grey);
        floor(x,u,z,v,h,shadeRgb(col,1.32),true);
        rail(row(x+.006*dir,u-.006*dir,z+.007*dir),y);
    }
    function core(y,h) {
        const L=street.L;
        street.panel(.343*L,.628*L,y,h,iron,.008);
        street.panel(.444*L,.528*L,y+.055,h-.092,rgb('#7792ae'),.031,TILE.glass);
        street.box(.486*L,h-.51,.086*L,.064,.069,iron,.065);
        for (const x of [.343,.528]) {
            street.box((x+.05)*L,y,L*.1,h-y,.136,white,.056);
            street.panel((x+.049)*L,(x+.051)*L,y,h,grey,.13);
            for(const at of [y+.56,h-.58]) street.panel(x*L,(x+.1)*L,at,at+.015,grey,.132);
        }
    }
    core(y0,ceiling);
    // Two paired loggias flanking a white stair core. The courtyard side
    // has one long balcony with the plan's deeper central recess.
    for (const [y,h] of [[3.4,6.08],[6.54,9.19]]) {
        for (const [x,u] of [[0,.046],[.343,.628],[.953,1]]) skin(x,u,0,y,h,col);
        core(y,h);
        balcony(.046,.343,0,.092,y,h);
        balcony(.628,.953,0,.092,y,h);
        for (const [x,u,v] of [[.971,.621,.918],[.621,.349,.806],[.349,.029,.918]]) balcony(x,u,1,v,y,h);
        skin(1,.971,1,y,h,col);
        skin(.029,0,1,y,h,col);
    }
    for (const [y,h] of [[ceiling,3.4],[6.08,6.54],[9.19,top]]) {
        skin(0,1,0,y,h,col);
        skin(1,0,1,y,h,col);
        street.box(street.L/2,y+.072,street.L,.055,.055,iron);
        street.box(street.L/2,h-.052,street.L,.052,.068,shadeRgb(col,1.18));
    }
    for (const u of [.021,.978]) street.box(street.L*u,y0,.094,top-y0,.124,iron);

    // The top floor steps back at the two opposite corners of the plan.
    // Split the roof on the same lines used for wall faces and collision.
    const setback=.215, rear=.735, split=.70, back=.35;
    const upper=[p(0,setback),p(split,setback),p(split,0),f,p(1,rear),p(back,rear),p(back,1),c];
    const frontDeck=rect(0,split,0,setback), backDeck=rect(back,1,rear,1);
    for (let k=0;k<upper.length;k++) {
        const w=frame(upper[k],upper[(k+1)%upper.length],mb,detail);
        if (k===2) continue;
        w.panel(0,w.L,top,b.h,col);
        if (k===0 || k===6) w.panes(.25,Math.min(w.L-.25,2.49),top+.03,b.h-.28,2,1,pane,.026);
        if (k===4) for (const u of [.17,.38,.53,.83]) {
            w.panel(w.L*u-.33,w.L*u+.33,top+.81,b.h-.23,iron,.025);
            w.panel(w.L*u-.28,w.L*u+.28,top+.87,b.h-.28,pane,.047,TILE.glass);
        }
    }
    const topRight=row(split,1,0);
    for (const x of [0,.847]) topRight.panel(topRight.L*x,topRight.L*(x+.153),top,b.h,col);
    topRight.panel(.153*topRight.L,.847*topRight.L,b.h-.245,b.h,col);
    balcony(split+.153*(1-split),1-.153*(1-split),0,.098,top,b.h-.245);
    rail(row(0,split,0),top,true);
    rail(side(0,setback,0,0),top,true);
    rail(row(1,back,1),top,true);
    rail(side(1,rear,1,1),top,true);
    const roof=roofMesh(upper,[],b.roofProfile,triangulate);
    const deckProfile={...b.roofProfile,totalM:top,eavesM:top};
    const decks=[frontDeck,backDeck].map(r=>roofMesh(r,[],deckProfile,triangulate));
    const at=roof.heightAt;
    roof.colours=roof.faces.map(()=>null);
    for (const deck of decks) {
        roof.faces.push(...deck.faces);
        roof.colours.push(...deck.faces.map(()=>grey));
    }
    roof.heightAt=(x,z,r=0)=>at(x,z,r)??decks[0].heightAt(x,z,r)??decks[1].heightAt(x,z,r);
    roof.bands=[{y0:0,y1:ceiling,polys:[rect(0,left,0,1),rect(right,1,0,1)]},
        {y0:ceiling,y1:top,polys:[b.ring]},{y0:top,y1:b.h,polys:[upper]}];
    return roof;
}

function neighbour(b,mb,detail,col,y0) {
    const h=b.roofProfile.eavesM;
    for (const [k,a] of b.ring.entries()) {
        const {panel,box,panes,L}=frame(a,b.ring[(k+1)%b.ring.length],mb,detail);
        panel(0,L,y0,h,col,0,TILE.plain);
        if (k!==5) continue;
        const x=L*.513;
        for (const [y,high] of [[1.24,2.59],[4.45,5.79],[7.03,8.97]]) {
            const span=y>7 ? 1.33 : 1.23;
            panel(x-.5*span-.067,x+.5*span+.067,y-.065,high+.063,shadeRgb(col,1.23),.016);
            panes(x-.5*span,x+.5*span,y,high,2,1,y<2 ? dark : pane,.035);
            box(x,y-.064,span+.157,.075,.174,zinc);
        }
        for (let j=0;j<7;j++) box(x,7.05+.139*j,1.465,.032,.036,iron,.195,detail);
        for (let i=-3;i<=3;i++) box(x+.231*i,7.02,.036,.915,.039,iron,.185,detail);
        box(L-.09,y0,.087,h-y0,.092,zinc);
        box(L/2,y0,L,.39,.04,shadeRgb(col,.69));
        for (const [u,y] of [[.8,3.46],[3.4,3.48]]) box(u,y,.148,.092,.157,zinc);
    }
    return roofMesh(b.ring,[],b.roofProfile,triangulate);
}

export function emitComana(b,mb,detail,col,y0) {
    const plan=plans[b.sourceId], p=b.roofProfile;
    if (!plan || b.skip || !b.reviewedHeight || !b.reviewedNoShopfront || b.style!=='plain' || b.minH ||
        b.sourceColour || b.sourceRoofColour || b.sourceSurface || b.assembly || b.overlapCut ||
        b.passages?.length || b.passageSolids || b.holes?.length) return null;
    const [h,levels,shape,eaves,flags,ring]=plan;
    if (b.h!==h || b.levels!==levels || p?.totalM!==h || p.shape!==shape || p.eavesM!==eaves ||
        b.flags!==flags || !matches(b,ring)) return null;
    return levels===4 ? office(b,mb,detail,col,y0) : neighbour(b,mb,detail,col,y0);
}

// Only the Comana end of this property has peach render. Keep the existing
// commercial survey from the opposite street on the remaining walls.
const corner=[[997.0014,-1259.8035],[983.4979,-1243.4448],[992.3518,-1236.1657],
    [995.5151,-1239.9997],[991.7478,-1243.1003],[1002.0801,-1255.6138]];
export function comanaReturn(b) {
    return b.sourceId==='w620442550' && !b.skip && !b.sourceColour && !b.sourceRoofColour && !b.minH &&
        !b.sourceSurface && !b.assembly && !b.overlapCut && !b.passages?.length && !b.holes?.length &&
        b.flags===16 && b.h===6.4 && b.roofProfile?.shape==='flat' && b.roofProfile.heightSource==='style estimate' &&
        matches(b,corner);
}
export function emitComanaReturn({mb,panel,box,panes,detail},{ax,az,bx,bz,L,nx,nz,h,y0}) {
    const cream=rgb('#d4c7ae'), x=L*.616;
    panel(0,L,y0,h,rgb('#ac8e74'),0,TILE.plain);
    box(L/2,h-.13,L,.13,.36,rgb('#674539'));
    box(L/2,h-.34,L,.197,.137,cream);
    for (let i=0;i<30;i++) box((i+.5)*L/30,h-.32,.08,.145,.055,rgb('#9e907e'),.146,detail);
    box(L-.09,y0,.087,h-y0,.107,zinc);
    box(L/2,y0,L,.44,.072,rgb('#77635a'));
    panel(x-.62,x+.62,1,2.29,white,.028);
    panes(x-.55,x+.55,1.06,2.23,2,1,iron,.049);
    const y=4.67,r=.72, normal=[nx,0,nz];
    panel(x-r-.119,x+r+.119,3.44,y,cream,.025);
    panes(x-r,x+r,3.52,y,2,1,pane,.055);
    box(x,3.405,1.83,.113,.221,cream);
    box(x,y-.041,1.48,.067,.149,dark);
    const point=(t,rad,offset)=>[ax+(bx-ax)*(x+rad*Math.cos(t))/L+nx*offset,y+rad*Math.sin(t),
        az+(bz-az)*(x+rad*Math.cos(t))/L+nz*offset];
    for (let i=0;i<16;i++) {
        const a=i*Math.PI/16,c=(i+1)*Math.PI/16;
        mb.face4(point(a,r,.078),point(a,r+.119,.078),point(c,r+.119,.078),point(c,r,.078),cream,normal);
        mb.face3(point(0,0,.058),point(a,r,.058),point(c,r,.058),pane,normal);
    }
}
