// Avenue Bellevue north court. Local surveyed geometry and photographs in
// research/bellevue-fountain28.md. No textured quads or external artwork.
import { rgb } from './geobuild.js';
import { triangulate } from './triangulate.js';
import { ringArea, insideRing } from './building-parts.js';

const tau = Math.PI*2, paving=.176;
const limestone=rgb('#d3cec1'), water=rgb('#495652'), jet=rgb('#242426');
const rim=rgb('#a6a396'), iron=rgb('#714235'), metal=rgb('#747574');
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function outline(x,z,w,d,a,n=24) {
    const u=Math.cos(a), v=Math.sin(a);
    return Array.from({length:n},(_,i)=>{
        const s=w*Math.cos(tau*i/n), t=d*Math.sin(tau*i/n);
        return [x+s*u-t*v,z+s*v+t*u];
    });
}
function slab(m,p,y,top,col,cap=col) {
    const sign=Math.sign(ringArea(p));
    for(let i=0;i<p.length;i++) {
        const [x,z]=p[i], [u,v]=p[(i+1)%p.length], k=sign/Math.hypot(u-x,v-z);
        m.wall(x,z,u,v,y,top,(v-z)*k,(x-u)*k,col);
    }
    const {pts,tris}=triangulate(p);
    m.flatPoly(pts,tris,top,cap);
}

const plaza=[[-593.79,-411.1],[-594.95,-414.9],[-595.05,-420.5],[-595.24,-424.1],[-594.25,-430.3],[-593.51,-433.6],
    [-589.3,-435],[-580.6,-437],[-574,-437.2],[-571,-436.5],[-568.7,-433.1],[-568.6,-429.8],
    [-575.6,-424.88],[-576.84,-426],[-580.4,-423.3],[-583.99,-419.94],[-582.98,-418.83],
    [-591.5,-409.2],[-595.8,-402.9],[-596.6,-402.4]];
function courtPaving(m) {
    const {pts,tris}=triangulate(plaza);
    m.flatPoly(pts,tris,paving,rgb('#c9c5ba'));
    // The contrast rows rotate diagonally across the entrance. Each of the
    // darker pavers is fully contained in the plaza, clear of the road.
    const colours=['#999891','#a7a6a0','#b6b5b0','#d7d2c6','#e4dfd5'].map(rgb);
    for (let j=-37;j<=37;j++) for(let i=-30;i<=30;i++) {
        const k=Math.abs(i*149+j*71+i*j*13);
        if(k%5>1) continue;
        const x=-585+.544*i+.195*j, z=-421+.314*i-.338*j;
        const p=[[x-.17,z-.31],[x+.35,z-.01],[x+.17,z+.31],[x-.35,z+.01]];
        if(p.every(v=>insideRing(v,plaza))) m.flatQuad(...p.flat(),paving+.012,colours[(k%7)%5]);
    }
}

function foliage(m,cx,cz,y,w,d,flowers) {
    const palette=['#70833e','#53682f','#345532','#647039','#859550'].map(rgb);
    for(let i=0;i<(flowers?120:52);i++) {
        const u=i*2.4, k=.9*Math.sqrt((i+.4)/(flowers?120:52)), x=cx+w*k*Math.cos(u), z=cz+d*k*Math.sin(u);
        const s=.22+.17*Math.cos(i*2), top=y+.16+s*.53;
        for(let j=0;j<3;j++) {
            const a=u+j*2.094, dx=.36*Math.cos(a), dz=.36*Math.sin(a);
            m.face3([x+dz*.55,y,z-dx*.55],[x+dx,top,z+dz],[x-dz*.55,y,z+dx*.55],
                palette[(i+j)%5],[dx,1,dz]);
        }
        if(flowers && i>69 && i%3) {
            const c=rgb(i%2?'#a53021':'#c7332d');
            for(let j=0;j<5;j++) {
                const point=v=>[x+.09*Math.cos(v*tau/5),top,z+.09*Math.sin(v*tau/5)];
                m.face3(point(j),point(j+1),[x,top+.064,z],c,[0,1,0]);
            }
        }
    }
}

