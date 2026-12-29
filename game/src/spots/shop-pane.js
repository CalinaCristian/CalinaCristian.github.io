// Physical visit shop windows. Pike's authored fronts register their clear
// openings directly. Context buildings use the actual, finished wall UVs so
// shutters, removed faces and non-shop upper floors never acquire displays.
import * as THREE from '../../vendor/three.module.min.js';
import { KOMO_KIOSK, GRILL, DESSERT_CASE, SHAWARMA, GROCERY, PRODUCE } from '../shop-furniture.js';
import { inPoly, polyBox } from './kit.js';

const STORE = {
    cafe: 0, ice_cream: 0, bakery: 1, confectionery: 1, pastry: 1, clothes: 2, fashion: 2,
    pub: 3, bar: 3, wine: 3, alcohol: 3, florist: 4, books: 5, stationery: 5,
    restaurant: 6, fast_food: 6, kitchen: 7, kitchenware: 7, houseware: 7, antiques: 7, ceramics: 7,
    pharmacy: 8, chemist: 8, hairdresser: 10, beauty: 10, cosmetics: 10,
    convenience: GROCERY, grocery: GROCERY, supermarket: GROCERY, greengrocer: PRODUCE,
};
function type(p) {
    if (p.amenity === 'fast_food') {
        if (p.id === 'n5067615423') return KOMO_KIOSK;
        if (p.id === 'n8910816390') return GRILL;
        if (p.id === 'n10775253377' || p.cuisine === 'kebab') return SHAWARMA;
    }
    if (p.shop === 'bakery' && p.id === 'n10813094060') return DESSERT_CASE;
    return STORE[p.shop] ?? STORE[p.amenity] ?? 9;
}
// Both rooftop bars lack floor tags in the extracts. Keep their POIs and
// entrance signs, but never install a bar inside the lobby below them.
// See research/tourist-mixed-use.md.
const ROOFTOP = new Set(['n5818837455','n8987690384']);
export function streetTenant(p) {
    return (p.shop && !/^(no|vacant|closed|disused)$/.test(p.shop) || Object.hasOwn(STORE, p.amenity))
        && (!p.level || Number(p.level) === 0) && (!p['addr:floor'] || Number(p['addr:floor']) === 0)
        && (!p.indoor || p.indoor === 'no') && !ROOFTOP.has(p.id);
}

// Ground-level tenants on the same footprint only. A generic fixture is
// preferable to assigning a specific trade where the source has none.
export function shopSlot(tenants, x, z) {
    let nearest = 8, slot = 9;
    for (const p of tenants) {
        if (!streetTenant(p)) continue;
        const d = Math.hypot(x - p.x, z - p.z);
        if (d >= nearest) continue;
        nearest = d; slot = type(p);
    }
    return slot;
}

let material;
export function shopPaneMaterial() {
    if (material) return material;
    // Distant glass behind the near 3D model. Static and fully opaque.
    const m = material = new THREE.MeshStandardMaterial({ color: '#2b3a3e', roughness: .24, emissive: '#9a7449', emissiveIntensity: .1 });
    m.userData = { shared: true, dayGlow: .1, nightGlow: .45 };
    return m;
}

function pane(x, y, z, yaw, width, height, slot, framed) {
    return { x, y, z, yaw, width, height, slot, framed };
}

export function shopPane(ctx, batch, x, y, z, yaw, width, height, slot, mappedLayout) {
    const dx = Math.cos(yaw) * width * .5, dz = -Math.sin(yaw) * width * .5;
    batch.quad([x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + height, z + dz], [x - dx, y + height, z - dz],
        '#ffffff', 'pp-shop');
    const bay=pane(x, y, z, yaw, width, height, slot, true);
    if (mappedLayout!=null) bay.mappedLayout=mappedLayout;
    (ctx.extras.shopBays ||= []).push(bay);
}

// Pixel measurements of the 256 px Lipscani tile, also used by its painter.
// Keep the frame, awning, transom, kick plate and door pull outside the glass.
export function lipscaniLayout(cell) {
    const awning = cell % 4 === 1 || cell % 7 === 3;
    const door = ['l', 'r', 'c', null][(cell * 3) % 4];
    const dx = door === 'l' ? 18 : door === 'r' ? 180 : door === 'c' ? 99 : null;
    const wins = [];
    if (dx === null) wins.push([18, 238]);
    else {
        if (dx > 38) wins.push([18, dx - 6]);
        if (dx + 58 < 218) wins.push([dx + 64, 238]);
    }
    const top = awning ? 96 : 60;
    return { awning, door, dx, wins, top };
}

function lipscaniOpenings(cell) {
    const { wins, top } = lipscaniLayout(cell);
    return wins.map(([a, b]) => [a / 256, 36 / 256, b / 256, (256 - top - 27) / 256]);
}
const OLD_TOWN = Array.from({ length: 16 }, (_, i) => lipscaniOpenings(i));

