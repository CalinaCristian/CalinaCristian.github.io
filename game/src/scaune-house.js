// Sfânta Muceniță Sofia day centre. ARCEN 4083, see research/scaune-house.md.
// Both scenes retain the mapped lower storeys and use the same photographed
// upper envelope. Coordinates in metres relative to each scene's own datum.
import { rgb, shadeRgb } from './geobuild.js';

export const SCAUNE_ID='w1182204623', SCAUNE_HEIGHT=13;
const visit=[[514.1,-456.9],[510.5,-454.7],[510.7,-453.6],[507,-451.1],[509,-448],[507.9,-447.3],[513.1,-439.5],[514.3,-440.3],[515.1,-440.8],[517.2,-437.7],[526.4,-443.8],[524.3,-446.9],[526,-448.1],[520.8,-455.9],[520.1,-455.5],[518.1,-458.4],[517.8,-458.2],[515.8,-456.9],[515.2,-456.6]];
const drive=[[-241.974,-634.7971],[-245.4876,-632.53],[-245.3048,-631.4298],[-249.0331,-628.9516],[-246.9821,-625.8621],[-248.103,-625.1175],[-242.9517,-617.3716],[-241.7275,-618.1606],[-240.9326,-618.7052],[-238.8419,-615.549],[-229.6443,-621.628],[-231.743,-624.7841],[-230.0339,-625.9177],[-235.2567,-633.7858],[-235.9324,-633.3302],[-237.8879,-636.2863],[-238.2139,-636.0751],[-240.2569,-634.7526],[-240.7815,-634.4081]];
const member=n=>'w118220462'+n;
const same=(a,b)=>a?.length===b.length && b.every(([x,z],i)=>a[i]?.[0]===x && a[i][1]===z);
function reference(p) {
    // Points 19–22 are part corners inside the parent. In the Old Town
    // extract the left wing has no independent record.
    const q=p.concat(p===visit ? [[512.8,-450.5],[518.1,-457.8],[516.1,-456.4]]
        : [[-243.2538,-628.3403],[-237.9197,-635.6306],[-239.9468,-634.2859],[-238.826,-631.452]]);
    const points=(...indices)=>indices.map(i=>q[i]);
    return {
        3:p,4:points(8,9,10,11),5:points(2,3,4,19),
        6:p===visit ? null : points(18,22,14,15,16,17),
        7:points(0,1,2,3,4,5,6,8,11,12,13,14,15,16,20,21,17,18),
        8:points(15,16,17,18,0,1,2,19,4,7,8,11,12,13,14)
    };
}

export function scauneVisitFits(buildings) {
    const refs=reference(visit);
    for (const n of [3,4,5,6,7,8]) {
        const b=buildings.find(v=>v.id===member(n));
        if (n===6) { if (b) return false; continue; }
        if (!b?.backdrop || !same(b.poly,refs[n]) || b.holes?.length ||
            (n===3 ? !b.hasParts || b.k!=='yes' || b.part : !b.part || b.k!=='part') ||
            b.h!==({4:3,7:1,8:3})[n] || b.minH!=null || b.minLv!=null || b.lv!=null ||
            b.estimatedHeight!=null || b.estimatedLevels!=null || b.estimatedRoof || b.roof || b.roofTags || b.roofH!=null) return false;
    }
    return true;
}

export function scauneVolumes(p) {
    if (!same(p,visit) && !same(p,drive)) return [];
    return [{ring:[...p.slice(0,9),...p.slice(11)],top:SCAUNE_HEIGHT},{ring:p.slice(8,12),top:3}];
}

// Match *after* assembly and overlap clipping. The clipped plinth and
// body yield additional pieces. Replace the set atomically or none of it.
export function scauneDrivePlan(records) {
    const members=new Set(records.filter(b=>/^w118220462[3-8]$/.test(b.sourceId)));
    if (!members.size) return;
    const refs=reference(drive),parts={};
    for (const b of members) {
        if (b.passages?.length || b.holes?.length || b.minH || b.underground || b.shrunk || b.canopy) return;
        if (b.derivedFrom!=null) continue;
        const n=Number(b.sourceId.at(-1));
        if (parts[n] || !same(b.ring,refs[n]) || b.levels ||
            b.roofProfile?.heightSource!==([4,7,8].includes(n)?'OSM height':'style estimate') ||
            b.roof!==(n===3?'hipped':'flat') || b.h!==({3:15.512,4:3,5:6.4,6:6.4,7:1,8:3})[n]) return;
        parts[n]=b;
    }
    const base=parts[3];
    if (Object.keys(parts).length!==6 || !base.skip || base.assemblyParts?.length!==3 ||
        ![4,7,8].every(n=>base.assemblyParts.includes(parts[n].i)) ||
        [4,5,6].some(n=>parts[n].skip) || base.assemblyPrimary!==parts[7].i) return;
    const group=parts[4].assembly, cuts=[parts[5].i,parts[6].i];
    if (!group || !group.every(b=>members.has(b)) || ![7,8].every(n=>group.includes(parts[n]))) return;
    for (const b of members) {
        if (b.overlapCutBy?.some(i=>!cuts.includes(i))) return;
        if (b.derivedFrom!=null && (b.skip || (b.derivedFrom===base.i ? !group.includes(b) :
            ![7,8].some(n=>parts[n].i===b.derivedFrom && parts[n].sourceId===b.sourceId &&
                b.overlapCut && b.h===parts[n].h)))) return;
    }
    for (const n of [7,8]) if (parts[n].skip && !parts[n].overlapCutBy?.length) return;
    return {base,members};
}

