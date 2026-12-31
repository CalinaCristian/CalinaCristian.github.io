// Match real units to the storefronts actually drawn. Only an installed
// street sign can add a shop to an otherwise plain wall.
import { clipPassageWall } from './building-passages.js';
import { facadeSignBoard, fitFacadeSign } from './facade-sign-layout.js';
import { rgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { GROCERY, PRODUCE, REFORMER, GRILL, SHOWROOM } from './shop-furniture.js';
import { doughnutKiosk } from './route-kiosks.js';

// One-based treatment. The pack's POI field r[5] records a
// subtype, e.g. food / cafe:bubble_tea versus food / fast_food:mediterranean.
export function shopDisplayId(label) {
    const s = String(label || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (/pharmacy|farmaci|catena|help net|dr\.? max\b/.test(s)) return 9;
    if (/salon|hairdresser|barber|nails|beauty/.test(s)) return 11;
    if (/bookmaker|betting_shop|\bmaxbet\b/.test(s)) return 12;
    if (/bakery|patiseri|brutari|cofetari|panifica|pastry|pretzel|confectionery|donut|doughnut|^chocolate$/.test(s)) return 2;
    if (/fashion|clothes|apparel|boutique|croitorie|imbracaminte|hermes|shoes|tailor|leather|handbag|^bag$/.test(s)) return 3;
    if (/cafe|coffee|starbucks|5 to go|bubble_tea|ice_cream/.test(s)) return 1;
    if (/\bbar\b|\bpub\b|berarie|taproom|\bwine\b|alcohol/.test(s)) return 4;
    if (/florari|flori\b|florist|flower/.test(s)) return 5;
    if (/books|bookstore|librari|carturesti/.test(s)) return 6;
    if (/restaurant|fast_food|pizza|kebab|kebap|bistro|grill|sushi|\bkfc\b|hummus/.test(s)) return 7;
    if (/ceramic|pottery|homeware|houseware|kitchenware|^kitchen$/.test(s)) return 8;
    return 0;
}

// The packed 'shop' kind also contains medical practices, offices, garages
// and other services. Limit the generic display to actual retail subtypes.
const genericRetail = new Set(`alcohol antiques appliance art bed bicycle butcher candles car_parts carpet cheese chemist
    collector computer convenience copyshop cosmetics curtain deli department_store doityourself e-cigarette electronics
    electronics_repair erotic fabric frame furniture gallery games garden_centre general gift greengrocer grocery hardware
    health_food hearing_aids hifi home_decoration interior_decoration jewelry kiosk lighting mall medical_supply mobile_phone
    mobile_phone_accessories music newsagent nutrition_supplements optician outdoor paper pawnbroker perfumery pet photo
    seafood sports stationery supermarket telecommunication tobacco toys tyres variety_store watches yes`.split(/\s+/));

export function tenantDisplayId(data, r, str, kind, text) {
    if (!['food', 'shop', 'pharmacy'].includes(kind)) return 0;
    if (kind === 'pharmacy') return 9;
    // A known subtype takes priority over loose words in a brand or venue name.
    const sub = str(r[5]) || '';
    if (kind === 'shop') {
        if (/^car(:|$)/.test(sub)) return SHOWROOM+1;
        if (sub === 'fitness_centre' && /^Shaya Pilates$/i.test(text)) return REFORMER+1;
        // Approximate the service at 72B with the reception layout.
        if (sub === 'massage' && text === 'Mon Amour Massage' && data.buildingIds?.[r[6]] === 'w583614938') return 16;
        if (/^(convenience|grocery|supermarket)(:|$)/.test(sub)) return GROCERY+1;
        if (/^greengrocer(:|$)/.test(sub)) return PRODUCE+1;
    }
    const id = shopDisplayId(sub);
    if (id) return id;
    if (kind === 'shop' && !genericRetail.has(sub.split(':')[0])) return 0;
    return shopDisplayId([text, str(r[3]), str(r[4])].join(' ')) || (kind === 'food' ? 7 : 10);
}

// A POI belongs to one premises, even where the entire block shares an
// OSM footprint. Later, a fitted fascia wins over this proximity estimate.
export function districtTenants(data, str, resolve) {
    const display = new Map();
    for (const [i,r] of (data.pois || []).entries()) {
        if (!(r[6] >= 0)) continue;
        const id = tenantDisplayId(data, r, str, data.poiKinds?.[r[0]], str(r[3]));
        if (!id) continue;
        const [x,z] = data.poiSignAnchors?.[i] || [r[1] / data.q, r[2] / data.q];
        const owner = resolve?.(r[6],r[1]/data.q,r[2]/data.q) ?? r[6];
        if (!display.has(owner)) display.set(owner,[]);
        display.get(owner).push({x,z,id});
    }
    // Gogoșerie occupies the small glazed pavilion. Any newer attached
    // tenant in the OSM pack takes precedence over this photo.
    const bakery = doughnutKiosk(data);
    if (bakery >= 0 && !display.has(bakery)) display.set(bakery, shopDisplayId('bakery'));
    return display;
}

function nearbyTenant(tenants, bay) {
    if (!Array.isArray(tenants)) return tenants;
    if (tenants.length===1 && (tenants[0].id===REFORMER+1 || tenants[0].id===SHOWROOM+1)) return tenants[0].id;
    let best = 8 * 8, id = 0;
    for (const t of tenants) {
        const d = (bay.x-t.x)**2 + (bay.z-t.z)**2;
        if (d < best) { best = d; id = t.id; }
    }
    return id;
}

// Full premises confirmed on the way itself, including ways outside the
// point extract. See research/shop-way-interiors.md. A single POI at the
// centre of a large premises can be well over 8 m from its own windows.
// Each entry specifies the packed name, expected trade and 3D fixtures.
const dining = [6, 13, 6, 12], coffee = [0, 6], burgers = [GRILL, 13];
const lobby = [15, 14], groceries = [GROCERY, PRODUCE];
const premises = {
    w160183437: ['The Crab Pot', 7, dining],
    w160183438: ['Three Lake Bellevue Drive', 0, lobby],
    w358932210: ['Tendon Kohaku', 7, [13, 6]],
    w30256722: ['Burger King', 7, burgers],
    w32613545: ["Wendy's", 7, burgers],
    w38224227: ['Whole Foods Market', GROCERY + 1, groceries],
    w55383799: ['Chevron', GROCERY + 1, groceries],
    w55383798: ['Enterprise', 0, lobby],
    w647568170: ['Super 8 by Wyndham SeaTac Airport', 0, lobby],
    w341740055: ['La Măria și Ion', 7, dining],
    w897948616: ['Viva', GROCERY + 1, groceries],
    w1558570091: ['Saint Roastery Botanica', 1, coffee],
    w1001017507: ['', 1, coffee],
    w710543656: ['', 5, [4]],
    w583614938: ['', 16, lobby],
};
function mappedFixtures(b, tenants) {
    const rule = premises[b.sourceId];
    if (!rule || rule[0] !== b.name) return null;
    if (b.sourceId === 'w583614938' && !Array.isArray(tenants)) return null;
    if (Array.isArray(tenants)) {
        if (tenants.length !== 1 || tenants[0].id !== rule[1]) return null;
    } else if (tenants && tenants !== rule[1]) return null;
    return rule[2];
}

// Match the exact integer threshold in world-materials.js. A sine hash
// computed independently in GLSL and JS disagrees across GPUs.
function closedAt(unit, tile) { return ((unit * 421 + tile * 283) % 997) / 997; }

function reserved(b) {
    return b.skip || b.reviewedNoShopfront || b.cv || b.canopy || b.aircraft || b.salonPlaque ||
        b.style === 'church' || b.minH > 0 || b.carParkCols || b.arch === 'parking' || b.arch === 'bank';
}

/** Gather only complete sections of a real ground-storey wall, in the same
 * four-unit UV coordinates used by the shutter and night-window masks. */
export function districtShopfronts() {
    const bays = [], byBuilding = new Map();
    const windows = new Map(), pending = [], roomOrder = new Map();
    function wall(b, k, nx, nz, y, height, phase, tile, lo, hi, id, archetype = false, jamb = .03) {
        if (reserved(b) || hi - lo < 1.25) return;
        // A low gable can leave just 2.07 m under the eaves at Otopeni's
        // hei shops. Fit the existing full shop wall only. Short sections
        // cut by a passage or a floor above still need the normal clearance.
        let tenant = id;
        if (height < 2.4) {
            const eaves = b.roofProfile?.eavesM;
            if (height < 2 || archetype || b.style !== 'shop' || b.levels !== 1 ||
                b.passages?.length || b.assembly || b.sourceSurface ||
                tile % 8 !== TILE.shop || !Number.isFinite(eaves) || Math.abs(y + height - eaves) > .001) return;
            // A single shop's mapped centre can be over 8 m from its windows.
            if (Array.isArray(id) && id.length === 1) tenant = id[0].id;
        }
        const [ax, az] = b.ring[k], [bx, bz] = b.ring[(k + 1) % b.ring.length];
        const L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(nx, nz);
        const pitch = archetype ? (tile === 14 ? 5 : 3) : 4;
        const trim = archetype ? (tile === 14 ? 10 / 64 : 4 / 64) : 6 / 128;
        const fixtures = mappedFixtures(b, id);
        const start = Math.floor((lo + phase) / pitch), end = Math.ceil((hi + phase) / pitch);
        for (let u = start; u < end; u++) {
            const left = Math.max(lo + jamb, (u + trim) * pitch - phase);
            const right = Math.min(hi - jamb, (u + 1 - trim) * pitch - phase);
            if (right - left < 1.2) continue;
            const t = (left + right) / (2 * L);
            const bay = { x: ax + t * (bx - ax), z: az + t * (bz - az), yaw,
                y: y + height * .074, height: height * .75, width: right - left,
                // A missing or ambiguous tenant gets neutral stock. Only
                // mapped businesses and their fitted signs select a trade.
                closedAt: closedAt(u, tile) };
            bay.slot = (nearbyTenant(tenant, bay) || 10) - 1;
            if (fixtures) {
                // Two adjacent returns can share one shutter number. Rotate
                // the furniture in actual opening order around this building.
                const index = roomOrder.get(b) || 0;
                bay.mappedLayout = fixtures[index % fixtures.length];
                roomOrder.set(b, index + 1);
            }
            bays.push(bay);
            if (!byBuilding.has(b)) byBuilding.set(b, new Map());
            const faces = byBuilding.get(b);
            if (!faces.has(k)) faces.set(k, []);
            faces.get(k).push({ left, right, bay, distance: Infinity });
        }
    }
    // A short return around a retail corner can straddle two shutter units
    // and leave neither wide enough. Centre one bay on that whole wall only.
    // Keep its shutter number and return the same phase for the wall UVs.
    function lowWall(b, k, nx, nz, y, height, phase, tile, length, id) {
        const before = bays.length;
        const single = length >= 1.25 && length < 4;
        // The short low-eave return at hei fits one full window. Splitting
        // it would put a dark fragment of a second unit under the fascia.
        if (!single || height >= 2.4) {
            wall(b, k, nx, nz, y, height, phase, tile, 0, length, id);
            if (!single || bays.length !== before) return phase;
        }
        const centred = Math.floor((phase + length / 2) / 4) * 4 + (4 - length) / 2;
        // Two 25 mm jambs leave the full 1.2 m clear at minimum width.
        wall(b, k, nx, nz, y, height, centred, tile, 0, length, id, false, .025);
        return bays.length > before ? centred : phase;
    }
    function sign(mb, b, face, centre, width, y, proud, id, board) {
        if (!id || reserved(b) || (b.shopFaceAt && !b.shopFaces?.[face.k])) return;
        let matched = false;
        for (const unit of byBuilding.get(b)?.get(face.k) || []) {
            if (unit.right <= centre - width / 2 || unit.left >= centre + width / 2) continue;
            const distance = Math.abs((unit.left + unit.right) / 2 - centre);
            if (distance < unit.distance) {
                if (unit.bay.mappedLayout != null && id !== premises[b.sourceId]?.[1]) delete unit.bay.mappedLayout;
                unit.bay.slot = id - 1;
                unit.distance = distance;
            }
            matched = true;
        }
        if (matched) return;
        const grid = windows.get(b);
        const fit = (c, w) => fitUnit(bays, mb, b, face, c, w, y, proud, id);
        if (!board || !grid) return fit(centre, width);
        // Cover short remnants of the original interwar window. Leave full
        // windows next door untouched, including the larger half of a pane.
        const count = Math.round(face.L / grid.bayW);
        if (!count) return fit(centre, width);
        const pitch = face.L / count, edge = grid.tile === 8 ? .16 : .11;
        const extra = u => {
            const f = u / pitch - Math.floor(u / pitch), fragment = (f - edge) * pitch;
            return f < .5 && fragment > 0 && fragment <= .85 ? fragment : 0;
        };
        const left = extra(centre - width / 2), right = extra(face.L - centre - width / 2);
        if (!left && !right) return fit(centre, width);
        pending.push({ fit, face, board, centre, width, left, right });
    }
    function finish(boards) {
        // Wait until the bank, vacant units and other tenants have claimed
        // their spans. Never move the sign or alter its recorded footprint.
        const occupied = boards.slice();
        for (const { fit, face, board, centre, width, left, right } of pending) {
            const c = centre + (right - left) / 2, w = width + left + right;
            const space = fitFacadeSign(face, { centre: c, width: w, minWidth: w - .001, pad: 0, y0: .18, y1: board.y1 },
                occupied.filter(other => other !== board));
            if (!space || space.score > .001 || !fit(c, w)) { fit(centre, width); continue; }
            const { ax, az, bx, bz, L } = face, tx = (bx - ax) / L, tz = (bz - az) / L;
            occupied.push(facadeSignBoard(ax + c * tx, az + c * tz, tx, tz, w, .18, board.y1, board.label));
        }
        pending.length = 0;
        windows.clear();
    }
    return { bays, wall, lowWall, sign, windows, finish };
}

/** Add one framed unit to the existing opaque batch. Its reserved span, ground
 * floor and source wall are hard limits. No collision surfaces are added. */
function fitUnit(bays, mb, b, face, centre, boardWidth, signY, proud, id) {
    const { k, ax, az, bx, bz, L, nx, nz } = face;
    const surface = b.sourceSurface || b.assemblySurface;
    const bottom = .18, eaves = b.roofProfile?.eavesM ?? b.h;
    const storey = b.gfh || (b.levels > 1 ? (eaves - bottom) / b.levels : 3.6);
    const top = Math.min(signY - .09, bottom + storey - .04, 3.6, eaves - .08);
    if (top < 2.4 || signY > 4.15) return false;
    const span = Math.min(boardWidth - .04, 2 * Math.min(centre, L - centre) - .1);
    if (span < 1.65) return false;
    const lo = centre - span / 2, hi = centre + span / 2;
    if (surface || b.passages?.length) {
        const pieces = surface ? surface.walls[k] : [{ t0: 0, t1: 1, y0: bottom, y1: eaves }];
        const faces = clipPassageWall([ax, az], [bx, bz], pieces || [], b.passages || []);
        if (!faces.some(f => f.t0 * L <= lo && f.t1 * L >= hi && f.y0 <= bottom + .001 && f.y1 >= top)) return false;
    }
    const tx = (bx - ax) / L, tz = (bz - az) / L;
    for (const p of b.portals || []) {
        const x = p.px - ax, z = p.pz - az;
        if (Math.abs(x * nx + z * nz) < 1.5 && Math.abs(x * tx + z * tz - centre) < span / 2 + p.hw + .1) return false;
    }
    // The unglazed façades have projecting sills and surrounds up to 32 cm.
    // Sit just behind their boards and close both reveals to the wall.
    const depth = proud - .025;
    const point = (s, d) => [ax + tx * s + nx * d, az + tz * s + nz * d];
    const a = point(lo, depth), z = point(hi, depth), side = rgb('#373936');
    const unit = .25 * (k % 4);
    mb.wall(...a, ...z, bottom, top, nx, nz, [255, 255, 255], unit, unit + .25, 0, .823, TILE.shop);
    mb.wall(...point(lo, 0), ...a, bottom, top, -tx, -tz, side);
    mb.wall(...z, ...point(hi, 0), bottom, top, tx, tz, side);
    mb.flatQuad(...point(lo, 0), ...point(hi, 0), ...z, ...a, top, side, 0, -1);
    const [x, zz] = point(centre, depth);
    bays.push({ x, z: zz, yaw: Math.atan2(nx, nz), y: bottom + .08 * (top - bottom),
        height: .91 * (top - bottom), width: span * .91, slot: id - 1, closedAt: closedAt(k % 4, TILE.shop) });
    return true;
}
