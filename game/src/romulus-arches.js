// Street elevations on Romulus and Popa Soare. See research/romulus.md.
// All glazing and relief goes into the existing cell, without extra materials.
import { shadeRgb } from './geobuild.js';
import { streetFrame } from './mosilor-yard.js';

const iron='#373435', sash='#493633', limestone='#dad1c4', lead='#585352', sill='#94887b';
const glass=['#526069','#474e53','#586671'];

// Elliptic heads. Build the annulus independently of the glazed opening so
// that the outer archivolt can also span several separate groups of lights.
function arch(f,x,y,r,rise,t,d,c,fill) {
    const n=r>2?20:10;
    const at=(i,w,h)=>f.p(x-w*Math.cos(i*Math.PI/n),i===n?y:y+h*Math.sin(i*Math.PI/n),d);
    for(let j=0;j<n;j++){
        const a=at(j,r,rise), b=at(j+1,r,rise);
        f.quad(a,b,at(j+1,r+t,rise+t),at(j,r+t,rise+t),c);
        if(fill)f.quad(a,b,at(j+1,r,0),at(j,r,0),fill);
    }
}

export function archedLight(f,x,y,w,h,rise,n,wood,d,pane) {
    const head=y+h-rise;
    f.panel(x,y,w,h-rise,d,pane);
    arch(f,x,head,w/2,rise,.057,d,wood,pane);
    for(let i=0;i<=n;i++){
        const u=i/n*2-1, top=head+rise*Math.sqrt(Math.max(0,1-u*u));
        f.panel(x+w*u/2,y,(i===0||i===n) ? .062 : .041,top-y+.016,d+.018,wood);
    }
    f.panel(x,head-.041,w,.055,d+.031,wood);
    f.box(x,y-.064,w+.21,.075,d+.091,d+.12,sill);
}

function crest(f,x,y,w) {
    f.panel(x,y,w,.31,.055,sill);
    f.panel(x,y+.04,w-.08,.23,.074,limestone);
    for(const s of [-1,1])f.line(x,y+.06,x+s*w*.44,y+.215,.055,.096,lead);
    f.box(x,y-.053,.175,.268,.153,.164,limestone);
}

function gable(f,tone){
    const {p,w,quad}=f, mid=w/2, top=12.45, end=10.77;
    // Solid return and coping visible from above the pitched roof.
    for(const side of [-1,1]){
        const x=mid*(1+side);
        quad(p(x,f.H,0),p(mid,f.H,0),p(mid,top,0),p(x,end,0),tone);
        f.surface(p(x,f.H,-.32),p(mid,f.H,-.32),p(mid,top,-.32),p(x,end,-.32),tone,0,0,-1);
        f.surface(p(x,end,-.32),p(mid,top,-.32),p(mid,top,0),p(x,end,0),sill,0,1,0);
        f.surface(p(x,f.H,-.32),p(x,end,-.32),p(x,end,0),p(x,f.H,0),tone,side,0,0);
        f.line(x,end-.08,mid,top-.08,.145,.077,lead);
        f.line(x,end-.22,mid,top-.22,.085,.105,limestone);
    }
    for(const x of [.57,mid,w-.57]){
        const h=x===mid?12.34:10.77;
        f.box(x,h-.57,1.17,.53,.171,.426,tone);
        for(const side of [-1,1]){
            f.box(x+side*.48,h-.045,.18,.587,.184,.469,limestone);
            f.line(x+side*.64,h+.486,x,h+.848,.132,.229,lead);
        }
        f.box(x,h+.519,1.07,.075,.19,.495,sill);
        f.box(x,h+.746,.116,.342,.177,.29,sill);
    }
}

