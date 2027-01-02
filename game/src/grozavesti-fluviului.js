// The numbered street ends on Fluviului and the side off Barierei.
// References and limits in grozavesti-fluviului.md and grozavesti-barierei.md.
import { rgb, shadeRgb } from './geobuild.js';
import { wallTools } from './grozavesti-entrances.js';
import { TILE } from './world-shared.js';

const sites={
    w458458368:{edge:1,top:6.1,eave:4.35,shape:'hipped',ring:[
        [512.0598,-702.7988],[517.6075,-689.6074],[527.4867,-692.6191],
        [518.6725,-713.8564],[514.1899,-711.5226],[517.1783,-704.4991]]},
    w458458375:{edge:1,top:6.84,eave:4.54,shape:'gabled',ring:[
        [532.1044,-721.3134],[544.8926,-698.5424],[551.3622,-701.3429],[537.4295,-724.5028]]},
    w539570313:{edge:2,top:6.4,eave:5.26,shape:'hipped',ring:[
        [692.3104,-559.1607],[706.8074,-548.5253],[703.4375,-543.9467],[688.9405,-554.582]]}
};
const stone=rgb('#bab4a6'), slate=rgb('#514d49'), brick=rgb('#884130');

function cornice({box,detail},L,h,col,ornate) {
    const trim=ornate?stone:shadeRgb(col,.86), bed=shadeRgb(col,ornate?.65:.8);
    const mid=L/2, n=ornate?16:12;
    box(mid,h-.64,L,.065,.143,trim);
    box(mid,h-.575,L,.39,.124,bed);
    box(mid,h-.204,L,.116,.238,trim);
    box(mid,h-.094,L,.109,.358,ornate?slate:brick);
    const step=L/n;
    for (let i=0;i<n;i++) {
        const s=(i+.5)*step;
        box(s,h-.529,.106,.334,.22,trim,.11,detail);
        box(s,h-.301,.16,.105,.275,bed,.142,detail);
        if (ornate && i) {
            const u=i*step;
            // The repeating square relief sits behind the projecting brackets.
            box(u,h-.524,.277,.277,.044,shadeRgb(col,1.1),.14,detail);
            box(u,h-.455,.139,.139,.048,trim,.178,detail);
        }
    }
}

// Full-depth recesses with jambs, head and sill. The wall is split around
// each opening so it cannot bleed through the glass when viewed obliquely.
function light({panel,box,detail},s,w,bottom,top,frame,divided,curtains) {
    const left=s-w/2, right=s+w/2, height=top-bottom;
    panel(left,right,bottom,top,rgb('#b7b5ae'),-.168,TILE.glass);
    if (curtains) for (let i=0;i<8;i++) {
        panel(left+.125*i*w,left+.125*(i+1)*w,bottom,top,
            rgb(i%2?'#a39587':'#8e6761'),-.147);
    }
    for (const x of [left,right]) {
        box(x,bottom-.04,.079,height+.086,.216,stone,-.072);
        box(x,bottom,.085,height,.064,frame,-.127);
    }
    for (const y of [bottom,top-.076,top-.59]) box(s,y,w,.076,.081,frame,-.112);
    if (divided) box(s,bottom,.063,height,.102,frame,-.085);
    box(s,bottom-.105,w+.216,.109,.337,stone,-.016);
    box(s,top,w+.123,.095,.216,slate,-.067);
    box(s,top+.235,w+.354,.122,.168,stone);
    box(s,top+.341,w+.463,.057,.204,stone,.093,detail);
}

