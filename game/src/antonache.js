// Banul Antonache, from the junction with Tudor Ștefan to Lt. Av. Andreescu.
// See research/antonache.md for matching the two sides of the road.
import { streetFrame } from './mosilor-yard.js';
import { roofMesh } from './building-roofs.js';
import { roofFromFaces } from './dinamo-north.js';
import { triangulate } from './triangulate.js';
import { rgb } from './geobuild.js';

const cream='#dfdace', shadow='#413d39', iron='#393838', zinc='#767875', glass='#586671';
const sites={
    w1189550043:{h:8.25,eaves:6.75,shape:'gabled',draw:slope,
        ring:[[-343.777,544.191],[-343.777,549.992],[-328.452,550.292],[-328.452,544.547]]},
    w1189550044:{h:5.5,eaves:3.56,shape:'hipped',draw:tile,
        ring:[[-340.353,559.216],[-340.202,570.052],[-328.523,569.896],[-328.674,559.05]]},
    w1068718909:{h:7.65,eaves:5.22,shape:'hipped',draw:yellow,
        ring:[[-343.468,573.708],[-341.561,585.31],[-333.171,583.932],[-335.078,572.341]]},
    w547626904:{h:17.3,eaves:13.94,shape:'gabled',reverse:true,
        ring:[[-365.284,551.548],[-345.176,548.103],[-342.927,561.117],[-363.043,564.562]]},
    w1068718939:{h:15.7,eaves:15.7,shape:'flat',draw:round,reverse:true,
        ring:[[-352.564,519.387],[-341.998,519.953],[-341.886,517.82],[-333.815,518.253],
            [-333.95,520.642],[-330.343,520.842],[-331.09,534.856],[-341.124,534.323],
            [-340.893,530.089],[-348.989,529.655],[-348.798,525.988],[-352.826,525.588]]},
    w245414382:{h:17,eaves:17,shape:'flat',draw:shops,reverse:true,
        ring:[[-309.988,527.999],[-291.922,530.955],[-293.837,542.624],[-297.444,542.035],
            [-301.916,569.285],[-297.92,569.941],[-299.859,581.754],[-318.314,578.742]]}
};

// Partial observations must not tint the generic building, even on fallback.
export function antonacheLocalTone(id) {
    return id==='w547626904' || id==='w1068718909' || id==='w245414382';
}

function opening(f,x,y,w,h,n=2,trim=cream,pane=glass,d=0) {
    f.panel(x,y,w+.134,h+.107,d+.022,shadow);
    f.panel(x,y+.025,w,h+.027,d+.042,trim);
    const dx=(w-.067)/n;
    for(let i=0;i<n;i++)f.panel(x+dx*(i-(n-1)/2),y+.085,dx-.056,h-.096,d+.06,pane);
    f.panel(x,y-.034,w+.18,.064,d+.083,zinc);
}
function cooler(f,x,y) {
    f.box(x,y,.76,.48,.353,.36,'#a9a89c');
    f.panel(x+.096,y+.048,.438,.367,.372,iron);
    for(let j=0;j<6;j++)f.panel(x+.096,y+.076+j*.058,.427,.023,.383,zinc);
}
function repeat(f,y0,top,rows) {
    if (f.w<5) return;
    const count=Math.floor(f.w/3.67),step=(top-y0)/rows;
    for(let i=0;i<count;i++)for(let j=0;j<rows;j++)
        opening(f,(i+.5)*f.w/count,y0+(j+.31)*step,1.46,step*.49);
}

