// Covaci 14 and 16, Șepcari 10, 12–14, 16 and 22. The source solids and
// surveyed heights remain authoritative. See research/covaci-corner.md.
import { DoubleSide, MeshStandardMaterial, Vector3 } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, inPoly, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { SHOP_FLOOR_M } from '../source-facade.js';
import { shopPane, shopPaneMaterial } from '../shop-pane.js';
import { spotWallColour } from '../wall-review.js';

const cafe='w658220781', market='w658220790', ten='w658204352',
    hotel='w658204355', lacrimi='w658204358', anton='w658220784';
const sites={
    [cafe]:{height:4,floors:1,ring:[[223,97.4],[233.9,104.3],[244.8,111.2],[245.1,112.4],
        [245.4,113.5],[239.6,121.6],[229.8,115.6],[217.9,108.4]]},
    [market]:{height:10,floors:4,ring:[[223,97.4],[217.3,93.6],[208.1,118.3],[212.4,120.4],[217.9,108.4]]},
    [ten]:{height:13,floors:4,ring:[[287.6,68.3],[282,74.7],[271.9,65],[274.8,61.8],
        [278.3,64.3],[279.6,62.7],[284.8,66.3]]},
    [hotel]:{height:22,floors:7,ring:[[282,74.7],[274.8,82.9],[263.5,74.6],[271.9,65]]},
    [lacrimi]:{height:7,floors:2,ring:[[274.8,82.9],[266.3,92],[251.5,82.8],[259.3,71.5],[263.5,74.6]]},
    [anton]:{height:10,floors:3,ring:[[239.6,121.6],[230.7,133.7],[230.1,133.3],[229.6,132.9],
        [224.6,129.1],[221.3,126.8],[212.4,120.4],[217.9,108.4],[229.8,115.6]]},
};
const cream='#fff3df', inset='#aa9682', sill='#c3b6a3', wood='#34241e', iron='#272627',
    grey='#535354', snow='#f0eee7', bronze='#543c32';

