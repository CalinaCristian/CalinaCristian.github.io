// The original recording is already looped. Decode it once on first approach
// and share the AudioBuffer between performers and visits on the host context.
const RECORDING = new URL('../../assets/busker.mp3', import.meta.url);
const decoded = new WeakMap();
const RANGE = 30;

function recording(ctx) {
    let request = decoded.get(ctx);
    if (!request) {
        request = fetch(RECORDING).then(response => {
            if (!response.ok) throw new Error(`busker.mp3 HTTP ${response.status}`);
            return response.arrayBuffer();
        }).then(bytes => ctx.decodeAudioData(bytes)).catch(error => {
            decoded.delete(ctx); // allow a retry on a later visit
            console.info('[spots] busker unavailable', error.message);
            return null;
        });
        decoded.set(ctx, request);
    }
    return request;
}

function stop(player) {
    if (!player.src) return;
    const { src, pan, gain } = player;
    player.offset = (src.context.currentTime - player.start) % src.buffer.duration;
    src.stop(); src.disconnect(); pan?.disconnect(); gain.disconnect();
    player.src = player.pan = player.gain = null;
}

// Use the settled performers from Crowd, including their floor elevation and
// any scene-driven movement. Never use approximate POIs for sound sources.
export function buskerAudio(crowd) {
    const players = (crowd?.peds || [])
        .filter(p => p.persona === 'busker' || p.look?.prop === 'guitar' || p.act === 'perform')
        .map((ped, i) => ({ ped, offset: i * 7.5 }));
    if (!players.length) return null;
    let buffer = null, requested = false, disposed = false;
    const pause = () => { for (const p of players) stop(p); };
    return {
        pause,
        dispose() { disposed = true; pause(); buffer = null; },
        update(ctx, output, camera) {
            if (disposed) return;
            if (!camera || crowd.group?.visible === false) { pause(); return; }
            // World matrix column 0 is listener right, including yaw of any
            // parent rig. The last column is the camera, not the walker's feet.
            camera.updateWorldMatrix(true, false);
            const m = camera.matrixWorld.elements, now = ctx.currentTime;
            for (const p of players) {
                const a = p.ped;
                const x = a.x - m[12], y = (a.y ?? 0) + 1 - m[13], z = a.z - m[14];
                const d = Math.hypot(x, y, z);
                if (a.hidden || d >= RANGE) { stop(p); continue; }
                if (!buffer) {
                    if (!requested) {
                        requested = true;
                        // Only the next active update can start a node. Resolving
                        // while paused, out of range or after exit stays silent.
                        recording(ctx).then(b => { if (!disposed) buffer = b; });
                    }
                    continue;
                }
                if (!p.src) {
                    p.src = ctx.createBufferSource(); p.src.buffer = buffer; p.src.loop = true;
                    p.gain = ctx.createGain(); p.gain.gain.value = 0; p.gain.connect(output);
                    p.pan = ctx.createStereoPanner?.();
                    if (p.pan) { p.src.connect(p.pan); p.pan.connect(p.gain); }
                    else p.src.connect(p.gain);
                    const offset = p.offset % buffer.duration;
                    p.start = now - offset;
                    p.src.start(now, offset);
                    p.level = p.side = -2;
                }
                const level = 1.25 * (1 - d / RANGE) ** 2 / (1 + 0.07 * d);
                const side = 0.88 * (x * m[0] + y * m[1] + z * m[2]) / Math.max(1.25, d);
                if (Math.abs(level - p.level) > 0.001) { p.gain.gain.setTargetAtTime(level, now, 0.055); p.level = level; }
                if (p.pan && Math.abs(side - p.side) > 0.003) { p.pan.pan.setTargetAtTime(side, now, 0.045); p.side = side; }
            }
        },
    };
}
