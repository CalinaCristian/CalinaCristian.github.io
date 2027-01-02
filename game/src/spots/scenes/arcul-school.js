// Observed elevations and their limits are in research/arcul-school.md.
// The surveyed wing, northwest return and detached outbuilding remain
// separate OSM solids with their original level counts and terrain datums.
const plans = {
    w1077209818: ['school', 2, principal, [[277.1,215.4],[288.4,211.4],[305.5,259.2],[294.2,263.3],[278.7,219.8]]],
    w1077209819: ['school', 2, northwest, [[251.5,192.2],[260.8,189.1],[262.2,193.1],[267.6,209],
        [274.1,206.8],[277.1,215.4],[278.7,219.8],[262.8,225.2]]],
    w1077209822: ['yes', 1, outbuilding, [[303.4,187.5],[312.5,184.4],[322.3,212.8],[313.2,215.9]]],
};

export function schoolElevation(b) {
    const plan = plans[b.id];
    if (!plan || b.k !== plan[0] || b.lv !== plan[1] || b.estimatedHeight != null || b.estimatedRoof ||
        b.c || b.mat || b.poly?.length !== plan[3].length ||
        !plan[3].every(([x,z],i) => b.poly[i][0] === x && b.poly[i][1] === z)) return null;
    return plan[2];
}

const red = '#893e38', dark = '#69312d', trim = '#f1ead8', glass = '#41484a';
function belts(f,h) {
    f.panel(0,f.w,f.bottom,1.07,red);
    f.panel(0,f.w,h-.63,h,red);
    f.box(0,f.w,h-.72,h-.615,.05,.14,trim);
    f.box(0,f.w,1,1.09,.04,.09,dark);
}

// The broad classroom lights have a high transom and white plaster panels
// between the two tiers. Narrow vertical red strips separate the bays.
function classroom(f,h,n) {
    const span = f.w/n, w = span*.73;
    const bays = Array.from({length:n},(_,j) => [(j+.5)*span,w,glass,3]);
    for (const [lo,hi,y,t] of [[1.07,3.89,1.58,3.38],[3.89,h-.63,4.41,h-.87]]) {
        f.row(lo,hi,y,t,bays);
        for (const [x] of bays) f.panel(x-w/2,x+w/2,t-.5,t-.425,trim,-.107);
    }
    for (let j=0;j<n;j++) {
        const x=j*span;
        f.panel(x+.1,x+span-.1,3.51,4.26,trim,.016);
        if (j) f.box(x-.083,x+.083,1.06,h-.70,.051,.149,red);
    }
}

function entrance(s,f,h) {
    const {w,box,panel,at} = f;
    const l=.39, r=w-.39, spring=3.11, rise=.91;
    // The building datum follows the highest ground under the whole 51 m
    // wing. Start the flight at this door's pavement, even on a slope.
    const [x,,z]=at(w/2,0);
    const pavement=s.ground.heightAt(x,z)-s.datum;
    const steps=Math.max(6,Math.ceil((1.07-pavement)/.18)), depth=steps*.24;
    const arch = (i,d=0) => at(w/2-(r-l)/2*Math.cos(i*Math.PI/12),spring+rise*Math.sin(i*Math.PI/12),d);
    panel(0,l,s.bottom,1.07,red);
    panel(r,w,s.bottom,1.07,red);
    panel(0,l,1.07,4.28); panel(r,w,1.07,4.28);
    for (const x of [l,r]) {
        const j=[at(x,s.bottom),at(x,s.bottom,-depth),at(x,spring,-depth),at(x,spring)];
        s.batch.quad(...(x===l?j:j.reverse()),'#af8456');
        box(x-.22,x+.22,spring-.14,spring,.049,.14,trim);
    }
    for (let i=0;i<12;i++) {
        const a=arch(i),b=arch(i+1),u=arch(i,-depth),v=arch(i+1,-depth);
        s.batch.quad(a,b,[b[0],s.datum+4.28,b[2]],[a[0],s.datum+4.28,a[2]],s.col);
        s.batch.quad(a,u,v,b,'#b28b64');
        s.batch.quad(at((w/2)-(r-l)/2*Math.cos(i*Math.PI/12),spring,-depth),
            at((w/2)-(r-l)/2*Math.cos((i+1)*Math.PI/12),spring,-depth),v,u,'#4d4037');
        s.batch.rod(arch(i,.06),arch(i+1,.06),.103,trim,'concrete',6);
    }
    panel(l,r,1.07,spring,'#513b32',-depth);
    for (const x of [l+.35,w/2+.06]) panel(x,x+(r-l)/2-.42,1.44,2.94,'#292625',-depth+.03,'glass');
    for (let i=0;i<steps;i++) box(l,r,s.bottom,pavement+(1.07-pavement)*(i+1)/steps,
        -(i+.5)*depth/steps,depth/steps,i%2?'#b4a38b':'#bfae97');
    f.row(4.28,h-.63,4.61,h-.86,[[w/2,1.66,glass,3]]);
    f.panel(w/2-.83,w/2+.83,h-1.37,h-1.29,trim,-.107);
    box(.05,w-.05,4.08,4.71,.079,.20);
    box(0,w,4.02,4.12,.105,.29,trim);
    for (const x of [w*.33,w*.67]) for (const sign of [-1,1])
        s.batch.rod(at(x-.29*sign,4.22,.19),at(x+.29*sign,4.55,.19),.053,trim,'concrete',5);
}

