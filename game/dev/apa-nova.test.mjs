import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Color, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { apaNovaFront } from '../src/spots/scenes/apa-nova.js';
import { spotWallColour } from '../src/spots/wall-review.js';

const scene = JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const office = scene.buildings.find(b=>b.id==='w996909635');
const volume = scene.buildingGeometry.volumes.find(v=>v.source===office.id);

function draw(b,volumes=[volume]) {
    const groups=[];
    apaNovaFront({
        data:{ buildings:[b] },
        extras:{ buildings:{ geometryCache:{ volumes } } },
        add(group){ groups.push(group); },
    });
    return groups;
}

test('Apa Nova relief follows the two photographed edges within the existing four storeys',()=>{
    const original=structuredClone([office,volume]);
    const [group]=draw(office);
    assert.deepEqual([office,volume],original);
    assert.equal(group.userData.noFloor,true);
    assert.equal(group.children.length,2);
    assert.ok(group.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<2500);
    for (const mesh of group.children) {
        assert.equal(mesh.castShadow,false);
        const pos=mesh.geometry.attributes.position;
        assert.ok(pos.array.every(Number.isFinite));
        for (let i=0;i<pos.count;i++) {
            assert.ok(pos.getY(i)>=volume.minH-.001 && pos.getY(i)<=volume.h+.001);
        }
    }
    function tone(edge,u,v) {
        const [x,z]=office.poly[edge], [a,b]=office.poly[edge+1];
        const outward=new Vector3(z-b,0,a-x).normalize();
        const eye=new Vector3(x+u*(a-x),volume.datum+v*(volume.h-volume.datum),z+u*(b-z)).add(outward);
        const [hit]=new Raycaster(eye,outward.negate(),0,1.01).intersectObjects(group.children);
        return '#'+new Color().fromBufferAttribute(hit.object.geometry.attributes.color,hit.face.a).getHexString();
    }
    assert.equal(tone(2,.6,.19),'#658c9e');
    for (const y of [.42,.62,.82]) assert.equal(tone(2,.63,y),'#79a0b6');
    for (const y of [.33,.53,.73]) assert.equal(tone(2,.63,y),spotWallColour(office));
    assert.equal(tone(3,.3,.42),'#79a0b6');
    assert.equal(tone(3,.3,.08),'#b4795a');
});

test('a missing volume, new storey count or changed street alignment skips the overlay',()=>{
    assert.deepEqual(draw(office,[]),[]);
    assert.deepEqual(draw({...office,lv:5}),[]);
    const poly=office.poly.map(([x,z])=>[-x,-z]);
    assert.deepEqual(draw({...office,poly}),[]);
});
