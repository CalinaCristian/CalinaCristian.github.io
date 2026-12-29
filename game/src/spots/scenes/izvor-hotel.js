// Hotel Parliament, Strada Izvor 106. See research/izvor-hotel.md for the
// published storeys, photo references and limits of the estimated upper plan.
import { GeoBatch, alongPolyline, inPoly, offsetPolyline, polylineLength, textPlane } from '../kit.js';
import { spotWallColour } from '../wall-review.js';

const HOTEL = 'w372655100', TRIM = '#503e39', BUFF = '#e1d0b6';
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// A strip follows every corner of a polyline, including the short chords on
// the west bow. The order is left to right from the opposite side of Izvor.
function strip(batch, path, lo, hi, colour, key = 'concrete') {
    for (let i = 1; i < path.length; i++) {
        const [x, z] = path[i - 1], [u, v] = path[i];
        batch.quad([x, lo, z], [u, lo, v], [u, hi, v], [x, hi, z], colour, key);
    }
}

function curtain(batch, path, lo, hi, colour, cols, rows, trim = TRIM) {
    strip(batch, offsetPolyline(path, .055), lo, hi, colour, 'glass');
    const bars = offsetPolyline(path, .085), width = polylineLength(bars);
    for (let i = 0; i <= cols; i++) {
        const p = alongPolyline(bars, i * width / cols);
        batch.box(p.x, lo, p.z, .061, hi - lo, .089, trim, 'concrete', Math.atan2(-p.tz, p.tx));
    }
    for (let i = 0; i <= rows; i++) {
        const y = lo + (hi - lo) * i / rows;
        strip(batch, bars, Math.max(lo, y - .03), Math.min(hi, y + .03), trim);
    }
}

// The adjoining Forum 2000 has a continuous reflective bow between two
// silver spandrel runs. The hotel shares its material batches. See
// research/izvor-profiles.md for the view looking up from the street.
function forum2000(ctx, batch) {
    const id = 'w372655101';
    const site = ctx.data.buildings.find(b => b.id === id);
    const native = ctx.extras.buildings?.sourceMembers?.find(m => m.source === id);
    if (!native || site?.estimatedHeight !== 32.4 || site.reviewedFloors !== 9) return;
    const p = site.poly;
    if (p.length !== 23 || p[9][0] !== -850.8 || p[21][0] !== -827.5) return;
    const top = native.top, base = top - 32.4, dark = '#333e46';
    const glass = spotWallColour(site);
    if (!glass) return;
    const bow = p.slice(9,22);
    curtain(batch, bow, base+.18, top, glass, 18, 18, dark);
    for (const [path, bays] of [[[p[8],p[9]],10], [[p[22],p[0]],6]]) {
        const face = offsetPolyline(path,.072);
        for (let i = 0; i < 9; i++) {
            const y = base + i*3.6;
            curtain(batch, path, y, y+1.79, i ? '#627888' : '#384450', bays, 1, dark);
            strip(batch, face, y+1.79, y+3.6, '#b0b4b5');
        }
    }
}

