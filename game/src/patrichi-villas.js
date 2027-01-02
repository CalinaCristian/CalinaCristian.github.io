// Gina Patrichi 9 and 11, one OSM contour. Research and limits in
// research/patrichi-villas.md. Horizontal dimensions follow packed edges.
import { matchesPatrichi } from './patrichi-plan.js';
import { rgb, shadeRgb } from './geobuild.js';
import { streetFrame } from './mosilor-yard.js';
import { roofFromFaces } from './dinamo-north.js';

const cream='#dcd7cd', stone='#a6a098', shadow='#625f59', bronze='#3d3229';
const ochre='#d4be98', iron='#423d37', joinery='#6e4637', pane='#474e53';
const west=8.58, east=7.78;

// Raised frame, intrados, dark wooden sash and glazing behind the cut
// opening. The outer edge follows the photographed round or shallow arch.
function opening(f,field,{x,w,y,t,r=0,n=2,d=.16,trim=cream,frame=bronze,door=false,grille=false}){
    const {panel,p,quad,surface,box}=f;
    const a=x-w/2,b=x+w/2;
    for(const u of [a,b]){
        surface(p(u,y,0),p(u,t,0),p(u,t,-d),p(u,y,-d),field,u===a?1:-1,0,0);
        panel(u+(u===a?-.066:.066),y,.132,t-y,.056,trim);
        if(r>.35)box(u+(u===a?-.072:.072),t-.104,.25,.107,.123,.15,trim);
    }
    surface(p(a,y,0),p(b,y,0),p(b,y,-d),p(a,y,-d),stone,0,1,0);
    panel(x,y,w,t-y,-d,frame);
    for(let i=0;i<n;i++){
        const c=a+(i+.5)*w/n;
        panel(c,y+.09,w/n-.07,t-y-.17,-d+.023,pane);
        if(door){
            panel(c,y+.075,w/n-.05,(t-y)*.34,-d+.05,frame);
            panel(c,y+.15,w/n-.185,(t-y)*.34-.16,-d+.066,iron);
        }
    }
    if(t-y>1.25)panel(x,t-.417,w,.055,-d+.048,frame);
    if(grille){
        for(let u=a+.111;u<b;u+=.161)panel(u,y,.021,t-y,-.064,iron);
        for(const v of [y+.18,t-.3])panel(x,v,w,.038,-.058,iron);
    }
    if(!door){
        panel(x,y-.07,w+.36,.07,.136,stone);
        surface(p(a-.18,y,.136),p(b+.18,y,.136),p(b+.18,y,0),p(a-.18,y,0),trim,0,1,0);
    }
    if(r===0){
        surface(p(a,t,0),p(b,t,0),p(b,t,-d),p(a,t,-d),field,0,-1,0);
        panel(x,t,w+.264,.114,.055,trim);
        return;
    }
    const count=r>.4?10:6;
    const arc=(i,add=0)=>[x-(w/2+add)*Math.cos(Math.PI*i/count),t+(r+add)*Math.sin(Math.PI*i/count)];
    for(let i=0;i<count;i++){
        const [u,v]=arc(i),[U,V]=arc(i+1);
        const [l,h]=arc(i,.135),[L,H]=arc(i+1,.135);
        // Top and fanlight meet at one point at the arch's crown.
        quad(p(u,t+r,0),p(U,t+r,0),p(U,V,0),p(u,v,0),field);
        quad(p(u,t,-d),p(U,t,-d),p(U,V,-d),p(u,v,-d),pane);
        surface(p(u,v,0),p(U,V,0),p(U,V,-d),p(u,v,-d),stone,V-v,u-U,0);
        quad(p(u,v,.056),p(U,V,.056),p(L,H,.056),p(l,h,.056),trim);
        if(r>.4)f.line(l,h,L,H,.039,.075,stone);
    }
    panel(x,t-.025,w,.05,-d+.078,frame);
    if(r>.35)box(x,t+r-.02,.186,.191,.12,.121,trim);
}