// Tubular steel, tapered towards each return. Vary the static highlights
// along both bends, using the shared solid mesh instead of a reflection pass.
function loops(m,x,z) {
    const axis=[.911,.412], n=42, sides=8;
    const polish=['#636869','#dbdbd6','#f6f2e4','#85898a','#505759','#efede1','#aaa8a1','#464342'].map(rgb);
    function loop(small) {
        const centre=(a)=>{
            const u=(small ? .89 : 1.63)*Math.cos(a)-(small ? .14 : 0);
            const y=2.55+(small ? .92 : 1.68)*Math.sin(a)+u*.21;
            const v=(small?-.4:.28)*Math.sin(a)+(small ? .29 : -.16)*Math.cos(a);
            return [x+axis[0]*u-axis[1]*v,y,z+axis[1]*u+axis[0]*v];
        };
        const section=(a,j)=>{
            const [u,h,v]=centre(a), b=tau*j/sides;
            const r=(small ? .063 : .087)*(1+.32*Math.sin(a+.44));
            const t=r*Math.cos(b)*Math.cos(a), s=r*Math.sin(b);
            return [u+axis[0]*t-axis[1]*s,h+r*Math.cos(b)*Math.sin(a),v+axis[1]*t+axis[0]*s];
        };
        for(let i=0;i<n;i++) for(let j=0;j<sides;j++) {
            const a=tau*i/n, b=tau*(i+1)/n, p=section(a,j);
            const col=polish[(j+Math.round(1.6*Math.sin(a*2))+8)%8];
            m.face4(p,section(b,j),section(b,j+1),section(a,j+1),col,p.map((v,k)=>v-centre(a)[k]));
        }
        return centre;
    }
    const outer=loop(false), inner=loop(true);
    function tie(a,b) {
        const p=(u,i)=>[u[0]+.039*Math.cos(i*Math.PI/2),u[1],u[2]+.039*Math.sin(i*Math.PI/2)];
        for(let i=0;i<4;i++) {
            const A=p(a,i), B=p(a,i+1);
            m.face4(A,B,p(b,i+1),p(b,i),metal,[(A[0]+B[0])*.5-a[0],0,(A[2]+B[2])*.5-a[2]]);
        }
    }
    const low=outer(4.54);
    tie([low[0],.39,low[2]],low);
    for (const t of [1.2,4.54]) tie(outer(t),inner(t));
}

function planter(m) {
    // The aerial separates the tilted ring in the southern planting from
    // the dark, low fountain and the pale seating to its north.
    const x=-593.72,z=-417.14;
    slab(m,outline(x,-418.05,2.47,3.51,.31),.02,.38,rim,limestone);
    slab(m,outline(x,-418.05,2.21,3.18,.31),.38,.418,jet,water);
    foliage(m,x,-418.05,.419,2.23,3.06,true);
    loops(m,x,z);
}

const grates=[[-584.8,-424.7],[-582.5,-426.8]];
function sapling(m,x,z,turn) {
    m.box(x,paving+.014,z,.79,.022,.79,-.52,jet);
    for (let i=-4;i<=4;i++) m.box(x+i*.07,paving+.037,z+i*.04,.023,.022,.71,-.52,metal);
    slab(m,outline(x,z,.061,.061,0,6),paving+.042,3.47,rgb('#775542'));
    for(let i=0;i<19;i++) {
        const a=turn+i*2.396, v=.61+.25*Math.sin(i*1.9), dx=Math.cos(a)*v,dz=Math.sin(a)*v;
        const u=x+dx, w=z+dz, y=2.31+i*.135;
        const lo=[x,Math.min(y-.59,3.18),z];
        m.face3(lo,[u,y,w],[x+.04,lo[1],z-.03],iron,[0,1,.5]);
        for(let j=0;j<5;j++) {
            const t=a+j*1.256;
            const p=[u+Math.cos(t)*.27,y+.17*Math.sin(t),w+Math.sin(t)*.27];
            const A=[p[0]+.16*Math.sin(t),p[1]-.11,p[2]-.16*Math.cos(t)];
            const c=rgb(['#879945','#5a772d','#789336'][j%3]);
            m.face3([u,y,w],A,p,c,[.1,.75,.5]);
            m.face3([u,y,w],p,A,c,[-.1,-.75,-.5]);
        }
    }
}

