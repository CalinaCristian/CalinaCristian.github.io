// Puțul lui Zamfir 61–65. Survey references and scope in research/zamfir.md.
import {rgb,shadeRgb} from './geobuild.js';
import {streetFrame} from './mosilor-yard.js';
import {archedLight} from './romulus-arches.js';

const sites={
    w547822239:{n:65,h:12.12,e:6.6,levels:2,shape:'hipped',
        ring:[[-351.6823,331.3067],[-349.283,344.6981],[-339.6778,342.9867],[-338.5894,328.9618]]},
    w731853702:{n:63,h:9.88,e:9.88,levels:3,shape:'flat',
        ring:[[-362.0582,333.1404],[-352.8025,331.5623],[-350.5621,344.6648],[-354.9317,345.4094],[-359.8257,346.2429]]},
    w1504303036:{n:61,h:15.24,e:15.24,levels:5,shape:'flat',
        ring:[[-374.4838,335.7187],[-372.3943,348.8322],[-365.4824,347.732],[-367.5718,334.6185]]}
};
const tile='#9c493b',seam='#6e352b',ash='#666369',dark='#343034',wood='#583d35',
    plaster='#dedbcb',pearl='#c8c9c7',sash='#d5d3ca',steel='#68646a';
const mix=([x,z],[u,v],t)=>[x+(u-x)*t,z+(v-z)*t];
const lift=([x,z],y)=>[x,y,z];
const plan=([x,,z])=>[x,z];

// The terrace, hip, turret cap and dormer peaks share their world-space
// triangles with the roof-height query. Use the highest intersected skin.
function roofParts(){
    const faces=[],colours=[];
    function face(a,b,c,colour){
        faces.push((b[2]-a[2])*(c[0]-a[0])>(b[0]-a[0])*(c[2]-a[2])?[a,b,c]:[a,c,b]);
        colours.push(rgb(colour));
    }
    function plane(a,b,c,d,colour){
        face(a,b,c,colour);
        face(c,d,a,colour);
    }
    function heightAt(x,z,radius=0){
        let height=null,near=null;
        for(const [a,b,c] of faces){
            const u=b[0]-a[0],v=b[2]-a[2],s=c[0]-a[0],t=c[2]-a[2];
            const dx=x-a[0],dz=z-a[2],det=u*t-v*s,l=(dx*t-dz*s)/det,m=(dz*u-dx*v)/det;
            if(l>=-1e-7&&m>=-1e-7&&l+m<=1.0000001){
                height=Math.max(height??0,a[1]+l*(b[1]-a[1])+m*(c[1]-a[1]));
            }else if(radius>0){
                for(const [p,q] of [[a,b],[b,c],[c,a]]){
                    const X=q[0]-p[0],Z=q[2]-p[2];
                    const k=Math.max(0,Math.min(1,((x-p[0])*X+(z-p[2])*Z)/(X*X+Z*Z)));
                    if(Math.hypot(x-p[0]-k*X,z-p[2]-k*Z)<=radius)
                        near=Math.max(near??0,p[1]+(q[1]-p[1])*k);
                }
            }
        }
        return height??near;
    }
    return {faces,colours,face,plane,heightAt,walls:[],wallNormals:[]};
}

function light(f,x,y,w,h,n=2,d=.038,frame=sash){
    f.panel(x,y,w,h,d,frame);
    for(let i=0;i<n;i++)f.panel(x+(i+.5-n/2)*w/n,y+.066,w/n-.077,h-.132,d+.023,'#474e53');
    f.box(x,y-.038,w+.101,.061,d+.104,.156,ash);
}

