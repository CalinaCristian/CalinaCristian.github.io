// Western Avenue at Pike Place. OSM roof outline and station pairs, SDOT
// permit photos and dimensions, camera measurements in research/pike-skybridge21.md.
import { GeoBatch } from '../kit.js';
import { spotWallColour } from '../wall-review.js';

export const SKYBRIDGE_ID = 'w296789534';
const plan=[[-171.4,-14],[-157.4,-17.6],[-141,-21.8],[-139.1,-18.5],[-138.7,-18],
    [-137.6,-16],[-154.2,-12.2],[-168.3,-9],[-169.7,-11.4]];
const steel='#225c65', cream='#e2d7bc', mint='#75a48e';
const mix=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
const at=([x,z],y)=>[x,y,z];
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);

// Each station goes from the northern eave to the southern eave. The two
// segments have different skews. The longest diagonal misses both ends.
function stations(poly) {
    if(JSON.stringify(poly)===JSON.stringify(plan))return [[poly[0],poly[7]],[poly[1],poly[6]],[poly[2],poly[5]]];
    // A remapped roof should not leave the old columns on the roadway.
    // Defer to the actual ring and omit the surveyed detailing.
    return null;
}

export function skyBridge(ctx,{roadYAt}={}) {
    const bd=ctx.data.buildings.find(b=>b.id===SKYBRIDGE_ID);
    if(!bd?.poly||bd.poly.length<3)return null;
    const sections=stations(bd.poly), batch=new GeoBatch();
    const mid=sections?mix(...sections[1],.5):bd.poly[0];
    const road=roadYAt?roadYAt(...mid):ctx.ground.heightAt(...mid);
    const deck=road+10.45, top=deck+3.06;
    batch.prism(bd.poly,top,top+.155,cream,'paint');
    if(!sections){
        ctx.add(batch.build('skybridge'));
        ctx.extras.skyBridge={sourceId:bd.id,basis:'Updated roof only'};
        return ctx.extras.skyBridge;
    }
    const pale=spotWallColour(bd)||'#c4e5d0';
    const centres=sections.map(([a,b])=>mix(a,b,.5));
    const len=distance(centres[0],centres[1])+distance(centres[1],centres[2]);
    const girder=deck-2.48;
    const rod=(a,b,r,c=steel)=>batch.rod(a,b,r,c,'metal',6);
    // The permit's two posts occupy 5 square feet in total on the west
    // sidewalk. Local bases follow the grade independently.
    const sideM=Math.sqrt(5*.3048**2/2);
    const legs=[.13,.87].map(t=>mix(...sections[1],t));
    const axis=Math.atan2(legs[0][1]-legs[1][1],legs[1][0]-legs[0][0]);
    for(const [x,z] of legs){
        const base=ctx.ground.heightAt(x,z);
        batch.box(x,base-.08,z,sideM,girder-base+.08,sideM,cream,'concrete',axis);
        ctx.box?.(x,z,sideM/2,sideM/2,axis,{y:base,h:girder-base});
    }
    for(const [y,h] of [[girder-.51,.51],[road+2.92,.5]])
        batch.box(mid[0],y,mid[1],distance(...legs)+sideM,h,sideM,cream,'concrete',axis);

    for(let i=0;i<2;i++){
        // Work outwards from the pier. The garage span has three bays,
        // the longer market span has four. Both chords fan out from the pier.
        const end=sections[2*i], count=i?4:3;
        const line=(t,s)=>mix(mix(...sections[1],s),mix(...end,s),t);
        const p=(t,s,h)=>at(line(t,s),deck+h);
        const lower=t=>-2.42+t*4.88;
        const corners=[line(0,.17),line(1,.17),line(1,.83),line(0,.83)];
        batch.prism(corners,deck-.27,deck,mint,'paint');
        for(let j=0;j<2*count+(i?1:0);j++){
            const t=j/(2*count);
            rod(p(t,.17,-.3),p(t,.83,-.3),.065,cream);
            rod(p(t,.04,2.98),p(t,.96,2.98),.049,mint);
            if(j%2===0)rod(p(t,.125,2.63),p(t,.875,2.63),.087);
        }
        for(const s of [.13,.87]){
            const side=s<.5?1:-1, outer=s+side*.035, inner=s+side*.06;
            const a=line(0,outer), b=line(1,outer), width=distance(a,b);
            const angle=Math.atan2(a[1]-b[1],b[0]-a[0]);
            function panel(lo,h,offset,d,colour){
                const [x,z]=line(.5,outer+side*offset);
                batch.box(x,deck+lo,z,width+.012,h,d,colour,'paint',angle);
            }
            panel(-.27,.21,0,.095,cream);
            panel(-.06,1.14,0,.094,pale);
            panel(.04,1.02,.013,.06,'#286059');
            for(let j=0;j<9;j++)panel(.015+j*.12,.024,-.008,.031,'#8bb2a3');
            panel(1.045,.084,0,.156,mint);
            rod(p(0,inner,.85),p(1,inner,.85),.045,mint);
            rod(p(0,s,2.63),p(1,s,2.63),.12);
            rod(p(0,s,lower(0)),p(1,s,lower(1)),.126);
            // End jambs connect the free tips of the truss to the landing.
            const [x,z]=line(1,s);
            batch.box(x,deck-.27,z,.24,3.34,.24,cream,'concrete',angle);
            for(let j=0;j<count;j++){
                const t=j/count, u=(j+1)/count;
                if(i||j)rod(p(t,s,lower(t)),p(t,s,2.63),.111);
                if(j<count-1)rod(p(t,s,lower(t)),p(u,s,2.63),.097);
                if(i||j)rod(p(t,s,2.63),p(t,s,3.07),.049);
            }
            // At the Main Arcade doors a short windscreen has a rail across
            // its middle. Retain a sightline through the upper openings.
            if(i){
                rod(p(.76,outer,1.09),p(.76,outer,2.62),.05,mint);
                rod(p(.76,outer,1.85),p(1,outer,1.85),.045,mint);
            }
        }
    }
    ctx.add(batch.build('skybridge'));
    ctx.extras.skyBridge={sourceId:bd.id,length:+len.toFixed(1),width:+distance(...sections[1]).toFixed(1),
        deckY:+deck.toFixed(2),clearM:+(girder-road).toFixed(2),depthM:+(top-deck).toFixed(2),
        basis:'OSM roof and west-side pier line. SDOT combined column footprint. Estimated elevations and member sizes.'};
    return ctx.extras.skyBridge;
}