function five(t,{L,y0,h},col,letter) {
    const {panel,box,detail}=t, c=L/2;
    const wood=rgb('#704328'), gas=rgb('#947039'), red=rgb('#73231f');
    const lo=.807, hi=3.008, width=1.167;
    const wall=(a,b,y,top)=>panel(a,b,y,top,col,0,TILE.plain);
    for (const side of [-1,1]) {
        const left=side<0?0:c+.51, right=side<0?c-.51:L;
        wall(left,right,y0,lo);
        wall(left,right,hi,h);
        box((left+right)/2,y0,right-left,.348,.068,stone);
        let at=left;
        for (const d of (side<0?[-3.644,-1.708]:[1.708,3.644])) {
            const s=c+d;
            wall(at,s-width/2,lo,hi);
            light(t,s,width,lo,hi,side<0?wood:stone,side>0,side<0);
            at=s+width/2;
        }
        wall(at,right,lo,hi);
    }
    // Recessed red entrance, a patched transom and two grooved uprights.
    wall(c-.51,c+.51,2.36,h);
    panel(c-.51,c+.51,y0,2.36,red,-.123);
    box(c,2.345,1.044,.092,.243,brick,-.021);
    box(c,y0,1.056,.063,.245,slate,-.021);
    for (const dx of [-.51,.51]) {
        box(c+dx,y0,.111,2.19,.232,brick,-.036);
        const centre=c+Math.sign(dx)*.758;
        box(centre,y0,.312,h-y0-.57,.116,shadeRgb(col,1.11));
        box(centre,h-.893,.38,.236,.186,stone);
        for (const du of [-.084,0,.084]) box(centre+du,y0,.031,h-y0-.886,.055,stone,.121,detail);
    }
    for (const s of [-.34,-.17,0,.17,.34]) box(c+s,.31,.02,1.955,.025,slate,-.096,detail);
    box(c+.308,1.095,.149,.032,.075,stone,-.069);
    for (let j=0;j<8;j++) for (let i=0;i<4;i++) {
        const a=c-.482+.234*i+(j%2)*.073;
        panel(a,a+.216,2.457+j*.111,2.552+j*.111,
            shadeRgb(brick,.84+.082*((j*3+i)%5)),.025);
    }
    box(c-.758,2.053,.186,.228,.062,slate,.162);
    letter?.('5',c-.758,2.167,.181,.207,.198,'#e3e1d5','#27395a');
    box(.438,.32,.696,.722,.171,stone);
    box(.438,.548,.548,.189,.047,slate,.175,detail);
    for (const s of [.371,.473]) {
        box(s,1.03,.037,2.528,.048,gas,.108);
        box((s+c-.475)/2,3.512+s*.10,c-.475-s,.042,.048,gas,.179);
    }
    cornice(t,L,h,col,true);
}

function nine(t,{L,y0,h},col) {
    const {panel,box}=t;
    const lo=.884, hi=3.23, w=1.293;
    panel(0,L,y0,lo,col,0,TILE.plain);
    panel(0,L,hi,h,col,0,TILE.plain);
    box(L/2,y0,L,.418,.081,shadeRgb(col,.68));
    let at=0;
    for (const s of [L*.295,L*.705]) {
        panel(at,s-w/2,lo,hi,col,0,TILE.plain);
        light(t,s,w,lo,hi,slate,true,false);
        at=s+w/2;
    }
    panel(at,L,lo,hi,col,0,TILE.plain);
    cornice(t,L,h,col,false);
}

// No. 9. Six small dark rectangles on the long east pitch. The photos
// resolve their spacing, not whether each is a roof light or a vent.
function attic(b,mb) {
    const p=b.roofProfile, [u,v]=p.axis, [x,z]=b.ring[2];
    const point=(s,d,y)=>[x+s*v-d*u, p.eavesM+2*p.riseM*d/(p.high-p.low)+y, z-s*u-d*v];
    const rim=rgb('#713e32'), centre=rgb('#352e2a');
    for (const s of [3.6,5.95,11.9,18,22.45,24.1]) {
        const patch=(a,w,lift,col)=>mb.face4(point(s-a,2.49-w,lift),point(s+a,2.49-w,lift),
            point(s+a,2.49+w,lift),point(s-a,2.49+w,lift),col,[0,1,0]);
        patch(.397,.611,.025,rim);
        patch(.286,.478,.052,centre);
    }
}

export function emitFluviului(b,k,mb,detail,edge,col,letter) {
    const site=sites[b.sourceId], p=b.roofProfile;
    if (!site || k!==site.edge || edge.y0!==.18 || edge.h!==site.eave || b.h!==site.top ||
        p?.shape!==site.shape || p.eavesM!==edge.h || p.totalM!==b.h ||
        !b.reviewedNoShopfront || b.sourceColour || b.sourceRoofColour || b.assembly ||
        b.sourceSurface || b.assemblySurface || b.skip || b.minH || b.flags&1 || b.holes?.length ||
        b.overlapCut || b.passages?.length || b.ring.length!==site.ring.length ||
        site.ring.some(([x,z],i)=>Math.hypot(b.ring[i][0]-x,b.ring[i][1]-z)>.001) ||
        [p.originalOSM,p.raw].some(tags=>tags && Object.keys(tags).some(k=>k.startsWith('roof:') ||
            k==='height' || k==='min_height' || k==='building:levels'))) return false;
    const t=wallTools(mb,detail,edge);
    if (b.sourceId==='w539570313') {
        if (p.heightSource!=='style estimate' || p.shapeSource!=='oblique image review estimate') return false;
        t.panel(0,edge.L,edge.y0,edge.h,col,0,TILE.plain);
        t.box(edge.L/2,edge.h-.096,edge.L,.116,.163,rgb('#5f6865'));
    } else {
        if (p.heightSource!=='street-level review estimate' || !b.reviewedHeight || b.levels!==1) return false;
        if (b.sourceId==='w458458368') five(t,edge,col,letter);
        else {
            const [x,z]=b.ring[2];
            if (Math.abs(x*p.axis[0]+z*p.axis[1]-p.high)>.001) return false;
            nine(t,edge,col);
            attic(b,detail||mb);
        }
    }
    return true;
}
