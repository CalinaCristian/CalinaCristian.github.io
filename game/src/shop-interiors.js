// Room coordinates are actual metres behind the storefront. To keep existing
// solid OSM walls, compress only the depth-buffer interval of the room into
// the reveal. X, Y and W are unchanged: perspective, silhouettes, occlusions
// and the view between individual objects are all from the original triangles.
import * as THREE from '../vendor/three.module.min.js';
import { addPreRenderHook } from './vehicles.js';
import { shopGeometry, BAY_W, BAY_H, LAYOUTS, KOMO_KIOSK, KOMO_SEATS, KOMO_PICKUP, GRILL, DESSERT_CASE, SHAWARMA, GROCERY, PRODUCE, REFORMER, TOWER, SHOWROOM, SALES_DESK } from './shop-furniture.js';

const CELL = 48, STRIDE = 10;
const RINGS = 3, RANGE = CELL * RINGS;
export function roomMaterial() {
    const m = new THREE.MeshBasicMaterial({ vertexColors:true });
    m.name = 'shop-fixtures';
    m.onBeforeCompile = shader => {
        shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
            varying vec3 vOpening;
            varying float vGrazing;
            attribute float furnishing, framed;`).replace('#include <begin_vertex>', `#include <begin_vertex>
            // Offset the counter and its stock together. Vary lighting,
            // frame spacing and the furniture layout from bay to bay.
            vec2 h = fract(instanceMatrix[3].xz*vec2(.371,.657));
            float seed = fract(17.*h.x + 9.*h.y);
            if (furnishing == 1.) {
                if(seed > .51) transformed.x += .68;
                transformed.z -= .45*h.x;
            } else if(furnishing == 2.) {
                if(seed > .51) transformed.x -= 2.45;
                transformed.y *= .70 + .32*h.y;
            } else if(furnishing == 3.) {
                transformed.x += .65 * (h.x-.5);
            } else if(furnishing == 4.) {
                transformed.y = 2.4 - (2.4 - transformed.y) * (.63 + .53*h.y);
            } else if(furnishing == 5.) {
                transformed.z -= (transformed.x>0. ? h.x:h.y) * .26;
            }
            // The authored market fronts already carry their own timber framing.
            if (framed > .5 && (furnishing == 3. || furnishing == 6.)) transformed = vec3(0.);
            vColor.rgb *= mix(vec3(.68,.57,.49),vec3(.91,.97,1.12),h.y);
            vColor.rgb *= .82 + .42 * seed;`).replace('#include <project_vertex>', `#include <project_vertex>
            mat4 bay = modelViewMatrix * instanceMatrix;
            vec3 eye = -(bay[3].xyz * mat3(bay)) / vec3(dot(bay[0].xyz,bay[0].xyz),dot(bay[1].xyz,bay[1].xyz),1.);
            // Homogeneous coordinates of the ray at the glass. Clip at the
            // jambs even looking nearly edge-on or past an adjoining shop.
            float gap = eye.z - transformed.z;
            vOpening = vec3((transformed.xy * eye.z - eye.xy * transformed.z) / vec2(${BAY_W},${BAY_H}), gap);
            vGrazing = 1. - clamp(gap / length(mvPosition.xyz),0.,1.);
            // Perspective depth is A+B/w. Shift B toward the value at the
            // window, keeping a strictly increasing depth behind it. B has
            // opposite signs in standard and reversed depth projections.
            float reveal = framed > .5 ? .028 : mix(.045,.105,smoothstep(4.,22.,length(bay[3].xyz)));
            float compress = 1. - (reveal-.006)/2.32;
            gl_Position.z -= projectionMatrix[3].z * compress * (transformed.z-reveal) / max(.03, eye.z-reveal);`);
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
            varying vec3 vOpening;
            varying float vGrazing;`).replace('#include <color_fragment>', `#include <color_fragment>
            vec2 pane = vOpening.xy / vOpening.z + vec2(.5,0.);
            vec2 border = min(pane, 1.-pane);
            if (min(border.x,border.y) < 0.) discard;
            float rim = smoothstep(.0,.08,min(border.x,border.y));
            diffuseColor.rgb *= .64 + .36*rim;
            diffuseColor.rgb += vec3(.047,.067,.079) * (.08 + vGrazing*vGrazing) * (.34+pane.y);`);
    };
    return m;
}

const scenes = new WeakMap();
// Shared scene hook runs after camera matrices settle, ahead of projection
// and uploads for the main view, mirrors, drone and photo mode.
addPreRenderHook((renderer, scene, camera) => {
    const groups = scenes.get(scene);
    if (!groups || !camera.isPerspectiveCamera) return;
    for (const group of groups) group.updateView(camera);
});