// The rear dwelling and street lean-to share one mapped ring. Interpolate
// along both sides separately, matching their small difference in length.
function slope(mb,b,tone) {
    const [nw,sw,se,ne]=b.ring,faces=[],colours=[];
    const grey='#89989c',plinth='#534036',back='#c4b194';
    const mix=(a,z,t)=>[a[0]+(z[0]-a[0])*t,a[1]+(z[1]-a[1])*t];
    const strips=[[0,3.1,.255,4.11],[.255,4.11,.692,4.27],[.692,6.75,.846,8.25],[.846,8.25,1,6.75]];
    for (const [lo,y,hi,h] of strips) {
        const a=mix(ne,nw,lo),z=mix(ne,nw,hi),s=mix(se,sw,lo),t=mix(se,sw,hi);
        const xyz=([x,w],v)=>[x,v,w];
        const u=xyz(a,y),v=xyz(z,h),q=xyz(t,h),r=xyz(s,y);
        faces.push([u,v,q],[u,q,r]);
        const roof=rgb(lo<.692?grey:'#77635a');
        colours.push(roof,roof);
        for(const [start,end,lh,rh,col] of [[a,z,y,h,lo<.692?tone:back],[t,s,h,y,back]]) {
            const f=streetFrame(mb,start,end,.18,0,b.h);
            f.quad(f.p(0,.18,0),f.p(f.w,.18,0),f.p(f.w,rh,0),f.p(0,lh,0),col);
            f.line(0,lh-.1,f.w,rh-.1,.184,.102,lo<.692?grey:shadow);
        }
    }
    const north=streetFrame(mb,ne,nw,.18,0,b.h);
    const width=north.w*.692;
    north.panel(width/2,.18,width,.51,.02,plinth);
    north.band(width/2,2.68,width,.32,.094,tone);
    north.panel(1.23,.18,1.14,2.44,.027,'#745b46');
    north.panel(1.23,.206,.965,2.196,.051,'#3e2d22');
    north.panel(1.55,1.21,.139,.041,.082,zinc);
    opening(north,6.36,1.12,2.18,1.25,3,'#786554','#34322d');
    opening(north,12.75,1.21,1.52,1.51);
    const east=streetFrame(mb,se,ne,.18,0,b.h);
    east.panel(east.w/2,.18,east.w,2.92,0,tone);
    east.panel(east.w/2,.18,east.w,.51,.022,plinth);
    opening(east,3.98,1.21,2.57,1.58,3,'#55544b','#35443d');
    for(let i=-7;i<=7;i++)east.panel(3.98+i*.174,1.21,.023,1.62,.085,iron);
    east.band(east.w/2,2.937,east.w,.163,.129,grey);
    east.band(.166,.23,.107,2.69,.137,shadow);
    const rear=streetFrame(mb,nw,sw,.18,0,b.h);
    rear.panel(rear.w/2,.18,rear.w,6.57,0,back);
    repeat(rear,.18,6.75,2);
    const step=streetFrame(mb,mix(se,sw,.692),mix(ne,nw,.692),.18,0,b.h);
    step.panel(step.w/2,4.27,step.w,2.48,0,back);
    step.band(step.w/2,6.62,step.w,.13,.151,shadow);
    opening(step,3.87,5.14,.71,.81,1);
    return {...roofFromFaces(faces,[],[],0),colours};
}

function tile(f,k,tone) {
    const w=f.w;
    f.panel(w/2,.18,w,3.38,0,tone);
    f.band(w/2,3.24,w,.234,.22,'#433932');
    f.band(w/2,3.471,w,.084,.263,'#6c5449');
    f.panel(w/2,.18,w,.43,.014,'#75675a');
    if(k===2) {
        f.band(w-.329,.2,.126,3.27,.244,shadow);
        opening(f,2.14,.34,2.66,2.41,1,'#957668','#d1c8b7');
        for(let j=0;j<23;j++)f.panel(2.14,.48+j*.096,2.51,.016,.092,'#a99e8f');
        for(const x of [5.11,8.84])opening(f,x,1.11,1.65,1.51,2,shadow);
    } else if(k===3) {
        opening(f,1.77,1.13,1.56,1.4,2,shadow,'#373631');
        for(const x of [3.18,6.73,10.54])f.band(x,.32,.114,2.95,.094,tone);
    } else repeat(f,.18,3.56,1);
}

function yellow(f,k,tone,col) {
    const w=f.w;
    if (k!==1) {
        f.panel(w/2,.18,w,5.04,0,col);
        if(k!==0)repeat(f,.18,5.22,2);
        return;
    }
    f.panel(2.4,.18,4.8,5.04,0,tone);
    f.panel((w+4.8)/2,.18,w-4.8,5.04,0,'#928677');
    f.band(2.39,2.59,4.78,.14,.141,'#867862');
    f.band(2.39,2.49,4.78,.081,.07,'#b89c71');
    f.panel(2.4,.18,4.8,.57,.023,'#887760');
    f.band(.28,.24,.095,4.9,.171,shadow);
    opening(f,1.22,.23,.947,2.04,1,shadow);
    opening(f,3.41,.99,1.15,1.16,2,shadow);
    for(let i=-3;i<=3;i++)f.panel(3.41+i*.153,.96,.031,1.25,.124,iron);
    cooler(f,3.48,2.01);
    opening(f,3.21,3.01,1.78,1.63);
    opening(f,5.61,.222,.849,2.106,1,iron);
    opening(f,7.16,1.14,1.679,1.04);
    opening(f,6.62,2.83,2.52,1.9,3);
    const x=(4.76+w)/2,span=w-4.76;
    f.band(x,2.49,span,.307,1.04,'#706457');
    f.box(x,2.8,span,.963,1.04,.068,'#849d94');
    for(const u of [x-span/2,x+span/2])f.box(u,2.8,.066,.963,1.04,1.066,'#879e97');
    for(let i=-2;i<=2;i++)f.box(x+i*span/4,2.8,.051,1.014,1.081,.086,shadow);
    f.box(x,3.77,span,.061,1.083,.123,shadow);
}