export function drawScauneDrive({base},mb,collision) {
    const start=mb.ic;
    emitScauneHouse(mb,base.ring);
    for (const {ring,top} of scauneVolumes(base.ring)) {
        const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
        const hw=(Math.max(...xs)-Math.min(...xs))/2,hd=(Math.max(...zs)-Math.min(...zs))/2;
        collision.push({x:Math.min(...xs)+hw,z:Math.min(...zs)+hd,hw,hd,r:Math.hypot(hw,hd),
            poly:ring,holes:[],minH:0,h:top,y0:0,y1:top,angle:0,sourceId:top===3?member(4):SCAUNE_ID});
    }
    return (mb.ic-start)/3;
}

const plaster=rgb('#d4c9bd'),porch=rgb('#cfc4b8'),stone=rgb('#d2c7bc'),grey=rgb('#a09890');
const baseBand=rgb('#645f5d'),sill=rgb('#e2d7c6'),joinery=rgb('#493529'),deep=rgb('#312926');
const pane=rgb('#43444a'), reflection=rgb('#687077'),tile=rgb('#904b3d'),fascia=rgb('#493931');
const mid=(a,b,t=.5)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
const at=([x,z],h)=>[x,h,z];
const up=[0,1,0];

// Both source rings wind clockwise in XZ. Positive depth is toward the viewer.
function face(m,a,b) {
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
    const nx=-dz/L,nz=dx/L,N=[nx,0,nz],yaw=Math.atan2(-dz,dx);
    const pt=(u,y,d=0)=>[a[0]+nz*u+nx*d,y,a[1]-nx*u+nz*d];
    const panel=(u,y,w,h,d,col)=>{
        const p=pt(u-w/2,y,d),q=pt(u+w/2,y,d);
        m.wall(p[0],p[2],q[0],q[2],y,y+h,nx,nz,col);
    };
    const box=(u,y,w,h,d,t,col)=>{
        const [x,,z]=pt(u,y,d+t/2);
        m.box(x,y,z,w,h,t,yaw,col);
    };
    const band=(lo,hi,col)=>panel(L/2,lo,L,hi-lo,0,col);
    const trim=(y,h,d,col)=>box(L/2,y,L,h,-.012,d+.012,col);
    // Shallow masonry arch, dark inset joinery, lintel and vertical panes.
    function window(x,y,w,h,arch=true,bars=1) {
        const r=w/2, spring=y+h-(arch?r:0), inset=.072;
        panel(x,y,w,spring-y,.034,joinery);
        panel(x,y+.07,w-2*inset,spring-y-.07,.052,pane);
        if (arch) {
            const arc=(i,radius,d)=>pt(x+Math.cos(i*Math.PI/10)*radius,spring+Math.sin(i*Math.PI/10)*radius,d);
            for (let i=0;i<10;i++) {
                m.face3(pt(x,spring,.052),arc(i,r-inset,.052),arc(i+1,r-inset,.052),reflection,N);
                for (const [inner,outer,d,c] of [[r-inset,r,.06,joinery],[r,r+.085,.087,sill]])
                    m.face4(arc(i,inner,d),arc(i,outer,d),arc(i+1,outer,d),arc(i+1,inner,d),c,N);
            }
        }
        if (bars>1) for(let j=1;j<=bars;j++)
            panel(x-r+inset+(w-2*inset)*j/(bars+1),y+.075,.018,spring-y-.08,.066,reflection);
        else panel(x,y+.07,.045,spring-y-.105,.069,joinery);
        panel(x,spring-(arch ? .044 : .16),w,.067,.078,joinery);
        box(x,y-.057,w+.17,.066,-.01,.148,sill);
    }
    return {L,pt,panel,box,band,trim,window,N};
}