// Narrow arched lights on the public side, side return and turret.
function villa(mb,ring,front,side,tone,roof){
    const [nw,sw,se,ne]=ring,e=front.H;
    const a=mix(sw,nw,.323),b=mix(se,ne,.323);
    roof.plane(lift(sw,e),lift(se,e),lift(b,e),lift(a,e),ash);
    const foot=mix(a,b,.48),back=mix(nw,ne,.48);
    const u=lift(mix(foot,back,.31),9.96),v=lift(mix(foot,back,.7),9.96);
    const [A,B,C,D]=[a,b,ne,nw].map(p=>lift(p,e));
    roof.face(A,B,u,tile);
    roof.plane(B,C,v,u,tile);
    roof.face(C,D,v,'#8c4134');
    roof.plane(D,A,u,v,'#a34e3e');
    for(const f of [front,side]){
        f.panel(f.w/2,.18,f.w,e-.18,0,tone);
        f.panel(f.w/2,.18,f.w,.62,.025,shadeRgb(tone,.61));
        f.band(f.w/2,e-.139,f.w,.139,.105,wood);
    }
    archedLight(front,5.13,.25,1.25,2.17,.62,2,wood,.038,'#474e53');
    archedLight(front,5.13,3.97,1.33,1.71,.67,2,wood,.038,'#526069');
    archedLight(side,1.29,.93,.66,1.328,.33,1,wood,.037,'#474e53');
    archedLight(side,3.05,3.86,.58,1.402,.29,1,wood,.037,'#474e53');
    for(const x of [8.33,11.52])light(side,x,3.77,.8,1.46,1,.037,wood);
    side.box(.42,.18,.105,6.32,.122,.146,ash);

    const at=(i,r,y)=>side.p(5.82+r*Math.cos(i*Math.PI/4),y,-1.22+r*Math.sin(i*Math.PI/4));
    for(let i=0;i<8;i++){
        const bottom=(i===1||i===2) ? .18 : 6.52;
        const f=streetFrame(mb,plan(at(i+1,1.36,0)),plan(at(i,1.36,0)),bottom,0,8.96);
        f.panel(f.w/2,bottom,f.w,8.96-bottom,0,tone);
        f.box(f.w/2,8.786,f.w,.174,.071,.093,wood);
        if(i===1||i===2)f.panel(f.w/2,8.12,.353,.428,.055,'#586671');
        roof.plane(at(i,1.366,8.96),at(i+1,1.366,8.96),at(i+1,.962,9.59),at(i,.962,9.59),seam);
        roof.face(at(i,.962,9.59),at(i+1,.962,9.59),at(0,0,12.12),tile);
    }
    light(side,5.64,4.43,.49,1.721,1,.17,wood);
    light(side,5.64,1.39,.49,1.47,1,.17,wood);
    side.box(6.34,.18,.116,6.34,.149,.17,wood);
    // The east eave has two triangular lights in the red roof.
    for(const x of [8.61,10.99]){
        const p=side.p;
        const a=p(x-.83,e,-.075),b=p(x+.83,e,-.075),c=p(x,e+1.22,-.075),d=p(x,e+1.22,-3.15);
        side.quad(a,c,c,b,wood);
        side.quad(p(x-.63,e+.087,-.048),p(x,e+1.027,-.048),p(x,e+1.027,-.048),p(x+.63,e+.087,-.048),'#363338');
        roof.face(a,c,d,tile);
        roof.face(b,c,d,'#84392e');
    }
}

// No. 63 has a bowed enclosed upper bay over an open iron balcony.
function rose(mb,f,side,col){
    const {w,H,p,box,panel}=f;
    const trim=shadeRgb(col,.73);
    panel(w/2,.18,w,H-.18,0,col);
    side.panel(side.w/2,.18,side.w,H-.18,0,trim);
    side.band(side.w/2,H-.109,side.w,.109,.067,ash);
    panel(w/2,.18,w,.51,.03,trim);
    box(2.42,.18,3.61,2.39,.035,.074,dark);
    for(let j=0;j<11;j++)panel(2.42,.26+j*.195,3.32,.165,.066,steel);
    light(f,6.91,.28,1.15,2.227,1);
    for(const x of [1.94,4.89,7.42])light(f,x,3.81,1.39,1.62,2);
    box(2.27,3.29,4.36,.164,.484,.51,trim);
    for(let j=0;j<=22;j++)panel(.18+j*.189,3.454,.033,.914,.45,dark);
    box(2.25,4.35,4.29,.052,.463,.059,dark);
    for(const x of [4.87,7.46])light(f,x,6.87,1.39,1.48,2);
    // Use a shallow arc for the projecting corner, no street-level extension.
    const knots=[[.045,.03],[.17,.34],[.42,.53],[.76,.592],[1.89,.592],[2.96,.55],[3.35,.441],[3.53,.285],[3.59,.03]];
    for(let i=1;i<knots.length;i++){
        const [x,d]=knots[i-1],[y,q]=knots[i];
        const g=streetFrame(mb,plan(p(x,0,d)),plan(p(y,0,q)),6.22,0,H-.68);
        g.panel(g.w/2,g.low,g.w,g.H-g.low,0,col);
        g.panel(g.w/2,g.low,g.w,.293,.014,trim);
        if(g.w>.91)light(g,g.w/2,6.87,g.w-.08,1.48,2,.028);
        f.surface(p(x,6.22,.014),p(y,6.22,.014),p(y,6.22,q),p(x,6.22,d),trim,0,-1,0);
        f.surface(p(x,g.H,.014),p(y,g.H,.014),p(y,g.H,q),p(x,g.H,d),ash,0,1,0);
    }
    box(w/2,H-.15,w,.15,.07,.088,steel);
    for(let j=0;j<9;j++)panel(.08+j*(w-.16)/8,H-.648,.048,.516,.039,steel);
    box(w/2,H-.684,w,.053,.079,.101,steel);
    box(5.97,6.93,.68,.52,.346,.365,pearl);
    panel(5.97,7.012,.51,.31,.369,ash);
}

