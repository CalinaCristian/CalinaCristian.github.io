import test from 'node:test';
import assert from 'node:assert/strict';
import { Texture, TextureLoader, SRGBColorSpace } from '../vendor/three.module.min.js';
import { crowdMaterial } from '../src/crowd.js';
globalThis.location = new URL('https://example.org/game/');
const {primeArrival}=await import('../src/arrival-programs.js');
delete globalThis.location;

test('preload uses existing, decoded crowd uniforms only for a confirmed, live visit',async t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    const pending=[],events=[],loaded=new Map();
    t.mock.method(TextureLoader.prototype,'load',(url,done,progress,error)=>{
        const key=url.match(/pedestrian-(.+)\.webp/)[1];
        const tex=new Texture({key,original:true});
        // TextureLoader sets this when it delivers the HTML image.
        tex.needsUpdate=true;
        pending.push(()=>key==='hair'?error():done(tex));
        loaded.set(key,tex);
        return tex;
    });
    const original=globalThis.createImageBitmap;
    const doc=globalThis.document;
    t.after(()=>{
        if(original)globalThis.createImageBitmap=original;
        else delete globalThis.createImageBitmap;
        if(doc)globalThis.document=doc;
        else delete globalThis.document;
    });
    globalThis.document={createElementNS(){}};
    globalThis.createImageBitmap=async (img,options)=>{
        events.push(options);
        if(img.key==='profile')throw Error('decoder unavailable');
        return {key:img.key,bitmap:true};
    };
    const mat=crowdMaterial('bucharest'), other=crowdMaterial('seattle');
    delete globalThis.document;
    assert.equal(loaded.size,6);
    const place={kind:'spot',id:'arcul-de-triumf',city:'bucharest'};
    const uploads=[];
    const host=()=>({
        _renderer:{extensions:{get:()=>true},info:{programs:[]},initTexture(tex){uploads.push(tex);},
            getContext:()=>({isContextLost:()=>false,flush(){}}),
            getRenderTarget:()=>null,getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,
            setRenderTarget(){},compile(){}},
        opts:{envLighting:0},tier:{name:'high',shadow:0,post:'full',lamps:4},
        composer:{readBuffer:{texture:{}}},_surfU:{}
    });
    const h=host(), retired=host(), late=host(), switched=host(), lost=host();
    const hosts=[h,retired,late,switched,lost];
    t.after(()=>hosts.forEach(o=>o._arrival?.release()));
    for(const o of hosts)primeArrival(o,place,'day',o!==h);
    retired._arrival.release();
    late.scene={};
    switched.tier={...switched.tier};
    lost._renderer.getContext=()=>({isContextLost:()=>true});
    await Promise.all(pending.map(f=>f()));
    await Promise.all([mat.userData.portraitsReady,other.userData.portraitsReady]);
    assert.equal(uploads.length,0);
    primeArrival(h,place,'day',true);
    primeArrival(h,place,'day',true);
    await Promise.resolve();
    assert.deepEqual(uploads.map(t=>t.image.key),['clothes','profile','youth','bucharest']);
    assert.ok(events.every(o=>o.imageOrientation==='flipY'&&o.colorSpaceConversion==='none'&&o.premultiplyAlpha==='none'));
    assert.equal(events.length,5);
    assert.ok(loaded.get('profile').image.original&&loaded.get('profile').flipY);
    for(const key of ['bucharest','seattle','youth']){
        assert.equal(loaded.get(key).colorSpace,SRGBColorSpace);
        assert.ok(loaded.get(key).image.bitmap&&!loaded.get(key).flipY);
    }
    assert.notEqual(loaded.get('clothes').colorSpace,SRGBColorSpace);
});
