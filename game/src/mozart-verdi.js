// Floreasca, see research/mozart-verdi.md. All dimensions except the packed
// outlines and the OSM floor counts at #163 are approximate.
import { rgb } from './geobuild.js';
import { streetFrame } from './mosilor-yard.js';

const edges={
    w39348395:{k:0,a:[302.902,-119.189],b:[289.467,-121.956],from:.24,depth:1.04,eaves:9.54},
    w39348394:{k:3,a:[279.846,-150.217],b:[264.036,-153.607],from:.60,depth:.9,eaves:6.4},
    w39349690:{k:3,a:[-102.344,211.418],b:[-114.484,209.651],from:.22,to:.56,depth:.95,eaves:9.6}
};

function near([x,z],[a,b]) { return Math.abs(x-a)<.002 && Math.abs(z-b)<.002; }

// These obliques only show a south-facing band below the eaves. Keep the
// original UV coordinates across both cuts, without a second wall in front.
export function mozartStrip(mb,b,k,col,tone,y0,h,u0,u1,v1,tile) {
    const t=edges[b.sourceId];
    if (!t || k!==t.k || b.ring?.length!==4 || !tone || b.sourceColour ||
        b.minH>0 || b.overlapCut || b.holes?.length || b.passages?.length ||
        y0!==.18 || !(Math.abs(h-t.eaves)<.001)) return false;
    const a=b.ring[k], c=b.ring[(k+1)%4];
    if (!near(a,t.a) || !near(c,t.b)) return false;
    const dx=c[0]-a[0], dz=c[1]-a[1], len=Math.hypot(dx,dz);
    const nx=dz/len, nz=-dx/len, us=u0+t.from*(u1-u0), ys=h-t.depth;
    const vs=v1*(ys-y0)/(h-y0), x=a[0]+t.from*dx,z=a[1]+t.from*dz;
    mb.wall(...a,...c,y0,ys,nx,nz,col,u0,u1,0,vs,tile);
    mb.wall(...a,x,z,ys,h,nx,nz,col,u0,us,vs,v1,tile);
    // The limit of the image is not a real paint seam. Feather the lower
    // and eastern edges inward, keeping the actual swatch at the eave.
    const surveyed=rgb(tone), start=mb.vc;
    const cols=t.to?[t.from,t.from+.075,t.to-.075,t.to,1]:[t.from,t.from+.14,1];
    for (const y of [ys,ys+t.depth*.62,h]) {
        for (const q of cols) {
            mb.v(a[0]+q*dx,y,a[1]+q*dz,nx,0,nz,u0+q*(u1-u0),v1*(y-y0)/(h-y0),
                q===t.from || (t.to && q>=t.to) || y===ys ? col : surveyed,tile);
        }
    }
    const n=cols.length;
    for(let row=0;row<2;row++)for(let i=0;i<n-1;i++) {
        const v=start+n*row+i;
        mb.tri(v,v+n,v+n+1);
        mb.tri(v,v+n+1,v+1);
    }
    return true;
}

