// The district pack omits these OSM footways and barrier polygons.
// Decimetre outlines from data/spots/buc-old-town.json. Reproject the
// source coordinates before joining them to the finer district rails.
import * as THREE from '../vendor/three.module.min.js';
import { triangulate } from './triangulate.js';
import { pointInPolygon } from './util.js';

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

// The southern pair is outside the Old Town extract. OSM way nodes
// projected directly into the driving district (metres, x east, z south).
// Both footways have access=no and surface=paving_stones.
export const southDecks = {
    // OSM w768609389 and w1457368941. Each bridge ends on both of these
    // paving-stone paths. Widths are estimates from basin and road clearance.
    paths: [
        {left:1.68,right:2.14,line:[
            [-627.53,333.47],[-575.22,336.93],[-571.63,337.62],[-568.69,338.64],[-564.88,340.79],[-561.99,343.56],[-559.13,347.57],[-557.5,349.88],
            [-554.07,354.04],[-551.55,356.68],[-549.09,358.87],[-546.07,361.21],[-543.62,362.93],[-540.83,364.58],[-537.81,365.98],[-533.91,367.26],
            [-530.79,368.02],[-527.51,368.57],[-523.66,368.8],[-519.97,368.95],[-515.32,368.81],[-510.86,368.29],[-507.34,367.14],[-501.95,365.06],
            [-495.96,361.75],[-492.49,359.28],[-490.82,357.85],[-484.92,351.6],[-481.51,347.88],[-479.79,346.44],[-477.6,345.06],[-475.78,344.32],
            [-473.96,343.82],[-471.58,343.64],[-425.42,346.06],[-421.97,346.72],[-418.93,347.58],[-417.01,348.53],[-415.85,349.34],[-415.04,350.11],
        ]},
        {left:2.94,right:2.32,line:[
            [-630.83,353.97],[-590.47,359.15],[-587.97,360.02],[-585.87,361.53],[-583.91,363.72],[-581.65,366.96],[-576.51,373.73],[-571.44,379.02],
            [-566.38,383.09],[-562.22,386.45],[-557.45,389.91],[-552.41,392.17],[-545.72,394.81],[-540.14,396.59],[-534.59,397.89],[-525.83,399.26],
            [-517.48,399.3],[-511.04,398.8],[-504.31,397.7],[-498.53,395.84],[-492.76,393.92],[-488.3,392],[-484.46,390.13],[-479.23,386.94],
            [-475.35,384.23],[-471.68,381.08],[-466.95,376.44],[-463.17,372.2],[-460.4,369.55],[-457.67,368.05],[-455.34,367.65],[-451.45,367.49],
            [-417.26,367.28],[-412.85,367.2],
        ]},
    ],
    crossings: [
        // w768609394, between basin walls w1176128434 and w1176142641.
        {path:[[-576.5116,373.7258],[-554.0702,354.0443]], centre:-.02, drift:-.18,
            landing:15.5, apron:26.55, apronHalf:1.96, narrow:1.46, wide:3.32},
        // w768609391, between basin walls w1176572790 and w1176572794.
        {path:[[-471.6819,381.0827],[-490.8242,357.845]], centre:.01,
            landing:15.55, apron:26.3, apronHalf:1.98, narrow:1.49, wide:3.24},
    ],
    lookouts: {
        w1176128435: [[-564.8974,358.4563],[-569.8579,362.7904],[-568.427,364.4241],[-568.2759,364.5908],[-568.2123,364.6685],[-567.8148,364.3129],[-568.6734,363.335],[-569.1265,362.8238],[-564.9371,359.1786],[-564.5238,359.6565],[-563.6652,360.6233],[-563.3075,360.3011],[-563.379,360.2122],[-563.5539,360.0121]],
        w1176128440: [[-564.8576,368.4248],[-560.0164,363.9684],[-561.4394,362.4126],[-561.6063,362.2236],[-561.6858,362.1347],[-562.0833,362.4904],[-561.2009,363.4572],[-560.7398,363.9573],[-564.8338,367.7024],[-565.2631,367.2357],[-566.1455,366.2577],[-566.5429,366.6022],[-566.4157,366.7245],[-566.2488,366.9023]],
        w1176245237: [[-476.706,369.1694],[-480.9669,364.1462],[-482.4216,365.3798],[-482.6681,365.5909],[-482.8747,365.7576],[-482.525,366.1577],[-481.5313,365.3131],[-481.0146,364.8797],[-477.4294,369.1138],[-477.9143,369.525],[-478.9318,370.3696],[-478.6059,370.7475],[-478.4151,370.603],[-478.1448,370.3585]],
        w1176245238: [[-486.4043,368.8804],[-482.1354,373.9592],[-480.5217,372.6256],[-480.2594,372.3922],[-480.0686,372.2366],[-480.3866,371.8366],[-481.5551,372.7812],[-482.0877,373.2257],[-485.6968,368.936],[-485.1403,368.4693],[-484.1228,367.6135],[-484.4487,367.2468],[-484.6157,367.3802],[-484.9098,367.6247]],
    },
    project: p => p,
};

