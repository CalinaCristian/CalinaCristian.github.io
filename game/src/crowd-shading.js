// The two shared crowd meshes keep their contact shadows and cloth folds in the rest pose.
// The instance still supplies every outfit colour, so the same shading works with any wardrobe.
import * as THREE from '../vendor/three.module.min.js';

// Part ids (aPart) also select colour and visibility in the crowd shader.
export const P = { SKIN: 0, TOP: 1, BOTTOM: 2, SHOES: 3, HAIR: 4, COAT: 5, HAT: 6, UMBRELLA: 7, BAG: 8, HELMET: 10, POLE: 11, SLEEVE: 12, SKIRT: 13, PHONE: 14, CAMERA: 15, FLAGPOLE: 16, FLAGCLOTH: 17, GUITAR: 18, GUITARNECK: 19, SCREEN: 20, SCARF: 23, PAINT: 24, ARM: 27, LEG: 28, THIGH: 29, PELVIS: 30, SCARFEND: 31, LONGHAIR: 32, TIEDHAIR: 33, THUMB: 34, BLADE: 35, STRING: 36, FRET: 37, SOUNDHOLE: 38, BINDING: 39 };

const smooth = THREE.MathUtils.smoothstep;
// The byte value 220 means neutral. Reserve the top of the range for highlights.
export const NEUTRAL = 220;
const tone = k => Math.round(THREE.MathUtils.clamp(k * NEUTRAL, 0, 255));
const band = (v, centre, width) => 1 - smooth(Math.abs(v - centre), 0, width);

export function crowdTints({ pos, nor, part, limb }) {
    const rgb = new Uint8Array(pos.length);
    for (let i = 0; i < part.length; i++) {
        const j = i * 3, p = part[i], l = limb[i];
        const x = Math.abs(pos[j]), y = pos[j + 1], z = pos[j + 2];
        const inward = x < 0.03 ? 0 : Math.max(0, -nor[j] * Math.sign(pos[j]));
        const down = Math.max(0, -nor[j + 1]);
        const arm = p === P.SLEEVE || p === P.ARM || p === P.THUMB || (p === P.SKIN && l);
        const held = (l === 5 || l === 6) && !arm;
        let k = (0.86 + 0.18 * smooth(y, 0, 1.6)) * (1 - inward * (arm ? 0.32 : held ? 0 : 0.08));
        if (!l && p !== P.BOTTOM && p !== P.PELVIS) k *= 1 - 0.3 * down;
        let warmth = 0;
        if (p === P.SKIN && !l) {
            // Neck under the jaw, eye sockets, a little warmth at the cheekbones and the ears.
            k *= 0.62 + 0.38 * smooth(y, 1.49, 1.57);
            if (z < -0.055) {
                k *= 1 - 0.17 * band(y, 1.65, 0.038) * band(x, 0.034, 0.036);
                warmth = 0.44 * band(y, 1.612, 0.04) * band(x, 0.041, 0.038);
            } else if (x > 0.07) warmth = 0.65;
        } else if (p === P.TOP) {
            // A tucked hem, cloth under the arms and a neck opening following the shoulder rings.
            k *= 1 - 0.22 * band(y, 1, 0.095) - 0.26 * smooth(x, 0.109, 0.173) * band(y, 1.3, 0.19);
            k *= 1 - 0.38 * smooth(y, 1.429, 1.486) * (1 - smooth(x, 0.056, 0.12));
        } else if (p === P.PELVIS || p === P.THIGH) {
            k *= 1 - 0.25 * band(y, 0.88, 0.14) - 0.18 * band(y, 0.995, 0.05);
        } else if (p === P.SLEEVE || p === P.ARM) {
            k *= 1 - 0.17 * band(y, 1.277, 0.038) - 0.18 * band(y, 1.13, 0.058) * smooth(-z, 0, 0.035);
        } else if (p === P.LEG) {
            k *= 1 - 0.22 * band(y, 0.5, 0.063) * smooth(z, 0, 0.05) - 0.21 * band(y, 0.068, 0.065);
        } else if (p === P.HAIR || p === P.TIEDHAIR || p === P.LONGHAIR) {
            k *= 0.68 + 0.4 * smooth(y, 1.55, 1.73);
        } else if (p === P.SHOES) {
            k *= 0.46 + 0.66 * smooth(y, 0.006, 0.03); // sole
        } else if (p === P.BAG || p === P.HAT || p === P.SCARF) {
            k *= 0.66 + 0.4 * smooth(y, ...(p === P.BAG ? [1.055, 1.29] : p === P.HAT ? [1.68, 1.732] : [1.46, 1.5]));
        } else if (p === P.SCREEN) k = 1;
        rgb[j] = tone(k * (1 + warmth * 0.07));
        rgb[j + 1] = tone(k * (1 - warmth * 0.115));
        rgb[j + 2] = tone(k * (1 - warmth * 0.09));
    }
    return new THREE.Uint8BufferAttribute(rgb, 3);
}
