// Calea Moșilor, between the two chamfered corners. See research/mosilor-corner.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { roofFromFaces } from './dinamo-north.js';
import { matchesMosilor } from './mosilor-corner-plan.js';

const corner='w162456253', gate='w1173133013', attic='w1173133012', shop='w187078739';
const sections = {
    [corner]:[11,12,19,1.23,6], [gate]:[0,14,7,.75,2],
    [attic]:[0,1,7,1.24,3], [shop]:[10,0,7.48,1.08,2]
};
const light=rgb('#e5d8c3'), stone=rgb('#b79f89'), ochre=rgb('#b68662'), soot=rgb('#7b695d');
const wine=rgb('#672435'), brick=rgb('#985047'), wood=rgb('#4f2921'), oak=rgb('#94603f');
const dark=rgb('#29232a'), iron=rgb('#403b3b'), grey=rgb('#837d75'), tile=rgb('#736d64');
const glass=rgb('#384047'), sky=rgb('#5d6a70'), shade=rgb('#292836'), brass=rgb('#bd925f');

function metalRoof(b) {
    const r=b.ring, id=b.sourceId, [i,j]=sections[id], [x,z]=r[i], [u,v]=r[j];
    const len=Math.hypot(u-x,v-z), dx=(u-x)/len, dz=(v-z)/len;
    const ridge=(s,t,h=b.h)=>[x+dx*s+dz*t,h,z+dz*s-dx*t];
    const e=r.map(([a,c])=>[a,b.roofProfile.eavesM,c]), tin=rgb(b.roofColour);
    const faces=[],colours=[];
    function facet(a,c,d,k) {
        const upward=(c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2]);
        faces.push(upward>0?[a,c,d]:[a,d,c]);
        colours.push(shadeRgb(tin,[.92,1.02,.89,1.08,.98][k%5]));
    }
    function span(k,...path) {
        let at=e[(k+1)%e.length];
        for(const p of path){facet(e[k],at,p,k);at=p;}
    }
    if(id===corner){
        const a=ridge(7.6,7.5),m=ridge(29,7.75),c=ridge(45,7.2),d=ridge(51,21.6),w=ridge(42,23);
        span(0,d);span(1,d);span(2,w,d);span(3,c,w);span(4,m,c);span(5,m);
        span(6,m);span(7,m);span(8,a,m);span(9,a);span(10,a);span(11,c,m,a);
        span(12,c);span(13,d,c);facet(c,d,w,1);
    } else if(id===gate){
        // Follow both rear wings. The long narrow strip between them stays open.
        const a=ridge(3,6.8),c=ridge(11.8,6.8),m=ridge(3,14.4),w=ridge(11.4,14.4),
            k=ridge(2.9,30.7),l=ridge(10.8,30.8);
        span(0,a);span(1,m,a);span(2,k,m);span(3,k);span(4,k);span(5,k);span(6,k);
        span(7,m,k);span(8,w,m);span(9,l,w);span(10,l);span(11,w,l);
        span(12,w);span(13,c,w);span(14,a,c);
        facet(a,m,w,2);facet(a,w,c,3);
    } else if(id===attic){
        const p=ridge(.72,.63,6.86),q=ridge(8.91,.63,6.86);
        const a=ridge(4.9,5),m=ridge(4.2,20.6),k=ridge(6,23.4);
        span(0,q,p);facet(p,q,a,2);facet(e[0],p,a,1);facet(e[1],a,q,1);
        span(1,a);span(2,a);span(3,m,a);span(4,m);span(5,k,m);
        span(6,k);span(7,k);span(8,k);span(9,m,k);span(10,a,m);span(11,a);
    } else {
        const a=ridge(9.6,4.8),m=ridge(2.4,5.1),c=ridge(2.1,23.4),d=ridge(10.5,23.6);
        span(0,a);span(1,m,a);span(2,c,m);span(3,d,c);span(4,d);span(5,c,d);
        span(6,c);span(7,m,c);span(8,m);span(9,m);span(10,a,m);
    }
    return {...roofFromFaces(faces,[],[],3.2),colours};
}

