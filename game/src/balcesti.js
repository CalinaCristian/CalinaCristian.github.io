// Bălcești 7 and 9, and the east stair tower at Coposu 11.
// Each elevation is in metres, left to right as seen from outside.
// See research/balcesti.md for the photographic bounds of this reconstruction.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { roofFromFaces } from './dinamo-north.js';
import { matchesBalcesti } from './balcesti-plan.js';

const five='w414198181', eight='w414198187';
const guest='w197737744', office='w197737745', music='w197737746', inn='w851521883';
const white=rgb('#e2d8c7'), stone=rgb('#bc9f82'), lime=rgb('#d1c5af'), sill=rgb('#8e8274');
const wood=rgb('#48332b'), pane=rgb('#30343a'), pale=rgb('#556060'), iron=rgb('#484648');
const lead=rgb('#515054'), rust=rgb('#9b422e'), brick=rgb('#774439'), clay=rgb('#b7826c');
const shade=rgb('#403b39'), blue=rgb('#434964'), grey=rgb('#615d60'), green=rgb('#839486');

function roofOf(b) {
    const r=b.ring,id=b.sourceId,p=b.roofProfile,top=p.eavesM;
    const [x,z]=r[0], dx=r[1][0]-x,dz=r[1][1]-z,d=Math.hypot(dx,dz);
    const crest=(a,t,h=b.h)=>[x+(a*dx-t*dz)/d,h,z+(a*dz+t*dx)/d];
    const faces=[],colours=[],e=r.map(([x,z])=>[x,top,z]),tin=rgb(b.roofColour);
    function facet(a,c,m,n) {
        const s=(a[2]-c[2])*(m[0]-a[0])+(c[0]-a[0])*(m[2]-a[2]);
        faces.push(s<0?[a,c,m]:[a,m,c]);
        colours.push(shadeRgb(tin,[.94,1.07,.86,1.12,.99][n%5]));
    }
    function span(i,...rest) {
        const strip=[e[(i+1)%r.length],...rest];
        for(let k=1;k<strip.length;k++)facet(e[i],strip[k-1],strip[k],i);
    }
    if(id===music) {
        // The projecting stair bay has its own higher cap. Its fourth
        // (back) wall closes the vertical step down to the long hip.
        const a=crest(6,-6),k=crest(9.3,-13.96);
        for(const i of [0,1,2,3,7,8,9,10])span(i,a);
        facet(e[4],e[7],a,4);
        const raised=e.slice(4,8).map(([x,,z])=>[x,10.56,z]);
        for(let i=0;i<4;i++)facet(raised[i],raised[(i+1)%4],k,i);
    } else if(id===inn) {
        // A steep tiled skirt and shallow cap wrap the street corner.
        const lip=[[.4,.39],[11.1,.4],[10.71,12.81],[15.64,13.15],[15.72,26.51],[0,26.89]]
            .map(([a,t])=>crest(a,t,4.79));
        const a=crest(5.64,5.92),m=crest(6.8,19.5);
        for(let i=0;i<6;i++){
            const j=(i+1)%6;
            facet(e[i],e[j],lip[j],i);facet(e[i],lip[j],lip[i],i);
            facet(lip[i],lip[j],i<2 || i===5?a:m,i);
        }
        facet(lip[2],a,m,1);facet(lip[5],a,m,5);
    } else if(id===eight) {
        // Join three rear hips through the re-entrant corners, preserving
        // both open notches in the sixteen-vertex footprint.
        const a=crest(5.47,-6.2),m=crest(-2.88,-9.02),v=crest(-11.41,-14.86),w=crest(-11.2,-2.79);
        span(0,a);span(1,a);span(2,a);span(3,m,a);span(4,m);
        span(5,v,m);span(6,v);span(7,v);span(8,v);
        span(9,m,v);span(10,w,m);span(11,w);span(12,w);span(13,w);
        span(14,m,w);span(15,a,m);
    } else if(id===five) {
        const a=crest(5.8,-5.33);
        for(let i=0;i<4;i++)span(i,a);
    } else if(id===guest) {
        const a=crest(3.43,3.6),m=crest(9.8,3.47);
        span(0,m,a);span(1,m);span(2,m);span(3,a,m);span(4,a);
    } else {
        const peak=crest(5.39,5.28);
        for(let i=0;i<5;i++)span(i,peak);
    }
    return {...roofFromFaces(faces,[],[],3.2),colours};
}

