// The hotel opposite the Needle. Existing OSM wall edges run left to right
// as seen from each pavement. References and limits in research/seattle-hyatt.md.
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';
import { GeoBatch, canvas, canvasTexture, inPoly } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { shopPane, shopPaneMaterial } from '../shop-pane.js';
import { spotWallColour } from '../wall-review.js';

const ID='w359861671';
const outline=[[114.4,8.6],[79.7,47.6],[79.6,74.9],[114.2,75.1]];
const bronze='#2a2829', dark='#282833', copper='#c27c4d', cream='#decdb3', silver='#bbbdb9';
const glass=['#344758','#516c7d','#3c5462','#456379','#627d8a','#58727e','#2b4458'];
const slate=['#3d393b','#635a55','#45413f','#524e4a','#494242','#504942','#383633'];
const SILL=3.94, PITCH=3.17;

// Positions in metres, measured along each OSM edge. Negative entries are
// narrow single lights. Retain the blank panel between groups on Broad.
const BROAD=[-1.5,4.47,7.78,-13.5,16.32,-19.98,22.94,26.92,-29.97,-33.44,36.21,39.75,-42.56,46,49.7];
const FIFTH=[-1.95,5.4,-10.92,14.19,17.42,-20.48,24.1,-27.22,30.71,-34.06,37.9,-41.03,-44.31,47.61,-52.66,55.53,59,-62.38,65.1];
const JOHN=[-1.73,-4.2,7.94,11.61,-16.24,19.27,-25.44,28.50,31.47,-33.81];
const WEST=[-2.25,5.64,8.74,-12.5,16.3,-19.76,23.27];

// Use the native corrugated backing for this one hotel. This keeps every
// source wall, roof and collider, and suppresses the generic building=yes
// ground-floor shop texture and its automatic retail display on each bay.
export function hyattSource(data) {
    if (data.id !== 'seattle-center') return;
    const b=data.buildings.find(b=>b.id===ID);
    if (b?.k!=='yes' || b.tourism!=='hotel' || b.lv!==7 || b.h!==24.1 ||
        b.part || b.hasParts || b.minH || b.minLv || b.shop || b.amenity ||
        b.roof || b.roofTags || b.holes?.length || b.addr!=='201 5th Avenue North' ||
        JSON.stringify(b.poly)!==JSON.stringify(outline)) return;
    if (data.pois.some(p=>(p.shop || p.amenity || p.craft) && inPoly(p.x,p.z,b.poly))) return;
    return b;
}

function upper(f, columns, start, end, colour, ridges, bands) {
    const w=end-start, center=(start+end)/2;
    f.box(center,3.29,w,20.81,.152,.123,colour);
    if (ridges) {
        for (let i=1; i<=78; i++) {
            const y=3.29+i*.264;
            f.panel(center,y,w,.013,.167,'#713942');
            f.panel(center,y+.013,w,.014,.167,'#a95b5e');
        }
    } else {
        for (let i=1; i<w/.84; i++) f.panel(start+i*.84,3.3,.019,20.79,.169,'#827368');
    }
    for (let j=1; j<=6; j++) {
        const y=SILL+j*PITCH-.81;
        f.panel(center,y,w,.061,.185,'#4d4144');
        if (bands.includes(j)) f.box(center,y+.04,w,.424,.224,.104,cream);
    }
    f.box(center,24.008,w,.092,.23,.164,'#544d48');
    for (const [index,c] of columns.entries()) {
        const x=Math.abs(c), double=c>0, width=double?2.14:1.423;
        if (x<start || x>=end) continue;
        for (let row=0; row<6; row++) {
            const y=SILL+PITCH*row, n=(row*13+index*5+Math.floor(x*4))%29;
            // Black reveals, unequal mullions, partly lowered blinds.
            f.box(x,y,width,1.991,.217,.09,bronze);
            const key=n%4===0?'hyatt-lit':'paint';
            f.panel(x,y+.085,width-.13,1.775,.242,glass[n%7],key);
            f.panel(x,y+.746,width-.125,.043,.288,bronze);
            if (double) f.panel(x+(index%2 ? .39 : -.39),y+.08,.045,1.793,.297,bronze);
            if (n%6===2) f.panel(x,y+1.346,width-.134,.514,.266,'#948d80');
        }
    }
}

function at(f,x,h,d) {
    const [X,Z]=f.point(x,d);
    return [X,f.base+h,Z];
}

