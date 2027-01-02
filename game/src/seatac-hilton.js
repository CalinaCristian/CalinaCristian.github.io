// 17620 International Boulevard. See research/seatac-hilton.md.
// The mapped hotel is one outer ring with a garden cut-out. It includes
// both the low hall and the open drive in front of it.
import { rgb, shadeRgb } from './geobuild.js';
import { triangulate } from './triangulate.js';
import { distPointSeg, pointInPolygon } from './util.js';
import { TILE } from './world-shared.js';

const outer=[
    [-632.61,649.72],[-632.61,650.67],[-704.93,650.43],[-704.93,656.66],[-712.47,656.66],[-712.41,658.97],
    [-753.36,658.61],[-753.05,641.55],[-755.49,641.55],[-755.49,627.56],[-752.78,627.56],[-752.69,622.11],
    [-771.11,622.18],[-771.12,629.67],[-771.12,635.19],[-790.10,635.39],[-790.10,629.78],[-790.09,621.57],
    [-792.31,621.77],[-802.32,622.81],[-802.32,621.19],[-809.38,620.79],[-809.38,617.97],[-812.21,618.17],
    [-810.38,542.08],[-731.95,542.88],[-731.95,576.06],[-736.49,576.30],[-736.70,584.97],[-734.06,584.95],
    [-734.01,597.63],[-718.55,597.77],[-718.58,600.84],[-712.41,600.84],[-712.41,607.36],[-713.04,607.36],
    [-713.31,620.82],[-712.26,620.84],[-712.49,626.73],[-709.16,630.01],[-709.16,630.55],[-636.63,630.92],
    [-634.48,630.93],[-631.27,630.94],[-631.22,631.53],[-631.31,639.74],[-627.10,639.74],[-627.10,649.72],
];
const garden=[
    [-745.56,585],[-745.57,584.6],[-751.01,584.62],[-750.79,560.64],[-791.83,560.15],[-792.15,604.85],
    [-786.84,603.91],[-780.21,602.72],[-773.95,603.76],[-770.47,604.34],[-770.32,593.26],[-753.58,592.99],
    [-753.56,591.43],[-745.85,591.29],[-745.88,585],
];
const near=(p,q)=>p && Math.hypot(p[0]-q[0],p[1]-q[1])<.02;
const same=(r,plan)=>r?.length===plan.length && plan.every((p,i)=>near(r[i],p));
const along=(a,d,t)=>[a[0]+(d[0]-a[0])*t,a[1]+(d[1]-a[1])*t];
const each=(r,f)=>r.forEach((a,i)=>f(a,r[(i+1)%r.length],i));

function matches(b) {
    const p=b.roofProfile, road=b.passages?.[0];
    return b.sourceId==='r5186200' && b.name==='Hilton' && b.poiSign!=null && !b.skip && !b.minH && !b.canopy &&
        !b.overlapCut && !b.assembly && !b.sourceSurface && !b.sourceColour && !b.sourceRoofColour &&
        b.h===12.8 && b.levels===4 && p?.heightSource==='OSM building:levels estimate' && p.shape==='flat' &&
        p.totalM===b.h && same(b.ring,outer) && b.holes?.length===1 && same(b.holes[0],garden) &&
        b.passages?.length===1 && road.sourceRoadId==='w333925965' && road.widthM===3 &&
        Math.abs(road.ceilingM-3.34)<.001 && near(road.sourceCentreline?.[0],outer[13]) && near(road.sourceCentreline?.[1],outer[16]);
}