// Calea 13 Septembrie 95, Bl. 85. The two arched lights are on the
// street side only. The office wraps the corner beneath the apartments.
// See research/izvor-blocks.md for the consecutive street photographs.
function notaryOffice(ctx, batch) {
    const id = 'w167959241', site = ctx.data.buildings.find(b => b.id === id);
    const native = ctx.extras.buildings?.sourceMembers?.find(m => m.source === id);
    if (!native || site?.estimatedHeight !== 22 || site.reviewedFloors !== 8 || site.c ||
        site.h != null || site.lv != null || site.hasParts || site.minH != null || site.minLv != null) return;
    const p = site.poly, fit = [[-959.2,335.3],[-948,331.1],[-944.5,339.3],[-931.9,333.8],[-928.1,343.6],[-951.4,354]];
    if (p.length !== fit.length || fit.some(([x,z], i) => Math.hypot(p[i][0]-x, p[i][1]-z) > .09)) return;
    const base = native.top - 22, low = native.minHeight - base;
    const frame = '#302c2a', plaster = '#e4e2d7', sill = '#89857d';
    for (const side of [false, true]) {
        const [x,z] = p[4], [x1,z1] = p[side ? 3 : 5], len = Math.hypot(x1-x, z1-z);
        const tx = (x1-x)/len, tz = (z1-z)/len, yaw = Math.atan2(-tz, tx);
        const nx = side ? -tz : tz, nz = side ? tx : -tx;
        const point = (s,y,d) => [x+s*tx+d*nx, base+y, z+s*tz+d*nz];
        const panel = (s,y,w,h,d,depth,colour,key) =>
            batch.box(...point(s,y,d),w,h,depth,colour,key,yaw);
        const span = side ? len : 11.32;
        panel(span/2,low,span+.08,3.22-low,.042,.10,plaster);
        panel(span/2,low,span+.12,.21-low,.065,.11,sill);
        panel(span/2,3.18,span+.32,.18,.13,.32,'#cfc6b6');
        const light = (s,w,y,arch = false) => {
            const head = arch ? 2.59 : 2.95;
            panel(s,y,w,head-y,.118,.044,frame);
            panel(s,y+.055,w-.11,head-y-.11,.145,.024,'#43545c','glass');
            panel(s,2.07,w,.066,.163,.034,frame);
            if (!arch) return;
            // Shallow segmental arch, with a dark lip over each pane.
            for (const [inset,d,col,key] of [[0,.14,frame,'concrete'],[.06,.157,'#718083','glass']]) {
                const edge = i => s+(i/8-.5)*(w-2*inset);
                const crown = i => head+.014+.33*(1-(i/4-1)**2)-inset;
                for (let i = 0; i < 8; ++i)
                    batch.quad(point(edge(i),head-inset,d), point(edge(i),crown(i),d),
                        point(edge(i+1),crown(i+1),d), point(edge(i+1),head-inset,d),col,key);
            }
        };
        function condenser(s) {
            panel(s,2.28,.54,.46,.235,.31,'#c6bfb4');
            for (let i = 0; i < 6; ++i) panel(s,2.35+i*.052,.41,.02,.394,.015,'#665e5a');
        }
        if (side) {
            light(2.65,1.55,.25);
            condenser(4.05);
            condenser(6.79);
            continue;
        }
        condenser(6.16);
        // A blade sign sticks out from the pier to the left of the doors.
        for (const y of [2.16,2.63]) panel(6.44,y,.055,.035,.73,1.43,frame);
        for (const d of [.265,1.415]) panel(6.44,2.19,.047,.45,d,.033,frame);
        const sign = textPlane('BIROU NOTARIAL',1.12,.45,{
            double:true, bg:'#eceae4', fg:'#312c49', border:'#a59c94', ppm:192,
        });
        sign.position.set(...point(6.44,2.412,.84));
        sign.rotation.y = yaw + Math.PI/2;
        ctx.add(sign);
        light(2.12,.59,.26);
        light(4.62,2.55,.24);
        light(7.53,2.15,.48,true);
        light(10,1.86,.48,true);
        for (const s of [4.01,5.23]) panel(s,.24,.065,2.71,.164,.039,frame);
        panel(4.62,.24,.061,1.88,.164,.04,frame);
        for (const s of [4.53,4.71]) panel(s,1.01,.025,.55,.21,.05,'#bea574');
        panel(4.62,low,3.04,.24-low,.29,.63,'#bcb6aa');
        panel(4.62,low,3.4,.09-low,.72,.28,sill);
    }
}

// Open individual letters on the bowed parapet. Unit strokes, bottom to top.
// They share the stone batch, including the thin support rail behind them.
function letters(batch, arc, y) {
    const shapes = {
        P: [[0,0, 0,8, 5,8, 6,7, 6,5, 5,4, 0,4]],
        A: [[0,0, 3,8, 6,0], [1,3, 5,3]],
        R: [[0,0, 0,8, 5,8, 6,7, 6,5, 5,4, 0,4], [3,4, 6,0]],
        L: [[0,8, 0,0, 6,0]], I: [[3,0, 3,8], [1,0, 5,0], [1,8, 5,8]],
        M: [[0,0, 0,8, 3,3, 6,8, 6,0]],
        E: [[6,8, 0,8, 0,0, 6,0], [0,4, 5,4]],
        N: [[0,0, 0,8, 6,0, 6,8]], T: [[0,8, 6,8], [3,8, 3,0]],
    };
    const rail = offsetPolyline(arc, -.17), step = polylineLength(rail) / 10;
    strip(batch, rail, y + .09, y + .16, TRIM);
    for (const [i, c] of [...'PARLIAMENT'].entries()) {
        const p = alongPolyline(rail, (i + .5) * step), yaw = Math.atan2(-p.tz, p.tx);
        batch.box(p.x, y, p.z, .047, .21, .06, TRIM, 'concrete', yaw);
        for (const path of shapes[c]) for (let k = 2; k < path.length; k += 2) {
            const a = path[k - 2], b = path[k - 1], u = path[k], v = path[k + 1];
            const s = (a + u - 6) * .055, h = (b + v) * .05;
            batch.boxC(p.x + p.tx * s - p.tz * .06, y + .19 + h, p.z + p.tz * s + p.tx * .06,
                Math.hypot(.11 * (u - a), .10 * (v - b)) + .09, .13, .12,
                '#322e37', 'concrete', yaw, 0, Math.atan2(.10 * (v - b), .11 * (u - a)));
        }
    }
}