// Small repeating trims, glazing and ironwork. The fanlight and cornice
// are original drawings. The clear rectangles below use physical rooms.
function makeDetails(){
    const sheet=canvas(1024,512), glow=canvas(256,128);
    const g=sheet.getContext('2d'), e=glow.getContext('2d'), random=rng(14076);
    e.fillStyle='#000';e.fillRect(0,0,256,128);e.scale(.25,.25);
    function oval(x,y,w,h,c,a=0){
        g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,2*Math.PI);g.fill();
    }
    function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
    function line(x,y,u,v,c,size){
        g.strokeStyle=c;g.lineWidth=size;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
    }
    for(let i=0;i<4;i++){
        const x=i*128,sky=g.createLinearGradient(x,0,x+63,244);
        sky.addColorStop(0,'#95a1aa');sky.addColorStop(.52,'#4f5963');sky.addColorStop(1,'#262832');
        rect(x,0,128,248,sky);
        for(let j=0;j<[74,121,32,0][i];j+=3)
            rect(x+j,0,3,248,'rgba(217,202,179,'+(.56+.2*Math.cos(j*.39))+')');
        if(i===1||i===2){e.fillStyle='#ffcd91';e.fillRect(x+3,3,122,242);}
    }
    // Arched fanlight with radiating timber bars and a central roundel.
    const dark='#312724';
    for(const [r,c] of [[124,dark],[115,'#6f797e'],[44,dark],[37,'#979597']])
        oval(644,129,r,r,c);
    for(let i=0;i<=4;i++){
        const a=i*Math.PI/4;
        line(644+42*Math.cos(a),129-42*Math.sin(a),644+121*Math.cos(a),129-121*Math.sin(a),dark,7);
    }
    rect(520,127,248,4,dark);
    e.fillStyle='#edbd89';e.fillRect(523,8,242,119);
    // Balcony rail and a lantern on an open bracket.
    for(const y of [8,24,110])rect(782,y,236,6,iron);
    for(let j=0;j<14;j++)rect(785+17.4*j,11,4,104,iron);
    for(const r of [19,39]) {
        g.strokeStyle=iron;g.lineWidth=5;g.beginPath();g.arc(835,198,r,0,Math.PI*2);g.stroke();
    }
    line(787,161,923,161,iron,7);line(788,231,880,161,iron,6);
    // Relief arches and consoles on the eaves, taken from the rhythm of
    // the restored cornice. Keep shadow and light in the same colour map.
    rect(0,260,712,118,'#cfb89b');
    for(let j=0;j<8;j++){
        const x=44+j*89;
        oval(x,355,34,84,'#9a816b');oval(x,362,32,81,'#c1a586');
        for(const [dy,c] of [[4,'#76563c'],[0,'#fff0d0']]){
            const u=x+44;
            for(let k=-2;k<=2;k++)oval(u+6*k,333+dy+Math.abs(k)*3,4.1,21,c,.38*k);
            rect(u-17,294+dy,34,5,c);
            oval(x,267+dy,4,4,c);
        }
    }
    // Raised medallions and the foliage in the low window boxes.
    for(const [r,c] of [[58,'#aa947d'],[54,cream],[47,sill],[44,cream],[37,'#cab399']])
        oval(784,318,r,r,c);
    for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        oval(784+18*Math.sin(a),318+18*Math.cos(a),6,15,'#fff1da',-a);
    }
    oval(784,318,10,10,inset);
    for(let i=0;i<170;i++){
        const x=867+random()*148,y=284+random()*73;
        oval(x,y,4,12,['#375732','#28482b','#56682f'][i%3],random()*3);
        if(i%4===0)oval(x,y-11,7,6,i%8?'#bb2f2b':'#e03d30');
    }
    // Reflected skyline on the smoked hotel parapet, with steel fixings.
    const sky=g.createLinearGradient(0,394,0,510);
    sky.addColorStop(0,'#828fa2');sky.addColorStop(1,'#414a59');
    rect(0,390,693,122,sky);
    for(let j=0;j<11;j++)rect(j*63,424+57*random(),63,120,'rgba(24,32,41,.29)');
    for(let j=0;j<8;j++){
        rect(j*86.5,391,2,119,'#333641');
        for(const s of [-1,1])oval(j*86.5+43+s*34,488,2,2,snow);
    }
    // Exposed brickwork on the end wall of no. 10, and weathered plaster.
    rect(700,389,324,123,'#aaa39c');
    for(let j=0;j<29;j++)for(let i=0;i<19;i++)
        rect(703+i*8+(j%2)*4,391+j*4,7.5,3.2,['#a58878','#a47864','#8c5d52','#aa9387'][Math.floor(random()*4)]);
    rect(864,388,160,124,'#c8bbb0');
    for(let j=0;j<750;j++) {
        const x=random()*308;
        oval(x+708,396+random()*108,random()*5,random()*7,
            x<148?'rgba(221,215,205,.27)':'rgba(89,77,65,.047)');
    }
    const mat=new MeshStandardMaterial({map:canvasTexture(sheet),vertexColors:true,roughness:.58,
        alphaTest:.34,side:DoubleSide,emissive:'#ffffff',emissiveMap:canvasTexture(glow),emissiveIntensity:0});
    mat.name='covaci-details';mat.userData.dayGlow=0;mat.userData.nightGlow=.51;
    return mat;
}

function facade(batch,a,b,volume,colour){
    const f=streetWall(batch,a,b,volume.datum,true), w=f.span;
    function at(x,y,d){const [X,Z]=f.point(x,d);return [X,f.base+y,Z];}
    function tile(x,y,width,h,d,rect,end=d){
        const [l,t,r,b]=rect, p=x-width/2,q=x+width/2;
        batch.quad(at(p,y,d),at(q,y,end),at(q,y+h,end),at(p,y+h,d),'#fff','detail',
            [l/1024,1-b/512,r/1024,1-b/512,r/1024,1-t/512,l/1024,1-t/512]);
    }
    const band=(y,h,d,c)=>f.box(w/2,y,w,h,d,d+.028,c);
    return {...f,band,at,tile,w,m:w/2,colour,top:volume.h-volume.datum};
}
const cameo=[722,257,847,383], flowers=[855,254,1023,376], rails=[781,2,1020,119];

function lantern(f,x) {
    f.tile(x,2.27,0,.42,.203,[782,147,918,248],.625);
    f.box(x,2.26,.07,.47,.24,.209,iron);
    f.box(x,2.59,.047,.044,.621,.416,iron);
    f.box(x,2.651,.194,.285,.684,.191,iron);
    f.box(x,2.939,.261,.042,.719,.258,iron);
    f.box(x,2.989,.102,.03,.632,.086,iron);
    f.tile(x,2.685,.153,.218,.691,[543,48,579,79]);
    for(const s of [-1,1])f.tile(x+s*.1,2.685,0,.218,.517,[543,48,579,79],.662);
}