const sites={
    w39349661:{h:5.8,points:[[430.868,-425.058],[428.317,-414.145],[426.244,-405.287],[413.103,-408.354],[417.719,-428.125]],
        draw:[northBay,southBay,stairEnd]},
    w545174772:{h:9.6,points:[[397.643,-470.700],[429.231,-463.598],[426.562,-451.763],[394.973,-458.864]],
        draw:[null,verdiEnd]},
    w245495539:{h:9.6,points:[[390.270,-453.796],[410.172,-449.651],[408.034,-439.427],[388.133,-443.572]],
        draw:[null,courtEnd]}
};
const plaster='#e4dfd2', dark='#342f2d', bronze='#514739', glass='#526069';
function light(f,x,y,w,h,n=1,frame=bronze) {
    f.panel(x,y,w,h,.035,dark);
    f.panel(x,y+.03,w-.064,h-.06,.047,frame);
    for (let i=0;i<n;i++) {
        const stride=(w-.10)/n;
        f.panel(x+(i-(n-1)/2)*stride,y+.087,stride-.053,h-.17,.06,glass);
    }
    f.band(x,y-.031,w+.095,.059,.103,'#9d9587');
}
function footing(f) {
    f.panel(f.w/2,f.low,f.w,1.21-f.low,.016,'#645e54');
    f.band(f.w/2,1.18,f.w,.084,.073,'#b9b0a2');
}
function northBay(f) {
    footing(f);
    for(let i=0;i<2;i++) {
        const y=1.34+2.19*i;
        light(f,8.46,y+.44,1.84,1.42,2);
        light(f,3.42,y+.03,.88,1.81,1,i?bronze:dark);
        light(f,4.69,y+.93,.59,.89);
        // Painted return at the right of the door, two different rail infills.
        f.band(5.43,y,.46,2.11,.70,'#dadcda');
        f.box(3.64,y-.084,3.86,.122,.97,.98,'#988d77');
        f.box(3.64,y+.06,3.70,.74,.875,.048,i?'#acaea8':'#837739');
        for(let j=0;j<=16;j++) f.box(1.79+.23125*j,y+.038,.033,.82,.923,.044,dark);
        f.box(3.64,y+.85,3.76,.048,.94,.082,dark);
        for(const x of [1.79,5.49]) {
            f.box(x,y+.85,.05,.048,.91,.92,dark);
            for(let j=0;j<4;j++) f.box(x,y+.038,.035,.82,.14+j*.20,.038,dark);
        }
    }
}
function southBay(f) {
    footing(f);
    const door=f.w-1.56;
    for(const x of [4.2,5.37]) for(const y of [2.09,4.28]) light(f,x,y,.88,.8);
    f.band(door,.63,1.98,1.97,.111,plaster);
    f.panel(door,.67,1.57,1.75,.122,'#582f27');
    for(let i=0;i<4;i++)f.panel(door+(i-1.5)*.35,.79,.27,1.3,.139,glass);
    for (let i=0;i<4;i++) f.box(door,.18+.126*i,2.27,.126,1.24-.255*i,1.26-.255*i,'#867e70');
    // Perforated stair screen above the entrance.
    for(const dx of [-.48,0,.48]) for(let i=0;i<5;i++) {
        const x=door+dx, y=2.94+i*.45;
        f.panel(x,y,.207,.198,.023,dark);
        f.panel(x,y,.207,.04,.036,'#ab9c83');
    }
}
function stairEnd(f) {
    footing(f);
    f.band(6.28,1.17,2.32,4.52,.087,'#ab9d8c');
    f.panel(6.28,1.21,1.88,4.33,.102,plaster);
    for(let i=0;i<3;i++) for(const x of [5.89,6.67])
        f.panel(x,1.28+i*1.41,.69,1.31,.123,i===2?'#673d32':glass);
    for (const x of [2.82,10.4]) for (const y of [1.86,4.05]) light(f,x,y,.94,1.18,1);
}
function verdiEnd(f) {
    // Three small square vent blocks, no regular apartment windows.
    const x=f.w*.565;
    // The two fascia strips follow the 2 m gable within the roof envelope.
    for(const end of [0,f.w]) f.line(end,f.H-.075,f.w/2,f.H+1.92,.143,.125,'#94342a');
    f.band(f.w/2,.18,f.w,.36,.035,'#918b80');
    for(const y of [1.7,4.9,8.1]) {
        f.band(x,y,.79,.72,.053,'#b9ad96');
        for(let i=-1;i<=1;i++) for(let j=0;j<3;j++)
            f.panel(x+i*.21,y+.082+j*.202,.138,.137,.072,'#494540');
    }
    f.band(x-2.56,3.23,.96,.625,.402,'#b4b2a7');
    for(let i=0;i<6;i++) f.panel(x-2.48,3.33+i*.064,.58,.034,.412,'#73716e');
}
function courtEnd(f) {
    // Rear building framed by the two street gables. Recessed glazing
    // behind the solid brown balcony aprons.
    const x=f.w/2;
    for(let i=0;i<3;i++) {
        const y=.23+3.1*i;
        f.panel(x,y+.63,8.74,1.87,.025,dark);
        for(const dx of [-3.07,-1.07,1.07,3.07]) light(f,x+dx,y+.77,1.85,1.61,2);
        f.box(x,y+.17,9.01,.68,.63,.127,'#594038');
        f.box(x,y+.83,9.05,.066,.646,.16,bronze);
        f.box(x,y,9.01,.179,.67,.69,'#b09c89');
    }
}
export function barbuWall(mb,b,k,wallCol,y0,h) {
    const site=sites[b.sourceId], draw=site?.draw[k];
    if (draw===verdiEnd && (b.roofProfile?.shape!=='gabled' || b.roofProfile.riseM!==2 || b.sourceRoofColour)) return false;
    if (!draw || b.ring?.length!==site.points.length || b.minH>0 || b.overlapCut ||
        b.holes?.length || b.passages?.length || y0!==.18 || !(Math.abs(h-site.h)<.001) ||
        !site.points.every((p,i)=>near(p,b.ring[i]))) return false;
    // These packed rings run north to south along the east side. Reverse
    // each edge to place the balcony and sill depths on the street side.
    const a=b.ring[k+1], c=b.ring[k];
    const f=streetFrame(mb,a,c,y0,0,h), n=(c[0]-a[0])/f.w, m=(c[1]-a[1])/f.w;
    mb.wall(...a,...c,y0,h,-m,n,wallCol);
    draw(f);
    return true;
}
