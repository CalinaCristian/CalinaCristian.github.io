// Boulevard street elevations from the same 2019 inventory as the roof
// estimates. The commercial bays at 23 retain the game's current tenants.
import { streetFrame } from './mosilor-yard.js';
import { archedLight } from './romulus-arches.js';
import { shadeRgb } from './geobuild.js';

const profiles={
    w206361373:{k:3,h:13,eaves:10.93,levels:3,draw:loggia,
        ring:[[314.063,147.472],[313.578,150.395],[309.422,151.006],[307.714,166.62],
            [319.809,164.787],[319.562,158.441],[317.361,151.495],[317.154,147.372]]},
    w378139122:{k:1,h:6,eaves:4.5,levels:2,draw:boema,reverse:true,
        ring:[[313.817,212.229],[310.344,195.892],[320.135,193.825],[323.607,210.151]]}
};

export function daciaWall(b,k,mb,tone,base,shop) {
    const s=profiles[b.sourceId],p=b.roofProfile;
    const west=b.sourceId==='w206361373' && k===2 && !shop && base===.18 &&
        b.shopFaces?.[3] && b.shopFaces[2]===false;
    if(!s||(!west && s.k!==k)||b.minH||b.assembly||b.overlapCut||b.sourceColour||b.holes?.length||
        b.passages?.length||b.passageSolids||!b.reviewedHeight||p?.shape!=='hipped'||
        b.h!==s.h||b.levels!==s.levels||p.eavesM!==s.eaves||b.ring.length!==s.ring.length||
        !s.ring.every(([x,z],i)=>Math.hypot(b.ring[i][0]-x,b.ring[i][1]-z)<.025))return false;
    if(!west && (s.draw===loggia?(!shop||base>4.4||base<2.8):shop||!b.reviewedNoShopfront))return false;
    const a=b.ring[k],c=b.ring[k+1];
    const f=streetFrame(mb,s.reverse?c:a,s.reverse?a:c,base,0,s.eaves);
    if(west){
        parkingWall(f,tone);
        return true;
    }
    f.panel(f.w/2,base,f.w,s.eaves-base,0,tone);
    s.draw(f,tone);
    return true;
}

// The west party wall ends at the boulevard. ARCEN 6428 / 22341 and
// kaartcam's parking-lot frames show exposed masonry above the old low
// neighbour's outline. Do not project the bar or the upper loggia here.
function parkingWall(f,tone){
    const {panel,band,box,p,quad,w,H,low}=f;
    panel(w/2,low,w,H-low,0,shadeRgb(tone,.84));
    panel(w/2,low,w,3.84-low,.015,shadeRgb(tone,1.21));
    panel(w/2,low,w,.48,.036,shadeRgb(tone,.54));
    // The 2019 advertising board occludes the street end. Keep plain
    // render here, and limit the broken courses to the exposed rear.
    const cement=shadeRgb(tone,.65);
    quad(p(.06,3.71,.018),p(5.83,3.85,.018),p(4.25,8.93,.018),p(.07,8.18,.018),cement);
    quad(p(.23,2.54,.019),p(1.18,3.62,.019),p(1.09,4.01,.019),p(.17,3.8,.019),cement);
    quad(p(2.88,8.03,.02),p(3.12,8.18,.02),p(3.21,H,.02),p(2.62,H,.02),cement);
    quad(p(w-.68,5.54,.02),p(w-.56,5.53,.02),p(w-.5,H,.02),p(w-.91,H,.02),cement);
    // Each run is a strip of aged brick and a narrow horizontal joint.
    function run(left,right,y,i){
        const width=right-left;
        panel(left+width/2,y,width,.143,.031,i%2?'#a47662':'#a67866');
        panel(left+width/2,y,width,.014,.043,'#b59883');
        for(let j=0;j<3;j++){
            const a=left+width*(j+.23+((i*7+j)%5)*.123)/3;
            panel(a,y+.018,.221,.117,.048,(i+j)%3?'#b88873':'#916453');
        }
    }
    for(let i=0;i<33;i++){
        const y=3.94+i*.143;
        const a=i<3?.41:.2+i%3*.077;
        const b=i<3?2.62+i*.62:i<22?5.14:4.46-(i-22)*.108;
        run(a,b+(i*7%5)*.11,y,i);
    }
    box(4.29,low,.097,H-low-.147,.131,.091,'#60554e');
    for(const y of [1.39,4.06,7.44,10.16])box(4.29,y,.182,.047,.139,.151,'#443b36');
    band(2.98,3.816,5.96,.081,.076,'#776656');
    band(w-.273,low,.51,H-low,.092,tone);
    band(w/2,H-.17,w,.17,.128,'#686056');
}

