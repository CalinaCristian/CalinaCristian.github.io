// Experimental, loaded only with ?blood=1. Compile once. Each crowd owns an
// instance so allocating a second crowd cannot detach the first one's views.
let modulePromise;
export async function loadCrowdCull(size) {
    modulePromise ??= fetch(new URL('../assets/crowd.wasm', import.meta.url)).then(async response => {
        if (!response.ok) throw Error('Crowd Wasm HTTP ' + response.status);
        return WebAssembly.compile(await response.arrayBuffer());
    });
    return createCrowdCull(await modulePromise, size);
}

export function createCrowdCull(module, size) {
    if (!Number.isSafeInteger(size) || size <= 0 || size > 0x100000) throw RangeError('Invalid crowd capacity');
    const { exports: e } = new WebAssembly.Instance(module);
    e.__wasm_call_ctors?.();
    if (typeof e.crowd_cull !== 'function') throw Error('Missing crowd_cull');
    // One allocation, 8-byte doubles first and live bytes last. No memory
    // growth or per-person packing on the frame path.
    const bytes = 46 * 8 + (size * 19 + 3) * 4 + size;
    const base = e.blood_alloc(bytes, 16) >>> 0;
    if (!base) throw Error('Crowd allocation failed');
    const heap = e.memory.buffer;
    const camera = new Float64Array(heap, base, 46);
    const mats = new Float32Array(heap, base + camera.byteLength, size * 16);
    const rad = new Float32Array(heap, mats.byteOffset + mats.byteLength, size);
    const out = new Uint32Array(heap, rad.byteOffset + rad.byteLength, 3 + 2 * size);
    const live = new Uint8Array(heap, out.byteOffset + out.byteLength, size);
    return {
        mats, rad, live,
        run(limit, planes, eye, world, opts) {
            if (limit > size || limit < 0 || !Number.isInteger(limit)) throw RangeError('Invalid crowd limit');
            for (let i = 0; i < 6; i++) {
                const { normal, constant } = planes[i], j = i * 4;
                camera[j] = normal.x; camera[j + 1] = normal.y; camera[j + 2] = normal.z; camera[j + 3] = constant;
            }
            camera[24] = eye.x; camera[25] = eye.y; camera[26] = eye.z;
            camera[27] = opts.near; camera[28] = opts.far; camera[29] = opts.margin;
            if (world) camera.set(world.elements, 30);
            const ok = e.crowd_cull(mats.byteOffset, limit * 16, rad.byteOffset, limit,
                live.byteOffset, limit, base, world ? 46 : 30, out.byteOffset, 3 + limit * 2);
            if (ok !== 1 || out[0] + out[1] + out[2] > limit) throw Error('Invalid Blood visibility result');
            return out;
        },
    };
}