function glass(f,x,y,w,h,frame=wood,lit=pane,bars=1) {
    f.panel(x,y,w,h,shade,.034);
    f.panel(x,y+.045,w-.078,h-.09,frame,.047);
    f.panel(x,y+.105,w-.207,h-.221,lit,.057);
    for(let i=1;i<=bars;i++)f.box(x-w/2+i*w/(bars+1),y+.09,.039,h-.18,.089,frame);
    f.box(x,y+h*.725,w-.052,.054,.093,frame);
    f.box(x,y-.064,w+.18,.061,.135,sill);
}
function ac(f,x,y,w=.69) {
    f.box(x,y,w,.41,.315,rgb('#aaa9a5'));
    f.panel(x-.064,y+.06,w-.24,.289,iron,.318);
    for(let i=1;i<=6;i++)f.panel(x-.064,y+.045+i*.045,w-.23,.014,sill,.322);
}
function framed(f,x,y,w,h,col) {
    glass(f,x,y,w,h);
    for(const s of [-1,1]){
        f.box(x+s*(w/2+.098),y-.035,.19,h+.14,.123,col);
        f.box(x+s*(w/2+.119),y+h-.08,.24,.16,.174,stone);
    }
    f.box(x,y+h+.074,w+.46,.124,.145,col);
    f.box(x,y+h+.197,w+.62,.058,.204,white);
}
function cornice(f,h,col) {
    f.box(f.L/2,h-.206,f.L,.087,.155,col);
    const n=Math.floor(f.L/.33);
    for(let i=0;i<n;i++) f.box(f.L*(i+.5)/n,h-.122,.103,.098,.191,col);
    f.box(f.L/2,h-.037,f.L,.045,.242,col);
}
function street(f,hotel,h) {
    const dark=hotel?blue:grey,trim=hotel?lime:stone;
    f.panel(f.L/2,.01,f.L,1.23,dark,.008);
    for(let i=0;i<9;i++)f.panel(f.L/2,1.31+i*.276,f.L,.019,shade,.016);
    f.box(f.L/2,.696,f.L,.087,.19,sill);
    f.box(f.L/2,1.19,f.L,.085,.167,lead);
    for(let j=0;j<3;j++){
        const x=f.L*(j+.58)/3.16;
        framed(f,x,1.302,1.114,h-1.91,trim);
        f.panel(x,.866,1.105,.25,shade,.023);
        f.panel(x,.89,1.038,.2,dark,.03);
        f.panel(x,.19,.866,.415,pane,.027);
        if(hotel){
            for(let k=-4;k<=4;k++)f.box(x+k*.113,1.3,.022,1.56,.034,iron,.107);
            f.box(x,2.81,1.168,.037,.15,iron);
            dormer(f,x,h);
        }
    }
    for(const x of [.24,f.L-.34])f.box(x,.11,.079,h-.12,.198,lead);
    for(const x of (hotel?[.33,.66]:[.09,.375]))ac(f,f.L*x,2.704);
    if(hotel){ac(f,.66*f.L,1.44);ac(f,.908*f.L,1.48);}
    cornice(f,h,trim);
}
function dormer(f,x,h) {
    f.box(x,h,1.16,.77,.88,brick,-.905);
    f.panel(x,h+.08,.87,.593,wood,-.02);
    f.panel(x,h+.147,.71,.462,pale,-.012);
    f.box(x,h+.11,.045,.523,.063,lime,-.053);
    f.box(x,h+.768,1.284,.094,1,rust,-.943);
}