// Nearby POIs must lie inside the building the wall belongs to. Index the
// small set of shop candidates once, including in the much larger Seattle
// source-context scenes. Unknown or distant bays use a neutral display.
export function indexShopTenants(data) {
    const tenants = [];
    const cells = new Map(), key = (x, z) => Math.floor(x / 8) * 65536 + Math.floor(z / 8);
    for (const p of data.pois || []) {
        if (!streetTenant(p)) continue;
        const tenant = { p, hosts: [] };
        tenants.push(tenant);
        for (let dx = -8; dx <= 8; dx += 8) for (let dz = -8; dz <= 8; dz += 8) {
            const k = key(p.x + dx, p.z + dz);
            if (!cells.has(k)) cells.set(k, []);
            cells.get(k).push(tenant);
        }
    }
    for (const b of data.buildings || []) {
        if (b.part || b.k === 'roof' || !b.poly?.length) continue;
        const { x0, x1, z0, z1 } = polyBox(b.poly);
        for (let i = Math.floor(x0 / 8); i <= Math.floor(x1 / 8); i++) for (let j = Math.floor(z0 / 8); j <= Math.floor(z1 / 8); j++) {
            const list = cells.get(i * 65536 + j);
            if (!list) continue;
            for (const t of list) {
                const p = t.p;
                if (key(p.x, p.z) === i * 65536 + j && inPoly(p.x, p.z, b.poly) && !b.holes?.some(h => inPoly(p.x, p.z, h))) t.hosts.push(b);
            }
        }
    }
    const slotAt = (x, z, nx, nz) => {
        const local = cells.get(key(x, z));
        if (!local) return 9;
        let slot = 9, nearest = 8;
        for (const { p, hosts } of local) {
            const d = Math.hypot(x - p.x, z - p.z);
            if (d < nearest && hosts.some(b => inPoly(x - nx * .08, z - nz * .08, b.poly) && !inPoly(x + nx * .08, z + nz * .08, b.poly))) {
                slot = type(p); nearest = d;
            }
        }
        return slot;
    };
    return { tenants, slotAt, assigned: new Map() };
}

export function visitShopBays(ctx, { slotAt: tenant, assigned } = indexShopTenants(ctx.data)) {
    const out = [...(ctx.extras.shopBays || [])];
    const a0 = new THREE.Vector3(), a1 = new THREE.Vector3(), n = new THREE.Vector3();
    const model = new THREE.Matrix4(), normalMatrix = new THREE.Matrix3();
    ctx.scene.updateWorldMatrix(true, false);
    const local = ctx.scene.matrixWorld.clone().invert();
    ctx.scene.traverse(o => {
        const m = o.material, oldTown = m?.name === 'old-town-shopfront-atlas';
        if (!o.isMesh || !(oldTown || m?.name === 'facade-shop' || m?.name === 'facade-bucshop')) return;
        const g = o.geometry, { position: p, normal, color, uv } = g.attributes;
        if (!g.index || !uv || !normal) return;
        // Seattle's cached city is translated and reprojected to each visit.
        // Measure in scene space, including its elevation and x/z scales.
        o.updateWorldMatrix(true, false);
        model.multiplyMatrices(local, o.matrixWorld);
        normalMatrix.getNormalMatrix(model);
        const windows = [];
        if (!oldTown) {
            const style = m.userData.style, [l, b, r, t] = style.win;
            windows.push([l, b, r, b + (t - b) * (style.buc ? .78 : .75)]);
        }
        // sourceWallGeometry stores bottom-left, bottom-right and the two
        // upper corners consecutively. Read indices, never the entire cache's
        // shared vertex buffer (excluded walls and other chunks live there).
        const indices = g.index.array;
        for (let i = 0; i + 5 < indices.length; i += 6) {
            const a = indices[i], b = a + 1, c = a + 2;
            if (indices[i + 3] !== a || c >= p.count) continue;
            const u0 = 4 * uv.getX(a), u1 = 4 * uv.getX(b), v0 = 4 * uv.getY(a), v1 = 4 * uv.getY(c);
            if (!(u1 > u0 && v1 > v0 && v0 < 1 && v1 > 0)) continue;
            a0.fromBufferAttribute(p, a).applyMatrix4(model);
            a1.fromBufferAttribute(p, c).applyMatrix4(model);
            const dx = (a1.x - a0.x) / (u1 - u0), dz = (a1.z - a0.z) / (u1 - u0);
            const span = Math.hypot(dx, dz), floor = (a1.y - a0.y) / (v1 - v0);
            n.fromBufferAttribute(normal, a).applyNormalMatrix(normalMatrix);
            const yaw = Math.atan2(n.x, n.z);
            // Same small integer hash as freddo-look.js. No CPU/GPU sin drift.
            const seed = oldTown && color ? 3 * Math.round(color.getX(a)*63) + 5 * Math.round(color.getY(a)*63) + 7 * Math.round(color.getZ(a)*63) : 0;
            // The street-facing wall was assigned to a particular business.
            // Its neighbour might be closer to one pane of a multi-pane bay.
            const owner = assigned.get(g)?.get(a);
            for (let j = Math.floor(u0); j < Math.ceil(u1); j++) {
                const openings = oldTown ? OLD_TOWN[(seed + j * 5) & 15] : windows;
                for (const [l, bottom, r, top] of openings) {
                    const left = Math.max(j + l, u0), right = Math.min(j + r, u1);
                    const low = Math.max(bottom, v0), high = Math.min(top, v1);
                    const width = (right - left) * span, height = (high - low) * floor;
                    if (width < .25 || height < .35) continue;
                    const t = (left + right) / 2 - u0, x = a0.x + t * dx, z = a0.z + t * dz;
                    const bay = pane(x, a0.y + (low - v0) * floor, z, yaw, width, height, owner ? type(owner) : tenant(x, z, n.x, n.z), oldTown);
                    // The Colței 22 street photo shows a service counter.
                    if (owner?.id === 'n14028218100') bay.fixedLayout = true;
                    out.push(bay);
                }
            }
        }
    });
    return out;
}
