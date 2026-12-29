// Soft contact under nearby walkers. The opaque surface, including any snow,
// is already lit. One depth-tested, transparent draw shades it under the shoes.
import * as THREE from '../../vendor/three.module.min.js';

const NEAR = 16, FAR = 24, ROW = 3, VERTS = ROW * ROW, INDICES = 24;

export function crowdContacts(max, ground) {
    const geo = new THREE.BufferGeometry(), cameraPos = new THREE.Vector3();
    const attr = (name, n) => {
        const a = new THREE.BufferAttribute(new Float32Array(max * VERTS * n), n).setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute(name, a);
        return a;
    };
    const positions = attr('position', 3), local = attr('aContact', 3), feet = attr('aFeet', 4);
    const idx = [];
    for (let i = 0; i < max; i++) for (const corner of [0, 1, 3, 4]) {
        const a = i * VERTS + corner;
        idx.push(a, a + ROW, a + 1, a + 1, a + ROW, a + ROW + 1);
    }
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, contactMaterial());
    mesh.name = 'crowd:contacts';
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.userData.skipNormalPrepass = true;
    mesh.userData.noFloor = true;
    // Two joint approximation of crowd.js legJoints, in metres along the
    // forward axis. Dim the lifted shoe as it swings through the stride.
    const step = new Float32Array(4);
    function shoe(i, phase, amp) {
        const swing = .36 * Math.sin(phase) * amp, fold = Math.max(0, Math.cos(phase + .45));
        const hip = .04 * amp + swing, shin = hip - amp * (.07 + .85 * fold * Math.sqrt(fold));
        const lift = .9 - .4 * Math.cos(hip) - .5 * Math.cos(shin) + .06 * Math.sin(shin) - .42 * swing * swing;
        step[i] = Math.max(-.44, .4 * Math.sin(hip) + .5 * Math.sin(shin) + .06 * Math.cos(shin));
        step[i + 1] = Math.max(.16, Math.min(1, 1 - 8 * lift));
    }
    let n = 0, enabled = false;
    function begin(camera) {
        n = 0;
        enabled = !!(camera?.getWorldPosition && ground.renderedHeightAt);
        if (enabled) camera.getWorldPosition(cameraPos);
    }
    function add(p, amp) {
        if (!enabled || p.hidden || p.seated || p.groundSit || p.blanket || p.act === 'sit' || p.skate || p.ride?.k > 0) return;
        const { x, y, z, yaw } = p;
        const d2 = (x - cameraPos.x) ** 2 + (y - cameraPos.y) ** 2 + (z - cameraPos.z) ** 2;
        if (d2 >= FAR * FAR || y >= cameraPos.y) return;
        // Only the actual terrain receives a contact. This rejects decks,
        // boats, raised pavements, step poses and rooms below street level.
        const h = ground.renderedHeightAt(x, z);
        if (!Number.isFinite(h) || Math.abs(h - y) > .018) return;
        const base = n * VERTS, s = p.look.scale, c = Math.cos(yaw), f = Math.sin(yaw);
        for (let j = 0; j < VERTS; j++) {
            const u = (j % ROW - 1) * .48, v = (Math.floor(j / ROW) - 1) * .72;
            const X = x + s * (c * u + f * v), Z = z + s * (c * v - f * u);
            const Y = j === 4 ? h : ground.renderedHeightAt(X, Z);
            if (!Number.isFinite(Y) || Math.abs(Y - h) > .13) return;
            const water = ground.waterHeightAt?.(X, Z);
            if (Number.isFinite(water) && Y < water + .06) return;
            positions.setXYZ(base + j, X, Y + .004, Z);
            local.setXY(base + j, u, v);
        }
        // Fade out over breaks in grade instead of bridging a curb or ledge.
        let warp = 0;
        for (let j = 0; j < 4; j++) warp = Math.max(warp, Math.abs(positions.getY(base + j) + positions.getY(base + 8 - j) - 2 * positions.getY(base + 4)));
        if (warp >= .025) return;
        const fade = (1 - THREE.MathUtils.smoothstep(d2, NEAR * NEAR, FAR * FAR)) * (1 - THREE.MathUtils.smoothstep(warp, .006, .025));
        if (amp > 0) { shoe(0, p.phase + Math.PI, amp); shoe(2, p.phase, amp); }
        else { step[0] = step[2] = .06; step[1] = step[3] = 1; }
        for (let j = base; j < base + VERTS; j++) {
            local.setZ(j, fade);
            feet.setXYZW(j, step[0], step[1], step[2], step[3]);
        }
        n++;
    }
    function end() {
        mesh.visible = n > 0;
        geo.setDrawRange(0, n * INDICES);
        if (n) for (const a of [positions, local, feet]) {
            a.clearUpdateRanges();
            a.addUpdateRange(0, n * VERTS * a.itemSize);
            a.needsUpdate = true;
        }
    }
    return { mesh, begin, add, end };
}

export function contactMaterial() {
    return new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetUnits: -1,
        vertexShader: `
            attribute vec3 aContact;
            attribute vec4 aFeet;
            varying vec3 vContact;
            varying vec4 vFeet;
            void main() {
                vContact = aContact;
                vFeet = aFeet;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
        fragmentShader: `
            varying vec3 vContact;
            varying vec4 vFeet;
            float lobe(vec2 d) {
                float k = max(0., 1. - dot(d, d));
                return k * k;
            }
            void main() {
                vec2 p = vContact.xy;
                float body = lobe(p * vec2(2.1, 1.8));
                float l = lobe((p - vec2(.09, vFeet.x)) * vec2(6., 3.7)) * vFeet.y;
                float r = lobe((p - vec2(-.09, vFeet.z)) * vec2(6., 3.7)) * vFeet.w;
                gl_FragColor = vec4(0., 0., 0., (.135 * body + .31 * (l + r)) * vContact.z);
            }`,
    });
}
