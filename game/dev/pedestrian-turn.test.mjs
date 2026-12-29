import test from 'node:test';
import assert from 'node:assert/strict';
import { Pedestrians } from '../src/pedestrians.js';
import { pedestrianYaw } from '../src/pedestrian-turn.js';
import { angleDiff } from '../src/util.js';
import { Crowd } from '../src/spots/people.js';

test('a refused step sidesteps a pedestrian without turning the walker or alternating sides', () => {
    const walker = { i:1, x:10, z:4.6, heading:-Math.PI/2, state:'legs', live:true, phase:0, speed:1.2, scale:1 };
    const blocker = { i:2, x:10.6, z:4.6, state:'stand', phase:0, scale:1, speed:1.2, heading:0 };
    const drawn = [], group = Object.create(Pedestrians.prototype);
    Object.assign(group, { t:{world:{buildings:[]}}, stats:{}, grid:{}, list:[walker,blocker],
        crowd:{set(i,p){ if(i===1) drawn.push(p.yaw); }} });
    group.writeMatrices();
    for (let i = 0; i < 4; i++) {
        const x = walker.x, z = walker.z;
        group.clearWalkStep = (_, nextZ) => i > 0 || nextZ < z;
        walker.x += .04;
        assert.equal(group.guardPeerStep(walker,x,z,1/30,true),false);
        assert.ok(walker.z < z);
        assert.ok(Math.hypot(walker.x-blocker.x,walker.z-blocker.z) >= .6);
        assert.equal(walker.heading,-Math.PI/2);
        group.writeMatrices(1/30);
    }
    assert.ok(drawn.every(yaw=>yaw===-Math.PI/2));
});

test('transient reversals are ignored, a sustained turn completes smoothly and follows the short arc', () => {
    for (const rate of [24,30,60,120]) {
        const dt=1/rate, p={};
        let yaw=0;
        for(let i=0;i<rate;i++) yaw=pedestrianYaw(p,yaw,i%2 ? Math.PI : 0,dt);
        assert.equal(yaw,0);
        let total=0;
        for(let i=0;i<2*rate;i++) {
            const next=pedestrianYaw(p,yaw,Math.PI,dt), delta=Math.abs(angleDiff(yaw,next));
            assert.ok(delta<=4.5*dt+1e-8);
            total+=delta; yaw=next;
        }
        assert.ok(Math.abs(total-Math.PI)<.001);
        const seam=pedestrianYaw({},Math.PI-.02,-Math.PI+.02,dt);
        assert.ok(seam>Math.PI-.02 && seam<Math.PI+.021);
    }
});

test('tourist walkers keep their passing side when the player moves across the centreline', () => {
    const p={act:'walk',x:0,y:0,z:0,yaw:0,tyaw:0,id:1,line:{pts:[[0,0],[0,30]]},i:1,dir:1,off:0,
        vmax:1.4,speed:1.4,phase:0,poseT:0,cd:10,sayCd:10};
    const group=Object.create(Crowd.prototype);
    Object.assign(group,{peds:[p],chatT:10,globalCd:10,t:0,idleT:0,_floor:()=>0,_writeMatrices(){}});
    const dt=1/30;
    for (let i=0;i<18;i++) {
        const oldYaw=p.yaw, dx=-p.x, dz=30-p.z, length=Math.hypot(dx,dz), offset=i%2 ? -.025 : .025;
        group.update(dt,{x:p.x+(.8*dx+offset*dz)/length,z:p.z+(.8*dz-offset*dx)/length,speed:0});
        assert.equal(p.passSide,1);
        assert.ok(Math.abs(angleDiff(oldYaw,p.yaw)) <= 4.5*dt+1e-8);
    }
    assert.ok(p.x<-.2 && p.z>0);
    group.update(dt,null);
    assert.equal(p.passSide,0);
});

test('short waypoints do not reverse a sidestep on either side of a standing player', () => {
    const group=Object.assign(Object.create(Crowd.prototype),{peds:[],_floor:()=>0});
    for (const sign of [-1,1]) for (const rate of [20,60]) {
        const line={pts:Array.from({length:12},(_,i)=>[i,0])};
        const p={x:0,y:0,z:0,line,i:1,dir:1,off:0,vmax:1.3,speed:1.3,phase:0};
        const player={x:3,z:.15*sign};
        let closest=Infinity;
        for (let i=0;i<rate*15 && p.x<6;i++) {
            const distance=Math.hypot(player.x-p.x,player.z-p.z);
            closest=Math.min(closest,distance);
            group._walk(p,1/rate,player,distance);
            if (p.passSide) assert.equal(p.passSide,-sign);
        }
        assert.ok(p.x>=6 && closest>.55);
    }
});
