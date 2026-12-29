import * as THREE from '../../vendor/three.module.min.js';
import { patchSurface } from '../render-shaders.js';
import { groundMaterial } from './ground.js';
import { spotRoadMaterials } from './roads.js';
import { salmonMaterial, patchSeaWater } from './seattle-shaders.js';
import { roomMaterial } from '../shop-interiors.js';
import { contactMaterial } from './crowd-contacts.js';

// No terrain data or textures are uploaded. Ground material disposal also
// owns the path index, so keep the shared colour map out of that slot.
export function addVisitSurfaces(uniforms, map, add, { batched, market } = {}) {
    // Contacts are hidden until the first walker update, too late for
    // prepareArrival's visible-material pass.
    add(contactMaterial());
    if (batched) {
        const water = new THREE.MeshStandardMaterial({normalMap:map});
        patchSeaWater(water);
        add(water);
        add(roomMaterial(),true);
    }
    if (market) {
        add(salmonMaterial(map));
        add(salmonMaterial(map),true);
    }
    const { roadMat, marksMat } = spotRoadMaterials(map);
    for (const m of [roadMat, marksMat]) {
        patchSurface(m, uniforms.road);
        add(m);
    }
    for (const paths of [null, { texture:new THREE.Texture(), grid:new THREE.Vector4() }]) {
        const m = groundMaterial(map, null, { paths });
        patchSurface(m, uniforms.ground);
        add(m);
    }
}
