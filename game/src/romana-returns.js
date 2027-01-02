// See research/romana-returns.md. Points follow the order of the source ways.
// Only complete, surveyed outlines can use these elevations.
import { rgb, shadeRgb } from './geobuild.js';
import { signedArea, TILE } from './world-shared.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';

const sites = {
    w437256700: { height:25, top:18.6, draw:manu,
        outline:[[-41.96,-60.47],[-25.55,-28.59],[-11.86,-35.63],[-28.27,-67.49]] },
    w241942889: { height:18.4, top:13.25, draw:michelet, outline:[[671.4,484.97],[678.22,528.8],[686.31,527.1],
        [686.31,514.54],[685.68,504.33],[683.75,492.84],[681.16,482.01]] },
    w860294476: { height:19, top:16.45, draw:monetariei,
        outline:[[-665.81,-711.1],[-657.28,-716.63],[-651.7,-708.07],[-660.24,-702.53]] },
    w1449310960: { height:10, top:10, draw:moneasa, outline:[[339.25,-83.05],[337.32,-71.56],
        [346.22,-70.01],[347.02,-75.1],[350.32,-74.67],[350.82,-77.96],[348.02,-78.39],[348.64,-81.44]] },
    w245083649: { height:7, top:5.92, draw:povernei,
        outline:[[177.97,-196.4],[184.35,-196.77],[188.21,-188.35],[191.1,-168.99],[185.44,-168.14]] },
    w522204518: { height:22, top:22, draw:mendeleev,
        outline:[[393.86,440.62],[411.98,439.94],[412.22,449.51],[394.14,450.08],[393.1,451.27],[379.23,455.06],
            [378.81,453.91],[377.49,453.83],[376.11,451.92],[375.95,450.4],[376.88,449.25],[378.39,448.92],
            [378.62,447.15],[393.98,443.31]] },
};

const graphite=rgb('#303339'), chalk=rgb('#dfdcd1'), stone=rgb('#afa898'), steel=rgb('#767b81');
const panes=[rgb('#89a0af'),rgb('#9db1b8'),rgb('#7a93a1'),rgb('#8b9fa9')];

// Local X runs left to right as seen from the pavement. Positive depth
// projects outwards, whatever the winding or angle of this particular way.
function elevation(mb,trim,a,b) {
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const dx=(b[0]-a[0])/L, dz=(b[1]-a[1])/L, nx=-dz, nz=dx, yaw=Math.atan2(nz,-nx);
    const point=(x,y,d=0)=>[a[0]+dx*x+nx*d,y,a[1]+dz*x+nz*d];
    function panel(x,y,w,h,col,d=.04,tile=TILE.plain) {
        const p=point(x-w/2,y,d), q=point(x+w/2,y,d);
        mb.wall(p[0],p[2],q[0],q[2],y,y+h,nx,nz,col,0,w/3,0,h/3,tile);
    }
    function box(x,y,w,h,d,col,off=0) {
        const p=point(x,y,off+d/2);
        trim.box(p[0],p[1],p[2],d,h,w,yaw,col);
    }
    function glass(x,y,w,h,col,d) {
        const p=point(x-w/2,y,d),q=point(x+w/2,y,d);
        // Stay inside one pane of the reflective office tile. The real
        // muntins divide the panes and need no second set of texture frames.
        mb.wall(p[0],p[2],q[0],q[2],y,y+h,nx,nz,col,.012,.238,.072,.423,TILE.glass+13*16);
    }
    function window(x,y,w,h,cols,frame=graphite,seed=0,d=.06,sill=true) {
        panel(x,y,w,h,frame,d);
        const step=(w-.055)/cols;
        for (let j=0;j<cols;j++) glass(x+(j-(cols-1)/2)*step,y+.07,step-.055,h-.14,panes[(j+seed)&3],d+.031);
        if (sill) box(x,y-.06,w+.08,.072,d+.106,frame);
    }
    // Chord by chord, with a true reveal and caps, so the projected
    // fascia remains solid from the street, overhead and side views.
    function bow(x,y,width,h,depth,col,segments,off=0) {
        const at=(i,v)=>point(x+width*(i/segments-.5),v,off+.045+depth*Math.sin(i*Math.PI/segments));
        const lo=point(x,y,off), hi=point(x,y+h,off);
        for (let i=0;i<segments;i++) {
            const p=at(i,y),q=at(i+1,y),top=at(i+1,y+h),left=at(i,y+h);
            const len=Math.hypot(p[2]-q[2],q[0]-p[0]);
            trim.face4(p,q,top,left,col,[(p[2]-q[2])/len,0,(q[0]-p[0])/len]);
            trim.face3(lo,p,q,col,[0,-1,0]);
            trim.face3(hi,top,left,col,[0,1,0]);
        }
    }
    return {L,point,nx,nz,panel,box,window,bow,glass};
}

