// The street elevations are keyed to the surveyed footprint and height.
// See research/arcul-offices.md for photo angles and estimated dimensions.
import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { streetWall } from '../street-wall.js';

const avenue=[[375.3,9.8],[375.2,27.8],[407.8,27.6],[407.8,25.7],[427,25.5],[426.3,7.6],
    [416.3,7.8],[416.2,4.8],[388.4,4.9],[388.4,7.6],[378.5,7.4],[378.6,9.8]];
const sontu=[[308.4,48.2],[309,69.7],[334.2,68.9],[333.7,47.9]];
const white='#e0e1de', seam='#b1babf', zinc='#9fa8ab', black='#222429', bronze='#62433b';
const glass=['#59666c','#5a6c7c','#77848c','#465458','#708089','#455362','#646f7b'];

export function addArcOffices(ctx){
    if(ctx.data.id!=='arcul-de-triumf')return;
    const batch=new GeoBatch();
    for(const [id,pin,h,poly,draw] of [
        ['w729229990',8483,23,avenue,parkAvenue],
        ['w533579296',8307,18,sontu,sontuSix]
    ]){
        const b=ctx.data.buildings.find(v=>v.id===id);
        if(!b || ctx.skipBuildings.has(id) || b.inventoryPin!==pin || b.estimatedHeight!==h ||
            b.reviewedFloors!==6 || b.estimatedRoof!=='flat' || b.part || b.hasParts ||
            b.h!=null || b.lv!=null || b.shop || b.amenity || b.poly.length!==poly.length ||
            !b.poly.every(([x,z],i)=>x===poly[i][0] && z===poly[i][1]))continue;
        const {datum,bottom,profile}=sourceRecord(b,0,ctx.ground);
        const wall=(i,colour)=>{
            const a=b.poly[i], p=b.poly[(i+1)%b.poly.length];
            const grade=ctx.ground.heightAt((a[0]+p[0])/2,(a[1]+p[1])/2);
            const f=streetWall(batch,a,p,grade,true);
            f.top=profile.eavesM+datum-grade;
            const base=Math.min(-.25,bottom-grade);
            f.box(f.span/2,base,f.span,f.top-base,.065,.082,colour);
            return f;
        };
        draw(wall,ctx.ground);
    }
    if(batch.tris)ctx.add(batch.build('arc-offices',{castShadow:false}));
}

function pane(f,x,y,w,h,d,index,frame=black){
    f.panel(x,y,w,h,d,frame);
    const lo=glass[index%7], hi=glass[(index+2)%7];
    f.panel(x,y+.068,w-.14,h-.135,d+.019,(_,Y)=>Y>f.base+y+h/2?hi:lo);
}

function casement(f,x,y,w,h,seed,flip=false){
    pane(f,x,y,w,h,.114,seed);
    const stile=x+(flip?1:-1)*w*.234;
    f.panel(stile,y,.054,h,.149,black);
    f.panel(stile+(flip?1:-1)*w*.136,y+h*.56,w*.266,.05,.159,black);
    f.box(x,y-.058,w+.085,.071,.191,.204,zinc);
}