// Emit each storey as adjoining solid and recessed sections. Never put
// a coplanar wall behind the apertures.
function tier(f,field,lo,hi,lights){
    let start=0;
    for(const item of lights){
        const {x,w,y,t,r=0}=item,a=x-w/2;
        if(a>start)f.panel((a+start)/2,lo,a-start,hi-lo,0,field);
        if(y>lo)f.panel(x,lo,w,y-lo,0,field);
        if(t+r<hi)f.panel(x,t+r,w,hi-t-r,0,field);
        opening(f,field,item);
        start=x+w/2;
    }
    if(start<f.w)f.panel((start+f.w)/2,lo,f.w-start,hi-lo,0,field);
}

function balcony(f,x,y,w,d){
    const {box,panel}=f;
    box(x,y-.162,w+.25,.176,d,d+.02,stone);
    box(x,y+.014,w+.27,.069,d+.044,d+.07,cream);
    box(x,y+.735,w+.22,.108,d+.063,.23,cream);
    const n=Math.round(w/.34);
    for(let i=0;i<=n;i++){
        const xx=x+(i/n-.5)*w;
        panel(xx,y+.065,.105,.68,d,cream);
        for(const sign of [-1,1])f.line(xx,y+.581,xx+sign*.128,y+.727,.067,d+.013,cream);
    }
    for(const sign of [-1,1]){
        const u=x+sign*w/2;
        box(u,y+.046,.17,.72,d,d,cream);
        box(u-sign*.06,y-.52,.23,.366,d-.106,d-.08,stone);
        box(u-sign*.06,y-.731,.209,.212,d*.46,d*.46,stone);
    }
}

function courses(f,gold=false,entry=false){
    const {w,H,band,panel}=f,x=w/2,trim=gold?stone:cream;
    if(entry){
        const side=x-1.28;
        for(const sign of [-1,1])panel(x+sign*(x-side/2),1.045,side,.096,.081,trim);
    }else panel(x,1.045,w,.096,.081,trim);
    band(x,4.31,w,.123,.101,trim);
    panel(x,4.458,w,.042,.055,trim);
    panel(x,H-.516,w,.056,.044,trim);
    panel(x,H-.33,w,.128,.197,stone);
    band(x,H-.195,w,.182,gold ? .51 : .314,gold?bronze:cream);
    if(!gold){
        const n=Math.floor(w/.58);
        for(let j=0;j<n;j++)panel((j+.5)*w/n,H-.494,.176,.168,.103,stone);
    }
}
function stoneLight(x,w=1.62,grille=false){
    return {x,w,y:1.524,t:3.07,r:.83,n:2,grille};
}
function ogee(x,w=1.71){
    return {x,w,y:4.79,t:6.94,r:.224,n:w>1?3:1};
}
function group(x) {
    return [ogee(x-1.368,.49),ogee(x,1.65),ogee(x+1.368,.49)];
}
function pedestal(x){
    return {x,w:.97,y:.27,t:.87,r:.104,trim:stone,grille:true};
}

