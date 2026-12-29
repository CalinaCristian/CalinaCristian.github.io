// Pompiliu Eliade 4. See research/eliade.md for the two dated sets of views.
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, rng } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const id='w170814775', dark='#332e2e', chalk='#e1d8c9', iron='#564740', zinc='#afa798';

// Fine grain with runoff below the top flashing. Use a small linear
// multiplier on pigmented render so the shadow reads even from below.
function plaster() {
    const r=rng(170814775), data=new Uint8Array(256*64*4);
    let stain=0;
    for(let x=0;x<256;x++){
        stain=stain*.78+(r()<.095?r.range(.15,.62):0);
        for(let y=0;y<64;y++){
            const t=y/63, run=stain*t*t+.11*Math.pow(1-t,7);
            const grey=Math.max(70,Math.min(255,r.range(200,272)-210*run));
            data.set([grey,grey,grey,255],(y*256+x)*4);
        }
    }
    const map=new DataTexture(data,256,64);
    map.generateMipmaps=true;
    map.minFilter=LinearMipmapLinearFilter;
    map.magFilter=LinearFilter;
    map.needsUpdate=true;
    return new MeshStandardMaterial({map,vertexColors:true,roughness:.94});
}

function sash(f,x,y,w,h,d,panes,frame,lit=false) {
    f.panel(x,y,w,h,d,frame);
    const pitch=(w-.075)/panes;
    for(let i=0;i<panes;i++){
        const tint=i%3===1?'#4e5153':'#424a53';
        f.panel(x+pitch*(i-(panes-1)/2),y+.05,pitch-.042,h-.096,d+.016,
            (_,Y)=>Y>f.base+y+h/2?'#8996a0':tint,lit?'rooms':'paint');
    }
    f.panel(x,y+h*.705,w,.04,d+.033,frame);
}

function condenser(f,x,y,d){
    f.box(x,y,.68,.46,d,.32,'#d8ceba');
    f.panel(x-.06,y+.047,.42,.368,d+.013,'#504e4d');
    for(let i=0;i<6;i++)f.panel(x-.06,y+.082+.055*i,.42,.015,d+.021,zinc);
    for(const s of [-1,1])f.box(x+s*.22,y-.048,.04,.05,d-.01,.39,iron);
}

function lobby(f,c,h){
    f.box(c,-.32,f.span,h+.32,.116,.16,'#635951');
    f.box(c,-.28,f.span,.91,.148,.18,'#504b46');
    const x=c-1.96;
    f.box(x,.015,3.53,h-.045,.203,.15,zinc);
    sash(f,x,.05,3.13,h-.19,.226,3,dark);
    for(const t of [.36,1.34,2.03])f.box(x,t,3.14,.059,.288,.049,dark);
    f.box(x+.509,.84,.049,.46,.336,.097,zinc);
    f.box(x+.418,1.21,.24,.043,.371,.067,zinc);
    f.box(c-.046,1.665,.127,.185,.205,.108,iron);
    f.panel(c-.046,1.681,.094,.084,.218,zinc);
    f.box(x,0,3.53,.088,.378,.43,'#867d72');
    for(const offset of [-5.91,1.92,5.91]){
        const u=c+offset;
        sash(f,u,1.53,3.05,h-1.76,.159,3,iron);
        if(offset>0){
            const lo=offset>2?1.96:1.72;
            f.panel(u,lo,2.95,h-lo-.28,.221,'#423e3a');
            for(let y=lo;y<h-.31;y+=.098)f.panel(u,y,2.95,.013,.234,'#655c56');
        }else{
            for(let i=-9;i<=9;i++)f.panel(u+i*.157,1.53,.027,h-1.76,.215,dark);
        }
        f.box(u,1.45,3.21,.08,.32,.23,zinc);
    }
    // Grilled basement light, plaque and utility box at the north end.
    sash(f,1.01,h-.676,1.24,.486,.181,5,iron);
    f.box(1.01,h-.746,1.38,.085,.273,.191,zinc);
    f.box(.616,h-1.148,.392,.296,.211,.082,'#264741');
    for(const t of [.064,.178])f.panel(.616,h-1.148+t,.249,.024,.228,chalk);
    f.box(.717,.551,.76,.664,.303,.201,'#ad9872');
    f.panel(.717,.596,.68,.538,.321,zinc);
    condenser(f,c+.016,h-.628,.473);
    f.box(c,h-.10,f.span,.097,.29,.35,iron);
}

function bay(f,x,y,w,h,row,right,render){
    const lip=h*.301, base=y+lip, gap=h-lip-.117;
    // The lowest floor has two runs of fine steel lattice. The floor
    // above it has a frameless enclosure on the right. Set the original
    // wall back behind both halves of the open loggias.
    f.box(x,y,w,.113,1.026,1.04,'#aaa195');
    f.box(x,y+.113,w,lip-.113,1.01,.156,render);
    f.panel(x,y+.106,w-.012,lip-.12,1.022,render,'plaster');
    f.box(x,base-.033,w,.044,1.066,.182,iron);
    if(row===0){
        sash(f,x,base,w,gap,1.006,14,right?'#c1bab0':'#64473e');
        f.panel(x,base+gap*.516,w,.035,1.051,right?zinc:iron);
        return;
    }
    if(right && (row===2 || row===3)){
        sash(f,x,base,w,gap,.99,8,row===2?'#643c31':chalk,row===3);
        return;
    }
    f.panel(x,base,w,gap,.122,'#c5bba9');
    for(const s of [-1,1]){
        const u=x+s*w*.226;
        sash(f,u,base+.025,w*.306,gap*.78,.142,3,iron,row===2 && s<0);
        if(row===1 && !right)f.panel(u,base+.38,w*.30,gap*.78-.355,.183,'#433731');
    }
    if(row===1 && right){
        // Slightly reflective sliding screens. The back windows remain visible.
        for(let i=0;i<10;i++){
            const u=x+w*(i/10-.5);
            f.panel(u+w*.05,base,w*.1-.018,gap,.988,'#b2c5d2','glass');
            f.panel(u+.004,base,.022,gap,1.009,zinc);
        }
    }else if(row===2){
        f.box(x,base+.271,w,.038,1.015,.046,iron);
        for(let i=0;i<32;i++)f.panel(x+w*((i+.5)/32-.5),base,.02,.278,1.004,iron);
        for(const t of [-2.61,-2.07,-1.43,1.6,2.31]){
            f.box(x+t,base-.08,.46,.2,.937,.22,'#885139');
            f.box(x+t,base+.12,.58,.161,.945,.25,'#4c5533');
        }
    }else if(row===3){
        sash(f,x+w*.25,base,w*.5,gap,.977,3,iron);
    }
}