const dark='#423935', slate='#54555a', cream='#ded4bd';
function loggia(f,tone){
    const {w,low,H,panel,band,box}=f;
    const mid=w*.559, pitch=w*.148, shade=shadeRgb(tone,.68);
    band(w*.082,low,w*.153,H-low,.197,tone);
    band(w/2,low,w,.115,.272,shade);
    // The two outer openings have lowered shutters. The row of columns
    // supports two projecting paired windows and the smaller centre light.
    panel(mid,low+.154,5*pitch,5.79-low,.053,dark);
    for(let i=-2;i<=2;i++){
        const x=mid+pitch*i;
        if(Math.abs(i)===2){
            for(let j=0;j<9;j++)panel(x,low+.194+(5.56-low)*j/9,pitch-.125,(5.56-low)/9-.019,.081,'#63564a');
        }else{
            panel(x,low+.206,pitch-.27,5.601-low,.083,'#474e53');
            panel(x,low+.2,.058,5.613-low,.112,dark);
        }
    }
    for(let i=-1.5;i<2;i++) {
        const x=mid+pitch*i;
        band(x,low+.122,.378,5.659-low,.312,tone);
        band(x,5.595,.493,.159,.377,cream);
    }
    band(mid,5.753,5*pitch+.278,.118,.4,shade);
    for(const s of [-1,1]){
        const x=mid+s*pitch*1.375;
        for(const side of [-1,1])band(x+side*.685,5.861,.207,.559,.281,shade);
        band(x,6.32,1.882,.636,.299,tone);
        box(x,6.435,.395,.411,.331,.077,shade);
        panel(x,6.987,2.085,1.252,.073,dark);
        for(let j=-1;j<=1;j++)panel(x+j*.65,7.021,.584,1.156,.091,'#586671');
        band(x,6.882,2.37,.113,.355,cream);
    }
    archedLight(f,mid,7.19,.58,1.016,.05,1,dark,.065,'#474e53');
    band(mid,8.868,6.58,.113,.203,shade);
    for(let j=-2;j<=2;j++){
        const x=mid+j*1.239;
        archedLight(f,x,9.036,.795,1.123,.414,1,dark,.071,'#474e53');
        box(x,10.316,.156,.163,.195,.217,shade);
    }
    band(w*.56,10.665,w*.88,.13,.179,cream);
    band(w*.56,10.811,w*.88,.098,.239,shade);
}

function boema(f,tone) {
    const {band,panel,box,w}=f;
    const blue='#385578', steel='#272e30';
    // Disused restaurant. No live tenant, brand lettering or invented shop.
    band(w/2,.18,w,.316,.093,slate);
    for(const x of [w*.31,w*.70]) {
        panel(x,.5,2.79,1.639,.046,dark);
        for(let j=-2;j<=2;j++)panel(x+.536*j,.579,.477,1.485,.079,'#474e53');
        box(x,2.136,2.988,.12,.223,.245,cream);
    }
    const x=w*.46;
    for(const u of [x-.735,x+.735]){
        panel(u,2.653,1.112,1.509,.051,dark);
        panel(u,2.713,1.025,1.394,.074,'#526069');
    }
    band(x,2.46,3.375,.117,.699,slate);
    for(let j=-10;j<=10;j++)box(x+j*.157,2.571,.041,.687,.657,.046,blue);
    box(x,3.24,3.268,.062,.679,.058,blue);
    for(const s of [-1,1])box(x+1.57*s,2.59,.047,.631,.61,.59,blue);
    for(const u of [.42,w-.45])band(u,.183,.265,4.172,.132,tone);
    band(w/2,4.351,w,.121,.189,steel);
}
