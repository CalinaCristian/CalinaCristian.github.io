// Distinct elevations on the SeaTac parcels in research/seatac-cascade.md.
// The built-in estimates apply only to unsurveyed portions of the buildings.
import { rgb, shadeRgb } from './geobuild.js';
import { ringArea } from './building-parts.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { WALL_TONES } from './building-wall-tones.js';
import { TILE } from './world-shared.js';

// The west side faces Cascade Court. The other side faces a parking lot.
// The opaque inter-storey panel, two glazed storeys and narrow intermediate bars
// are visible from both sides. Keep the skillion cap and solid OSM outline.
export function cascadeLink(b, mb) {
    const { ring, roofProfile:p } = b;
    const sign = Math.sign(ringArea(ring));
    const metal = rgb('#b9b5a7'), edge = rgb('#61594f'), shadow = rgb('#3f4440');
    const panel = rgb(b.sourceColour || '#ad9f8a');
    const west = rgb(b.sourceColour || WALL_TONES[b.sourceId] || panel);
    const glass = [rgb('#597569'),rgb('#8eafae'),rgb('#678282'),rgb('#81a3a3')];
    for (const [i,[x,z]] of ring.entries()) {
        const [u,v] = ring[(i+1)%ring.length];
        const dx = u-x, dz = v-z, len = Math.hypot(dx,dz);
        const nx = sign*dz/len, nz = -sign*dx/len;
        const strip = (a,b,lo,hi,c,glazed=false) => mb.wall(x+dx*a,z+dz*a,x+dx*b,z+dz*b,
            lo,hi,nx,nz,c,0,.25,0,.5,glazed ? TILE.glass+13*16 : -1);
        if (Math.abs(dx)>Math.abs(dz)) {
            strip(0,1,0,p.eavesM,panel);
            continue;
        }
        if (i===2 || i===3) {
            // The short eastern jogs meet the covered approach at the
            // southern end. A dark opening sits between two pale returns.
            const buff=rgb('#d9c7a7'), surround=rgb('#534e45');
            strip(0,1,0,p.eavesM,buff);
            mb.box(x+.022,4.94,z+dz/2,.11,.22,len,0,metal);
            if (i===3) {
                mb.box(x+.027,.07,z+dz/2,.074,2.84,1.84,0,surround);
                for (const s of [-1,1]) {
                    const centre=z+dz/2+s*.432;
                    mb.box(x+.082,.12,centre,.055,2.27,.798,0,glass[0]);
                    mb.box(x+.125,.94,z+dz/2+s*.135,.044,.43,.038,0,metal);
                }
                mb.box(x+.083,2.48,z+dz/2,.06,.318,1.65,0,shadow);
            }
            continue;
        }
        strip(0,1,0,.17,edge);
        strip(0,1,2.69,2.75,shadow);
        strip(0,1,2.75,2.96,i===0 ? west : panel);
        strip(0,1,2.96,3.02,metal);
        strip(0,1,5.03,p.eavesM,edge);
        // Keep posts continuous across both floors, raised every second bay.
        const n = Math.max(1, Math.round(len/1.29));
        for (let j=0;j<n;j++) {
            const t=j/n, end=(j+1)/n;
            const post = j%2 ? .051 : .088;
            const pane = t+post/len;
            strip(t,pane,.17,2.69,metal);
            strip(t,pane,3.02,5.03,metal);
            if (!(j%2)) mb.box(x+dx*t+nx*.026,.16,z+dz*t+nz*.026,
                .114,4.93,.053,0,metal);
            const tint = [.95,.78,.83,.91,1][j%5]*(i===0 ? 1 : .74);
            for (const [base,sill,top,k] of [[.17,.96,2.69,0],[3.02,3.81,5.03,2]]) {
                strip(pane,end,base,sill,shadeRgb(glass[k],tint),true);
                strip(pane,end,sill,sill+.047,metal);
                strip(pane,end,sill+.047,top,shadeRgb(glass[k+1],tint),true);
            }
        }
    }
    // The three square raised fittings are also visible in the 2019 orthophoto.
    for (const z of [610,616.93,625.08]) {
        const x=ring[0][0]+.83;
        mb.box(x,p.eavesM,z,1.04,.85,1.04,0,edge);
        mb.box(x,p.eavesM+.85,z,1.13,.07,1.13,0,metal);
    }
    const roof=roofMesh(ring,b.holes,p,triangulate);
    return { ...roof, wallColours:roof.walls.map(()=>edge) };
}

