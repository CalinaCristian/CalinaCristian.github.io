export async function sha(bytes) {
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function assetBytes(blob) {
    // A host may already have removed gzip via Content-Encoding.
    const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
    const body = head[0] === 31 && head[1] === 139
        ? new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))) : blob;
    const bytes = new Uint8Array(await body.arrayBuffer());
    return { bytes, digest: await sha(bytes) };
}

// On a confirmed visit, expand the large Seattle cache while the page decodes
// the street data. Only the compressed Blob is shared. Hand the buffer back
// by transfer so the 105 MB of geometry never needs a second copy for messaging.
export function prepareReader(signal) {
    if (typeof Worker === 'undefined') return;
    let worker, timer, fail;
    function release() {
        clearTimeout(timer);
        signal.removeEventListener('abort', release);
        worker?.terminate();
        worker = null;
        fail?.();
    }
    try {
        worker = new Worker(new URL('./context-bytes-worker.js', import.meta.url), { type: 'module' });
        worker.onerror = e => { e.preventDefault(); release(); };
        worker.onmessageerror = release;
        signal.addEventListener('abort', release, { once:true });
        timer = setTimeout(release, 30000);
    } catch {
        release();
        return;
    }
    return async blob => {
        if (!worker) return assetBytes(blob);
        clearTimeout(timer);
        try {
            return await new Promise((resolve, reject) => {
                fail = reject;
                timer = setTimeout(reject, 8000);
                worker.onmessage = ({ data }) => data?.bytes ? resolve(data) : reject();
                worker.postMessage(blob);
            });
        } catch {
            // A failed worker never costs a second network request.
        } finally {
            fail = null;
            release();
        }
        return assetBytes(blob);
    };
}
