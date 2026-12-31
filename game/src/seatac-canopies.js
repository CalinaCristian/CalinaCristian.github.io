// Geometry and height evidence in research/seatac-parking.md. Clearances
// and supports are authored estimates, never exported as OSM measurements.
import { reviewedPergola } from './bellevue-pergola.js';

// These already open OSM roofs have roof-plate returns in King County's
// 2021 point cloud. See research/seattle-canopy-heights.md. Keep the
// existing estimated slab depth.
const openRoofs = {
    'seattle-bellevue': {
        w102742767: [4.6, 4, [[-80.72,-421.26],[-71.52,-421.25],[-71.53,-419.20],[-71.55,-408.04],[-80.75,-408.05],[-80.72,-419.20]]],
        w1312371020: [14.3, 4, [[-414.63,-391.37],[-417.36,-391.37],[-417.41,-392.05],[-417.92,-393.5],
            [-418.98,-395.71],[-420.43,-397.7],[-422.34,-399.48],[-424.76,-401.43],[-426.67,-402.28],[-428.58,-402.92],
            [-429.81,-403.13],[-429.81,-406.15],[-420.56,-406.12],[-416.46,-406.09],[-416.51,-403.63],[-414.62,-403.61]]],
    },
    'seattle-seatac': {
        // LiDAR top, former estimate, plan in district metres.
        w364221558: [9.8, 3.2, [[-980.30,641.75],[-972.56,626.26],[-929.37,669.78],[-930.88,671.27],[-938.65,678.96],[-941.04,681.33]]],
        w364221559: [5.6, 3.2, [[-930.88,671.27],[-921.89,680.45],[-929.36,688.05],[-938.65,678.96]]],
        w469766789: [2.9, 4, [[-835.65,484.70],[-832.62,484.56],[-832.35,490.40],[-835.37,490.55]]],
        w647214513: [5, 3.2, [[-754.46,911.04],[-754.76,945.37],[-748.36,945.42],[-748.05,911.09]]],
        w647566517: [4.8, 3.2, [[-832.58,382.74],[-832.58,407.30],[-813.23,407.30],[-813.23,382.74]]],
        w433205179: [5.1, 4, [[-777.10,-92.46],[-777.12,-101.40],[-777.15,-116.50],[-777.17,-124.91],[-798.40,-124.80],[-798.38,-116.26],[-798.35,-101.27],[-798.33,-92.35]]],
        w647566814: [4.6, 4, [[-821.89,-39.67],[-814.21,-38.45],[-813.01,-46.23],[-820.76,-47.45]]],
        w647569414: [5, 4, [[-796.91,-57.27],[-797.19,-65.15],[-805.09,-64.87],[-804.81,-56.99]]],
        // The last value is the west eave. The east edge stands 2.2 m higher.
        w865527423: [8.1, 4, [[-1412.07,-536.38],[-1412.05,-538.49],[-1411.86,-553.43],[-1411.81,-557.89],
            [-1391.69,-557.65],[-1391.75,-553.42],[-1391.81,-549.37],[-1391.84,-544.65],[-1391.93,-538.18],[-1391.96,-536.13]], 5.9],
    },
};

// Estimated supports between the live lanes. At 76 the posts go between
// the two dispensers of each island. Normal footprint / road checks apply.
const canopyPosts = {
    w364221558: [[-972.2,644.2],[-966.2,638.2],[-958.8,657.8],[-952.8,651.8],
        [-948.8,666.8],[-943.2,661.4],[-942.2,674.2],[-936.2,668.2]],
    w364221559: [[-929.2,676.0],[-934.2,680.8],[-926.2,679.2],[-930.8,683.8]],
    w433205179: [[-787.65,-95.2],[-787.75,-108.8],[-787.85,-121.2]],
    w647566814: [[-816.70,-45.10],[-817.45,-40.76]],
    w647569414: [[-803.24,-61.22],[-798.83,-61.39]],
};

