import * as THREE from '../../vendor/three.module.min.js';

// With texture placeholders this links the identical program while the
// real shop and light atlases are still being painted.
export function oldTownShopMaterial(map, em) {
    const mat=new THREE.MeshStandardMaterial({map,vertexColors:true,emissiveMap:em,emissive:new THREE.Color('#ffe0b0'),emissiveIntensity:0,roughness:.55});
    mat.name='old-town-shopfront-atlas';mat.userData.nightEmissive=.42;
    mat.customProgramCacheKey=()=>'old-town-shopfront-glazing-3';
    // (owner, 2026-11-11: "old town flickers like crazy") The bay's design is a hash of the building colour. Read from the
    // interpolated vColor, that colour differs by a rounding step from pixel to pixel on a wall seen at an angle, and the hash
    // turns the step into another design: the shopfront was a per-pixel stipple of two designs that crawled with the camera.
    // The hash now reads the colour through a flat varying: the vertex value itself, the same for every pixel of the wall.
    mat.onBeforeCompile=sh=>{
        sh.vertexShader=sh.vertexShader.replace('#include <color_pars_vertex>',`#include <color_pars_vertex>
            flat varying vec3 vOtColor;`).replace('#include <color_vertex>',`#include <color_vertex>
            #ifdef USE_COLOR
                vOtColor = color.rgb;
            #else
                vOtColor = vec3(0.5);
            #endif`);
        const pick=`
            vec2 otU = vMapUv * 4.0; float otBay = floor(otU.x);
            // Use the same integer tile as visitShopBays, with the canvas y-axis inverted.
            float otSeed = dot(floor(vOtColor * 63.0 + .5), vec3(3., 5., 7.));
            float otCell = mod(otSeed + 5. * otBay, 16.);
            float otK = 12. - 4. * floor(otCell / 4.) + mod(otCell, 4.);
            // UVs extend down to the terrain skirt on a slope. Only the horizontal axis repeats.
            float otFoundation = 1.0 - step(0.0, otU.y);
            vec2 otUV = (vec2(mod(otK, 4.0), floor(otK / 4.0)) + vec2(fract(otU.x), clamp(otU.y, 0.002, 0.998))) / 4.0;
            vec2 otDX = dFdx(vMapUv), otDY = dFdy(vMapUv);`;
        sh.fragmentShader=sh.fragmentShader.replace('#include <color_pars_fragment>',`#include <color_pars_fragment>
            flat varying vec3 vOtColor;`).replace('#include <map_fragment>',`${pick}
            vec4 sampledDiffuseColor = textureGrad(map, otUV, otDX, otDY); diffuseColor *= mix(sampledDiffuseColor, vec4(0.225, 0.199, 0.171, 1.0), otFoundation);`)
            .replace('#include <emissivemap_fragment>',`
            vec4 emissiveColor = textureGrad(emissiveMap, otUV, otDX, otDY); totalEmissiveRadiance *= emissiveColor.rgb * (1.0 - otFoundation);`);
    };
    return mat;
}
