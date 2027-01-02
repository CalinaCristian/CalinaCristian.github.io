// Rear court of CREART, Piața Alexandru Lahovari 7.
// See research/lahovari-cinema.md for photographic limits and dates.
import { streetFrame } from './mosilor-yard.js';
import { rgb } from './geobuild.js';
import { footprintCells } from './building-parts.js';

const plans={
    w283091500:{h:3.2,levels:1,ring:[[599.104,335.0074],[600.5027,341.1864],[596.9742,342.1421],[600.2166,357.0671],
        [595.4166,360.1899],[589.226,337.2634]]},
    w283091282:{h:3.2,levels:1,ring:[[620.9184,354.1555],[626.4335,364.1462],[621.9515,366.6134],[617.2787,358.134],
        [619.2813,357.0338],[618.4469,355.5224]]},
    w283091420:{h:9.238,levels:2,ring:[[648.2876,348.321],[649.3128,349.2879],[644.8148,354.0999],[645.0294,354.6444],
        [645.1804,355.2223],[645.2042,355.9002],[645.093,356.5559],[644.8545,357.1449],
        [644.5526,357.645],[632.6242,365.2242],[629.5011,364.4018],[622.8733,351.166],
        [628.611,351.5439],[631.0428,350.277],[638.8943,350.1325],[641.5009,350.2881]]},
    w781198789:{h:9.6,levels:3,ring:[[650.3856,329.2952],[650.4889,334.8407],[652.4041,334.8074],[652.4995,339.775],
        [650.926,339.7972],[651.0293,345.3871],[646.8254,345.4649],[646.8413,346.354],
        [641.2069,346.454],[641.191,345.7094],[638.8149,345.7539],[638.8943,350.1325],
        [631.0428,350.277],[630.6613,329.662]]},
    w283091382:{h:6.4,levels:2,ring:[[605.1596,355.7224],[608.2509,361.3346],[610.2059,360.3233],[610.8416,361.4791],
        [612.3277,364.2018],[612.7807,365.0242],[610.8734,366.1466],[613.7979,371.9477],
        [601.051,378.8268],[597.6418,367.8803],[600.1927,366.38],[598.5477,363.1127],
        [596.561,363.9351],[595.4166,360.1899],[600.2166,357.0671]]}
};
const wing='w283091282', annex='w283091500', theatre='w781198789';
export const lahovariTone=id=>id===wing || id===annex;
// The photographed performance area is clear. Only this aerial
// detection on the lip of the stage matches, never an OSM tree node.
export function cinemaCrown(x,z,t,radius,taxon,circ,leaf){
    return x===623.6 && z===346.5 && t===178 && radius===28 && !taxon && !circ && leaf===37;
}
function matches(b,plan,tags){
    return !b.skip && !b.minH && !b.material && !b.sourceSurface && !b.sourceColour &&
        !b.sourceRoofColour && !b.assembly && !b.assemblySurface && !b.overlapCut && !b.holes?.length &&
        !b.passages?.length && !b.reviewedHeight && b.heightSourceCode===0 && b.levels===plan.levels &&
        Math.abs(b.h-plan.h)<.0001 && b.roofProfile?.heightSource==='OSM building:levels estimate' &&
        ![tags,b.roofProfile.raw,b.roofProfile.originalOSM].some(t=>t && Object.keys(t).some(k=>
            k==='building:levels' ? Number(t[k])!==b.levels : /^(?:height|min_height|building:|roof:|demolished|construction)/.test(k))) &&
        b.ring?.length===plan.ring.length && plan.ring.every(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.002);
}

// No geometry if later mapping adds a structure to the cinema, changes
// either side of the yard, or brings a traffic lane through the deck.
const left=617.95,right=630.26,near=333.2,far=350.33;
export function lahovariPlan(buildings,tones,tags,onRibbon) {
    if(!tones[wing]||!tones[annex]||!onRibbon)return;
    const members=new Set(), nearby=[];
    for(const b of buildings){
        const plan=plans[b.sourceId];
        if(plan){
            if(!matches(b,plan,tags?.[b.sourceId]))return;
            members.add(b);
        }
        if(!b.skip && b.ring?.length && !(b.x0>right || b.x1<left || b.z0>far || b.z1<near))nearby.push(b.ring);
    }
    if(members.size!==5 || footprintCells([[left,near],[right,near],[right,far],[left,far]],nearby)
        .some(c=>c.covered.length))return;
    for(let i=0;i<=13;i++)for(let j=0;j<=18;j++)
        if(onRibbon(left+(right-left)*i/13,near+(far-near)*j/18,.7))return;
    return members;
}

