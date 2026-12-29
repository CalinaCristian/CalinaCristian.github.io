// Convert authored openings to the district frame once, after all landmark
// placements are known. Only a mapped tenant of the same source building
// may suggest a display. A nearby POI is an estimate of the bay, not a sign.
import * as THREE from '../../vendor/three.module.min.js';
import { tenantDisplayId } from '../district-shopfront.js';

export function landmarkShopBays(landmarks, definitions, data) {
    const fronts = landmarks.filter(l => l.mesh.userData.shopBays);
    if (!fronts.length) return [];
    const tenants = new Map(), sources = new Map();
    for (const l of fronts) {
        const list = [];
        tenants.set(l.id, list);
        for (const source of definitions.find(d => d.id === l.id)?.sourceIds || []) sources.set(source, list);
    }
    const str = i => data.strings[i] || '';
    for (const [i, row] of (data.pois || []).entries()) {
        const list = sources.get(data.buildingIds?.[row[6]]);
        if (!list) continue;
        const id = tenantDisplayId(data, row, str, data.poiKinds[row[0]], str(row[3]));
        if (!id || str(row[5]) === 'mall') continue;
        const [x, z] = data.poiSignAnchors?.[i] || [row[1] / data.q, row[2] / data.q];
        list.push({ x, z, slot: id - 1 });
    }
    const bays = [], centre = new THREE.Vector3();
    for (const { id, mesh } of fronts) {
        mesh.updateMatrix(); // local to the common landmark parent, including its base height
        for (const bay of mesh.userData.shopBays) {
            const { x, y, z } = centre.set(bay.x, bay.y, bay.z).applyMatrix4(mesh.matrix);
            let slot = bay.slot ?? 9, best = 10 * 10;
            if (bay.slot == null) for (const t of tenants.get(id)) {
                const d = (x - t.x) ** 2 + (z - t.z) ** 2;
                if (d < best) { best = d; slot = t.slot; }
            }
            bays.push({ x, y, z, yaw: bay.yaw + mesh.rotation.y, width: bay.width * mesh.scale.x,
                height: bay.height * mesh.scale.y, slot });
        }
    }
    return bays;
}