function crown(f,y,c,depth=.21) {
    f.box(f.L/2,y-.32,f.L,.074,depth*.6,stone);
    f.box(f.L/2,y-.24,f.L,.148,depth,c);
    f.box(f.L/2,y-.092,f.L,.092,depth+.09,soot);
}
function opening(f,x,y,w,h,surround,arch=false) {
    const pane=h>1.5?glass:sky;
    const variant=Math.abs(Math.round(2.46*x+3.46*y))%5;
    f.panel(x,y,w+.12,h+.085,shade,.032);
    f.panel(x,y+.03,w,h,wood,.045);
    f.panel(x,y+.095,w-.15,h-.146,pane,.055);
    // Pale blinds or sky reflections behind the timber transoms.
    const bars=w>1.91?3:2;
    const inset=(w-.15)/bars;
    for(let i=0;i<bars;i++){
        const u=x+(i-(bars-1)/2)*inset;
        f.panel(u,y+h*.72,inset-.028,h*.217,variant===2?rgb('#a5a39d'):sky,.063);
        if(variant===0 || variant===1)f.panel(u,y+.16,inset-.049,h*.71-.19,
            variant===0?rgb('#817c71'):rgb('#647073'),.06);
    }
    for(let i=1;i<bars;i++)f.panel(x+w*(i/bars-.5),y+.045,.054,h-.08,wood,.077);
    f.panel(x,y+h*.71,w,.058,wood,.081);
    for(const s of [-1,1])f.panel(x+s*(w/2+.11),y-.04,.13,h+.13,surround,.105);
    f.box(x,y-.106,w+.45,.109,.182,surround);
    if(!arch){
        f.panel(x,y+h+.049,w+.4,.113,surround,.127);
        f.box(x,y+h+.153,w+.52,.056,.162,light);
        return;
    }
    const point=(i,d,t)=>[x+Math.cos(i*Math.PI/10)*(w/2+d),y+h+.035+Math.sin(i*Math.PI/10)*(.42+d),t];
    for(let i=0;i<10;i++){
        f.triangle([[x,y+h+.028,.064],point(i,0,.064),point(i+1,0,.064)],glass);
        f.surface([point(i,0,.109),point(i,.17,.109),point(i+1,.17,.109),point(i+1,0,.109)],surround);
    }
    f.box(x,y+h+.362,.17,.29,.146,stone);
}
function balcony(f,x,y,w,d,rail=iron) {
    f.box(x,y-.18,w+.23,.18,d+.09,stone);
    f.box(x,y-.08,w+.31,.083,d+.14,light);
    for(const h of [.045,.66,.745])f.box(x,y+h,w,.036,.045,rail,d);
    const count=Math.ceil(w/.174);
    for(let i=0;i<=count;i++)f.panel(x+w*(i/count-.5),y,.031,.77,rail,d+.04);
    for(const s of [-1,1]){
        f.box(x+s*w/2,y+.742,.038,.044,d,rail);
        f.box(x+s*w*.39,y-.358,.189,.18,d*.62,stone);
    }
}
function grooves(f,h,n,c) {
    for(let i=10;i<n;i++)f.panel(f.L/2,i*h/n,f.L,.014,c,.009);
}
function shutter(f,x,w,y,h) {
    f.box(x,y,w,h,.076,iron);
    f.panel(x,y+.04,w-.12,h-.12,grey,.083);
    for(let k=1;k<h/.14-1;k++)f.panel(x,y+k*.14,w-.12,.021,tile,.098);
    f.box(x,y+h-.115,w+.18,.146,.19,tile);
}