function refineOpenRoof(b, tags, [top, previous, plan, westEave = top]) {
    const p = b.roofProfile, c = b.canopy;
    const estimatedLevel = previous === 3.2;
    if (b.skip || b.assembly || b.holes.length || b.heightSourceCode !== 2 || b.h !== previous ||
        c.topSource !== 'estimate' || c.clearanceSource !== 'estimate' || c.topM !== b.h ||
        c.clearanceM !== b.minH || Math.abs(b.h - b.minH - .35) > .0001 ||
        p?.shape !== 'flat' || p.totalM !== b.h || p.eavesM !== b.h || p.riseM !== 0 ||
        p.heightSource !== (estimatedLevel ? 'research estimate' : 'style estimate') ||
        b.levels !== (estimatedLevel ? 1 : 0) || !p.originalOSM || !p.raw) return;
    // A literal storey tag must win even if its value equals the old
    // one-level review. Only the pack's synthetic level is replaceable.
    for (const source of [tags?.[b.sourceId], p.originalOSM]) {
        if (source && ((source.building && source.building !== 'roof') ||
            ['height','min_height','building:levels','building:min_level','building:part','maxheight',
             'roof:height','roof:shape','roof:levels','roof:angle','roof:direction','roof:orientation'].some(k => source[k] != null))) return;
    }
    if (Object.keys(p.raw).length !== (estimatedLevel ? 1 : 0) || (estimatedLevel && p.raw['building:levels'] !== '1')) return;
    if (b.ring.length !== plan.length || b.ring.some(([x,z],i) => Math.hypot(x-plan[i][0],z-plan[i][1]) > .08)) return;
    const sloped = westEave < top;
    if (sloped && !(p.axis?.[0] > .99)) return;
    b.h = top;
    b.minH = +(westEave - .35).toFixed(2);
    b.roofProfile = { ...p, totalM:top, eavesM:westEave, heightSource:'LiDAR estimate' };
    if (sloped) {
        // A skillion peaks at the low end of its projected axis. Reverse the packed eastward frame.
        b.roof = 'skillion';
        Object.assign(b.roofProfile, { shape:'skillion', axis:p.axis.map(v=>-v), low:-p.high, high:-p.low,
            riseM:+(top-westEave).toFixed(2), riseSource:'LiDAR estimate', shapeSource:'LiDAR estimate' });
    }
    b.canopy = { ...c, topM:top, clearanceM:b.minH, topSource:'LiDAR estimate',
        dimensionNote:'King County 2021 LiDAR top. Underside and supports estimated. See seattle-canopy-heights.md.' };
    if (!c.posts && c.supportSource === 'estimate' && canopyPosts[b.sourceId]) b.canopy.posts = canopyPosts[b.sourceId];
}

const roofs = {
    w647567572: {
        top: 6, underside: 4.84,
        plan: [[-764.23,-38.01],[-729.90,-37.78],[-730.05,2.56],[-710.78,2.56],[-710.55,-54.23],[-764.15,-54.45]],
        canopy: { valet:true, estimateSupports:true, supportWidthM:.36 },
    },
    // C2 ramp connection. Gate positions use these specific vertices.
    w1166065553: {
        top: 4, underside: 3.74,
        plan: [
            [-1405.34,615.85], [-1406.58,614.58], [-1458.94,666.34], [-1460.81,666.65],
            [-1462.39,667.46], [-1463.46,668.55], [-1464.32,670.18], [-1464.53,671.60],
            [-1464.53,673.29], [-1463.91,674.67], [-1463.07,676.13], [-1461.71,677.16],
            [-1460.22,677.64], [-1458.40,677.81], [-1456.67,677.48], [-1455.10,676.56],
            [-1453.88,675.28], [-1453.26,673.79], [-1453.12,672.23], [-1401.03,620.85],
            [-1400.69,620.52],
        ],
        canopy: { boardingWalkway:true, estimateSupports:false },
    },
};

// Olympic View. The four separate parking roofs are axis-aligned. Keep the
// original rectangles, including the open paths between each pair.
const carports = {
    // west, north, east, south, ridge, eaves
    w647568513: [-593.34,-455.20,-587.10,-425.41,3.4,2.78],
    w647566492: [-593.57,-416.75,-587.47,-387.07,3.4,2.64],
    w647568333: [-598.76,-360.51,-592.29,-330.84,3.9,2.78],
    w647569625: [-598.99,-321.73,-592.74,-292.17,3.8,2.50],
};