function arcade(ctx,batch,f,x,len,n,layout,door=false){
    const r=len/2, spring=2.135, rise=Math.min(r,.763), lo=door?.039:.514;
    const [X,Z]=f.point(x,.103);
    f.panel(x,lo,len,spring-lo,.087,wood);
    shopPane(ctx,batch,X,f.base+lo+.05,Z,f.yaw,len-.125,spring-lo-.135,6,layout);
    f.panel(x,spring-.087,len,.094,.148,wood);
    f.panel(x,lo+(spring-lo)*.515,len,.047,.145,wood);
    if(!door)f.panel(x,lo,.041,spring-lo,.147,wood);
    else f.box(x+r-.143,.77,.035,.436,.213,.069,'#c9a674');
    f.tile(x,spring,len,rise,.115,[520,5,768,129]);
    f.box(x,lo-.04,len+.29,.046,.238,.256,sill);
    for(const s of [-1,1]){
        f.box(x+s*(r+.06),lo,.12,spring-lo,.205,.214,cream);
        f.box(x+s*(r+.084),spring-.041,.179,.07,.236,.251,cream);
    }
    // The deep arched reveal turns back to the timber fanlight.
    const p=(j,dr,d)=>f.at(x-(r+dr)*Math.cos(Math.PI*j/10),spring+(rise+dr)*Math.sin(Math.PI*j/10),d);
    for(let j=0;j<10;j++){
        f.quad(p(j,0,.106),p(j+1,0,.106),p(j+1,0,.206),p(j,0,.206),sill);
        f.quad(p(j,0,.206),p(j+1,0,.206),p(j+1,.113,.206),p(j,.113,.206),cream);
        f.quad(p(j,.113,.206),p(j+1,.113,.206),p(j+1,.144,.091),p(j,.144,.091),inset);
    }
    if(!door && n%3!==1){
        f.box(x,.456,len-.12,.165,.343,.285,'#3f4239');
        f.tile(x,.55,len-.118,.257,.334,flowers);
        f.tile(x,.59,len-.128,.254,.241,flowers);
    }
}

function coffee(ctx,batch,edge,board){
    // Standing on the square, the paired openings are at the left.
    // The two short OSM chamfer segments deviate by only a few mm.
    const square=edge(5,4), bevel=edge(4,2), lane=edge(2,0);
    for(const f of [square,bevel,lane]){
        const {w,band,tile}=f;
        band(-.36,4.09,.075,f.colour); band(-.34,.814,.088,sill);
        band(.466,.042,.113,cream);
        band(3.244,.077,.173,cream);band(3.307,.268,.135,inset);
        const n=Math.ceil(w/4.67);
        for(let j=0;j<n;j++)tile((j+.5)*w/n,3.326,w/n,.25,.145,[0,262,712,374]);
        band(3.58,.079,.227,cream);band(3.66,.117,.29,'#68686a');
        for(const x of [.106,w-.106])f.box(x,.02,.074,3.596,.21,.211,'#716f6e');
    }
    for(const [a,b] of [[square,bevel],[bevel,lane]]){
        for(const [y,z,d,c] of [[-.34,.49,.088,sill],[.49,3.24,.075,cream],
            [3.24,3.58,.17,inset],[3.58,3.66,.227,cream],[3.66,3.777,.29,grey]])
            a.quad(a.at(a.w,y,d),b.at(0,y,d),b.at(0,z,d),a.at(a.w,z,d),c);
    }
    const bays=[.119,.278,.521,.794];
    bays.forEach((u,i)=>arcade(ctx,batch,square,u*square.w,i<2?1.06:1.497,i,[13,15,6,0][i],i===1));
    for(const u of [.199,.66])square.tile(u*square.w,2.605,.404,.404,.126,cameo);
    arcade(ctx,batch,bevel,bevel.m,1.285,4,12);
    bevel.box(bevel.m,2.944,1.414,.255,.159,.175,sill);
    for(let n=-2;n<=2;n++)bevel.tile(bevel.m+.243*n,2.955,.222,.229,.177,cameo);
    // Prioritise seating, a coffee counter and a host stand rather than
    // repeating stock-heavy bottle displays around the full corner.
    const rooms=[13,6,0,13,15,12,6,13,6], step=lane.w/9;
    for(let j=0;j<9;j++){
        arcade(ctx,batch,lane,(j+.5)*step,1.568,j+3,rooms[j],j===4);
        if(j)lane.tile(step*j,2.53,.504,.504,.131,cameo);
    }
    for(const [f,p] of [[lane,.279],[square,square.w-.27],[lane,6*step],[lane,8*step]])lantern(f,p);
    board('n6164079125',lane,lane.m,3.08,3.018,.354,.229,'#47352d',cream);
}