function clejani(f,c,k){
    const {w,H,low,band,panel,box}=f,mid=w/2,base=shadeRgb(c,.76);
    let plinth=[],ground=[],upper=[];
    if(k===7){
        // Puțul de Piatră. Central lanterns and stone surround frame a
        // deep half-round doorway. The upper door opens on a bracketed balcony.
        ground=[stoneLight(1.872,1.62,true),{x:mid,w:2.11,y:.26,t:3,r:1.056,d:.51,n:2,door:true},stoneLight(w-1.872,1.62,true)];
        upper=[group(1.872),{...ogee(mid,1.97),y:4.58,t:7.18,door:true},group(w-1.872)].flat();
        balcony(f,mid,4.651,2.95,.925);
        for(const sign of [-1,1]){
            const u=mid+sign*1.81;
            box(u,2.083,.088,.783,.197,.254,iron);
            box(u,2.125,.222,.34,.408,.262,'#d1ba8b');
            box(u,2.46,.274,.099,.433,.307,iron);
            box(u,2.058,.263,.068,.43,.29,iron);
            box(mid+sign*1.178,.263,.18,2.738,.104,.135,stone);
            box(mid+sign*1.421,low,.213,H-.331,.138,.172,cream);
            box(mid+sign*1.421,4.31,.443,.227,.175,.199,stone);
        }
        for(let i=0;i<2;i++)box(mid,.06+i*.10,2.463-i*.15,.101,.391-i*.17,.42-i*.17,stone);
        tier(f,c,low,4.31,ground);
    }else{
        if(k===10){
            // South elevation above three grilled basement windows.
            const x=w*.661;
            plinth=[x-2.19,x,x+2.19].map(pedestal);
            ground=[stoneLight(2.7),...[x-2.19,x,x+2.19].map(a=>stoneLight(a,1.72,true))];
            upper=[...group(2.7),...[x-2.16,x-.72,x+.72,x+2.16].map(a=>({...ogee(a,1.11),y:4.66,n:1}))];
            balcony(f,x,4.585,6.37,.793);
        }else if(k===5||k===6||k===9){
            ground=[{...stoneLight(mid,1.081,true),r:.527}];
            upper=[{x:mid,w:1.02,y:4.99,t:6.97}];
        }else if(k===8){
            ground=[stoneLight(mid,1.48,true)];
            upper=group(mid);
        }else if(k===3){
            ground=[{x:mid,w:2.347,y:1.17,t:2.98,r:.224,n:2,door:true}];
            upper=[ogee(mid-.715,.743),ogee(mid+.715,.743)];
        }else if(k===2){
            for(let a=1.632;a<w-1;a+=3.825) {
                ground.push({x:a,w:1.178,y:1.656,t:3.46,n:2});
                upper.push({x:a,w:1.18,y:4.923,t:6.87});
            }
        }
        tier(f,base,low,1.071,plinth);
        tier(f,c,1.071,4.31,ground);
    }
    tier(f,c,4.31,H,upper);
    courses(f,false,k===7);
    if(k===7||k===8||k===10){
        for(const item of upper) {
            const a=item.x;
            panel(a,7.561,.405,.154,.022,stone);
            f.line(a-.221,7.634,a,7.801,.041,.046,cream);
            f.line(a+.221,7.634,a,7.801,.041,.046,cream);
        }
        panel(mid,7.379,w,.093,.044,cream);
        for(let i=.28;i<w;i+=.567){
            f.line(i-.142,4.261,i,4.137,.039,.043,stone);
            f.line(i,4.137,i+.142,4.261,.039,.043,stone);
        }
    }
}

