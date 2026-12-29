import { Builder } from '../../landmarks/kit.js';
import { bFountains } from '../../landmarks/fountains.js';
import { inPoly, polyBox } from '../kit.js';

// Only the six complete north plaza pools. The narrow intervening OSM
// water polygons carry the glazed footbridges and are not separate basins.
const north = new Set(['w1176581103', 'w1176591248', 'w1128204292', 'w1128204293', 'w1176632036', 'w1176632037']);
const ends = new Set(['w1176581103', 'w1176632037']);

export function buildUniriiWater(ctx) {
    const { data, ground } = ctx;
    const nozzles = data.pois.filter(p => p.amenity === 'fountain');
    const basins = [];
    for (const area of data.areas) {
        if (!north.has(area.id) || area.natural !== 'water') continue;
        const ring = area.poly;
        // Survey both the edge and the interior of the conformed terrain.
        // Keep the drained basin floor clear of the DEM, and sink the outer
        // kerb below its lowest edge. Water cannot follow street gradients.
        const heights = ring.map(([x,z]) => ground.heightAt(x,z));
        const bottom = Math.min(...heights) - 0.15;
        let datum = Math.max(...heights);
        const { x0,x1,z0,z1 } = polyBox(ring);
        for (let z = z0 + 1; z < z1; z += 2)
            for (let x = x0 + 1; x < x1; x += 2)
                if (inPoly(x,z,ring)) datum = Math.max(datum, ground.heightAt(x,z));

        // The mapped rows of jets follow the arc, unlike a principal axis
        // through each pool. Heights and dry tile hues are visual estimates.
        const end = ends.has(area.id);
        const jets = nozzles.filter(p => inPoly(p.x,p.z,ring)).map(({x,z}) => ({ x,z,h: end ? 2.5 : 4 }));
        basins.push({sourceId:area.id, ring, datum, bottom, jets, tile:end ? '#b77d69' : '#548fa1'});
        ctx.poly(ring, {source:area.id, y0:bottom, y1:datum + 0.6});
    }
    if (!basins.length) return null;
    const builder = new Builder();
    bFountains(builder, null, basins);
    const { group } = builder.finish();
    group.name = 'unirii-water';
    group.userData.waterFootprints = builder.waterFootprints;
    // Landmark materials and animation uniforms also belong to the driving
    // scene. Only these geometries should be released when leaving Old Town.
    for (const m of group.children) m.material.userData.shared = true;
    ctx.add(group);
    return group;
}