export function izvorHotel(ctx) {
    const site = ctx.data.buildings.find(b => b.id === HOTEL);
    const native = ctx.extras.buildings?.sourceMembers?.find(m => m.source === HOTEL);
    if (!native || site?.estimatedHeight !== 16 || site.h != null || site.lv != null ||
        site.hasParts || site.minH != null || site.minLv != null || site.roof || site.holes?.length) return;
    const p = site.poly;
    // These source corners identify the ends of the two photographed fronts.
    // A resurvey or a different ring order needs a new fit.
    if (p.length !== 15 || p[0][0] !== -817.8 || p[9][0] !== -808.1 || p[10][0] !== -794.5) return;
    const w = polylineLength([p[9], p[10]]), u = (p[10][0] - p[9][0]) / w, v = (p[10][1] - p[9][1]) / w;
    const at = (s, d) => [p[9][0] + u * s + v * d, p[9][1] + v * s - u * d];
    const bow = Array.from({ length: 13 }, (_, i) => at(.72 + (w - 1.44) * i / 12, 5.15 + 1.52 * (i / 6 - 1) ** 2));
    const wing = [at(.08, 6.67), ...bow, at(w - .08, 6.67), at(w - .08, 20.5), at(.08, 20.5)];
    const panorama = [at(1.3, 10.2), at(5.2, 10.2), at(5.2, 8.1), at(w - 5.2, 8.1),
        at(w - 5.2, 10.2), at(w - 1.3, 10.2), at(w - 1.3, 19.6), at(1.3, 19.6)];
    if (![...wing, ...panorama].every(([x, z]) => inPoly(x, z, p))) return;

    // The source plan owns the whole ground + 4 shell and its collider. Only
    // the room floors 5–8 and the recessed ninth-floor hall rise above it.
    const roof = native.top, base = roof - 16, high = roof + 12.8, batch = new GeoBatch();
    const glass = spotWallColour(site) || '#8099ba';
    batch.prism(wing, roof, high, BUFF);
    batch.prism(panorama, high, high + 3.2, BUFF);
    curtain(batch, bow, roof, high, glass, 12, 8);

    const arc = p.slice(0, 8), divider = [...p.slice(7, 10), at(.95, 0)];
    const sill = base + 3.05, front = p.slice(0, 11);
    curtain(batch, arc, sill, roof, glass, 9, 9);
    strip(batch, offsetPolyline(divider, .055), sill, roof, '#715648');
    curtain(batch, [at(.95, 0), at(w - .39, 0)], sill, roof, glass, 11, 9);
    strip(batch, [at(w - .39, -.055), at(w, -.055)], sill, roof, BUFF);
    letters(batch, arc, roof);

    // Three low windows and a sliding entrance under the arc. Keep the car
    // bay at the east end shut to match the unbroken source collision.
    strip(batch, offsetPolyline(front, .04), native.minHeight, sill, '#d2bc9c');
    const lobby = offsetPolyline(front, .09);
    function light(start, end, y0, colour = '#354454') {
        const pt = s => { const t = alongPolyline(lobby, s); return [t.x, t.z]; };
        const path = [pt(start)];
        for (let i = 1; i < lobby.length - 1; i++) {
            const s = polylineLength(lobby.slice(0, i + 1));
            if (s > start && s < end) path.push(lobby[i]);
        }
        path.push(pt(end));
        strip(batch, path, y0, sill - .17, colour, 'glass');
        strip(batch, offsetPolyline(path, .02), sill - .65, sill - .59, TRIM);
    }
    for (const s of [.48, 2.73, 4.94]) light(s, s + 1.86, base + 1.04);
    light(7.1, 8.43, base + .08);
    light(8.5, 9.83, base + .08);
    light(11.96, 14.86, base + 1.04);
    light(15.95, 18.89, base + 1.04);
    light(22.3, 25.57, native.minHeight, '#23232b');
    notaryOffice(ctx, batch);
    forum2000(ctx, batch);
    ctx.add(batch.build('izvor-hotel'));
}
