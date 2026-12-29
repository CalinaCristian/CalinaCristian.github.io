import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { buildLandmark, LANDMARKS, landmarkSurfaceMaterials } from '../src/landmarks.js';
import { pts } from '../src/landmarks/kit.js';
import { P2 } from '../src/landmarks/footprints.js';
import { nearestFacade } from '../src/landmarks/parts.js';
import { patchSurface } from '../src/render-shaders.js';
import { collideBuildings } from '../src/world-collide.js';

const { mesh, collision } = buildLandmark(LANDMARKS.find(l => l.id === 'rosetti'));
mesh.updateMatrixWorld(true);
const part = name => mesh.children.find(o => o.material.name === name);
const { courts } = mesh.userData.basketballCourt;
const floor = part('rosetti-courts');
const down = (x,y,z,far) => new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(0,-1,0),0,far);

test('Rosetti courts, adjacent football pitch and former diagonal gap share one playing surface', () => {
    assert.equal(courts.length,2);
    const height = courts[0].center[1];
    for (const court of courts) assert.equal(court.center[1],height);
    for (const [x,z] of [[20.8,-112], [20.3,-110], [19.2,-92], [36,-105], ...courts.map(c=>[c.center[0],c.center[2]])]) {
        const hits = down(x,1.5,z,1.6).intersectObject(mesh);
        assert.equal(hits.length,1);
        assert.ok(hits[0].object === floor);
        assert.ok(Math.abs(hits[0].point.y-height)<1e-5);
    }
});

test('Rosetti line paint and mipmapped aggregate are compatible with the shared weather shader', () => {
    const m = floor.material;
    assert.ok(landmarkSurfaceMaterials().includes(m));
    patchSurface(m,{});
    const sh = { ...THREE.ShaderLib.lambert, uniforms:{} };
    m.onBeforeCompile(sh);
    assert.ok(sh.uniforms.uCourtGrain.value.generateMipmaps);
    assert.match(sh.vertexShader,/vCourt = position.xz/);
    assert.match(sh.fragmentShader,/sportsPaint/);
    assert.match(sh.fragmentShader,/uSnow/);
    assert.ok(sh.fragmentShader.indexOf('diffuseColor.rgb *= mix(ground') < sh.fragmentShader.indexOf('diffuseColor.rgb *= uSeasonTint'));
});

test('All four physical rims coincide with visible rings and unobstructed woven nets', () => {
    for (const court of courts) {
        assert.equal(court.hoops.length,2);
        for (const { rim:[x,y,z], normal:[nx,nz], radius,wire,board,thickness } of court.hoops) {
            const center = down(x,y+.1,z,.6).intersectObject(mesh);
            assert.equal(center.length,0);
            const rim = down(x+nx*radius,y+.1,z+nz*radius,.2).intersectObject(mesh)[0];
            assert.ok(rim && Math.abs(rim.point.y-y-wire)<.004);
            const face = new THREE.Raycaster(new THREE.Vector3(x,y+.24,z),new THREE.Vector3(-nx,0,-nz),0,.5).intersectObject(mesh)[0];
            assert.ok(face && Math.abs(face.distance - (Math.hypot(x-board[0],z-board[2])-thickness/2)) < .001);
            // A solid tapered cylinder blocks every lateral ray. Individual strands
            // should catch some rays and leave the majority unobstructed.
            let caught = 0;
            for (let i=0; i<43; i++) {
                const a = i*2*Math.PI/43, dir = new THREE.Vector3(Math.cos(a),0,Math.sin(a));
                if (new THREE.Raycaster(new THREE.Vector3(x,y-.16,z),dir,0,.22).intersectObject(mesh).length) caught++;
            }
            assert.ok(caught>0 && caught<22);
        }
    }
});

test('Rosetti sports hall has recessed glass, a real corridor and solid frames', () => {
    const {x,z,nx,nz} = nearestFacade(P2.rosettiHall.map(pts)[0],40,-60);
    const cast = u => new THREE.Raycaster(new THREE.Vector3(x+nx*7+nz*u,1.6,z+nz*7-nx*u),
        new THREE.Vector3(-nx,0,-nz),0,7).intersectObject(mesh);
    const glass = part('rosetti-entrance-glass');
    assert.ok(glass.material.transparent && !glass.material.depthWrite);
    for (const u of [.78,-3.94,-5.58]) {
        const hits = cast(u);
        assert.ok(hits[0].object === glass);
        assert.ok(Math.abs(hits[0].distance-2.42)<.001);
        assert.ok(hits[1].distance>6 && !hits[1].object.material.transparent);
    }
    assert.ok(cast(-3.5)[0].distance<2.42);
    const blocks = (depth,y) => collideBuildings(collision,x+nx*depth,z+nz*depth,.3,y);
    assert.ok(blocks(4.95,.1));
    assert.equal(blocks(5.2,.1),null);
    assert.equal(blocks(2.4,5),null);
});
