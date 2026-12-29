import { Color } from '../../vendor/three.module.min.js';
import { spotWallColour } from './wall-review.js';

// Only the loader can surrender a decompressed packet after validation.
// Its JSON has already been parsed. All numeric views start after it, so
// this prefix can supply the larger attributes needed at welded edges.
// Leave any bytes outside the supplied view untouched.
function reservePrefix(bytes, batches) {
    let end = bytes.byteOffset + bytes.byteLength;
    for (const b of batches) {
        for (const a of [b.index, ...Object.values(b.attributes).map(attr => attr.array)])
            if (a.buffer === bytes.buffer) end = Math.min(end, a.byteOffset);
    }
    let at = Math.ceil(bytes.byteOffset / 4) * 4;
    return length => {
        if (at + length * 4 > end) return new Float32Array(length);
        const array = new Float32Array(bytes.buffer, at, length);
        at += length * 4;
        return array;
    };
}

// Apply once, before either renderer selects its cells. The default preserves
// the caller's data. Owned packets have disjoint blocks from the cache encoder.
export function contextWallBatches(batches, buildings, ownedPacket) {
    const allocate = ownedPacket ? reservePrefix(ownedPacket, batches) : length => new Float32Array(length);
    const tones = new Map();
    for (const b of buildings) {
        if (b.c || b.rawTags?.['building:colour'] || b.rawTags?.['building:color']) continue;
        const tone = spotWallColour(b);
        if (tone) tones.set(b.id, tone);
    }
    return batches.map(batch => {
        if (!batch.key.startsWith('f-') || !batch.sourceRanges.some(r => tones.has(r.source))) return batch;
        const { attributes, sourceRanges, index } = batch;
        const count = attributes.position.array.length / 3;
        // The cache welds coincident vertices, including across OSM records.
        // Give the unchanged owners first claim, regardless of range order.
        const claimed = new Uint8Array(count);
        for (const r of sourceRanges) if (!tones.has(r.source)) {
            for (let i = r.start; i < r.start + r.count; i++) claimed[index[i]] = 1;
        }
        const byTone = new Map(), copies = [];
        let indices = index;
        for (const r of sourceRanges) {
            const tone = tones.get(r.source);
            if (!tone) continue;
            if (!byTone.has(tone)) byTone.set(tone, new Map());
            const vertices = byTone.get(tone);
            for (let i = r.start; i < r.start + r.count; i++) {
                const v = index[i];
                if (!vertices.has(v)) {
                    vertices.set(v, claimed[v] ? count + copies.length : v);
                    if (claimed[v]) copies.push(v);
                    claimed[v] = 1;
                }
                const target = vertices.get(v);
                if (target !== v) {
                    if (indices === index && (!ownedPacket || index instanceof Uint16Array))
                        indices = new Uint32Array(index);
                    indices[i] = target;
                }
            }
        }
        // Only a conflicting colour requires extra slots for position, UV
        // and normal. No triangles or source ranges are added or reordered.
        const out = { ...attributes };
        let spare;
        for (const [key, attr] of Object.entries(attributes)) {
            if (!copies.length && (ownedPacket || key !== 'color')) continue;
            const { array, itemSize } = attr;
            // The preceding three-component block can hold the shorter UVs
            // once its last split vertex has been copied.
            const length = array.length + copies.length * itemSize;
            const expanded = spare?.length >= length ? spare.subarray(0, length) : allocate(length);
            expanded.set(array);
            for (const [i, v] of copies.entries())
                expanded.set(array.subarray(v * itemSize, (v + 1) * itemSize), array.length + i * itemSize);
            out[key] = { ...attr, array: expanded };
            if (ownedPacket) spare = array;
        }
        for (const [tone, vertices] of byTone) {
            const linear = new Color(tone);
            for (const v of vertices.values()) linear.toArray(out.color.array, v * 3);
        }
        return { ...batch, attributes: out, index: indices };
    });
}