// No. 11 on the east. Tall timber frames, the central entry from the
// street, and a deeper three-arch loggia facing the garden.
function casement(x,width=1.25){
    return {x,w:width,y:1.487,t:3.801,frame:joinery,trim:stone,n:2};
}
function villa11(f,k){
    const {w,H,low,box,panel}=f,x=w/2;
    let ground=[],upper=[],basement=[];
    if(k===12){
        for(const a of [1.57,3.82,x+2.85,x+5.03,x+7.21]){
            ground.push(casement(a,1.33));
            upper.push({...casement(a,1.33),y:4.927,t:7.092});
        }
        const door=x-1.176;
        ground.splice(2,0,{...casement(door,1.594),y:1.07,t:3.514,door:true,d:.4,frame:'#394c3d'});
        upper.splice(2,0,{...casement(door,2.147),r:.466,y:4.717,t:6.436,d:.52});
        for(let j=0;j<5;j++) {
            const yy=.359+j*.459;
            f.line(door-.66,yy+.99,door+.66,yy+1.242,.049,-.143,iron);
            f.line(door-.66,yy+1.242,door+.66,yy+.99,.049,-.14,iron);
        }
        box(door,4.426,2.331,.13,.376,.394,stone);
        panel(door,5.159,2.312,.057,.357,iron);
        for(let j=0;j<15;j++) panel(door-1.084+j*.155,4.554,.032,.613,.35,iron);
        for(let j=0;j<5;j++)box(door,.188+j*.174,2.40-j*.123,.174,1.12-j*.215,1.15-j*.215,stone);
    }else if(k===13){
        for(const a of [x-5.661,x-2.426,x,x+2.426,x+5.661]){
            ground.push(casement(a,1.439));
            const arch=Math.abs(a-x)<3;
            upper.push(arch?{x:a,w:1.985,y:4.677,t:6.19,r:.8,n:2,trim:stone,frame:'#44392c',d:.963}:
                {...casement(a,1.35),y:4.911,t:7.04});
        }
        for(const a of [x-3.636,x-1.213,x+1.213,x+3.636]){
            box(a,4.414,.284,1.839,.141,.177,stone);
            box(a,6.057,.419,.171,.21,.236,cream);
        }
        for(const a of [x-2.426,x,x+2.426]){
            box(a,4.583,2.128,.277,.077,.154,stone);
            box(a,4.854,2.134,.067,.149,.266,cream);
        }
        for(const a of [x-4.91,x+4.91])box(a,1.15,.086,H-1.347,.145,.123,'#645d54');
        for(const a of [x-3.37,x+3.37])basement.push({x:a,w:2.49,y:.204,t:.806,r:.149,n:3,trim:shadow});
    }else if(k===0) {
        for(const a of [1.644,4.21,8.044,10.491]){
            ground.push(casement(a));
            upper.push({...casement(a),y:4.92,t:7});
        }
    }
    tier(f,'#897f71',low,1.07,basement);
    tier(f,ochre,1.07,4.31,ground);
    tier(f,ochre,4.31,H,upper);
    courses(f,true);
}

const raised=([x,z],y)=>[x,y,z];
function hipRoof(faces,colour,mesh,caps){
    for(const face of faces)mesh.face3(...face,rgb(colour),[0,1,0]);
    return roofFromFaces([...caps,...faces],[],[],5.51);
}

// A small projecting attic window. Both side walls run below the
// underlying hip. The dormer sits inset from the street cornice.
function dormer(mb,a,b,at,eaves,gold,caps){
    const f=streetFrame(mb,a,b,eaves,0,eaves+1.46);
    const {panel,box,p,surface,quad}=f;
    const x=f.w*at, y=eaves+.125, w=gold ? .704 : .562, d=-.412;
    const tip=y+(gold?1.346:1.074), shoulder=tip-(gold ? .412 : .137);
    const trim=gold?joinery:'#80776f';
    box(x,y-.16,2*w,shoulder-y+.16,d,1.728,trim);
    panel(x,y+.092,2*w-.183,shoulder-y-.177,d+.035,cream);
    panel(x,y+.142,2*w-.263,shoulder-y-.264,d+.061,pane);
    panel(x,y+.137,.049,shoulder-y-.264,d+.08,iron);
    const ridge=p(x,tip,d+.118),rear=p(x,tip,d-1.777);
    quad(p(x-w,shoulder,d),p(x+w,shoulder,d),p(x,tip,d),p(x-w,shoulder,d),trim);
    const left=p(x-w,shoulder,d-1.728);
    mb.face3(left,p(x+w,shoulder,d-1.728),p(x,tip,d-1.728),rgb(trim),[b[1]-a[1],0,a[0]-b[0]]);
    for(const sign of [-1,1]){
        const side=x+sign*(w+.086);
        const u=p(side,shoulder-.014,d+.118),v=p(side,shoulder-.014,d-1.777);
        surface(ridge,u,v,rear,trim,0,1,0);
        caps.push([ridge,u,v],[ridge,v,rear]);
    }
}