const wood='#503a31',stem='#303336',blue='#214567',slate='#787974',cream='#e4ddd1';
function casement(f,x,y,w,h,door=false){
    f.band(x,y,w+.16,h+.13,.087,'#b4a998');
    f.panel(x,y+.02,w,h,.106,wood);
    for(const i of [-1,1]){
        const m=x+i*w*.226;
        f.panel(m,y+.09,w*.402,h-.18,.127,door?'#3e332c':'#526069');
        if(door)f.panel(m,y+h*.55,w*.402,h*.4,.146,'#474e53');
    }
    if(door)f.panel(x,y+h*.75,w,.059,.16,wood);
    else f.band(x,y-.03,w+.2,.079,.17,cream);
}
function acr(f,tone){
    f.panel(f.w/2,f.low,f.w,f.H-f.low,0,tone);
    casement(f,1.45,.23,1.12,2.16,true);
    for(const x of [3.35,6.63])casement(f,x,.91,1.52,1.42);
    f.band(f.w/2,.18,f.w,.16,.036,'#9f978b');
    f.box(5.09,.2,.095,2.68,.18,.10,slate);
    f.line(5.09,2.85,4.76,3.13,.1,.185,slate);
    // Sheet roof edge. The unseen rear keeps the original roof.
    const a=f.p(0,f.H,0),b=f.p(f.w,f.H,0),c=f.p(f.w,2.88,.69),d=f.p(0,2.88,.69);
    f.surface(a,b,c,d,'#979690',0,1,.5);
    f.surface(d,c,b,a,'#534e47',0,-1,-.5);
    f.box(f.w/2,2.80,f.w,.102,.729,.12,'#68655f');
    for(let i=0;i<13;i++){
        const x=(i+.5)*f.w/13;
        f.surface(f.p(x,3.21,0),f.p(x+.028,3.21,0),f.p(x+.028,2.89,.69),f.p(x,2.89,.69),slate,0,1,.5);
    }
}
function villa(f,tone){
    const w=f.w;
    f.panel(w/2,f.low,w,f.H-f.low,0,tone);
    f.band(w/2,3.14,w,.16,.13,cream);
    f.band(w/2,f.H-.18,w,.18,.164,cream);
    if(w<2.3)return;
    const n=Math.round(w/.26);
    for(let i=0;i<n;i++)f.panel((i+.5)*w/n,f.H-.32,.13,.145,.055,'#b9aa96');
    for(const x of [w*.25,w*.75]){
        const y=5.05;
        f.panel(x,3.48,1.19,y-3.48,.024,wood);
        for(let j=0;j<8;j++){
            const p=(i,r)=>f.p(x+r*Math.cos(i*Math.PI/8),y+r*Math.sin(i*Math.PI/8),.024);
            f.quad(f.p(x,y,.024),p(j,.595),p(j+1,.595),f.p(x,y,.024),wood);
            f.quad(p(j,.6),p(j,.704),p(j+1,.704),p(j+1,.6),cream);
        }
        for(const s of [-1,1]){
            f.panel(x+s*.279,3.58,.492,1.42,.043,'#474e53');
            f.panel(x+s*.645,3.43,.10,1.62,.036,cream);
        }
        f.band(x,3.39,1.57,.128,.15,cream);
        f.band(x,y+.51,.168,.31,.12,'#c9b692');
    }
}

