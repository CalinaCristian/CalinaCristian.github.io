// Garibaldi school approach. Photo references and the limits of the repeated
// apartment layout are in research/garibaldi-houses.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

// Positions are guards against remapping. Draw on the source ring itself.
// On each street side read the loggias left to right from the pavement.
// 0 = open ironwork, 1 = pale replacement frame, 2 = older stained wood,
// 3 = partly open with a green parapet. The two entries use separate stairs.
const houses = {
    w39348377: { west:true, roof:'gabled', seed:0, top:'#c9c4b7',
        lower:[2,1,1,2], upper:[1,0,1,3],
        corners:[[195.16,-221.82],[187.71,-187.70],[175.49,-190.36],[182.95,-224.48]] },
    w39348378: { west:true, roof:'hipped', seed:1,
        lower:[1,2,2,1], upper:[1,1,2,1],
        corners:[[186.24,-181.25],[179.05,-147.07],[167.72,-149.45],[174.91,-183.62]] },
    w39348381: { roof:'gabled', seed:2, lower:[0,1,2,1], upper:[2,1,1,2],
        corners:[[195.84,-142.77],[203.21,-176.58],[215.90,-173.82],[208.53,-140.02]] },
    w39348382: { roof:'gabled', seed:3, lower:[2,0,1,1], upper:[2,1,1,0],
        corners:[[205.23,-184.31],[213.00,-218.05],[226.11,-215.04],[218.34,-181.30]] },
    w39348383: { roof:'gabled', seed:4, lower:[2,1,0,2], upper:[1,2,1,2],
        corners:[[215.37,-226.49],[217.59,-236.58],[221.17,-252.84],[222.80,-260.23],[235.62,-257.40],[228.18,-223.66]] },
};

export function garibaldiHouse(b) {
    const site=houses[b.sourceId];
    if (!site || b.type!=='apartments' || b.levels!==3 || b.flags&1 || b.sourceColour ||
        b.minH>0 || b.assembly || b.overlapCut || b.passages?.length || b.holes?.length ||
        b.roofProfile?.shape!==site.roof || !(Math.abs(b.roofProfile.eavesM-9.6)<.012) ||
        b.ring?.length!==site.corners.length ||
        site.corners.some(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])>.025)) return null;
    return site;
}

const render=TILE.plain+6*16, iron=rgb('#414743'), glass=rgb('#b6c1c2');
const stone=rgb('#b1a99a'), porcelain=rgb('#e5e3d9'), sage=rgb('#536d60');
const brass=rgb('#c2a778'), timber=rgb('#704332'), zinc=rgb('#928f84');

// Left and right here are relative to the viewer. Opaque faces and glazing
// share the main building atlas. Keep the thinner fittings in the near cell.
function relief(solid,detail,a,b,nx,nz) {
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]), yaw=Math.atan2(nx,nz);
    const at=(x,d)=>[a[0]+x*nz+d*nx,a[1]-x*nx+d*nz];
    const panel=(mesh,x,y,w,h,d,c)=>mesh.wall(...at(x-w/2,d),...at(x+w/2,d),y,y+h,nx,nz,c);
    const strip=(...args)=>panel(detail,...args);
    const box=(x,y,w,h,d,c,start=-.006)=>{
        const [X,Z]=at(x,start+d*.5);
        detail.box(X,y,Z,w,h,d,yaw,c);
    };
    function window(x,y,w,h,d,variant,frame) {
        const u=((variant%4)+.5)/4, v=(Math.floor(variant/4)%2+.5)/2;
        panel(solid,x,y-.034,w+.105,h+.076,d,shadeRgb(frame,.75));
        solid.wall(...at(x-w/2,d+.021),...at(x+w/2,d+.021),y,y+h,nx,nz,glass,
            u-.069,u+.069,v-.098,v+.098,11);
        // The world shader divides the panes and draws a transom based on
        // real width. Extra interior mullions would double that joinery.
        for(const side of [-1,1])strip(x+side*w*.5,y,.046,h,d+.044,frame);
        strip(x,y+h-.027,w,.045,d+.047,frame);
        box(x,y-.078,w+.15,.076,.117,zinc,d-.025);
    }
    function condenser(x,y) {
        box(x,y,.72,.49,.291,porcelain);
        for(let i=-3;i<=3;i++)strip(x-.091,y+.236+.052*i,2*Math.sqrt(.034-(.052*i)**2),.032,.304,iron);
        strip(x+.143,y+.07,.023,.35,.305,zinc);
    }
    return {L,at,nx,nz,strip,box,window,condenser,solid};
}

