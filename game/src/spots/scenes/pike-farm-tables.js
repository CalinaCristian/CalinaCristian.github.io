// Farm tables at the Arcade and at the street tents. See research/pike-farm-tables.md.
// In stall coordinates +z faces customers and the floor is at y = 0.
import * as THREE from '../../../vendor/three.module.min.js';
import { M, canvas, canvasTexture, rng } from '../kit.js';

const FRUIT = ['Red Apples', 'Pears', 'Plums', 'Peaches', 'Green Apples'];
const VEG = ['Tomatoes', 'Bell Peppers', 'Eggplant', 'Squash', 'Peppers'];
const CROPS = [
    ['#de302b', 1], ['#cbde50', 1.27], ['#774986', .94], ['#ff9b4d', 1], ['#9bce32', 1],
    ['#f84b29', .88], ['#62ac39', 1.05], ['#593363', 1.38], ['#ffca37', 1.42], ['#ee3726', 1.1],
];
const FLOWERS = ['Sunflowers', 'Dahlias', 'Mixed Bunch'];
const LABELS = [...FRUIT, ...VEG, ...FLOWERS];
const SIZE = 1024;
const rect = (x, y, w, h) => [x, SIZE-y-h, x+w, SIZE-y-h, x+w, SIZE-y, x, SIZE-y].map(t => t / SIZE);

// Reuse one sheet across both market sections. The white corner serves the
// untextured vertex-coloured fruit, stems and foliage in the same batch.
function farmSheet() {
    const c = canvas(SIZE, SIZE), g = c.getContext('2d'), random = rng(1959);
    g.fillStyle = 'white';
    g.fillRect(0, 0, SIZE, SIZE);
    for (const [i, word] of LABELS.entries()) {
        g.save();
        g.translate(i % 4 * 256, Math.floor(i / 4) * 128);
        g.fillStyle = '#332c22'; g.fillRect(0, 0, 256, 128);
        g.fillStyle = i % 3 ? '#ffeb9f' : '#fffce8'; g.fillRect(8, 8, 240, 112);
        g.textAlign = 'center'; g.fillStyle = '#aa2823'; g.font = 'italic 900 25px Arial';
        g.fillText(i < 10 ? 'F R E S H' : 'C U T   F L O W E R S', 128, 40, 210);
        g.rotate(-.025);
        g.fillStyle = '#131922'; g.font = 'italic 900 50px Arial';
        g.fillText(word.toUpperCase(), 126, 94, 212);
        g.restore();
    }
    for (let kind = 0; kind < 4; kind++) {
        const base = ['#d97408', '#b91a51', '#7243aa', '#d43c15'][kind];
        const tip = ['#ffed50', '#ffadce', '#ecddff', '#ffae5a'][kind];
        g.save(); g.translate(kind * 256 + 128, 640);
        g.fillStyle = base; g.fillRect(-128, -128, 256, 256);
        for (let ring = 0; ring < (kind ? 4 : 2); ring++) {
            const n = 21 - ring * 3, scale = 1 - ring * .17;
            for (let i = 0; i < n; i++) {
                g.rotate(Math.PI * 2 / n);
                const light = g.createLinearGradient(0, 45 * scale, 0, 117 * scale);
                light.addColorStop(0, base); light.addColorStop(1, tip); g.fillStyle = light;
                g.beginPath(); g.ellipse(0, 78 * scale, 13, 45 * scale, random.range(-.13, .13), 0, Math.PI * 2); g.fill();
            }
            g.rotate(.17);
        }
        const core = kind ? 21 : 49;
        g.fillStyle = kind ? '#ffd758' : '#57341e';
        g.beginPath(); g.arc(0, 0, core, 0, Math.PI * 2); g.fill();
        for (let n = 0; n < 100; n++) {
            const a = random() * 6.28, r = core * Math.sqrt(random());
            g.fillStyle = kind ? '#ff9022' : '#ab742c'; g.fillRect(Math.cos(a)*r, Math.sin(a)*r, 3, 3);
        }
        g.restore();
    }
    return canvasTexture(c);
}