// Only the named courtyard edges are replaced. Keep the doors and
// windows of the street businesses under the normal tenant renderer.
export function lahovariWall(mb,b,k,y0,h,tone){
    const id=b.sourceId;
    if(!(id===annex && k===2 || id===wing && k===5 || id===theatre && k===12 ||
        id==='w283091420' && (k===11||k===12) || id==='w283091382' && (k===14||k===0||k===1)))return false;
    const f=streetFrame(mb,b.ring[(k+1)%b.ring.length],b.ring[k],y0,0,h),w=f.w;
    if(id===annex)acr(f,tone);
    else if(id===wing){
        f.panel(w/2,y0,w,h-y0,0,tone);
        f.band(w/2,h-.116,w,.116,.058,'#414953');
        f.box(w-.33,h-.014,.61,.44,.042,.56,tone);
        f.box(w-.33,h+.426,.67,.085,.07,.62,slate);
    }else if(id===theatre){
        f.panel(w/2,y0,w,h-y0,0,tone);
        f.band(w/2,h-.28,w,.26,.22,cream);
        casement(f,w-2.29,h-3.54,1.23,2.15);
        f.band(w/2,.19,w,1.19,.052,'#386083');
        f.band(w/2,1.38,w,2.26,.054,'#d5948d');
        f.band(w/2,3.64,w,.108,.19,'#764845');
    }else if(id==='w283091420'){
        // The blue field behind the frame. No photographic mural texture.
        f.panel(w/2,y0,w,h-y0,0,'#1d426b');
        f.band(w/2,h-.1,w,.099,.06,'#37434d');
    }else villa(f,tone);
    return true;
}

function projector(mb){
    // Free-standing truss across the two independent wings, facing north.
    const f=streetFrame(mb,[629.34,349.94],[619.06,349.94],.15,0,6.42);
    f.box(5.14,.16,10.28,6.08,0,.29,'#1e405f');
    f.box(5.14,1.55,8.39,4.23,.12,.14,'#202936');
    f.panel(5.14,1.67,8.18,3.99,.143,'#f6efe3');
    const rail='#396d89';
    for(const x of [.23,.59,9.69,10.05])f.box(x,.18,.077,6.12,.33,.079,rail);
    for(const y of [1.02,1.37,5.92,6.31])f.box(5.14,y,10.21,.072,.337,.084,rail);
    for(let i=0;i<28;i++){
        for(const y of [1.08,5.99])f.line(.235+.35*i,y+.31*(i%2),.585+.35*i,y+.31*(1-i%2),.044,.32,rail);
        if(i<12)for(const x of [.23,9.69])f.line(x+.36*(i%2),.19+i*.488,x+.36*(1-i%2),.678+i*.488,.052,.32,rail);
    }
    for(let i=0;i<4;i++){
        const x=1.68+2.31*i;
        f.box(x,5.92,1.32,.16,.445,.25,stem);
        for(let j=0;j<6;j++)f.panel(x-.52+.208*j,5.96,.13,.068,.46,'#ffe1be');
    }
}

function table(mb,x,z,angle){
    const oak=rgb('#b0845f'),bar=rgb('#71513c');
    const p=i=>[x+.444*Math.sin(i*Math.PI/5),.98,z+.444*Math.cos(i*Math.PI/5)];
    for(let i=0;i<10;i++){
        const a=p(i),b=p(i+1);
        mb.face3([x,.98,z],a,b,oak,[0,1,0]);
        mb.face4(a,b,[b[0],.923,b[2]],[a[0],.923,a[2]],bar,[a[0]-x,0,a[2]-z]);
    }
    mb.box(x,.19,z,.125,.734,.125,0,bar);
    mb.box(x,.19,z,.51,.046,.51,0,bar);
    for(let i=0;i<3;i++){
        const a=angle+i*2*Math.PI/3,s=Math.sin(a),c=Math.cos(a);
        const X=x+.724*s,Z=z+.724*c;
        mb.box(X,.60,Z,.49,.067,.442,a,oak);
        mb.box(X+.197*s,.661,Z+.197*c,.48,.34,.05,a,rgb('#c32936'));
        const point=(u,y,d)=>[X+c*u+s*d,y,Z-s*u+c*d];
        for(const u of [-.198,.198]){
            // Cross-braced timber legs, visible from both sides.
            for(const sign of [-1,1]){
                const quad=[point(u,.165,.196*sign-.028),point(u,.165,.196*sign+.028),
                    point(u,.678,-.196*sign+.028),point(u,.678,-.196*sign-.028)];
                mb.face4(...quad,bar,[c,0,-s]);
                mb.face4(...quad,bar,[-c,0,s]);
            }
        }
    }
}