// The party seam is inferred from the internal corner beside the two
// street fronts. It ends exactly on the long unbroken north edge.
export function patrichiSections(ring){
    const [a,b]=[ring[2],ring[3]], t=.262;
    const seam=a.map((v,i)=>v+(b[i]-v)*t);
    return [[seam,...ring.slice(3,13)],[...ring.slice(0,3),seam,ring[12],ring[13]]];
}

export function emitPatrichiVillas(b,c,collision,tone,tags) {
    if (!tone || !b.reviewedHeight || b.h!==11 || !matchesPatrichi(b,tags)) return 0;
    const mb=c.solid,rmb=c.roof,start=mb.ic;
    const [nine,eleven]=patrichiSections(b.ring), [,,,,,r5,r6,r7,r8,r9,r10,r11,r12,r13]=b.ring;
    const [split]=nine;
    for(let k=0;k<14;k++){
        const a=b.ring[k],end=b.ring[(k+1)%14];
        if(k===2){
            villa11(streetFrame(mb,a,split,.18,0,east),k);
            clejani(streetFrame(mb,split,end,.18,0,west),rgb(tone),k);
        }else if(k<2||k>=12) villa11(streetFrame(mb,a,end,.18,0,east),k);
        else clejani(streetFrame(mb,a,end,.18,0,west),rgb(tone),k);
    }
    const seam=streetFrame(mb,r12,split,east,0,west);
    seam.panel(seam.w/2,east,seam.w,west-east,0,tone);

    // Eaves follow every exterior edge. Fit separate hips to the two
    // recorded crests and use the same triangles for roof contact.
    const ridge=(x,z,h)=>[-127.33+.9448*x+.3276*z,h,-158.93-.3276*x+.9448*z];
    const u=ridge(-6.54,-6.66,10.744),v=ridge(-6.54,6.70,11),w=ridge(-14.38,1.12,10.39);
    const [s,d,e,f,g,j,k,l,m,n,o]=nine.map(pt=>raised(pt,west));
    const westFaces=[[s,d,u],[d,e,u],[e,f,u],[f,g,u],[g,j,w],[j,k,w],[k,l,w],[l,m,v],
        [m,n,v],[n,o,v],[o,s,u],[o,u,v],[v,w,l],[w,u,g],[u,w,v]];
    const A=ridge(4.522,-7.72,9.34),B=ridge(10,-2.48,10),C=ridge(10,1.56,10);
    const [p,q,r,z,a,bottom]=eleven.map(pt=>raised(pt,east));
    const eastFaces=[[p,q,A],[q,r,A],[r,z,A],[z,a,A],[a,bottom,C],[bottom,p,B],[B,p,A],[B,A,C],[C,A,a],[C,bottom,B]];
    const draw=(poly,h,faces,col,caps)=>{
        const roof=hipRoof(faces,col,rmb,caps);
        const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);
        const hw=(Math.max(...xs)-Math.min(...xs))*.5,hd=(Math.max(...zs)-Math.min(...zs))*.5;
        collision.push({x:Math.min(...xs)+hw,z:Math.min(...zs)+hd,hw,hd,r:Math.hypot(hw,hd),angle:0,poly,holes:[],
            h,minH:0,y0:0,y1:h,sourceId:b.sourceId,roofHeightAt:roof.heightAt,estimated:true});
    };
    const westCaps=[],eastCaps=[];
    for(const [a,b,x]of [[r5,r6,.56],[r7,r8,.5],[r9,r10,.54],[r10,r11,.675]])dormer(mb,a,b,x,west,false,westCaps);
    for(const x of [.554,.745])dormer(mb,r12,r13,x,east,true,eastCaps);
    draw(nine,11,westFaces,'#895848',westCaps);
    draw(eleven,10,eastFaces,'#9c5948',eastCaps);
    return (mb.ic-start)/3;
}
