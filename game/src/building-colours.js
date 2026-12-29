// Shared by the pack builder and runtime. Named OSM colours use the original
// pack palette. Keep explicit hex colours intact, including opaque #RRGGBBAA.
const CSS_COLOURS = { white: '#f2f0ea', black: '#2e2e2e', grey: '#9a9a96', gray: '#9a9a96', lightgrey: '#c9c8c3', lightgray: '#c9c8c3', darkgrey: '#5f5f5c', darkgray: '#5f5f5c', silver: '#b8bcc0',
    red: '#a8513a', darkred: '#7a3326', maroon: '#7a2f2f', brown: '#7b5a43', darkbrown: '#5a4030', yellow: '#e3cb7a', lightyellow: '#efe2a8', beige: '#dccbaa', cream: '#efe6cc', ivory: '#efe9d8', tan: '#c9b08a',
    orange: '#d38a52', blue: '#5b7ca3', lightblue: '#9db8d0', darkblue: '#34507a', green: '#6f8f5f', lightgreen: '#a5c08f', darkgreen: '#3f5f3a', pink: '#dba6a0', salmon: '#e09a80', terracotta: '#b5603e', sand: '#d8c49a', ochre: '#c89b4a', khaki: '#c3b57f', olive: '#80804a', gold: '#c8a54a', teal: '#3f7f7f', purple: '#7a5a8a', violet: '#8a6aa0' };

function normColour(value) {
    if (!value) return '';
    const v = String(value).split(';', 1)[0].trim().toLowerCase();
    if (/^#[0-9a-f]{6}(ff)?$/.test(v)) return v.slice(0, 7);
    if (/^#[0-9a-f]{3}$/.test(v)) return '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
    const key = v.replace(/[\s_-]/g, '');
    return Object.hasOwn(CSS_COLOURS, key) ? CSS_COLOURS[key] : '';
}

export function buildingColour(tags, surface) {
    return tags ? normColour(tags[surface + ':colour']) || normColour(tags[surface + ':color']) : '';
}

// Relations retain their full tags. For ways, preserve literal colours next
// to the original dimensions without copying research estimates into OSM.
export function retainWayColours(profile, tags) {
    if (tags.__sourceTags) return;
    const source = tags.__originalTags || tags;
    for (const key of ['building:colour', 'building:color', 'roof:colour', 'roof:color']) {
        if (source[key] != null) (profile.originalOSM ||= { ...profile.raw })[key] = source[key];
    }
}

// Packed swatches can also come from aerial sampling, materials or estimates.
// Only direct source tags take precedence over review and palette choices.
export function applySourceColours(b, tags, originalOSM, verifiedWall = '', supplement) {
    if (!tags && !originalOSM && !verifiedWall && !supplement) return;
    // The district's own source colours take precedence. The supplement
    // reinstates literal OSM colours for ways whose packed swatch lost its
    // provenance. A material or a multicolour description is not a swatch.
    const wall = buildingColour(tags, 'building') || buildingColour(originalOSM, 'building') || verifiedWall || buildingColour(supplement, 'building');
    const roof = buildingColour(tags, 'roof') || buildingColour(originalOSM, 'roof') || buildingColour(supplement, 'roof');
    if (wall) {
        b.sourceColour = b.colour = wall;
        if (b.reviewedColour) delete b.reviewedColour;
    }
    if (roof) b.sourceRoofColour = b.roofColour = roof;
}