// Rotate layouts within a trade in wall order, before culling, so a whole
// block doesn't repeat the same table and a moving camera can't reshuffle it.
const plans = {
    6:[6,12,13], 9:[9,15,14,16], 11:[11,17],
    [KOMO_KIOSK]:[KOMO_SEATS,KOMO_KIOSK,KOMO_SEATS,KOMO_PICKUP,KOMO_KIOSK,KOMO_SEATS,KOMO_PICKUP],
    [GRILL]:[GRILL,13], [DESSERT_CASE]:[DESSERT_CASE,0],
    [GROCERY]:[GROCERY,PRODUCE], [PRODUCE]:[PRODUCE],
    [REFORMER]:[REFORMER,TOWER],
    [SHOWROOM]:[SHOWROOM,SALES_DESK],
};

// A way and a relation can describe the same frontage. Native walls are
// rounded to decimetres, whereas the surrounding city is reprojected from
// another origin. Compare clear openings in their wall plane, not exact
// coordinates or building IDs. Keep the first (authored, then native) bay.
// No change to the source walls, glass, doors or collision geometry.
export function uniqueShopBays(bays) {
    if (bays.length < 2) return bays;
    let cell = 4;
    for (const b of bays) if (b.width > cell && Number.isFinite(b.width)) cell = b.width;
    const heads = new Map(), next = new Int32Array(bays.length);
    const duplicates = new Set(), offsets = new Map();
    outer: for (let i=0; i<bays.length; ++i) {
        const b = bays[i], bx = Math.floor(b.x/cell), bz = Math.floor(b.z/cell);
        if (!(b.width > 0 && b.height > 0 && Number.isFinite(b.x+b.y+b.z+b.yaw+b.width+b.height))) continue;
        const key = bx*65536+bz;
        for (let dx=-1; dx<=1; ++dx) for (let dz=-1; dz<=1; ++dz) {
            for (let j=heads.get(key+dx*65536+dz); j; j=next[j-1]) {
                const a = bays[j-1], x = b.x-a.x, z = b.z-a.z;
                const reach = Math.max(a.width,b.width)*.5;
                if (x*x+z*z > reach*reach+.02 || Math.abs(b.y-a.y) > .35) continue;
                const alignment = Math.cos(b.yaw-a.yaw);
                if (alignment < .985) continue;
                const sn = Math.sin(a.yaw), cs = Math.cos(a.yaw);
                const normal = sn*x+cs*z;
                if (Math.abs(normal) > .12) continue;
                const overlap = (a.width+b.width*alignment)*.5-Math.abs(cs*x-sn*z);
                if (overlap < .75*Math.min(a.width,b.width)) continue;
                // The outermost jamb of the second wall can still hide
                // furniture on the retained side of a rounded corner. Seat
                // the display in front of both planes over its entire span.
                const edge = normal + Math.abs(Math.sin(b.yaw-a.yaw))*b.width*.5;
                if (edge > (offsets.get(j-1) || 0)) offsets.set(j-1, edge);
                duplicates.add(i);
                continue outer;
            }
        }
        next[i] = heads.get(key) || 0;
        heads.set(key,i+1);
    }
    if (!duplicates.size) return bays;
    const kept = [];
    for (let i=0; i<bays.length; ++i) {
        if (duplicates.has(i)) continue;
        const b = bays[i], shift = offsets.get(i);
        kept.push(shift ? { ...b, x:b.x+Math.sin(b.yaw)*shift, z:b.z+Math.cos(b.yaw)*shift } : b);
    }
    return kept;
}

