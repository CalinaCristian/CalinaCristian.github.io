// The district pack omits these OSM footways and barrier polygons.
// Decimetre outlines from data/spots/buc-old-town.json. Reproject the
// source coordinates before joining them to the finer district rails.
import * as THREE from '../vendor/three.module.min.js';
import { triangulate } from './triangulate.js';

const crossings = [
    // OSM w768609382 and w768609384 are both surface=paving_stones,
    // access=no. Render only, without creating a public route or trigger.
    // The apron widths at the street end come from the basin returns
    // w1176591237 / w1176591243 and w1176591250 / w1176632032.
    { path: [[186.3,447.1],[205.9,468.9]], centre: .04, landing: 15.28, apron: 26.1, apronHalf: 2.24 },
    { path: [[290.9,453.8],[269.1,473.2]], centre: -.13, landing: 15.36, apron: 26.35, apronHalf: 2.07 },
];
const lookouts = {
    w1176591239: [[191.7,458.4],[196,463.3],[197.8,461.8],[198,461.6],[197.6,461.2],[196.6,462.1],[196.1,462.5],[192.4,458.4],[192.9,457.9],[193.9,457.1],[193.6,456.7],[193.4,456.9],[193.1,457.1]],
    w1176591241: [[201.4,458.5],[197,453.7],[195.5,455],[195.2,455.3],[195.4,455.8],[196.4,454.9],[196.9,454.4],[200.6,458.5],[200,459],[199.1,459.8],[199.5,460.2],[199.9,459.8]],
    w1176632023: [[279.4,468.9],[284.3,464.6],[283,463.2],[282.7,462.9],[282.6,462.7],[282.2,463.1],[283,464],[283.5,464.5],[279.5,468.2],[278.9,467.6],[278.2,466.7],[277.7,467.1],[277.9,467.2],[278.1,467.5]],
    w1176632024: [[279.6,459.3],[274.7,463.6],[276,465.1],[276.2,465.4],[276.4,465.6],[276.8,465.2],[275.4,463.7],[279.6,460],[280.9,461.5],[281.2,461.2],[281.1,461],[280.8,460.7]],
};
const district = ([x,z]) => [
    (x / 79622.95 + (26.0995 - 26.109)) * 79494.71453776045,
    (z / 111120.67 + (44.4297 - 44.4313)) * 111132,
];

export function districtDecks(rails, collision) {
    // Require every glass run to meet its mapped wall within the source
    // rounding error. Do not place freestanding decks if the pack changes.
    const ends = rails.flatMap(r => r.ring.map(p => ({ rail: r, p })));
    const contacts = new Map();
    const walls = Object.entries(lookouts).map(([sourceId, points]) => {
        const poly = points.map(district).map(([x,z]) => {
            const end = ends.find(({p}) => Math.hypot(p[0]-x,p[1]-z) < .075);
            if (!end) return [x,z];
            contacts.set(end.p, end.rail);
            return end.p;
        });
        return {sourceId, poly};
    });
    if (new Set(contacts.values()).size !== 8) return;

    // Append directly to the opaque railing batch. The glass remains a
    // single separate translucent draw for both crossings.
    const pos = [], rgb = [], colour = new THREE.Color();
    function face(tint, a,b,c,d) {
        colour.set(tint);
        for (const p of d ? [a,b,c,a,c,d] : [a,b,c]) {
            pos.push(...p);
            const shade = p[1] === 0 ? .72 : 1;
            rgb.push(colour.r*shade,colour.g*shade,colour.b*shade);
        }
    }
    const at = ([x,z],y) => [x,y,z];
    function edge(a,b,low,high,tint) {
        face(tint,at(a,low),at(b,low),at(b,high),at(a,high));
    }
    for (const {sourceId,poly} of walls) {
        for (const [i,a] of poly.entries()) {
            const b = poly[(i+1)%poly.length];
            // Where the parapet meets a rail, leave its stone shoe to
            // close the joint instead of drawing two coincident faces.
            const joined = contacts.has(a) && contacts.get(a) === contacts.get(b);
            edge(a,b,joined ? .395 : 0,1.32,'#baab9a');
            edge(a,b,1.32,1.4,'#e1d8c6');
        }
        for (const [a,b,c] of triangulate(poly).tris)
            face('#e1d8c6',at(poly[a],1.4),at(poly[b],1.4),at(poly[c],1.4));
        const xs = poly.map(p=>p[0]), zs = poly.map(p=>p[1]);
        const x = (Math.min(...xs)+Math.max(...xs))/2, z = (Math.min(...zs)+Math.max(...zs))/2;
        const r = Math.max(...poly.map(([u,v])=>Math.hypot(u-x,v-z)));
        collision.push({sourceId,poly,x,z,r,holes:[],minH:0,h:1.4,angle:0,
            hw:(Math.max(...xs)-Math.min(...xs))/2, hd:(Math.max(...zs)-Math.min(...zs))/2});
    }

    // Widths follow the insides of the rail shoes and U-shaped walls.
    // The paving bond and colours are estimates. Each stone and joint
    // occupies its own area, including the wider rows at each landing.
    const paving = ['#cabfb0','#c6bbab','#d2c6b7','#c2b8a9','#cec3b3'];
    const joint = '#afa597', seam = .032, y = .24; // district ground level off the road
    for (const {path,centre,landing,apron,apronHalf} of crossings) {
        const [[x,z],[ex,ez]] = path.map(district);
        const length = Math.hypot(ex-x,ez-z), dx = (ex-x)/length, dz = (ez-z)/length;
        const p = (s,t) => [x+dx*s-dz*(centre+t),z+dz*s+dx*(centre+t)];
        const slab = (s,e,l,r,tint) => face(tint,at(p(s,l),y),at(p(e,l),y),at(p(e,r),y),at(p(s,r),y));
        const curb = (a,b) => edge(a,b,0,y,'#ab9f90');
        const narrow = 1.4, wide = 3.22, start = landing-3, end = landing+3;
        for (const [a,b,w,cols] of [[0,start,narrow,2],[start,end,wide,5],[end,apron,narrow,2],[apron,length,apronHalf,3]]) {
            const count = Math.round((b-a)/.76), step = (b-a)/count, span = 2*w/cols;
            for (let i=0; i<count; i++) {
                const s = a+i*step, e = a+(i+1)*step;
                slab(s,s+seam,-w,w,joint);
                for (let j=0; j<cols; j++) {
                    const l = -w+j*span;
                    if (j) slab(s+seam,e,l,l+seam,joint);
                    slab(s+seam,e,l+(j ? seam : 0),l+span,paving[(i*3+j*2+(i%3)*j)%paving.length]);
                }
            }
            for (const t of [-w,w]) curb(p(a,t),p(b,t));
        }
        curb(p(0,-narrow),p(0,narrow));
        curb(p(length,-apronHalf),p(length,apronHalf));
        for (const [s,w] of [[start,wide],[end,wide],[apron,apronHalf]]) for (const sign of [-1,1])
            curb(p(s,sign*narrow),p(s,sign*w));
    }
    return {pos,rgb};
}
