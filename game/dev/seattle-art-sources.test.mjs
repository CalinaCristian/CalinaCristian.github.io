// Seattle tourist-scene artworks built from their OSM tags (round 3, lane sea-spots): the literal numbers must hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { ILIAD, iliadPile, iliadSteel } from '../src/spots/scenes/seattle-center-heroes.js';
import { FOUNTAIN_RING_LL, FOUNTAIN } from '../src/spots/scenes/seattle-center-fountain.js';

test('Olympic Iliad (n3211770187): 41 tubes of 48-64 in, inside the 60 x 30 x 45 ft envelope', () => {
    const pile = iliadPile();
    assert.equal(pile.length, 41);
    const geo = iliadSteel(), {min, max} = geo.boundingBox;
    assert.ok(min.distanceTo(new THREE.Vector3(-ILIAD.W/2,0,-ILIAD.D/2)) < .0001);
    assert.ok(max.distanceTo(new THREE.Vector3(ILIAD.W/2,ILIAD.H,ILIAD.D/2)) < .0001);
    const attr = geo.attributes.position, steps = attr.count / pile.length / 8;
    let feet = 0;
    for (const [i,[x,y,z,yaw,tilt,len,d]] of pile.entries()) {
        assert.ok(d >= ILIAD.dMin - 1e-9 && d <= ILIAD.dMax + 1e-9);
        const centre = new THREE.Vector3(x,y,z);
        const axis = new THREE.Vector3(Math.cos(yaw)*Math.cos(tilt), Math.sin(tilt), -Math.sin(yaw)*Math.cos(tilt));
        const foot = Math.abs(y-Math.sin(tilt)*len/2)<.001;
        if (foot) feet++;
        // The rims are oblique. Test the emitted outside vertices and their
        // perpendicular distance to the axis, including the diagonal foot.
        for(let j=0;j<steps*2;j++) {
            const v=new THREE.Vector3().fromBufferAttribute(attr,8*steps*i+j);
            if(foot && j<steps) assert.ok(Math.abs(v.y)<1e-5);
            assert.ok(Math.abs(v.sub(centre).cross(axis).length()-d/2)<1e-5);
        }
    }
    assert.equal(feet,5);
});

test('International Fountain (w35352476): the rim is the closed OSM ring, 56-57 m across', () => {
    const k = Math.cos(47.6225 * Math.PI / 180) * 111320, lat = FOUNTAIN_RING_LL.map((p) => p[0]), lon = FOUNTAIN_RING_LL.map((p) => p[1]);
    const ns = (Math.max(...lat) - Math.min(...lat)) * 111132, ew = (Math.max(...lon) - Math.min(...lon)) * k;
    assert.equal(FOUNTAIN_RING_LL.length, 33); // the 34-node way without its repeated closing node
    assert.ok(ns > 55 && ns < 58 && ew > 55 && ew < 58, `${ns.toFixed(1)} x ${ew.toFixed(1)}`);
    assert.equal(FOUNTAIN.superMaxH, 37); // OSM height=37 (120 ft super shooters)
    void THREE;
});
