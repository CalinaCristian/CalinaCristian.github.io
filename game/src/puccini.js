// East of Giacomo Puccini, viewed across the vacant plot. See research/puccini.md.
import { streetFrame } from './mosilor-yard.js';
import { roofFromFaces } from './dinamo-north.js';
import { rgb } from './geobuild.js';

const dishHouse=[[-103.186,138.626],[-86.765,140.938],[-88.187,151.017],[-104.609,148.717]];
const iron='#57504a', glass='#474e53', stone='#b1a292', plaster='#ddd9d4', trim='#776860';
const panelWhite='#ded9d1';
function fits(b,ring) {
    return !b.minH && !b.assembly && !b.holes?.length && !b.passages?.length &&
        !b.overlapCut && b.ring?.length===ring.length &&
        ring.every(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])<.002);
}
function window(f,x,y,w,h,n=1) {
    f.panel(x,y,w,h,.025,'#433832');
    f.panel(x,y+.043,w-.08,h-.086,.044,panelWhite);
    const pitch=(w-.09)/n;
    for(let i=0;i<n;i++)
        f.panel(x+(i-(n-1)*.5)*pitch,y+.102,pitch-.075,h-.19,.063,glass);
    f.band(x,y-.044,w+.17,.08,.124,stone);
}
function dish(mb,f,x) {
    // A small concave metal reflector facing the open north side.
    const {p}=f, centre=p(x,9.18,-1.46), rim=rgb('#8f8d8b'), back=rgb('#676363');
    const at=i=>{
        const a=i*Math.PI/8;
        return p(x+.58*Math.cos(a),9.19+.58*Math.sin(a),-1.32-.135*Math.sin(a));
    };
    f.box(x,8.47,.071,.93,-1.463,.072,iron);
    f.box(x,9.12,.068,.072,-1.34,.2,iron);
    for(let i=0;i<16;i++) {
        mb.face3(centre,at(i),at(i+1),rim,[0,0,-1]);
        mb.face3(centre,at(i),at(i+1),back,[0,0,1]);
    }
    f.box(x,9.12,.095,.095,-1.059,.31,iron);
}

// A west attic bay interrupts the north slope. Its roof and the five
// surrounding pitches partition the original ring without stacked planes.
export function pucciniHouse(mb,b,col,y0) {
    const roof=b.roofProfile;
    if (b.sourceId!=='w422575442' || y0!==.18 || b.h!==8.7 ||
        b.sourceColour || b.sourceRoofColour || roof?.shape!=='hipped' ||
        roof.eavesM!==6.4 || !fits(b,dishHouse)) return null;
    const H=6.4, top=8.48, end=.33, depth=.31;
    const wall=(k,colour)=>{
        const a=b.ring[(k+1)%4], z=b.ring[k];
        const f=streetFrame(mb,a,z,y0,0,H);
        f.panel(f.w/2,y0,f.w,H-y0,0,colour);
        f.band(f.w/2,y0,f.w,.37,.043,'#908477');
        return f;
    };
    const north=wall(0,col), east=wall(1,plaster);
    const west=wall(3,col), south=wall(2,plaster);
    const w=north.w,split=w*(1-end);
    north.panel(2.16,y0,4.32,H-y0,.012,plaster);
    for (const y of [1.17,4.21]) {
        for(const x of [4.74,5.92])window(north,x,y,.78,1.3);
        window(east,east.w*.48,y,.97,1.39);
        // The rear and west openings are estimates behind foliage.
        for(const x of [2.3,5.3,8.1])window(west,x,y,1.21,1.49,2);
        for(const x of [2.14,6.2,10.5,14.52])window(south,x,y,1.8,1.55,2);
    }
    for(const f of [east,south])
        f.band(f.w/2,H-.145,f.w+.19,.15,.278,iron);
    north.band(split/2,H-.145,split+.22,.15,.278,iron);
    const span=w-split, cx=w-span/2;
    north.band(4.27,.31,.083,H-.32,.142,'#7b746a');
    for (let y=.74;y<H-.1;y+=1.76) north.band(4.27,y,.13,.053,.158,'#4f4a43');
    north.band(8.91,2.96,.19,.33,.148,'#393936');
    north.band(8.91,3.04,.248,.22,.21,'#817869');
    north.line(9.02,3.25,split-.04,H-.32,.025,.044,iron);
    north.panel(cx,H,span,top-H,0,col);
    north.band(cx,top-.126,span+.47,.126,.39,iron);
    north.band(cx,top-.235,span+.19,.109,.235,trim);
    window(north,cx,6.57,3.72,1.4,3);
    dish(mb,north,w-1.31);

    // Use bilinear interpolation because the surveyed corners differ from
    // a perfect rectangle by a few millimetres.
    function at(u,v,y) {
        const [a,z,c,d]=b.ring;
        const mix=i=>(1-v)*(a[i]+u*(z[i]-a[i]))+v*(d[i]+u*(c[i]-d[i]));
        return [mix(0),y,mix(1)];
    }
    const faces=[], tile=rgb('#6a574c'), colours=[];
    function quad(a,b,c,d,colour=tile) {
        faces.push([a,b,c],[a,c,d]);
        colours.push(colour,colour);
    }
    const left=at(end,.5,b.h),right=at(1-end,.5,b.h);
    const a=at(0,0,top), c=at(end,0,top), d=at(end,depth,top), e=at(0,depth,top);
    const low=at(end,0,H), shoulder=at(end,depth,H+2*(b.h-H)*depth),corner=at(0,depth,H);
    const ne=at(1,0,H),se=at(1,1,H),sw=at(0,1,H);
    quad(a,c,d,e,rgb('#544943'));
    quad(low,ne,right,left);
    quad(sw,se,right,left);
    quad(corner,sw,left,shoulder);
    faces.push([ne,se,right]);
    colours.push(tile);
    const walls=[[at(0,0,H),a,e,corner],[c,low,shoulder,d],[e,d,shoulder,corner]];
    const wallNormals=[[-1,0,0],[1,0,0],[0,0,1]];
    return {...roofFromFaces(faces,walls,wallNormals,5.1),colours};
}