export function addEliade(ctx){
    if(ctx.data.id!=='cismigiu' || ctx.skipBuildings.has(id))return;
    const b=ctx.data.buildings.find(v=>v.id===id);
    if(!b || b.inventoryPin!==10777 || b.estimatedHeight!==21 || b.reviewedFloors!==7 ||
        b.estimatedRoof!=='hipped' || b.k!=='yes' || b.part || b.hasParts || b.h!=null ||
        b.lv!=null || b.minH!=null || b.minLv!=null || b.c || b.mat || b.roofH!=null || b.roof ||
        b.roofTags || b.shop || b.amenity || b.poly.length!==9)return;
    const [a,p]=b.poly, end=b.poly[8];
    if(a[0]!==-230.2 || a[1]!==201.7 || p[0]!==-238 || p[1]!==220.3 ||
        end[0]!==-219 || end[1]!==206.5)return;
    const {datum,bottom,profile}=sourceRecord(b,0,ctx.ground);
    const grade=ctx.ground.heightAt((a[0]+p[0])/2,(a[1]+p[1])/2);
    const top=datum+profile.eavesM-grade, batch=new GeoBatch();
    const f=streetWall(batch,a,p,grade,true), c=f.span/2, side=streetWall(batch,end,a,grade,true);
    const render=spotWallColour(b), edge=1.93, lobbyH=3.27, pitch=(top-lobbyH)/6;
    const w=c-edge-.081;
    // The ARCEN north view shows an uninterrupted party wall.
    side.box(side.span/2,bottom-grade,side.span,top+grade-bottom,.065,.091,'#9e9689');
    side.panel(side.span/2,bottom-grade,side.span,top+grade-bottom,.081,'#a2998d','plaster');
    f.box(c,bottom-grade,f.span,top+grade-bottom,.075,.103,'#736d67');
    lobby(f,c,lobbyH);
    for(const s of [-1,1]){
        const pier=c+s*(c-edge*.5);
        f.panel(pier,lobbyH,edge,top-lobbyH,.096,'#78746d','plaster');
        for(let i=0;i<6;i++){
            const y=lobbyH+i*pitch;
            f.panel(pier,y+.627,1.17,.48,.155,'#373535');
            f.panel(pier,y+.66,1.07,.404,.171,'#212933');
            f.box(pier,y+.55,1.37,.086,.353,.306,zinc);
            const x=c+s*(w/2+.081);
            if(i<5)bay(f,x,y,w,pitch,i,s>0,render);
            else {
                // Top storey pulled back behind a continuous sunshade.
                f.box(x,y,w,.588,1.022,1.034,render);
                f.panel(x,y,w,.584,1.038,render,'plaster');
                f.box(x,y+.561,w,.05,1.073,.235,zinc);
                if(s>0)sash(f,x,y+.606,w,pitch-.761,.916,10,iron);
                else sash(f,x+w*.193,y+.606,w*.614,pitch-.761,.926,5,chalk);
            }
        }
        f.box(c+s*(w+.085),lobbyH,.101,pitch*6-.178,1.028,1.036,render);
        f.box(c+s*(w+.095),lobbyH,.052,pitch*6-.178,1.102,.089,zinc);
    }
    f.box(c,lobbyH,.159,pitch*6-.178,1.046,1.06,render);
    f.box(c,lobbyH,.068,pitch*6-.178,1.12,.091,zinc);
    f.box(c,top-.128,f.span,.126,.41,.47,zinc);
    f.box(c,top-.163,2*w+.44,.152,1.242,1.255,'#84796c');
    for(let i=-23;i<=23;i++)f.box(c+i*w/23,top-.207,.047,.046,1.282,1.15,iron);
    f.box(c-.889,lobbyH+.44,1.77,.034,1.072,.048,zinc);
    condenser(f,c-1.82,lobbyH+.308,1.346);
    condenser(f,c-.423,lobbyH+pitch*2+1.64,.434);
    condenser(f,c-4.48,lobbyH+pitch*3+.83,.434);
    for(const t of [1.31,7.04])condenser(f,c+t,lobbyH+pitch*3+.45,1.345);
    condenser(f,c+8.62,lobbyH+pitch*2+.52,.492);
    const glass=new MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.32,depthWrite:false});
    const rooms=new MeshStandardMaterial({vertexColors:true,emissive:'#ffd0a0',emissiveIntensity:0});
    rooms.userData.dayGlow=0;
    rooms.userData.nightGlow=.41;
    const group=batch.build('eliade',{castShadow:false,matOverrides:{plaster:plaster(),rooms,glass}});
    group.userData.sourceId=id;
    ctx.add(group);
}
