// Strada Amman seen from Cronicarilor 8. Historical observations, inferred
// depths and current aerial checks in research/amman.md.
import { streetFrame } from './mosilor-yard.js';
import { roofFromFaces } from './dinamo-north.js';
import { rgb, shadeRgb } from './geobuild.js';

const houses={
    w183889450:{eaves:9.25,h:11.1,reverse:true,edges:{1:loggia,2:lights,3:garage},
        ring:[[-361.8357,912.7938],[-352.5245,905.0146],[-346.8281,911.5047],[-347.0744,915.5721],[-354.3041,921.6066]]},
    w183889453:{eaves:12.56,h:15.45,reverse:true,edges:{1:party,2:party,3:roundBay},
        ring:[[-370.2889,915.4943],[-364.0602,910.1933],[-361.8357,912.7938],[-354.3041,921.6066],[-360.5328,926.9076]]},
    w183889443:{eaves:9.6,h:11.68,edges:{3:upperArch},
        ring:[[-377.8762,924.3737],[-387.1397,931.7974],[-378.2655,942.8328],[-369.0019,935.4203]]},
    w1100942495:{eaves:6.65,h:8.4,edges:{2:square},
        ring:[[-376.6765,956.1019],[-368.2233,967.3929],[-359.5079,960.8917],[-367.9532,949.6007]]}
};

function matches(b,s) {
    if (!s || !b.reviewedHeight || b.h!==s.h || b.roofProfile?.eavesM!==s.eaves ||
        b.assembly || b.sourceColour || b.minH || b.holes?.length || b.passages?.length ||
        b.overlapCut || s.ring.length!==b.ring?.length) return false;
    // The two projections scale eastings slightly differently.
    const romana=b.ring[0][0]>0;
    return s.ring.every(([x,z],i)=>Math.hypot(
        b.ring[i][0]-x-(romana?1001.214:0), b.ring[i][1]-z+(romana?1789.2252:0))<.01);
}

export function ammanWall(mb,b,k,col,y0,h) {
    const s=houses[b.sourceId], draw=s?.edges?.[k];
    if (!draw || y0!==.18 || h!==s.eaves || !matches(b,s)) return false;
    const a=b.ring[k], end=b.ring[(k+1)%b.ring.length];
    draw(streetFrame(mb,s.reverse?end:a,s.reverse?a:end,y0,0,h),col);
    return true;
}

const stone='#e4dacf', iron='#684736', red='#904534', dark='#362f2c', glass='#474e53';

// Build the opening, lining and back on separate planes. Each row has
// one contiguous reveal for a casement, garage door or deep terrace.
function row(f,c,y,t,x,w,d,n,trim=stone) {
    const {p,panel,surface}=f, a=x-w/2,b=x+w/2;
    if (a>0) panel(a/2,y,a,t-y,0,c);
    if (b<f.w) panel((b+f.w)/2,y,f.w-b,t-y,0,c);
    for (const i of [a,b]) surface(p(i,y,0),p(i,t,0),p(i,t,-d),p(i,y,-d),c,i===a?1:-1,0,0);
    for (const v of [y,t]) surface(p(a,v,0),p(b,v,0),p(b,v,-d),p(a,v,-d),iron,0,v===y?1:-1,0);
    panel(x,y,w,t-y,-d,trim);
    for (let j=0;j<n;j++) panel(a+(j+.5)*w/n,y+.075,w/n-.074,t-y-.15,-d+.024,glass);
}

function arch(f,x,y,r,h) {
    for (const [a,d,c] of [[r+.088,.051,stone],[r,.074,dark]]) {
        f.panel(x,y,2*a,h,d,c);
        for(let j=0;j<8;j++) {
            const pt=i=>f.p(x+a*Math.cos(i*Math.PI/8),y+h+a*Math.sin(i*Math.PI/8),d);
            const middle=f.p(x,y+h,d);
            f.quad(middle,pt(j),pt(j+1),middle,c);
        }
    }
    f.panel(x,y+.04,2*r-.075,h-.08,.092,glass);
    f.band(x,y-.065,2*r+.215,.064,.137,iron);
}

function plain(f,c,y,t) {
    f.panel(f.w/2,y,f.w,t-y,0,c);
}

