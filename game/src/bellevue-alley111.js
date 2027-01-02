// Alley 111, Bellevue. Sources, measurements and limits in
// research/bellevue-alley111.md. The alley is the recess on the west.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const outline = [[175.0142,-403.8981],[209.9915,-403.7981],[209.6613,-335.2741],[174.9617,-335.4075],
    [174.9842,-355.5002],[185.0699,-355.5113],[185.4151,-385.4502],[174.9091,-385.4169]];
const metal=rgb('#474c50'), fascia=rgb('#262c31'), frame=rgb('#d6d5ce'), wood=rgb('#ad7a4f');
const slate=rgb('#777a7e'), bronze=rgb('#877769'), blue=rgb('#93a3a4'), grey=rgb('#97948b');
const glassTile=TILE.glass+13*16;

// The first vertex of each strip is the viewer's left. Positions run along
// the original walls, including the two short faces inside the alley.
function face(mb,trim,ring,k) {
    const [x,z]=ring[(k+1)%8], [X,Z]=ring[k];
    const L=Math.hypot(X-x,Z-z), u=(X-x)/L, v=(Z-z)/L, nx=-v, nz=u;
    const point=(s,d)=>[x+u*s+nx*d,z+v*s+nz*d];
    function panel(a,b,y,h,c,d=0) {
        mb.wall(...point(a,d),...point(b,d),y,h,nx,nz,c);
    }
    function prism(a,b,y,h,depth,c) {
        const [px,pz]=point((a+b)/2,depth/2);
        trim.box(px,y,pz,b-a,h-y,depth,Math.atan2(nx,nz),c);
    }
    // Long jambs between two slabs need just three exposed faces.
    function post(a,b,y,h,d,c) {
        trim.wall(...point(a,d),...point(b,d),y,h,nx,nz,c);
        trim.wall(...point(a,0),...point(a,d),y,h,-u,-v,c);
        trim.wall(...point(b,0),...point(b,d),y,h,u,v,c);
    }
    function lip(a,b,y,h) {
        // Mitre the projecting slab ends at each corner. The OSM turns
        // here are right angles to within 0.3 degrees.
        const d=.206, lo=a===0?-d:a, hi=b===L?b+d:b;
        trim.wall(...point(lo,d),...point(hi,d),y,h,nx,nz,frame);
        if (a>0) trim.wall(...point(a,0),...point(a,d),y,h,-u,-v,frame);
        if (b<L) trim.wall(...point(b,0),...point(b,d),y,h,u,v,frame);
        for(const level of [y,h]) {
            const at=(s,off)=>{ const [px,pz]=point(s,off); return [px,level,pz]; };
            trim.face4(at(a,0),at(b,0),at(hi,d),at(lo,d),frame,[0,level===y?-1:1,0]);
        }
    }
    function glass(a,b,y,h,c,n,rows=1) {
        // Four lights by two levels in the glass atlas. Align the UV floor
        // boundaries with the slab edges. Never stretch the top half-storey.
        mb.wall(...point(a,0),...point(b,0),y,h,nx,nz,c,0,n/4,0,rows/2,glassTile);
    }
    return { L,panel,prism,post,lip,glass };
}