function casement(f,x,y,w,h,d,i,frame,lights=2){
    f.box(x,y,w,h,d,d+.012,frame);
    const cell=(w-.07)/lights;
    for(let j=0;j<lights;j++){
        const u=(i+j)%4*128;
        f.tile(x+cell*(j-(lights-1)/2),y+.07,cell-.036,h-.14,d+.012,[u+4,4,u+124,244]);
    }
    f.panel(x,y+h*.78,w,.052,d+.029,frame);
    f.box(x,y-.074,w+.139,.079,d+.1,d+.11,sill);
}

// Close a raised street parapet into the original pitched volume. The
// triangular returns sit on its adjoining OSM edges and end inside the roof.
function parapet(edge,i,j,peak,atEnd=false){
    const f=edge(i,j), x=atEnd?f.w:0, inner=atEnd?f.w*.55:f.w*.45;
    const a=f.at(x,f.top-.085,.034), b=f.at(inner,f.top-.085,.034);
    const c=f.at(inner,f.top,.034), d=f.at(x,peak,.034);
    if(atEnd)f.quad(b,a,d,c,sill);else f.quad(a,b,c,d,sill);
}

// Covaci 14 keeps the two native, mapped grocery windows.
function grocery(edge,board) {
    const f=edge(0,1), side=edge(4,0);
    const {w,m,band,box,colour}=f, top=f.top+.62;
    side.tile(side.m,3.67,side.w,side.top-3.67,.062,[871,395,1011,503]);
    parapet(edge,4,0,top,true);
    parapet(edge,1,2,top);
    band(3.157,.95,.145,'#36383b');band(3.185,.156,.19,'#b1211e');
    band(4.08,top-4.08,.069,colour);band(top-.13,.146,.292,'#7b6c5f');
    board('n7613013081',f,m,3.69,3.16,.595,.172,'#36383b',snow);
    const pitch=(top-4.13)/2.53;
    for(const s of [-1,1])casement(f,m+s*w*.249,4.38,1.832,pitch-.454,.117,s>0?0:2,'#624033',4);
    const y=4.13+pitch;
    for(let i=0;i<3;i++)casement(f,[.18,.642,.853][i]*w,y+.079,1.031,pitch-.274,.115,i,'#887975',1);
    box(m,y-.079,w-.18,.169,.79,.862,'#8d837a');
    for(let j=0;j<4;j++){
        const x=.198+j*(w-.396)/3;
        box(x,y-.306,.18,.241,.56,.594,'#8b7a6b');
        if(j<3)f.tile(x+(w-.396)/6,y+.09,(w-.396)/3,.633,.753,rails);
    }
    for(const x of [.198,w-.198])f.tile(x,y+.09,0,.633,.084,rails,.753);
    band(y+pitch-.142,.147,.252,'#74665f');
    f.panel(m,y+pitch,w,.53*pitch,.082,'#cbc7bb');
    for(let i=0;i<4;i++)casement(f,(i+.5)*w/4,y+pitch+.054,1.043,.53*pitch-.194,.146,i,'#857163',3);
}

function shopBase(batch,f,v){
    // Keep the threshold closed behind the new display even beyond the
    // detail cutoff. Nothing is removed from the collision shell.
    const end=SHOP_FLOOR_M+f.base;
    const [x,z]=f.point(0,0),[a,b]=f.point(f.w,0);
    batch.quad([x,v.minH,z],[a,v.minH,b],[a,end,b],[x,end,z],'#fff','pp-shop');
}

