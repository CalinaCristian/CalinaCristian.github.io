// Romanian Athenaeum. OSM way 16291602 in the local frame of anchors.js.
// See game/research/athenaeum.md for the parts, elevations and photo views.
import { M, pts, rect } from './kit.js';
import { P } from './footprints.js';

const stone = '#eee2ca', light = '#f6ecd9', trim = '#d6c7ad', shadow = '#a99c88';
const shell = [[23.7,24.5],[23.99,-10.98],[24.02,-13.78],[24.1,-24.23],[-22.2,-24.07],[-32.56,24.09]];
// Front row north to south, then the two returns, projected from column rings.
const columns = [
    [28.84,9.52], [28.95,5.72], [28.96,2.31], [29.09,-1.58], [29.18,-6.01], [29.14,-10.05],
    [24.46,9.45], [24.71,-10.22],
];

function ionic(b, x, z) {
    b.box(x, 1, z, 1.46, .19, 1.46, trim);
    b.cyl(x, 1.19, z, .59, .72, .16, light, 14);
    // Paired facets per channel. Keep them in the shared floodlit batch.
    const rim = i => {
        const a = Math.PI * i / 18, r = i % 2 ? .54 : .59;
        return [Math.cos(a) * r, Math.sin(a) * r];
    };
    for (let i = 0; i < 36; i++) {
        const [u,v] = rim(i), [w,t] = rim(i + 1);
        b.quad([x+u,1.35,z+v], [x+w,1.35,z+t], [x+w*.88,12.31,z+t*.88], [x+u*.88,12.31,z+v*.88],
            i % 2 ? '#eaddc7' : light, 'm', [u, 0, v]);
    }
    b.cyl(x, 12.31, z, .72, .56, .23, trim, 12);
    b.box(x, 12.54, z, 1.28, .23, 1.55, light);
    for (const side of [-1,1]) {
        const s = z + side * .64;
        b.cylX(x, 12.49, s, .32, 1.38, light, 12);
        b.cylX(x+.7, 12.49, s, .212, .04, shadow, 12);
        b.cylX(x+.74, 12.49, s, .138, .05, light, 10);
    }
    b.box(x, 12.77, z, 1.48, .23, 1.76, trim);
}

function wings(b) {
    for (const side of [-1,1]) {
        const z = side === 1 ? 18.74 : -19.06;
        const x = side === 1 ? 23.93 : 24.3;
        const piers = side === 1 ? [13.88,16.92,20.78,23.93] : [-14.31,-17.38,-20.35,-23.55];
        // The wings have blind panels below the crossed tracery.
        b.push(M(0,-1/3,0,0,1,4/3,1));
        const slot = side === 1 ? 11.72 : -12.43;
        b.box(x, 1.58, slot, .35, 8, 1.92, trim);
        b.box(x+.14, 1.79, slot, .15, 7.54, 1.53, '#443630');
        b.box(x+.23, 1.86, slot, .04, 7.37, 1.38, '#353842', { mat:'g' });
        for (let i = 1; i < 4; i++) b.box(x+.27, 1.86 + i*1.83, slot, .08, .1, 1.42, '#503a29');
        b.box(x+.27, 1.86, slot, .08, 7.36, .07, '#503a29');
        for (const p of piers) {
            b.cyl(x, 1.17, p, .3, .39, 5.82, '#f5deb3', 10);
            b.box(x, 1, p, .89, .24, .96, trim);
            b.box(x, 6.77, p, .87, .29, .91, light);
        }
        for (let i = 1; i < piers.length; i++) {
            const bay = (piers[i-1]+piers[i])/2, w = Math.abs(piers[i]-piers[i-1]) - .94;
            b.box(x, 1.94, bay, .21, 3.92, w, trim);
            b.box(x+.08, 2.03, bay, .13, 3.73, w-.21, stone);
            b.box(x+.12, 5.8, bay, .35, .13, w+.23, light);
            b.box(x+.16, 5.27, bay, .32, .13, w-.46, light);
            for (const sign of [-1,1]) {
                b.box(x+.15, 4.91, bay+sign*.4, .22, .37, .18, trim, {rx:sign*.47});
                b.box(x+.16, 3.71, bay+sign*.1, .14, .38, .09, shadow, {rx:sign*.5});
            }
            // A square stone surround encloses the eight triangular openings.
            // The two wider bays have more masonry at the sides.
            const width = Math.min(2.02, w - .14), height = 1.51;
            b.box(x+.075, 7.96, bay, .22, 1.78, w+.1, stone);
            b.box(x+.16, 8.095, bay, .13, height, width, '#343539');
            for (const sign of [-1,1]) {
                b.box(x+.22, 8.095, bay+sign*width/2, .23, height, .12, light);
                b.box(x+.22, 8.79+sign*height/2, bay, .23, .12, width+.12, light);
            }
            for (const a of [0, Math.PI/2, -Math.PI/4, Math.PI/4]) {
                const len = !a ? width : a === Math.PI/2 ? height : Math.hypot(width,height) - .09;
                const angle = Math.abs(a) === Math.PI/4 ? Math.sign(a)*Math.atan2(height,width) : a;
                b.box(x+.22, 8.77, bay, .183+.013*a, .16, len, light, { rx:angle });
            }
        }
        b.box(x, 7.05, z, 1, .34, 11.95, trim);
        b.box(x, 7.39, z, 1.15, .17, 12.06, light);
        b.box(x, 9.65, z, .66, .25, 11.72, trim);
        b.box(x, 10.72, z, .77, .28, 11.93, light);
        b.pop();
        b.sourceRoof(rect(-6.6, z-4.75, 22.83, z+4.75), 14.76, 1.5, '#8b8880', 4.5);
    }
}

