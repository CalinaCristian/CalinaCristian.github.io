// Str. Vasile Lucaciu 49 and 51. See research/wall-survey-lucaciu-houses.json.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { distPointSeg } from './util.js';

// The 2022 photograph shows only the front and the start of the east return.
export function emitLucaciu(b,mb,{ax,az,bx,bz,L,nx,nz,y0,h,k},colour) {
    if (b.sourceId !== 'w1065602540' || !b.reviewedHeight || b.levels !== 2 ||
        b.minH || b.sourceColour || b.passages?.length || b.overlapCut || b.ring.length !== 13 ||
        b.roofProfile?.shape !== 'flat' || Math.abs(h-7.4)>.01 ||
        Math.hypot(b.ring[6][0]-700.0225,b.ring[6][1]+215.3071)>.01) return false;
    const dx=(bx-ax)/L, dz=(bz-az)/L;
    const x=(u,d)=>ax+u*dx+d*nx, z=(u,d)=>az+u*dz+d*nz;
    const p=(u,y,d)=>[x(u,d),y,z(u,d)];
    const plane=(u,v,y,t,d,col,tile=-1)=>mb.wall(x(u,d),z(u,d),x(v,d),z(v,d),y,t,nx,nz,
        col,0,(v-u)/4,0,(t-y)/4,tile);
    const face=(u,y,t,d,e,col,side=1)=>mb.face4(p(u,y,d),p(u,t,d),p(u,t,e),p(u,y,e),col,[dx*side,0,dz*side]);
    const sill=(u,v,y,d,e,col,side=1)=>mb.face4(p(u,y,d),p(v,y,d),p(v,y,e),p(u,y,e),col,[0,side,0]);
    const grey=rgb('#50565f'), frame=rgb('#343941'), seal=rgb('#252932'), trim=rgb('#676c71');
    plane(0,L,y0,h,0,colour,TILE.plain+6*16);
    const cap=shadeRgb(frame,1.45);
    // House opening widths use the 5.29 m OSM street edge as scale.
    // Fill the jambs to the back plane, with a separate pane and sill.
    function opening(u,v,y,t,d,split,blind=0) {
        const rim=d+.057, pane=rim+.018;
        plane(u,v,y,t,rim,seal);
        mb.wall(x(u+.077,pane),z(u+.077,pane),x(v-.077,pane),z(v-.077,pane),
            y+.083,t-.085,nx,nz,rgb('#99afb8'),.012,.238,.072,.423,TILE.glass+13*16);
        face(u,y,t,d,rim,frame,-1);
        face(v,y,t,d,rim,frame);
        sill(u,v,t,d,rim,cap);
        sill(u-.028,v+.028,y,d,rim+.09,trim);
        plane(u-.028,v+.028,y-.061,y,rim+.09,frame);
        if (split) {
            const m=u+(v-u)*.42;
            plane(m-.027,m+.027,y+.04,t-.04,pane+.015,seal);
            plane(u+.04,v-.04,t-.57,t-.52,pane+.015,seal);
        }
        if (blind) {
            plane(u+.055,v-.055,t-blind,t-.05,pane+.04,trim);
            for (let j=1;j*.098<blind;j++)
                plane(u+.055,v-.055,t-blind+.098*j-.014,t-blind+.098*j,pane+.05,frame);
        }
    }
    function cladding(u,v,d) {
        plane(u,v,3.08,h-.074,d,grey);
        for (let i=0;i<19;i++) {
            const y=3.135+i*.22;
            plane(u,v,y,y+.022,d+.009,frame);
        }
    }
    if (k===6) {
        // The rendered front panel sits beside a dark projecting upper bay.
        const joint=L*.606, out=.31;
        plane(joint,L,y0,3.08,.012,shadeRgb(colour,.67));
        opening(.94,2.37,.64,2.84,0,true,1.6);
        opening(.94,2.37,3.94,6.08,0,true);
        cladding(joint,L,out);
        face(joint,3.08,h-.074,0,out,grey,-1);
        face(L,3.08,h-.074,0,out,grey);
        plane(L-.026,L,3.08,h-.074,out+.014,frame);
        sill(joint,L,3.08,0,out,seal,-1);
        sill(joint,L,h-.074,0,out,cap);
        opening(joint+.31,L-.42,3.99,5.25,out,false,1.16);
        opening(joint+.32,L-.31,.25,2.81,.012,true);
        plane(joint-.054,joint+.02,y0,h-.15,.08,trim);
    }
    if (k===7) {
        face(0,y0,h-.074,0,.03,grey,-1);
        cladding(0,3.9,.019);
        plane(0,3.9,y0,3.08,.018,grey);
        for (let i=0;i<12;i++) {
            const y=.31+i*.22;
            plane(0,3.9,y,y+.022,.03,frame);
        }
    }
    plane(0,L,h-.074,h,.017,cap);
    return true;
}

