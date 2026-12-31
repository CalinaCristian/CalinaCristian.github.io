import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BufferGeometry,Float32BufferAttribute,Mesh,MeshBasicMaterial,Raycaster,Vector3} from '../vendor/three.module.min.js';
import {Builder} from '../src/landmarks/kit.js';
import {bucharestSourceMasses} from '../src/landmarks/source-data.js';
import {bVictoria} from '../src/landmarks/bucharest-centre.js';
import {arcadePiers} from '../src/landmarks/victoria-front.js';

test('Victoria Palace reuses the actual piers and closes both slabs above the public arcade',()=>{
    const b=new Builder(), {layers}=bucharestSourceMasses().victoria;
    bVictoria(b);
    assert.deepEqual(b.cols.map(c=>[c.y0,c.y1,c.poly,c.holes]),
        layers.flatMap(l=>l.polygons.map(q=>[l.y0,l.height,q.ring,q.holes])));
    const piers=arcadePiers(layers);
    assert.equal(piers.length,17);
    const verts=b.bk.m.p;
    assert.ok(verts.every(Number.isFinite) && verts.length/9<7700);
    const geom=new BufferGeometry();
    geom.setAttribute('position',new Float32BufferAttribute(verts,3));
    const mesh=new Mesh(geom,new MeshBasicMaterial());
    const shoot=(from,dir)=>new Raycaster(new Vector3(...from),new Vector3(...dir)).intersectObject(mesh);
    const up=(x,y,z)=>shoot([x,y,z],[0,1,0])[0]?.point.y;
    // No added freestanding pillars or upper false portico in the lane.
    assert.ok(Math.abs(up(2,.74,27)-7)<.001);
    assert.equal(up(5,10,27),undefined);
    assert.equal(up(12,1,22.6),undefined);
    for(let i=0;i<=piers.length;i++){
        const x=((piers[i-1]?.right??-36.206)+(piers[i]?.left??33.677))/2;
        const z=19.244-.0034*x;
        assert.ok(Math.abs(up(x,3,z)-6.713)<.006);
        assert.ok(Math.abs(up(x,9,17.735)-19)<.001);
        const hit=shoot([x,3.2,20.6],[0,0,-1])[0];
        assert.ok(hit?.point.z>16.72 && hit.point.z<17.5,'clear arch to the recessed glazing at '+x);
    }
    geom.dispose();
    mesh.material.dispose();
});
