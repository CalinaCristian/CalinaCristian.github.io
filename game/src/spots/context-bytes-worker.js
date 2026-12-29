import { assetBytes } from './context-bytes.js';

self.onmessage = async ({ data }) => {
    try {
        const packet = await assetBytes(data);
        self.postMessage(packet, [packet.bytes.buffer]);
    } catch {
        self.postMessage(null);
    }
};
