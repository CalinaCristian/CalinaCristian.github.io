// The station's passenger level is open. The lower shop is enclosed along
// the southern guideway. See research/monorail-station.md.
import { spotWallColour } from '../wall-review.js';

const source = 'w161609433', south = 'w333355315';
const side = [[-7.1,-74.7],[-45.8,-70.9],[-46,-71.9],[-46.1,-74.4]];

// These perimeter walks on the deck appear as unlayered footways in the
// extract. A terrain-following walker on one ends up in the service bay.
export const stationDeckWays = new Set([south,'w333355314','w333355317','w516254425','w637649471']);

export function lowerStation(ctx, batch, soffit) {
    const station = ctx.data.buildings.find(b => b.id === source);
    const platform = ctx.data.ways.find(w => w.id === south);
    if (station?.k !== 'train_station' || station.layer !== 3 ||
        station.poly?.length !== 17 || station.poly[3][0] !== side[0][0] || station.poly[3][1] !== side[0][1] ||
        platform?.pts?.length !== 9 || side.some(([x,z],i) =>
            platform.pts[i+4][0] !== x || platform.pts[i+4][1] !== z)) return;
    const concrete = spotWallColour(station);
    if (!concrete) return;

    // Follow the angled outside edge of the platform. Offset north into
    // the space between the two rows of posts. The concourse at the west
    // rises over the wall, so carry concrete into the bank like the deck.
    const [[ex,ez],[wx,wz]] = side, len = Math.hypot(wx-ex,wz-ez);
    const dx = (wx-ex)/len, dz = (wz-ez)/len, yaw = -Math.atan2(dz,dx);
    const at = (s,d) => [ex+s*dx-d*dz,ez+s*dz+d*dx];
    const box = (s,d,y,w,t,h,col) => {
        const [x,z] = at(s,d);
        batch.box(x,y,z,w,h,t,col,'concrete',yaw);
    };
    const bottom = Math.min(...side.map(p => ctx.ground.heightAt(...p))) - .6;
    box(len/2,1.06,bottom,len,.28,soffit-bottom,concrete);
    ctx.poly([at(0,.92),at(len,.92),at(len,1.2),at(0,1.2)],
        {source,sources:[source],y0:bottom,y1:soffit});
    // The recessed-colour door is seen from the approaching train. Keep
    // its jambs, header and conduit entirely under the deck.
    const door = 7.9, foot = ctx.ground.heightAt(...at(door,1.25))-.08;
    const top = Math.min(foot+2.05,soffit-.18);
    if (top > foot) {
        box(door,1.22,foot,.96,.05,top-foot,'#858580');
        for (const s of [door-.51,door+.51]) box(s,1.24,foot,.066,.09,top-foot,'#505657');
        box(door,1.24,top,1.09,.09,.074,'#505657');
        box(door-.33,1.283,foot+.97,.18,.065,.05,'#cecbc0');
        box(door+.89,1.235,foot,.045,.06,soffit-foot,'#676d70');
        box(door+1.42,1.255,foot+.9,.16,.1,.33,'#a33b2b');
    }
    // Strip lights just under the platform lip and a yellow safety line.
    // Follow the inner edge exactly so neither floats above the slab.
    const [a,b] = platform.pts[7], [u,v] = platform.pts[0];
    const span = Math.hypot(u-a,v-b), angle = -Math.atan2(v-b,u-a);
    const strip = (s,y,offset,length,h,depth,tone) =>
        batch.box(a+((u-a)*s-(v-b)*offset)/span,y,b+((v-b)*s+(u-a)*offset)/span,
            length,h,depth,tone,'metal',angle);
    strip(span/2,soffit+.45,.22,span-.3,.014,.31,'#deac37');
    for (let i=2;i<span-1;i+=4) {
        strip(i,soffit-.092,.08,1.88,.092,.14,'#3c4544');
        strip(i,soffit-.087,-.014,1.68,.062,.055,'#fff5d8');
    }
}

export function paintStationFloor(ctx) {
    const station = ctx.data.buildings.find(b => b.id === source);
    if (!station || !ctx.skipBuildings.has(source)) return;
    ctx.painter.poly(station.poly,'#777773','slab');
    // The three platform ends project beyond the roof on the east.
    const platforms = ['w333355317',south].map(id => ctx.data.ways.find(w => w.id === id));
    if (platforms[0]?.pts.length === 7 && platforms[1]?.pts.length === 9) {
        ctx.painter.poly([platforms[0].pts[5],platforms[0].pts[0],platforms[1].pts[2],
            platforms[1].pts[5]],'#777773','slab');
    }
    // Keep the line below the island edge, following its real bend.
    const island = ctx.data.ways.find(w => w.id === 'w333355314');
    if (island?.pts.length === 8) ctx.painter.line(island.pts.slice(3,5),.17,'#d6af46','slab');
}
