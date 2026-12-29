// 743 N 35th St. See research/tourist-mixed-use.md for the tenant and colour sources.
import * as THREE from '../../vendor/three.module.min.js';
import { canvas, canvasTexture, fitDraw, GeoBatch, M } from './kit.js';

const tenants = [
    { id: 'n8910816390', name: 'Just Burgers', text: 'JUST BURGERS', bg: '#f3f2ee', fg: '#191a1b', aspect: 7.3 },
    { id: 'n10813094060', name: 'Brownies & Bites', text: 'Brownies & Bites', bg: '#e97c33', fg: '#fffaf5', aspect: 8.6 },
];

// The north elevation has two shop bays on the east face and five bays on
// the longer west face. The latter has a two-bay lobby, two-bay restaurant
// and one apartment bay. Do not put these details on a different layout.
function portalFront(ctx, panels, batch, g) {
    const building = ctx.data.buildings.find(b => b.id === 'w969320413');
    if (panels.length !== 2 || building?.lv !== 5 || building.h !== 17.5) return false;
    const [{ bay: west }, { bay: east }] = panels;
    const top = west.base + west.height, floor = building.h / building.lv;
    if (Math.abs(top - (east.base + east.height)) > .02) return false;
    function fits(b, edge, bays, centre) {
        const a = building.poly[edge], z = building.poly[(edge + 1) % building.poly.length];
        if (!a || !z || b.source !== building.id) return false;
        const span = b.width / 2;
        const gap = (p, u) => Math.hypot(p[0] - b.x - u * span * b.nz, p[1] - b.z + u * span * b.nx);
        return gap(a, -centre) < .02 && gap(z, bays - centre) < .02;
    }
    if (!fits(west, 29, 5, 3) || !fits(east, 27, 2, 1)) return false;

    // Bottom half of the sign atlas. Running bond for the masonry, a white
    // swatch for metal and glass, and the address over the apartment lobby.
    g.fillStyle = '#ffffff';
    g.fillRect(960, 320, 64, 64);
    g.fillStyle = '#87857f';
    g.fillRect(0, 256, 512, 256);
    for (let row = 0; row < 51; row++) for (let col = -1; col < 22; col++) {
        g.fillStyle = ['#b9b6b0', '#b3afa7', '#c4c1b9', '#b2b1ad'][(row * 7 + col * 3 + 4) % 4];
        g.fillRect(col * 24 + (row % 2) * 12, 256 + row * 5, 23, 4);
    }
    fitDraw(g, '743', 600, 320, 256, 128, { color: '#fffdf3' });
    // Blue-grey glass in the closed residential doors and shop transoms.
    for (let i = 0; i < 224; i++) {
        const k = Math.round(46 - i * .16);
        g.fillStyle = `rgb(${41+k},${53+k},${59+k})`;
        g.fillRect(864, 272 + i, 80, 1);
        g.fillStyle = 'rgba(189,212,231,.09)';
        g.fillRect(922 - i * .18, 272 + i, 6, 1);
        g.fillRect(932 - i * .18, 272 + i, 1, 1);
    }

    const steel = '#25292b', zinc = '#8d9091', yellow = '#f6c62c';
    const box = new THREE.BoxGeometry(), trim = new THREE.PlaneGeometry();
    function elevation(b, first, end) {
        const { x, z, nx, nz, width, base, height } = b;
        const bay = width / 2, yaw = Math.atan2(nx, nz);
        // u runs rightwards as seen from the street. D is the outer surface.
        function block(u, y, w, h, D, colour, texture = '', depth = D) {
            const shape = depth ? box : trim;
            const { uv, position } = shape.attributes;
            for (let i = 0; i < uv.count; i++) {
                const a = position.getX(i) + .5, v = position.getY(i) + .5;
                if (texture === 'brick') uv.setXY(i, (8 + 90 * w * a) / 1024, (4 + Math.min(246, 54 * h) * v) / 512);
                else if (texture === 'number') uv.setXY(i, (600 + a * 256) / 1024, (64 + v * 128) / 512);
                else if (texture === 'glass') uv.setXY(i, (866 + a * 76) / 1024, (18 + v * 220) / 512);
                else uv.setXY(i, 992 / 1024, 160 / 512);
            }
            const d = D - depth / 2;
            batch.add(shape, 'portal', M(x + nz * u + nx * d, y + h / 2, z - nx * u + nz * d, 0, yaw, 0, w, h, depth || 1), colour);
        }

        // Keep the sill-to-transom sightlines into both furnished rooms open.
        const transom = base + height * .56;
        for (const u of [-bay + .08, 0, bay - .08]) block(u, base, .12, transom - base, .105, steel);
        block(0, transom, width - .12, height * .22, .05, '#ffffff', 'glass');
        block(0, base + height * .78, width - .02, height * .22, .065, steel);
        for (const u of [-.98, -.5, 0, .5, .98]) block(u * bay, transom, .055, height * .22, .09, steel);
        for (const y of [transom, base + height * .78]) block(0, y, width - .06, .06, .109, steel);
        // A slim steel canopy clears the lettering even at the outer edge.
        block(0, top + .02, width - .04, .085, .81, steel);
        block(0, top + .034, width - .02, .054, .83, zinc, '', .024);
        const outer = b === west ? 1 : -1;
        block(outer * (bay - .072), base - .3, .14, height + .3, .16, '#ffffff', 'brick');
        if (b === west) {
            const u = -2 * bay;
            const y0 = (ctx.ground?.heightAt(x + nz * u, z - nx * u) ?? base) - .16, h = top - y0;
            block(u, y0, 2 * bay - .04, h, .035, '#ffffff', 'glass');
            for (const s of [-1, 1]) {
                block(u + s * (bay - .29), y0, .54, h, .18, '#ffffff', 'brick');
                block(u + s * 1.03, y0, .09, h, .105, steel);
                block(u + s * .12, y0 + 1, .035, .82, .15, '#d0c8b7', '', .075);
            }
            block(u, y0, .065, 2.45, .11, steel);
            block(u, y0, 2 * bay - .98, .36, .085, steel);
            block(u, y0 + .26, 2, .09, .12, zinc);
            block(u, y0 + 2.45, 2 * bay - .96, .09, .115, steel);
            block(u, top - .75, 2 * bay - .98, .72, .13, steel);
            block(u, top - .68, 1.13, .56, .142, '#ffffff', 'number');
            block(u, top + .012, 2 * bay - .05, .105, .68, steel);
        }

        // Source storeys 2–5. The apartment tile leaves 18% jambs on both
        // sides and has its sill and head at 25% and 80% of the storey.
        for (let j = first; j < end; j++) {
            const u = (j + .5) * bay;
            const corner = b === east && j === -1;
            for (let k = 0; k < 4; k++) {
                const y = top + k * floor, sill = y + floor * .25, head = y + floor * .8;
                const panel = corner || (b === west && j === 1 && k === 3);
                block(u, y + .13, bay - .024, floor * .25 - .21, .055, panel ? yellow : zinc, '', 0);
                for (const side of [-1, 1]) block(u + side * (.32 * bay + .044), sill, .084, head - sill, .097, steel, '', 0);
                block(u, sill - .07, .64 * bay + .18, .065, .15, steel);
                block(u, head + .005, .64 * bay + .18, .068, .1, steel, '', 0);
                if (corner) block(u - .43 * bay, y + .13, .105 * bay, floor - .16, .075, yellow);
            }
        }
        // Mid-facade piers are continuous between storeys without crossing
        // the windows or the top of the source roof.
        for (let j = first + 1; j < end; j++) {
            for (let k = 0; k < 4; k++) block(j * bay, top + k * floor + .005,
                bay * .24, floor - .01, .085, '#ffffff', 'brick');
        }
    }
    elevation(west, -3, 2);
    elevation(east, -1, 1);
    box.dispose(); trim.dispose();
    return true;
}