// #49 is set back behind the tennis court. ARCEN 20514 gives D+P+M and 8 m.
// The aerial view (62792) and the photograph through #51 (62796) show an
// east-west main ridge and a glazed cross-gable facing south. Ridge lengths,
// glazing divisions and the 5.4 m eaves are estimates, not surveyed dimensions.
export function emitLucaciu49(b,mb,colour) {
    if (b.sourceId !== 'w309155252' || !b.reviewedHeight || b.levels !== 1 ||
        b.minH || b.sourceColour || b.holes?.length || b.assembly || b.passages?.length ||
        b.overlapCut || b.ring.length !== 4 || b.roofProfile?.shape !== 'hipped' ||
        Math.abs(b.roofProfile.eavesM-5.4)>.01 || Math.abs(b.h-8)>.01 ||
        Math.hypot(b.ring[0][0]-665.0289,b.ring[0][1]+271.9067)>.01) return null;
    const [nw,ne,se,sw]=b.ring, e=b.roofProfile.eavesM, h=b.h;
    const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    const top=([x,z],y=e)=>[x,y,z];
    const w=top(nw), n=top(ne), east=top(se), s=top(sw);
    const start=.43, crest=.703, end=.963;
    const l=top(lerp(sw,se,start)), g=top(lerp(sw,se,crest),h), r=top(lerp(sw,se,end));
    const ridge=u=>top(lerp(lerp(sw,se,u),lerp(nw,ne,u),.592),h);
    const a=ridge(.25), t=ridge(crest);
    // Valleys run from the ridge junction to the two gable feet. One closed
    // surface drives the roof renderer and the player's support height.
    const faces=[[w,n,t],[w,t,a],[w,a,s],[n,east,t],[s,a,t],[s,t,l],
        [east,r,t],[l,t,g],[g,t,r]];
    const white=rgb('#ede7d6'), glass=rgb('#8896ac'), block=rgb('#b1b0a8');
    // ARCEN 62792 shows a grouped roof light and three separate openings.
    // Set their frames directly on the south slope, clear of the valley.
    const pane=rgb('#658196'), trim=rgb('#845645');
    const sky=(u,v,offset)=>{
        const [x,z]=lerp(lerp(sw,se,u),lerp(nw,ne,u),v);
        return [x,heightAt(x,z)+offset,z];
    };
    const light=(u,v,x,z,d,col)=>mb.face4(sky(u,v,d),sky(x,v,d),sky(x,z,d),sky(u,z,d),col,[0,1,0]);
    for (const [u,v,n,m] of [[.153,.034,2,4],[.251,.379,1,1],[.368,.225,1,1],[.421,.463,1,1]]) {
        const du=n>1?.052:.078, dv=m>1?.067:.087;
        light(u-.006,v-.007,u+n*du+.006,v+m*dv+.007,.024,trim);
        light(u,v,u+n*du,v+m*dv,.045,white);
        for (let i=0;i<n;i++) for(let j=0;j<m;j++)
            light(u+i*du+.004,v+j*dv+.005,u+(i+1)*du-.004,v+(j+1)*dv-.005,.063,pane);
    }
    for (const [k,p] of b.ring.entries()) {
        const q=b.ring[(k+1)%4], L=Math.hypot(p[0]-q[0],p[1]-q[1]);
        const dx=(q[0]-p[0])/L,dz=(q[1]-p[1])/L, normal=[dz,0,-dx];
        const pt=(x,y,d)=>[p[0]+dx*x+dz*d,y,p[1]+dz*x-dx*d];
        const band=(u,v,bottom,left,right,d,col,tile=-1)=>
            mb.face4(pt(u,bottom,d),pt(v,bottom,d),pt(v,right,d),pt(u,left,d),
                col,normal,tile,[[0,0],[(v-u)/4,0],[(v-u)/4,(right-bottom)/4],[0,(left-bottom)/4]]);
        const rect=(u,v,y,z,d,col)=>band(u,v,y,z,z,d,col);
        band(0,L,.18,e,e,0,colour,TILE.plain+6*16);
        rect(0,L,.18,.63,.017,shadeRgb(colour,.65));
        if (k===2) {
            mb.face3(l,g,r,colour,normal);
            const tip=(1-crest)*L, foot=(1-start)*L;
            const y=x=>h-.43-(x-tip)*(h-e)/(foot-tip);
            const u=tip+.09, v=foot-.47;
            band(u,v,3.72,y(u),y(v),.027,white);
            for (let i=0;i<4;i++) {
                const left=u+(v-u)*i/4+.048, right=u+(v-u)*(i+1)/4-.048;
                band(left,right,3.82,y(left)-.105,y(right)-.105,.051,glass,TILE.glass+13*16);
            }
            for (let j=1;j<=4;j++) {
                const z=3.79+.74*j;
                const to=Math.min(v,tip+(h-.43-z-.08)*(foot-tip)/(h-e));
                rect(u,to,z,z+.075,.075,white);
            }
            // Two inclined fascia boards follow the gable, with an eave
            // band only where the lower roof really meets the wall.
            const rim=(u,v,y,z)=>{
                mb.face4(pt(u,y,0),pt(v,z,0),pt(v,z,.16),pt(u,y,.16),trim,[0,1,0]);
                mb.face4(pt(u,y,.16),pt(v,z,.16),pt(v,z-.11,.16),pt(u,y-.11,.16),trim,normal);
                mb.face4(pt(u,y-.11,0),pt(v,z-.11,0),pt(v,z-.11,.16),pt(u,y-.11,.16),white,[0,-1,0]);
            };
            rim((1-end)*L,tip,e,h);
            rim(tip,foot,h,e);
            rect(0,(1-end)*L,e-.14,e,.02,white);
            rect(foot,L,e-.14,e,.02,white);
            // Glazed strip towards the court, visible from above. The lower
            // house is occluded by fencing in 62796. Leave it unfenestrated.
            const lo=tip-.33, hi=.942*L, span=(hi-lo)/13;
            const canopy=(u,v,d,col)=>mb.face4(pt(u,3.59+d,0),pt(v,3.59+d,0),
                pt(v,3.34+d,.79),pt(u,3.34+d,.79),col,[0,1,0]);
            canopy(lo,hi,0,white);
            for(let i=0;i<13;i++) canopy(lo+i*span+.042,lo+(i+1)*span-.042,.018,pane);
            rect(lo,hi,3.23,3.34,.79,white);
            for (const i of [0,4,8,13]) {
                const [x,,z]=pt(lo+i*span,0,.73);
                mb.box(x,.18,z,.099,3.14,.099,Math.atan2(dz,-dx),white);
            }
        } else {
            rect(0,L,e-.14,e,.02,white);
            if (k!==1) continue;
            // Glass-block stairwell and two smaller openings on the east return.
            rect(4.26,7.31,1.27,4.81,.034,block);
            for (let j=0;j<=12;j++) rect(4.26+j*.25,4.3+j*.25,1.27,4.81,.053,white);
            for (let j=0;j<=14;j++) rect(4.26,7.31,1.27+j*.25,1.31+j*.25,.054,white);
            for (const u of [1.27,9.31]) {
                rect(u,u+1.17,3.54,4.85,.034,white);
                band(u+.08,u+1.09,3.63,4.77,4.77,.053,glass,TILE.glass+13*16);
            }
            for (const u of [2.95,8.25]) {
                const [x,,z]=pt(u,0,.16);
                mb.box(x,3.39,z,.76,.45,.32,Math.atan2(dz,-dx),white);
                for (let j=0;j<4;j++) rect(u-.28,u+.28,3.46+.076*j,3.49+.076*j,.329,block);
            }
        }
    }
    function heightAt(x,z,radius=0) {
        for (const [a,b,c] of faces) {
            const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],det=dx*ez-dz*ex;
            const u=((x-a[0])*ez-(z-a[2])*ex)/det, v=((z-a[2])*dx-(x-a[0])*dz)/det;
            if (u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001) return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
        }
        if (radius>0) {
            let best=null;
            for (const [j,a] of b.ring.entries()) {
                const at=distPointSeg(x,z,...a,...b.ring[(j+1)%4]);
                if (at.d<=radius&&(!best||at.d<best.d)) best=at;
            }
            if (best) return heightAt(best.cx,best.cz);
        }
        return null;
    }
    return {faces,walls:[],heightAt};
}
