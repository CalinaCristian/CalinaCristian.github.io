import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { facadeMaterial, facadeStyle } from '../src/spots/osm.js';
import { finishContextFacades, prepareSharedFacades, patchWindowLights } from '../src/spots/facade-finish.js';
import { layoutSharedWalls } from '../src/spots/facade-layout.js';
import { localAssets } from './spot-test-assets.mjs';

// Simulate a packed Seattle array with two visible storeys, an omitted
// neighbour and a large run of roof triangles in the same material.
function street() {
    const indexCount=100002;
    const shared=new ArrayBuffer(256+indexCount*4);
    const pos=new Float32Array(shared,0,33);
    const uv=new Float32Array(shared,144,22);
    const index=new Uint32Array(shared,256,indexCount);
    const {floor}=facadeStyle('house');
    for(let j=0;j<2;j++){
        const x=j*25;
        pos.set([x,0,0, x+10,0,0, x+10,7.9,0, x,7.9,0],j*12);
        uv.set([0,0,1,0,1,7.9/(4*floor),0,7.9/(4*floor)],j*8);
        const i=j*4;
        index.set([i,i+1,i+2,i,i+2,i+3],j*6);
    }
    pos.set([0,7.9,0, 5,10,0, 10,7.9,0],24);
    for(let j=12;j<indexCount;j+=3)index.set([8,9,10],j);
    const position={array:pos,itemSize:3};
    const packet=[{key:'f-house',attributes:{position,uv:{array:uv,itemSize:2}},index}];
    function mesh(owner) {
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.BufferAttribute(pos,3));
        g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
        g.setIndex(new THREE.BufferAttribute(index.slice(owner*6,owner*6+6),1));
        const m=new THREE.Mesh(g);
        m.name='source-context:f-house';
        m.material.userData.style=facadeStyle('house');
        return m;
    }
    return {shared,packet,mesh,uv};
}

test('worker splits leave the packet attached and preserve every UV, gable sample and window seed on revisits',async()=>{
    const a=street(),b=street(),previous=a.shared.slice(0);
    const primary=a.mesh(0), baseline=b.mesh(0);
    const expected=finishContextFacades(baseline,[],b.packet);
    let sent=0;
    const finish=prepareSharedFacades(a.packet,{size:3,job(input,lane,transfer){
        sent++;
        assert.equal(input.type,'facadeLayout');
        assert.ok(transfer.every(buf=>buf!==a.shared));
        const copied=structuredClone(input,{transfer});
        assert.equal(input.uv.byteLength,0);
        return layoutSharedWalls(copied);
    }},facadeStyle);
    const ready=await finish();
    assert.equal(sent,1);
    assert.deepEqual(a.shared,previous);
    const result=finishContextFacades(primary,[],a.packet,ready);
    assert.equal(result.workerBatches,1);
    for(const k of Object.keys(expected))if(k!=='ms')assert.equal(result[k],expected[k],k);
    assert.deepEqual(a.shared,b.shared);
    const seed=primary.geometry.attributes.facadeSeed.array;
    assert.deepEqual(seed,baseline.geometry.attributes.facadeSeed.array);
    assert.ok(seed[8]>0);
    assert.equal(prepareSharedFacades(a.packet,{size:3},facadeStyle),undefined);
    const other=a.mesh(1);
    assert.equal(finishContextFacades(other,[],a.packet).reused,1);
    assert.equal(other.geometry.attributes.facadeSeed.array,seed);
});

test('missing, failed, short or unresponsive workers cannot corrupt the live UVs',async()=>{
    let complete;
    for(const job of [()=>{throw Error('transfer unavailable');},()=>({uv:new Float32Array(2)}),
        ()=>new Promise(resolve=>{complete=resolve;})]){
        const a=street(),m=a.mesh(1),old=a.uv.slice();
        assert.equal(prepareSharedFacades(a.packet,null,facadeStyle),undefined);
        assert.equal(prepareSharedFacades(a.packet,{size:1,job},facadeStyle),undefined);
        const ready=await prepareSharedFacades(a.packet,{size:3,job},facadeStyle)();
        assert.equal(ready.size,0);
        assert.deepEqual(a.uv,old);
        const stats=finishContextFacades(m,[],a.packet,ready);
        assert.equal(stats.workerBatches,undefined);
        assert.equal(stats.quads,2);
        const after=a.uv.slice();
        complete?.({uv:old,seeds:old,stats:{}});
        await Promise.resolve();
        assert.deepEqual(after,a.uv);
    }
});

test('standard emissive masks avoid canvas readback while custom maps retain the scan',t=>{
    localAssets(t);
    let reads=0;
    for(const style of ['shop','bucshop','brick','parking','industrial','mall']){
        const m=facadeMaterial(style);
        const canvas=m.emissiveMap.image;
        canvas.getContext=()=>{reads++;return null;};
        assert.equal(patchWindowLights(m),true);
        const shader={...THREE.ShaderLib.standard,uniforms:{}};
        m.onBeforeCompile(shader);
        assert.ok(shader.uniforms.ffMaskAvg.value>0 && shader.uniforms.ffMaskAvg.value<1);
    }
    assert.equal(reads,0);
    const bespoke=facadeMaterial('brick',{lambert:true});
    bespoke.emissiveMap.image.width=512;
    bespoke.emissiveMap.image.getContext=()=>{reads++;return null;};
    assert.ok(patchWindowLights(bespoke));
    assert.equal(reads,1);
});