// Two closed portals spanning the measured gaps to either side of the archive.
// The west portal is open ironwork. The narrower, timber one has seven slots.
export function rieberGates(buildings,cellOf,propColl,obbPoly,onRibbon) {
    const site=buildings.find(b=>b.sourceId==='w162570065');
    if(!site?.reviewedNoShopfront||!site.reviewedHeight||site.skip||site.h!==14||site.ring.length!==4)return 0;
    let tris=0;
    for(const west of [true,false]){
        const next=buildings.find(b=>b.sourceId===(west?'w187078765':'w541428915'));
        if(!next||next.skip||next.minH||next.passages?.length||site.passages?.length)continue;
        const a=west?next.ring[3]:site.ring[2],b=west?site.ring[3]:next.ring[1];
        if(!a||!b||Math.hypot(a[0]-(west?419.72:433.70),a[1]-(west?-476.48:-456.06),
            b[0]-(west?423.23:435.65),b[1]-(west?-473.47:-454.72))>.04)continue;
        const mb=cellOf(...a).solid, initial=mb.ic;
        const f=streetFrame(mb,a,b,.18,0,6), {p,w,box,band}=f, mid=w/2;
        let clear=true;
        for(let i=0;i<=16;i++){
            const [x,,z]=p(i*w/16,0,-.14);
            if(onRibbon(x,z,.18))clear=false;
        }
        if(!clear)continue;
        const y=west?3.21:2.56, h=west?5.37:4.026, stone='#bdb6ad',post=west ? .34:.216;
        const cap=west?1.24:1.086, timber='#694433';
        for(const side of [-1,1]){
            const x=mid+side*(mid-post/2);
            box(x,.18,post,y-.18,.062,.412,stone);
            box(x,y-.227,post+.068,.151,.137,.491,sill);
            const u=mid+side*(mid-post)/2;
            box(u,.215,mid-post,.561,-.129,.074,west?lead:timber);
            if(!west)box(u,.776,mid-post,1.662,-.133,.081,timber);
            for(const level of [.832,1.272,2.305,y-.084])box(u,level,mid-post,.055,-.079,.06,west?iron:sash);
            for(const sign of [-1,1])box(u+sign*((mid-post)/2-.032),.217,.064,y-.106,-.054,.117,west?iron:sash);
            for(const sign of [-1,1])f.line(u+sign*(mid-post)*.47,y-.047,u,y+.206,.052,-.018,iron);
            if(west)for(const sign of [-1,1]){
                const px=u+sign*.451;
                for(let k=0;k<10;k++){
                    const t=k*Math.PI/5,T=t+Math.PI/5;
                    f.line(px+.288*Math.cos(t),1.79+.29*Math.sin(t),px+.288*Math.cos(T),1.79+.29*Math.sin(T),.034,-.049,iron);
                }
            }
            const edge=mid+side*(mid-post);
            f.line(edge,y,mid,y+.632,.142,.067,sill);
            f.line(edge,y+.118,mid,y+.75,.067,.093,lead);
            const peak=y+.648;
            const span=mid-cap/2;
            // Each side of the spandrel is a closed bevelled masonry wedge.
            const corner=mid+side*span;
            for(const [d,n] of [[.05,1],[-.341,-1]]){
                f.surface(p(edge,y,d),p(mid,peak,d),p(mid,h-.21,d),p(edge,h-.21,d),stone,0,0,n);
            }
            f.surface(p(edge,y,-.341),p(mid,peak,-.341),p(mid,peak,.05),p(edge,y,.05),sill,0,-1,0);
            box(x,y,post,h-y-.21,.05,.391,stone);
            if(west)f.line(corner,h-.13,mid+side*cap/2,h+.591,.122,.143,lead);
        }
        const bars=west?20:10;
        for(let j=0;j<bars;j++){
            const frac=(j+.5)/bars, start=west ? .69:2.38;
            box(post+(w-2*post)*frac,start,.032,y+.603*(1-Math.abs(2*frac-1))-start,-.085,.043,iron);
        }
        box(mid,h-.21,w,.198,.146,.561,sill);
        box(mid,h-.012,cap,west ? .803:.297,.139,.528,stone);
        if(west){
            for(const s of [-1,1])box(mid+s*.46,h-.44,.136,1.194,.237,.382,limestone);
            arch(f,mid,h+.114,.255,.23,.067,.176,lead);
        }else{
            for(let k=-3;k<=3;k++){
                const x=mid+k*.272, top=h-.404-.074*Math.abs(k);
                f.panel(x,top-.214,.144,.214,.081,iron);
                arch(f,x,top,.072,.087,.021,.081,sill,iron);
            }
        }
        const top=h+(west ? .78:.293);
        box(mid,top,cap+.15,.103,.163,.605,sill);
        for(let j=0;j<5;j++)box(mid+(j-2)*cap*.225,top+.103,cap*.135,.125,.16,.51,stone);
        const [x,,z]=p(mid,0,-.141);
        const gate={x,z,r:Math.hypot(mid,.207),hw:mid,hd:.207,angle:Math.atan2(a[1]-b[1],b[0]-a[0]),
            h:top+.228,prop:true,kind:'gate'};
        propColl.push({...gate,poly:obbPoly(gate)});
        tris+=(mb.ic-initial)/3;
    }
    return tris;
}