function step(f,x,width,depth,y,h,c,contacts) {
    f.box(x,y,width,h,depth,c);
    footprint(f,x,width,depth,y+h,contacts);
}
function footprint(f,x,width,depth,height,contacts,slope) {
    if(!contacts)return;
    const a=x-width/2,b=x+width/2,poly=[f.at(a,0),f.at(b,0),f.at(b,depth),f.at(a,depth)];
    const [cx,cz]=f.at(x,depth/2);
    const hw=Math.max(...poly.map(([u])=>Math.abs(u-cx))),hd=Math.max(...poly.map(([,v])=>Math.abs(v-cz)));
    const body={poly,x:cx,z:cz,hw,hd,r:Math.hypot(hw,hd),h:height,minH:0,angle:0,estimated:true};
    if(slope){
        const [x,z]=poly[0],[u,v]=poly[3];
        body.y0=0;body.y1=height;
        body.roofHeightAt=(px,pz)=>slope(((px-x)*(u-x)+(pz-z)*(v-z))/depth);
    }
    contacts.push(body);
}

function hotelEntrance(f,h,contacts) {
    const x=f.L*.56;
    f.panel(f.L/2,0,f.L,1.18,blue,.012);
    for(const s of [1.58,10.52]) {
        framed(f,s,1.18,1.21,1.95,lime);
        for(let k=-4;k<=4;k++)f.box(s+k*.12,1.18,.019,1.68,.034,iron,.144);
        f.panel(s,.264,.935,.472,pane,.022);
    }
    for(let j=0;j<5;j++)step(f,x,4.61,1.84-j*.198,.152*j,.152,sill,contacts);
    glass(f,x,.761,1.84,2.52,wood,pane);
    for(const sign of [-1,1])for(const d of [1.35,1.79]) {
        const s=x+d*sign;
        f.box(s,.76,.284,2.54,.288,white,.59);
        f.box(s,.76,.39,.166,.41,lime,.52);
        f.box(s,3.177,.375,.245,.389,lime,.539);
    }
    f.box(x,3.36,4.57,.348,1.07,white);
    f.box(x,3.69,4.79,.092,1.16,lime);
    f.triangle([[x-2.37,3.78,1.084],[x+2.37,3.78,1.084],[x,4.456,1.084]],white);
    for(const s of [-1,1]) {
        f.triangle([[x,4.456,1.084],[x+s*2.37,3.78,1.084],[x,4.456,0]],lime);
        f.triangle([[x,4.456,0],[x+s*2.37,3.78,1.084],[x+s*2.37,3.78,0]],lime);
    }
    dormer(f,2.56,h);
    for(const s of [2.72,10.88])f.box(s,.05,.084,h-.105,.193,lead);
    cornice(f,h,white);
}

function courtyardPaving(f) {
    // The view through the passage shows a paved strip at the foot of
    // both stairways. Leave the rest of the tree court alone.
    const flat=(a,b,d,e,h,c)=>f.surface([[a,h,d],[b,h,d],[b,h,e],[a,h,e]],c,[0,1,0]);
    const paving=rgb('#8c867d'), tones=[.87,1,.98,1.02,.93].map(m=>shadeRgb(paving,m));
    flat(.078,f.L-.074,0,3.34,.079,lead);
    for(let row=0;row<11;row++){
        const d=.302*row;
        for(let i=0;i<=29;i++){
            const u=.08+(f.L-.16)*(i-(row%2)*.5)/29;
            const a=Math.max(.082,u),b=Math.min(f.L-.09,u+.424);
            if(b>a)flat(a,b,d,d+.289,.086,tones[(i*3+row*7+i*row)%5]);
        }
    }
    for(const x of [5.046,8.93]){
        f.box(x,.084,.59,.421,.572,brick,.737);
        f.box(x,.461,.628,.087,.604,clay,.721);
        f.box(x,.548,.582,.032,.539,shade,.75);
        // Broad leaves fold out from the centre of each timber planter.
        for(let j=0;j<33;j++){
            const t=j*2.399+x,r=.147+.025*(j%8),u=Math.cos(t),v=Math.sin(t);
            const y=.76+.049*(j%5),m=[x,.57,1.001],p=[x+r*u,y,1.001+r*v];
            const edge=s=>[x+r*u*.62+s*.059*v,(.71+y)*.5,1.001+r*v*.62-s*.059*u];
            const c=shadeRgb(rgb('#516b38'),.7+.115*(j%7));
            f.triangle([m,edge(1),p],c);
            f.triangle([m,p,edge(-1)],shadeRgb(c,1.115));
        }
    }
}