// 23. The recessed tier wraps the yard. The polygon has a cut corner
// facing the road, where the small lights step up the stair.
function loggia(f,c) {
    const {panel,w,H,low,box,p,surface}=f;
    plain(f,c,low,.41);
    row(f,c,.41,2.96,4.67,4.12,1.17,3,iron);
    plain(f,c,2.96,3.53);
    row(f,c,3.53,5.86,4.71,3.83,1.13,2,dark);
    for (const x of [.59,1.35,2.11]) arch(f,x,4.18,.238,1.14);
    plain(f,c,5.86,6.51);
    row(f,c,6.51,8.72,3.59,4.54,1.23,2,iron);
    plain(f,c,8.72,H);
    panel(6.77,8.02,1.56,.47,.022,iron);
    panel(6.77,8.08,1.42,.35,.045,glass);
    box(w-.18,low,.095,H-low,.153,.106,iron);
    box(4.71,3.11,4.14,.205,.083,.204,'#c5ab88');
    // The terracotta cap over the balcony slopes back to the wall.
    surface(p(2.57,6.22,.37),p(6.88,6.22,.37),p(6.88,6.5,0),p(2.57,6.5,0),'#935c41',0,1,0);
    box(4.725,6.1,4.31,.12,.37,.392,'#af916f');
    box(4.49,8.47,6.65,.61,.167,.205,c);
    f.band(w/2,H-.145,w,.145,.153,iron);
}

function lights(f,c) {
    const {low,H,w}=f;
    let prev=low;
    for (const [y,t,l] of [[1.64,2.79,.54],[4.04,4.48,1.26],[5.27,6.49,.52],[7.93,8.42,1.44]]) {
        plain(f,c,prev,y);
        row(f,c,y,t,w-1.04,l,.17,1,iron);
        prev=t;
    }
    plain(f,c,prev,H);
    f.band(w-.143,low,.109,H-low,.109,iron);
    f.band(w/2,H-.145,w,.145,.153,iron);
}

function garage(f,c) {
    const {low,H,w}=f;
    plain(f,c,low,.28);
    row(f,c,.28,2.79,w-2.49,3.55,.29,0,iron);
    for (let i=0;i<14;i++) f.panel(w-2.49,.325+i*.17,3.4,.031,-.268,dark);
    plain(f,c,2.79,H);
    f.band((w-4.3)/2,low,w-4.3,.325,.027,shadeRgb(c,.74));
    f.band(w/2,H-.145,w,.145,.153,iron);
}

function party(f,c) {
    // The shared wall extends *above* 23's much lower roof. No shutters
    // or glazing in the exposed fire wall.
    plain(f,c,f.low,f.H);
}

function roundBay(f,c) {
    const {p,w,H,low,panel,surface}=f, x=w/2;
    plain(f,c,low,.26);
    row(f,c,.26,2.9,x,w-1.3,.82,4,iron);
    for(const i of [x-1.54,x+1.54]) f.band(i,.26,.36,2.64,.091,c);
    plain(f,c,2.9,9.26);
    // Faceted, shallow convex profile. The front plane is offset from
    // the base even at the tips. Close both ends, top and underside.
    const count=12;
    function point(i,y,d=0) {
        const u=i/count;
        return p(.24+u*(w-.48),y,.084+.79*4*u*(1-u)+d);
    }
    for (let i=0;i<count;i++) {
        const face=(y,t,d,col,a=i,b=i+1)=>f.quad(point(a,y,d),point(b,y,d),point(b,t,d),point(a,t,d),col);
        face(2.91,8.98,0,c);
        face(3,3.12,.035,stone);
        face(5.8,5.93,.035,stone);
        if (i>0 && i<count-1) {
            face(4.05,5.41,.038,'#b6987f');
            face(4.19,5.27,.065,glass,i+.062,i+.938);
        }
        face(6.56,8.63,.024,shadeRgb(c,.74));
        face(6.71,8.42,.044,'#586671',i+.054,i+.946);
        face(8.98,9.38,0,red);
        face(9.14,9.17,.016,'#bb7157');
        face(9.35,9.42,.029,iron);
        for (const [y,up] of [[2.91,-1],[9.38,1]]) {
            const v=j=>p(.24+j*(w-.48)/count,y,0);
            surface(v(i),v(i+1),point(i+1,y),point(i,y),c,0,up,0);
        }
    }
    for (const j of [0,count]) {
        const u=j===0?.24:w-.24;
        surface(p(u,2.91,0),p(u,9.38,0),point(j,9.38),point(j,2.91),c,j?1:-1,0,0);
    }
    plain(f,c,9.26,9.65);
    row(f,c,9.65,11.92,x,5.44,.36,5,stone);
    f.band(x,9.51,5.73,.113,.136,stone);
    for (const u of [x-2.83,x,x+2.83]) f.band(u,9.65,.19,2.27,.107,stone);
    plain(f,c,11.92,H);
    for(const i of [x-2.43,x+2.43]){
        f.box(i,12.07,.89,.37,.317,.34,stone);
        panel(i,12.12,.716,.26,.333,'#8d8984');
    }
}

