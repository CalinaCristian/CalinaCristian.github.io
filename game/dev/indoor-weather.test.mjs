import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, PerspectiveCamera, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { Rain, Snow, MAX_SHELTERS } from '../src/weather.js';
import { loadSpot } from '../src/spots/index.js';
import { declareInterior, insideInterior } from '../src/spots/precip-shelter.js';
import { NEEDLE } from '../src/spots/space-needle-frame.js';
import { localAssets } from './spot-test-assets.mjs';

test('weather follows the walking rig into a long room above street level when the uniform list fills', () => {
    const camera = new PerspectiveCamera(), rig = new Group();
    rig.position.set(80, 50, 1);
    rig.add(camera);
    camera.position.y = 1.65;
    const rain = new Rain({count:4}), snow = new Snow({count:4});
    const callbacks = [], ctx = {extras:{}, onUpdate(fn){callbacks.push(fn);}};
    try {
        for (let i = 0; i < MAX_SHELTERS; ++i) {
            declareInterior(ctx, {box:{x0:78, x1:82, z0:0, z1:3}, y0:i * 4, y1:i * 4 + 3});
        }
        const hall = declareInterior(ctx, {box:{x0:79, x1:110, z0:0, z1:3}, y0:50, y1:53});
        const turret = declareInterior(ctx, {circle:{x:76,z:1,r:2,topR:3},y0:50,y1:54});
        assert.ok(!insideInterior([turret],78.5,51,1));
        assert.ok(insideInterior([turret],78.5,53,1));
        assert.equal(callbacks.length,1);
        callbacks[0](.016, {camera,r3d:{rain,snow}});
        for (const fx of [rain,snow]) {
            const {uShN,uShA,uShB} = fx.uniforms;
            assert.equal(uShN.value,MAX_SHELTERS);
            assert.equal(uShA.value[0].x,hall.cx);
            assert.deepEqual(uShA.value[1].toArray(),[76,1,-2,3]);
            assert.deepEqual(uShB.value[1].toArray().slice(0,2),[50,54]);
        }
    } finally { rain.dispose(); snow.dispose(); }
});

test('Seattle shelter follows each glazed rim and the Glasshouse has a flush dry floor across its full width', async t => {
    localAssets(t);
    const visit = await loadSpot('space-needle');
    try {
        const {ctx} = visit, {interiors,deckY} = ctx.extras;
        const loupe = interiors.find(v => v.name === 'needle-loupe');
        const level = deckY - NEEDLE.deckY + NEEDLE.loupeY;
        const under = (r,theta,y) => insideInterior(interiors, loupe.cx+r*Math.cos(theta),y,loupe.cz+r*Math.sin(theta));
        for (let i=0; i<24; i++) {
            const a = i*Math.PI/12;
            assert.ok(under(NEEDLE.turnR1,a,level+1.6));
            assert.ok(!under(NEEDLE.loupeTopR+.1,a,level+1.6));
            assert.ok(under(NEEDLE.deckInR-.1,a,deckY+1.6));
            assert.ok(!under(NEEDLE.deckInR+.1,a,deckY+1.6));
            assert.ok(!under(NEEDLE.turnR0,a,level-1));
        }
        const s = interiors.find(v=>v.name==='chihuly-glasshouse');
        const frame = visit.scene.getObjectByName('glasshouse-frame');
        frame.updateMatrixWorld(true);
        for (const a of [-.91,-.63,.04,.37,.87]) for (const b of [-.96,-.88,0,.88,.96]) {
            const x = s.cx+a*s.hx*s.ux-b*s.hz*s.uz, z = s.cz+a*s.hx*s.uz+b*s.hz*s.ux;
            const y = ctx.ground.terrainHeightAt(x,z);
            const ray = new Raycaster(new Vector3(x,y+.2,z),new Vector3(0,-1,0),0,.4);
            const floor = ray.intersectObject(frame)[0];
            assert.ok(Math.abs(floor.point.y-y)<.0001);
            assert.ok(insideInterior(interiors,x,y+1.65,z));
            assert.equal(ray.intersectObject(ctx.extras.terrain.inner).length,0);
        }
    } finally { visit.dispose(); }
});
