// 17338 International Boulevard. See research/seatac-skybridge.md for the
// historic elevations, city component survey and USGS returns. The single
// mapped outline includes two overhangs, not a full-height wall around both.
import { rgb, shadeRgb } from './geobuild.js';
import { triangulate } from './triangulate.js';
import { distPointSeg, pointInPolygon } from './util.js';

const source = [
    [-815.04,343.84],[-800.21,343.95],[-800.21,347.51],[-790.42,347.62],[-790.54,357.06],
    [-790.65,366.18],[-782.07,366.29],[-781.98,357.10],[-781.66,350.60],[-746.81,351.07],
    [-746.64,315.66],[-755.07,315.68],[-756.76,314.17],[-758.87,312.91],[-761.33,312.08],
    [-763.95,311.77],[-766.75,312.00],[-769.13,312.84],[-771.24,313.91],[-773.01,315.35],
    [-811.15,314.76],[-811.20,319.84],[-814.74,319.73],
];
const near = (a,b) => a && Math.hypot(a[0]-b[0],a[1]-b[1]) < .02;
const between = (a,b,t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const xyz = ([x,z],y) => [x,y,z];
const edges = (poly,fn) => poly.forEach((p,i)=>fn(p,poly[(i+1)%poly.length],i));

function matches(b) {
    const road = b.passages?.[0], p = b.roofProfile;
    return b.sourceId === 'w246328436' && !b.skip && !b.assembly && !b.assemblyParts && !b.overlapCut && !b.canopy &&
        b.name === 'Skybridge Seattle Airport Hotel' && b.poiSign != null &&
        !b.sourceColour && !b.sourceRoofColour && !b.holes?.length && b.minH === 0 && b.levels === 12 &&
        p?.heightSource === 'OSM building:levels estimate' && p.shape === 'flat' && Math.abs(b.h-39.4) < .01 &&
        b.ring?.length === source.length && source.every((v,i)=>near(b.ring[i],v)) &&
        b.passages?.length === 1 && road?.sourceRoadId === 'w333925964' && road.widthM === 6 &&
        Math.abs(road.ceilingM-3.7928) < .001 && near(road.sourceCentreline?.[0],source[4]) &&
        near(road.sourceCentreline?.[1],source[7]);
}

// Two metal hip roofs. Joining each edge to the ridge preserves the jogs
// and the two shared road nodes, even along the sloping sides of the drive.
function hip(mesh,poly,eave,peak,anchors,colour) {
    const triangles = [];
    edges(poly,(a,b,i)=>{
        const start=anchors[i], end=anchors[(i+1)%poly.length];
        triangles.push([xyz(a,eave),xyz(b,eave),xyz(end,peak)]);
        if (start !== end) triangles.push([xyz(a,eave),xyz(start,peak),xyz(end,peak)]);
    });
    for (const face of triangles) mesh.face3(...face,colour,[0,1,0]);
    return (x,z) => {
        for (const [a,b,c] of triangles) {
            const [ax,,az]=a, dx=b[0]-ax, dz=b[2]-az, ex=c[0]-ax, ez=c[2]-az;
            const det=dx*ez-dz*ex, u=((x-ax)*ez-(z-az)*ex)/det, v=(dx*(z-az)-dz*(x-ax))/det;
            if (u>=-1e-7 && v>=-1e-7 && u+v<=1.0000001) return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
        }
        return eave; // radius touches an eave from outside
    };
}

export function emitSkybridgeHotel(b,cell,collision,colour,glassTile) {
    if (!matches(b)) return false;
    const r=b.ring, mb=cell.solid, roof=cell.roof;
    const lobby=4.54, crown=31.55, top=35.16, ceiling=b.passages[0].ceilingM;
    const concrete=rgb(colour || '#a29b97'), band=rgb('#ddd3bf'), trim=rgb('#766d65');
    const steel=rgb('#514c48'), dark=rgb('#312e2a'), glass=rgb('#bfd0d0'), smoke=rgb('#4d535b');
    const metal=rgb('#807e77'), membrane=rgb(b.roofColour || '#f5f5f0');
    const ground=[...r.slice(0,4),...r.slice(8,12),...r.slice(19)];
    const drive=r.slice(3,9), west=[r[0],r[1],[r[1][0],319.97],r[22]];
    const sw=[r[1][0],333.44], se=between(r[9],r[10],(334.13-r[9][1])/(r[10][1]-r[9][1]));
    const nw=between(r[20],r[19],(r[1][0]-r[20][0])/(r[19][0]-r[20][0]));
    const tower=[sw,se,r[10],r[11],r[19],nw], back=r.slice(11,20);
    // OSM traces the north bow. The corresponding south bow hangs over
    // the lower roof, so it never reaches the source building perimeter.
    const front=back.slice().reverse().map(([x,z])=>{
        const south=between(sw,se,(x-sw[0])/(se[0]-sw[0]))[1];
        const north=between(r[19],r[11],(x-r[19][0])/(r[11][0]-r[19][0]))[1];
        return [x,south+north-z];
    });
    const cap=[sw,...front,se,r[10],...back,nw];
    const plant=[[-782.7,327.4],[-771.9,327.5],[-771.8,318.4],[-782.6,318.3]];
    const flat = (poly,y,col,down=false) => {
        const {pts,tris}=triangulate(poly);
        if (!down) roof.flatPoly(pts,tris,y,col);
        else for (const t of tris) mb.face3(...t.map(i=>xyz(pts[i],y)),col,[0,-1,0]);
    };
    const face = (a,d) => {
        const dx=d[0]-a[0], dz=d[1]-a[1], width=Math.hypot(dx,dz);
        const nx=-dz/width, nz=dx/width, angle=Math.atan2(nx,nz);
        const panel=(y,h,col,panes=0) => mb.wall(...a,...d,y,y+h,nx,nz,col,0,panes/4,0,.5,panes?glassTile:-1);
        const strip=(t,y,w,h,depth,col,offset=0) => {
            const [x,z]=between(a,d,t);
            mb.box(x+offset*nx,y,z+offset*nz,w,h,depth,angle,col);
        };
        const louvre=(t,y,w,h,col,offset) => {
            const p=between(a,d,t-w/(2*width)), q=between(a,d,t+w/(2*width));
            const end=([x,z],u,v)=>[x+nx*u,y+v,z+nz*u];
            mb.face4(end(p,offset+h,0),end(q,offset+h,0),end(q,offset,h),end(p,offset,h),col,[nx,0,nz]);
        };
        return {width,nx,nz,panel,strip,louvre};
    };

    // Continuous sill and head rails, with concrete fins running between
    // rooms. The crown has a different window rhythm from the guest floors.
    const rooms = (a,d,bays) => {
        const f=face(a,d), pitch=(crown-lobby)/10;
        for (let i=0;i<10;i++) {
            const y=lobby+i*pitch;
            f.panel(y,1.16,band);
            f.panel(y+1.16,pitch-1.16,glass,3*bays);
            f.strip(.5,y+1.06,f.width,.1,.2,trim);
        }
        for (let i=0;i<bays;i++) f.strip(i/bays,lobby,.39,crown-lobby,.54,concrete,.12);
    };
    rooms(sw,se,14);
    rooms(r[10],r[11],2);
    rooms(r[11],r[19],5);
    rooms(r[19],nw,7);
    const end = (a,d) => {
        const f=face(a,d);
        f.panel(lobby,crown-lobby,shadeRgb(concrete,1.26));
        for (let i=0;i<=4;i++) f.strip(i/4,lobby,(i===0 || i===4) ? .35 : .14,crown-lobby,.29,trim);
        const step=(crown-lobby)/10;
        for (let j=0;j<10;j++) {
            const y=lobby+j*step;
            f.strip(.5,y,f.width,.07,.16,trim);
            f.strip(.55,y+.71,.86,1.42,.13,steel,.04);
            for (let k=0;k<5;k++) f.louvre(.55,y+.85+k*.24,.84,.1,trim,.13);
        }
    };
    end(nw,sw);
    end(se,r[10]);
    edges(cap,(a,d,i)=>{
        const f=face(a,d), side=i===10 || i===21, bow=i>0&&i<9 || i>11&&i<20;
        const n=bow?1:Math.round(f.width/3.8);
        f.panel(crown,.54,bow?trim:concrete);
        f.panel(crown+.54,top-crown-1.05,side?trim:smoke,side?0:n*3);
        f.panel(top-.51,.51,trim);
        f.strip(.5,top-.13,f.width,.13,.19,band);
        for (let k=0;k<n;k++) f.strip(k/n,crown,bow ? .11 : .39,top-crown,.38,bow?dark:concrete);
    });
    for (const bow of [front,back]) flat(bow,crown,trim,true);
    flat(cap,top,membrane);
    edges(plant,(a,d)=>{
        const f=face(a,d);
        f.panel(top,b.h-top,concrete);
        for (let i=0;i<6;i++) f.louvre(.5,top+.55+i*.39,f.width*.64,.19,steel,.04);
    });
    flat(plant,b.h,membrane);

    // Ground floor walls turn behind the drive and below the bowed glass.
    // The west hall shares the hotel's west wall up to the lobby roof.
    flat(ground,lobby,membrane);
    edges(ground,(a,d,i)=>{
        const f=face(a,d), entrance=i===3, windows=entrance||i===4||i===11;
        const panes=entrance?6:Math.max(2,Math.round(f.width/1.55));
        if (i===7 || i===8) {
            // The north wall is recessed in short groups, interrupted by
            // wide concrete piers. The west end has a separate return.
            const count=i===7?3:6;
            for (let j=0;j<count;j++) {
                const bay=face(between(a,d,j/count),between(a,d,(j+1)/count));
                const glazed=i===7 || j<4 || j===5;
                if (glazed) {
                    bay.panel(0,.43,concrete);
                    bay.panel(.43,2.17,smoke,4);
                    bay.panel(2.6,lobby-2.6,band);
                    bay.strip(0,0,.85,3.7,.34,band);
                } else bay.panel(0,lobby,band);
            }
        } else if (!windows) f.panel(0,lobby,band);
        else {
            f.panel(0,2.85,entrance?smoke:glass,panes);
            f.panel(2.85,lobby-2.85,band);
            f.strip(.5,2.8,f.width,.17,.18,steel);
            if (!entrance) f.strip(.5,0,f.width,.48,.24,concrete);
            for (let j=0;j<=panes;j++) f.strip(j/panes,0,j%4===0 ? .31 : .12,2.85,.23,trim);
        }
        if (!entrance) f.strip(.5,3.72,f.width,.62,.31,trim);
        f.strip(.5,lobby-.2,f.width,.2,.56,steel);
        if (entrance) {
            const [x,z]=between(a,d,.5);
            f.strip(.5,2.97,5.16,.77,.25,steel,.07);
            for (const sign of [-1,1]) f.strip(.5+sign*.022,.92,.055,.7,.1,band,.14);
            b.skybridgeEntrance={x:x+.25*f.nx,z:z+.25*f.nz,nx:f.nx,nz:f.nz,width:4.94,height:.65,centreY:3.35};
        }
    });
    edges(west,(a,d)=>face(a,d).panel(lobby,5.45-lobby,trim));
    const south=[-807.6,336.8], north=[-807.45,326.8];
    const hallRoof=hip(roof,west,5.45,7.78,[south,south,north,north],metal);
    flat(drive,ceiling,band,true);
    edges(drive,(a,d,i)=>{
        const f=face(a,d);
        // Common rear wall belongs to the lobby up to its roof.
        const y=i===drive.length-1?lobby:ceiling;
        f.panel(y,4.82-y,trim);
        f.strip(.5,4.82,f.width,.18,.4,steel);
    });
    const lip=[-786.3,362.3], rear=[-786.16,353.5];
    const driveRoof=hip(roof,drive,5,7.48,[rear,lip,lip,lip,lip,rear],metal);
    const posts=[];
    for (const x of [-789.55,-783.04]) for (const z of [352.3,365.25]) {
        mb.box(x,0,z,.8,.59,.8,0,trim);
        mb.box(x,.59,z,.8,ceiling-.97,.8,0,band);
        mb.box(x,ceiling-.38,z,.8,.38,.8,0,steel);
        posts.push([[x-.4,z-.4],[x-.4,z+.4],[x+.4,z+.4],[x+.4,z-.4]]);
    }

    // Keep the OSM ring and mapped passage in the source record. Resolve
    // solid tests by vertical band, including the air under the north bow.
    const bands=[
        {y0:top,y1:b.h,polys:[plant]},
        {y0:crown,y1:top,polys:[cap]},
        {y0:lobby,y1:crown,polys:[tower]},
        {y0:lobby,y1:7.78,polys:[west]},
        {y0:ceiling,y1:7.48,polys:[drive]},
        {y0:0,y1:lobby,polys:[ground]},
        {y0:0,y1:ceiling,polys:posts},
    ];
    const roofHeightAt=(x,z,radius=0)=>{
        for (const band of bands) for (const poly of band.polys) {
            if (pointInPolygon(x,z,poly) || poly.some((v,i)=>distPointSeg(x,z,...v,...poly[(i+1)%poly.length]).d<=radius+1e-6))
                return poly===west ? hallRoof(x,z) : poly===drive ? driveRoof(x,z) : band.y1;
        }
        return null;
    };
    collision.push({ x:b.c[0],z:b.c[1],r:Math.max(...r.map(p=>Math.hypot(p[0]-b.c[0],p[1]-b.c[1]))),
        poly:r,holes:b.holes,sourceId:b.sourceId,minH:0,y0:0,y1:b.h,h:b.h,angle:0,hw:(b.x1-b.x0)/2,
        hd:(b.z1-b.z0)/2,passageSolids:bands,roofHeightAt,estimated:true });
    return true;
}