export function rieber(f,i,tone) {
    if(i!==2)return false;
    const {w,box,panel,band,line}=f;
    gable(f,tone);
    band(w/2,.18,w,.389,.104,sill);
    band(w/2,.57,w,.08,.159,limestone);
    const pitch=w/4;
    for(let j=0;j<4;j++){
        const x=(j+.5)*pitch;
        archedLight(f,x,.707,3.19,2.85,1.09,6,iron,.064,glass[1]);
        arch(f,x,2.467,1.68,1.09,.086,.11,sill);
        for(const s of [-1,1]){
            panel(x+s*.558,.71,.078,2.64,.112,iron);
            panel(x+s*1.067,1.9,1.012,.063,.125,iron);
            const u=x+s*1.009;
            panel(u,4.568,1.515,2.013,.047,iron);
            for(let a=-1;a<=1;a++)panel(u+a*.489,4.624,.45,1.905,.071,glass[(a+j+1)%3]);
            for(const y of [5.948,6.08])panel(u,y,1.474,.049,.09,iron);
            crest(f,u,3.969,.97);
        }
        band(x,4.411,3.868,.129,.176,sill);
        band(x,4.527,3.975,.062,.193,limestone);
        band(x,6.821,3.83,.061,.127,sill);
        for(let k=0;k<7;k++){
            const u=x+(k-3)*.52;
            for(const s of [-1,1])line(u+s*.235,6.907,u,7.081,.052,.055,sill);
        }
    }
    for(let j=0;j<=4;j++){
        const x=Math.max(.39,Math.min(w-.39,j*pitch));
        for(const y of [.663,3.765,3.888])band(x,y,.744,.081,.191,y===3.765?lead:sill);
    }
    for(const s of [-1,1]){
        const x=w/2+s*pitch*1.5;
        archedLight(f,x,7.254,3.31,1.938,1.03,4,iron,.064,glass[1]);
        arch(f,x,8.162,1.802,1.14,.154,.105,sill);
        arch(f,x,8.162,2.012,1.369,.091,.152,limestone);
        for(const side of [-1,1])band(x+side*1.902,7.42,.14,.76,.121,sill);
    }
    const mid=w/2;
    archedLight(f,mid,7.25,4.64,2.791,.638,5,iron,.061,glass[1]);
    for(const s of [-1,1]){
        archedLight(f,mid+s*3.342,7.25,1.229,2.274,.673,2,iron,.063,glass[0]);
        band(mid+s*2.543,7.18,.194,2.819,.104,limestone);
        band(mid+s*4.589,7.366,.675,.17,.226,sill);
    }
    panel(mid,8.203,4.64,.056,.109,iron);
    arch(f,mid,7.53,4.35,3.125,.16,.113,sill);
    arch(f,mid,7.53,4.579,3.329,.117,.162,limestone);
    arch(f,mid,7.53,4.757,3.523,.054,.17,lead);
    return true;
}