function edges(r,mb,trim) {
    const flip=signedArea(r)>0;
    return r.map((a,i)=>{
        const b=r[(i+1)%r.length];
        return flip ? elevation(mb,trim,b,a) : elevation(mb,trim,a,b);
    });
}

// The perimeter, inset terraces and penthouse share the same XZ rings for
// the triangles and roof-contact query. No full lid hidden under the steps.
function setbacks(b,mb,trim,steps) {
    let ring=b.ring, base=0;
    const meshes=[];
    for (const {top,inset,col,draw} of steps) {
        const terrace=roofMesh(ring,inset?[inset]:[],{...b.roofProfile,totalM:top,eavesM:top},triangulate);
        meshes.push(terrace);
        if (base && draw) draw(edges(ring,mb,trim),base,top);
        else if (base) for (const s of edges(ring,mb,trim)) {
            s.panel(s.L/2,base,s.L,top-base,col,0);
            s.box(s.L/2,top-.13,s.L+.08,.13,.18,graphite);
            if (s.L>3.2) s.window(s.L/2,base+.36,s.L-.64,top-base-.68,Math.ceil(s.L/1.5));
        }
        ring=inset;
        base=top;
    }
    return {faces:meshes.flatMap(m=>m.faces),walls:[],wallNormals:[],heightAt(x,z,r=0) {
        for (let j=meshes.length-1;j>=0;j--) {
            const y=meshes[j].heightAt(x,z,r);
            if (y!=null) return y;
        }
        return null;
    }};
}

export function emitRomanaReturns(b,mb,trim,col) {
    const plan=sites[b.sourceId], p=b.roofProfile;
    if (!plan || !p || !b.reviewedHeight || b.sourceColour || b.sourceRoofColour || b.minH || b.assembly ||
        b.holes?.length || b.overlapCut || b.passages?.length || b.passageSolids || !b.reviewedNoShopfront ||
        (b.flags&1) || b.h!==plan.height || p.totalM!==plan.height ||
        (plan.draw===povernei ? p.shape!=='hipped' || p.eavesM!==plan.top : p.shape!=='flat') ||
        b.ring.length!==plan.outline.length ||
        b.ring.some(([x,z],i)=>Math.hypot(x-plan.outline[i][0],z-plan.outline[i][1])>.04)) return null;
    const sides=edges(b.ring,mb,trim);
    for (const f of sides) f.panel(f.L/2,0,f.L,plan.top,col,0);
    return plan.draw(sides,col,b,mb,trim) || roofMesh(b.ring,[],p,triangulate);
}

// The two neighbouring seven-storey ways have explicit OSM levels.
// Retain their source roofs, POI signs, shop geometry and unobserved walls.
const frontage = {
    w171045127: { // west and courtyard walls of the main office
        1:[357.78,381.78,377.32,445.74],
        6:[389.81,430.74,373.67,377.07],
    },
    w161116568: {3:[382.8,486.79,413.53,478.45]},
};