function lettering(batch) {
    // All four signs share one transparent glyph atlas. Only letters use a
    // texture. The iron, stone, room fittings and glazing are separate meshes.
    const sheet=canvas(1024,384), pen=sheet.getContext('2d');
    pen.fillStyle='#f0eeeb';
    pen.textBaseline='middle';
    pen.font='600 120px Arial, sans-serif';
    pen.fillText('H Y A T T',4,68,612);
    pen.font='bold 124px Arial, sans-serif';
    pen.fillText('h o u s e',4,181,597);
    pen.font='500 117px Arial, sans-serif';
    pen.fillText('201',4,319);
    const map=canvasTexture(sheet);
    const mat=new MeshStandardMaterial({ map, alphaTest:.42, roughness:.48, emissive:0xffffff, emissiveMap:map });
    mat.userData.dayGlow=.26;
    mat.userData.nightGlow=1.08;
    function word(f,x,y,d,w,h,row) {
        const left=x-w/2, right=x+w/2, a=1-(row+1)/3, b=1-row/3, u=row===2?.208:.587;
        batch.quad(at(f,left,y,d),at(f,right,y,d),at(f,right,y+h,d),at(f,left,y+h,d),'#ffffff',
            'hyatt-text',[0,a,u,a,u,b,0,b]);
    }
    function sign(f,x,y,d,h,stack) {
        const left=x-(stack?1.55:4.01)*h;
        for (const s of [-1,1]) f.box(left+s*.325*h,y,.255*h,.77*h,d,.07,'#2599c7');
        f.box(left,y+.311*h,.449*h,.205*h,d+.005,.07,'#2599c7');
        f.box(left+.325*h,y+.84*h,.255*h,.149*h,d,.07,'#2599c7');
        if (stack) {
            word(f,x+.7*h,y+.5*h,d,2.23*h,.51*h,0);
            word(f,x+.7*h,y,d,2.23*h,.49*h,1);
        } else {
            word(f,x-1.355*h,y,d,4.12*h,h,0);
            word(f,x+2.732*h,y,d,3.85*h,h,1);
        }
    }
    return {sign,word,mat};
}

// The high corner of the wedge is nearly 2 m above the low corner.
function groundFloor(ctx,f,from,to,plans) {
    const width=to-from, x=(from+to)/2, [X,Z]=f.point(x,.127);
    const sill=Math.max(-.69,ctx.ground.heightAt(X,Z)-f.base+.76);
    const floor=sill-.76;
    const top=2.935;
    f.box(x,sill-.12,width,.126,.252,.156,bronze);
    f.box(x,floor-.14,width,.21,.184,.107,'#343134');
    for(let i=1; i<width; i+=1.1) f.panel(from+i,floor+.071,.019,.565,.108,bronze);
    f.box(x,top,width,.152,.244,.139,bronze);
    const unit=width/plans.length;
    for (const [i,layout] of plans.entries()) {
        const mid=from+(i+.5)*unit;
        if (layout) {
            const [a,b]=f.point(mid,.158);
            shopPane(ctx,f.batch,a,f.base+sill,b,f.yaw,unit-.1,top-sill,6,layout);
            // Do not advance any other business's display rotation.
            ctx.extras.shopBays.at(-1).fixedLayout=true;
        } else {
            f.panel(mid,sill,unit-.07,top-sill,.158,'#324348');
            f.panel(mid,top-.58,unit-.07,.58,.172,'#566367');
            f.panel(mid,sill+.031,unit-.07,.263,.171,'#2c393f');
            for (let j=0;j<3;j++)
                f.panel(from+(i+(j+.5)/3)*unit,sill+.38,unit/3-.12,top-sill-1.02,.168,
                    j===1?'#3d4b50':'#39484a');
        }
        for (let j=0; j<3; j++) f.box(from+(i+j/3)*unit,sill,.086,top-sill,.263,.164,bronze);
    }
    f.box(to,sill,.086,top-sill,.263,.164,bronze);
    f.panel(x,top-.581,width,.048,.274,bronze);
    // Slatted rain hood and side returns at either end of the lounge.
    f.box(x,3.14,width,.099,1.017,.95,dark);
    f.box(x,3.24,width,.064,.981,.9,'#886551');
    for (let i=0; i<=width-.5; i+=1.83) f.box(from+.19+i,3.02,.068,.12,.956,.879,bronze);
}

function base(f) {
    f.box(f.span/2,-2.65,f.span,5.95,.091,.128,'#423f3e');
    f.box(f.span/2,3.15,f.span,.15,.173,.133,bronze);
}