// One solid fascia per mapped tenant even if its entrance spans multiple panes.
// Only the outward face carries lettering. The edges share a dark atlas margin.
export function addFremontSigns(ctx, openings) {
    if (ctx.data.id !== 'fremont-troll' || !openings?.length) return null;
    const panels = [];
    for (const t of tenants) {
        const p = ctx.data.pois.find(p => p.id === t.id && p.name === t.name);
        if (!p) continue;
        const bay = openings.filter(b => b.id === t.id && b.width > 1 && b.height > 0)
            .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
        if (bay) panels.push({ t, bay });
    }
    if (!panels.length) return null;

    const atlas = canvas(1024, 512), g = atlas.getContext('2d'), batch = new GeoBatch();
    g.fillStyle = '#242627';
    g.fillRect(0, 0, atlas.width, atlas.height);
    panels.forEach(({ t, bay }, i) => {
        const { x, z, nx, nz, base, height, width } = bay;
        const h = height * .14, w = Math.min(width - .12, h * t.aspect);
        const px = 32, py = i * 128 + 12, ph = 104, pw = Math.round(ph * w / h);
        g.fillStyle = t.bg;
        g.fillRect(px - 4, py - 4, pw + 8, ph + 8);
        fitDraw(g, t.text, px + 16, py + 2, pw - 32, ph - 4, {
            font: size => `900 ${size}px "Arial Black", Arial, sans-serif`, color: t.fg,
        });
        const box = new THREE.BoxGeometry(w, h, .14);
        const { uv, normal } = box.attributes;
        for (let k = 0; k < uv.count; k++) {
            if (normal.getZ(k) > 0) uv.setXY(k, (px + uv.getX(k) * pw) / atlas.width,
                1 - (py + (1 - uv.getY(k)) * ph) / atlas.height);
            else uv.setXY(k, .98, .75);
        }
        batch.add(box, 'fascia', M(x + nx * .07, base + height * .91, z + nz * .07, 0, Math.atan2(nx, nz)));
        box.dispose();
    });
    const hasPortal = portalFront(ctx, panels, batch, g);
    const map = canvasTexture(atlas);
    const fascia = new THREE.MeshStandardMaterial({ map, roughness: .6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .05 });
    fascia.userData = { dayGlow: .05, nightGlow: .55 };
    const matOverrides = { fascia };
    if (hasPortal) matOverrides.portal = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .64 });
    const group = batch.build('fremont-shops', { matOverrides, castShadow: false });
    // Centre the LOD on the signs so a distant drone can skip the entire draw
    // without replacing any of the scene's existing camera hooks.
    const lod = new THREE.LOD();
    lod.name = 'fremont-shop-signs';
    lod.position.copy(group.children[0].geometry.boundingSphere.center);
    group.position.copy(lod.position).negate();
    lod.addLevel(group, 0);
    lod.addLevel(new THREE.Group(), 144, .05);
    ctx.add(lod);
    return lod;
}