const pair=[[-119.823,126.813],[-124.153,156.707],[-134.616,155.196],[-130.294,125.301]];
function paired(b) {
    return b.sourceId==='w39348926' && !b.sourceColour && !b.sourceRoofColour &&
        b.roofProfile?.shape==='hipped' && b.roofProfile.eavesM===6.4 &&
        Math.abs(b.h-8.25145)<.001 && fits(b,pair);
}

// Blank end visible between the billboard and the avenue, with its
// surveyed northern tone fading into the shaded unobserved lower wall.
export function pucciniEnd(mb,b,k,col,tone,y0,h) {
    if (k!==3 || !tone || y0!==.18 || h!==6.4 || !paired(b)) return false;
    const a=b.ring[0],z=b.ring[3],dx=z[0]-a[0],dz=z[1]-a[1],L=Math.hypot(dx,dz);
    const nx=-dz/L,nz=dx/L;
    mb.wall(...a,...z,y0,3.11,nx,nz,col);
    const first=mb.vc;
    for(const y of [3.11,h])for(const p of [a,z])
        mb.v(p[0],y,p[1],nx,0,nz,0,0,y===h?rgb(tone):col);
    mb.tri(first,first+1,first+3);
    mb.tri(first,first+3,first+2);
    return true;
}

// The two hips share the middle of the ridge. Split the long slopes at the
// change of covering without cutting the OSM outline or adding a party wall.
export function pucciniRoof(b,mb) {
    if (!paired(b)) return null;
    const faces=[], colours=[], red=rgb('#95523e'), umber=rgb('#866a56');
    const [a,d,c,z]=b.ring, H=b.h;
    const point=(a,b,t,h)=>[a[0]+(b[0]-a[0])*t,h,a[1]+(b[1]-a[1])*t];
    const middle=(a,b)=>[.5*(a[0]+b[0]),.5*(a[1]+b[1])];
    const north=middle(a,z),south=middle(d,c);
    const p=point(north,south,.174,H), q=point(north,south,.51,H), r=point(north,south,.826,H);
    const cap=(a,b,c,col)=>{faces.push([a,b,c]);colours.push(col);};
    cap(point(a,z,0,6.4),point(z,a,0,6.4),p,red);
    cap(point(d,c,0,6.4),point(c,d,0,6.4),r,umber);
    for(const [lo,hi] of [[a,d],[z,c]]) {
        const x=point(lo,hi,0,6.4),y=point(lo,hi,.51,6.4),w=point(lo,hi,1,6.4);
        cap(x,y,q,red);
        cap(x,q,p,red);
        cap(y,w,r,umber);
        cap(y,r,q,umber);
    }
    for(let i=0;i<4;i++){
        const f=streetFrame(mb,b.ring[(i+1)%4],b.ring[i],.18,0,6.4);
        f.band(f.w*.5,6.242,f.w+.195,.151,.188,iron);
    }
    return {...roofFromFaces(faces,[],[],5.29),colours};
}