export function emitMendeleevWall(b,k,mb,trim,col,y0=.18) {
    const ref=frontage[b.sourceId]?.[k];
    if (!ref || b.minH || b.levels!==7 || Math.abs(b.h-22.4)>1e-6 || b.sourceColour || b.holes?.length ||
        b.assembly || b.passages?.length || b.overlapCut || (b.flags&1)) return false;
    const a=b.ring[k],z=b.ring[(k+1)%b.ring.length];
    if (!a || Math.hypot(a[0]-ref[0],a[1]-ref[1],z[0]-ref[2],z[1]-ref[3])>.05) return false;
    const f=elevation(mb,trim,a,z), L=f.L;
    f.panel(L/2,y0,L,b.h-y0,col,0);
    if (b.sourceId==='w171045127') {
        const count=k===1?17:14, step=L/count, start=k===1?1:0;
        const green=rgb('#5c736c'), limestone=shadeRgb(col,1.46);
        for (let row=start;row<7;row++) {
            const y=.61+3.1*row;
            f.panel(L/2,y-.42,L,.62,green,.036);
            for(let i=0;i<count;i++) {
                const x=(i+.5)*step;
                f.window(x,y+.24,step-.32,2.08,3,chalk,row+i,.078,false);
                if ((row*5+i*3)%7===2) f.box(x+.36,y-.36,.75,.5,.3,stone,.051);
            }
            f.panel(L/2,y+1.68,L,.071,chalk,.13);
        }
        for(let i=0;i<=count;i++) f.box(step*i,start*3.1,.19,22-start*3.1,.24,limestone);
        if(start) {
            f.box(L/2,3.01,L,.28,.47,graphite);
            f.panel(L/2,.29,L,2.72,graphite,.057);
            for(let i=0;i<count;i++) f.window((i+.5)*step,.24,step-.5,2.52,3,steel,i,.093,false);
        }
    } else {
        // South return of no. 17. Enclosed side balconies, recessed loggias
        // and the narrower stair stack read separately from the windows.
        const concrete=shadeRgb(col,.78);
        for(let row=0;row<4;row++) {
            const y=3.94+row*3.24;
            for(let i=0;i<5;i++) f.window(5.05+4.61*i,y,i===0 || i===4?3.79:2.2,2.4,i===0 || i===4?3:2,stone,i+row);
            f.box(5.05,y-.18,4.03,.99,.48,concrete);
            f.box(23.45,y-.12,4.14,.23,.29,concrete);
        }
        for(let i=0;i<2;i++) {
            f.box(L/2,16.17+i*3,L,.25,.29,stone);
            f.window(L/2,16.89+i*3,L-7.2,1.39,12);
        }
        for(let i=0;i<6;i++) f.window(1.35,3.59+2.92*i,1.72,1.95,2,chalk,i);
        f.box(L/2,3.06,L,.22,.42,concrete);
        for(let j=0;j<8;j++) f.window((j+.5)*L/8,.2,L/8-.38,2.67,3);
    }
    return true;
}

// General Gheorghe Manu, ARCEN 4169. The grey-green box stops short
// of the glass crown. The entrance and the gated side are on the right.
function manu(s,col,b,mb,trim) {
    const f=s[3], west=s[0], seam=shadeRgb(col,.64), dark=rgb('#38484c');
    const turquoise=rgb('#75aeb2'), blue=rgb('#7995a7'), joint=rgb('#405358');
    const split=11.22, fin=.83, shoulder=18.6;
    function curtain(face,a,z,lo,hi,n,rows,tint) {
        const step=(z-a)/n, dh=(hi-lo)/rows;
        face.panel((a+z)/2,lo,z-a,hi-lo,joint,.044);
        for (let i=0;i<n;i++) {
            const x=a+(i+.5)*step;
            face.glass(x,lo+.025,step-.047,hi-lo-.05,shadeRgb(tint,1-.046*(i%3)),.075);
        }
        for (let j=1;j<rows;j++) face.panel((a+z)/2,lo+j*dh-.024,z-a,.048,joint,.11);
    }
    // The two glass colours meet over the deep, dark entry. The steps
    // and projecting canopy leave the doors behind the plane of the piers.
    f.panel(f.L/2,0,f.L,4.52,dark,.017);
    curtain(f,3.21,split,.82,4.52,5,3,shadeRgb(turquoise,.53));
    f.box(7.21,.03,8,.78,.12,steel);
    f.window(1.55,.06,2.86,3.28,3,dark,2,.092,false);
    f.window(12.88,.82,2.59,2.6,3,graphite,0,.059,false);
    for(const x of [11.29,14.46]) f.box(x,.03,.22,4.5,.61,dark);
    for(let i=0;i<5;i++) f.box(12.87,i*.161,2.96,.161,1.28-i*.219,stone);
    f.box(12.87,3.66,3.56,.15,1.12,graphite);
    f.box(f.L-fin/2,0,fin,shoulder,.43,col);
    curtain(f,8.33,split,4.52,shoulder,3,15,turquoise);
    curtain(f,split,f.L-fin,4.52,shoulder,3,15,blue);
    // Five narrow vent slots with real projecting hoods and panel joints.
    f.box(4.22,4.47,8.44,shoulder-4.47,.84,col);
    for(let i=1;i<6;i++) f.panel(8.44*i/6,4.48,.022,14.1,seam,.862);
    for(let i=0;i<5;i++) {
        const y=5.06+2.8*i;
        for(const dy of [-.53,.82,1.82]) f.panel(4.22,y+dy,8.44,.024,seam,.865);
        f.panel(3.12,y,5.58,.73,graphite,.893);
        for(let j=0;j<3;j++) f.box(3.12,y+.095+j*.182,5.54,.047,.123,dark,.88);
        f.box(3.12,y+.62,5.92,.29,.56,col,.83);
    }
    // The narrow west windows line up above the drive. Farther back,
    // the dark three-storey bay sits next to the red property fence.
    const returnPanels=(face,lo,hi)=>{
        for(let x=1.47;x<11;x+=1.47) face.panel(x,lo,.022,hi-lo,seam,.027);
        for(let y=lo+1.5;y<hi;y+=1.5) face.panel(5.52,y,11.04,.024,seam,.03);
    };
    returnPanels(west,0,shoulder);
    for(let j=0;j<4;j++) west.window(3.07,2.1+4.15*j,.41,2.42,1,dark,1,.063,false);
    west.box(8.16,0,4.64,11.31,.56,shadeRgb(col,.54));
    for(let j=0;j<3;j++) west.window(7.64,1.52+j*3.89,3.25,1.35,3,dark,j,.583,false);
    for(let i=1;i<8;i++) west.panel(8.16,i*1.41,4.64,.025,graphite,.574);

    const inset=[[2.1,.31],[f.L-.22,.31],[f.L-.22,34.2],[2.1,34.2]].map(([x,d])=>{
        const [u,,v]=f.point(x,0,-d);
        return [u,v];
    });
    function crown(t,lo,hi) {
        for(const face of t) {
            face.panel(face.L/2,lo,face.L,hi-lo,col,0);
            face.box(face.L/2,hi-.1,face.L,.1,.12,steel);
        }
        const g=t[0], side=t[1];
        curtain(g,.32,split-2.1,lo,hi-.1,8,8,turquoise);
        curtain(g,split-2.1,g.L-fin,lo,hi-1.3,3,6,blue);
        g.panel(g.L-2.04,hi-1.3,2.42,1.16,steel,.055);
        returnPanels(side,lo,hi);
        for(let j=0;j<2;j++) for(const x of [6.2,9.48])
            side.window(x,lo+.58+j*2.89,2.57,1.34,2,dark,j);
    }
    return setbacks(b,mb,trim,[{top:shoulder,inset},{top:b.h,draw:crown}]);
}