// A cut in the ground floor only, with a recessed back, jambs and soffit.
// The original threshold remains closed to players and traffic.
function recess(f,x,w,h,d) {
    const a=x-w/2,b=x+w/2;
    f.panel(x,0,w,h,shade,-d);
    for(const s of [a,b])f.surface([[s,0,0],[s,h,0],[s,h,-d],[s,0,-d]],stone,s===a?f.right:f.left);
    f.surface([[a,h,0],[b,h,0],[b,h,-d],[a,h,-d]],soot,[0,-1,0]);
    f.surface([[a,.014,0],[b,.014,0],[b,.014,-d],[a,.014,-d]],tile,[0,1,0]);
    for(const s of [a,b])f.box(s,0,.093,h,.112,wood);
    f.box(x,h-.063,w+.15,.124,.143,wood);
}
function cabinet(f,x,w,h,grille=false) {
    recess(f,x,w,h,.98);
    const frame=grille?grey:wood;
    f.box(x,.05,w-.09,.49,.63,frame,-.84);
    for(let k=0;k<3;k++){
        const y=.55+.47*k, n=Math.floor((w-.3)/.268);
        f.box(x,y,w-.12,.04,.51,oak,-.89);
        for(let i=0;i<n;i++){
            const a=x+(i-(n-1)/2)*.268,idx=(k*3+i)%5;
            const ht=.161+.048*idx;
            f.box(a,y+.04,.195,ht,.21,[light,brick,ochre,sky,brass][idx],-.73);
            if((i+k)%3===0)f.box(a,y+.11,.139,.068,.036,stone,-.52);
        }
    }
    f.box(x,.03,w,.33,.083,frame);
    f.box(x,h-.53,w,.067,.093,frame);
    for(const s of [-1,1])f.box(x+s*w*.26,.28,.058,h-.32,.1,frame);
    if(grille){
        for(let j=1;j<h/.185;j++)f.box(x,.185*j,w,.023,.035,light,.109);
        for(let j=1;j<w/.34;j++)f.box(x-w/2+.34*j,0,.019,h,.029,light,.113);
    }
}

