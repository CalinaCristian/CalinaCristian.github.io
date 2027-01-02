// Strada Pictor Arthur Verona 17, Romană drive coordinates.
// Multiple views and qualifications in research/verona-court.md.
import { streetFrame } from './mosilor-yard.js';
import { makeRoofProfile, roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { footprintCells } from './building-parts.js';

const house='w162494320', rear='w162494263', hall='w162494226';
const plans={
    [house]:{type:'detached',levels:2,flags:16,h:8.93548,shape:'hipped',attic:0,
        ring:[[684.2555,602.3354],[682.6105,619.8054],[696.9944,621.628],[699.8235,589.5441],
            [692.5362,588.844],[690.8435,588.6773],[689.1111,602.8355]]},
    [rear]:{type:'',levels:0,flags:0,h:12.8,shape:'flat',
        ring:[[694.7375,569.007],[692.5362,588.844],[699.8235,589.5441],[702.5334,569.6515]]},
    [hall]:{type:'apartments',levels:2,flags:16,h:9,shape:'gabled',attic:1,
        ring:[[709.8923,568.3624],[720.9306,569.7627],[716.1704,618.0717],[704.9096,616.5603]]}
};

function same(b,p,tags){
    if(!b || b.skip || b.underground || b.name || b.poiSign!=null || b.minH || b.passages?.length ||
        b.sourceColour || b.material || b.sourceRoofColour || b.sourceSurface || b.assembly || b.overlapCut ||
        b.holes?.length || b.reviewedHeight || b.flags!==p.flags || b.heightSourceCode!==(p.levels?0:2) ||
        b.levels!==p.levels || b.type!==p.type || !(Math.abs(b.h-p.h)<.0001) ||
        b.roofProfile?.shape!==p.shape || b.roofProfile.heightSource!==(p.levels?'OSM building:levels estimate':'style estimate') ||
        b.ring.length!==p.ring.length || !p.ring.every(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.002))return false;
    const literal=p.levels?{'building:levels':'2','roof:levels':String(p.attic),'roof:shape':p.shape}:{};
    for(const t of [tags,b.roofProfile.raw,b.roofProfile.originalOSM]){
        if(t && Object.keys(t).some(k=>/^(?:height|min_height|building:|roof:|demolished|construction|shop|amenity|office)/.test(k)
            && t[k]!==literal[k]))return false;
    }
    return Object.keys(literal).every(k=>b.roofProfile.raw?.[k]===literal[k]);
}

// Narrow only the runtime ring. All points remain inside the old index
// envelope. Nothing is written through to the OSM pack or its roof cache.
export function veronaCourt(buildings,data,tones,polyOnRibbon){
    if(!polyOnRibbon || !tones[house] || !tones[rear] || !tones[hall])return;
    const members=new Set(),other=[];
    let pavilion,wing;
    for(const b of buildings){
        const source=b.sourceId;
        if(plans[source]){
            if(!same(b,plans[source],data.buildingSourceTags?.[source]) || data.pois?.some(row=>row[6]===b.i))return;
            members.add(b);
            if(source===hall)pavilion=b;
            if(source===rear)wing=b;
        }else if(!b.skip && b.ring?.length && !(b.x0>725||b.x1<695||b.z0>623||b.z1<566))other.push(b.ring);
    }
    if(members.size!==3 || !pavilion || !wing || ![...members].some(o=>o.sourceId===house))return;
    const [a,b,c,d]=pavilion.ring;
    const point=(x,z)=>{
        const [u,,v]=frame.p(x,0,z);return [u,v];
    };
    const frame=streetFrame(null,a,b,0,0,0);
    const envelope=[point(-6.93,0),point(11.14,0),point(12.65,52.8),point(-6.08,52.8)];
    if(footprintCells(envelope,other).some(c=>c.covered.length)||polyOnRibbon(envelope))return;
    const quarter=(a,b)=>a.map((v,i)=>v*.75+b[i]*.25);
    const ring=[a,b,quarter(b,c),quarter(a,d)];
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
    const area=Math.abs(ring.reduce((s,[x,z],i)=>s+x*ring[(i+1)%4][1]-z*ring[(i+1)%4][0],0))*.5;
    for(const o of [pavilion,wing]){
        o.veronaSource={ring:o.ring,roofProfile:o.roofProfile,h:o.h,levels:o.levels};
        if(o===pavilion)Object.assign(o,{ring,x0,x1,z0,z1,c:[(x0+x1)*.5,(z0+z1)*.5],area,h:3.84,roof:'flat',levels:1});
        else Object.assign(o,{h:6.26,levels:2});
        o.roofProfile=makeRoofProfile({ring:o.ring,height:o.h,heightSource:'street-level review estimate',
            tags:{__originalDimensions:o.veronaSource.roofProfile.raw}});
    }
    return {members,pavilion,wing,a,b};
}

const white='#f5f0e3',limestone='#d5c6ad',wood='#482c24',metal='#47494a',render='#e6d8c3';
const base='#764f41',groove='#9f8e79',pipe='#e0b12c',steel='#94928d';
function casement(f,x,y,w,h,blind=false){
    f.panel(x,y,w+.116,h+.044,.03,'#8a7b6a');
    f.panel(x,y+.015,w,h,.046,blind?'#bda990':wood);
    if(!blind){
        for(const side of [-1,1])f.panel(x+w*side*.232,y+.073,w*.402,h-.148,.062,side===1?'#474e53':'#526069');
        f.panel(x,y+h*.74,w,.063,.084,wood);
    }
    f.band(x,y-.082,w+.23,.082,.147,limestone);
    f.band(x,y-.018,w+.27,.031,.17,'#726456');
}
function moulding(f,w,h){
    f.band(w*.5,.18,w,.42,.016,base);
    f.band(w*.5,3.18,w,.14,.086,limestone);
    f.band(w*.5,3.27,w,.06,.132,'#aa977d');
    f.band(w*.5,h-.177,w,.177,.16,limestone);
    f.band(w*.5,h-.068,w,.067,.227,wood);
}
function compressor(f,x,y){
    f.box(x,y,.79,.519,.365,.34,'#cdc8bc');
    f.panel(x-.063,y+.055,.48,.405,.38,metal);
    for(let i=0;i<5;i++)f.panel(x-.063,y+.086+.079*i,.483,.025,.392,steel);
}
function entrance(f,x,ornate=false){
    casement(f,x, .406,1.19,2.19);
    f.panel(x,.451,1.15,.58,.113,wood);
    for(let i=0;i<3;i++)f.band(x,.107+i*.1,1.98-i*.15,.102,1.09-i*.19,limestone);
    f.box(x,2.675,1.81,.082,.98,.99,'#57342b');
    for(const side of [-1,1]){
        const u=x+.82*side;
        f.surface(f.p(u,2.41,0),f.p(u,2.55,0),f.p(u,2.66,.87),f.p(u,2.59,.87),metal,side,0,0);
        if(!ornate)continue;
        f.box(u,2.038,.038,.63,.138,.042,metal);
        for(let i=0;i<9;i++){
            const at=t=>f.p(u,2.338+Math.sin(t)*.233,.374+Math.cos(t)*.233);
            const a=i*Math.PI*2/9,b=(i+1)*Math.PI*2/9;
            f.surface(at(a),at(b),f.p(u,2.338+Math.sin(b)*.211,.374+Math.cos(b)*.211),
                f.p(u,2.338+Math.sin(a)*.211,.374+Math.cos(a)*.211),metal,side,0,0);
        }
    }
}
function front(f){
    const w=f.w;
    moulding(f,w,f.H);
    for(let i=0;i<7;i++)f.panel(w/2,.81+i*.335,w,.018,.021,groove);
    for(const x of [.39,w-.39])for(let i=0;i<8;i++)f.band(x,3.34+i*.31,.64,.285,.114,limestone);
    for(let i=0;i<4;i++){
        const x=w*(.188+i*.208);
        casement(f,x,1.018,1.33,1.833,i===1);
        f.band(x,.797,1.437,.141,.054,limestone);
        for(const s of [-1,1])f.band(x+s*.685,.774,.193,.178,.114,limestone);
        f.band(x,2.856,.26,.237,.141,limestone);
        f.band(x,2.968,.31,.102,.168,render);
        casement(f,x,3.98,1.34,1.61);
        f.band(x,3.409,1.86,.457,.069,limestone);
        f.panel(x,3.478,1.39,.318,.093,render);
        for(let j=0;j<5;j++){
            const dx=.112*Math.cos(j*Math.PI/5),dy=.112*Math.sin(j*Math.PI/5);
            f.line(x-dx,3.635-dy,x+dx,3.635+dy,.037,.116,groove);
        }
        for(const s of [-1,1])f.band(x+s*.831,3.95,.19,1.728,.121,limestone);
        f.band(x,5.68,2.066,.086,.156,limestone);
        f.band(x,5.768,2.2,.066,.22,white);
    }
    compressor(f,w*.254,3.933);
    const n=Math.round(w/.395);
    for(let i=0;i<n;i++)f.band((i+.5)*w/n,f.H-.292,.089,.115,.124,'#c1ad94');
}
function villa(f){
    const w=f.w;
    moulding(f,w,f.H);
    for(let i=0;i<8;i++)f.panel(w/2,.8+i*.30,w,.018,.021,groove);
    entrance(f,13.09,true);
    for(const x of [3.71,8.44,11.09,15.15,18.12,21.01,23.92,26.74,29.55]){
        casement(f,x,x===11.09||x===15.15?1.33:1.02,1.11,x===11.09||x===15.15?.963:1.674);
        casement(f,x,3.77,1.13,1.64);
        f.band(x,5.52,1.56,.078,.126,limestone);
    }
    for(const x of [2.64,7.38,12.36,18.96,22.21,25.01,28.09])compressor(f,x,3.47);
    compressor(f,16.493,1.973);
    compressor(f,16.493,1.099);
    for(const x of [1.62,10,17.04,24.95])f.band(x,.254,.089,5.94,.153,metal);
    f.box(9.27,2.96,16.46,.06,.22,.066,pipe);
    for(const x of [1.07,17.46])f.box(x,.845,.071,2.18,.23,.071,pipe);
    f.box((17.46+w)/2,.84,w-17.46,.065,.25,.061,pipe);
    f.box(w-1.04,.18,1.122,1.326,.72,.728,steel);
    f.panel(w-1.04,.37,.95,1.03,.741,metal);
    for(let i=0;i<5;i++)f.panel(w-1.44+i*.2,.37,.023,1.03,.754,white);
    for(let i=0;i<4;i++)f.panel(w-1.04,.49+i*.246,.95,.026,.756,white);
}

function annex(f){
    const w=f.w;
    moulding(f,w,f.H);
    f.band(1.04,.635,2.08,5.39,.136,render);
    f.panel(1.15,3.88,.679,1.73,.153,wood);
    f.panel(1.15,3.93,.53,1.256,.163,'#474e53');
    f.panel(1.15,5.256,.53,.315,.163,'#526069');
    entrance(f,3.25);
    for(const x of [5.16,8.13,11.86,15.07,18.18]){
        casement(f,x,1.061,1.029,1.42);
        casement(f,x,3.827,1.019,1.587);
    }
    for(const x of [6.59,16.53]){
        compressor(f,x,3.466);
        f.band(x+.518,.186,.07,5.92,.156,metal);
    }
}
function glazing(f,tone){
    const w=f.w,c=w/2,bay=w*.597,step=bay/6,a=c-bay/2;
    // A real recess. Open in front of the red seats below the shades.
    f.panel(c,.18,w,.19,0,'#c3c3b9');
    for(const x of [a/2,w-a/2]){
        f.panel(x,.37,a,f.H-.37,0,tone);
        for(let j=0;j<16;j++)f.panel(x+a*((j+.5)/16-.5),.392,.015,f.H-.413,.018,'#c4caca');
    }
    f.panel(c,3.13,bay,f.H-3.13,0,tone);
    f.band(c,.319,bay+.11,.068,.12,white);
    f.panel(c,.37,bay,2.76,-1.51,'#3f454b');
    const {surface,p}=f;
    for(const x of [a,w-a])surface(p(x,.37,0),p(x,3.13,0),p(x,3.13,-1.51),p(x,.37,-1.51),steel,x===a?1:-1,0,0);
    surface(p(a,.37,0),p(w-a,.37,0),p(w-a,.37,-1.51),p(a,.37,-1.51),'#6f706b',0,1,0);
    for(let j=0;j<6;j++){
        const x=a+step*(j+.5);
        f.panel(x,1.45,step,1.686,-.03,'#68b6d6');
        f.box(x,.804,.439,.055,-.619,.352,'#763035');
        for(const s of [-1,1])f.box(x+s*.19,.37,.029,.44,-.66,.029,steel);
        if(j%2===0){
            f.box(x+step*.5,1.085,1.56,.059,-.993,.41,'#926347');
            f.box(x+step*.5,.37,.081,.718,-1.19,.083,metal);
        }
    }
    for(let j=0;j<=6;j++)f.box(a+step*j,.37,.086,2.76,.057,.155,'#c6c9c8');
    f.band(c,3.692,w,.146,.142,steel);
}

export function veronaWall(mb,b,k,colour,back){
    const id=b.sourceId;
    if(id===house&&k!==1&&k!==2)return false;
    const [a,c]=[b.ring[k],b.ring[(k+1)%b.ring.length]];
    const f=id===hall?streetFrame(mb,c,a,.18,0,b.h):streetFrame(mb,a,c,.18,0,b.roofProfile.eavesM);
    if(id===hall && k===2)glazing(f,colour);
    else{
        f.panel(f.w/2,.18,f.w,f.H-.18,0,id===house||k===2||id===hall&&k===3?colour:back);
        if(id===house)(k===1?front:villa)(f);
        if(id===rear && k===2)annex(f);
    }
    return true;
}
export function veronaRoof(mb,b,tone,back){
    if(b.sourceId===house)return null;
    for(let k=0;k<b.ring.length;k++)veronaWall(mb,b,k,tone,back);
    return roofMesh(b.ring,[],b.roofProfile,triangulate);
}

export function veronaPaving(mb,site,props){
    const f=streetFrame(mb,site.a,site.b,0,0,0),{p}=f;
    const start=mb.ic,angle=Math.atan2(site.a[1]-site.b[1],site.b[0]-site.a[0]);
    const point=(x,z)=>{const a=p(x,0,z);return [a[0],a[2]]};
    function block(x,z,w,d,h,kind){
        const [u,v]=point(x,z);
        props.push({x:u,z:v,angle,hw:w/2,hd:d/2,r:Math.hypot(w,d)/2,poly:null,h,kind,prop:true,estimated:true});
    }
    const floor=(x0,x1,z0,z1,y,tone)=>f.surface(p(x0,y,z0),p(x0,y,z1),p(x1,y,z1),p(x1,y,z0),tone,0,1,0);
    // Irregularity in the paving course colour without per-tile geometry.
    floor(-7.29,12.49,12,52.79,.126,'#a99884');
    for(let i=0;i<31;i++){
        const z=12.21+i*1.297;
        floor(-7.29,12.49,z,z+1.277,.153,['#b5a796','#b2a696','#b7a996'][i%3]);
        for(let j=0;j<3;j++)floor(-7.29,12.49,z+j*.319+.298,z+j*.319+.318,.167,'#a19385');
        for(let j=0;j<8;j++){
            const x=-7.27+(j+(i%2)*.5)*2.446;
            floor(x,x+.022,z,z+1.274,.168,'#a19385');
        }
    }
    floor(.98,4.575,19.04,41.22,.174,'#6c773c');
    for(const x of [.91,4.645])f.box(x,.15,.14,.045,41.34,22.42,limestone);
    for(const d of [19.04,41.34])f.box(2.778,.15,3.57,.045,d,.12,limestone);
    floor(.17,11.54,12,14.66,.174,'#748143');
    floor(11.47,12.49,12.24,51.75,.174,'#687939');
    // Low rendered boundary beside the OAR garden. Keep the opening to
    // the right of the main steps and behind the existing footway.
    f.box(12.31,.129,.208,2.04,52.66,40.28,render);
    f.box(12.31,2.164,.257,.108,52.658,40.29,limestone);
    block(12.31,32.52,.215,40.28,2.275,'verona-boundary');
    const iron='#514f51';
    f.box(6.21,.132,12.17,.509,52.621,.279,limestone);
    f.box(6.21,.627,12.19,.092,52.661,.356,white);
    for(let j=0;j<=46;j++){
        const x=.19+j*.262;
        f.box(x,.711,j%6?.032:.084,1.44,52.55,.045,iron);
    }
    for(const y of [.74,1.86,1.99])f.box(6.21,y,12.166,.048,52.56,.068,iron);
    block(6.21,52.48,12.19,.356,2.15,'verona-railing');
    f.box(-.13,.144,.539,2.04,52.765,.436,render);
    f.box(-5.812,.143,.52,2.04,52.765,.436,render);
    for(const x of [-5.812,-.13])block(x,52.547,.539,.436,2.19,'verona-pillar');
    return (mb.ic-start)/3;
}

// The central lawn in photographs 03 and 08 has no OSM tree points.
// Use the ordinary seasonal deciduous model, keeping surveyed trees first.
export function veronaTrees(placeTree){
    const [a,b]=plans[hall].ring;
    const {p}=streetFrame(null,a,b,0,0,0);
    for(const [u,d,h] of [[2.62,20.9,7.6],[3.4,25.24,7.3],[2.05,29.6,7.9],[3.12,34.2,8.6],[2.09,39.6,8.3]]){
        const [x,,z]=p(u,0,d);
        placeTree(x,z,1,'garden',false,1,{h,species:'generic',crownRadiusM:1.75,veronaLawn:true});
    }
}