// Curved cast-concrete guards in front of the narrow red ironwork. The
// soffit and the slab above trace the same curve, including the round ends.
function balcony(f,x,y) {
    const concrete='#aea99e', rail='#713e34';
    const point=(i,h,d=0)=>{
        const r=i*Math.PI/8;
        return f.p(x+(1.95-d)*Math.cos(r),h,.02+(1.38-d)*Math.sin(r));
    };
    for(let i=0;i<8;i++){
        const t=(i+.5)*Math.PI/8,dx=1.38*Math.cos(t),dz=1.95*Math.sin(t),len=Math.hypot(dx,dz);
        const u=dx/len,v=dz/len;
        const strip=(lo,hi,d,c,sgn)=>f.surface(point(i,lo,d),point(i+1,lo,d),point(i+1,hi,d),point(i,hi,d),c,sgn*u,0,sgn*v);
        strip(y,y+.957,0,concrete,1);
        strip(y+.142,y+.957,.12,'#948e83',-1);
        strip(y+1.096,y+1.15,.056,rail,1);
        f.surface(point(i,y+.957),point(i+1,y+.957),point(i+1,y+.957,.12),point(i,y+.957,.12),cream,0,1,0);
        for(const [h,up,c] of [[y,-1,'#877c6e'],[y+.141,1,'#847469']])
            f.surface(point(i,h),point(i+1,h),f.p(x+1.95*Math.cos((i+1)*Math.PI/8),h,0),
                f.p(x+1.95*Math.cos(i*Math.PI/8),h,0),c,0,up,0);
        if(i%2===0) {
            const angle=(i+1)*Math.PI/8;
            f.box(x+1.895*Math.cos(angle),y+.948,.044,.17,.05+1.325*Math.sin(angle),.05,rail);
        }
    }
}
function round(f,k,tone) {
    const w=f.w;
    f.panel(w/2,.18,w,f.H-.18,0,tone);
    f.band(w/2,15.47,w+.098,.226,.274,shadow);
    if(k===5) {
        for(let j=1;j<14;j++)f.panel(w/2,.876+1.06*j,w,.019,.013,'#948670');
        f.band(w/2,.18,w,.59,.085,'#726659');
        opening(f,3.12,1,2.37,1.76);
        opening(f,10.42,.8,2.55,1.97);
        f.band(10.39,.78,3.53,.87,.416,'#96a99a');
        cooler(f,8.28,2.35);
        f.band(w-.28,.19,.092,15.25,.123,iron);
        for(let j=0;j<4;j++) {
            const y=3.01+3.065*j;
            for(const x of [2.57,10.75]) {
                opening(f,x,y+.197,2.67,2.28,3,'#594d40');
                balcony(f,x,y);
            }
            opening(f,6.66,y+.85,.57,1.44,1,shadow);
            f.band(8.53,y,1.93,.177,.778,'#9a958c');
            f.box(8.53,y+.157,1.93,.52,.775,.14,'#b5ad9e');
            for(let i=0;i<5;i++)f.panel(7.63+i*.435,y+.654,.04,.466,.768,'#693c2d');
            for(const h of [.695,1.053])f.panel(8.51,y+h,1.82,.046,.78,'#693c2d');
            for(let i=0;i<4;i++) {
                const u=7.84+i*.435;
                for(const dir of [-1,1]) {
                    f.line(u,y+.709,u+dir*.149,y+.886,.034,.78,'#693c2d');
                    f.line(u,y+1.05,u+dir*.149,y+.886,.034,.78,'#693c2d');
                }
            }
        }
    } else if(k===2) {
        f.panel(4.29,.18,2.89,15.22,.016,'#c8c9bd');
        f.band(4.28,.18,1.74,14.52,.068,iron);
        for(let i=0;i<10;i++) {
            const y=.263+1.435*i,x=i%2?3.88:4.68;
            f.panel(x,y,.75,1.366,.085,'#81918c');
            f.panel(8.56-x,y,.757,1.369,.087,'#657870');
        }
        for(let j=0;j<5;j++)opening(f,1.53,.93+3.059*j,1.69,1.69);
    } else if(k!==11) repeat(f,.18,15.38,5);
}