function boutique(ctx,batch,edge,v,board){
    const f=edge(1,0);
    const {w,m,band,box,panel,top}=f;
    const gf=SHOP_FLOOR_M;
    shopBase(batch,f,v);
    band(-.49,gf+.49,.067,bronze);
    for(const [cx,len,slot] of [[1.591,2.157,13],[5.272,3.201,6],[7.812,1.706,15]]){
        const [X,Z]=f.point(cx,.102);
        shopPane(ctx,batch,X,f.base+.394,Z,f.yaw,len,2.512,6,slot);
        for(let j=1;j<(len>2?3:2);j++)
            panel(cx-len/2+j*len/(len>2?3:2),.365,.05,2.55,.149,wood);
        box(cx,.253,len+.123,.14,.155,.186,sill);
    }
    for(const [u,width] of [[3.163,.85],[w-1.012,1.323]]){
        casement(f,u,.113,width,2.791,.113,3,wood,1);
        box(u-width*.36,.895,.036,.653,.216,.082,'#bd9d69');
        box(u,.036,width+.06,.072,.365,.383,sill);
    }
    box(w-1.092,2.929,2.016,.88,.172,.189,bronze);
    board(hotel,f,w-1.092,3.375,1.861,.746,.186,bronze,cream,'BOUTIQUE HOTEL');
    board('n10778202974',f,4.244,3.36,2.921,.558,.24,bronze,cream);
    canopy(f,(w-2.1)/2,w-2.1,4.09,2.34,'#892c41');
    // Paired floors below the modern frame. Each of the four tall
    // openings is interrupted by a deep charcoal spandrel.
    const rise=(top-gf)/6;
    const ledge=gf+2*rise, width=w-1.885;
    band(gf,top-gf,.071,f.colour);band(gf-.125,.154,.266,snow);
    const side=edge(0,3);
    side.band(10.92,side.top-10.92,.049,f.colour);
    for(let i=0;i<4;i++){
        const u=width*(i+.5)/4;
        for(let n=0;n<2;n++)casement(f,u,gf+.533+n*rise,1.008,rise-.995,.132,i+n,iron,1);
        panel(u,gf+rise-.506,1.012,1.09,.169,'#32383e');
        panel(u,gf+.092,.9,.26,.079,'#9b928a');
        panel(u,gf+.133,.829,.179,.091,snow);
        box(u,ledge-.43,1.206,.146,.245,.248,snow);
    }
    for(let i=0;i<=4;i++){
        const u=Math.max(.128,Math.min(width-.128,i*width/4));
        box(u,gf+.504,.253,2*rise-.72,.217,.229,snow);
        for(let n=0;n<10;n++)panel(u,gf+.74+n*(2*rise-.94)/10,.247,.034,.225,inset);
    }
    box(width/2,ledge-.102,width+.06,.186,.332,.341,snow);
    // A projecting white frame reads as a recess without carving into
    // the source volume. A thinner frame steps back at the top.
    const half=w/2;
    for(let j=0;j<2;j++){
        const y=ledge+2*rise*j, depth=j?.289:.839;
        for(const s of [-1,1])box(half+s*(half-.256),y,.505,2*rise,depth,depth+.043,snow);
        box(m,y+2*rise-.32,w,.31,depth+.02,depth+.037,snow);
        for(let i=0;i<4;i++)for(let n=0;n<2;n++){
            const u=.57+(w-1.14)*(i+.5)/4;
            casement(f,u,y+.141+n*rise,.987,rise-.667,.106,i+j+n,iron,1);
            f.tile(u,y+.125+n*rise,.972,.606,.182,rails);
        }
    }
    f.tile(m-.196,ledge+.56,w-1.473,1.35,.809,[4,395,687,508]);
    box(m-.196,ledge+.44,w-1.473,.121,.851,.883,iron);
    box(m-.196,ledge+1.896,w-1.473,.044,.851,.073,iron);
}

function canopy(f,x,w,y,depth,c){
    const a=f.at(x-w/2,y,.077), b=f.at(x+w/2,y,.077);
    const l=f.at(x-w/2,y-.25,depth), r=f.at(x+w/2,y-.25,depth);
    f.quad(l,r,b,a,c);
    f.quad(a,b,r,l,c);
    f.box(x,y-.419,w,.17,depth,.045,c);
    for(const s of [-1,1])f.box(x+s*(w/2-.05),y-.28,.043,.042,depth,depth-.093,iron);
}

