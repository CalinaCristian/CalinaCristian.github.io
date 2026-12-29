import { readFileSync } from 'node:fs';

// Use the production scene loader, Seattle source, signed render cache and actual terrain.
// Canvas drawing is immaterial to the geometry and queued ground polygons.
export function localAssets(t) {
    const paint = new Proxy({
        measureText: s => ({ width: String(s).length * 6 }),
        createLinearGradient: () => ({ addColorStop() {} }),
        createRadialGradient: () => ({ addColorStop() {} }),
        createPattern: () => ({ setTransform() {} }),
        getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    }, { get: (target, key) => target[key] ?? (() => {}) });
    const document = Object.assign(new EventTarget(), { createElementNS: () => new EventTarget(), createElement(tag) {
        if (tag==='video') return Object.assign(new EventTarget(), {
            setAttribute() {}, removeAttribute() {}, load() {}, pause() {}, paused: true,
        });
        return { getContext: () => paint, style: {} };
    } });
    // A failed setup may leave the Old Town TV's visibility timer alive.
    // It has no role during a geometry-only load.
    t.mock.method(globalThis,'setInterval',()=>0);
    const fetch = async url => new Response(readFileSync(new URL(url)));
    for (const [key, value] of Object.entries({ fetch, document, window: new EventTarget(), Path2D: class {} })) {
        const old = Object.getOwnPropertyDescriptor(globalThis, key);
        t.after(() => { if (old) Object.defineProperty(globalThis, key, old); else delete globalThis[key]; });
        globalThis[key] = value;
    }
}