// Jules Michelet. The east glass return, the panelled front and the
// red-brown west side are three distinct elevations of one narrow lot.
function michelet(s,col,b,mb,trim) {
    const f=s[6], blue=rgb('#477291'), bronze=rgb('#95766a');
    const seam=shadeRgb(col,.69);
    f.panel(f.L/2,0,f.L,3.54,graphite,.015);
    f.window(4.9,.08,6.4,2.95,6,graphite,1);
    for (const x of [1.05,8.72]) f.box(x,0,.54,3.45,.31,graphite);
    f.box(f.L/2,3.29,f.L,.22,.45,graphite);
    f.panel(6.98,3.5,6.42,9.75,col,.13);
    for (let j=0;j<6;j++) f.panel(7,3.57+1.6*j,6.35,.034,seam,.158);
    for (let j=0;j<3;j++) {
        const y=4.02+j*3.11;
        f.window(6.95,y,4.72,1.78,6,graphite,j,.203);
        f.panel(6.95,y+.59,4.72,.07,graphite,.27);
    }
    for (const x of [6.17,7.74]) f.box(x,3.33,.21,9.92,.34,blue);
    // Projected curtain wall. Each facet has its own normal and the
    // vertical framing follows the curve into the long side.
    const at=(i,h)=>f.point(.07+3.73*i/9,h,.14+.64*Math.sin(Math.PI*i/9));
    for (let i=0;i<9;i++) {
        const p=at(i,0),q=at(i+1,0);
        const g=elevation(mb,trim,[p[0],p[2]],[q[0],q[2]]);
        g.glass(g.L/2,3.47,g.L,9.77,shadeRgb(panes[(i+1)%4],1.38),0);
        g.box(.015,3.47,.033,9.77,.034,graphite);
        for (let h=3.5;h<13.23;h+=1.055) g.panel(g.L/2,h,g.L,.046,graphite,.031);
        for (const y of [3.47,13.24]) {
            const c=f.point(1.92,y,.09);
            trim.face3(c,at(i,y),at(i+1,y),graphite,[0,y<4?-1:1,0]);
        }
    }
    for (const i of [1,2,3,4,5]) {
        const side=s[i];
        side.panel(side.L/2,0,side.L,3.5,graphite,.013);
        side.window(side.L/2,.3,side.L-.46,2.87,Math.ceil(side.L/1.6));
        for(let j=0;j<3;j++) side.window(side.L/2,4.02+3.11*j,side.L-.59,1.78,Math.ceil(side.L/1.3),steel,j);
    }
    const west=s[0];
    west.panel(west.L/2,0,west.L,12.36,bronze,.015);
    for(let j=0;j<12;j++) {
        const x=(j+.5)*west.L/12;
        west.panel(x-.98,0,.038,12.36,seam,.048);
        if (j!==6) for(let k=0;k<3;k++) west.window(x,4.42+k*3.11,j<3?.51:1.26,1.62,1);
    }
    return setbacks(b,mb,trim,[
        {top:13.25,inset:[[672.79,485.9],[678.97,527.02],[685.54,525.8],[685.5,514.7],[684.48,503.16],[680.36,483.62]]},
        {top:16.28,col:steel,inset:[[676.25,500.32],[679.67,523.79],[684.52,523.6],[684.12,513.74],[683.32,500.1]]},
        {top:b.h,col:stone},
    ]);
}