function balcony(f,x,y,width,c){
    f.box(x,y-.129,width,.132,.812,.827,c);
    const n=Math.ceil(width/2.7);
    for(let i=0;i<n;i++){
        const u=x+width*((i+.5)/n-.5);
        f.tile(u,y,width/n,.711,.755,rails);
        f.box(u,y-.412,.156,.283,.446,.47,c);
    }
    for(const s of [-1,1])f.tile(x+s*width/2,y,0,.711,.109,rails,.755);
}

// The narrow house immediately north-east of the hotel. The blank
// exposed return faces the single-storey shop on the Gabroveni corner.
function tenFront(edge){
    const f=edge(1,0), {w,m,band,top,box,colour}=f;
    for(const [i,j] of [[0,6],[6,5],[5,4]]){
        const g=edge(i,j);
        g.tile(g.m,2.44,g.w,g.top-2.44,.073,[708,395,850,505]);
    }
    band(3.381,top-3.381,.073,colour);
    // Keep the two mapped physical bays unobstructed. Frame them with
    // the plain lintel, separating pier and balcony brackets at no. 10.
    band(2.873,.571,.104,colour);
    f.box(2.114,2.277,3.773,.596,.104,.12,colour);
    for(const [x,width] of [[.117,.218],[4.247,.476],[w-.113,.212]])
        box(x,-.19,width,3.588,.176,.18,colour);
    band(top-.191,.193,.224,'#b5a990');
    const pitch=(top-3.69)/3;
    for(let i=0;i<3;i++){
        const u=(i+.5)*w/3;
        for(let j=0;j<3;j++){
            const y=3.69+pitch*j;
            casement(f,u,y+.19,1.42,pitch-.68,.14,i+j,'#645d54');
            box(u,y+pitch-.406,1.739,.121,.244,.245,sill);
            if(j===0)f.tile(u,y+pitch-.34,.388,.401,.196,cameo);
        }
    }
    for(let j=0;j<=3;j++){
        const u=.222+j*(w-.444)/3;
        box(u,3.79,.274,pitch*2-.24,.202,.217,'#b7aa96');
        for(const s of [-1,0,1])f.panel(u+s*.074,3.95,.034,pitch*.86,.224,bronze);
    }
    balcony(f,m,3.716,w-.14,colour);
    band(3.69+2*pitch-.05,.187,.392,'#bcb29f');
}

function restaurant(ctx,batch,edge,board) {
    const f=edge(1,0);
    const {m,w,band,colour}=f;
    band(-.45,6.773,.073,colour);
    band(6.305,.144,.246,snow);
    band(3.026,.123,.235,snow);
    parapet(edge,2,1,6.426,true);
    parapet(edge,0,4,6.426);
    for(let i=0;i<2;i++)f.tile(w*(.25+i*.5),6.133,w/2,.17,.115,[0,262,712,374]);
    // Horizontal rustication at pavement level and paired mouldings.
    for(let i=1;i<10;i++)f.panel(m,.27*i,w,.018,.083,'#b2ada4');
    for(let i=0;i<7;i++){
        const x=(i+.5)*w/7;
        casement(f,x,3.891,1.109,1.714,.136,i,'#9a7048');
        f.box(x,5.611,1.301,.104,.203,.208,snow);
        for(const s of [-1,1]){
            const u=x+s*.642;
            f.box(u,3.841,.131,1.763,.175,.182,snow);
            f.tile(u,5.484,.217,.248,.194,cameo);
        }
        f.tile(x,5.835,.291,.291,.151,cameo);
        f.box(x,3.355,1.089,.313,.093,.104,snow);
    }
    for(const [u,len,slot] of [[.104,1.098,6],[.499,1.494,13],[.789,1.543,12],[.918,.994,15]]){
        const x=w*u, [X,Z]=f.point(x,.107);
        f.box(x,.419,len+.161,1.984,.104,.112,'#735235');
        shopPane(ctx,batch,X,f.base+.492,Z,f.yaw,len,1.859,6,slot);
        f.panel(x,.484,.047,1.907,.161,wood);
    }
    for(const u of [.285,.648])casement(f,w*u,.092,1.415,2.47,.151,3,'#7d5435');
    canopy(f,m,w-.108,2.982,1.476,'#e7e2d5');
    board('n3414077420',f,m,2.61,3.335,.324,1.506,'#e7e2d5',wood);
}

