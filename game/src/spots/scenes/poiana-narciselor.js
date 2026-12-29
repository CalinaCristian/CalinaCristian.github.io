// The three adjoining fronts of Strada Poiana Narciselor. The original
// OSM cores, upper roof geometry and collision rings remain authoritative.
// Survey views and differences in numbering are in research/poiana-narciselor.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { poianaFinish, at, face, plaster, bay, windowBay, air, pipe, paving } from './poiana-finish.js';

const fronts=[
    {id:'w179319666',pin:7406,kind:'apartments',edge:2,end:3,a:[34.7,-286.8],b:[51.2,-278.5],height:22,floors:7,render:tall},
    {id:'w179319616',pin:7405,kind:'apartments',edge:9,end:8,a:[21.3,-293.9],b:[34.7,-286.8],height:13,floors:4,render:ochre},
    {id:'w179319627',pin:7404,kind:'yes',edge:10,end:9,a:[3.9,-302.5],b:[21.3,-293.9],height:4,floors:1,render:tea}
];
const cream='#e9dfcf', wood='#503628', iron='#3c3733', stone='#b9ad96', dark='#302e30';
const metal='#a19f99', white='#efede4', gold='#dbb278';

function source(ctx,s) {
    if(ctx.skipBuildings.has(s.id))return;
    const b=ctx.data.buildings.find(b=>b.id===s.id);
    if(!b || b.k!==s.kind || b.inventoryPin!==s.pin || b.estimatedHeight!==s.height ||
        b.reviewedFloors!==s.floors || b.estimatedRoof!=='hipped' || b.roofH!=null ||
        b.part || b.hasParts || b.minH!=null || b.minLv!=null || b.h!=null || b.lv!=null ||
        b.roof || b.roofTags || b.mat || b.c || b.shop || b.amenity ||
        !s.a.every((q,i)=>b.poly[s.edge]?.[i]===q) || !s.b.every((q,i)=>b.poly[s.end]?.[i]===q))return;
    if(s.pin===7404 && !ctx.data.pois?.some(p=>p.id==='n3377138893' && p.shop==='tea' &&
        p.name==='Bohemia' && p.x===13.7 && p.z===-300.2))return;
    const v=ctx.extras.buildings?.geometryCache?.volumes.find(v=>v.source===s.id);
    if(v && !v.residual && Math.abs(v.roofTop-v.datum-s.height)<.001 && v.h>v.datum && v.h<v.roofTop)
        return {b,v};
}

function doorway(f,x,w,h,c=iron) {
    const y=f.floor;
    f.panel(x,y,w,h,.147,dark);
    f.box(x-w/2-.074,y,.14,h+.13,.31,.334,c);
    f.box(x+w/2+.074,y,.14,h+.13,.31,.334,c);
    f.box(x,y+h,w,.135,.311,.328,c);
    f.box(x,y-.049,w+.323,.172,.631,.656,c);
    f.box(x,y+.108,w+.053,.115,.406,.406,c);
}