function principal(s,wall) {
    const {p,height:h} = s;
    s.solid(p,h,'flat','#c7b6a5');
    // Looking east, the three narrower window axes are to the right of
    // the long repeated lights. The arcade is set back behind the south corner.
    const split = t => p[4].map((v,i)=>v+(p[3][i]-v)*t);
    const a=split(.735), b=split(.915);
    const long=wall(s,p[4],a), end=wall(s,a,b), door=wall(s,b,p[3]);
    belts(long,h); classroom(long,h,10);
    const bays=[.34,.535,.73].map(t=>[t*end.w,.96,glass,2]);
    end.row(s.bottom,1.07,.35,.84,bays,red);
    end.row(1.07,3.89,1.58,3.38,[[.8,.4,glass,1],...bays]);
    end.row(3.89,h-.63,4.41,h-.87,bays);
    for (const [x] of bays) {
        end.panel(x-.49,x+.49,3.58,4.18,trim,.02);
        for(const y of [2.87,h-1.37])end.panel(x-.48,x+.48,y,y+.075,trim,-.107);
    }
    end.panel(0,end.w,h-.63,h,red);
    end.box(0,end.w,h-.72,h-.615,.05,.14,trim);
    for(const x of [.13,end.w-.16])end.box(x-.05,x+.05,.07,h-.66,.08,.12,dark);
    door.panel(0,door.w,h-.63,h,red);
    door.box(0,door.w,h-.72,h-.615,.05,.14,trim);
    entrance(s,door,h);
    for (const i of [0,1,2,4]) {
        const f=wall(s,p[(i+1)%p.length],p[i]);
        belts(f,h);
        if (i===0 || i===4) f.panel(0,f.w,1.07,h-.63);
        else {
            const count=i===2?4:12;
            const windows=Array.from({length:count},(_,j)=>[(j+.5)*f.w/count,1.52,glass,2]);
            f.row(1.07,3.89,1.58,3.38,windows);
            f.row(3.89,h-.63,4.41,h-.87,windows);
            for (const [x,w] of windows) for(const y of [2.87,h-1.37])
                f.panel(x-w/2,x+w/2,y,y+.075,trim,-.107);
        }
    }
}

function northwest(s,wall) {
    const {p,height:h}=s;
    s.solid(p,h,'flat','#686a67');
    for(let i=0;i<p.length;i++){
        const f=wall(s,p[(i+1)%p.length],p[i]);
        belts(f,h);
        if (i===7 || i===6) classroom(f,h,i===7?10:5);
        else f.panel(0,f.w,1.07,h-.63);
    }
}

function outbuilding(s,wall) {
    const {p,height:h}=s;
    const side=(i,j,t)=>p[i].map((v,k)=>v+(p[j][k]-v)*t);
    const l=t=>side(0,3,t), r=t=>side(1,2,t);
    for (const [a,b,col] of [[0,.36,'#596865'],[.36,.73,'#af5545'],[.73,1,'#6a6b66']])
        s.batch.flat([l(a),r(a),r(b),l(b)],s.datum+h,col);
    s.sections.push({ring:p,h});
    for(let i=0;i<p.length;i++){
        const f=wall(s,p[(i+1)%p.length],p[i]);
        if(i===3) f.row(s.bottom,h,1.06,2.69,[[.51*f.w,1.33],[.84*f.w,1.2]]);
        else f.panel(0,f.w,s.bottom,h);
    }
}
