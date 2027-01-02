// Nicolae Golescu 17. ARCEN 5743, see research/romana19.md.
// Only the upper street face and attic are modelled here. The commercial
// base uses the original shop POIs, 3D fixtures, signs and night lighting.
import { streetFrame } from './mosilor-yard.js';
import { shadeRgb } from './geobuild.js';

const outline=[[478.06,598.50],[479.14,613.79],[468.26,614.82],[465.88,600.95],[468.90,600.32]];
export function golescuFront(b,mb,y0,tone) {
    const p=b.roofProfile;
    if(b.sourceId!=='w1229725857' || b.ring.length!==5 || b.holes?.length || b.minH || b.assembly ||
        b.overlapCut || b.passages?.length || !b.shopFaces?.[0] || !b.reviewedHeight ||
        b.levels!==3 || b.h!==11 || p?.shape!=='hipped' || p.eavesM!==8.84 ||
        !outline.every(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.02))return;
    const {w,H,box,panel}=streetFrame(mb,b.ring[1],b.ring[0],y0,0,p.eavesM);
    const trim='#3d3838', iron='#242324', panes=['#586671','#526069','#637079','#474e53'];
    const gf=3.14;
    box(w/2,gf+y0-.025,w,H-gf-y0,.109,.132,tone);
    box(w/2,H-.255,w+.06,.231,.327,.364,trim);
    box(w/2,H-.122,w+.117,.086,.406,.427,iron);
    box(w/2,H-.02,w,1.07,.074,.261,shadeRgb(tone,.93));
    box(w/2,H+1.05,w,.858,.023,.591,'#71443e');
    box(w/2,H+1.01,w+.02,.062,.122,.171,trim);
    for(let i=0;i<6;i++){
        const x=w*(i+.52)/6;
        box(x,3.35,1.034,5.228,.151,.066,trim);
        for(const j of [0,1]){
            const y=3.421+j*2.591;
            panel(x,y,.858,2.368,.167,panes[(i+j)%4]);
            panel(x,y+1.391,.94,.074,.182,iron);
            if(j===0){
                box(x-.753,y-.054,.517,1.874,.153,.083,trim);
                panel(x-.756,y+.026,.389,1.716,.168,panes[(i+1)%4]);
            }
            for(let s=-2;s<=2;s++)panel(x+s*.133,y+.019,.016,.736,.196,iron);
            box(x,y+.741,.934,.047,.206,.056,iron);
        }
        box(x,H+.012,1.363,2.102,.201,.819,trim);
        panel(x,H+.124,1.08,1.86,.216,iron);
        panel(x,H+.198,.93,1.686,.229,panes[(i+3)%4]);
        for(let j=-3;j<=3;j++)panel(x+j*.123,H+.128,.022,.804,.291,iron);
        box(x,H+.933,1.137,.048,.296,.092,iron);
    }
    return gf;
}