// ARCEN 7406. The left balcony stack changes from open concrete boxes to
// glazing. A glass block screen fills one of the deeper front loggias.
function tall(f){
    const w=f.span, x=w/2;
    plaster(f,x,f.bottom,w,f.top-f.bottom,.088);
    face(f,4.02,f.bottom,8.04,1.82-f.bottom,.103,white,5,391,398,539);
    face(f,13.89,f.bottom,7.35,1.74-f.bottom,.103,white,438,389,805,539);
    for(const X of [1.22,4.94,11.69,16.04]){
        f.panel(X,.014,.68,.533,.124,dark);
        for(let k=-2;k<=2;k++)f.panel(X+.123*k,.024,.024,.506,.137,'#67615d');
    }
    doorway(f,8.73,1.987,3.133,'#746960');
    f.panel(8.73,.153,1.923,2.07,.176,metal);
    for(const [X,W] of [[8.07,.418],[8.73,.797],[9.39,.418]]){
        for(let j=0;j<3;j++) face(f,X,.369+.585*j,W,.589,.185,white,779,720,W>.6?953:875,825);
    }
    f.box(8.39,.776,.047,.601,.263,.108,iron);
    windowBay(f,8.73,2.274,1.957,.664,.179,2,2,iron);
    for(const [X,W,S] of [[1.8,2.08,0],[5.241,3.33,2],[11.724,2.768,3],[15.34,2.991,1]]){
        windowBay(f,X,1.411,W,1.382,.132,3,S,S===2?'#a26039':wood,S===2?.37:0);
        if (X>10)f.panel(X,1.527,.796,.162,.185,'#73903d');
    }
    f.panel(w-.69,f.floor,1.005,2.018,.111,'#603f35');
    air(f,3.193,1.392,.172);
    const start=3.24, step=2.733;
    bay(f,9.948,start,14.897,step*4,.627);
    for(let j=0;j<4;j++){
        const y=start+j*step;
        const enclosed=j>1;
        windowBay(f,1.46,y+.187,1.9,2.172,.092,2,j,white);
        f.box(1.598,y,2.732,.162,1.138,1.151,stone);
        if(enclosed){
            f.box(.286,y+.156,.096,step-.156,1.123,1.143,white);
            f.box(2.909,y+.156,.096,step-.156,1.123,1.143,white);
            windowBay(f,1.594,y+.16,2.571,step-.196,1.108,4,j,cream);
        }else{
            f.box(1.59,y+.166,2.72,.831,1.156,.178,f.colour);
            plaster(f,1.59,y+.168,2.718,.796,1.165);
            f.box(.308,y+.164,.148,.834,1.059,1.083,f.colour);
            f.box(2.87,y+.164,.148,.834,1.059,1.083,f.colour);
            f.box(1.59,y+.981,2.76,.06,1.193,.221,stone);
        }
        windowBay(f,4.571,y+.923,2.862,1.383,.631,3,j+2,j<2?wood:white,j===1?.316:0);
        windowBay(f,8.016,y+.873,2.887,1.564,.632,3,2*j,j===2?white:wood);
        windowBay(f,15.552,y+.923,2.862,1.402,.63,3,2+j,j===0?wood:white,j===0?.371:0);
        if(j===0){
            f.panel(11.698,y+.521,2.766,1.927,.639,'#524a42');
            windowBay(f,11.157,y+.58,1.435,1.808,.648,2,2);
            f.box(11.7,y+.44,2.841,.631,.921,.286,f.colour);
            f.box(11.7,y+1.064,2.942,.061,.943,.312,stone);
        }else if(j===1) {
            f.panel(11.691,y+.829,2.792,1.606,.641,iron);
            face(f,11.691,y+.89,2.674,1.486,.649,white,519,849,759,1019);
        }else windowBay(f,11.693,y+.64,2.879,1.82,.642,3,j+4,white);
        air(f,j===1?13.217:j===2?4.899:6.245,y+.24,.664);
    }
    f.box(1.579,start+step*4,2.739,.126,1.157,1.171,stone);
    const upper=start+step*4;
    for(let j=0;j<2;j++){
        const y=upper+2.238*j;
        f.box(x,y,w,.212,j?.459:.728,j?.482:.746,stone);
        for(let i=0;i<5;i++)windowBay(f,2.021+3.514*i,y+.507,2.496,1.332,.094,3,j+i,white);
    }
    f.box(x,f.top-.145,w,.143,.311,.329,stone);
    pipe(f,w-.133,.211,f.top);
}

// A rounded parapet or enclosed corner follows a quarter circle in plan.
// The end returns, curved soffit, metal cap and glass follow the same line.
function rounded(f,l,r,y,h,enclosed,roundLeft) {
    const radius=.811, centre=roundLeft?l+radius:r-radius, path=[];
    const sign=roundLeft?-1:1;
    for(let j=0;j<=6;j++){
        const a=(roundLeft?6-j:j)*Math.PI/12;
        path.push([centre+sign*radius*Math.sin(a),.237+radius*Math.cos(a)]);
    }
    if(roundLeft)path.push([r,1.048]);
    else path.unshift([l,1.048]);
    const p=(pair,t,depth=0)=>at(f,pair[0],y+t,pair[1]+depth);
    for(let j=0;j<path.length-1;j++){
        const a=path[j],b=path[j+1], start=[a[0],.075],end=[b[0],.075];
        f.quad(p(a,0),p(b,0),p(b,.796),p(a,.796),gold);
        f.quad(p(start,0),p(end,0),p(b,0),p(a,0),'#927548');
        f.quad(p(a,.798),p(b,.798),p(end,.798),p(start,.798),stone);
        f.quad(p(a,.735,.026),p(b,.735,.026),p(b,.817,.026),p(a,.817,.026),wood);
        if(enclosed){
            f.quad(p(a,.793),p(b,.793),p(b,h),p(a,h),j%2?'#75838a':'#606d75');
            f.quad(p(a,h-.466,.014),p(b,h-.466,.014),p(b,h-.411,.014),p(a,h-.411,.014),white);
            if(j%2===0)f.box(a[0],y+.796,.061,h-.796,a[1]+.068,.112,white);
            f.quad(p(a,h),p(b,h),p(end,h),p(start,h),stone);
        }
    }
    const end=roundLeft?r:l;
    f.box(end,y,.083,enclosed?h:.795,1.047,1.063,enclosed?cream:gold);
    if(!enclosed){
        const a=roundLeft?centre:l,b=roundLeft?r:centre;
        plaster(f,(a+b)/2,y+.022,b-a,.691,1.056);
        for(let j=0;j<6;j++)f.panel(a+.15+j*(b-a-.26)/5,y+.812,.03,.123,1.106,iron);
        f.box((a+b)/2,y+.929,b-a,.031,1.119,.052,wood);
    }
    if(enclosed)windowBay(f,(l+centre)/2,y+.83,centre-l,h-.86,1.05,3,4,white);
}