function entry(ctx,f,x,w,steps=false) {
    const [X,Z]=f.point(x,.2);
    const y=ctx.ground.heightAt(X,Z)-f.base;
    f.box(x,y-.63,w,3.73-y,.125,.093,steps?'#ccc4b6':'#554e45');
    f.box(x,y+.16,4.65,2.88,.164,.1,bronze);
    for (let j=-2; j<2; j++) {
        const mid=x+(j+.5)*1.14;
        f.panel(mid,y+.27,1.035,2.45,.189,'#263336');
        f.panel(mid,y+2.086,1.035,.631,.201,'#4c5656');
    }
    for (const s of [-1,1]) {
        f.box(x+s*.152,y+1,.04,.64,.297,.126,'#bab6a2');
        f.box(x+s*2.38,y+.14,.2,2.73,.49,.414,'#555052');
        f.box(x+s*2.84,y+.78,.175,.31,.186,.088,bronze);
        f.panel(x+s*2.84,y+.82,.131,.203,.205,'#bcb7a2');
        if (!steps) {
            f.box(x+s*4.48,y+.17,2.33,2.62,.24,.128,bronze);
            f.panel(x+s*4.48,y+.24,2.17,2.43,.268,'#374243');
            f.box(x+s*4.51,y+.23,.058,2.48,.302,.069,bronze);
        }
    }
    if (steps) {
        // Narrow fins over the recessed 201 entrance. Either side of the
        // access ramp is guarded by a short steel return.
        for (let i=-2;i<=2;i++) f.box(x+i*.945,y+3,.062,Math.max(.072,.066-y),.206,.104,bronze);
        f.box(x-3.17,y-.035,1.42,.86,.434,.34,'#4b4642');
        f.box(x-3.17,y+.825,1.5,.09,.467,.37,'#736f66');
        f.box(x+3.43,y-.045,1.28,2.299,.183,.089,bronze);
        f.box(x+4.97,y-.021,.947,.68,.69,.59,'#968f82');
        for (const s of [-1,1]) {
            const u=x+s*2.16;
            f.box(u,y+.06,.042,.859,.659,.058,bronze);
            f.batch.rod(at(f,u,y+.891,.637),at(f,u,y+1.06,.255),.027,bronze,'paint',6);
        }
    }
    f.box(x,y-.01,4.7,.093,.55,.48,'#9e9993');
    f.box(x,y+.08,4.7,.097,.342,.28,'#aca69e');
    f.box(x,3.073,w+.17,.208,1.37,1.293,bronze);
    return y;
}

function stoneWall(f,start,end) {
    const n=Math.round((end-start)/1.05), w=(end-start)/n;
    for (let i=0;i<n;i++) for (let j=0;j<9;j++) {
        const mid=start+(i+.5)*w, shade=slate[(i*7+j*13+(j+1)*(i+3))%slate.length];
        f.panel(mid,j*.57-2.01,w-.02,.55,.136,shade);
    }
}

export function buildHyatt(ctx,b) {
    if (!b) return;
    const volume=ctx.extras.buildings?.sourceMembers.find(v=>v.source===ID);
    if (!volume || volume.residual) return;
    const batch=new GeoBatch(), letters=lettering(batch), red=spotWallColour(b);
    const faces=b.poly.map((a,i)=>streetWall(batch,a,b.poly[(i+1)%4],volume.top-b.h,true));
    const [broad,west,john,fifth]=faces;
    for (const f of faces) {
        f.batch=batch;
        base(f);
    }
    upper(broad,BROAD,0,44.36,red,true,[1,3,6]);
    upper(broad,BROAD,44.36,broad.span,silver,false,[]);
    upper(west,WEST,0,4.26,silver,false,[]);
    upper(west,WEST,4.26,west.span,copper,false,[]);
    upper(john,JOHN,0,john.span,copper,false,[]);
    upper(fifth,FIFTH,0,18.87,copper,false,[]);
    upper(fifth,FIFTH,18.87,25.64,silver,false,[]);
    upper(fifth,FIFTH,25.64,fifth.span,red,true,[1,3,6]);
    letters.sign(broad,8.14,22.532,.252,1.373,false);
    letters.sign(fifth,61.79,22.438,.252,1.385,true);

    // Glazed lounge facing the Space Needle. Leave the wedge tip clear
    // of furniture, so neither room crosses the other at the acute corner.
    groundFloor(ctx,broad,.41,35.34,[0,13,6,0,3,13,0]);
    entry(ctx,broad,42.04,12.43);
    broad.box(42.04,2.264,10.68,.795,.468,.401,bronze);
    letters.sign(broad,42.04,2.321,.501,.662,false);
    groundFloor(ctx,broad,48.52,broad.span-.31,[0]);
    groundFloor(ctx,west,.38,west.span-.38,[0,0,0,0,0,0]);
    groundFloor(ctx,john,.48,john.span-.44,[0,0,0,0,0,0,0,0]);

    // The 201 entrance and the signed slate return on Fifth Avenue N.
    groundFloor(ctx,fifth,.45,18.925,[0,0,0,0]);
    const y=entry(ctx,fifth,25.02,11.69,true);
    letters.word(fifth,25.02,y+2.77,.189,.51,.264,2);
    stoneWall(fifth,30.97,50.91);
    for (const x of [32.56,37.43]) {
        fifth.box(x,-.59,2.54,3.55,.174,.064,bronze);
        fifth.panel(x,-.5,2.37,3.36,.19,'#485254');
        fifth.panel(x+.4,-.53,.065,3.42,.216,bronze);
    }
    letters.sign(fifth,45.29,.187,.242,1.532,true);
    groundFloor(ctx,fifth,51.28,fifth.span-.42,[6,13,0]);
    const lit=new MeshStandardMaterial({vertexColors:true,roughness:.38,emissive:'#ffc783',emissiveIntensity:0});
    lit.userData.dayGlow=0;
    lit.userData.nightGlow=.46;
    const group=batch.build('broad-hotel',{castShadow:false,matOverrides:{
        'hyatt-text':letters.mat, 'hyatt-lit':lit, 'pp-shop':shopPaneMaterial(),
    }});
    ctx.add(group);
}