function monetariei(s,col,b,mb,trim) {
    const f=s[2], shadow=shadeRgb(col,.54);
    // Cast reveals around four continuous ribbons, with a narrower return.
    for (const i of [0,1,2,3]) {
        const face=s[i], w=i===2?6.22:4.64;
        const left=(face.L-w)/2;
        for (let j=0;j<4;j++) {
            const y=4.52+j*3.02;
            face.panel(face.L/2,y-.13,w+.22,1.69,shadow,.02);
            face.window(face.L/2,y,w,1.47,i===2?6:4,steel,i+j,.063,false);
            face.box(face.L/2,y+1.46,w+.27,.18,.295,col);
            face.box(face.L/2,y-.23,w+.27,.19,.272,col);
        }
        for(const x of [left/2,face.L-left/2]) face.box(x,4.17,left-.07,11,.235,col);
        face.box(face.L/2,16.28,face.L+.07,.17,.1,steel);
    }
    f.window(5.21,.07,5.86,3.02,5);
    f.box(4.72,3.07,5.07,.22,1.08,graphite);
    f.panel(1.45,1.25,1.47,.27,graphite,.06);
    s[1].window(4.41,.5,6.36,2.7,4);
    // Preserve the mapped clinic POI. The normal sign pass registers and
    // renders its lettering once, on the black canopy above the doors.
    const x=f.L-2.31, y=2.91;
    f.bow(x,y,4.22,.8,1.18,graphite,12);
    f.box(x,y,3.38,.805,.97,graphite,.29);
    const [px,,pz]=f.point(x,0,1.282);
    b.monetarieiPlaque={x:px,z:pz,nx:f.nx,nz:f.nz,width:3.52,height:.7,centreY:y+.4,
        lettering:'Dr. LEVENTER CENTRE',bg:'#303339',singleLine:true};
    const inset=b.ring.map(([u,v],i)=>[u*.82+b.ring[(i+2)%4][0]*.18,v*.82+b.ring[(i+2)%4][1]*.18]);
    return setbacks(b,mb,trim,[{top:16.45,inset},{top:b.h,col}]);
}

