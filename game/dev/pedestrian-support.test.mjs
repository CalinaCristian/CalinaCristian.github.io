import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { Pedestrians } from '../src/pedestrians.js';
import { makeCrowd, dressFor, CROWD_FLAGS as F } from '../src/crowd.js';
import { P } from '../src/crowd-shading.js';
import { Y } from '../src/world-shared.js';

const raised = Y.road + Y.kerb;
const near = (a,b,tol=.0001) => assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
function pedestrian(world, overrides={}) {
    const p = { i:0,x:0,z:0,scale:1,phase:0,heading:0,speed:1.3,state:'walk',live:true, ...overrides };
    const group = Object.assign(Object.create(Pedestrians.prototype),{
        list:[p], t:{world}, stats:{}, grid:{}, crowd:{set(i,v) { if (!i) p.matrix=v; }},
    });
    const draw = (dt=1/60) => { group.writeMatrices(dt); return p.matrix; };
    return {p,group,draw};
}

test('a peer sidestep under half a metre puts a walker on the raised paving straight away',()=>{
    const w = {buildings:[],walkTop:(x,z)=>z<4.6 ? raised : null,roadHeight:()=>Y.road};
    const {p,group,draw} = pedestrian(w,{x:10,z:4.6,state:'legs',heading:-Math.PI/2});
    const peer = {...p,i:1,x:10.6,state:'stand'};
    group.list.push(peer);
    near(draw().y,Y.road+.003);
    group.clearWalkStep = (x,z)=>z<4.6;
    p.x+=.04;
    assert.equal(group.guardPeerStep(p,10,4.6,1/30,true),false);
    assert.ok(p.z<4.6 && p.z>4.1);
    assert.ok(Math.hypot(peer.x-p.x,peer.z-p.z)>=.6);
    near(draw().y,raised+.003);
    near(p._fy,raised);
});

test('interpolation, road crossings and decks use the drawn position and preserve the road level',()=>{
    const w = {walkTop:x=>x>.1 ? raised : null, roadHeight:(x,z,opt)=>opt.y>1 ? 7+x : Y.road,
        onRibbon:x=>x>=0};
    const {p,draw} = pedestrian(w,{x:-.1,drawStride:4});
    near(draw().y,Y.side+.003);
    p.x=.22; p.onRoad=true;
    for (let i=0;i<4;i++) {
        const q=draw();
        near(q.x,-.1+(i+1)*.08);
        near(q.y,(q.x>.1?raised:q.x<0?Y.side:Y.road)+.003);
    }
    p.deckY=7; p.drawStride=1; p.x=.04;
    near(draw().y,7.043);
    w.roadHeight=()=>Y.road;
    p.x=.06;
    near(draw().y,7.003);
    p.deckY=null;
    near(draw().y,Y.road+.003);
});

test('knocking a walker across a kerb supports torso and head and clears stale stride on recovery',()=>{
    const w = {walkTop:(x,z)=>z<-.65 ? raised : null,roadHeight:()=>Y.road};
    const {p,group,draw} = pedestrian(w,{drawStride:4});
    draw();
    assert.ok(group.knock(p,0,-1,7));
    group.t.grid={};
    const fallen=draw();
    assert.ok(fallen.down && fallen.bones.length===80);
    for (let i=0;i<180;i++) {
        group.updateFall(p,1/60);
        for (const n of p.fall.nodes) assert.ok(n.y>=(n.z<-.65?raised:Y.road));
    }
    assert.ok(p.z<-.65 && p.fall.asleep);
    const head=p.fall.nodes[4], hip=p.fall.nodes[0];
    near(head.y,raised+.146,.02); near(hip.y,raised+.127,.02);
    p.downT=1.25;
    for(let i=0;i<75;i++) group.updateFall(p,1/60);
    near(head.y,raised+1.635,.01);
    p.state='stand';
    const recovered=draw();
    near(recovered.y,raised+.003); near(recovered.z,p.z); near(recovered.amp,0);
});

test('animated soles stay planted on flat paving and across kerbs in both directions', t=>{
    const crowd=makeCrowd({max:1,rng:()=>.5});
    t.after(()=>crowd.dispose());
    const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(65,1,.1,100);
    scene.add(crowd.object); camera.position.set(0,1,6); camera.updateMatrixWorld();
    const mesh=crowd.object.getObjectByName('crowd-near');
    const {aLimb,aPart,position,aAnim}=mesh.geometry.attributes;
    const shoes=[];
    for (let j=0;j<position.count;j++) if(aPart.getX(j)===P.SHOES)
        shoes.push([aLimb.getX(j),new THREE.Vector3().fromBufferAttribute(position,j)]);
    assert.ok(shoes.length>30);
    const world={walkTop:()=>raised};
    const {p,group}=pedestrian(world);
    group.crowd=crowd;
    const mat=new THREE.Matrix4(), knee=new THREE.Vector3(0,.5,0), hip=new THREE.Vector3(0,.9,0);
    const axis=new THREE.Vector3(1,0,0), point=new THREE.Vector3();
    for(const [flags,edge] of [[0,0],[F.coat|F.longCoat,0],[F.skirt,0],[0,-.21],[0,.08],[0,.32]]) {
        // The pelvis stays over the road. A shoe can cross the kerb before
        // its centre does, particularly with a longer outfit depth.
        const height = z => !edge || (edge<0 ? z<edge : z>edge) ? raised : Y.road;
        world.walkSurface = edge ? (x,z)=>height(z) : null;
        world.walkTop = () => height(0);
        p._fyx = undefined;
        crowd.dress(0,{...dressFor('bucharest','winter',null,()=>.5),flags,build:[1,1.12]});
        for(const amp of [0,.25,.5,1]) for (let i=0;i<64;i++) {
            p.scale=flags?1.1:.92; p.animVX=amp*p.speed; p.animX=-p.animVX/60;
            p.phase=i*Math.PI/32;
            group.writeMatrices(1/60);
            scene.updateMatrixWorld(); scene.onBeforeRender(null,scene,camera);
            assert.equal(mesh.count,1); mesh.getMatrixAt(0,mat);
            const phase=aAnim.getX(0), strength=aAnim.getY(0);
            near(strength,amp);
            let bottom=Infinity;
            for (const [limb,vertex] of shoes) {
                const ph=phase+(limb===7 ? Math.PI : 0), fold=Math.max(0,Math.cos(ph+.45));
                const k=strength*(flags ? .7 : 1);
                point.copy(vertex).sub(knee).applyAxisAngle(axis,-k*(.07+.85*fold**1.5)).add(knee)
                    .sub(hip).applyAxisAngle(axis,k*(.04+.36*Math.sin(ph))).add(hip);
                point.y-=.42*(.36*Math.sin(phase)*strength)**2;
                point.applyMatrix4(mat);
                bottom=Math.min(bottom,point.y-height(point.z));
            }
            // At rest without a paving sampler the unrotated shoe already
            // has a millimetre of clearance in model coordinates.
            near(bottom,.003 + (!amp && !edge ? .001*p.scale : 0),.001);
        }
    }
});