// Simplified mosaic busts in the five gold roundels. The little marks and
// silhouettes are illustrative, with no texture or per-medallion draw call.
function roundel(b, x, z, i) {
    b.cylX(x+.16, 11.05, z, 1.1, .08, '#bd9554', 20);
    b.cylX(x+.21, 11.05, z, .94, .06, '#c79f58', 20);
    const ink = '#4d3328', red = ['#803e33','#6a4330','#843428','#714837','#614137'][i];
    const point = (u,v) => [x+.255, 11.05+v, z+u];
    const panel = (a,c,d,e,colour) => b.quad(point(...a),point(...c),point(...d),point(...e),colour,'m',[1,0,0]);
    const shift = (2-i)*.04;
    panel([-.62,-.42],[-.17,-.1],[.17,-.1],[.62,-.42], ink);
    panel([-.62,-.42],[.62,-.42],[.27,-.81],[-.27,-.81], red);
    b.tri([x+.272,10.95,z-.15],[x+.272,10.95,z+.15],[x+.272,10.63,z], '#c99556','m',[1,0,0]);
    panel([-.15,-.1],[.15,-.1],[.25,.26],[-.25,.26], '#946043');
    panel([-.25,.26],[.25,.26],[.18+shift,.52],[-.18+shift,.52], ink);
    for (let j=0; j<32; ++j) {
        const a = Math.PI*j/16;
        const p = (r,delta) => [x+.216,11.05+r*Math.sin(a+delta),z+r*Math.cos(a+delta)];
        b.quad(p(.98,-.034),p(1.066,-.049),p(1.066,.049),p(.98,.034),j%2 ? ink : light,'m',[1,0,0]);
    }
}

