// Kiseleff, street and drive elevations only. Mapillary, kaartcam (Jan 2019):
// 785592395422799 and 262127058935727 show the stepped cornice and dark soffit,
// 396065478091130, 3020925071566081 and 342657017282430 the white corner at 55,
// 179075487431419 the plainer yellow range across the drive. Detail views by
// rsandu: 197367022213665 (Jun 2020, cornice), 497032854831387 (Oct 2017, sills).
// Trim dimensions are estimates fitted to the existing eclectic window bays.
import { GeoBatch, polyArea } from '../kit.js';
import { facadeStyle } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';

// Consecutive edges in the Arc source rings, starting at the given vertex.
// At the turn of w908994664 end on whole bays clear of the paved sidewalk.
const fronts = {
    w361808007: { start:0, trim:'#dcc8a8', stone:'#a69176' },                // Vila 1
    w361807951: { start:0, trim:'#ebd5ad', stone:'#b39a76' },                // Vila 2
    w361807950: { start:1, trim:'#eee5cd', stone:'#bdae8d', skip:6 },        // Vila 4
    w361807949: { start:1, trim:'#e1c7a5', stone:'#ab9173', stop:2 },        // Vila 5
    w217851563: { start:2, trim:'#ece9e1', stone:'#b9aea0' },                // Dragne
};

export function kiseleffVillas(ctx) {
    const batch = new GeoBatch(), style = facadeStyle('eclectic');
    const sill = style.floor * style.win[1], head = style.floor * (1 + style.win[3]);
    for (const b of ctx.data.buildings) {
        const front = fronts[b.id];
        if (!front || ctx.skipBuildings?.has(b.id) ||
            b.poly?.length !== (b.id === 'w217851563' ? 5 : 4)) continue;
        const { ring, datum, bottom, profile } = sourceRecord(b, 0, ctx.ground);
        const sign = Math.sign(polyArea(ring)), h = profile.eavesM;
        const { start, trim, stone } = front;
        const rearRange = b.id === 'w361807950';
        for (let i = start; i <= start + (rearRange ? 0 : 1); i++) {
            const [x,z] = ring[i], [u,v] = ring[(i+1) % ring.length];
            const length = Math.hypot(u-x,v-z);
            if (length < 1) continue;
            const dx = (u-x)/length, dz = (v-z)/length;
            const yaw = Math.atan2(-dz,dx);
            // Same rounding as sourceWallGeometry, including partial runs.
            const bays = Math.max(1, Math.round(length/style.bay)), pitch = length/bays;
            const first = front.skip ?? 0, last = i === start ? bays : front.stop ?? bays;
            function piece(a, end, low, high, depth, colour) {
                const s = (a+end)/2, out = sign*(depth-.015)/2;
                batch.box(x+dx*s+dz*out, datum+low, z+dz*s-dx*out,
                    end-a, high-low, depth+.015, colour, 'stone', yaw);
            }
            // Carry the first face through the common corner to meet its return.
            if (!rearRange) {
                const band = (low, high, depth, colour) => piece(0,
                    last*pitch + (i === start ? depth : 0), low, high, depth, colour);
                band(bottom-datum, .29, .075, stone);
                band(.29, .395, .13, trim);
                piece(0, .28, .395, h-.03, .046, trim);
                if (last === bays) piece(length-.28, length + (i === start ? .046 : 0), .395, h-.03, .046, trim);
                // The white front's 7.2 m roof is flush with the window heads.
                if (h-head >= .6) {
                    band(h-.58, h-.50, .10, stone);
                    band(h-.40, h-.27, .17, '#907e68');
                    band(h-.27, h-.12, .26, trim);
                    band(h-.12, h-.02, .30, stone);
                }
            }
            // Raised sill stones and shallow ledges below the painted ironwork.
            // Only the light window trim is clear on the distant rear range.
            for (let bay = first; bay < last; bay++) {
                const mid = (bay+.5)*pitch, half = pitch*.264;
                piece(mid-half, mid+half, sill-.18, sill-.06, .135, trim);
                piece(mid-half, mid+half, style.floor+sill-.23, style.floor+sill-.11,
                    rearRange ? .135 : .225, rearRange ? trim : stone);
                if (!rearRange) for (const d of [-1,1]) {
                    const bracket = mid+d*(half-.19);
                    piece(bracket-.08, bracket+.08, sill-.30, sill-.18, .095, stone);
                }
            }
        }
    }
    if (!batch.tris) return;
    const group = batch.build('kiseleff-villas', {castShadow:false});
    group.userData.noFloor = true;
    ctx.add(group);
}