function gallery(ctx,batch,edge,v,board) {
    const f=edge(1,0),{w,band,box,m,colour}=f;
    shopBase(batch,f,v);
    band(-.52,3.666,.064,colour);
    // Keep five physical panes along the mapped market frontage. Use
    // shelving, plinths and a low display instead of repeating the first
    // set of shelves in every bay. Preserve the separate central entrance.
    for(const [u,len,h,slot] of [[1.878,3.227,1.63,7],[5.163,2.288,2.06,14],
        [9.857,2.288,2.234,16],[12.08,1.1,1.63,14],[14.206,1.1,1.63,15]]){
        const [x,z]=f.point(u,.113);
        f.panel(u,.49,len+.144,h+.168,.092,wood);
        shopPane(ctx,batch,x,f.base+.555,z,f.yaw,len,h,7,slot);
        if(len>2)f.panel(u,.524,.061,h+.093,.137,wood);
        box(u,.429,len+.136,.109,.195,.215,sill);
    }
    for(const [u,len] of [[7.506,1.374],[13.157,.796]]){
        casement(f,u,.069,len,2.728,.155,3,wood,1);
        box(u-len*.342,.772,.043,.455,.237,.093,'#bf9963');
    }
    // Blank party wall above the café. The two segments meet along the
    // same boundaries as the two source parts beneath the pitched roof.
    for(const g of [edge(0,8),edge(8,7)])g.tile(g.m,3.65,g.w,g.top-3.65,.077,[870,396,1019,505]);
    parapet(edge,0,8,9.22);
    // The left corner of the gallery kinks twice in its first 1.5 m.
    for(const g of [edge(2,1),edge(3,2)])g.band(g.top-.08,9.22-g.top,.031,colour);
    parapet(edge,4,3,9.14,true);
    band(3.13,5.996,.09,colour);band(9.11,.153,.257,cream);
    band(5.946,.112,.183,sill);
    for(let i=0;i<3;i++)f.tile(w*(i+.5)/3,8.948,w/3,.154,.185,[0,262,712,374]);
    for(let i=0;i<6;i++){
        const x=[.116,.276,.399,.592,.717,.86][i]*w;
        casement(f,x,3.75,1.162,1.625,.136,i,wood);
        f.tile(x,5.34,1.157,.503,.155,[520,5,768,129]);
        box(x,5.781,.22,.168,.187,.191,sill);
        casement(f,x,6.421,1.094,1.877,.134,i+1,wood);
        box(x,8.33,1.558,.11,.237,.249,cream);
        if(!i || i===5){
            for(const s of [-1,1]){
                const a=f.at(x,8.783,.177),b=f.at(x+s*.786,8.437,.177);
                const c=f.at(x+s*.786,8.551,.177),d=f.at(x,8.921,.177);
                if(s>0)f.quad(a,b,c,d,cream);else f.quad(d,c,b,a,cream);
            }
        }
    }
    for(const u of [.045,.19,.207,.34,.468,.524,.656,.784,.804,.928]){
        box(u*w,6.289,.127,2.24,.162,.17,cream);
        box(u*w,8.468,.229,.12,.202,.208,sill);
    }
    for(const u of [.399,.592]){
        const x=u*w;
        for(let i=0;i<8;i++){
            const arch=(j,r)=>f.at(x-r*Math.cos(Math.PI*j/8),8.406+(r-.408)*Math.sin(Math.PI*j/8),.228);
            f.quad(arch(i,.763),arch(i+1,.763),arch(i+1,.873),arch(i,.873),cream);
        }
    }
    balcony(f,m,6.164,4.692,sill);
    box(m,3.198,8.9,.166,.706,.729,sill);
    box(m,3.865,8.82,.073,.704,.673,cream);
    for(let j=0;j<5;j++){
        const x=m+(j-2)*1.738;
        f.tile(x,3.339,1.736,.55,.66,rails);
        box(x-.837,3.335,.115,.534,.703,.303,cream);
    }
    box(m+4.31,3.335,.115,.534,.703,.303,cream);
    canopy(f,w*.771,w*.427,3.113,1.439,'#384357');
    canopy(f,w*.247,w*.401,2.85,1.106,'#674d3f');
    board('n9999044807',f,w*.247,2.998,4.714,.426,.211,bronze,'#f7dd9a');
}