function guestCourt(f,h,contacts) {
    courtyardPaving(f);
    f.panel(f.L/2,.01,f.L,.674,brick,.019);
    f.box(f.L/2,3.87,f.L,.05,.067,sill);
    f.box(f.L/2,h-.1,f.L,.102,.12,lead);
    for(const x of [1.95,5.08,8.64,11.14]) {
        glass(f,x,4.063,.846,1.43,wood,pale);
        ac(f,x,3.46);
    }
    for(const x of [1.95,5.08,9.2,11.65]) {
        glass(f,x,1.17,1.318,1.94,wood);
        ac(f,x,.663);
    }
    for(const x of [3.39,7.19]) {
        glass(f,x,.816,1.185,2.292,wood,pale,0);
        f.panel(x,1.019,.84,1.216,pane,.066);
        f.box(x,2.274,1.066,.071,.114,wood);
        f.box(x+.431,1.861,.055,.212,.135,stone);
        f.box(x+.354,1.99,.149,.036,.154,stone);
        f.box(x,3.233,.198,.121,.122,iron);
        for(let j=0;j<5;j++)step(f,x,1.73,1.71-.253*j,j*.163,.163,clay,contacts);
        if(x>7){
            // Sloping luggage strip alongside the right stair. Its underside
            // meets the same paving and the top landing, without a gap.
            const a=x-1.548,b=x-.837;
            f.surface([[a,.817,.681],[b,.817,.681],[b,.088,2.35],[a,.088,2.35]],clay,[0,.916,.4]);
            for(const u of [a,b]) {
                const t=[[u,.08,.68],[u,.817,.68],[u,.08,2.35]];
                f.triangle(t,brick);f.triangle(t.slice().reverse(),brick);
            }
            f.box((a+b)/2,.08,b-a,.737,.681,clay);
            footprint(f,(a+b)/2,b-a,2.35,.817,contacts,d=>.817-.729*Math.min(1,Math.max(0,(d-.681)/1.669)));
        }
        for(const s of [-1,1]){
            const u=x+.814*s;
            f.box(u,.815,.043,.817,.04,iron,.522);
            f.box(u,.163,.043,.817,.04,iron,1.593);
            const ends=[[u-.021,1.63,.52],[u+.021,1.63,.52],[u+.021,.978,1.63],[u-.021,.978,1.63]];
            f.surface(ends,iron,[0,1,0]);f.surface(ends.slice().reverse(),iron,[0,-1,0]);
        }
    }
    for(const x of [4.394,10.64])f.box(x,.213,.066,h-.218,.14,lead);
}