// The side streets have white panels and five axes. The top floor sets back
// on the west, so the west windows finish below a dark terrace and coping.
function side(f,east,ground){
    const w=f.span, top=f.top, dy=top/6, c=w/2;
    const centres=east?[.142,.308,.448,.588,.784]:[.19,.347,.49,.633,.834];
    for(let j=0;j<(east?6:5);j++){
        const y=j*dy;
        if(j)f.panel(c,y,w,.037,.081,seam);
        for(let i=0;i<centres.length;i++){
            if((east && !j && i<4) || (!east && j<2 && i===4))continue;
            const wide=(i===0 || i===4) && j>1;
            const x=w*centres[i];
            const hi=dy*(j ? .586 : .73);
            casement(f,x,y+dy*(j ? .19 : .115),w*(wide ? .133 : .073),hi,i+j*3,i===0);
            if(j)f.panel(x-w*.058,y,.02,dy,.085,'#cdd1d3');
        }
    }
    if(east){
        pave(f,ground,0,w*.82,4.25);
        f.box(w*.913,dy*2,w*.171,top-2*dy,.342,.363,white);
        for(let j=0;j<6;j++)f.panel(w*.913,dy*(2.27+.66*j),w*.158,.055,.375,zinc);
        // Vehicle ramp and warm recessed lobby behind separate overhangs.
        f.panel(w*.331,0,w*.662,dy,.188,black);
        f.panel(w*.154,0,w*.308,dy*.85,.215,'#15171c');
        for(let i=0;i<14;i++)f.panel(w*.154,.08+i*.214,w*.298,.185,.232,'#22232a');
        for(let i=0;i<4;i++)f.panel(w*(.39+i*.068),.13,w*.062,dy*.79,.235,i%2?'#574b36':'#383c38');
        for(let j=0;j<5;j++)for(const x of [.371,.625])f.panel(w*x,.69+j*.46,.63,.036,.265,'#ffda89');
        for(const s of [-1,1])f.box(w*.492+s*.122,.92,.04,.7,.344,.113,zinc);
        f.box(w*.327,-.15,.79,dy+.15,1.12,1.14,'#323234');
        f.box(w*.167,dy-.46,w*.334,.46,1.26,1.278,white);
        f.box(w*.505,dy-.27,w*.344,.79,1.54,1.56,black);
        lettering(f,w*.505,dy-.189,1.56);
    }else{
        pave(f,ground,w-5,w,2.73);
        f.box(c,5*dy,w,dy,.19,.21,'#46484d');
        for(let i=0;i<10;i++)pane(f,w*(.077+.094*i),5*dy+.15,w*.094,dy-.34,.234,i);
        f.box(c,dy*5-.134,w,.167,.49,.52,'#727b7e');
        f.box(c,top-.225,w,.225,.43,.45,white);
        const x=w*.873;
        f.panel(x,0,3.88,dy*2,.193,'#101417');
        for(let i=-1;i<=1;i++)pane(f,x+i*1.14,.13,1.128,dy-.4,.236,6+i);
        for(const s of [-1,1])f.box(x+s*1.92,-.12,.37,dy*2+.185,1.58,1.62,black);
        f.box(x,2*dy-.31,4.21,.38,1.58,1.61,black);
        f.panel(x,2*dy-.233,3.12,.165,1.601,white);
        f.box(x,-.1,4.39,.224,1.79,1.806,'#535452');
    }
}

// Simple strokes on the canopy keep the sign in the opaque building batch.
function lettering(f,x,y,d){
    // Each pair is a point on a 4 by 5 grid. 7 marks the descender.
    const font={p:['0703434000'],a:['0343400003','4144'],r:['000343'],k:['0005','0143','1240'],
        v:['032043'],e:['024243030040'],n:['00034340'],u:['03004043']};
    const text='parkavenue', step=.09;
    for(let i=0;i<text.length;i++)for(const line of font[text[i]]){
        const pt=j=>[(i-5)*.54+x+Number(line[j])*step,y+(line[j+1]==='7'?-2:Number(line[j+1]))*step];
        for(let j=2;j<line.length;j+=2){
            const [a,b]=pt(j-2),[c,e]=pt(j);
            const len=Math.hypot(c-a,e-b);
            if(!len)continue;
            const dx=(b-e)*.017/len, dy=(c-a)*.017/len;
            const at=(u,v)=>{const [X,Z]=f.point(u,d);return [X,f.base+v,Z];};
            f.quad(at(a-dx,b-dy),at(c-dx,e-dy),at(c+dx,e+dy),at(a+dx,b+dy),white);
        }
    }
}

// Paving immediately at each threshold. Sample the local slope separately
// per slab without extending the road or changing the ground collider.
function pave(f,ground,left,right,depth){
    const point=(x,d)=>{
        const [X,Z]=f.point(x,d);
        return [X,ground.heightAt(X,Z)+.036,Z];
    };
    const n=Math.ceil((right-left)/1.4), m=Math.ceil(depth/1.1);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
        const x=left+i*(right-left)/n, end=left+(i+1)*(right-left)/n;
        const a=j*depth/m, b=(j+1)*depth/m;
        f.quad(point(x,a),point(x,b),point(end,b),point(end,a),
            ['#9a9790','#9d9993','#a09b96'][(i*7+j*5+i*j)%3]);
    }
}

function parkAvenue(wall,ground){
    side(wall(0,white),false,ground);
    side(wall(4,white),true,ground);
    const front=wall(7,'#353941'), w=front.span, dy=front.top/6;
    // The white surround and slatted sun screen are confined to the boulevard.
    for(let j=0;j<6;j++){
        for(let i=0;i<18;i++)pane(front,w*(i+.5)/18,j*dy+.27,w/18,dy-.91,.11,2*i+j);
        front.box(w/2,j*dy-.036,w,.34,.34,.36,'#22242a');
    }
    front.box(w/2,front.top-.46,w,.46,1.06,1.077,white);
    front.box(.295,0,.59,front.top,1.05,1.071,white);
    for(let i=0;i<19;i++)front.box(w-7+i*.364,front.top-dy-.31,.102,dy-.15,.78,.793,white);
    for(const i of [6,8,10,11])wall(i,i===6 || i===11?white:black);
    for(const i of [5,9]){
        const f=wall(i,i===5?white:'#34353b');
        for(let j=0;j<6;j++)for(let k=0;k<3;k++){
            const x=f.span*(.18+k*.32);
            casement(f,x,j*dy+.62,i===5?1.41:2.23,dy*.61,j+k,k===0);
        }
        if(i===5){
            f.box(f.span*.36,2*dy-.29,f.span*.72,dy,.58,.61,'#272931');
            pane(f,f.span*.35,2*dy+.15,f.span*.63,dy-.86,.613,4);
        }
    }
}