// One reusable mesh per layout. Cells index placements only, never furniture.
// World and tourist callers provide the centre of the clear opening at sill
// height, yaw pointing out of the building and the opening size in metres.
export function addShopInteriors(parent, bays, uClosed = { value: 0 }) {
    if (!bays?.length) return null;
    bays = uniqueShopBays(bays);
    const rooms = new THREE.Group(), cells = new Map();
    const counts = new Uint32Array(LAYOUTS), maxCell = new Uint32Array(LAYOUTS);
    const ordinals = new Uint32Array(LAYOUTS);
    const cellKey = b => Math.floor(b.x/CELL)*65536 + Math.floor(b.z/CELL);
    const valid = b => b.width>0 && b.height>0 && Number.isFinite(b.x+b.y+b.z+b.yaw+b.width+b.height);
    rooms.name = 'shop-interiors';
    rooms.userData.always = true;
    rooms.userData.bays = 0;
    // Seattle's context spans over 100k windows. Allocate tightly packed
    // placements and a bounded instance buffer for each viewing distance.
    for (const b of bays) if (valid(b)) {
        const key = cellKey(b);
        if (!cells.has(key)) cells.set(key,{ length:0, counts:new Uint32Array(LAYOUTS) });
        cells.get(key).length += STRIDE;
    }
    for (const cell of cells.values()) {
        cell.data = new Float32Array(cell.length);
        cell.length = 0;
    }
    for(const b of bays) {
        if (!valid(b)) continue;
        const {x,y,z,width,height,yaw,closedAt=1} = b;
        const trade = Object.hasOwn(plans,b.slot) || b.slot === SHAWARMA || (b.slot >= 0 && b.slot <= 11 && Number.isInteger(b.slot)) ? b.slot : 9;
        const options = b.fixedLayout ? null : plans[trade];
        // Keep the normal rotation in step for all later buildings when
        // an exact OSM premises has its own room order.
        // A narrow entrance panel must not consume the next car display.
        const fallback = trade===SHOWROOM && width<2.65 ? SALES_DESK :
            options ? options[ordinals[trade]++ % options.length] : trade;
        const slot = b.mappedLayout ?? fallback;
        const s = Math.sin(yaw), c = Math.cos(yaw);
        const cell = cells.get(cellKey(b));
        cell.data.set([x,y,z,s,c,width,height,closedAt,slot,b.framed ? 1 : 0],cell.length);
        cell.length += STRIDE;
        counts[slot]++;
        maxCell[slot] = Math.max(maxCell[slot],++cell.counts[slot]);
        rooms.userData.bays++;
    }
    const material = roomMaterial(), models = [];
    for (const [slot, total] of counts.entries()) {
        if (!total) continue;
        for (const distant of [false,true]) {
            const cellsPerSide = distant ? RINGS*2+1 : 3;
            const count = Math.min(total,cellsPerSide*cellsPerSide*maxCell[slot]);
            const mesh = new THREE.InstancedMesh(shopGeometry(slot,distant),material,count);
            const frame = new THREE.InstancedBufferAttribute(new Uint8Array(count),1);
            mesh.geometry.setAttribute('framed',frame.setUsage(THREE.DynamicDrawUsage));
            mesh.name = 'shop-display-' + slot + (distant ? '-far' : '');
            mesh.frustumCulled = false;
            mesh.userData.skipNormalPrepass = true;
            mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            mesh.count = 0;
            mesh.raycast = () => {}; // the source building remains the interaction surface
            models[slot + (distant ? LAYOUTS : 0)] = mesh;
            rooms.add(mesh);
        }
    }
    const view = new THREE.Matrix4(), frustum = new THREE.Frustum(), eye = new THREE.Vector3();
    const sphere = new THREE.Sphere(), instance = new THREE.Matrix4();
    rooms.updateView = camera => {
        view.multiplyMatrices(camera.matrixWorldInverse,rooms.matrixWorld);
        eye.setFromMatrixPosition(instance.copy(view).invert());
        frustum.setFromProjectionMatrix(view.premultiply(camera.projectionMatrix),camera.coordinateSystem,camera.reversedDepth);
        for(const m of rooms.children) m.count = 0;
        const cx = Math.floor(eye.x/CELL), cz = Math.floor(eye.z/CELL);
        // The near instance buffer covers three cells per side. A smaller
        // camera can switch early while keeping the same total visibility.
        const detailRange = Math.min(CELL, camera.userData?.shopDetailRange ?? CELL);
        for(let i=cx-RINGS;i<=cx+RINGS;i++) for(let j=cz-RINGS;j<=cz+RINGS;j++) {
            const nearby = cells.get(i*65536+j)?.data;
            if (!nearby) continue;
            for(let k=0;k<nearby.length;k+=STRIDE) {
                const x=nearby[k], y=nearby[k+1], z=nearby[k+2], s=nearby[k+3], c=nearby[k+4];
                const width=nearby[k+5], height=nearby[k+6];
                const dx = eye.x-x, dz = eye.z-z, dy = eye.y-y-height*.5;
                const d2 = dx*dx + dy*dy + dz*dz;
                if (d2 > RANGE*RANGE || dx*s + dz*c < .06 || nearby[k+7] < uClosed.value) continue;
                sphere.center.set(x,y+height*.5,z);
                sphere.radius = .5*Math.hypot(width,height);
                if(!frustum.intersectsSphere(sphere)) continue;
                const m = models[nearby[k+8] + (d2 > detailRange*detailRange ? LAYOUTS : 0)], w = width/BAY_W, h = height/BAY_H;
                instance.set(c*w,0,s,x, 0,h,0,y, -s*w,0,c,z, 0,0,0,1);
                m.geometry.attributes.framed.setX(m.count,nearby[k+9]);
                m.setMatrixAt(m.count++, instance);
            }
        }
        for (const m of rooms.children) {
            m.visible = m.count > 0;
            if (!m.visible) continue;
            const frame = m.geometry.attributes.framed;
            frame.clearUpdateRanges();
            frame.addUpdateRange(0,m.count);
            frame.needsUpdate = true;
            m.instanceMatrix.clearUpdateRanges();
            m.instanceMatrix.addUpdateRange(0,m.count*16);
            m.instanceMatrix.needsUpdate = true;
        }
    };
    // Builders can create groups before they are parented to a scene.
    let scene, list;
    rooms.updateMatrixWorld = function(force) {
        THREE.Group.prototype.updateMatrixWorld.call(this,force);
        let root = this;
        while(root.parent) root = root.parent;
        if(root === scene) return;
        list?.delete(this);
        scene = root;
        if(scene.isScene) {
            list = scenes.get(scene);
            if (!list) scenes.set(scene,list = new Set());
            list.add(this);
        }
    };
    rooms.addEventListener('removed', () => { list?.delete(rooms); scene = null; });
    parent.add(rooms);
    return rooms;
}