// Rings around a vertical axis. Close the top into an inset crown for
// apples and a raised neck for pears. Other produce varies in section.
function cropShape(kind) {
    const pear = kind === 1 || kind === 7 || kind === 8, n = 7;
    const pts = [0, -1, 0], idx = [];
    for (const [y, r] of [[-.62, .82], [.13, 1], [.79, pear ? .42 : .68]]) {
        for (let i = 0; i < n; i++) {
            const a = i * Math.PI * 2 / n;
            pts.push(Math.cos(a) * r, y, Math.sin(a) * r);
        }
    }
    pts.push(0, pear ? 1 : .68, 0);
    for (let i = 0; i < n; i++) {
        const a = 1 + i, b = 1 + (i + 1) % n;
        idx.push(0, a, b);
        for (const v of [0, n]) idx.push(a+v, a+n+v, b+v, b+v, a+n+v, b+n+v);
        idx.push(a+2*n, 3*n+1, b+2*n);
    }
    // The underside and the inset button are in shade even under the work lights.
    const g = geometry(pts, idx), colors = [];
    for (const [i, shade] of [.26, .49, 1.03, 1.7, pear ? 1.13 : .42].entries()) {
        for (let j = 0; j < (i === 0 || i === 4 ? 1 : n); j++) {
            const tone = shade * (1 + Math.cos(j * 2 * Math.PI / n) * .13);
            colors.push(tone, tone * .97, tone * .92);
        }
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return g;
}

function wrapper() {
    // Folded points along an open top. Keep the lower rim inside the pail.
    const pts = [], idx = [], colors = [];
    for (let j = 0; j < 12; j++) {
        const a = j * Math.PI / 6, x = Math.cos(a), z = Math.sin(a);
        const r = j % 2 ? .195 : .161;
        pts.push(x * .075, -.128, z * .075, x * r, .097 + (j % 2) * .065, z * r);
        const i = 2 * j, k = (i + 2) % 24;
        idx.push(i, i+1, k, k, i+1, k+1);
        const light = j % 2 ? 1.32 : .72;
        colors.push(.38, .35, .32, light, light, light);
    }
    const g = geometry(pts, idx);
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return g;
}

function geometry(pts, idx, uv) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
}

// A shallow petal cup with a scalloped rim and a contrasting seed head.
function bloomShape(kind) {
    const u = kind * .25 + .125, v = .375;
    const pts = [0, 0, .25], idx = [], uv = [u, v];
    for (let i = 0; i < 24; i++) {
        const a = i * Math.PI / 12, r = i % 2 ? 1 : .82;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        pts.push(x, y, i % 2 ? .34 : -.15);
        uv.push(u + x * .119, v + y * .119);
        idx.push(0, i + 1, (i + 1) % 24 + 1);
    }
    return geometry(pts, idx, uv);
}

function produce(b, kit, w, seed, random, place, box, card) {
    const count = Math.round(w / .65), width = (w - .09) / count;
    const slope = Math.atan(.49), bed = place(0, 1.03, 0, slope);
    box(0, 1.03, 0, w - .07, .075, 1.12, '#58381f', slope);
    box(0, .94, -.49, w - .07, .83, .07, '#885735');
    const start = seed % 3 === 0 ? 5 : 0;
    for (let i = 0; i <= count; i++) {
        const edge = -w / 2 + .045 + i * width;
        box(edge, 1.10, 0, .033, .145, 1.12, '#ca9050', slope);
        if (i === count) break;
        const u = edge + width / 2, k = start + (i + seed) % 5;
        const [colour, height] = CROPS[k], cols = 4;
        for (let row = 0; row < 6; row++) {
            const v = .421 - row * .168;
            for (let j = 0; j < cols; j++) {
                const x = u + (j - 1.5) * .232 * width + random.range(-.007, .007);
                const r = width * random.range(.101, .116), y = .0375 + r * height - .002;
                const tint = new THREE.Color(colour).multiplyScalar(random.range(.87, 1.32));
                const item = M(x, y, v + random.range(-.009, .009), 0, random() * 6.28, random.range(-.18,.18)).premultiply(bed);
                b.add(kit.crops[k], 'farm', M(0, 0, 0, 0, 0, 0, r, r * height, r).premultiply(item), tint);
                if (random() < .56) b.add(kit.leaf, 'farm', M(0, r * height * .68, 0, .14, 0, -.94, .024, .065, .035).premultiply(item), '#639336');
            }
        }
        box(u, .882, .51, width - .016, .16, .07, '#376244');
        card(u, .91, .557, k);
    }
}

function bouquets(b, kit, w, random, place, box, card) {
    const n = Math.floor(w / .45), spacing = (w - .06) / n;
    box(0, .904, -.265, w - .09, .19, .47, '#7f5834');
    for (let i = 0; i < n; i++) for (let row = 0; row < 2; row++) {
        const u = (i - (n - 1) / 2) * spacing + random.range(-.018,.018), v = (row ? -.265 : .235) + random.range(-.027,.023);
        const y = .81 + row * .188, key = (i + 2 * row) % 4, lift = random.range(-.012, .062);
        b.add(kit.pail, 'farm', place(u, y + .107, v), '#325b50');
        b.add(kit.rim, 'farm', place(u, y + .206, v), '#64877d');
        b.add(kit.paper, 'farm', place(u, y + .26, v, 0, random() * 6.28), i % 2 ? '#f9efdb' : '#deb079');
        for (let j = 0; j < 10; j++) {
            const a = j * 2.4 + random.range(-.16, .16), radius = .181 * Math.sqrt(j / 9), x = Math.cos(a) * radius, z = Math.sin(a) * radius;
            const dy = lift + (j === 0 ? .31 : random.range(.19, .26)) - z * .38;
            const scale = j === 0 ? .101 : random.range(.056, .086);
            b.add(kit.leaf, 'farm', place(u, y + .27, v, 0, -a, -.90, .065, .325, .06), j % 2 ? '#77aa43' : '#376531');
            const stem = Math.hypot(radius,dy);
            b.add(kit.stem, 'farm', place(u + x / 2, y + .29 + dy / 2, v + z / 2, 0, -a, -Math.atan2(radius, dy), 1, stem, 1), '#4d7a38');
            const kind = j === 0 || j % 3 ? key : random.int(0, 3);
            b.add(kit.blooms[kind], 'farm', place(u + x, y + .29 + dy, v + z, -.67 - z, x * 1.9, random(), scale, scale, scale));
        }
    }
    card(-spacing * (n - 1) / 2, .96, .48, 10);
    card(-spacing * (n - 1) / 2 + spacing, .96, .48, 11);
    card(spacing * (n - 1) / 2, .96, .48, 12);
}

