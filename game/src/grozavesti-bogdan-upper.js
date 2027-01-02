// Upper sides facing the adjoining courts. Keep the street ends independent.
// See research/grozavesti-bogdan-upper.md for surface and relief sources.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { wallTools } from './grozavesti-entrances.js';

const sites={
    w1453379397: {k:4, shape:'hipped', top:8.08571, ring:[[758.6118,-564.495],[753.4537,-557.9271],
        [752.4125,-558.7384],[746.6105,-551.3481],[754.1928,-545.4136],[765.1609,-559.3718]]},
    w539570255: {k:3, shape:'hipped', top:7.80048, ring:[[798.8998,-534.4782],[805.0753,-529.3884],
        [791.9692,-513.5299],[785.7937,-518.6197]]},
    w539570254: {k:1, shape:'flat', top:6.4, ring:[[808.3896,-527.5547],[814.5492,-522.5649],
        [802.0789,-507.2398],[795.9193,-512.2407]]}
};

// One stack just above the ochre house. A broad brick strip is exposed on
// the plaster, with an interrupted horizontal run several courses thick.
function partyWall({mb,box,detail},{ax,az,bx,bz,L,y0,h,nx,nz},col) {
    const ux=(bx-ax)/L, uz=(bz-az)/L;
    const pt=(x,y,d)=>[ax+x*ux+d*nx,y,az+x*uz+d*nz];
    const out=[nx,0,nz], inside=[-nx,0,-nz];
    const red=rgb('#9c3c34'), brick=rgb('#a15436'), mortar=rgb('#b58669');
    // Continue the wallTools plain-wall texture across the sloped return.
    const uv=(s,y)=>[.025+(L/12-.025)*s/L,.06+((h-y0)/9-.06)*(y-y0)/(h-y0)];
    // The metal cap bends down towards both hips. Close the parapet
    // towards the pitch as well, so the upper silhouette holds in reverse.
    const path=[[.04,h+.04],[3.98,7.37],[6.74,7.37],[8.54,6.87],[10.43,h+.04]];
    for (let i=1;i<path.length;i++) {
        const [a,ya]=path[i-1], [b,yb]=path[i];
        for (const [d,n] of [[0,out],[-.235,inside]]) {
            mb.face4(pt(a,h,d),pt(b,h,d),pt(b,yb,d),pt(a,ya,d),col,n,TILE.plain,
                [uv(a,h),uv(b,h),uv(b,yb),uv(a,ya)]);
            mb.face4(pt(a,ya,d),pt(b,yb,d),pt(b,yb+.134,d),pt(a,ya+.134,d),red,n);
        }
        mb.face4(pt(a,ya+.134,0),pt(b,yb+.134,0),pt(b,yb+.134,-.235),pt(a,ya+.134,-.235),red,[0,1,0]);
    }
    for (const [a,y] of [path[0],path.at(-1)]) {
        const sign=a<1?-1:1;
        mb.face4(pt(a,h,0),pt(a,y+.134,0),pt(a,y+.134,-.235),pt(a,h,-.235),
            red,[sign*ux,0,sign*uz]);
    }
    // Keep the masonry on the wall, projecting only the cap of the flue.
    box(6.09,6.39,1.15,1.506,.44,brick,-.188);
    box(6.09,7.887,1.256,.116,.514,shadeRgb(brick,.71),-.184);
    const palette=[1,.74,1.22,.88,1.32].map(f=>shadeRgb(brick,f));
    function run(j,start,end,d) {
        const y=4.33+.093*j;
        const panel=(a,b,y0,y1,tint,offset)=>detail.face4(pt(a,y0,offset),pt(b,y0,offset),
            pt(b,y1,offset),pt(a,y1,offset),tint,out);
        panel(start,end,y,y+.093,mortar,d);
        for (let k=Math.floor(start/.306);k*.306-(j%2)*.153<end;k++) {
            const u=k*.306-(j%2)*.153, a=Math.max(u+.007,start), b=Math.min(u+.297,end);
            if (b-a>.022) panel(a,b,y+.008,y+.085,palette[(7*k+3*j)%palette.length],d+.009);
        }
    }
    for (let j=0;j<38;j++) {
        const left=j>=34?.545:.255+.009*j+.134*Math.sin(j*.78)+.063*Math.cos(j*2.6);
        const right=j>=34?.545:.304+.007*j+.112*Math.cos(j*1.22)+.068*Math.cos(j*2.87);
        run(j,6.08-left,6.08+right,j<22?.017:.054);
    }
    for (let j=1;j<=3;j++) run(j,[0,1.87,.58,1.32][j],5.77-.08*j,.015);
    run(0,3.15,4.08,.015);
    run(4,1.89,2.72,.015);
    run(4,4.37,4.86,.015);
    run(31,4.95,5.38,.015);
    for (let j=21;j<32;j++) run(j,3.80+.013*j,4.33+.05*(j%3),.014);
}

function roofStrips({box},L,h) {
    // No. 23. The strokes running across the roof are light through
    // multiple captures. The central specular highlight is not a finish.
    const cap=rgb('#a2a09b'), dark=rgb('#48474d');
    for (const s of [.253,.49,.648,.91]) {
        box(s*L,h-.018,.36,.078,7.73,dark,-3.97);
        box(s*L,h+.049,.146,.048,7.73,cap,-3.97);
    }
    // A pale rectangle with a darker inset in the second band from
    // the rear. Its function and the material below it are unresolved.
    box(.371*L,h-.018,.2*L,.074,6.51,rgb('#8b8988'),-3.97);
    box(.371*L,h+.045,.164*L,.033,5.93,rgb('#676469'),-3.97);
    for (const d of [-.071,-7.859]) box(L/2,h-.08,L,.19,.154,cap,d);
    box(L/2,h-.179,L,.12,.108,dark);
}

export function emitBogdanSide(b,k,mb,detail,edge,col) {
    const site=sites[b.sourceId], p=b.roofProfile;
    if (!site || site.k!==k || !b.reviewedNoShopfront || b.sourceColour || b.sourceRoofColour ||
        b.sourceSurface || b.assemblySurface || b.skip || b.overlapCut || b.holes?.length ||
        b.passages?.length || b.assembly || b.minH || b.flags&1 || edge.y0!==.18 || edge.h!==6.4 ||
        p?.shape!==site.shape || p.shapeSource!=='oblique image review estimate' || p.eavesM!==edge.h ||
        p.heightSource!=='style estimate' || Math.abs(b.h-p.totalM)>.00006 || Math.abs(p.totalM-site.top)>.00006 ||
        [p.raw,p.originalOSM].some(tags=>tags && Object.keys(tags).some(t=>t.startsWith('roof:') ||
            t==='height' || t==='min_height' || t==='building:levels')) ||
        b.ring.length!==site.ring.length ||
        site.ring.some(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])>.001)) return false;

    const {L,y0,h}=edge, tools=wallTools(mb,detail,edge);
    tools.panel(0,L,y0,h,col,0,TILE.plain);
    if (b.sourceId==='w1453379397') partyWall(tools,edge,col);
    else if (b.sourceId==='w539570254') roofStrips(tools,L,h);
    else tools.box(L/2,h-.096,L,.118,.146,rgb('#584338'));
    return true;
}