function shops(f,k,tone,col) {
    // All shops remain in the existing ground layer. Only the eastern
    // stretch of the north face has blue glass above its storefront.
    const w=f.w,h=f.H-f.low,glassEnd=k===0?6.06:0;
    if(k!==0 && k!==7) {
        f.panel(w/2,f.low,w,h,0,col);
        if(k!==1)repeat(f,f.low,f.H,4);
        return;
    }
    const step=h/4;
    if(glassEnd) {
        f.panel(glassEnd/2,f.low,glassEnd,h,0,tone);
        for(let j=0;j<4;j++) {
            const y=f.low+step*j;
            f.panel(glassEnd/2,y,glassEnd,step*.35,.049,cream);
            f.panel(glassEnd/2,y+step*.94,glassEnd,step*.06,.057,iron);
        }
        for(let i=0;i<=4;i++)f.band(glassEnd*i/4,f.low,.071,h,.104,iron);
    }
    const width=w-glassEnd,mid=glassEnd+width/2;
    const buff='#d6c3ab';
    f.panel(mid,f.low,width,h,0,buff);
    f.band(mid,f.H-.158,width,.155,.206,zinc);
    const n=k===7?14:3,pitch=width/n;
    for(let i=0;i<n;i++) {
        const x=glassEnd+(i+.5)*pitch;
        const deep=(i%4===1 || i%4===3),plain=k===7 && (i===2 || i===9 || i===13);
        for(let j=0;j<3;j++) {
            const y=f.low+j*step+.228;
            opening(f,x,y+(plain ? .61 : .12),plain?1.05:2.51,plain?1.51:2.14,plain?1:3);
            if(plain)continue;
            const d=deep ? .974 : .318;
            f.band(x,y,2.938,.151,d,'#b7a995');
            if(deep)f.box(x,y+.14,2.935,.423,d,.162,buff);
            for(let m=0;m<3;m++) {
                const v=y+.61+m*.225;
                f.panel(x,v,2.926,.047,d+.046,iron);
                // Two exposed sides per rail return, no top or bottom boxes.
                for(const sign of [-1,1]) {
                    const p=x+sign*1.439;
                    const a=f.p(p,v,0),b=f.p(p,v,d+.046),c=f.p(p,v+.047,d+.046),q=f.p(p,v+.047,0);
                    f.surface(a,b,c,q,iron,1,0,0);
                    f.surface(a,b,c,q,iron,-1,0,0);
                }
            }
            for(const u of [x-1.439,x,x+1.439])f.panel(u,y+.14,.041,.946,d+.039,iron);
            if(i%3===1 && j!==1)cooler(f,x-1.65,y+1.49);
        }
        const y=f.low+step*3;
        if(i<4 || k===0)opening(f,x,y+.466,pitch-.117,step-.89,3,'#a9a59d','#474e53');
        else opening(f,x,y+.59,pitch*.51,step-.99);
    }
}

export function antonacheHouse(mb,b,col,tone,y0,shopTop) {
    const site=sites[b.sourceId];
    if(!site || !tone || !b.reviewedHeight || y0!==.18 || b.minH || b.assembly || b.sourceColour || b.sourceRoofColour ||
        b.material || b.holes?.length || b.overlapCut || b.passages?.length || b.h!==site.h || b.heightSourceCode===0 ||
        b.roofProfile?.shape!==site.shape || b.roofProfile.eavesM!==site.eaves ||
        (shopTop && (site.draw!==shops || shopTop<3 || shopTop>5.9)) ||
        b.ring?.length!==site.ring.length || site.ring.some(([x,z],i)=>
            Math.hypot(b.ring[i][0]-x,b.ring[i][1]-z)>.002))return null;
    if(site.draw===slope)return slope(mb,b,tone);
    const roof=roofMesh(b.ring,[],b.roofProfile,triangulate);
    if(!roof?.faces?.length)return null;
    if(b.sourceId==='w547626904')roof.wallColours=roof.wallNormals.map(([nx,,nz])=>nx>Math.abs(nz)?rgb(tone):col);
    const low=shopTop||y0, h=site.eaves;
    for(let k=0;k<b.ring.length;k++) {
        const a=b.ring[k],z=b.ring[(k+1)%b.ring.length];
        const f=streetFrame(mb,site.reverse?z:a,site.reverse?a:z,low,0,h);
        if(site.draw)site.draw(f,k,tone,col);
        else {
            f.panel(f.w/2,low,f.w,h-low,0,k===1?tone:col);
            if(k===1 || k===3) {
                f.line(0,h-.061,f.w/2,b.h-.061,.129,.091,shadow);
                f.line(f.w/2,b.h-.061,f.w,h-.061,.129,.091,shadow);
            } else {
                f.band(f.w/2,h-.138,f.w,.138,.115,shadow);
                repeat(f,low,h,5);
            }
        }
    }
    return roof;
}