const four=[[-109.296,187.035],[-95.178,188.758],[-96.473,199.338],[-110.591,197.615]];
// Puccini 4. A former resident identifies the semibasement, two similar
// lower floors and the long tiled balcony on the top floor. The openings
// and exact dimensions are approximations. Leave the wall colour estimated.
export function pucciniFour(mb,b,k,col,y0,h) {
    if (b.sourceId!=='w39349691' || k!==3 || y0!==.18 || h!==11.7 ||
        b.levels!==3 || b.sourceColour || b.roofProfile?.shape!=='hipped' || !fits(b,four)) return false;
    const f=streetFrame(mb,b.ring[0],b.ring[3],y0,0,h),x=f.w*.5;
    f.panel(x,y0,f.w,h-y0,0,col);
    f.band(x,y0,f.w,1.13,.064,stone);
    f.band(x,1.3,f.w,.138,.147,panelWhite);
    for(const u of [1.65,x,f.w-1.65]){
        f.panel(u,.54,1.34,.59,.082,iron);
        for(const dx of [-.31,.31]) f.panel(u+dx,.595,.54,.47,.093,glass);
        for(const y of [2.19,5.62]){
            window(f,u,y,2.17,1.94,3);
            f.band(u,y+1.98,2.34,.097,.139,plaster);
        }
        window(f,u,8.38,1.97,2.53,2);
    }
    f.band(x,11.48,f.w+.24,.207,.24,iron);
    f.box(x,8.07,f.w-.24,.201,.949,.963,stone);
    f.box(x,8.27,f.w-.36,.75,.891,.18,col);
    for(const u of [.27,f.w-.27]) f.box(u,8.27,.18,.75,.71,.721,col);
    f.box(x,9.02,f.w-.26,.089,.942,.281,'#844031');
    const count=45, pitch=(f.w-.26)/count;
    for(let i=0;i<count;i++)
        f.box(.13+pitch*(i+.5),9.103,pitch-.016,.057,.964,.298,i%3?'#a35b48':'#b16d51');
    return true;
}

const fifteen=[[-92.159,233.144],[-91.237,225.109],[-70.47,227.476],[-71.392,235.511]];
// The two eyebrows are on the long south pitch. Read both edges of each
// curved cap from the live hipped surface so the rear taper meets the slope.
export function rahmaninovDormers(mb,b,roof) {
    if (b.sourceId!=='w39349693' || b.sourceRoofColour || b.roofProfile?.shape!=='hipped' ||
        b.roofProfile.eavesM!==6.86 || !roof?.heightAt || !fits(b,fifteen)) return false;
    const f=streetFrame(mb,b.ring[0],b.ring[3],.18,0,6.86);
    function on(x,d) {
        const [a,,z]=f.p(x,0,-d);
        return roof.heightAt(a,z);
    }
    if(!(on(8,2.65)>on(8,.69)+.7))return false;
    for(const [x,r] of [[7.23,1.57],[11.23,1.21]]) {
        let prev;
        for(let j=0;j<=12;j++){
            const u=x+r*(j/6-1),y=on(u,.69),back=on(u,2.65);
            const rise=.038+.79*Math.sin(Math.PI*j/12);
            const next=[f.p(u,y-.012,-.69),f.p(u,y+rise,-.69),f.p(u,back-.025,-2.65)];
            if(prev) {
                f.quad(prev[0],next[0],next[1],prev[1],j<=2||j>=11?'#8b4c37':'#514138');
                f.surface(prev[1],next[1],next[2],prev[2],'#ad694a',0,1,0);
            }
            prev=next;
        }
    }
    return true;
}
