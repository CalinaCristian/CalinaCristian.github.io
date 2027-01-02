// Unirii elevations measured along the packed OSM edges. Photographs and
// the limits of the reconstruction are in research/romulus.md.
import { streetFrame } from './mosilor-yard.js';
import { shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { rieber, soare, stucco } from './romulus-arches.js';
import { triangulate } from './triangulate.js';

const white='#e6e3d9', grey='#a79c90', lead='#47433f', wood='#694231';
const glass=['#586671','#526069','#637079','#474e53'];
const sites={
    w541428914:{ring:[[538.94,-491.06],[543.31,-491.44],[542.9,-496.07],[557.19,-497.32],
        [557.41,-494.77],[561.39,-495.13],[562.45,-483],[539.82,-481.02]],
        h:8,eaves:5.42,floors:2,front:entrance},
    w162570065:{ring:[[468.55,-500.59],[468.82,-478.78],[433.7,-456.06],[423.23,-473.47]],
        h:14,eaves:10.5,floors:3,front:rieber},
    w178837511:{ring:[[569.01,-561.31],[573.9,-561.36],[577.16,-559.37],[574.87,-548.64],[569.79,-548.46]],
        h:9,eaves:7.6,floors:2,front:soare},
    w418249643:{ring:[[547.12,-558.42],[548.62,-540.32],[559.55,-541.31],[558.43,-559.06]],
        h:4,eaves:3.15,floors:1,front:stucco,forward:true},
    w242107741:{ring:[[464.44,-290.03],[462.13,-278.97],[445.07,-281.69],[450.92,-291.52]],
        h:12,eaves:10.95,floors:4,front:apartments},
    w863531359:{ring:[[499.67,-278.45],[500.27,-269.86],[509.48,-270.5],[508.89,-279.09]],
        h:5,eaves:3.72,floors:1,front:workroom,forward:true,roof:'skillion'},
    w1065602536:{ring:[[409.98,-266.71],[413.03,-247.45],[450.15,-242.16],[452.89,-258.84]],
        h:18,eaves:18,floors:6,front:balconies,forward:true,roof:'flat'},
    w264418021:{ring:[[-318.55,542.27],[-304.5,543.22],[-305.09,559.64],[-306.05,568.92],
        [-320.34,568.92],[-319.98,558.81],[-318.43,558.57]],
        h:7,eaves:5.25,floors:2,front:garage},
    w256329871:{ring:[[383.35,-516.95],[395.91,-525.32],[392.12,-531.24],[395.91,-533.68],
        [404.01,-523.3],[401.71,-521.13],[404.55,-515.87],[391.58,-507.78]],
        h:5,eaves:3.75,floors:1,front:shutters}
};

function glazed(f,x,y,w,h,d,n,frame=white,split=.69) {
    f.box(x,y,w,h,d,.076,frame);
    const width=(w-.07)/n;
    for(let j=0;j<n;j++){
        const u=x+width*(j+.5-n/2);
        f.panel(u,y+.072,width-.068,h-.144,d+.009,glass[(n+j)%4]);
    }
    if(split)f.box(x,y+h*split,w,.058,d+.032,.038,frame);
    f.box(x,y-.054,w+.14,.071,d+.138,.249,grey);
}

// Sfântul Ștefan 12. The side entrance sits below a smaller glazed bay.
function entrance(f,i,tone){
    if(i!==5)return false;
    const {w,box,panel,band}=f, trim=shadeRgb(tone,.71), front=w*.39;
    band(w/2,.18,w,.381,.157,grey);
    band(front,2.598,w*.765,2.677,.34,tone);
    band(front,2.543,w*.766,.095,.41,trim);
    for(const x of [1.283,3.64,7.345]){
        const width=x>6?1.846:1.272;
        glazed(f,x,3.185,width,1.508,.416,x>6?3:2,white,0);
        if(x>2)glazed(f,x,.918,width,1.418,.066,3,wood,0);
    }
    band(w*.397,5.221,w*.813,.183,.601,wood);
    const entry=w*.886;
    band(entry,.197,1.637,2.245,.067,wood);
    panel(entry,.252,1.491,2.108,.097,'#3a241b');
    for(const x of [entry-.351,entry+.351])for(const y of [.43,1.389])
        panel(x,y,.571,.771,.121,'#583529');
    box(entry+.479,1.134,.218,.052,.197,.092,grey);
    band(entry,2.617,2.53,2.299,.234,trim);
    glazed(f,entry,3.492,1.964,1.125,.302,3,white,0);
    panel(entry,2.87,1.369,.449,.269,wood);
    for(let j=-4;j<=4;j++)box(entry+j*.142,2.837,.057,.484,.317,.093,tone);
    band(entry,4.862,2.695,.172,.455,wood);
    band(entry,.186,1.94,.099,.469,grey);
    band(entry,.285,1.814,.092,.295,grey);
    return true;
}

function apartments(f,i,tone) {
    if(i!==0)return false;
    const {w,box,panel}=f,depth=.59;
    box(w/2,.18,w,.53,.057,.089,shadeRgb(tone,.72));
    box(w*.51,2.81,w*.92,5.32,depth,depth+.025,tone);
    box(w*.51,2.72,w*.93,.11,.64,.67,lead);
    box(w*.29,8.09,w*.49,.18,.77,.79,grey);
    box(w*.76,8.09,w*.43,.14,.676,.7,lead);
    for(let row=0;row<4;row++){
        const y=.85+2.59*row, d=row===1||row===2?depth+.052:.053;
        const x=w*.298;
        glazed(f,x,y,2.61,1.68,d,3);
        if(row===1||row===3)box(x,y+1.11,2.51,.5,d+.048,.052,lead);
        if(row===1){
            glazed(f,w*.764,y-.09,4.21,2.03,d+.014,5,wood);
        }else{
            glazed(f,w*.755,y,row===0?3.13:2.54,1.65,d,3);
            if(!row)panel(w*.755,y+.16,2.99,1.42,d+.041,'#928f87');
        }
        if(row>0)box(x,y+1.73,2.87,.084,d+.2,.26,lead);
    }
    for(const x of [.35,w-.19])box(x,.27,.094,10.49,.143,.162,lead);
    for(const h of [8.34,8.87])box(w*.294,h,4.67,.047,.609,.063,lead);
    for(let j=0;j<17;j++)box(w*.294+(j-8)*.28,8.36,.027,.52,.591,.037,lead);
    box(w*.48,10.671,w*.99,.135,.226,.277,lead);
    return true;
}

function workroom(f,i) {
    if(i!==3)return false;
    const x=f.w*.57;
    // The high wall and the two tapering returns above the lintel are
    // emitted by the same skillion roof that supplies collision heights.
    f.box(f.w/2,4.737,f.w+.225,.232,.317,.424,wood);
    f.box(f.w/2,4.682,f.w+.15,.056,.239,.319,'#986e4a');
    for(const side of [-1,1])glazed(f,x+side*1.98,1.04,1.70,2.157,.055,1,white,.64);
    glazed(f,x,.22,2.013,2.975,.067,2,white,.74);
    f.panel(x,.229,1.935,1.151,.111,'#c4bdb3');
    f.box(x,.221,.052,1.241,.134,.061,lead);
    f.box(x+.091,1.149,.139,.059,.229,.114,lead);
    f.box(x,.18,2.232,.088,.376,.432,grey);
    f.box(x+.12,3.658,.198,.123,.193,.201,lead);
    return true;
}

function balconies(f,i,tone) {
    if(i!==1&&i!==2)return false;
    const {w,box}=f;
    // Short east stack and the longer south return with the brick stripe.
    const end=i===2;
    if(!end)box(w*.831,.18,4.62,17.02,.049,.074,'#ae6659');
    const count=end?4:7;
    for(let row=0;row<6;row++){
        for(let j=0;j<count;j++){
            const x=(j+.5)*w/count,open=end||j<4;
            glazed(f,x,.38+row*2.94,open?2.64:1.82,open?2.21:1.64,.101,2,white,0);
            if(!open||row===0||end&&j!==0)continue;
            const y=row*2.94+.21, cx=end?w/2:x, width=end?w-.18:4.58;
            box(cx,y-.17,width,.18,1.29,1.325,shadeRgb(tone,1.22));
            box(cx,y+.023,width,.544,1.23,.115,'#cbbba5');
            box(cx,y+.59,width,.29,1.204,.069,'#80929c');
            box(cx,y+.884,width,.048,1.265,.111,lead);
            for(const s of [-1,1])box(cx+s*(width-.088)/2,y,.087,.899,1.155,1.18,grey);
        }
    }
    box(w*.5,17.753,w+.07,.197,.481,.49,'#f0e5d3');
    return true;
}

function garage(f,i) {
    if(i!==0)return false;
    const {box,w}=f;
    for(const j of [.13,.33,.57,.812])glazed(f,w*j,3.086,1.582,1.409,.072,2,white,.53);
    glazed(f,w*.291,.951,1.516,1.396,.072,2,white,.39);
    box(w*.736,.181,4.95,2.045,.066,.104,lead);
    for(let k=0;k<6;k++)f.panel(w*.736,.244+.314*k,4.821,.298,.077,'#918c86');
    for(let j=0;j<4;j++)f.panel(w*.736+(j-1.5)*1.194,1.509,1.091,.221,.088,glass[j]);
    for(const y of [2.236,2.895,4.883])box(y<2.3?w*.736:w/2,y,y<2.3?5.443:w,.149,.21,.25,white);
    return true;
}

function shutters(f,i) {
    if(i!==6&&i!==7&&i!==5)return false;
    const {box,w}=f,n=i===6?3:i===7?2:1;
    for(const h of [.87,3.04,3.562])box(w/2,h,w,.081,.136,.17,grey);
    for(let k=0;k<n;k++){
        const x=w*(k+.5)/n;
        box(x,1.27,2.84,1.48,.057,.11,wood);
        for(let j=0;j<12;j++)f.panel(x,1.286+.12*j,2.775,.109,.069,'#985432');
        for(const sign of [-1,1])box(x+sign*1.47,1.197,.151,1.664,.144,.16,white);
        box(x,1.149,3.17,.118,.196,.211,grey);
        box(x,2.793,3.25,.156,.236,.261,white);
    }
    return true;
}

export function romulusHouse(b,mb,tone,y0) {
    const s=sites[b.sourceId], p=b.roofProfile;
    if(!s||!b.reviewedHeight||b.minH||b.assembly||b.overlapCut||b.holes?.length||b.passages?.length||
        b.h!==s.h||b.levels!==s.floors||p?.shape!==(s.roof||'hipped')||p.eavesM!==s.eaves||
        b.ring.length!==s.ring.length||!s.ring.every(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.02))return;
    if(s.roof==='skillion'&&!(p.axis?.[1]>.99))return;
    for(let i=0;i<b.ring.length;i++){
        const a=b.ring[i], c=b.ring[(i+1)%b.ring.length];
        const f=streetFrame(mb,s.forward?a:c,s.forward?c:a,y0,0,s.eaves);
        f.panel(f.w/2,y0,f.w,s.eaves-y0,0,tone);
        if(s.front(f,i,tone)||f.w<3)continue;
        const n=Math.floor(f.w/3);
        for(let j=0;j<n;j++)for(let row=0;row<s.floors;row++){
            // Secondary faces share flat reveals in the same wall batch.
            const h=s.eaves/s.floors, x=(j+.5)*f.w/n, y=row*h+.85, height=Math.min(1.68,h-1);
            f.panel(x,y,1.24,height,.031,grey);
            for(const side of [-1,1])f.panel(x+side*.29,y+.065,.532,height-.13,.05,glass[(j+row)%4]);
            f.panel(x,y+height*.7,1.207,.05,.067,grey);
        }
    }
    return roofMesh(b.ring,[],p,triangulate);
}