function doors(b) {
    b.push(M(0,-1/3,0,0,1,4/3,1));
    // Project along the slight rake of the recessed face.
    for (let i = 0; i < 10; i++) b.box(23.91, 1.19+i*.55, -.32, .045, .033, 19.1, shadow, { ry:-.0082 });
    for (const z of [3.95,-.29,-4.53]) {
        const x = 23.99-.0082*z;
        b.box(x, 1, z, .16, 5.85, 2.74, trim);
        b.box(x+.1, 1, z, .14, 5.64, 2.41, '#8a4b21');
        for (const side of [-1,1]) {
            const leaf = z + side*.58;
            b.box(x+.177, 1.32, leaf, .04, 3.22, .91, '#423429', { mat:'g' });
            b.box(x+.18, 4.87, leaf, .05, 1.61, 1, '#443f38', { mat:'g' });
            b.box(x+.21, 2.74, z+side*.12, .11, .51, .048, '#c79948');
        }
        b.box(x+.15, 6.74, z, .42, .16, 2.96, light);
    }
    b.box(23.96, 7.07, -.32, .24, .17, 19.5, trim);
    b.pop();
    for (let i = -2; i <= 2; i++) {
        const z = -.29+i*3.98, x = 24-.0082*z;
        b.box(x, 9.5, z, .19, 3.09, 3.52, trim);
        b.box(x+.1, 9.65, z, .1, 2.8, 3.29, stone);
        roundel(b, x, z, i+2);
    }
}

export function athenaeumBase(b) {
    // The three flights share the same one-metre rise. Each tread follows the
    // four corners of the measured stair skirts, including the oblique sides.
    const outline = pts(P.ateneu[0]);
    const top = [[23.76,10.16],[29.63,10.3],[29.99,-10.87],[23.99,-10.98]];
    const foot = outline.slice(1,5);
    b.prism([...outline.slice(0,2), [23.69,12.68], ...top, [24.02,-13.78], ...outline.slice(4)], 0, 1, '#d9cbb5');
    const tread = k => foot.map(([x,z],i) => [x+(top[i][0]-x)*k/7,z+(top[i][1]-z)*k/7]);
    for (let k = 0; k < 7; k++) {
        const edge = tread(k), next = tread(k+1);
        for (let i = 0; i < 3; i++) {
            const corners = [edge[i], edge[i+1], next[i+1], next[i]];
            b.cap(corners,(k+1)/7,'#e5d9c4');
            const [[x,z],[u,v]] = corners;
            b.quad([x,k/7,z],[u,k/7,v],[u,(k+1)/7,v],[x,(k+1)/7,z],trim,'m',[i === 1 ? 1 : 0,0,1-i]);
        }
    }
    b.prism(shell, 1, 14.21, stone, {topCol:'#908b81'});
    b.windows(shell, 1, 14.21, 6.45, '#575450', { edges:[3,4,5], bay:3.95, wf:.46, hf:.57 });
    b.cornice(shell, 14.21, .55, .42, trim);
    wings(b);
    for (const [x,z] of columns) ionic(b,x,z);
    doors(b);
    const z = -.35;
    b.box(26.6, 13, z, 7.41, .35, 23.1, trim);
    b.box(26.6, 13.35, z, 7.57, .23, 23.4, light);
    b.box(26.6, 13.58, z, 7.65, 1.36, 23.6, stone);
    b.box(30.44, 13.78, z, .12, .97, 12.2, trim);
    b.box(30.51, 13.9, z, .06, .74, 11.93, light);
    b.text('ATHENEUL ROMAN',30.54,14,z,Math.PI/2,.54,'#a18b64');
    for (let i = 0; i < 56; i++) b.box(30.46, 14.94, z-11.82+i*.43, .28, .31, .2, light);
    b.box(26.75, 15.25, z, 7.98, .43, 24.6, trim);
    b.pediment(22.7, 15.68, z, 25.34, 4.54, 15.6, stone, Math.PI/2);
    const slope = Math.atan2(4.54,12.67);
    for (const side of [-1,1]) {
        b.box(22.76, 17.76, z+side*6.34, 15.86, .56, 13.83, light, { rx:side*slope });
        b.box(30.62, 17.22, z+side*6.12, .31, .26, 12.94, trim, { rx:side*slope });
    }
    for (const dx of [-12.58,0,12.58]) {
        const y = dx ? 15.96 : 20.44;
        b.box(30.24,y,z+dx,.65,.23,.71,trim);
        b.box(30.24,y+.23,z+dx,.24,.56,.36,'#91794c');
    }
    b.colPolygon(outline, { y1:26.5 });
}