function fountain(m) {
    const pool=[[-594.6,-433.7],[-591.4,-435.4],[-586.1,-436.4],[-581.6,-435.7],
        [-577.8,-434.2],[-576.5,-433.3],[-578.3,-432.8],[-582.8,-433.3],
        [-586.1,-433.4],[-588.2,-433.1],[-590.1,-432],[-591.1,-430.3],
        [-591.4,-428.3],[-591.9,-426.6],[-593.1,-425.5],[-595.7,-425],[-596,-427.8]];
    slab(m,pool,paving,.33,rim,limestone);
    const inner=pool.map(p=>mix(p,[-590,-432],.042));
    slab(m,inner,.33,.348,water);
    const box=[[-594,-433.3],[-589.8,-435.2],[-586.1,-435.9],[-582,-435.35],
        [-579,-434],[-583.7,-434.22],[-586.4,-434.38],[-589,-433.74],
        [-590.8,-432.6],[-591.84,-430.4],[-592.24,-428.2],[-593.2,-426.8],[-595,-426.2],[-595,-428.6]];
    slab(m,box,.348,.81,iron,rgb('#475238'));
    foliage(m,-593.42,-430.05,.816,1.15,2.65,false);
    foliage(m,-586.61,-435,.816,2.41,.65,false);
    foliage(m,-591.84,-433.19,.816,1.36,.81,false);
    // Curved pale seat around the low triangular basin. The anonymous OSM
    // artwork point is on this curve, roughly 13 m from the other island.
    const curve=[[-590.52,-425.84],[-590.96,-427.78],[-590.88,-429.94],
        [-590.38,-431.1],[-589.35,-432.1],[-587.84,-432.58],[-586.58,-432.62],
        [-584.38,-432.28],[-582.9,-431.74]];
    const stripe=curve.concat(curve.toReversed().map(a=>mix(a,[-586.73,-429.05],.18)));
    slab(m,stripe,paving,.49,rim,limestone);
    const oval=[[-588.5,-428.7],[-588.32,-429.48],[-587.79,-430.09],
        [-586.96,-430.22],[-585.54,-429.92],[-584.71,-429.55],
        [-584.71,-429.12],[-585.86,-428.56],[-587.11,-428.31],[-588.23,-428.43]];
    slab(m,oval,paving,.37,jet,rgb('#3e4142'));
    slab(m,oval.map(p=>mix(p,[-586.72,-429.25],.14)),.37,.386,rgb('#2c3032'));
}

export function avenuePlaza(env,source,rec) {
    if (source.id!=='n12103606930' || source.form!=='sculpture' || source.material!=='metal' ||
        source.name || source.heightM || Math.hypot(source.x+590.8774,source.z+429.9364)>.012) return false;
    const fixtures=[
        [source.x,source.z,.42,.49],[-590.64,-427.8,.44,.49],[-589.75,-431.39,.47,.49],[-587.67,-432.26,.44,.49],
        [-586.84,-429.24,1.05,.39],[-585.6,-429.4,.64,.39],
        [-593.72,-417.14,2.19,4.46],[-593.26,-419.62,1.52,.65],[-594.64,-415.8,1.02,.65],
        [-593.68,-428.07,1.97,.9],[-593.12,-431.38,1.93,.9],[-590.7,-433.67,1.41,.9],
        [-587.5,-434.82,1.24,.9],[-584.68,-434.91,1.06,.9],[-581.8,-434.43,.89,.9],
        ...grates.map(([x,z])=>[x,z,.1,3.47])
    ];
    if (fixtures.some(([x,z,r])=>env.blocked(x,z,r))) return false;
    const m=env.cellOf(source.x,source.z).solid;
    courtPaving(m);
    fountain(m);
    planter(m);
    grates.forEach(([x,z],i)=>sapling(m,x,z,i));
    for(const [x,z,r,h] of fixtures) env.addCollider(x,z,r,h,rec);
    return true;
}