// Electrecord. The two paired windows at the stair and the uneven
// windows to their right have individual arches, spring lines and sills.
function arch(f,x,y,r,t,c,fill) {
    const pt=(i,w,d)=>[x+w*Math.cos(i*Math.PI/12),y+w*Math.sin(i*Math.PI/12),d];
    for(let i=0;i<12;i++){
        f.triangle([[x,y,.067],pt(i,r,.067),pt(i+1,r,.067)],fill);
        f.surface([pt(i,r,.094),pt(i,r+t,.094),pt(i+1,r+t,.094),pt(i+1,r,.094)],c);
    }
}
function electrecord(f,door,h,contacts) {
    const x=f.L/2;
    f.box(x,.033,f.L,.442,.069,sill);
    f.box(x,h-.172,f.L,.182,.305,grey);
    f.box(x,6.22,f.L,.141,.204,lime);
    if(!door) {
        for(const [s,y] of [[1.22,2.39],[3.795,3.26],[6.13,3.94]]){
            glass(f,s,6.902,1.193,2.019,lime,pale);
            glass(f,s,y,1.23,5.153-y,lime);
            arch(f,s,5.153,.635,.164,lime,pane);
            f.box(s,5.128,1.32,.081,.135,white);
        }
        glass(f,3.99,.238,.902,1.787,lead);
        glass(f,6.21,.136,.868,2.222,lead);
        f.panel(1.39,.264,1.05,.895,pane,.091);
        for(let i=0;i<6;i++)f.box(.98+i*.161,.26,.037,.891,.107,lead);
        return;
    }
    for(const s of [.16,f.L-.191])f.box(s,.19,.097,6.005,.143,rust);
    for(let i=0;i<4;i++)step(f,x,2.58,1.09-.234*i,i*.155,.155,sill,contacts);
    glass(f,x,.622,1.92,2.382,white,green,3);
    for(let k=0;k<4;k++)f.box(x,.891+.412*k,1.89,.042,.099,white);
    f.box(x,3.16,3.94,.187,.451,lead);
    f.box(x,6.19,4.36,.183,.367,lead);
    for(const s of [-1,1]){
        const u=x+s*.68;
        glass(f,u,3.871,1.122,1.18,lime);
        arch(f,u,5.051,.563,.143,lime,pane);
        glass(f,u,6.846,1.115,1.913,white,pale);
    }
    arch(f,x,8.82,1.17,.214,lime,sill);
    f.box(x,8.812,.121,1.224,.132,lime);
    for(const s of [-1,1])arch(f,x+s*.48,9.127,.191,.096,lime,shade);
    for(let j=0;j<5;j++)f.box(.542+j*.797,10.133,.323,.273,.344,sill);
}

// At number 8 the street windows are linked by three short horizontal
// bands. The neighbouring grey portico belongs to another address.
function eightStreet(f,h){
    const ochre=rgb('#be8562'),w=1.78;
    for (const x of [.33,f.L-.44])f.box(x,.015,.71,h-.09,.098,ochre);
    for (let i=0;i<3;i++){
        const x=f.L*(.211+.289*i);
        glass(f,x,1.423,w,1.99,white,pale);
        f.box(x,1.342,w+.255,.08,.167,ochre);
        f.box(x,3.403,w+.222,.129,.132,ochre);
        for(const s of [-1,1])f.box(x+s*(w+.105)/2,1.414,.105,2,.12,ochre);
        if(i!==1){
            f.panel(x,.188,1.83,.787,ochre,.027);
            f.panel(x,.226,1.62,.669,pane,.036);
            for(let k=0;k<7;k++)f.box(x-.675+k*.225,.232,.029,.664,.063,iron);
            for(let k=0;k<2;k++)f.box(x,.42+k*.232,1.64,.038,.074,iron);
        }
        if(i>0)for(let k=0;k<3;k++)f.box(x-f.L*.1445,1.347+.274*k,f.L*.289-w-.103,.074,.105,ochre);
    }
    f.box(1.138,1.341,.118,h-1.345,.177,sill);
    f.box(f.L/2,h-.187,f.L,.13,.29,white);
    f.box(f.L/2,h-.052,f.L,.053,.174,rust);
}