// The lower floor at 15 is hidden. Model the two tiers next to the hip,
// keeping the interpreted opening behind the tree conservative.
function upperArch(f,c) {
    const {low,H,w}=f;
    plain(f,c,low,3.73);
    row(f,c,3.73,5.71,2.76,1.66,.174,2);
    plain(f,c,5.71,7);
    arch(f,2.76,7.175,.62,1.27);
    row(f,c,7,8.83,5.21,2.86,.144,2);
    plain(f,c,8.83,H);
    f.band(3.76,6.58,6.85,.181,.285,stone);
    f.band(1.28,6.76,.22,H-6.76,.183,stone);
    f.band(1.28,9.16,.43,.19,.235,stone);
    f.band(4.08,6.77,.145,2.04,.061,stone);
    f.band(4.26,8.79,1.28,.089,.114,stone);
    f.band(.48,low,.087,H-low,.149,'#806957');
    f.band(w/2,H-.11,w,.11,.191,'#857968');
}

function square(f,c) {
    const {low,H,w}=f;
    plain(f,c,low,4.21);
    row(f,c,4.21,5.75,w-2.5,1.47,.23,1,iron);
    plain(f,c,5.75,H);
    f.band(w-2.5,4.113,1.68,.091,.146,stone);
    f.band(w-.41,low,.103,H-low,.116,'#79634e');
    f.band(w/2,H-.132,w,.132,.252,dark);
}

// The collision surface is interpolated from the same triangles as the
// visible surfaces. The mansard keeps the OSM vertex on the party edge.
export function ammanRoof(b,mb,wall) {
    if (!matches(b,houses[b.sourceId])) return null;
    const mix=(a,b,t)=>a.map((v,j)=>v+(b[j]-v)*t);
    const pt=([x,z],h)=>[x,h,z];
    const base=b.roofProfile.eavesM;
    if (b.sourceId==='w183889450' && b.roofProfile.shape==='hipped') {
        // The orange roof runs up away from the street, with only a short
        // hip over the yard. Keep the angled corner as an actual edge.
        const [a,e,c,d,g]=b.ring.map(p=>pt(p,base));
        const ridge=t=>mix(mix(e,c,.32),mix(a,g,.32),t);
        const q=ridge(.11),r=ridge(.94);
        q[1]=r[1]=b.h;
        return roofFromFaces([[a,e,q],[a,q,r],[e,c,q],[c,d,q],[d,g,q],[g,r,q],[g,a,r]],[],[],3.1);
    }
    if (b.sourceId!=='w183889453'||b.roofProfile.shape!=='mansard') return null;
    const [a,bk,mid,end,start]=b.ring;
    const section=(t,h,to=mix(end,mid,t/.77))=>[pt(mix(start,a,t),h),pt(to,h)];
    const profile=[section(0,base),section(.084,14.67),section(.46,b.h),section(.77,15.1,mid),section(1,base,bk)];
    const faces=[],walls=[],wallNormals=[];
    for(let i=1;i<profile.length;i++){
        const prev=profile[i-1],curr=profile[i];
        faces.push([prev[0],prev[1],curr[1]],[prev[0],curr[1],curr[0]]);
        for(const j of [0,1]){
            const u=prev[j],v=curr[j],floor=q=>[q[0],base,q[2]];
            // Triangular gable ends use the solid builder directly.
            const normal=j?[.78,0,-.625]:[-.78,0,.625];
            if(i===1)mb.face3(u,v,floor(v),wall,normal);
            else if(i===profile.length-1)mb.face3(u,v,floor(u),wall,normal);
            else {
                walls.push([u,v,floor(v),floor(u)]);
                wallNormals.push(normal);
            }
        }
    }
    for (const x of [.27,.73]) {
        for(const [w,v,h,y,col] of [[.095,.14,.78,.028,iron],[.081,.18,.735,.053,'#354552']]){
            const pos=(t,s)=>{
                const front=mix(...profile[0],t),above=mix(...profile[1],t);
                const p=mix(front,above,s);
                p[1]+=y;
                return p;
            };
            mb.face4(pos(x-w,v),pos(x+w,v),pos(x+w,h),pos(x-w,h),rgb(col),[0,1,0]);
        }
    }
    return roofFromFaces(faces,walls,wallNormals,1.27);
}