export function prepareCovaci(ctx){
    const fitted=new Set(), entries=[], openings=[];
    for(const b of ctx.data.buildings){
        const site=sites[b.id];
        if(!site || ctx.data.id!=='buc-old-town' || ctx.skipBuildings.has(b.id) || ctx.retiredSourceIds?.has(b.id) ||
            b.k!=='yes' || b.part || !!b.hasParts!==(b.id===anton) || b.holes?.length || b.h!=null || b.lv!=null ||
            b.minH!=null || b.minLv!=null || b.c || b.mat || b.roofH!=null || b.roofTags || b.roof ||
            b.estimatedHeight!==site.height || b.reviewedFloors!==site.floors || b.estimatedRoof!=='hipped' ||
            b.poly?.length!==site.ring.length ||
            !site.ring.every(([x,z],i)=>b.poly[i][0]===x&&b.poly[i][1]===z))continue;
        const colour=spotWallColour(b);
        if(!colour)continue;
        // The four fully replaced ground floors correspond to specific
        // OSM tenants. Fall back to standard glazing if a tenant moves.
        const tenant=b.id===cafe?'n6164079125':b.id===lacrimi?'n3414077420':
            b.id===hotel?'n10778202974':b.id===anton?'n9999044807':null;
        if(tenant && !ctx.data.pois?.some(p=>p.id===tenant && inPoly(p.x,p.z,b.poly)))continue;
        if(b.id===hotel || b.id===anton)openings.push({source:b.id,a:b.poly[0],b:b.poly[1],foundation:true,
            relative:true,y1:SHOP_FLOOR_M});
        entries.push({b,colour,tenant});
        fitted.add(b.id);
    }
    return {fitted,openings,finish(signs){
        if(!entries.length)return;
        const batch=new GeoBatch(), fronts=[];
        const solids=ctx.extras.buildings.geometryCache.volumes;
        for(const {b,colour,tenant} of entries){
            const v=solids.find(v=>v.source===b.id);
            if(!v || v.residual || Math.abs(v.roofTop-v.datum-b.estimatedHeight)>.001)continue;
            const edge=(i,j)=>facade(batch,b.poly[i],b.poly[j],v,colour);
            function board(id,f,u,y,w,h,d,bg,fg,sub){
                const [x,z]=f.point(u,d);
                let s=signs.find(s=>s.source===id);
                if(id===hotel && !s){
                    const tagged=ctx.data.buildings.find(v=>v.id===ten && v.tourism==='hotel' && v.addr==='12-14 Strada Șepcari');
                    if(!tagged?.name)return;
                    s={source:ten,text:tagged.name.replace(/ Hotel$/,'').toUpperCase()};signs.push(s);
                }
                if(!s)return;
                const p=ctx.data.pois?.find(p=>p.id===id);
                if(id!==hotel && (!p || !inPoly(p.x,p.z,b.poly)))return;
                Object.assign(s,{x,y:f.base+y,z,w,h,yaw:f.yaw,bg,fg,sub,border:false});
            }
            // Avoid a second display in the subsequent mixed-use pass.
            if(tenant)(ctx.extras.fittedShopIds ||= new Set()).add(tenant);
            if(b.id===cafe)coffee(ctx,batch,edge,board);
            else if(b.id===market)grocery(edge,board);
            else if(b.id===ten)tenFront(edge);
            else if(b.id===anton)gallery(ctx,batch,edge,v,board);
            else if(b.id===lacrimi)restaurant(ctx,batch,edge,board);
            else boutique(ctx,batch,edge,v,board);
            fronts.push(b.id);
        }
        if(!fronts.length)return;
        const group=batch.build('covaci-corner',{castShadow:false,matOverrides:{
            detail:makeDetails(),'pp-shop':shopPaneMaterial()}});
        group.userData.noFloor=true;
        group.userData.fronts=fronts;
        ctx.add(group);
        const eye=new Vector3(), centre=group.children[0].geometry.boundingSphere.center;
        const trim=group.children.filter(m=>m.material!==shopPaneMaterial());
        ctx.onUpdate((dt,s)=>{
            s.camera.getWorldPosition(eye);
            const near=eye.distanceToSquared(centre)<195*195;
            for(const m of trim)m.visible=near;
        });
    }};
}
