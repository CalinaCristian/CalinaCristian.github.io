// Photographed elevations in research/otopeni-dn1.md and otopeni-gardens.md.
// Endpoints run left to right from the street. Other walls use district styling.
import { rgb, shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { roofFromFaces } from './dinamo-north.js';
import { OTP_REVIEW } from './building-review-otopeni.js';
import { TILE } from './world-shared.js';

const fronts = {
    // left x/z, right x/z, packed vertex count, eaves, top, roof if hipped
    w312547041: [-597.8106,1012.2014,-598.1913,1022.8589,4,3.1,5.05],
    w545777384: [-559.2499,813.8752,-536.4878,814.5087,4,6.3,8.5,'hipped'],
    w545777382: [-500.1794,861.4508,-490.6066,861.4508,4,2.75,4.3],
    w312547001: [-538.4785,867.5075,-526.1853,867.7964,6,6.2,8.1],
    w546176723: [-607.5896,1132.7018,-607.7403,1139.6142,4,3.35,5.9],
    w259171753: [-664.3442,1170.7423,-669.2852,1146.3377,8,6.8,6.8],
    w1097438888: [-512.7898,851.4045,-507.4918,851.4378,6,3.05,4.85],
    w546176726: [-656.2545,1042.9183,-656.2069,1035.0612,10,6.3,9.05,'hipped'],
    w1097438889: [-567.7757,870.597,-558.8612,870.7414,4,6.1,7,'hipped'],
    w312547004: [-590.9503,873.8309,-571.0354,874.3199,4,7.25,10.2,'hipped'],
    w312547038: [-646.2217,1032.5274,-645.9203,1022.5478,4,6.1,7.6],
    w259171725: [-588.333,972.205,-588.333,982.5847,4,8.2,10.5],
};
const glass=rgb('#425561'), sill=rgb('#dbd8cc'), metal=rgb('#737776');
const wine=rgb('#813146'), dark=rgb('#4a3438'), timber=rgb('#694330');

// One ridge over the whole L cuts off the south gable. Split on the
// diagonal from the inside corner to the north-east corner. Both pitches
// have their maximum at that diagonal's midpoint, so they meet exactly.
export function orchardRoof(b){
    const profile=b.roofProfile;
    if(b.sourceId!=='w1097438888' || !b.reviewedHeight || b.minH || b.assembly || b.overlapCut ||
        b.holes?.length || b.passages?.length || b.ring.length!==6 || b.h!==4.85 ||
        profile?.shape!=='gabled' || profile.eavesM!==3.05) return null;
    const corners=[[-519.69,838.84],[-507.41,838.91],[-507.49,851.44],
        [-512.79,851.40],[-512.76,845.81],[-519.74,845.77]];
    const [nw,ne,se,sw,joint,west]=corners.map(([x,z])=>b.ring.find(([u,v])=>Math.hypot(x-u,z-v)<.015));
    if(!nw || !ne || !se || !sw || !joint || !west)return null;
    const wing=(ring,[x,z])=>{
        const len=Math.hypot(x,z),axis=[x/len,z/len],q=([a,c])=>axis[0]*a+axis[1]*c;
        return roofMesh(ring,[],{...profile,axis,low:q(joint),high:q(ne)},triangulate);
    };
    const back=wing([nw,ne,joint,west],[ne[1]-nw[1],nw[0]-ne[0]]);
    const front=wing([ne,se,sw,joint],[se[1]-ne[1],ne[0]-se[0]]);
    const walls=[],wallNormals=[];
    for(const part of [back,front])part.walls.forEach((face,i)=>{
        // Both halves close the shared diagonal. Drop both internal walls.
        const onJoint=([x,,z])=>Math.abs((x-ne[0])*(joint[1]-ne[1])-(z-ne[1])*(joint[0]-ne[0]))<.001;
        if(face.every(onJoint))return;
        walls.push(face);
        wallNormals.push(part.wallNormals[i]);
    });
    return {faces:[...back.faces,...front.faces],walls,wallNormals,
        heightAt(x,z,radius){
            return front.heightAt(x,z) ?? back.heightAt(x,z) ??
                front.heightAt(x,z,radius) ?? back.heightAt(x,z,radius);
        }};
}

function marastiPair(b){
    if(b.sourceId!=='w312546982' || !b.reviewedHeight || b.levels!==2 || b.minH || b.assembly ||
        b.overlapCut || b.shop || b.holes?.length || b.passages?.length || b.ring.length!==4 ||
        b.h!==8.35 || b.roofProfile?.shape!=='gabled' || b.roofProfile.eavesM!==6.3 ||
        b.roofProfile.totalM!==b.h || b.roofProfile.riseM!==2.05) return false;
    const {ring}=OTP_REVIEW['bucharest-otopeni'].w312546982.zborului;
    return ring.every(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.01);
}

// The outer ridges project to the gables. In the middle, two triangular
// slopes descend into a shared transverse valley. See otopeni-marasti-hips.md.
export function marastiRoof(b,mb,wallCol){
    if(!marastiPair(b))return null;
    const eave=b.roofProfile.eavesM;
    const [nw,ne,se,sw]=b.ring.map(([x,z])=>[x,eave,z]);
    const point=(a,c,t,h)=>[a[0]+t*(c[0]-a[0]),h,a[2]+t*(c[2]-a[2])];
    const n=point(nw,ne,.47,eave),s=point(sw,se,.47,eave);
    const w=point(nw,sw,.5,b.h),e=point(ne,se,.5,b.h);
    const left=point(w,e,.37,b.h),right=point(w,e,.57,b.h);
    const faces=[[nw,n,left],[nw,left,w],[w,left,s],[w,s,sw],[n,s,left],
        [n,ne,e],[n,e,right],[right,e,se],[right,se,s],[n,right,s]];
    // Carry the wall UVs up to the ridge. A separate flat-colour triangle
    // would leave a seam across the two plastered ends.
    for(const [a,c,ridge] of [[nw,sw,w],[se,ne,e]]){
        const normal=[a[2]-c[2],0,c[0]-a[0]],u=Math.hypot(normal[0],normal[2])/8;
        mb.face3(a,c,ridge,wallCol,normal,TILE.plain,
            [[0,(eave-.18)/8],[u,(eave-.18)/8],[u/2,(b.h-.18)/8]]);
    }
    return roofFromFaces(faces,[],[],Math.hypot(nw[0]-sw[0],nw[2]-sw[2])/2);
}

export function emitDn1Front(mb,detail,b,{ax,az,bx,bz,L,nx,nz,y0,h},wall,bays){
    const pair=marastiPair(b);
    const face=pair ? (nx<0 ? [...b.ring[0],...b.ring[3],4,6.3,8.35]
        : [...b.ring[2],...b.ring[1],4,6.3,8.35]) : fronts[b.sourceId], roof=b.roofProfile;
    if(!face || !b.reviewedHeight || b.sourceColour || b.minH || b.assembly || b.overlapCut ||
        b.holes?.length || b.passages?.length || b.ring.length!==face[4] ||
        b.h!==face[6] || h!==face[5] || y0<0 || y0>.2 || roof?.eavesM!==h ||
        roof.shape!==(face[7] || (h===b.h?'flat':'gabled'))) return false;
    const [x,z,X,Z]=face, reverse=(bx-ax)*nz-(bz-az)*nx<0;
    const [a,c,u,v]=reverse?[bx,bz,ax,az]:[ax,az,bx,bz];
    if(Math.hypot(a-x,c-z,u-X,v-Z)>.01 || Math.hypot(a+nz*L-u,c-nx*L-v)>.001) return false;

    const yaw=Math.atan2(nx,nz), p=(t,y,d)=>[a+nz*t+nx*d,y,c-nx*t+nz*d];
    const panel=(l,r,lo,hi,d,col)=>{
        const [x0,,z0]=p(l,lo,d),[x1,,z1]=p(r,lo,d);
        if(pair && !d)mb.wall(x0,z0,x1,z1,lo,hi,nx,nz,col,0,L/8,0,(hi-lo)/8,TILE.plain);
        else mb.wall(x0,z0,x1,z1,lo,hi,nx,nz,col);
    };
    const bar=(l,r,lo,hi,back,d,col)=>{
        detail.box(...p((l+r)/2,lo,(back+d)/2),r-l,hi-lo,d-back,yaw,col);
    };
    const display=(l,r,lo,hi,slot,layout)=>{
        const [x,y,z]=p((l+r)/2,lo,.063);
        bays.push({x,y,z,yaw,width:r-l,height:hi-lo,slot,framed:true,fixedLayout:true,mappedLayout:layout});
    };
    const window=(mid,w,lo,hi,frame)=>{
        const l=mid-w/2,r=mid+w/2;
        if(pair){
            panel(l-.05,r+.05,lo-.05,hi+.05,.018,shadeRgb(wall,.63));
            bar(l-.032,l+.071,lo,hi,.04,.105,frame);
            bar(r-.071,r+.032,lo,hi,.04,.105,frame);
            bar(l-.032,r+.032,hi,hi+.068,.04,.119,frame);
            // One residential atlas bay per opening keeps the normal room
            // projection, reflections and night response on both elevations.
            const u=(Math.floor(mid/L*4)+.5)/4,v=lo>3?.75:.25;
            mb.face4(p(l,lo,.034),p(r,lo,.034),p(r,hi,.034),p(l,hi,.034),frame,[nx,0,nz],TILE.bloc+8,
                [[u-.081,v-.117],[u+.081,v-.117],[u+.081,v+.117],[u-.081,v+.117]]);
        }else{
            panel(l,r,lo,hi,.034,frame);
            panel(l+.085,r-.085,lo+.085,hi-.085,.053,glass);
            if(w>1.25) panel(mid-.034,mid+.034,lo,hi,.067,frame);
        }
        bar(l-.029,r+.029,lo-.06,lo+.016,.012,.169,sill);
    };
    panel(0,L,y0,h,0,wall);
    const mid=L/2;
    if(pair){
        // Keep the two ends distinct. Only the pale returns and groups of
        // dark openings resolve on the obliques. Frame dimensions are estimates.
        const frame=shadeRgb(wall,1.08), lip=rgb('#77433a');
        panel(0,L,y0,.42,.022,shadeRgb(wall,.72));
        for(const t of [0,L])mb.face4(p(t,h-.095,.05),p(t,h,.05),
            p(mid,b.h,.05),p(mid,b.h-.095,.05),lip,[nx,0,nz]);
        if(nx<0){
            window(.29*L,1.19,.87,2.4,frame);
            window(.55*L,1.34,.87,2.4,frame);
            window(.38*L,1.22,4.06,5.55,frame);
            window(.79*L,1.05,4.06,5.55,frame);
        }else{
            for(const lo of [.92,4.08]){
                window(.55*L,1.58,lo,lo+1.46,frame);
                window(.78*L,1.64,lo,lo+1.46,frame);
            }
        }
    }else if(b.sourceId==='w312547041'){
        // DN1 at 182. The red facing is on the gable alone. The roof is
        // grey and its two pitches descend towards the side boundaries.
        const red=rgb('#87382f'), beam=rgb('#512f2b');
        mb.face3(p(.075,h,.023),p(mid,b.h-.045,.023),p(L-.075,h,.023),red,[nx,0,nz]);
        for(let i=-14;i<=14;i++){
            const t=mid+i*.34, hi=b.h-roof.riseM*Math.abs(t-mid)/mid-.075;
            panel(t-.011,t+.011,h,hi,.04,shadeRgb(red,.75));
        }
        for(const t of [0,L])mb.face4(p(t,h-.11,.064),p(t,h,.064),p(mid,b.h-.012,.064),
            p(mid,b.h-.122,.064),beam,[nx,0,nz]);
        bar(0,L,h-.114,h,.004,.178,beam);
        panel(mid-.35,mid+.35,4.39,4.62,.057,dark);
        window(.24*L,1.4,1.08,2.17,beam);
        const door=.49*L;
        panel(door-.67,door+.67,y0,2.49,.012,sill);
        panel(door-.56,door+.56,y0,2.38,.03,beam);
        panel(door-.43,door+.43,1.02,2.26,.05,glass);
        const left=door-1.02,right=door+1.02;
        mb.face4(p(left,2.99,.02),p(right,2.99,.02),p(right,2.62,.83),p(left,2.62,.83),metal,[0,1,0]);
        bar(left,right,2.52,2.62,.76,.83,red);
        for(const t of [left+.11,right-.11])bar(t-.047,t+.047,y0,2.58,.64,.74,beam);
        // Drooping tricolour on the right of the entrance.
        const colours=['#324d8a','#eac245','#bf363e'];
        for(let i=0;i<3;i++){
            const t=door+.43+.195*i;
            const cloth=[p(t,2.87-.055*i,.86),p(t+.195,2.815-.055*i,.86),
                p(t+.12,1.48-.055*i,.96),p(t-.075,1.535-.055*i,.96)];
            mb.face4(...cloth,rgb(colours[i]),[nx,0,nz]);
            mb.face4(...cloth,rgb(colours[i]),[-nx,0,-nz]);
        }
    }else if(b.sourceId==='w545777384'){
        // The operator's view from the barrier sees the western end of
        // this elevation. Keep the lower elevation behind the hedge plain.
        const trim=rgb('#914739'), shutter=rgb('#805c49');
        bar(0,L,h-.136,h,.003,.258,trim);
        const left=1.09,right=5.95;
        window(2.35,1.55,3.35,5.35,sill);
        window(4.57,1.85,3.96,5.35,sill);
        panel(6.24,7.42,4.02,5.35,.042,shutter);
        for(let i=1;i<8;i++)panel(6.24,7.42,4.02+i*.159,4.044+i*.159,.061,dark);
        bar(left,right,3.06,3.25,.003,.998,sill);
        for(const t of [left+.12,right-.12])bar(t-.065,t+.065,3.25,5.6,.825,.955,sill);
        bar(left,right,5.6,5.74,.003,1.02,trim);
        for(let i=0;i<=12;i++){
            const t=left+.18+(right-left-.36)*i/12;
            panel(t-.026,t+.026,3.25,4.09,.967,sill);
        }
        for(const y of [3.59,4.09])bar(left,right,y,y+.046,.941,.998,sill);
    }else if(b.sourceId==='w259171725'){
        // West elevation beside the unfinished frame. The upper pair
        // continues into the gable above inward-facing balcony doors.
        const base=shadeRgb(wall,.91),pipe=rgb('#6b3c34');
        panel(0,L,y0,3.122,.006,base);
        for(let i=1;i<9;i++)panel(0,L,i*.341,i*.341+.017,.021,shadeRgb(base,.83));
        for(const side of [-1,1]){
            const t=mid+side*1.79;
            window(t,2.34,7.72,9.11,dark);
            window(t,2.37,1.03,2.672,dark);
            const door=t-side*.756,pane=t+side*.422;
            panel(door-.426,door+.426,3.296,5.621,.04,dark);
            panel(door-.329,door+.329,3.397,5.524,.057,glass);
            panel(door-.34,door+.34,4.46,4.54,.071,dark);
            panel(pane-.771,pane+.771,4.358,5.621,.038,dark);
            panel(pane-.677,pane+.677,4.458,5.524,.053,glass);
            const t0=mid+side*(mid-.12);
            bar(t0-.063,t0+.063,.24,h,.012,.196,pipe);
            const end=side<0 ? 0 : L;
            mb.face4(p(end,h-.117,.076),p(end,h,.076),p(mid,b.h,.076),
                p(mid,b.h-.117,.076),pipe,[nx,0,nz]);
        }
        bar(.484,L-.484,3.108,3.311,.007,.925,base);
        bar(.454,L-.454,3.287,3.321,.894,.966,pipe);
        bar(mid-.063,mid+.063,6.04,6.287,.028,.165,dark);
    }else if(b.sourceId==='w1097438888'){
        panel(0,L,y0,.54,.012,shadeRgb(timber,.73));
        window(.17*L,.88,1.03,2.25,timber);
        window(.81*L,1.07,1.03,2.25,timber);
        window(mid,.54,3.51,4.05,timber);
        bar(0,L,h-.098,h,.009,.162,timber);
    }else if(b.sourceId==='w546176726'){
        // The high hedge screens almost the entire ground tier.
        window(.29*L,.64,3.54,4.29,dark);
        bar(0,L,h-.29,h-.112,.006,.145,shadeRgb(wall,.86));
        bar(0,L,h-.112,h,.005,.401,rgb('#71362e'));
    }else if(b.sourceId==='w1097438889'){
        window(.214*L,2.18,3.94,5.45,sill);
        window(.739*L,2.21,3.94,5.45,sill);
        window(.479*L,1.18,3.15,5.45,sill);
        window(.462*L,1.95,.85,2.55,dark);
        bar(0,L,h-.124,h,.014,.601,timber);
        bar(.391*L,L,h-.19,h-.124,.015,.912,shadeRgb(timber,.78));
        // The solid parapet bows out above the opening below. Build
        // continuous front, cap and soffit surfaces without stacked boxes.
        const l=.255*L,r=.927*L, cap=rgb('#f3d99e');
        const depth=t=>.31+.65*4*t*(1-t);
        for(let i=0;i<10;i++){
            const u=l+(r-l)*i/10,v=l+(r-l)*(i+1)/10;
            const d=depth(i/10),e=depth((i+1)/10);
            const left=p(u,2.86,d),right=p(v,2.86,e),top=p(u,4.04,d),end=p(v,4.04,e);
            mb.face4(left,right,end,top,cap,[nx,0,nz]);
            mb.face4(left,right,p(v,2.86,0),p(u,2.86,0),shadeRgb(wall,.77),[0,-1,0]);
            mb.face4(top,end,p(v,4.04,e-.104),p(u,4.04,d-.104),sill,[0,1,0]);
            mb.face4(p(u,3.04,d-.104),p(v,3.04,e-.104),p(v,4.04,e-.104),p(u,4.04,d-.104),wall,[-nx,0,-nz]);
            mb.face4(p(u,3.04,0),p(v,3.04,0),p(v,3.04,e-.104),p(u,3.04,d-.104),sill,[0,1,0]);
        }
        for(const t of [l,r-.092])bar(t,t+.092,2.86,4.04,0,.31,cap);
    }else if(b.sourceId==='w312547004'){
        // A light central oriel flanked by two salmon corner windows.
        const brick=rgb('#98503e'),grille=rgb('#574342'),blush=shadeRgb(wall,1.29);
        const l=.153*L,r=L-l;
        bar(l,r,3.27,h-.149,.01,.461,blush);
        bar(.11,L-.11,h-.149,h,.015,.749,timber);
        for(const t of [l-.075,r+.075])bar(t-.058,t+.058,y0,h,.013,.512,brick);
        for(const t of [l/2,L-l/2]){
            bar(t-l*.47,t+l*.47,3.18,h-.151,.018,.617,wall);
            panel(t-l*.435,t+l*.435,4.11,6.35,.641,grille);
            panel(t-l*.435+.12,t+l*.435-.12,4.22,6.23,.671,glass);
            panel(t-.046,t+.046,4.17,6.28,.691,grille);
            panel(t-l*.434,t+l*.434,5.74,5.82,.692,grille);
        }
        for(const f of [.295,.512,.717]){
            const t=f*L,w=f===.512?1:2.23,lo=f===.512?5.48:4.31;
            panel(t-w/2-.12,t+w/2+.12,lo-.09,6.296,.479,brick);
            panel(t-w/2,t+w/2,lo,6.22,.503,sill);
            panel(t-w/2+.09,t+w/2-.09,lo+.09,6.13,.535,glass);
            if(w>1)panel(t-.041,t+.041,lo,6.22,.547,sill);
            for(let i=1;i<Math.round(w/.22);i++){
                const x=t-w/2+i*w/Math.round(w/.22);
                panel(x-.019,x+.019,lo,6.38,.591,grille);
            }
            for(const y of [lo+.12,6.16])panel(t-w/2,t+w/2,y,y+.033,.61,grille);
            bar(t-w/2-.074,t+w/2+.074,lo-.104,lo,.467,.715,sill);
        }
        window(.34*L,1.91,1.24,2.61,sill);
        window(.599*L,4.25,.89,1.79,grille);
    }else if(b.sourceId==='w312547038'){
        for(const f of [.281,.719]){
            window(f*L,1.89,3.89,5.36,timber);
            window(f*L,1.89,.91,2.38,timber);
        }
        mb.face3(p(0,h,.02),p(L,h,.02),p(mid,b.h,.02),timber,[nx,0,nz]);
        for(let i=1;i<28;i++){
            const t=L*i/28,top=h+(b.h-h)*Math.min(t,L-t)/mid;
            panel(t-.017,t+.017,h,top-.01,.038,shadeRgb(timber,.71));
        }
        bar(0,L,h-.134,h,.01,.206,shadeRgb(timber,.61));
    }else if(b.sourceId==='w545777382'){
        // Metal garage doors fill about two thirds of the photographed
        // street end. The roof mesh still closes the gable behind the boards.
        const l=.165*L,r=L-l;
        panel(l-.12,r+.12,y0,2.535,.012,metal);
        panel(l,r,y0,2.431,.034,rgb('#949796'));
        for(let i=1;i<36;i++){
            const t=l+(r-l)*i/36;
            panel(t-.022,t+.022,y0,2.431,.053,metal);
        }
        bar(mid-.042,mid+.042,y0,2.462,.016,.099,rgb('#474d51'));
        bar(mid-.193,mid+.024,1.13,1.182,.083,.173,dark);
        mb.face3(p(0,h,.022),p(L,h,.022),p(mid,b.h,.022),timber,[nx,0,nz]);
        for(let i=1;i<40;i++){
            const t=L*i/40, top=h+(b.h-h)*Math.min(t,L-t)/mid;
            panel(t-.016,t+.016,h,top-.015,.039,shadeRgb(timber,.65));
        }
        bar(0,L,h-.09,h,.013,.119,shadeRgb(timber,.62));
    }else if(b.sourceId==='w312547001'){
        // Burgundy masonry parapet with a darker projecting band below.
        const left=.077*L,right=L-left;
        for(const f of [.199,.473,.804]){
            window(f*L,f===.199?1.06:1.92,4.13,5.69,wine);
            window(f*L,1.75,1.02,2.69,dark);
        }
        bar(left,right,3.03,3.215,.009,1.025,dark);
        bar(left,right,3.21,4.285,.91,1.024,wine);
        for(const l of [left,right-.107])bar(l,l+.107,3.21,4.285,.018,.913,wine);
        bar(left-.02,right+.02,4.285,4.341,.886,1.041,shadeRgb(wine,.56));
        for(const m of [left+.088,right-.088])bar(m-.064,m+.064,4.31,h,.054,.173,wine);
    }else if(b.sourceId==='w546176723'){
        // A continuous four-light clothing display, with a separate pair
        // of small windows in the loft. The posts stand outside the reveal.
        const l=.352,r=L-l,lo=.68,hi=3.016;
        panel(l,r,lo,hi,.018,glass);
        display(l+.056,r-.056,lo+.048,hi-.048,2,2);
        for(let j=0;j<=4;j++){
            const t=l+(r-l)*j/4;
            bar(t-.057,t+.057,lo,hi,.007,.144,sill);
        }
        for(const y of [lo,hi])bar(l-.066,r+.066,y-.052,y+.052,.009,.159,sill);
        window(mid,1.57,4.026,5.007,sill);
    }else{
        // The hall presents a tall sign band above ground glazing. Leave
        // the advertising artwork and unconfirmed current tenant unspecified.
        const l=.72,r=L-l,pitch=(r-l)/5;
        panel(l,r,.29,3.061,.016,glass);
        panel(.24,L-.24,3.185,h-.18,.029,rgb('#b9b19a'));
        for(let i=0;i<5;i++){
            const s=l+i*pitch;
            display(s+.075,s+pitch-.075,.346,2.765,9,[14,16,15,16,14][i]);
            bar(s-.06,s+.06,.28,3.11,.006,.137,metal);
            panel(s+pitch/2-.035,s+pitch/2+.035,.29,3.06,.107,metal);
        }
        bar(r-.06,r+.06,.28,3.11,.006,.137,metal);
        for(const y of [.301,2.813,3.103])bar(l-.06,r+.06,y-.045,y+.045,.015,.149,metal);
        bar(.21,L-.21,h-.214,h-.115,.013,.149,shadeRgb(wall,.79));
    }
    return true;
}