function awning(f,x,w,h) {
    // The barrel-shaped cloth projects over the pavement, with closed ends.
    const a=x-w/2,b=x+w/2;
    const profile=[[h+.37,.03],[h+.32,.28],[h+.19,.58],[h-.097,.78],[h-.29,.79]];
    for(let i=1;i<profile.length;i++){
        const [y,d]=profile[i-1],[z,e]=profile[i];
        f.surface([[a,y,d],[b,y,d],[b,z,e],[a,z,e]],shadeRgb(wine,1.36-.096*i),[f.normal[0],i===4?0:.54,f.normal[2]]);
        for(const s of [a,b])f.triangle([[s,h-.29,0],[s,y,d],[s,z,e]],wine,s===a?f.left:f.right);
    }
    f.box(x,h-.3,w,.037,.8,wood);
}
// Low sills, dark timber jambs, warm sheers, chairs seen edge-on through
// the corner windows. The furniture is illustrative, not a tenant survey.
function dining(f,x,w,bay) {
    recess(f,x,w,2.37,1.87);
    f.panel(x,.37,w-.05,1.72,bay%3===0?stone:ochre,-1.85);
    f.box(x,.07,w,.444,.146,soot);
    f.box(x,.517,w,.066,.164,light);
    for(const s of [-1,1]){
        f.box(x+s*.416*w,.56,.117*w,1.67,.124,wine,-.586);
        f.box(x+s*.36*w,.565,.044,1.723,.165,oak,-.507);
        f.box(x+s*.395*w,1.011,.151*w,.054,.149,brass,-.45);
    }
    const a=x+[.2,-.29,0,.06][bay%4];
    f.box(a,.709,w*.52,.12,.634,light,-1.34);
    f.box(a,.825,.127,.211,.158,brass,-1.11);
    for(const s of [-1,1]){
        f.box(a+s*w*.273,.453,.079,.626,.507,wood,-1.27);
        f.box(a+s*.244,.828,.086,.139,.078,light,-.912);
    }
    if(bay%2){
        f.box(a,1.665,.026,.68,.026,dark,-1.385);
        f.box(a,1.534,.419,.168,.319,brass,-1.541);
        f.box(a,1.493,.31,.048,.242,light,-1.514);
    }
    f.box(x,2.027,w,.043,.062,wood);
}
function at94(f,i) {
    const cut=i===9;
    const n=cut?1:i===7?8:i===8?1:4, step=f.L/n;
    grooves(f,6,23,ochre);
    crown(f,6.4,light);
    f.box(f.L/2,2.94,f.L,.12,.148,ochre);
    f.box(f.L/2,3.066,f.L,.083,.205,light);
    for(let j=0;j<n;j++){
        const x=step*(.5+j), w=step*.82;
        opening(f,x,cut?3.25:3.58,cut?1.28:1.19,cut?2.27:1.94,light);
        if(cut || (i===7 && j===2))balcony(f,x,3.21,1.78,.57);
        if(i===7 && j<4) {
            f.box(x,.068,w,2.51,.112,wood);
            f.panel(x,.16,w-.19,2.25,glass,.12);
            f.box(x,.161,.065,2.28,.034,grey,.13);
        } else {
            dining(f,x,w,j+i);
            if(cut || (i===10 && j===1) || (i===7 && j===6))
                f.letter(x,2.239,.803,'GOLDEN FALCON',w*.88,.202,'#672435','#efe0bf');
            awning(f,x,w+.13,2.396);
        }
    }
}
function at92(f) {
    const middle=f.L/2;
    crown(f,5.76,stone);
    for(let j=0;j<5;j++){
        const x=middle+1.76*(j-2);
        opening(f,x,j===2?2.62:2.98,j===2?1.37:1.02,j===2?2.26:1.84,stone);
        if(j===2){
            f.triangle([[x-.94,5.085,.172],[x+.94,5.085,.172],[x,5.423,.172]],stone);
            balcony(f,x,2.712,2.34,.682);
        }
        // The dormers break through the steep front pitch.
        f.box(x,5.742,1.05,.716,.64,soot,-.64);
        f.panel(x,5.771,.88,.645,glass,.021);
        f.box(x,6.155,.87,.042,.046,wood);
        for(let k=0;k<9;k++){
            const arc=(i,t)=>[x+(.44+t)*Math.cos(i*Math.PI/9),6.4+(.35+t)*Math.sin(i*Math.PI/9),.036+t*.5];
            f.triangle([[x,6.398,.03],arc(k,0),arc(k+1,0)],glass);
            f.surface([arc(k,0),arc(k,.089),arc(k+1,.089),arc(k+1,0)],stone);
            const a=arc(k,.089),b=arc(k+1,.089);
            f.surface([a,b,[b[0],b[1],-.7],[a[0],a[1],-.7]],tile,[0,1,0]);
        }
    }
    cabinet(f,middle-2.751,3.406,2.322);
    cabinet(f,middle+2.751,3.406,2.322,true);
    f.box(middle,0,1.441,2.5,.108,dark);
    for(let j=0;j<7;j++)for(const s of [-1,1])f.panel(middle+s*.345,.126+j*.326,.44,.186,iron,.121);
    f.box(middle-2.75,2.12,3.52,.4,.39,shade);
    f.box(middle+2.75,2.24,3.52,.39,.167,light);
    f.letter(middle+2.75,2.434,.177,'METALO-CHIMICE',3.07,.282,'#e5d8c3','#242238');
}
function at90(f) {
    const x=f.L/2;
    for(let i=1;i<9;i++)for(const s of [-1,1]){
        f.panel(x+s*2.296,.345*i,1.597,.032,soot,.008);
        f.panel(x+s*7.18,.345*i,.762,.032,soot,.008);
    }
    crown(f,6.25,stone);
    for(const s of [-1,0,1]){
        const c=x+s*4.92;
        for(const q of [-1,1])opening(f,c+q*.755,3.288,1.16,1.91,stone);
        balcony(f,c,3.321,3.45,.616);
        if(s===0) {
            f.triangle([[x-1.67,5.461,.166],[x+1.67,5.461,.166],[x,5.874,.166]],stone);
            f.triangle([[x-1.29,5.49,.192],[x+1.29,5.49,.192],[x,5.773,.192]],soot);
        }
    }
    for(const v of [.38,x-2.47,x+2.47,f.L-.38]){
        f.box(v,3.15,.407,2.471,.091,stone);
        f.box(v,5.514,.54,.315,.153,soot);
        f.box(v,5.689,.667,.166,.214,stone);
    }
    // The left bay is boarded and glazed in the 2017 photograph.
    recess(f,x-4.951,3.657,2.511,.384);
    for(let i=-2;i<=2;i++){
        const a=x-4.951+i*.695;
        f.box(a,0,.687,.696,.078,grey,-.299);
        f.box(a,.696,.687,1.8,.091,i===-1?soot:sky,-.26);
        f.box(a+.34,.015,.042,2.469,.207,stone,-.173);
    }
    for(const y of [.61,1.82,2.29])f.box(x-4.951,y,3.594,.085,.151,stone,-.126);
    shutter(f,x+4.951,3.657,.05,2.491);
    f.box(x+4.951,2.543,3.68,.388,.167,dark);
    f.letter(x+4.951,2.734,.174,'Magic',1.007,.285,'#29232a','#eee7da');
    f.box(x-1.99,1.57,.284,.372,.062,iron);
    f.panel(x-1.99,1.663,.213,.23,light,.074);
    recess(f,x,2.948,2.984,5.46);
    // A second plane behind the lattice makes the depth visible at an angle.
    f.panel(x,0,2.925,2.98,stone,-5.449);
    f.box(x,.282,1.295,2.372,.075,light,-5.444);
    for(const s of [-1,1]){
        f.panel(x+s*.281,.97,.44,1.18,glass,-5.357);
        f.box(x+s*.728,.02,1.435,.777,.081,grey);
        for(let i=0;i<5;i++){
            const c=x+s*(.19+i*.264);
            for(const sign of [-1,1]){
                const a=sign*.239;
                f.surface([[c-.122,1.23-a,.061],[c-.094,1.23-a,.061],
                    [c+.122,1.23+a,.061],[c+.094,1.23+a,.061]],grey);
            }
        }
        for(const y of [.769,.99,1.475])f.box(x+s*.742,y,1.428,.037,.039,iron);
    }
    f.box(x,1.675,2.942,.054,.09,iron);
    f.box(x,0,.042,1.705,.104,iron);
    f.box(x,2.585,1.08,.132,.051,stone,-5.301);
    for(let k=0;k<4;k++)f.box(x,2.841,2.938,.135,.161,wood,-.4-k*1.49);
    for(const s of [-1,1]){
        f.box(x+s*.849,.28,.184,2.391,.184,light,-5.363);
        f.box(x+s*.856,2.431,.308,.161,.337,soot,-5.372);
        f.box(x+s*1.22,1.084,.305,1.234,.049,sky,-5.325);
    }
    for(let i=0;i<3;i++)f.box(x,.045+i*.079,1.56,.079,.944-i*.239,grey,-5.442);
}
function curvedBand(f,x,y,w,h,depth,colour,posts=false) {
    const at=(i,v)=>[x+(i/10-.5)*w,y+v,.138+depth*(1-((i-5)/5)**2)];
    for(let i=0;i<10;i++){
        const a=at(i,0),b=at(i+1,0),c=at(i+1,h),d=at(i,h);
        if(posts){
            f.panel(a[0],y,.109,h,colour,a[2]-.027);
        } else {
            f.surface([a,b,c,d],colour);
            f.surface([c,d,[d[0],d[1],.074],[c[0],c[1],.074]],colour,[0,1,0]);
            f.surface([a,b,[b[0],b[1],.074],[a[0],a[1],.074]],stone,[0,-1,0]);
        }
    }
}
function at88(f,i) {
    const bend=i===12, across=i===13, n=bend?1:across?5:9, step=f.L/n;
    crown(f,17.77,light,.35);
    for(const y of [3.41,12.84,15.58]){
        f.box(f.L/2,y,f.L,.18,.386,stone);
        f.box(f.L/2,y+.18,f.L,.069,.442,light);
    }
    for(let j=0;j<n;j++){
        const x=step*(j+.5),pier=!bend && (j===0 || j===n-1 || (!across && j===4));
        shutter(f,x,Math.min(3.67,step*.776),.14,2.879);
        f.box(x,3.156,step*.59,.055,.141,iron);
        const w=bend?1.76:pier?2.69:2.38;
        for(const s of [-1,1]){
            const a=x+s*(step*.458);
            if(pier)f.box(a,3.68,.323,11.792,.251,shadeRgb(stone,1.16));
            f.box(x+s*(w/2+.231),13.134,.171,2.443,.227,light);
        }
        for(let k=0;k<3;k++){
            const y=3.98+k*2.882;
            opening(f,x,y,w,k===2 && !pier?1.85:2.15,light,k===2 && !pier);
            if(k===1 && !pier)balcony(f,x,y+.015,w+.068,bend?.348:.511,wood);
            else if(pier)f.box(x,y-.226,w+.575,.135,.283,stone);
        }
        opening(f,x,13.48,w,1.52,light);
        opening(f,x,16.186,w*.786,.875,stone);
        if(pier){
            f.box(x,13.086,w+.463,.483,.284,stone);
            for(let k=0;k<8;k++)f.panel(x+(k-3.5)*(w+.226)/8,13.129,.115,.387,soot,.294);
            f.box(x,13.565,w+.536,.082,.367,light);
        } else {
            curvedBand(f,x,12.995,w+.49,.149,.413,light);
            curvedBand(f,x,13.14,w+.441,.431,.392,stone,true);
            curvedBand(f,x,13.56,w+.542,.099,.427,light);
            const span=bend?step*.963:w+.379;
            curvedBand(f,x,9.44,span,.17,.456,light);
            curvedBand(f,x,10.38,span,.046,.493,iron);
            for(let v=-6;v<=6;v++)f.panel(x+span*v/13,9.598,.042,.794,iron,.129+.48*(1-(v/6.5)**2));
        }
        for(let k=0;k<11;k++)f.panel(x+(k-5)*step/11,3.65,.109,.453,stone,.314);
    }
    f.box(f.L/2,4.081,f.L,.07,.373,light);
}

