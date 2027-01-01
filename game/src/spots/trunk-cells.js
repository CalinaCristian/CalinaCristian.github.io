import { InstancedMesh, Matrix4 } from '../../vendor/three.module.min.js';

// buildTrees changes which trees use the low mesh as the camera moves. Its
// district-wide instance buffer has culling disabled. Group distant stems and
// branches spatially so the camera and shadow passes can skip whole blocks.
// The original matrices remain the LOD authority, including tree scale and yaw.
function splitTrunks(group, source, side) {
    const a = source.instanceMatrix.array;
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < source.count; i++) {
        const x = a[16 * i + 12], z = a[16 * i + 14];
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    const dx = (maxX - minX + 1) / side, dz = (maxZ - minZ + 1) / side;
    const key = i => Math.floor((a[i * 16 + 12] - minX) / dx) + side * Math.floor((a[i * 16 + 14] - minZ) / dz);
    const sizes = new Uint32Array(side * side);
    for (let i = 0; i < source.count; i++) sizes[key(i)]++;
    if (sizes.includes(source.count)) return null;
    const bins = Array.from(sizes, capacity => {
        if (!capacity) return null;
        const mesh = new InstancedMesh(source.geometry, source.material, capacity);
        mesh.name = source.name;
        mesh.castShadow = source.castShadow;
        mesh.receiveShadow = source.receiveShadow;
        group.add(mesh);
        return mesh;
    });
    const cells = bins.filter(Boolean);
    group.remove(source);
    let version = -1;
    const matrix = new Matrix4();
    function refill() {
        if (version === source.instanceMatrix.version) return;
        version = source.instanceMatrix.version;
        for (const cell of cells) cell.count = 0;
        for (let i = 0; i < source.count; i++) {
            const cell = bins[key(i)];
            source.getMatrixAt(i, matrix);
            cell.setMatrixAt(cell.count++, matrix);
        }
        for (const cell of cells) cell.instanceMatrix.needsUpdate = true;
    }
    refill();
    // The first fill contains every tree. All later LOD selections are subsets,
    // so a cell that empties and refills never inherits an undersized sphere.
    for (const cell of cells) cell.computeBoundingSphere();
    return refill;
}

export function partitionDistantTrunks(trees) {
    if (!trees.update) return;
    const cost = m => m.instanceMatrix.count * (m.geometry.index || m.geometry.attributes.position).count / 3;
    const sources = trees.group.children.filter(m => m.name === 'treeTrunks low' && cost(m) >= 3000)
        .sort((a, b) => cost(b) - cost(a));
    if (!sources.length) return;
    const select = trees.update;
    // Initialise all trees at distant LOD before the first real spawn selection.
    select(Infinity, Infinity);
    // Spend the finer grid on the two heaviest batches. Even with all five
    // species visible together this bounds the extra draw calls at 39.
    const fills = sources.map((source, i) => splitTrunks(trees.group, source, i < 2 ? 4 : 2)).filter(Boolean);
    trees.update = (x, z, eyeY) => {
        select(x, z, eyeY);
        for (const fill of fills) fill();
    };
}