// ARCEN 7405. Two enclosed, rounded ends flank an open central storey.
// Opposite them the smaller balconies curve back towards the stairwell.
function ochre(f){
    const w=f.span;
    plaster(f,w/2,f.bottom,w,f.top-f.bottom,.093);
    face(f,w/2,f.bottom,w,1.456-f.bottom,.109,white,69,393,1018,538);
    for(const X of [1.146,3.044,5.401,10.11]) {
        f.panel(X,.068,.902,.837,.131,dark);
        for(let j=-1;j<=1;j++)f.panel(X+.218*j,.068,.031,.834,.144,'#817560');
    }
    f.panel(12.657,f.floor,2.83,1.468-f.floor,.142,dark);
    face(f,12.654,.15,2.811,.783,.161,'#777987',232,396,525,536);
    doorway(f,8.263,1.416,2.743,stone);
    f.panel(8.263,.089,1.067,1.513,.162,'#525c54');
    f.box(7.901,.728,.054,.324,.257,.091,metal);
    f.panel(8.263,1.734,1.226,.924,.16,'#647374');
    for(let j=0;j<3;j++)f.box(8.261,1.808+j*.324,2.261,.063,.327,.284,iron);
    f.box(w/2,1.424,w,.098,.292,.316,cream);
    windowBay(f,2.258,1.656,2.929,1.136,.109,3,1,wood,.469);
    windowBay(f,5.75,1.656,1.471,1.136,.109,2,4);
    windowBay(f,11.192,1.656,.625,1.163,.111,1,3);
    windowBay(f,12.952,1.656,2.188,1.17,.113,3,2);
    air(f,14.387,1.031,.194);
    const start=3.112, step=2.394;
    bay(f,2.293,start,3.791,step*3,.845);
    for(let j=0;j<3;j++){
        const y=start+j*step;
        windowBay(f,2.325,y+.846,3.114,1.239,.851,3,j+2,j===1?wood:cream);
        f.box(2.324,y+.328,3.833,.039,.884,.063,'#8b6444');
        if(j===1)windowBay(f,5.43,y+.331,1.528,1.669,.11,2,4);
        rounded(f,4.109,6.982,y,step,j!==1,false);
        windowBay(f,8.524,y+.733,1.387,1.123,.119,2,2*j,wood,.24+j*.078);
        windowBay(f,12.711,y+.372,2.106,1.709,.128,2,j+2,wood,.151+j*.126);
        rounded(f,10.951,14.532,y,step,false,true);
    }
    air(f,3.937,3.431,.936);
    air(f,2.838,8.216,.87);
    air(f,7.506,8.219,.181);
    pipe(f,14.863,.205,f.top);
    f.box(w/2,f.top-.097,w,.096,.414,.44,stone);
    f.box(3.694,10.224,6.714,.133,1.139,1.177,stone);
}

// Arched plaster mouldings with recessed fanlights above the ironwork.
function arch(f,x,y,r,glass){
    for(let j=0;j<16;j++){
        const p=(k,R,d)=>at(f,x+R*Math.cos(k*Math.PI/16),y+R*Math.sin(k*Math.PI/16),d);
        f.quad(p(j,r,.296),p(j,r+.069,.296),p(j+1,r+.069,.296),p(j+1,r,.296),cream);
        f.quad(p(j,r,.21),p(j,r,.296),p(j+1,r,.296),p(j+1,r,.21),stone);
        if(glass && j%2===0)f.quad(at(f,x,y,.209),p(j,r,.209),p(j+1,r,.209),p(j+2,r,.209),'#786853');
    }
}