// Three distinct eave levels. The middle stair bay projects in front of
// the short wings. Each roof stops at the adjoining taller wall.
const eave=7.45, body=10.05, tower=11.65;
function dressed(f,top,bottom,wall=plaster) {
    f.band(bottom,1,baseBand);
    f.band(1,top-1.32,wall);
    f.band(top-1.32,top,grey);
    f.trim(1,.075,.065,stone);
    f.trim(top-.21,.215,.24,fascia);
    f.trim(top-.07,.07,.31,tile);
}
function leftBay(f,bottom) {
    dressed(f,eave,bottom);
    f.panel(f.L/2,2.74,f.L,1.16,.012,baseBand);
    f.trim(3.91,.07,.092,sill);
    f.trim(4.82,.07,.098,sill);
    for (const y of [1.22,4.91]) for (const k of [.28,.72])
        f.window(f.L*k,y,1.02,1.68);
}
function stair(f) {
    const u=f.L/2;
    f.window(u,3.08,1.58,.58,false,6);
    f.window(u,4.16,1.58,2.33,false,8);
    f.window(u,7.04,1.58,3.79,true,8);
    for (const y of [4.63,7.58]) f.panel(u,y,1.55,.082,.08,joinery);
}
function entrance(m,f,bottom) {
    const {L,pt,panel,box,band,N}=f, u=L/2;
    const r=u-.49, spring=3.12, rise=.46;
    if (bottom<0) band(bottom,0,baseBand);
    band(3.96,6.13,porch);
    band(6.13,eave,grey);
    f.trim(3.94,.065,.1,sill);
    f.trim(4.82,.07,.11,sill);
    f.trim(eave-.21,.215,.24,fascia);
    f.trim(eave-.07,.07,.31,tile);
    for (const k of [.32,.68]) f.window(k*L,4.91,1.06,1.68);
    panel(u,4.17,1.17,.495,.044,rgb('#244f82'));
    for (const y of [4.31,4.39,4.53]) panel(u,y,y===4.53 ? .54 : .9,.022,.068,sill);
    // Real shallow opening and soffit. Keep the entrance non-traversable
    // at the mapped building line. The back door is inset into the shell.
    const brick=rgb('#8e5642'), mortar=rgb('#a77760');
    for (const [x,s] of [[u-r,1],[u+r,-1]]) {
        box(x-s*.245,0,.49,spring,-1.6,1.66,brick);
        for(let y=.16;y<spring;y+=.17) panel(x-s*.245,y,.48,.012,.065,mortar);
    }
    // One continuous arch across the porch and two short edge spandrels.
    for (let i=0;i<12;i++) {
        const a=u-r+i*r/6,b=u-r+(i+1)*r/6;
        const y=x=>spring+rise*(1-((x-u)/r)**2);
        m.face4(pt(a,y(a)),pt(b,y(b)),pt(b,3.96),pt(a,3.96),baseBand,N);
        m.face4(pt(a,y(a)),pt(b,y(b)),pt(b,y(b),-1.6),pt(a,y(a),-1.6),deep,[0,-1,0]);
    }
    for(const x of [.245,L-.245]) panel(x,spring,.49,3.96-spring,0,baseBand);
    panel(u,1,r*2,spring+rise-1,-1.6,shadeRgb(porch,.55));
    box(u,1.17,2.05,1.99,-1.596,.08,deep);
    for(const x of [u-.48,u+.48]) panel(x,1.25,.86,1.75,-1.505,pane);
    for(let i=0;i<7;i++) {
        const d=-i*.206;
        panel(u,i*.17,2*r,.17,d,baseBand);
        const y=(i+1)*.17, back=i===6?-1.6:d-.206;
        m.face4(pt(u-r,y,d),pt(u+r,y,d),pt(u+r,y,back),pt(u-r,y,back),stone,up);
    }
}
function churchSide(f,bottom) {
    dressed(f,body,bottom);
    const {L,box}=f;
    for(const y of [4.05,7.13]) {
        for(const k of [.152,.307,.679,.833]) f.window(L*k,y,1.13,2.03);
        box(L/2,y-.17,L-.69,.165,-.02,.92,stone);
        box(L/2,y-.005,L-.69,.7,.78,.12,grey);
        box(L/2,y+.696,L-.69,.035,.78,.12,sill);
        for(const k of [.39,L-.39]) box(k,y-.005,.096,.72,-.015,.79,grey);
        for(let j=0;j<12;j++) box(.42+(L-.84)*j/11,y+.73,.032,.32,.817,.036,fascia);
        box(L/2,y+1.05,L-.76,.049,.8,.07,joinery);
    }
}
function alley(f,bottom) {
    dressed(f,body,bottom);
    for (const y of [4,7.13]) {
        f.trim(y-.077,.074,.11,sill);
        f.window(.82*f.L,y,1.02,1.89);
        for(const k of [.21,.5]) f.window(f.L*k,y+.35,.76,.84,false);
    }
}

