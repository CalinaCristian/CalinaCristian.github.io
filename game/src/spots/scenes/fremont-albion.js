// South side of the alley garage behind 3647 Albion. The roof and collision
// stay with the mapped volume. Photo and measurements in research/fremont-albion.md.
import { GeoBatch } from '../kit.js';
import { spotWallColour } from '../wall-review.js';

const id = 'w234934702';
const footprint = [[146.5,-148],[152.8,-148.1],[152.8,-143.9],[151.2,-143.9],
    [151.2,-142.9],[147.5,-142.9],[147.5,-144.1],[146.6,-144.1]];
const allowed = new Set(['id','k','poly','backdrop','estimatedHeight','estimatedRoof','reviewedFloors','_bb']);

export function albionGarage(ctx) {
    if (ctx.data.id !== 'fremont-troll' || ctx.skipBuildings.has(id)) return;
    const b = ctx.data.buildings.find(row=>row.id===id);
    if (!b || b.k!=='yes' || !b.backdrop || b.estimatedHeight!==3 || b.estimatedRoof!=='gabled' ||
        b.reviewedFloors!==1 || Object.keys(b).some(k=>!allowed.has(k)) ||
        JSON.stringify(b.poly)!==JSON.stringify(footprint)) return;
    const colour = spotWallColour(b);
    const body = ctx.extras.buildings.geometryCache.volumes.find(v=>v.source===id);
    if (!colour || !body || body.residual || Math.abs(body.h-body.datum-2.25)>.01) return;
    const { minH, h } = body, [x1,z] = b.poly[4], [x0] = b.poly[5];
    const w = x1-x0, x = (x1+x0)/2;
    const batch = new GeoBatch(), trim = '#d8cabe', shadow = '#71645c';
    const box = (cx,y,d,width,height,depth,tone) => batch.box(cx,y,z+d,width,height,depth,tone,'paint');
    // Horizontal overlapping boards on the exposed projection. Leave the
    // recessed cuts at each end and other sides of the garage untouched.
    const count = Math.ceil((h-minH)/.155), pitch = (h-minH)/count;
    for (let i=0; i<count; i++) {
        const lo = minH+i*pitch, hi = lo+pitch;
        const lip = lo+.009;
        batch.quad([x0,lip,z+.042],[x1,lip,z+.042],[x1,hi,z+.021],[x0,hi,z+.021],colour,'paint');
        batch.quad([x0,lo,z+.042],[x1,lo,z+.042],[x1,lip,z+.042],[x0,lip,z+.042],shadow,'paint');
        batch.quad([x0,lo,z+.019],[x1,lo,z+.019],[x1,lo,z+.042],[x0,lo,z+.042],shadow,'paint');
    }
    for (const cx of [x0+.028,x1-.028]) box(cx,minH,.035,.06,h-minH,.054,trim);
    // Low eave, shaded reveal, faded blue-green sash and projecting sill.
    box(x,h-.085,.114,w+.20,.085,.282,shadow);
    box(x,h-.077,.263,w+.20,.084,.035,trim);
    const left = x0+.48, right = x1-.39, sill = h-.66;
    const center = (left+right)/2, span = right-left;
    box(center,sill,.056,span,.475,.062,'#8ca09b');
    for (let j=0;j<4;j++) {
        const width = (span-.06)/4;
        batch.box(left+.03+(j+.5)*width,sill+.043,z+.098,width-.044,.385,.023,
            (_,y)=>y>sill+.24 ? '#2f4344' : '#1d3032','darkglass');
    }
    box(center,sill-.033,.091,span+.12,.046,.169,trim);
    box(center,sill+.47,.078,span+.055,.032,.111,trim);
    const group = batch.build('fremont-albion');
    group.userData.source = id;
    ctx.add(group);
}
