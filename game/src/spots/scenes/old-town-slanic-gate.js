// Slănic entrance to Colțea. The original solids, roofs and collisions stay
// in the source plan. See research/old-town-east-sightlines.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';

const guard = [[429,-368.2],[430.9,-371.5],[432.6,-370.6],[434.1,-373.2],[440.4,-369.6],[437,-363.7]];
const utility = [[423.9,-362.8],[432.6,-358.1],[428.9,-351.1],[420.1,-355.8]];
const same = (p,q) => p?.[0] === q[0] && p[1] === q[1];

function match(ctx,id,outline,height) {
    const b = ctx.data.buildings.find(b => b.id === id);
    if (b?.k !== 'yes' || b.estimatedHeight !== height || b.part || b.hasParts || b.holes?.length ||
        b.h != null || b.lv != null || b.minH != null || b.minLv != null || b.roof || b.roofH != null ||
        b.roofTags || b.shop || b.amenity || ctx.skipBuildings.has(id) ||
        b.poly?.length !== outline.length || !outline.every((p,i) => same(b.poly[i],p))) return;
    const v = ctx.extras.buildings.geometryCache.volumes.find(v => v.source === id);
    const colour = spotWallColour(b);
    if (colour && v && Math.abs(v.roofTop-v.datum-height) < .01) return { b, base:v.datum, height, colour };
}

// Suppress the generic multi-bay window pattern even on the short returns.
function faces(batch,{b,base,height,colour}) {
    return b.poly.map((p,i,ring) => {
        const f = streetWall(batch,ring[(i+1)%ring.length],p,base);
        f.box(f.span/2,-.14,f.span+.06,height+.14,.035,.04,colour);
        f.box(f.span/2,height-.105,f.span+.13,.1,.07,.045,'#676870');
        return f;
    });
}

function booth(batch,walls) {
    const face = walls[5], end = walls[4];
    const pane = (f,x,y,w,h,glass) => {
        f.box(x,y,w,h,.11,.08,'#e3ddd7');
        f.panel(x,y+.06,w-.12,h-.12,.12,glass);
        f.box(x,y-.035,w+.08,.055,.17,.14,'#c3bcb3');
    };
    // Viewed from the drive, proceeding from the courtyard towards Slănic.
    for (const x of [2.2,5.85]) {
        pane(face,x,.12,1.04,2.1,'#36333a');
        face.panel(x,.78,.92,.05,.13,'#ccc7bf');
        face.panel(x+.37,1.04,.055,.26,.14,'#b3ab9c');
        face.panel(x-.39,.85,.07,1.23,.126,'#52515a');
    }
    pane(face,4.05,.85,1.04,1.35,'#d1cbc6');
    face.panel(4.05,.9,.73,.66,.14,'#312f35');
    pane(face,7.5,.89,1.07,1.32,'#433c3d');
    pane(end,1.05,.9,1.28,1.38,'#b5aca2');
    pane(end,2.82,.15,1.03,2.13,'#393338');
    end.box(5.24,.08,2.89,2.95,.09,.06,'#342f31');
    for (let i=0; i<16; i++) end.panel(3.9+i*.177,.08,.045,2.95,.108,'#51494a');

    // The thin awning rounds the street end and returns over the side door.
    const run = face.span, rim = [face.point(-.2,-.15),face.point(-.2,1.19)];
    for (let i=0; i<=8; i++) {
        const a = i*Math.PI/16;
        rim.push(face.point(run-.49+1.18*Math.sin(a),.01+1.18*Math.cos(a)));
    }
    rim.push(face.point(run+.69,-3.63),face.point(run-.15,-3.63),face.point(run-.15,-.15));
    batch.prism(rim,face.base+2.89,face.base+3.035,'#565866','paint',{bottom:true});
    for (let x=.13; x<run; x+=1.05) face.box(x,2.83,.06,.065,1.17,1.15,'#37343b');
}

function cabinets(f) {
    for (const x of [2.45,7.27]) {
        f.box(x,.095,1.19,2.21,.132,.1,'#8c8a86');
        f.panel(x,.155,1.07,2.09,.143,'#cfcec4');
        for (const y of [.2,1.72]) {
            f.panel(x,y,.94,.45,.154,'#575b5c');
            for (let i=0; i<5; i++) f.panel(x,y+.035+i*.089,.94,.049,.167,'#c6c7bf');
        }
        f.box(x-.41,.97,.055,.24,.202,.07,'#434345');
    }
}

export function addSlanicGate(ctx) {
    if (ctx.data.id !== 'buc-old-town') return;
    const drive = ctx.data.ways.find(w => w.id === 'w452227694' && w.k === 'service');
    const fence = ctx.data.ways.find(w => w.id === 'w1171521053' && w.k === 'fence');
    if (!same(drive?.pts[1],[423.5,-367.6]) || !same(drive.pts[2],[436.1,-360.4]) ||
        !same(fence?.pts[2],drive.pts[2]) ||
        !same(fence.pts[1],[417.4,-329.4]) || !same(fence.pts[3],[447,-378.7])) return;
    const north = match(ctx,'w452227438',guard,3.2);
    const south = match(ctx,'w174965587',utility,3.6);
    if (!north || !south) return;
    const batch = new GeoBatch();
    booth(batch,faces(batch,north));
    cabinets(faces(batch,south)[0]);
    // Pave both verges up to the two surveyed walls. The far ground texture
    // otherwise interpolates strips of lawn into the narrow asphalt lane.
    const lane = streetWall(null,drive.pts[1],drive.pts[2],0);
    ctx.painter.poly([lane.point(-.5,-3.85),lane.point(lane.span+.3,-3.85),
        lane.point(lane.span+.3,4.15),lane.point(-.5,4.15)],'#69676a','asphalt');
    // The normal barrier builder leaves a 4.4 m gap here. Frame the gap
    // without blocking the mapped emergency approach or adding another fence.
    for (const p of [fence.pts[1],fence.pts[3]]) {
        const f = streetWall(batch,fence.pts[2],p,0);
        const [x,z] = f.point(2.4,0), y = ctx.ground.heightAt(x,z);
        f.box(2.4,y-.06,.4,2.46,.2,.4,'#c9c1b6');
        f.box(2.4,y+2.4,.49,.075,.245,.49,'#534d4e');
        batch.cyl(x,y+2.475,z,.047,.15,'#35343b','paint',8);
        batch.sphere(x,y+2.715,z,.13,.14,.13,'#ede8dd','paint',8,5);
    }
    ctx.add(batch.build('coltea-slanic-gate'));
}