export function emitScauneHouse(m,p,bottom=0) {
    if ((!same(p,visit) && !same(p,drive)) || !Number.isFinite(bottom) || bottom>0) return false;
    const edge=(i,j=(i+1)%p.length)=>face(m,p[i],p[j]);
    // The rear projection is exactly the four mapped points of 4624.
    for (let i=8;i<=10;i++) edge(i).band(bottom,3,stone);
    m.face4(...p.slice(8,12).map(q=>at(q,3)),fascia,up);
    for(const i of [6,7,11,4,13]) dressed(edge(i),body,bottom);
    dressed(edge(8,11),body,3);
    churchSide(edge(5),bottom);
    alley(edge(12),bottom);
    const A=mid(p[14],p[4],.26),B=mid(p[14],p[4],.663);
    for (const [a,b] of [[p[14],A],[B,p[4]]]) {
        const f=face(m,a,b);
        f.band(eave,body,grey);
        f.trim(body-.2,.2,.24,fascia);
    }
    leftBay(edge(14),bottom);
    for (const i of [15,16,17]) {
        const f=edge(i);
        dressed(f,eave,bottom);
        f.panel(f.L/2,2.74,f.L,1.16,.012,baseBand);
        f.trim(3.91,.07,.092,sill);
        f.trim(4.82,.07,.098,sill);
    }
    // Openings span all three nearly collinear left-hand wall segments.
    const front=edge(15,18);
    for(const y of [1.22,4.91]) for(const k of [.295,.705]) front.window(front.L*k,y,.99,1.68);
    entrance(m,edge(2),bottom);
    dressed(edge(3),eave,bottom);
    for (const i of [18,0,1]) dressed(edge(i),tower,bottom);
    // Downpipes visible either side of the stair bay end at the tiled
    // flanking roofs. Two continue down the outer corners of the alley.
    for (const i of [18,1]) edge(i).box(i===18?.085:edge(i).L-.085,eave,.078,tower-eave-.12,.035,.09,fascia);
    for (const i of [12,14]) edge(i).box(edge(i).L-.10,.16,.073,(i===12?body:eave)-.27,.052,.078,fascia);
    stair(edge(0));
    for (const [a,b,h] of [[A,p[18],eave],[p[2],B,eave],[B,A,body]]) {
        const f=face(m,a,b);
        f.band(h,tower-1.32,plaster);
        f.band(tower-1.32,tower,grey);
        f.trim(tower-.21,.21,.22,fascia);
    }

    // Stitched hip fans on each side. Terminate their upper edge below
    // the eaves of the main body, without laying a second cap beneath.
    const roofTri=(a,b,c)=>m.face3(a,b,c,tile,up);
    const roofQuad=(a,b,c,d)=>m.face4(a,b,c,d,tile,up);
    const crown=at(mid(mid(p[0],p[1]),mid(A,B),.45),SCAUNE_HEIGHT);
    const cap=[A,p[18],p[0],p[1],p[2],B];
    for(let i=0;i<5;i++) roofTri(at(cap[i],tower),at(cap[i+1],tower),crown);
    roofTri(at(B,tower),at(A,tower),crown);

    const leftHigh=at(A,9.18),rightHigh=at(B,9.18);
    for(let i=14;i<18;i++) roofTri(at(p[i],eave),at(p[i+1],eave),leftHigh);
    roofTri(at(p[2],eave),at(p[3],eave),rightHigh);
    roofTri(at(p[3],eave),at(p[4],eave),rightHigh);
    const back=[p[14],A,B,p[4],p[5],p[6],p[7],p[8],p[11],p[12],p[13]];
    const ridge1=at(mid(mid(p[14],p[4],.29),mid(p[12],p[6],.29)),12.11);
    const ridge2=at(mid(mid(p[14],p[4],.71),mid(p[12],p[6],.71)),12.11);
    for (const i of [0,1,2,3,4,5,6,7,8,9,10]) {
        const x=at(back[i],body),z=at(back[(i+1)%back.length],body);
        if (i===1) roofQuad(x,z,ridge2,ridge1);
        else if (i===7) roofQuad(x,z,ridge1,ridge2);
        else roofTri(x,z,i>=2 && i<7 ? ridge2 : ridge1);
    }
    return true;
}
