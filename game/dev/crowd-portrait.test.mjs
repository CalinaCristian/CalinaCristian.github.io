import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { CROWD_FLAGS as F, dressFor, makeCrowd, crowdMaterial } from '../src/crowd.js';

test('winter beanies and short hair leave the cast and wardrobe selection consistent', () => {
    let seed = 9546;
    function random() {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    }
    let shortHairSkirt = 0, longHairMan = 0;
    for (const city of ['bucharest', 'seattle']) for (const season of ['winter', 'summer', 'spring', 'autumn']) {
        for (let i=0; i<2000; ++i) {
            const { flags } = dressFor(city, season, 'rain', random);
            if (flags & F.skirt) {
                assert.ok(flags & F.female);
                if (!(flags & (F.longHair | F.tiedHair)) && flags & F.hat) ++shortHairSkirt;
            }
            if (!(flags & F.female) && flags & F.longHair) ++longHairMan;
            assert.equal(Math.fround(flags),flags);
        }
    }
    assert.ok(shortHairSkirt > 0 && longHairMan > 0);
});

test('the portrait flag survives prop, weather, pose, child scaling and LOD changes', () => {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60,1,.1,200);
    const crowd = makeCrowd({ max:1, city:'bucharest' });
    scene.add(crowd.object);
    const outfit = dressFor('bucharest','winter');
    outfit.flags = F.female | F.hat | F.coat | F.skirt | F.tights;
    crowd.dress(0,outfit);
    crowd.count = 1;
    crowd.setWeather('snow');
    for (const [d,scale] of [[4,1],[4,.72],[62,1]]) {
        crowd.set(0,{x:0,y:0,z:0,scale,prop:'phone',pose:'walk',indoor:true});
        cam.position.set(0,1,d);
        cam.updateMatrixWorld(true);
        scene.updateMatrixWorld(true);
        scene.onBeforeRender(null,scene,cam);
        const mesh = crowd.object.getObjectByName(d>45?'crowd-far':'crowd-near');
        assert.equal(mesh.count,1);
        const flags = mesh.geometry.attributes.aAnim.getZ(0);
        assert.ok(flags & F.female);
        assert.ok(flags & F.skirt);
        assert.ok(flags & F.phone);
    }
    crowd.dispose();
    const shader = { uniforms:{}, vertexShader:THREE.ShaderLib.standard.vertexShader, fragmentShader:THREE.ShaderLib.standard.fragmentShader };
    crowdMaterial('bucharest').onBeforeCompile(shader);
    assert.ok(shader.vertexShader.includes('flagOn(fl, '+F.female+'.0) > 0.5) vCrId = -max'));
});