export function emitHilton(b,cell,collision,colour,westSign) {
    if (!matches(b)) return false;
    const r=b.ring, g=b.holes[0], mb=cell.solid, trim=cell.detail;
    const high=b.h, hall=7.05, low=5.25, canopy=7.25, under=4.55, top=16;
    const plaster=rgb(colour || '#e4e2db'), cap=rgb('#b7a38d'), buff=rgb('#e7d4bc'), reveal=shadeRgb(buff,.55);
    const frame=rgb('#f3efe4'), glass=rgb('#87b9af'), deep=rgb('#517e78'), ink=rgb('#303941'), tin=rgb('#908474');
    const membrane=rgb(b.roofColour || '#bdbab1'), tile=TILE.glass+13*16;
    const flat=(poly,h,down=false)=>{
        const {pts,tris}=triangulate(poly);
        if (!down) cell.roof.flatPoly(pts,tris,h,membrane);
        else for (const tri of tris) mb.face3(...tri.map(i=>[pts[i][0],h,pts[i][1]]),buff,[0,-1,0]);
    };
    // Original ring order, including the oppositely wound garden loop.
    function wall(a,d) {
        const dx=d[0]-a[0], dz=d[1]-a[1], L=Math.hypot(dx,dz), nx=dz/L, nz=-dx/L, angle=Math.atan2(nx,nz);
        const at=(s,o=0)=>[a[0]+dx*s/L+nx*o,a[1]+dz*s/L+nz*o];
        const panel=(s,t,y,h,c,o=0,panes=0)=>mb.wall(...at(s,o),...at(t,o),y,h,nx,nz,c,0,panes/4,0,.5,panes?tile:-1);
        function box(s,y,w,h,depth,c,o=0) {
            const [x,z]=at(s,o);
            trim.box(x,y,z,w,h,depth,angle,c);
        }
        function cornice(h,s=0,t=L) {
            // A stone coping and its projecting underside. Avoid a box
            // with hidden back, end and coplanar roof faces at every seam.
            const p=(v,o,y)=>{const [x,z]=at(v,o);return [x,y,z];};
            panel(s,t,h-.65,h-.56,cap,.05);
            panel(s,t,h-.40,h,cap,.15);
            for (const [y,ny,c] of [[h-.40,-1,reveal],[h,1,cap]]) {
                trim.face4(p(s,0,y),p(t,0,y),p(t,.15,y),p(s,.15,y),c,[0,ny,0]);
            }
        }
        // Paired green lights with a low transom and an outer stone reveal.
        // Use quads for the glazing and frames so the full block stays cheap.
        function rooms(s,t,n,rows=4) {
            const pitch=(t-s)/n, w=Math.min(2.66,pitch*.67);
            for(let i=0;i<n;i++) for(let j=0;j<rows;j++) {
                const m=s+(i+.5)*pitch, y=high-.96-3.01*j, l=m-w/2, u=m+w/2;
                panel(l-.09,u+.09,y-2.18,y+.09,reveal,.025);
                panel(l,u,y-2.09,y,frame,.052);
                panel(l+.06,u-.06,y-2.02,y-.06,(i+3*j)%5?glass:deep,.079,2);
                panel(l,u,y-1.64,y-1.56,frame,.101);
                panel(m-.04,m+.04,y-2.02,y-.06,frame,.103);
            }
        }
        function badge(s,y,radius) {
            const pt=(i,R)=>{
                const t=i*Math.PI/14, [x,z]=at(s+radius*R*Math.cos(t),.134);
                return [x,y+radius*.91*R*Math.sin(t),z];
            };
            for(let i=0;i<28;i++)trim.face4(pt(i,1),pt(i+1,1),pt(i+1,.87),pt(i,.87),ink,[nx,0,nz]);
            for(const dir of [-1,1]) box(s+dir*radius*.30,y-radius*.55,.22*radius,1.1*radius,.15,ink,.085);
            box(s,y-.055*radius,.51*radius,.11*radius,.08,ink,.083);
        }
        return {L,nx,nz,at,panel,box,cornice,rooms,badge};
    }

    const joint=[-753.1,597.5];
    const rooms=[...r.slice(17,28),...g.slice(1,6)];
    const lobby=[...r.slice(27,31),joint,...r.slice(10,13),r[17],...g.slice(5),g[0],g[1]];
    const service=[...r.slice(30),...r.slice(0,11),joint], drive=r.slice(12,18);
    for(const [part,h] of [[rooms,high],[lobby,hall],[service,low],[drive,canopy]]) flat(part,h);
    flat(drive,under,true);
    const west0=along(r[23],r[24],.37),west1=along(r[23],r[24],.575);
    const south=[r[20],r[21],[-809,614.55],[-802.32,614.55]];
    const west=[west0,west1,[-805,west1[1]],[-805,west0[1]]];
    const north0=along(r[24],r[25],.401),north1=along(r[24],r[25],.622);
    const north=[north0,north1,[north1[0],548.55],[north0[0],548.55]];
    const crowns=[south,west,north];
    for(const crown of crowns) {
        flat(crown,top);
        each(crown,(a,d)=>{
            const f=wall(a,d);
            f.panel(0,f.L,high,top,buff);
            f.cornice(top);
        });
    }

    // Split joints between the taller U, the hall and the service wing.
    for (const [a,d,y,h] of [[r[27],g[1],hall,high],[g[5],r[17],hall,high],
        [r[30],joint,low,hall],[joint,r[10],low,hall]]) {
        const f=wall(a,d);
        f.panel(0,f.L,y,h,plaster);
    }
    each(r,(a,d,k)=>{
        if(k>=12 && k<=16) return;
        const f=wall(a,d), {L,panel,box,cornice}=f;
        if(k>=17 && k<=26) {
            if(k===23 || k===24) {
                const s=L*(k===23 ? .37 : .401), t=L*(k===23 ? .575 : .622);
                panel(0,s,.18,high,plaster);
                panel(t,L,.18,high,plaster);
                f.rooms(0,s,Math.round(s/4.45));
                f.rooms(t,L,Math.round((L-t)/4.45));
                panel(s,t,.18,high,buff);
                f.rooms(s,t,Math.round((t-s)/4));
                if(k===23) {
                    f.badge(s+(t-s)*.28,14.02,1.22);
                    westSign?.(...f.at(s+(t-s)*.60,.09),Math.atan2(f.nx,f.nz));
                }
                cornice(high,0,s);
                cornice(high,t,L);
            } else if(k===20) {
                panel(0,L,.18,high,buff);
                f.badge(L/2,13.67,1.5);
                for(let j=0;j<3;j++) panel(L/2-.51,L/2+.51,3.05+j*3.12,5.12+j*3.12,glass,.05,1);
            } else {
                panel(0,L,.18,high,plaster);
                if(k===18) {
                    f.rooms(0,L,2,2);
                    panel(0,L,.19,6.5,buff,.042);
                    box(L/2,6.14,L,.32,.45,cap);
                    for(const s of [.06,.51,.94]) box(s*L,.19,.68,6.06,.32,buff);
                }
                if(k===25) f.rooms(0,L,7);
                if(L>1) cornice(high);
            }
            return;
        }
        const atLobby=k>=27 && k<=29 || k>=10 && k<=11, h=atLobby?hall:low;
        panel(0,L,.18,h,atLobby?buff:plaster);
        if(L>2.5) {
            cornice(h);
            panel(0,L,.18,.5,reveal,.048);
        }
        if(k===11 || k===8 || k===5 || k===40 || k===1) {
            const n=Math.round(L/4.25), pitch=L/n;
            for(let j=0;j<n;j++) {
                const s=j*pitch;
                panel(s+.38,s+pitch-.38,.75,3.6,reveal,.035);
                panel(s+.47,s+pitch-.47,.84,3.51,glass,.064,3);
                panel(s+.47,s+pitch-.47,3.03,3.1,frame,.092);
            }
        }
    });
    each(g,(a,d,i)=>{
        const f=wall(a,d), tall=i>=1 && i<5;
        f.panel(0,f.L,.18,tall?high:hall,plaster);
        if(tall && f.L>10) f.rooms(0,f.L,Math.round(f.L/4.4));
        if(f.L>3) f.cornice(tall?high:hall);
    });

    // Hotel doors stand at the rear of the mapped drive. The OSM road
    // nodes lie halfway along the two sides of the open canopy.
    const entry=wall(r[12],r[17]);
    entry.panel(0,entry.L,.18,under,deep,0,14);
    for(let j=0;j<=14;j++) entry.box(entry.L*j/14,.18,j%7 ? .09 : .27,under-.18,.17,tin);
    entry.box(entry.L/2,3.39,entry.L,.15,.19,tin);
    entry.box(entry.L/2,2.82,5.7,.31,.52,ink);
    for(const sign of [-1,1]) entry.box(entry.L/2+.22*sign,1.04,.064,.72,.12,buff,.18);
    const columns=[];
    each(drive,(a,d,i)=>{
        const f=wall(a,d);
        f.panel(0,f.L,i===5?hall:under,canopy,buff);
        if(i===5) return;
        f.cornice(canopy);
        if(i!==2) return;
        const [x,z]=f.at(f.L*.54,.085);
        b.hiltonEntrance={x,z,nx:f.nx,nz:f.nz,width:4.55,height:1.24,centreY:5.55,
            lettering:'Hilton',bg:'#e7d4bc',fg:'#303941'};
        f.badge(f.L*.37,5.57,.69);
        for (const t of [.036,.234,.766,.964]) {
            const [x,z]=f.at(t*f.L,-.73), w=1.24;
            mb.box(x,.16,z,w,under-.16,w,0,buff);
            trim.box(x,.17,z,w+.09,.20,w+.09,0,cap);
            trim.box(x,2.47,z+w/2,.28,.19,.18,0,ink);
            trim.box(x,2.43,z+w/2,.2,.05,.13,0,frame);
            columns.push([[x-w/2,z-w/2],[x+w/2,z-w/2],[x+w/2,z+w/2],[x-w/2,z+w/2]]);
        }
    });

    // Same rings for surfaces and collision, including the open courtyard.
    const bands=[
        {y0:high,y1:top,polys:crowns},{y0:0,y1:high,polys:[rooms]},
        {y0:under,y1:canopy,polys:[drive]},{y0:0,y1:hall,polys:[lobby]},
        {y0:0,y1:low,polys:[service]},{y0:0,y1:under,polys:columns},
    ];
    function roofHeightAt(x,z,radius=0) {
        for (const band of bands) for(const poly of band.polys) {
            if (pointInPolygon(x,z,poly) || poly.some((v,i)=>distPointSeg(x,z,...v,...poly[(i+1)%poly.length]).d<=radius+1e-6))
                return band.y1;
        }
        return null;
    }
    collision.push({x:b.c[0],z:b.c[1],r:Math.max(...r.map(p=>Math.hypot(p[0]-b.c[0],p[1]-b.c[1]))),
        poly:r,holes:b.holes,sourceId:b.sourceId,minH:0,y0:0,y1:top,h:top,angle:0,hw:(b.x1-b.x0)/2,
        hd:(b.z1-b.z0)/2,passageSolids:bands,roofHeightAt,estimated:true});
    return true;
}