export function cinemaDeck(mb,props,treeClear){
    const start=mb.ic;
    const box=(x,z,w,d,y,h,col)=>mb.box(x,y,z,w,h,d,0,rgb(col));
    const block=(x,z,w,d,h,kind)=>{
        const hw=w/2,hd=d/2;
        props.push({x,z,r:Math.hypot(hw,hd),hw,hd,h,angle:0,poly:null,prop:true,estimated:true,kind});
    };
    treeClear.push({x:624.15,z:339.75,r:6.45,inferredOnly:true},{x:624.15,z:346.65,r:6.6,inferredOnly:true});
    projector(mb);
    // Small planters to either side of the stage. Fan-shaped leafy tips
    // and suspension bulbs are batched with the same solid cell.
    for(const x of [619.37,629.03]){
        const z=348.87;
        box(x,z,1.45,.72,.16,.44,'#3d3c39');
        block(x,z,1.45,.72,1.3,'cinema-planter');
        for(let i=0;i<9;i++){
            const X=x+(i%3-1)*.44,Z=z+Math.floor(i/3)*.19-.18;
            const h=.76+.134*((i*7)%5);
            for(let j=0;j<5;j++){
                const p=k=>[X+.34*Math.cos(k*Math.PI*.4),h,Z+.32*Math.sin(k*Math.PI*.4)];
                const tip=[X+.08,h+.54,Z],a=p(j),b=p(j+1);
                const out=[a[0]-X,0,a[2]-Z];
                mb.face3(tip,a,b,rgb(j%2?'#5e7b40':'#789449'),out);
                mb.face3([X,.47,Z],a,b,rgb('#455e3e'),out);
            }
        }
    }
    for(let j=0;j<4;j++){
        const x=620.44+2.52*j;
        const f=streetFrame(mb,[x,349.67],[618.26,345.98-3.63*j],0,0,6.36);
        const n=5+j*3,point=i=>[f.w*i/n,6.3-2.5*i/n-.44*Math.sin(i*Math.PI/n)];
        for(let i=0;i<n;i++){
            f.line(...point(i),...point(i+1),.023,0,stem);
            const [u,y]=point(i+.5);
            f.panel(u,y-.079,.04,.095,0,stem);
            f.box(u,y-.144,.075,.08,.036,.072,'#ffe5a2');
        }
    }
    block(624.2,349.865,10.28,.92,6.4,'cinema-screen');
    box(624.2,348.24,7.95,2.65,.09,.51,'#312d30');
    block(624.2,348.24,7.95,2.65,.6,'cinema-stage');
    // Grass strip on the theatre side of a low timber deck.
    box(624.1,341.63,12.26,16.83,.064,.105,'#526836');
    const boards=['#896550','#926d56','#84624f'];
    for(let i=0;i<37;i++)box(618.32+.13+.26*i,340.05,.258,13.52,.163,.031,boards[i%3]);
    for(let row=0;row<4;row++)for(let j=0;j<3;j++){
        const x=620.35+3.73*j,z=335.08+row*3.06+.24*(j%2);
        table(mb,x,z,.86+row*1.8+j*1.1);
        block(x,z,1.79,1.79,.98,'cinema-table');
    }
    // The later venue photographs show vertical foliage/stained timber
    // panels and light strips in place of the temporary pastel scenery.
    const f=streetFrame(mb,[618.18,349.86],[618.18,333.38],.16,0,3.86);
    block(618.18,341.62,.31,16.48,3.86,'cinema-fence');
    for(let i=0;i<8;i++){
        const x=(i+.5)*2.06;
        f.box(x,.13,2.06,3.73,.106,.18,i%2?'#315231':'#774e39');
        if(i%2)continue;
        for(let j=-6;j<=6;j++)f.panel(x+j*.154,.15,.021,3.68,.122,'#523824');
        for(const s of [-1,1])f.panel(x+s*.462,.26,.045,3.46,.139,'#ffde92');
    }
    return (mb.ic-start)/3;
}
