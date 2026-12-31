// Titulescu approach to Basarab. Each run belongs to an observed OSM edge,
// ordered from that edge's first vertex. See research/route-profiles.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const elevations = {
    w228403580: {count:40, start:[886.10,-1162.05], floors:11, colour:'#aac289',
        edges:{15:'end',17:'band',18:'ramp',20:'band',24:'band',26:'band',29:'band',
            30:'band',31:'band',33:'ramp',36:'band',37:'pier'}},
    w156815581: {count:48, start:[968.48,-1231.13], floors:11, colour:'#68b8a6',
        edges:{18:'band',22:'band',26:'alternate',30:'pier',34:'band',38:'band',41:'alternate',
            42:'pier',43:'centre',44:'east'}},
    w156816287: {count:40, start:[981.73,-1158.26], floors:11, colour:'#87c2ac',
        edges:{0:'alternate',2:'band',3:'pier',25:'band',27:'alternate',30:'band',31:'pier',36:'bay'}},
    w156815214: {count:9, start:[1022.16,-1274.30], floors:11, colour:'#d4d1c9',
        edges:{2:'pier',3:'corner',4:'shopReturn'}},
    w156815216: {count:6, start:[1062.90,-1296.10], floors:9, colour:'#989d79',edges:{3:'link'}},
    w387598391: {count:4, start:[632.86,-976.08], floors:7, edges:['tower','tower','tower','tower']},
    w625568493: {count:8, start:[710.34,-992.61], floors:3, edges:['rail','rail','rail','rail','rail','rail','rail','rail']}
};