export function emitAlley111(b,mb,trim,colour) {
    const p=b.roofProfile;
    if (b.sourceId!=='w243990028' || b.h!==43.2 || b.levels!==12 || p?.shape!=='flat' ||
        p.eavesM!==b.h || p.totalM!==b.h || p.riseM!==0 || p.heightSource!=='OSM building:levels estimate' ||
        b.flags&1 || b.sourceColour || b.sourceRoofColour || b.minH || b.assembly ||
        b.passages?.length || b.passageSolids || b.holes?.length ||
        b.overlapCut || b.ring.length!==outline.length ||
        b.ring.some(([x,z],i)=>Math.hypot(x-outline[i][0],z-outline[i][1])>.002)) return 0;

    const start=mb.ic, podium=5.2, roof=42.84, rise=(roof-podium)/11;
    const shadow=shadeRgb(colour,.63), concrete=shadeRgb(colour,1.44);
    for (let k=0;k<8;k++) {
        const { L,panel,prism,post,lip,glass }=face(mb,trim,b.ring,k);
        const south=k===2, east=k===1, north=k===0, street=k<=2;
        const corner=5.28;
        // Widths from the two corner photographs. Most window groups run
        // full height. Narrower dark recesses divide the long 110th elevation.
        // Optional third column is a solid spandrel below the glazing.
        const runs=south ? [[.64,colour],[5.92,grey,concrete],[7.25,slate],[8.76,blue,metal],
            [10.06,slate],[16.14,grey,concrete],[17.29,slate],[21.82,blue,bronze],[22.9,bronze],
            [26.12,grey,metal],[L-corner,colour],[L,blue]]
            : east ? [[corner,blue],[9.73,grey,bronze],[11.32,bronze],[15.77,blue,slate],
                [17.14,slate],[22.36,grey,concrete],[23.03,colour],[28.25,grey,concrete],
                [31.74,slate],[33.41,grey,metal],[38.7,slate],[42.3,blue,metal],[43.9,colour],
                [48.95,grey,concrete],[49.65,colour],[54.7,grey,concrete],[56.2,bronze],
                [60.8,blue,metal],[L-corner,colour],[L,blue]]
            : north ? [[corner,blue],[7,slate],[10.4,grey,metal],[15.9,grey,concrete],[18.1,slate],
                [23.7,blue,concrete],[25.1,colour],[29.8,grey,bronze],[31.1,bronze],[L,blue]]
            : [[L*.19,grey],[L*.32,slate],[L*.71,blue],[L*.82,colour],[L,grey]];

        let a=0;
        for(const [end,c,band] of runs) {
            const width=end-a;
            if(c===blue || c===grey) {
                glass(a,end,podium,roof,c,Math.max(1,Math.round(width/1.32)),11);
                if(band) {
                    for(let j=1;j<11;j++){
                        const y=podium+j*rise;
                        panel(a,end,y-(band===concrete ? .63 : .82),y+.18,band,.076);
                    }
                    const m=a+width*.32;
                    panel(m-.047,m+.047,podium,roof,band===concrete?frame:metal,.112);
                }
            } else {
                panel(a,end,podium,roof,c);
                // Narrow projecting jambs, with a darker reveal at the
                // edges of the taller metal panel stacks.
                post(a,a+.115,podium,roof,street ? .192 : .096,c===slate?metal:frame);
                if(street) post(end-.091,end,podium,roof,.123,shadow);
                if(street && width>3.5) for(let j=1;j<11;j++) {
                    const y=podium+j*rise;
                    panel(a+.118,end-.1,y-.047,y+.012,metal,.038);
                }
            }
            a=end;
        }

        // Light-coloured exposed slab ends wrap from NE 8th to 110th and
        // from 110th onto NE 9th. A narrow dark line sits under each lip.
        const corners=east ? [0,L-corner] : south ? [L-corner] : north ? [0] : [];
        for(const x of corners) {
            for(let j=1;j<11;j++){
                const y=podium+j*rise;
                panel(x,x+corner,y-.51,y-.19,metal,.036);
                lip(x,x+corner,y-.285,y+.093);
            }
            for(let j=1;j<4;j++) {
                const m=x+j*corner/4;
                panel(m-.03,m+.03,podium,roof,metal,.069);
            }
        }
        panel(0,L,roof,b.h,concrete);
        prism(0,L,b.h-.102,b.h,.132,metal);

        // Continuous glazing at grade, stepped concrete base and covered
        // doorways. The west recess stays clear between its actual returns.
        const entry=north?[L-9.8,L-.62]:south?[.65,9.91]:k===5?[4.2,L-4.2]:null;
        const base=east ? 1.12 : .46;
        // The point-of-interest storefronts are separate geometry even
        // though the host carries no shop flag. Leave a clear 5.6 m bay
        // around each packed pin, 35.73 and 52.23 m from the SE corner.
        const shops=east?[35.73,52.23]:[];
        function plinth(lo,hi) {
            panel(lo,hi,.18,base,concrete);
            glass(lo,hi,base,4.22,grey,Math.round((hi-lo)/1.49));
        }
        let begin=0;
        for(const pin of shops) {
            plinth(begin,pin-2.8);
            glass(pin-2.8,pin+2.8,.18,4.22,grey,4);
            begin=pin+2.8;
        }
        plinth(begin,L);
        panel(0,L,4.22,podium,k===5?wood:metal);
        prism(0,L,4.84,podium,.27,concrete);
        const bays=Math.round(L/5.21);
        for(let j=0;j<bays;j++) {
            let x=(j+.5)*L/bays;
            if(east && x>28.16 && x<32.38) continue;
            for (const pin of shops) if(Math.abs(x-pin)<3) x=pin+Math.sign(x-pin)*3.02;
            if(entry && x>entry[0] && x<entry[1])continue;
            post(x-.19,x+.19,.18,4.86,.226,concrete);
        }
        if(east) {
            // Recessed service grille and the solid end of the plinth
            // under the central slate panels, away from the retail alley.
            panel(28.16,32.38,base,4.3,metal,.084);
            for(let j=0;j<16;j++)panel(28.23,32.31,base+.04+j*.19,base+.118+j*.19,slate,.138);
        }
        if(entry) {
            const [lo,hi]=entry, mid=(lo+hi)/2;
            for(const x of [lo,hi]) post(x-.2,x+.2,.18,4.84,.39,metal);
            prism(lo-.42,hi+.42,3.52,3.73,1.12,fascia);
            prism(lo-.33,hi+.33,3.464,3.52,1.04,wood);
            for(const x of [mid-1.36,mid,mid+1.36])post(x-.055,x+.055,base,3.05,.091,frame);
            prism(mid-1.415,mid+1.415,3.05,3.16,.095,frame);
            for(const x of [mid-.16,mid+.16])panel(x-.024,x+.024,1.09,1.86,frame,.137);
        }
    }
    return (mb.ic-start)/3;
}
