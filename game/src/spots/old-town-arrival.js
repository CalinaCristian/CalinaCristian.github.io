import * as THREE from '../../vendor/three.module.min.js';
import { landmarkShellMaterials } from '../landmarks/kit.js';
import { roomMaterial } from '../shop-interiors.js';
import { patchCrowns, patchSurface } from '../render-shaders.js';
import { addVisitSurfaces as commonSurfaces } from './arrival-surfaces.js';
import { oldTownShopMaterial } from './old-town-shop-material.js';
import { willowMaterials } from './willow.js';

// Old Town has three permanent point lights. Programs linked for the other
// Bucharest visits cannot cover these materials, even in full daylight.
export function addVisitSurfaces(uniforms, map, add, options) {
    commonSurfaces(uniforms, map, add, options);
    add(roomMaterial(), true);
    add(oldTownShopMaterial(map, map));
    const { g, flm } = landmarkShellMaterials();
    add(g, false, true);
    add(flm, false, true);

    // The ordinary trunk lacks the crown's per-instance colour and wind
    // program. Missing even this single variant can stall the first draw.
    add(new THREE.MeshLambertMaterial(), true);
    const { crownMat, trunkMat } = willowMaterials();
    patchCrowns(crownMat, options.broad);
    add(crownMat, true).setColorAt(0, new THREE.Color());
    add(trunkMat, true);

    // Cut-out ironwork, balustrades, shop lights and passage roofs.
    const iron = { map, alphaTest:0.5, side:THREE.DoubleSide };
    const lit = { map, emissiveMap:map };
    const glass = { transparent:true, side:THREE.DoubleSide, depthWrite:false };
    for (const variant of [iron, lit, glass]) {
        add(new THREE.MeshStandardMaterial(variant));
        add(new THREE.MeshStandardMaterial({ ...variant, vertexColors:true }));
    }
    add(new THREE.MeshStandardMaterial({ ...iron, vertexColors:true, emissiveMap:map }));
    const apron = new THREE.MeshStandardMaterial();
    patchSurface(apron, uniforms.ground);
    add(apron);
}