// Leave unsurveyed returns to the normal wall builder and preserve the shop
// builder's entire floor. Glazing sits on the face of projecting spandrels.
export function emitTitulescu(b,k,mb,detail,face,wall,lettering) {
    const spec=elevations[b.sourceId];
    if (!spec || !b.reviewedHeight || b.sourceColour || b.minH || b.assembly || b.overlapCut ||
        b.passages?.length || b.holes?.length || b.roofProfile?.shape!=='flat' ||
        b.levels!==spec.floors || b.ring.length!==spec.count ||
        Math.hypot(b.ring[0][0]-spec.start[0],b.ring[0][1]-spec.start[1])>.08) return false;
    const layout=spec.edges[k];
    if (!layout) return false;
    const {ax,az,bx,bz,nx,nz,L,y0,h}=face, dx=(bx-ax)/L, dz=(bz-az)/L;
    const outward=[nx,0,nz], angle=Math.atan2(-dz,dx);
    const stone=rgb('#dddcd4'), dark=rgb('#4b5154'), belt=shadeRgb(wall,.81);
    const pt=(s,y,d)=>[ax+dx*s+nx*d,y,az+dz*s+nz*d];
    function panel(mesh,l,r,y,t,d,c) {
        mesh.face4(pt(l,y,d),pt(r,y,d),pt(r,t,d),pt(l,t,d),c,outward);
    }
    function ledge(l,r,y,t,d,c,mesh=mb) {
        const [x,,z]=pt((l+r)/2,0,d*.5-.01);
        mesh.box(x,y,z,r-l,t-y,d+.02,angle,c);
    }
    function windows(l,r,y,t,d,cols,row) {
        const step=(r-l)/cols;
        // Sample one complete opening of the 4-by-2 bloc atlas (cell 11).
        // Integer UV offsets give each room stable blinds, reflections and
        // night lighting. The shader supplies the frame and central mullion.
        for(let i=0;i<cols;i++) {
            const a=l+i*step, end=a+step;
            const u=k*13+Math.floor(l)+i, v=b.i%103+row;
            mb.face4(pt(a,y,d),pt(end,y,d),pt(end,t,d),pt(a,t,d),stone,outward,TILE.bloc+8,
                [[u+.042,v+.137],[u+.202,v+.137],[u+.202,v+.356],[u+.042,v+.356]]);
        }
    }
    const rail=layout==='rail', tower=layout==='tower';
    const finish=rail?11:tower?7:6;
    mb.wall(ax,az,bx,bz,y0,h,nx,nz,wall,0,L/6,0,(h-y0)/5,TILE.plain+16*finish);
    if (tower || rail) {
        const pitch=rail ? 4.4 : 3.4;
        for(let i=rail ? 2 : 1;i<b.levels;i++) {
            const y=h-pitch*(b.levels-i);
            ledge(.01,L-.01,y,y+.18,.31,belt);
            ledge(.01,L-.01,y+.18,y+pitch*.38,.22,wall);
            windows(.1,L-.1,y+pitch*.38,y+pitch-.05,.1,Math.max(1,Math.round(L/(rail?2.02:1.52))),i);
        }
        if (rail) {
            // Between the narrow lights, the name reads across the ribs.
            ledge(.01,L-.01,h-4.85,h-4.44,.8,stone);
            for (const y of [1.14,3.9,7.03]) {
                const count=Math.max(1,Math.round(L/3.5)), cell=L/count;
                for (let i=0;i<count;i++) {
                    const l=(i+.09)*cell, r=(i+.91)*cell;
                    if(y<2) panel(mb,l,r,y,y+.44,.05,dark);
                    else windows(l,r,y,y+.87,.07,2,i);
                }
            }
            if (k===0) lettering?.('BUCUREȘTI NORD',pt(L*.60,5.95,.15),nx,nz,8.6,.86);
        } else {
            panel(mb,.08,L-.08,.35,3.94,.05,dark);
            for(let i=0;i<Math.floor(L/4);i++) ledge(i*4+.15,i*4+.63,.18,4.3,.25,wall);
        }
        return true;
    }
    const colour=rgb(spec.colour), lo=y0>1 ? y0 : 3.1, floors=b.levels-1, pitch=(h-lo)/floors;
    if (y0<1) {
        panel(mb,.04,L-.04,y0,lo,.04,belt);
        for(let j=1;j<L-1.5;j+=3.4) windows(j,j+1.44,1.1,2.61,.075,2,0);
    }
    function pier(l,r) {
        const cols=Math.max(1,Math.round((r-l)/2.97)), step=(r-l)/cols;
        for(let i=0;i<floors;i++) {
            const y=lo+i*pitch;
            for(let j=0;j<cols;j++) {
                const s=l+(j+.5)*step, half=Math.min(.95,step*.33);
                windows(s-half,s+half,y+.78,y+2.26,.06,2,i);
                if((j*5+i*3+k)%7===0) {
                    ledge(s+.1,s+.83,y+.34,y+.77,.37,stone,detail);
                    panel(detail,s+.17,s+.51,y+.4,y+.71,.39,dark);
                }
            }
        }
    }
    function strip(l,r,kind='band',depth=.32) {
        const start=kind==='recess' || kind==='alternate' ? 1 : 0;
        if(start) windows(l+.25,r-.25,lo+.79,lo+2.25,.08,Math.round((r-l)/1.58),0);
        // A single continuous return at either end keeps the bay solid when
        // viewed from the bridge, even after the close mullions disappear.
        const bottom=lo+start*pitch;
        ledge(l,r,bottom,h-.06,depth,shadeRgb(colour,.81));
        for(let i=start;i<floors;i++) {
            const y=lo+i*pitch, step=kind==='alternate' && i%2===0 ? wall : colour;
            panel(mb,l,r,y,y+1.12,depth+.036,step);
            windows(l+.06,r-.06,y+1.12,y+pitch-.11,depth+.064,Math.max(2,Math.round((r-l)/1.22)),i);
            panel(detail,l,r,y+1.02,y+1.12,depth+.084,belt);
        }
        panel(mb,l,r,h-.11,h,depth+.04,colour);
    }
    const end=L-.085;
    switch(layout) {
        case 'end':
            for(let i=0;i<floors;i+=3) panel(mb,.03,L-.03,lo+i*pitch,lo+(i+1)*pitch,.046,colour);
            break;
        case 'pier': pier(.08,end); break;
        case 'centre':
            pier(.08,L*.19);
            for(let j=0;j<4;j++) {
                const s=L*(.19+.146*j);
                strip(s,s+.146*L-.11,'recess',.62);
                ledge(s-.064,s+.032,lo+pitch,h,.73,colour);
            }
            pier(L*.774,end);
            break;
        case 'east': pier(.08,L*.57); strip(L*.57,end,'alternate'); break;
        case 'ramp':
            strip(.08,L*.29,'recess');
            pier(L*.29,L*.67);
            strip(L*.67,end,'recess');
            break;
        case 'bay':
            strip(.08,L*.33);
            pier(L*.33,L*.66);
            strip(L*.66,end);
            break;
        case 'corner': {
            strip(.08,L*.49);
            pier(L*.49,L*.7);
            strip(L*.7,L,'band',.82);
            // Wrap the two projections around the corner. Both flat bays
            // end at the original vertex, keeping the retail floor intact.
            const [x,z]=b.ring[k+2], yaw=Math.atan2(nz,nx);
            const sweep=Math.atan2(dx*(z-bz)-dz*(x-bx),dx*(x-bx)+dz*(z-bz));
            const edge=(step,y,d)=>[bx+d*Math.cos(yaw+sweep*step/6),y,bz+d*Math.sin(yaw+sweep*step/6)];
            for (let j=0;j<6;j++) {
                const a=yaw+sweep*(j+.5)/6, normal=[Math.cos(a),0,Math.sin(a)];
                const band=(bottom,top,d,c)=>mb.face4(edge(j,bottom,d),edge(j+1,bottom,d),
                    edge(j+1,top,d),edge(j,top,d),c,normal);
                for(let i=0;i<floors;i++) {
                    const y=lo+i*pitch;
                    band(y,y+1.12,.856,colour);
                    band(y+1.12,y+pitch-.11,.856,j%3===0?stone:dark);
                    band(y+pitch-.11,y+pitch,.856,colour);
                }
                for (const y of [lo,h]) mb.face3([bx,y,bz],edge(j,y,.856),edge(j+1,y,.856),wall,[0,y===lo?-1:1,0]);
            }
            break;
        }
        case 'shopReturn':
            strip(0,L*.25,'band',.82);
            pier(L*.25,L*.59);
            strip(L*.59,end);
            break;
        case 'link':
            for(let j=0;j<2;j++) {
                const a=j*L/2;
                pier(a+.08,a+L*.13); strip(a+.13*L,a+.35*L); pier(a+L*.35,a+L*.5-.08);
            }
            break;
        default: strip(.08,end,layout);
    }
    return true;
}