function sontuSix(wall,ground){
    const f=wall(0,'#724339'), w=f.span, plinth=4.52, storey=(f.top-plinth)/4.35;
    // The linked parcel also includes the narrower pale section on the right.
    // Keep its balcony stack distinct from the red-brown stair core.
    const width=w*.586, col=width/5, cap=plinth+storey*3;
    pave(f,ground,0,width+1.85,4.85);
    f.box(width*.5,cap,width,f.top-cap,.099,.127,'#785043');
    for(let i=0;i<5;i++)pane(f,width*(.18+i*.137),cap+.43,width*.137,1.73,.14,3+i,bronze);
    f.box(width*.48,cap+.26,width*.74,.256,.745,.757,'#795146');
    for(let i=0;i<24;i++)f.box(width*(.14+i*.03),cap+.512,.344,.12+(i%3)*.035,.667,.24,
        ['#85594a','#b6795c','#697052','#867342'][i%4]);
    f.box(width*.5,f.top-.51,width,.51,.205,.227,white);
    f.box(width*.5,plinth,width,cap-plinth,.49,.514,seam);
    for(let j=0;j<3;j++){
        const y=plinth+storey*j;
        for(let k=0;k<5;k++){
            for(let r=0;r<2;r++)f.box(col*(k+.5),y+r*storey*.26,col-.03,storey*.26-.033,.57,.59,'#c3c5c4');
            if(!k){f.box(col*.5,y+.52*storey,col-.03,.48*storey-.034,.57,.59,'#b9bdbc');continue;}
            for(let i=0;i<2;i++)pane(f,col*(k+(i+.5)*.5),y+storey*.52,col*.5,storey*.48,.514,i+j+k,bronze);
        }
    }
    f.box(width*.5,cap,width,.242,.69,.713,zinc);
    f.panel(width*.5,0,width,plinth,.112,black);
    for(const x of [col/2,col*2.62,width-.53])f.box(x,-.18,x<col?col:1,plinth+.18,.558,.58,'#bbbdbb');
    for(let i=0;i<9;i++)f.panel(col*1.55,i*.284,col*1.08,.262,.154,'#898b89');
    for(let i=0;i<2;i++)pane(f,col*(3.29+i*.557),1.57,col*.557,2.74,.152,3+i);
    const landing=width*.66, edge=landing+1.23;
    f.box(landing,-.15,2.46,1.79,1.71,1.732,bronze);
    for(let i=0;i<9;i++){
        const x=edge+.175+i*.35, h=1.64*(9-i)/10;
        f.box(x,-.139,.35,h+.139,1.71,1.731,bronze);
        f.box(x,h-.05,.357,.052,1.741,1.755,zinc);
    }
    for(let i=0;i<3;i++){
        const y=1.83+i*.353;
        f.box(landing,y,2.47,.048,1.701,.05,zinc);
        const at=(x,h)=>{const [X,Z]=f.point(x,1.701);return [X,f.base+h,Z];};
        f.quad(at(edge,y),at(edge+3.15,y-1.55),at(edge+3.15,y-1.498),at(edge,y+.052),zinc);
    }
    for(const [x,h] of [[edge-2.45,1.64],[edge,1.64],[edge+3.14,.088]])f.box(x,h,.067,.94,1.709,.069,zinc);
    const right=w-width;
    f.box(width+right*.68,-.2,right*.64,f.top-.62,.145,.162,'#e2dfd5');
    for(let i=0;i<4;i++){
        const y=1+i*storey;
        pane(f,width+right*.22,y,2.25,2.46,.173,1+i);
        pane(f,width+right*.7,y,2.87,2.12,.194,3+i);
        f.box(width+right*.22,y-.12,3.44,.168,.844,.86,'#d4d4cf');
        for(let j=0;j<4;j++)f.box(width+right*.22,y+.22+j*.2,3.41,.037,.825,.04,zinc);
        for(const s of [-1,1])f.box(width+right*.22+1.66*s,y,.045,.84,.837,.05,zinc);
    }
}