// ARCEN 7404. Keep the mapped Bohemia interior in the fourth shop bay.
// A real opening between two solid wings looks straight into the room.
function tea(f){
    const x=f.span*3.5/6, width=10.64, l=x-width/2,r=x+width/2, y=f.floor;
    const wall=(a,b)=>{
        const w=b-a;
        f.box((a+b)/2,f.bottom,w,f.top-f.bottom,.172,.201,f.colour);
        f.box((a+b)/2,f.bottom,w,.712-f.bottom,.191,.215,'#873758');
        f.box((a+b)/2,.717,w,.066,.262,.289,white);
        f.box((a+b)/2,.14,w,.043,.232,.168,cream);
    };
    wall(l,x-.626);wall(x+.626,r);
    f.box(x,1.967,1.253,f.top-1.967,.171,.195,f.colour);
    for(const [a,b] of [[0,l],[r,f.span]]){
        const w=b-a;
        bay(f,(a+b)/2,f.bottom,w,f.top-f.bottom,.072,'#cec6b0');
        face(f,(a+b)/2,f.bottom,w,1.791-f.bottom,.107,white,266,845,505,1021);
        for(let j=0;j<=2;j++)f.box(a+.074+j*(w-.148)/2,f.bottom,.109,1.908-f.bottom,.168,.19,iron);
    }
    for(const X of [l+.251,x-1.795,x+1.805,r-.251]) {
        f.box(X,.784,.472,1.963,.228,.246,cream);
        for(let j=1;j<7;j++)f.panel(X,.781+j*.279,.478,.017,.245,'#9a8e88');
    }
    for(const [i,X] of [x-3.478,x,x+3.478].entries()){
        const r=.509;
        arch(f,X,2.155,r,i!==2);
        for(const sign of [-1,1])f.box(X+sign*(r+.034),i===1?1.917:.776,.069,i===1?.25:1.384,.3,.127,white);
        if(i===1)continue;
        windowBay(f,X,.802,.988,i===0?1.357:.998,.176,2,1);
        if(i===0) {
            for(let j=-3;j<=3;j++)f.box(X+j*.142,.829,.02,1.344+.416*Math.cos(j*.427),.338,.041,iron);
            for(let j=0;j<4;j++)f.panel(X,.961+j*.393,1.107,.026,.355,iron);
        }
    }
    for(const s of [-1,1]){
        f.box(x+s*.68,y,.111,2.027-y,.359,.39,white);
        f.box(x+s*.607,.136,.046,1.819,.194,.207,wood);
        f.box(x+s*1.19,1.659,.133,.201,.347,.16,iron);
        f.panel(x+s*1.19,1.699,.097,.131,.358,cream);
    }
    f.box(x,y-.045,1.524,.152,.676,.707,'#92735c');
    f.box(x,y+.103,1.277,.121,.438,.461,'#aa8774');
    f.box(x,1.977,1.66,.118,.566,.596,white);
    f.box(x,1.942,1.786,.04,.65,.691,iron);
    f.box(x-.103,.112,.047,1.824,.193,.207,wood);
    f.box(x,1.714,1.245,.052,.194,.211,wood);
    f.box(x+.464,.801,.043,.286,.247,.082,metal);
    f.panel(x-1.18,1.224,.727,.389,.236,wood);
    face(f,x-1.18,1.248,.694,.34,.253,white,3,846,253,994);
    f.box(x,2.709,width+.18,.068,.297,.314,cream);
    f.box(x,2.788,width+.24,.161,.243,.268,'#6f2b43');
    f.box(x,2.929,width+.426,.07,.494,.533,wood);
    pipe(f,x+1.387,.344,2.941);
}

export function addPoiana(ctx){
    if(ctx.data.id!=='cismigiu')return;
    const batch=new GeoBatch(),ids=[];
    for(const s of fronts) {
        const entry=source(ctx,s);
        if(!entry)continue;
        const {b,v}=entry;
        const f=streetWall(batch,s.a,s.b,v.datum,true);
        f.batch=batch; f.top=v.h-v.datum;f.bottom=v.minH-v.datum;
        f.ochre=s.pin===7405;
        f.colour=spotWallColour(b);
        f.floor=ctx.ground.heightAt(...f.point(f.span/2,.4))-v.datum+.053;
        paving(f,ctx);
        s.render(f);
        // The ochre house has a blind side wall above the tea house roof.
        // Only dress this shared edge where its photographed corner is intact.
        if(s.pin===7405 && b.poly[0][0]===25.5 && b.poly[0][1]===-301.3) {
            const side=streetWall(batch,b.poly[0],s.a,v.datum);
            side.batch=batch;
            plaster(side,side.span/2,3.403,side.span,f.top-3.403,.047,'#cfc3aa');
            side.panel(side.span*.541,8.469,.559,.398,.063,'#534c3b');
            side.panel(side.span*.541,8.611,.56,.049,.078,stone);
        }
        ids.push(b.id);
    }
    if(!ids.length)return;
    const group=batch.build('poiana-narciselor',{castShadow:false,matOverrides:{finish:poianaFinish()}});
    group.userData.ids=ids;
    ctx.add(group);
}