function fiveStreet(f,h) {
    const left=f.L*.405,right=f.L*.803;
    f.panel(f.L/2,.012,f.L,1.05,brick,.008);
    f.panel(f.L/2,1.064,f.L,1.232,rgb('#b9aca6'),.009);
    for(const x of [left,right]){
        f.panel(x,.282,1.488,.593,pane,.024);
        for(let j=0;j<3;j++)f.panel(x,.365+j*.182,1.479,.027,lime,.03);
        for(let j=0;j<3;j++){
            const balcony=j>0 && x===left,y=2.421+j*2.18;
            glass(f,x,y-(balcony?.448:0),1.738,1.32+(balcony?.448:0),white,pale);
            if(!balcony) continue;
            f.box(x,y-.621,2.78,.177,.652,sill);
            for(let k=0;k<6;k++)f.box(x-1.34+.536*k,y-.447,.034,.884,.032,iron,.596);
            for(let k=0;k<4;k++){
                f.box(x,y-.343+k*.239,2.726,.032,.038,iron,.595);
                for(const s of [-1,1])f.box(x+s*1.334,y-.343+k*.239,.031,.033,.604,iron);
            }
        }
    }
    for (const [x,y] of [[2.95,2.57],[6.64,2.8],[6.64,3.325],[6.1,5.39],[7.29,5.33],[6.1,7.47],[7.29,7.486]])ac(f,x,y,.76);
    for(const x of [1.25,f.L-.19])f.box(x,.273,.118,h-.278,.136,iron);
    f.box(6.652,1.01,.059,1.77,.076,lime);
    // Shallow projecting corner with two muted red spandrels.
    for(const y of [4.04,6.27]){
        f.box(.525,y,1.139,.86,.338,rgb('#a86560'));
        f.box(.525,y+.86,1.135,1.233,.333,white);
        f.panel(.53,y+.97,.928,1.012,pale,.344);
    }
    f.box(f.L/2,h-.123,f.L,.121,.21,grey);
}

const profiles = {
    [five]:[10,1.25,3], [eight]:[5,1.01,1],
    [inn]:[5,1.08,1], [guest]:[7,1.09,2], [music]:[11,1.62,3], [office]:[5,.9,1]
};
export function emitBalcesti(b,side,colour,contacts) {
    if(!matchesBalcesti(b) || !b.reviewedHeight || !b.reviewedNoShopfront || !b.roofColour)return null;
    const id=b.sourceId, r=b.ring, p=b.roofProfile, [height,rise,floors]=profiles[id];
    if(p?.totalM!==height || p.riseM!==rise || b.levels!==floors || p.shape!==(id===inn?'mansard':'hipped') ||
        p.heightSource!==(id===music?'adjoining roof estimate':id===five?'street-level review estimate':'ARCEN inventory estimate'))return null;
    const roof=roofOf(b), tile=TILE.plain+16*6;
    function face(i,j,h,base=0) {
        const [a,c]=(id===music || id===five || id===eight)?[r[i],r[j]]:[r[j],r[i]];
        const f=side(a,c,h,base,tile,colour),dx=(c[0]-a[0])/f.L,dz=(c[1]-a[1])/f.L;
        f.at=(s,d)=>[a[0]+dx*s-dz*d,a[1]+dz*s+dx*d];
        f.sign=(s,y)=>{
            const [x,z]=f.at(s,0);
            roof.plaque={x,z,y,angle:Math.atan2(-dz,dx)};
            roof.guestPlaque={x:x-dz*.103,z:z+dx*.103,nx:-dz,nz:dx,width:1.149,height:.278,centreY:y,
                lettering:b.name,bg:'#46443e'};
        };
        return f;
    }
    if(id===music)face(7,4,10.56,p.eavesM);
    for(let i=0;i<r.length;i++){
        const tower=id===music && i>=4 && i<=6;
        const h=tower?10.56:p.eavesM, f=face(i,(i+1)%r.length,h);
        if(id===music) {
            if(i===5 || i===7)electrecord(f,i===5,h,contacts);
            else if(tower)f.box(f.L/2,h-.176,f.L,.186,.27,grey);
        } else if(id===five && i===3){
            fiveStreet(f,h);
            f.sign(4.6,1.55);
        } else if(id===five && i===2){
            glass(f,f.L-.911,1.086,1.31,2.377,lime,pale);
            for(let j=0;j<6;j++)step(f,f.L-.911,1.711,1.79-j*.232,.181*j,.181,brick,contacts);
        } else if(id===eight && i===1)eightStreet(f,h);
        else if(id===guest && i===0)guestCourt(f,h,contacts);
        else if(id===office && i===1){
            street(f,false,h);
            f.sign(f.L-.991,1.022);
        } else if(id===inn && i===0)street(f,true,h);
        else if(id===inn && i===1){
            hotelEntrance(f,h,contacts);
            f.sign(f.L-.858,1.838);
        }
    }
    return roof;
}