function entry(f,x,c,door) {
    const {strip,box,solid,at,nx,nz}=f;
    const j=shadeRgb(c,.52), left=x-1.185, right=x+1.185;
    // A recessed vestibule behind the unchanged collision line. The two
    // jambs and soffit touch the remaining wall at the original edge.
    for (const side of [-1,1]) {
        const u=x+side*1.185;
        solid.wall(...at(u,0),...at(u,-.43),.18,2.803,-side*nz,side*nx,j);
    }
    solid.wall(...at(left,-.43),...at(right,-.43),.18,2.803,nx,nz,shadeRgb(c,.37));
    box(x,.285,1.61,2.4,.032,door,-.402);
    for(const sign of [-1,1]){
        const centre=x+sign*.38;
        strip(centre,1.035,.621,1.497,-.348,rgb('#3a4649'));
        strip(centre,.455,.61,.455,-.346,shadeRgb(door,.73));
        strip(centre,2.162,.64,.042,-.326,door);
    }
    const slab=(y,w,h)=>{
        const [X,Z]=at(x,-.126);
        solid.box(X,y,Z,w,h,.614,Math.atan2(nx,nz),stone);
    };
    slab(2.803,2.576,.132);
    strip(x,2.654,2.304,.124,-.34,j);
    strip(x+.065,1.089,.047,.318,-.302,brass);
    box(x+.979,1.204,.126,.259,.044,iron,-.401);
    strip(x+.978,1.385,.091,.04,-.331,porcelain);
    strip(x,1.912,.296,.196,-.306,rgb('#ccc7b7'));
    strip(x+1.474,1.855,.33,.238,.041,rgb('#2d4f6c'));
    strip(x+1.474,1.969,.253,.033,.062,porcelain);
    slab(.18,2.361,.145);
}

function loggia(f,x,y,w,kind,seed,plaster) {
    const {strip,box,window,solid,at,nx,nz}=f;
    // A continuous slab, side returns and an inset door prevent sky showing
    // through the room when walking close to an open balcony.
    const color=kind===3 ? sage : shadeRgb(plaster,kind===1?1.10:.86);
    const [l,r]=[x-w/2,x+w/2], frame=kind===2?timber:porcelain;
    box(x,y,w+.127,.154,.901,stone);
    for(const sign of [-1,1]){
        const offset=x+sign*(w/2-.035);
        box(offset,y+.154,.07,.791,.837,color);
        if(kind===1||kind===2) {
            const side=x+sign*w*.5;
            const normal=[sign*nz,-sign*nx];
            const pane=(d,D,lo,hi,c,off,tile=-1)=>solid.wall(
                ...at(side+off*sign,d),...at(side+off*sign,D),y+lo,y+hi,...normal,c,.059,.115,.17,.324,tile);
            pane(.004,.839,.945,2.94,frame,0);
            pane(.081,.775,1.042,2.785,glass,.017,11);
            pane(.064,.79,2.317,2.365,frame,.038);
        }
    }
    if(kind===0||kind===3){
        window(x,y+.22,w-.32,2.376,.045,seed,timber);
        for(let j=0;j<16;j++)strip(l+w*(j+.5)/16,y+.15,.026,.92,.851,iron);
        box(x,y+1.016,w+.081,.055,.062,iron,.823);
        if(kind===3)strip(x,y+.201,w-.028,.752,.872,sage);
    }else{
        // Recessed wall and side returns remain visible at oblique angles.
        solid.wall(...at(l,.809),...at(r,.809),y+.112,y+2.964,nx,nz,color);
        window(x,y+.992,w-.115,1.758,.84,seed,frame);
        strip(x,y+.922,w,.064,.849,shadeRgb(color,.74));
        if(kind===2)for(let j=1;j<4;j++)strip(l+j*w/4,y+.198,.033,.667,.854,zinc);
    }
    box(x,y+2.904,w+.126,.109,.923,shadeRgb(stone,.82));
}