function rail(f,a,b,y){
    for(const q of [a+.046,b-.046])f.box(q,y,.049,.994,.076,.05,steel);
    for(const level of [.186,.442,.697,.967])f.box((a+b)/2,y+level,b-a,.036,.084,.048,sash);
}

// No. 61. The street side is only 7 m wide. Cut the corner out of both
// elevations for the two open balconies. Keep the original footprint below.
function white(f,g,col){
    const {w,H,p,box,panel,surface}=f;
    const start=w-2.39,depth=1.32,bar=shadeRgb(col,.81);
    for(const [face,l] of [[f,w],[g,g.w]]){
        face.panel(l/2,.18,l,5.9,0,col);
        face.panel(l/2,12.08,l,H-12.08,0,col);
        for(const y of [2.92,5.94,8.94,11.94,14.84])face.band(l/2,y,l,.209,.093,bar);
        face.band(l/2,H-.095,l,.095,.103,ash);
    }
    panel(start/2,6.08,start,6,0,col);
    g.panel((g.w+depth)/2,6.08,g.w-depth,6,0,col);
    panel((w+start)/2,6.08,w-start,6,-depth,col);
    surface(p(start,6.08,0),p(start,6.08,-depth),p(start,12.08,-depth),p(start,12.08,0),bar,1,0,0);
    for(const y of [6.08,9.08]){
        box((start+w)/2,y,w-start,.124,.034,depth+.06,sash);
        light(f,start+1.12,y+.22,1.52,2.17,2,-depth+.031);
        rail(f,start,w,y+.124);
        rail(g,0,depth,y+.124);
    }
    surface(p(start,12.06,0),p(start,12.06,-depth),p(w,12.06,-depth),p(w,12.06,0),bar,0,-1,0);
    // East-facing glass-block screen and dark enclosed top storey.
    g.panel(1.472,3.41,2.06,2.29,.035,'#586671');
    for(let j=0;j<=9;j++)g.panel(.442+j*2.06/9,3.41,.037,2.29,.06,pearl);
    for(let j=0;j<=10;j++)g.panel(1.472,3.41+j*.229,2.08,.032,.08,pearl);
    for(const y of [3.51,6.49,9.49])light(f,2.11,y,2.91,1.83,3);
    light(f,w/2,12.42,w-.4,2.29,7,.059,dark);
    light(g,.94,12.42,1.65,2.29,2,.049,dark);
    panel(w/2,.18,w-.214,2.72,.045,'#353230');
    panel(1.008,.18,1.751,2.544,.068,'#beb096');
    light(f,1.024,1.53,1.48,1.024,2,.112);
    for(let j=0;j<20;j++)panel(2.102+j*.236,.18,.045,2.254,.119,plaster);
    for(const y of [.228,2.371])box(4.39,y,4.677,.082,.143,.083,plaster);
}

export function zamfir(b,mb,col,y0){
    const s=sites[b.sourceId],r=b.ring;
    if(!s||!b.reviewedHeight||!b.reviewedNoShopfront||b.sourceColour||b.sourceRoofColour||
        b.h!==s.h||b.levels!==s.levels||b.roofProfile?.eavesM!==s.e||b.roofProfile.shape!==s.shape||
        y0!==.18||b.minH||b.assembly||b.overlapCut||b.holes?.length||b.passages?.length||b.passageSolids||
        r?.length!==s.ring.length||!s.ring.every(([x,z],i)=>Math.hypot(x-r[i][0],z-r[i][1])<.01))return;
    // The street frontage of 63 runs in reverse and contains a seam
    // node on the straight edge. Keep the node on the original collider.
    const corners=s.n===63?[r[0],r[4],r[2],r[1]]:r;
    const [a,b0,c,d]=corners;
    const wall=(p,q)=>streetFrame(mb,p,q,y0,0,s.e);
    const front=wall(b0,c),side=wall(c,d),roof=roofParts();
    for(const f of [wall(a,b0),wall(d,a)])f.panel(f.w/2,y0,f.w,s.e-y0,0,col);
    if(s.n===65)villa(mb,corners,front,side,col,roof);
    else{
        if(s.n===63){
            const [A,B,C,D,E]=[a,b0,r[3],c,d].map(v=>lift(v,s.h));
            roof.plane(A,B,C,D,ash);
            roof.face(A,D,E,ash);
            rose(mb,front,side,col);
        }else{
            roof.plane(...corners.map(v=>lift(v,s.h)),ash);
            white(front,side,col);
        }
    }
    return roof;
}