function olympicCarport(b, tags, [west,north,east,south,top,eaves]) {
    const p = b.roofProfile;
    // The district audit sees the raw pack. The scene has already applied
    // the city height and storey estimate for the first of the southern pair.
    const city = b.sourceId === 'w647568333' && b.reviewedHeight && p?.heightSource === 'LiDAR estimate' && p.totalM === top;
    if (b.skip || b.minH || b.canopy || b.assembly || b.holes.length || b.heightSourceCode !== 2 ||
        p?.shape !== 'gabled' || (city ? b.levels !== 1 : b.levels || p.heightSource !== 'style estimate')) return;
    const dimensions = ['height','min_height','building:levels','building:min_level','building:part',
        'roof:shape','roof:height','roof:levels','roof:angle','roof:direction','roof:orientation'];
    for (const source of [tags?.[b.sourceId], p.originalOSM, p.raw]) {
        if (source && (source.building && source.building !== 'yes' || dimensions.some(k => source[k] != null))) return;
    }
    if (b.ring.length !== 4 || [[west,north],[east,north],[west,south],[east,south]].some(([x,z]) =>
        !b.ring.some(([u,v]) => Math.hypot(x-u,z-v) < .08))) return;
    const x = b.ring.map(q => q[0]), z = b.ring.map(q => q[1]);
    const x0 = Math.min(...x), x1 = Math.max(...x), z0 = Math.min(...z)+.71, z1 = Math.max(...z)-.71;
    const pitch = (z1-z0)/10, posts = [];
    for (let j=0; j<=10; j+=2) {
        posts.push([x0+.71,z0+j*pitch], [x1-.71,z0+j*pitch]);
    }
    return { top, eaves, underside:eaves-.22,
        canopy:{ carport:{x0,x1,z0,pitch}, estimateSupports:true, supportWidthM:.14, posts } };
}

// Reuse the live canopy plan for the parking pass. A changed or skipped
// building cannot leave cars behind in the former stalls.
export function* seatacCarportRows(buildingAt) {
    for (const [id,[west,north,east,south]] of Object.entries(carports)) {
        const b = buildingAt((west+east)/2,(north+south)/2);
        if (b?.sourceId !== id || b.skip || !b.canopy?.carport) continue;
        const {x0,x1,z0,pitch} = b.canopy.carport;
        yield { sourceId:id, outer:b.ring, holes:b.holes, x0, x1, z0:b.z0, z1:b.z1,
            stalls:Array.from({length:10}, (_,i) => [(x0+x1)/2, z0+(i+.5)*pitch]) };
    }
}

export function matchesSeatacPlan(b, tags, plan) {
    if (b.skip || b.minH || b.levels || b.canopy || b.holes.length || b.assembly ||
        b.heightSourceCode !== 2 || b.roofProfile?.heightSource !== 'style estimate' || b.roofProfile.shape !== 'flat') return false;
    if (b.ring.length !== plan.length || b.ring.some(([x,z],i) => Math.hypot(x-plan[i][0], z-plan[i][1]) > .08)) return false;
    for (const source of [tags?.[b.sourceId], b.roofProfile.originalOSM, b.roofProfile.raw]) {
        if (source && ['height','min_height','building:levels','building:min_level','building:part'].some(k => source[k] != null)) return false;
    }
    return true;
}

export function reviewedCanopy(key, b, tags) {
    if (key === 'seattle-bellevue') return reviewedPergola(b, tags);
    if (key !== 'seattle-seatac') return;
    if (carports[b.sourceId]) return olympicCarport(b,tags,carports[b.sourceId]);
    const roof = roofs[b.sourceId];
    if (roof && matchesSeatacPlan(b, tags, roof.plan)) return roof;
}

export function applySeatacCanopies(key, buildings, tags) {
    if (key !== 'seattle-seatac' && key !== 'seattle-bellevue') return;
    for (const b of buildings) {
        const open = b.canopy && openRoofs[key][b.sourceId];
        if (open) {
            refineOpenRoof(b, tags, open);
            continue;
        }
        const roof = reviewedCanopy(key, b, tags);
        if (!roof) continue;
        b.h = roof.top;
        b.minH = roof.underside;
        if (roof.canopy.carport) {
            b.roofProfile = { ...b.roofProfile, shape:'hipped', totalM:b.h, eavesM:roof.eaves,
                riseM:+(b.h-roof.eaves).toFixed(2), heightSource:'City of SeaTac height estimate',
                shapeSource:'aerial image review estimate', riseSource:'LiDAR estimate' };
            b.roof = 'hipped';
            b.levels = 0;
        } else if (roof.canopy.pergola) {
            b.roof = 'flat';
            b.roofProfile = { ...b.roofProfile, shape:'flat', totalM:b.h, eavesM:b.h, riseM:0,
                heightSource:'LiDAR estimate', shapeSource:'image review estimate', riseSource:'flat' };
        } else b.roofProfile = { ...b.roofProfile, totalM:b.h, eavesM:b.h, heightSource:'LiDAR estimate' };
        b.flags &= ~1;
        b.reviewedNoShopfront = true;
        b.canopy = { ...roof.canopy };
    }
}
