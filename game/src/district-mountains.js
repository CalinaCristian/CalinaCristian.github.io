import * as THREE from '../vendor/three.module.min.js';

// The finite USGS grids end on ridges hundreds of metres above sea level.
// Close only the outside of each district grid. Keep the surveyed triangles
// first, unchanged, and append the visual skirt to the same draw call.
export function groundDistrictMountain(mesh) {
    const g = mesh.geometry;
    if (mesh.material?.name !== 'landmark-backdrop' || g.index) return;
    const { position: p } = g.attributes;
    const { min, max } = g.boundingBox;
    const edges = [];
    for (let i = 0; i < p.count; i += 3) {
        // Terrain triangles wind upwards. Reversing each rim edge in the
        // adjoining triangle leaves the skirt facing outwards.
        for (let j = 0; j < 3; j++) {
            const a = i + j, b = i + (j + 1) % 3;
            const x = p.getX(a), z = p.getZ(a);
            if ((x === p.getX(b) && (x === min.x || x === max.x)) ||
                (z === p.getZ(b) && (z === min.z || z === max.z))) edges.push([a, b]);
        }
    }
    const mid = g.boundingBox.getCenter(new THREE.Vector3());
    for (const name of ['position', 'normal', 'color']) {
        const old = g.attributes[name];
        const attr = new THREE.BufferAttribute(new Float32Array((p.count + edges.length * 6) * 3), 3);
        attr.array.set(old.array);
        let at = p.count;
        // Flare the lower ring away from the grid and bury it below the
        // horizon, including from elevated views. These are visual aids only.
        function foot(i) {
            if (name !== 'position') attr.copyAt(at++, old, i);
            else attr.setXYZ(at++, p.getX(i) + (p.getX(i) - mid.x) * .1, -1500, p.getZ(i) + (p.getZ(i) - mid.z) * .1);
        }
        for (const [a, b] of edges) {
            attr.copyAt(at++, old, b); attr.copyAt(at++, old, a); foot(a);
            attr.copyAt(at++, old, b); foot(a); foot(b);
        }
        g.setAttribute(name, attr);
    }
    g.computeBoundingBox();
    g.computeBoundingSphere();

    // The world compresses 60–90 km to 3.6 km. Ease the foothills into
    // the current horizon colour using uncompressed elevation. Keep the
    // shared landmark material and its weather visibility flag independent.
    const mat = mesh.material = mesh.material.clone();
    mat.fog = true;
    mat.onBeforeCompile = shader => {
        shader.vertexShader = 'varying float vTerrainHeight;\n' + shader.vertexShader
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTerrainHeight = position.y;');
        shader.fragmentShader = 'varying float vTerrainHeight;\n' + shader.fragmentShader.replace('#include <fog_fragment>', `
            #include <fog_fragment>
            #ifdef USE_FOG
                gl_FragColor.rgb = mix(fogColor, gl_FragColor.rgb, smoothstep(-450.0, 2200.0, vTerrainHeight));
            #endif`);
    };
    mat.customProgramCacheKey = () => 'district-mountain-haze';
}