const northDecks = { crossings, lookouts, project:district };
function pathSections({line,left,right}) {
    const dir=line.slice(1).map(([x,z],i)=>{
        const dx=x-line[i][0],dz=z-line[i][1],d=Math.hypot(dx,dz);
        return [dx/d,dz/d];
    });
    return line.map(([x,z],i)=>{
        const [ax,az]=dir[i-1]||dir[i], [bx,bz]=dir[i]||dir[i-1];
        const scale=1/(1+ax*bx+az*bz);
        return [-left,.14-left,right-.14,right].map(t=>[x-(az+bz)*scale*t,z+(ax+bx)*scale*t]);
    });
}
const pathEdges=southDecks.paths.map(pathSections);
const pathPolygons=pathEdges.map(rows=>[...rows.map(row=>row[0]),...rows.map(row=>row[3]).reverse()]);

// Aerial crown centres (bit 32 in tools/osm/build-data.mjs) are estimates
// of trunk locations. Keep every individually mapped tree and OSM tree row.
export function southFountainCrown(x,z,flags) {
    return !!(flags&32) && x>=-635 && x<=-409 && z>=330 && z<=404 &&
        pathPolygons.some(poly=>pointInPolygon(x,z,poly));
}

export function districtDecks(rails, collision, layout=northDecks, batch={pos:[],rgb:[]}) {
    // Require every glass run to meet its mapped wall within the source
    // rounding error. Do not place freestanding decks if the pack changes.
    const ends = rails.flatMap(r => r.ring.map(p => ({ rail: r, p })));
    const contacts = new Map();
    const walls = Object.entries(layout.lookouts).map(([sourceId, points]) => {
        const poly = points.map(layout.project).map(([x,z]) => {
            const end = ends.find(({p}) => Math.hypot(p[0]-x,p[1]-z) < .075);
            if (!end) return [x,z];
            contacts.set(end.p, end.rail);
            return end.p;
        });
        return {sourceId, poly};
    });
    if (new Set(contacts.values()).size !== 8 || (layout===southDecks && contacts.size!==16)) return;

    // Append directly to the opaque railing batch. The glass remains a
    // single separate translucent draw for both crossings.
    const {pos,rgb} = batch, colour = new THREE.Color();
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
    for (const {path,centre,landing,apron,apronHalf,drift=0,narrow=1.4,wide=3.22} of layout.crossings) {
        const [[x,z],[ex,ez]] = path.map(layout.project);
        const length = Math.hypot(ex-x,ez-z), dx = (ex-x)/length, dz = (ez-z)/length;
        const p = (s,t) => {
            const offset=centre+t+drift*s/length;
            return [x+dx*s-dz*offset,z+dz*s+dx*offset];
        };
        const slab = (s,e,l,r,tint) => face(tint,at(p(s,l),y),at(p(e,l),y),at(p(e,r),y),at(p(s,r),y));
        const curb = (a,b) => edge(a,b,0,y,'#ab9f90');
        const start = landing-3, end = landing+3;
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
    // Keep the perimeter paths just below the deck lips. Share every
    // cross-section between segments so curved stretches have no cracks.
    if (layout===southDecks) for (const rows of pathEdges) {
        const h=y-.035;
        let prev;
        for (const next of rows) {
            if (prev) {
                for (let j=0;j<3;j++)
                    face(j===1?'#bdb3a7':'#d4c9b9',at(prev[j],h),at(next[j],h),at(next[j+1],h),at(prev[j+1],h));
                edge(prev[0],next[0],0,h,'#ab9f90');
                edge(prev[3],next[3],0,h,'#ab9f90');
            } else edge(next[0],next[3],0,h,'#ab9f90');
            prev=next;
        }
        edge(prev[0],prev[3],0,h,'#ab9f90');
    }
    return batch;
}