function frontage(f,site,plaster) {
    const {L,window,box,strip,condenser}=f;
    // Each half of the long wall is reached by its own stair. At 9 the
    // narrow paired windows straddle the centre above stair B.
    for(let stair=0;stair<2;stair++) {
        const x=L*(.25+.5*stair);
        const s=site.seed*2+stair;
        entry(f,x+.08,plaster,s%3===1?timber:iron);
        for(let floor=1;floor<=2;floor++){
            const y=3.117+(floor-1)*3.128;
            for(const sign of [-1,1]){
                const index=2*stair+(sign===1?1:0);
                const frame=(s+floor+index)%3===0?timber:porcelain;
                window(x+sign*1.042,y+.846,.921,1.364,.045,s+index+floor,frame);
                const u=x+sign*4.296, kind=(floor===1?site.lower:site.upper)[index];
                loggia(f,u,y,2.91,kind,s+floor+index,plaster);
                if(floor===1)window(u,1.083,2.186,1.49,.048,s+index,frame);
            }
        }
        if((site.seed+stair)%2)condenser(x+1.999,4.093);
        if(!stair&&site.seed>1)condenser(x-2.166,7.116);
        // Rainwater pipe and ties along the outer reveal.
        const pipe=x+(stair?1:-1)*6.078;
        box(pipe,.272,.078,9.193,.082,zinc,.015);
        for(let y=.608;y<9;y+=2.176)strip(pipe,y,.129,.072,.132,iron);
    }
    box(L*.5,9.383,L+.042,.108,.249,iron);
    strip(L*.5,9.26,L,.105,.024,shadeRgb(plaster,.58));
}

// Face 0 is always the source street edge here. No. 26A subdivides its
// straight frontage into three collinear segments. Keep all three backing
// panels on their individual edges and place the relief once across them.
export function emitGaribaldi(solid,detail,b,site,k,face,plaster) {
    const {ax,az,bx,bz,L,nx,nz,h,y0}=face;
    const last=b.ring.length-3;
    const street=k<last, end=k===last || k===b.ring.length-1;
    if(!street&&!end)return false;
    const band=(low,high,col)=>solid.wall(ax,az,bx,bz,low,high,nx,nz,col,0,L/4.2,low/3,high/3,render);
    const base=shadeRgb(plaster,.59);
    band(6.242,h,site.top ? rgb(site.top) : plaster);
    if(street){
        const a=b.ring[last], z=b.ring[0], span=Math.hypot(z[0]-a[0],z[1]-a[1]);
        const start=Math.hypot(a[0]-bx,a[1]-bz);
        // Clip both door openings independently on every OSM segment.
        const at=u=>[bx+(ax-bx)*u/L,bz+(az-bz)*u/L];
        let cursor=0;
        const spanTo=end=>{
            if(end<=cursor)return;
            const l=at(cursor),r=at(end);
            solid.wall(...l,...r,y0,.653,nx,nz,base,cursor/4,end/4,0,.2,render);
            solid.wall(...l,...r,.653,2.803,nx,nz,plaster,cursor/4,end/4,.2,.93,render);
        };
        for(const f of [.25,.75]){
            const x=span*f+.08-start;
            spanTo(Math.min(L,x-1.185));
            cursor=Math.max(cursor,x+1.185);
        }
        spanTo(L);
        band(2.803,6.242,plaster);
        if(k===0)frontage(relief(solid,detail,a,z,(a[1]-z[1])/span,(z[0]-a[0])/span),site,plaster);
    }else{
        band(y0,.653,base);
        band(.653,6.242,plaster);
        // The visible end at the kiosk has just one narrow stack of
        // windows. Keep the broad blank flank under the east gable.
        const f=relief(solid,detail,[bx,bz],[ax,az],nx,nz);
        if(site.west){
            for(let j=0;j<3;j++)f.window(L*(nz>0?.41:.59),1.046+j*3.13,1.213,1.621,.04,j+site.seed,porcelain);
        }
        f.box(L/2,9.389,L,.131,.15,shadeRgb(plaster,.73));
        f.strip(L/2,.624,L,.083,.03,stone);
    }
    return true;
}