function moneasa(s,col,bld,mb,trim) {
    const timber=rgb('#905539'), parapet=shadeRgb(col,.87);
    const left=s[2], stair=s[4], right=s[6];
    for(const face of [left,right]) {
        for (let j=0;j<2;j++) {
            face.window(face.L/2,1.25+3.12*j,face.L-.39,1.95,3,graphite,j);
            face.panel(face.L/2,2.64+3.12*j,face.L-.39,.063,graphite,.128);
        }
        face.panel(face.L/2,7.21,face.L,2.76,shadeRgb(col,.32),.012);
        face.window(face.L/2,7.75,face.L-.83,1.47,2,graphite,0,.06,false);
        face.bow(face.L/2,7.04,face.L,.96,.26,parapet,8);
        face.box(face.L/2,9.38,face.L+.26,.17,.81,timber);
        for(const x of [.19,face.L-.19]) face.box(x,7.94,.081,1.46,.084,timber,.42);
        for(let j=0;j<6;j++) face.box((j+.5)*face.L/6,9.28,.08,.117,.86,timber);
    }
    const bay=s[3];
    for(let j=0;j<2;j++) {
        bay.window(bay.L/2,1.24+j*3.12,bay.L-.29,1.97,3,graphite,j);
        bay.bow(bay.L/2,3.23+j*3.12,bay.L,1.05,.26,col,8);
    }
    stair.window(stair.L*.46,.03,1.13,2.2,2);
    stair.window(stair.L*.44,2.47,.4,3.57,1);
    stair.box(stair.L/2,9.74,stair.L+.12,.16,.2,parapet);
    const cx=stair.L*.45;
    for (let i=0;i<18;i++) {
        const circle=(j,r,d)=>stair.point(cx+r*Math.cos(j*Math.PI/9),8.33+r*Math.sin(j*Math.PI/9),d);
        // Porthole in the high plaster panel over the stair.
        const dark=panes[0];
        const [a,b]=[circle(i,.39,.07),circle(i+1,.39,.07)];
        // The frame and glass are in the same static detail batch as the terraces.
        trim.face3(stair.point(cx,8.33,.07),a,b,dark,[stair.nx,0,stair.nz]);
        trim.face4(a,b,circle(i+1,.53,.07),circle(i,.53,.07),stone,[stair.nx,0,stair.nz]);
    }
    for (const i of [0,7]) for(let j=0;j<3;j++) {
        const f=s[i];
        for(let k=0;k<3;k++) f.window((k+.5)*f.L/3,1.04+j*3.07,1.34,1.82,2,graphite,j+k);
    }
}

function povernei(s,col) {
    const f=s[3], oak=rgb('#6a432d'), eaves=rgb('#474842');
    for (const face of s) {
        face.box(face.L/2,5.76,face.L+.12,.16,.29,eaves);
        face.panel(face.L/2,0,face.L,.45,shadeRgb(col,.58),.018);
    }
    f.window(f.L/2,3.37,3.42,1.74,4,oak);
    f.panel(f.L/2,4.64,3.4,.08,oak,.137);
    f.window(1.47,.21,1.47,2.02,2,oak);
    f.window(3.96,.98,1.28,1.25,2,oak);
    f.box(f.L/2,2.82,f.L+.15,.17,1.46,eaves);
    for (const x of [.29,f.L-.29]) f.box(x,0,.095,2.84,.095,eaves,1.21);
    for (let j=0;j<5;j++) s[4].window(3.7+5.1*j,3.42,1.35,1.46,2,oak,j);
}

function mendeleev(s,col) {
    const end=s[1], green=rgb('#42636b'), concrete=shadeRgb(col,1.21);
    end.panel(end.L/2,0,end.L,5.26,shadeRgb(col,.76),.012);
    for (let j=0;j<5;j++) {
        const y=1.85+3.63*j;
        end.panel(end.L/2,y-.43,end.L,.042,shadeRgb(col,.65),.028);
        if(j) end.panel(end.L/2,y-.77,1.97,.73,green,.054);
        end.window(end.L/2,y,1.96,1.72,2,chalk,j,.095);
        if(j===2) end.window(end.L*.21,y,1.96,1.72,2,chalk,1);
        if(j>0 && j<4) end.box(end.L/2+(j%2?.89:-.75),y-.43,.72,.52,.39,stone);
    }
    end.panel(end.L/2,19.09,end.L,2.91,concrete,.02);
    end.box(end.L/2,19.03,end.L+.06,.085,.16,steel);
    // The Ministry entrance is on the courtyard, north of the short wall.
    for (const i of [0,12]) {
        const f=s[i], step=f.L/5;
        for (let j=0;j<7;j++) for(let k=0;k<5;k++) {
            const x=(k+.5)*step, y=.64+j*3;
            f.panel(x,y-.47,step-.17,.61,green,.037);
            f.window(x,y+.18,step-.43,1.89,3,chalk,j+k,.083);
            f.panel(x,y+1.59,step-.43,.06,chalk,.159);
            if ((k*3+j*5)%9===1) f.box(x+.38,y-.38,.79,.55,.32,stone,.069);
        }
        for(let k=0;k<=5;k++) f.box(k*step,0,.167,21.9,.29,concrete);
        f.box(f.L/2,21.79,f.L+.11,.21,.31,concrete);
    }
    const back=s[2];
    for(let j=0;j<6;j++) back.window(4.92,1.25+3.23*j,1.39,1.58,2,chalk,j);
}