function windows(id,i,L) {
    if(id===gate)return [[L/2-4.951,3.657,2.511],[L/2,2.948,2.984]];
    if(id===attic)return [[L/2-2.751,3.406,2.322],[L/2+2.751,3.406,2.322]];
    const n=i===7?8:i===10?4:1;
    return Array.from({length:n},(_,k)=>[(k+.5)*L/n,.82*L/n,2.37]).slice(i===7?4:0);
}

export function emitMosilor(b,side,colour) {
    const id=b.sourceId, spec=sections[id];
    if(!spec || !matchesMosilor(b) || !b.reviewedNoShopfront || !b.roofColour || b.assemblySurface)return null;
    const [front,,total,rise,levels]=spec,r=b.ring,p=b.roofProfile;
    if(b.levels!==levels || b.h!==total || p?.totalM!==total || p.riseM!==rise ||
        p.shape!==(id===attic?'mansard':'hipped') ||
        p.heightSource!==(id===shop?'OSM building:levels estimate':'ARCEN inventory estimate'))return null;
    const roof=metalRoof(b);
    roof.lettering=[];
    for(let i=0;i<r.length;i++){
        const j=(i+1)%r.length;
        const [a,c]=id===gate?[r[j],r[i]]:[r[i],r[j]];
        const top=p.eavesM,tile=TILE.plain+16*6;
        const signed=id===gate?i===14:id===shop?i>=7:id===corner?i>=11:i===front;
        if(!signed || id===corner) {
            const f=side(a,c,top,0,tile,colour);
            if(signed)at88(f,i);
            continue;
        }
        const L=Math.hypot(c[0]-a[0],c[1]-a[1]),dx=(c[0]-a[0])/L,dz=(c[1]-a[1])/L;
        const at=x=>[a[0]+dx*x,a[1]+dz*x];
        const cuts=windows(id,i,L), high=Math.max(...cuts.map(v=>v[2]));
        const f=side(a,c,top,high,tile,colour);
        f.letter=(s,y,t,label,width,height,bg,fg)=>{
            const [x,z]=at(s);
            roof.lettering.push({x:x-t*dz,z:z+t*dx,y,angle:Math.atan2(-dz,dx),label,width,height,bg,fg});
        };
        f.right=[dx,0,dz];f.left=[-dx,0,-dz];f.normal=[-dz,0,dx];
        let start=0;
        for(const [x,w,h] of cuts){
            const l=x-w/2,end=x+w/2;
            side(at(start),at(l),high,0,tile,colour);
            if(h<high)side(at(l),at(end),high,h,tile,colour);
            start=end;
        }
        side(at(start),c,high,0,tile,colour);
        if(id===shop)at94(f,i);
        else if(id===gate)at90(f);
        else at92(f);
    }
    return roof;
}