// The light strip in the aerial is a porch inside the west edge of the
// mapped roof. The camera sees its three posts, the west boards, and the
// south gable. The enclosure occupies the darker remainder of the footprint.
export function windsorGable(b, mb) {
    const { ring, roofProfile:p } = b;
    const [[east,north],[west],[,south]]=ring;
    const face=west+2, ridge=(face+east)/2, eave=p.eavesM, len=south-north;
    const cream=rgb(b.sourceColour || '#e2cfac'), board=rgb(b.sourceColour || WALL_TONES[b.sourceId] || cream);
    const frame=rgb('#f8e4ba'), shade=rgb('#776149'), blue=rgb('#415569');
    const glass=rgb('#3b4248'), dark=rgb('#1b2024'), zinc=rgb('#afa693');
    const box=(x,y,z,w,h,d,c)=>mb.box(x,y,z,w,h,d,0,c);
    const front=(u,y,w,h,d,c,offset=0)=>mb.box(face-offset-d/2,y,north+u,d,h,w,0,c);
    // Lap courses on the west elevation. Body planks and their bottom
    // shadows share an edge, keeping their colours stable at a distance.
    const courses=17, step=eave/courses;
    for(let i=0;i<courses;i++){
        const y=i*step;
        mb.wall(face,north,face,south,y,y+.012,-1,0,shadeRgb(board,.71));
        mb.wall(face,north,face,south,y+.012,y+step,-1,0,board);
        mb.wall(face,south,east,south,y,y+.012,0,1,shadeRgb(cream,.75));
        mb.wall(face,south,east,south,y+.012,y+step,0,1,cream);
    }
    mb.wall(face,north,east,north,0,eave,0,-1,cream);
    mb.wall(east,north,east,south,0,eave,1,0,cream);
    // The left utility door, a narrow three-light window and the red entry.
    front(1.2,.03,1.32,2.11,.045,shade);
    front(1.2,.06,1.21,2,.021,frame,.045);
    front(.79,.93,.11,.094,.082,zinc,.066);
    front(4.32,1.21,2.49,.85,.09,frame);
    for(let i=0;i<3;i++){
        const u=3.54+i*.78;
        front(u,1.28,.716,.696,.018,glass,.09);
        front(u,1.28,.716,.176,.012,dark,.108);
    }
    front(4.32,1.157,2.61,.067,.163,frame);
    front(7.69,.02,1.13,2.28,.042,frame);
    front(7.69,.05,.969,2.19,.028,rgb('#792c22'),.042);
    front(7.69,1.04,.6,.96,.027,shade,.07);
    front(7.69,1.082,.522,.882,.014,dark,.097);
    front(7.69,1.43,.428,.244,.014,rgb('#c6c5b1'),.111);
    front(7.34,.96,.078,.103,.08,zinc,.07);
    // Paired side lights, service box and conduit on the south return.
    box(ridge,1.01,south+.035,1.21,1.148,.078,frame);
    for(const s of [-1,1])box(ridge+s*.279,1.094,south+.091,.486,.996,.046,glass);
    box(face+.84,0,south+.035,.048,2.49,.05,zinc);
    box(face+.84,1.32,south+.087,.31,.42,.16,zinc);
    box(face+.84,1.475,south+.184,.147,.154,.04,shade);
    box(ridge,2.52,south+.043,.214,.152,.092,dark);
    box(ridge,2.52,south+.104,.16,.096,.042,frame);
    // Leave a clear through path between the posts and the front wall.
    for (const u of [.063,len-.063]) front(u,0,.113,eave,.072,frame);
    const rect=(x0,x1,z0,z1)=>[[x1,z0],[x0,z0],[x0,z1],[x1,z1]];
    const solids=[rect(face,east,north,south)];
    // A narrow hardstanding under the canopy meets the cross path at
    // the south end. Keep the modelled pad below the door and curb.
    box(face-.832,0,(north+south)/2,1.65,.078,len,rgb('#c3bdb1'));
    const postX=west+.16;
    for (const u of [.19,len/2,len-.19]) {
        const z=north+u;
        box(postX,0,z,.14,eave-.08,.14,frame);
        solids.push(rect(postX-.07,postX+.07,z-.07,z+.07));
    }
    box(postX-.088,.02,south-.21,.06,eave-.09,.06,frame);
    // Slab soffit, trim, gutter and vented end. The two outer strips sit
    // exactly under the roof planes. In the collision model the porch is
    // open at pedestrian height up to the bottom of the fascia.
    const soffit=eave-.165;
    box((face+west)/2,soffit,(north+south)/2,2,.164,len,shade);
    box(west+.031,soffit+.001,(north+south)/2,.09,.16,len,blue);
    box(west+.003,eave-.063,(north+south)/2,.074,.063,len,frame);
    for (const [z,s] of [[north,-1],[south,1]]) {
        mb.face3([face,eave,z],[ridge,b.h,z],[east,eave,z],cream,[0,0,s]);
        for(const [x,y,u,v] of [[west,eave,face,eave],[face,eave,ridge,b.h],[ridge,b.h,east,eave]]) {
            const f=z+s*.061;
            mb.face4([x,y,f],[u,v,f],[u,v-.162,f],[x,y-.162,f],blue,[0,0,s]);
            mb.face4([x,y,z],[u,v,z],[u,v,f],[x,y,f],dark,[0,1,0]);
        }
    }
    const faces=[], colours=[];
    const add=(x,y,u,v,col)=>{
        const a=[x,y,north],c=[u,v,south];
        faces.push([a,[u,v,north],c],[a,c,[x,y,south]]);
        colours.push(col,col);
    };
    const top=rgb(b.sourceRoofColour || '#555450');
    add(west,eave,face,eave,rgb(b.sourceRoofColour || '#e5e3db'));
    add(face,eave,ridge,b.h,top);
    add(ridge,b.h,east,eave,top);
    return {
        faces, colours, walls:[], wallNormals:[],
        bands:[{ y0:0,y1:soffit,polys:solids },{ y0:soffit,y1:b.h,polys:[ring] }],
        heightAt(x,z,radius=0) {
            if(Math.hypot(Math.max(west-x,x-east,0),Math.max(north-z,z-south,0))>radius+1e-6) return null;
            return eave+p.riseM*Math.max(0,1-Math.abs(x-ridge)/(east-ridge));
        }
    };
}