export function farmTables() {
    const cylinder = (r1, r2, h, sides = 10) => new THREE.CylinderGeometry(r1, r2, h, sides).deleteAttribute('uv');
    const kit = {
        crops: CROPS.map((_, k) => cropShape(k)), blooms: Array.from({ length: 4 }, (_, k) => bloomShape(k)),
        leaf: geometry([0,0,0, -.8,.43,0, 0,.54,.4, .8,.43,0, 0,1,0], [0,3,2, 0,2,1, 2,3,4, 2,4,1]),
        pail: cylinder(.145, .11, .214), rim: cylinder(.151, .151, .026),
        paper: wrapper(), stem: new THREE.CylinderGeometry(.005, .005, 1, 3, 1, true).deleteAttribute('uv'),
    };
    const material = new THREE.MeshStandardMaterial({ map: farmSheet(), vertexColors: true, roughness: .82, side: THREE.DoubleSide });
    material.name = 'pike-farm-tables';
    return {
        material,
        add(b, { x, y, z, yaw, w, kind, seed, arcade = false }) {
            const random = rng(seed), frame = M(x,y,z,0,yaw);
            const place = (...args) => M(...args).premultiply(frame);
            const at = (u,h,v) => new THREE.Vector3(u,h,v).applyMatrix4(frame).toArray();
            const box = (u,h,v,width,height,depth,col,tilt = 0) => b.boxC(...at(u,h,v), width,height,depth,col, 'wood',yaw,tilt);
            function card(u, h, v, k) {
                const uv = rect(k % 4 * 256 + 2, Math.floor(k / 4) * 128 + 2, 252, 124);
                const a = .167;
                box(u, h - .056, v - .026, .024, .18, .023, '#5c432d');
                box(u, h, v - .011, .334, .164, .014, '#483c2a');
                b.quad(at(u-a,h-.082,v), at(u+a,h-.082,v), at(u+a,h+.082,v), at(u-a,h+.082,v), '#ffffff', 'farm', uv);
            }
            box(0, .36, 0, w, .88, 1.0, seed % 3 ? '#1f5947' : '#714437');
            for (const h of [.10, .71]) box(0, h, .526, w, .05, .065, '#b38354');
            for (const u of [-1,0,1]) box(u * (w/2 - .055), .4, .55, .07, .75, .04, '#765239');
            box(0, .78, 0, w + .02, .08, 1.13, '#d4a06b');
            if (kind === 'flowers') bouquets(b, kit, w, random, place, box, card);
            else {
                // Stacked slatted produce crates beneath the stand.
                const n = 4, width = (w - .13) / n;
                for (let i = 0; i < n; i++) {
                    const u = (i - (n - 1) / 2) * width;
                    box(u,.4,.511,width-.02,.56,.032,'#39281d');
                    for (let j = 0; j < 6; j++) box(u,.175+j*.091,.532,width-.023,.077,.022, j % 3 ? '#a67848' : '#c18b54');
                    for (const h of [.35,.625]) box(u,h,.544,.2,.038,.008,'#39281d');
                }
                produce(b, kit, w, seed, random, place, box, card);
            }
            if (arcade) {
                // Pendants above the stock. Keep them below the name board and
                // behind it so the board stays readable from across the street.
                for (const u of [-1.02, 0, 1.02]) {
                    b.rod(at(u,2.34,.08), at(u,3.69,.08), .009, '#342e27', 'metal', 4);
                    b.cyl(...at(u,2.21,.08), .153, .14, '#63716c', 'metal', 10, .34);
                    b.cyl(...at(u,2.197,.08), .146, .015, '#ffe6b6', 'glow', 10);
                    b.sphere(...at(u,2.2,.08), .055,.049,.055, '#fff7da', 'glow', 6, 4);
                }
            }
        },
        disposeTemplates() { for (const g of Object.values(kit).flat()) g.dispose(); },
    };
}
