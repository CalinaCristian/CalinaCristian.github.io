// The arrival compiler and the real materials must share the same shader
// code. A menu visit never creates fish geometries or water normal maps.
import * as THREE from '../../vendor/three.module.min.js';

export function salmonMaterial(map) {
    const material = new THREE.MeshStandardMaterial({ map, vertexColors: true, metalness: 0.12, roughness: 0.27, side: THREE.DoubleSide });
    // Soft bounce from the market's work lights, proportional to the actual skin
    // colour so the dark back and eyes stay dark. No additional scene lights.
    material.onBeforeCompile = sh => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            totalEmissiveRadiance += diffuseColor.rgb * vec3(0.25, 0.245, 0.23);`);
    };
    return material;
}

export function patchSeaWater(m) {
    const time = { value: 0 };
    m.onBeforeCompile = (sh) => { // second, slower normal layer at another scale and direction
        sh.uniforms.uT = time;
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT;')
            .replace('#include <normal_fragment_maps>', `
            vec3 mapN = texture2D(normalMap, vNormalMapUv + vec2(uT * 0.011, uT * 0.006)).xyz * 2.0 - 1.0;
            vec3 mapN2 = texture2D(normalMap, vNormalMapUv * 0.37 + vec2(-uT * 0.004, uT * 0.009)).xyz * 2.0 - 1.0;
            mapN = normalize(vec3((mapN.xy + mapN2.xy) * normalScale, mapN.z * mapN2.z));
            normal = normalize(tbn * mapN);`);
    };
    m.customProgramCacheKey = () => 'sea-water-v1';
    return time;
}