function coping(f,y,tone){
    f.band(f.w/2,y-.29,f.w,.159,.181,tone);
    f.band(f.w/2,y-.115,f.w,.103,.29,sill);
    const n=Math.floor(f.w/.48);
    for(let j=0;j<n;j++)f.box((j+.5)*f.w/n,y-.361,.135,.18,.221,.235,limestone);
}

export function soare(f,i,tone){
    // Two lights towards Popa Soare, one on the chamfer and four on the square.
    if(i===4)return true;
    if(i>2)return false;
    const {w,panel,band,box,line}=f;
    const base=shadeRgb(tone,.7), trim=shadeRgb(tone,1.22);
    band(w/2,.18,w,1.063,.085,base);
    for(const y of [.48,.83,1.16,1.353,4.392])band(w/2,y,w,.077,y===1.353 ? .22 : .125,y===1.16?lead:sill);
    const centres=i===0?[.264,.737]:i===1?[.5]:[.115,.38,.63,.89];
    for(const [j,u] of centres.entries()){
        const x=w*u, width=i===1?1.057:i===2&&(!j||j===3) ? .88 : 1.19;
        panel(x,.246,.59,.472,.151,iron);
        box(x,.708,.681,.12,.182,.201,base);
        const h=3.189;
        archedLight(f,x,1.53,width,2.23,.571,2,sash,.064,glass[(j+i)%3]);
        arch(f,x,h,width/2+.094,.664,.176,.089,base);
        arch(f,x,h,width/2+.257,.843,.076,.134,trim);
        for(const side of [-1,1]){
            band(x+side*(width/2+.161),1.451,.119,1.773,.127,trim);
            box(x+side*(width/2+.168),3.082,.28,.146,.173,.189,sill);
            line(x+side*.77,4.017,x,4.271,.103,.106,sill);
        }
        box(x,3.746,.231,.426,.197,.221,trim);
        const y=4.86;
        archedLight(f,x,y,width+.046,1.876,.147,2,sash,.057,glass[(j+1)%3]);
        panel(x,y+1.21,width+.06,.069,.099,sash);
        band(x,6.951,width+.46,.125,.161,trim);
        for(const side of [-1,1])band(x+side*(width/2+.117),4.746,.107,2.19,.14,base);
        if(i===1){
            band(x,4.468,1.809,.165,.498,base);
            band(x,4.628,2.036,.113,.579,trim);
            for(const side of [-1,1])box(x+side*.593,4.174,.17,.317,.369,.415,sill);
        }
    }
    coping(f,7.6,tone);
    return true;
}

export function stucco(f,i,tone){
    if(i!==3)return false;
    const {w,band,box,panel}=f;
    const trim=shadeRgb(tone,.868);
    band(w/2,.18,w,.402,.086,'#817c78');
    band(w/2,.571,w,.067,.139,lead);
    for(let k=0;k<10;k++)panel(w/2,.787+.212*k,w,.015,.016,trim);
    for(const x of [.3,w-.3])for(let j=0;j<8;j++)band(x,.687+j*.265,.522,.21,.09,tone);
    for(const u of [.186,.396,.635,.832]){
        const x=w*u;
        archedLight(f,x,1.013,1.261,1.211,.063,2,sash,.072,glass[u<.5?1:0]);
        panel(x,1.835,1.317,.065,.112,sash);
        box(x,.909,1.686,.077,.215,.242,limestone);
        for(const side of [-1,1]){
            box(x+side*.58,.77,.155,.166,.135,.179,sill);
            box(x+side*.812,1.843,.142,.491,.141,.168,limestone);
        }
        arch(f,x,2.315,.762,.099,.105,.119,sill);
        arch(f,x,2.338,.819,.131,.098,.157,limestone);
        crest(f,x,2.362,.61);
    }
    coping(f,3.15,tone);
    return true;
}
