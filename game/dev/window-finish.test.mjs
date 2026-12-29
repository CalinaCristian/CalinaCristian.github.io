import test from 'node:test';
import assert from 'node:assert/strict';
import { facadeStyle } from '../src/spots/osm.js';
import { finishWindowMap } from '../src/spots/window-finish.js';
import { patchWindowLights } from '../src/spots/facade-finish.js';

function material(style){
    const texture=()=>({isCanvasTexture:true,image:{width:256}});
    return {name:'facade-'+style,vertexColors:true,userData:{style:facadeStyle(style)},
        map:texture(),emissiveMap:texture()};
}

function canvasStub(t){
    // Replay the last painted rectangle at a point. This tests the two
    // independent channels without a native canvas dependency.
    const doc=globalThis.document;
    t.after(()=>{if(doc)globalThis.document=doc;else delete globalThis.document;});
    globalThis.document={createElement(){
        const runs=[];
        const ctx={
            fillRect(x,y,w,h){runs.push([x,y,w,h,this.fillStyle]);},
            createLinearGradient(){return {addColorStop(){}};}
        };
        return {getContext:()=>ctx,sample(u,v){
            return runs.findLast(([x,y,w,h])=>u>=x && u<x+w && v>=y && v<y+h)?.[4];
        }};
    }};
}

test('all seven generic wall types reuse their textures and keep wall, frame and glazing distinct',t=>{
    canvasStub(t);
    for(const style of ['house','interwar','apartment','bloc','office','eclectic','concrete']){
        const m=material(style), {map,emissiveMap}=m;
        const layout=finishWindowMap(m);
        assert.equal(m.map,map);
        assert.equal(m.emissiveMap,emissiveMap);
        const mask=emissiveMap.image;
        assert.equal(map.image.width,512);
        assert.equal(mask.width,256);
        assert.ok(layout.frac>0 && layout.frac<1);
        const [l,b,,top]=m.userData.style.win;
        assert.equal(mask.sample(l*32,160),'#000000',style+' plain gable');
        assert.equal(mask.sample(l*64+1,32),'#00ff00',style+' frame');
        assert.equal(mask.sample(l*64+4,(1-top)*64+4),'#ffff00',style+' open glass');
        assert.equal(mask.sample(32,(1-b)*64+2),'#000000',style+' below sill');
        if(style==='bloc')assert.equal(mask.sample(78,44),'#000000','opaque parapet');
        assert.equal(finishWindowMap(m),layout);
        assert.equal(m.emissiveMap.image,mask);
    }
});

test('the room mask follows the day tile across building changes, including paired loggias',t=>{
    canvasStub(t);
    for(const style of ['bloc','office']){
        const m=material(style);
        const layout=finishWindowMap(m);
        assert.equal(patchWindowLights(m,layout),true);
        assert.equal(patchWindowLights(m,layout),false);
        const shader={uniforms:{},vertexShader:'#include <common>\n#include <uv_vertex>',
            fragmentShader:'#include <common>\n#include <map_fragment>\n#include <color_fragment>\n#include <emissivemap_fragment>'};
        m.onBeforeCompile(shader);
        assert.match(shader.vertexShader,/vMapUv.x \+= ffPhase/);
        assert.match(shader.vertexShader,/vEmissiveMapUv.x \+= ffPhase/);
        assert.equal(shader.uniforms.ffStride.value,style==='bloc'?2:1);
        assert.match(shader.fragmentShader,/ffMask = ffPane.r/);
        assert.match(shader.fragmentShader,/ffNear \* ffPane.g/);
        assert.equal(shader.uniforms.ffMaskAvg.value,layout.frac);
        assert.match(m.customProgramCacheKey(),/facade-panes/);
    }
});

test('dedicated shop, brick and non-canvas materials keep their own atlases',()=>{
    for(const s of ['brick','shop','bucshop','mall','industrial','parking']){
        const m=material(s);
        assert.equal(finishWindowMap(m),undefined);
        assert.equal(m.map.image.width,256);
    }
    const m=material('house');
    m.emissiveMap.isCanvasTexture=false;
    assert.equal(finishWindowMap(m),undefined);
});
