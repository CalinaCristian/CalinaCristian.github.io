import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { Pedestrians } from '../src/pedestrians.js';
import { Player } from '../src/player.js';
import { advanceFall, fallBones, startFall } from '../src/pedestrian-fall.js';
import { walkSurfaceIndex } from '../src/walk-surface.js';
import { makeCrowd } from '../src/crowd.js';
import { P } from '../src/crowd-shading.js';

const floor=()=>.37;
const near=(a,b,d=1e-5)=>assert.ok(Math.abs(a-b)<d,a+' vs '+b);

test('player impacts use speed, bumper side and reverse motion, brushing at walking pace does not knock down',()=>{
    function strike(speed,x=0) {
        const p={x,z:speed>0?-2.2:2.2,heading:0,i:0,state:'walk',scale:1,legs:[]};
        const peds=Object.assign(Object.create(Pedestrians.prototype),{t:{world:{walkTop:floor}}});
        let hits=0;
        const car=Object.assign(Object.create(Player.prototype),{x:0,z:0,heading:0,speed,front:2,rear:2,width:2,
            traffic:{nearPeds:()=>[p],peds},onCollide:()=>hits++});
        car.collidePeds(); car.collidePeds();
        assert.equal(hits,Math.abs(speed)>2.2?1:0);
        return p.fall;
    }
    assert.equal(strike(1.5),undefined);
    const slow=strike(3), fast=strike(13), left=strike(6,-.8), right=strike(6,.8);
    assert.ok(fast.velocity[0].z<slow.velocity[0].z);
    assert.ok(strike(-5).velocity[0].z>0 && left.velocity[0].x<0 && right.velocity[0].x>0);
    assert.notEqual(left.velocity[0].z,left.velocity[1].z);
});

test('joint constraints, impact direction, floor contacts, rest and recovery are stable across render rates',()=>{
    for (const scale of [.72,1.07]) {
        let reference;
        for (const hz of [30,60,120]) {
            const r=startFall({x:0,z:0,heading:.24,scale},floor,1,.2,8,.32);
            for(let i=0;i<3*hz;i++) {
                advanceFall(r,1/hz,6-i/hz,floor);
                const n=r.nodes;
                assert.ok(n.every(j=>j.y>=.37+.06*scale));
                near(n[0].distanceTo(n[5]),.4*scale,.04);
                near(n[9].distanceTo(n[10]),.258*scale,.04);
                assert.ok(fallBones(r).every(Number.isFinite));
                if (i===Math.round(hz*.4)) {
                    assert.ok(n[0].x>1 && Math.abs(n[10].y-n[12].y)>.02);
                }
            }
            assert.ok(r.asleep && r.nodes[4].y<.8);
            if (!reference) reference=r.x;
            near(r.x,reference);
            for (let i=1;i<=hz*2;i++) advanceFall(r,1/hz,2-i/hz,floor);
            near(r.nodes[4].y,.37+1.635*scale,.01);
        }
    }
});

test('paving sampler uses sloped triangles, survives culled indices and keeps separate bridge levels',()=>{
    const grid=walkSurfaceIndex(), geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute([-.1,.37,0, .5,.43,0, -.1,.37,2, -.1,6,0, .5,6,0, -.1,6,2],3));
    geo.setIndex([0,1,2,3,4,5,0,3,4]);
    grid.add(geo);
    geo.setIndex([0,0,0]);
    near(grid.walkSurface(.1,.4,.24),.39);
    near(grid.walkSurface(.1,.4,6),6);
    assert.equal(grid.walkSurface(.4,1.9,.24),null);
    const C=makeCrowd({max:1});
    assert.ok(C.walkLift(0,0,0,grid.walkSurface,-.16,.4,0,1,.15)>.21);
    C.dispose();
});

test('only guitarists draw the six strings and physics palette slots release on recovery',()=>{
    const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(66,1,.1,60);
    const crowd=makeCrowd({max:2});
    scene.add(crowd.object); camera.position.set(0,1,4); camera.updateMatrixWorld();
    const draw=()=>{scene.updateMatrixWorld();scene.onBeforeRender(null,scene,camera);};
    const nearMesh=crowd.object.getObjectByName('crowd-near');
    assert.equal(crowd.object.getObjectByName('crowd-guitars'),undefined);
    crowd.set(0,{pose:'guitar',prop:'guitar'});
    crowd.set(1,{down:true,bones:fallBones(startFall({x:0,z:0},floor,0,1,5))});
    draw();
    const guitar=crowd.object.getObjectByName('crowd-guitars');
    assert.equal(guitar.count,1);
    const gl=guitar.geometry, parts=gl.attributes.aPart;
    const strings=Array.from(gl.index.array).filter(i=>parts.getX(i)===P.STRING);
    assert.equal(strings.length,6*36);
    assert.ok(nearMesh.geometry.attributes.aAnim.getY(1)<0);
    crowd.set(0,{prop:null}); crowd.set(1,{amp:.5}); draw();
    assert.equal(guitar.count,0);
    assert.equal(nearMesh.geometry.attributes.aAnim.getY(1),.5);
    crowd.dispose();
});
