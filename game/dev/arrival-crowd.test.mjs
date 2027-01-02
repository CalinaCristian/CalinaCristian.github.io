import assert from 'node:assert/strict';
import test from 'node:test';

globalThis.location = new URL('https://example.org/game/');
const { primeArrival } = await import('../src/arrival-programs.js');
const { addVisitSurfaces } = await import('../src/spots/arrival-surfaces.js');
const { addVisitSurfaces:addOldTownSurfaces } = await import('../src/spots/old-town-arrival.js');
const { landmarkShellMaterials } = await import('../src/landmarks/kit.js');
const { contactMaterial } = await import('../src/spots/crowd-contacts.js');
const { BackSide, DoubleSide, MeshLambertMaterial } = await import('../vendor/three.module.min.js');
delete globalThis.location;
const drive = { kind:'district', city:'bucharest', id:'grozavesti' };

function harness(t) {
    t.mock.timers.enable({ apis:['setTimeout'] });
    const render = { calls:31, triangles:423, frame:19 };
    const state = { target:{}, face:2, mip:1, ready:false, draws:[] };
    const gl = { isContextLost:() => false, flush() {} };
    const r = {
        extensions:{ get:() => true },
        info:{ programs:[], render:{ ...render } },
        shadowMap:{ autoUpdate:true, needsUpdate:true },
        getContext:() => gl,
        getRenderTarget:() => state.target,
        getActiveCubeFace:() => state.face,
        getActiveMipmapLevel:() => state.mip,
        setRenderTarget(target, face, mip) { Object.assign(state, { target, face, mip }); },
        compile() { this.info.programs.push({ isReady:() => state.ready, getUniforms() {} }); },
        render(scene) {
            const meshes = scene.children.filter(m => m.isMesh);
            const material = meshes[0].material;
            state.draws.push({ target:state.target, meshes, material, side:material.side,
                fog:scene.fog, environment:scene.environment, shadows:{ ...this.shadowMap } });
            this.info.render.calls++;
            this.info.render.frame++;
            this.info.render.triangles++;
            if (state.fail) throw Error('warm-up unavailable');
        },
    };
    const host = { _renderer:r, tier:{ name:'high', shadow:1024, post:'full', lamps:6 },
        opts:{ envLighting:0.3 }, composer:{ readBuffer:{ texture:{} } }, _surfU:{} };
    const original = state.target;
    t.after(() => host._arrival?.release());
    return { host, state, tick:() => t.mock.timers.tick(130), check() {
        assert.equal(state.target, original);
        assert.equal(state.face, 2);
        assert.equal(state.mip, 1);
        assert.deepEqual(r.info.render, render);
        assert.deepEqual(r.shadowMap, { autoUpdate:true, needsUpdate:true });
    } };
}

for (const first of ['link','confirm']) test('warm drive colour and shadow once after link and commitment, first ' + first, t => {
    const { host, state, tick, check } = harness(t);
    primeArrival(host, drive, 'day');
    if (first === 'link') state.ready = true;
    else primeArrival(host, drive, 'day', true);
    tick();
    assert.equal(state.draws.length, 0);
    state.ready = true;
    primeArrival(host, drive, 'day', true);
    tick();
    primeArrival(host, drive, 'day', true);
    tick();
    assert.equal(state.draws.length, 2);
    const [{ meshes, target, shadows, material }, depth] = state.draws;
    assert.ok(!material.isMeshDepthMaterial);
    assert.equal(depth.material.isMeshDepthMaterial, true);
    assert.equal(depth.side, BackSide);
    assert.equal(depth.target, target);
    assert.equal(depth.meshes[0], meshes[0]);
    assert.equal(depth.fog, null);
    assert.equal(depth.environment, null);
    assert.deepEqual(depth.shadows, shadows);
    assert.deepEqual(shadows, { autoUpdate:false, needsUpdate:false });
    assert.equal(target.width, 4);
    assert.equal(meshes.length, 1);
    assert.equal(meshes[0].count, 1);
    assert.equal(meshes[0].geometry.index.count, 3);
    assert.ok(meshes[0].geometry.attributes.aPart.array instanceof Uint8Array);
    check();
});

for (const tod of ['night','day']) test('omit shadow warm-up without active sun shadows at ' + tod, t => {
    const { host, state, tick, check } = harness(t);
    if (tod === 'day') host.tier.shadow = 0;
    state.ready = true;
    primeArrival(host, drive, tod, true);
    tick();
    assert.equal(state.draws.length, 1);
    assert.ok(!state.draws[0].material.isMeshDepthMaterial);
    check();
});

test('no trial draw for a direct spot start, a discarded choice or a late link', t => {
    const { host, state, tick, check } = harness(t);
    primeArrival(host, drive, 'day', true);
    primeArrival(host, { kind:'spot', city:'seattle', id:'pike-place' }, 'day', true);
    state.ready = true;
    tick();
    primeArrival(host, drive, 'day', true);
    host.scene = {};
    tick();
    assert.equal(state.draws.length, 0);
    check();
});

test('skip low, lean, switched quality and discarded programs', t => {
    const { host, state, tick, check } = harness(t);
    state.ready = true;
    host.lean = true;
    primeArrival(host, drive, 'day', true);
    assert.equal(host._renderer.info.programs.length, 0);
    host.lean = false;
    host.tier = { name:'low', post:'off' };
    primeArrival(host, drive, 'day', true);
    tick();
    host.tier = { name:'medium', post:'full' };
    primeArrival(host, drive, 'day', true);
    host.tier = { name:'high', post:'full' };
    tick();
    primeArrival(host, drive, 'day', true);
    host._renderer.info.programs.pop();
    tick();
    assert.equal(state.draws.length, 0);
    check();
});

test('driver failure during the optional crowd draw restores state, with no retries', t => {
    const { host, state, tick, check } = harness(t);
    state.fail = state.ready = true;
    t.mock.method(console, 'warn', () => {});
    primeArrival(host, drive, 'night', true);
    tick();
    primeArrival(host, drive, 'night', true);
    assert.equal(state.draws.length, 1);
    check();
});

test('changing destination retires pending links before freeing their materials', t => {
    const { host, state, tick } = harness(t);
    const r = host._renderer, compile = r.compile;
    let retired = 0, uniforms = 0;
    r.compile = function (scene) {
        const roof = scene.children.find(o => o.material?.name === 'roofs');
        roof?.material.addEventListener('dispose', () => retired++);
        compile.call(this);
    };
    primeArrival(host, {kind:'spot', city:'seattle', id:'fremont-troll'}, 'day', true);
    for (const p of r.info.programs) p.getUniforms = () => uniforms++;
    const previous = host._arrival;
    primeArrival(host, drive, 'day');
    tick();
    assert.equal(retired, 0);
    state.ready = true;
    tick();
    previous.release();
    tick();
    assert.equal(retired, 1);
    assert.equal(uniforms, 0);
    assert.equal(state.draws.length, 0);
});

test('visit preparation matches the fixed lights, batching, façade detail and path shaders', t => {
    const { host, tick, state } = harness(t);
    const r = host._renderer, compile = r.compile;
    let objects;
    r.compile = function (scene) {
        if (scene.fog) objects = [...scene.children];
        compile.call(this);
    };
    for (const [id,city,cones,points,batch] of [
        ['fremont-troll','seattle',2,0,false], ['pike-place','seattle',0,0,true],
        ['cismigiu','bucharest',1,0,false], ['old-town-lipscani','bucharest',0,3,false],
    ]) {
        const oldTown = id === 'old-town-lipscani';
        primeArrival(host, {kind:'spot',city,id}, 'day', true, { addSurfaces:oldTown ? addOldTownSurfaces : addVisitSurfaces });
        assert.equal(objects.filter(o => o.isSpotLight).length, cones);
        assert.equal(objects.filter(o => o.isPointLight).length, points);
        assert.equal(objects.some(o => o.isBatchedMesh), batch);
        const materials = objects.filter(o => o.material).map(o => o.material);
        const keys = materials.map(m => m.customProgramCacheKey());
        for (const name of ['spotGroundPaths1','spotGround2','spotRoad2','streetGrain1'])
            assert.ok(keys.includes(name + '|wxsurf4'));
        assert.equal(keys.includes('sea-water-v1'),batch);
        assert.equal(materials.some(m => m.name === 'shop-fixtures'),batch || oldTown);
        for (const key of ['old-town-shopfront-glazing-3','landmark-glass-night2','landmark-floodlit-masonry',
            'willow-sway|wxtree3','willow-sway']) assert.equal(keys.includes(key),oldTown,key);
        if (oldTown) {
            assert.ok(objects.some(o => o.isInstancedMesh && !o.instanceColor && o.material.isMeshLambertMaterial &&
                !o.material.vertexColors && o.material.customProgramCacheKey() === MeshLambertMaterial.prototype.customProgramCacheKey()));
            assert.ok(materials.some(m => m.alphaTest > 0 && m.emissiveMap && m.vertexColors));
            assert.ok(materials.some(m => m.transparent && m.side === DoubleSide && !m.depthWrite));
            assert.equal(landmarkShellMaterials().paint, undefined, 'no pitch raster on the menu');
        }
        const contact = contactMaterial();
        assert.ok(materials.some(m => m.fragmentShader === contact.fragmentShader && m.vertexShader === contact.vertexShader));
        contact.dispose();
        assert.ok(materials.find(m => m.name === 'facade-office').side === DoubleSide);
        assert.equal(keys.some(key => key.includes('-brick2|facade-finish')), city === 'seattle');
        state.ready = true;
        tick();
    }
    assert.equal(state.draws.length, 0);
});

test('a direct Seattle build draws once with ready programs and leaves late links to the scene', t => {
    const {host,state,check} = harness(t);
    const target = {kind:'spot',city:'seattle',id:'pike-place'};
    const compiled = [];
    const compile = host._renderer.compile;
    host._renderer.compile = function (scene) {
        if (scene.fog) compiled.push([...scene.children]);
        compile.call(this);
    };
    primeArrival(host, target, 'day', true);
    host._arrival.beforeBuild();
    assert.equal(state.draws.length,0);
    assert.ok(compiled[0].some(o => o.isBatchedMesh && o.material.map && !o.material.emissiveMap));
    assert.ok(compiled[0].some(o => o.isBatchedMesh && o.material.map && !o.material.emissiveMap &&
        o.material.vertexColors && o.material.side === DoubleSide));
    state.ready = true;
    host._arrival.beforeBuild();
    host._arrival.beforeBuild();
    assert.equal(state.draws.length,2);
    primeArrival(host, {...target,id:'space-needle'}, 'day', true);
    assert.equal(compiled.length,2);
    assert.ok(!compiled[1].some(o => o.isBatchedMesh && o.material.map && !o.material.emissiveMap));
    host.scene = {};
    host._arrival.beforeBuild();
    assert.equal(state.draws.length,2);
    check();
});

test('only an explicit visit selection warms the crowd and its shadow in idle time', t => {
    const {host,state,tick,check} = harness(t);
    const spot = {kind:'spot', city:'seattle', id:'fremont-troll'};
    const jobs = [];
    const original = globalThis.requestIdleCallback;
    globalThis.requestIdleCallback = cb => jobs.push(cb);
    t.after(() => {
        if (original) globalThis.requestIdleCallback = original;
        else delete globalThis.requestIdleCallback;
    });
    state.ready = true;
    primeArrival(host, spot, 'day');
    tick();
    assert.equal(jobs.length, 0);
    for (let i = 0; i < 2; i++) primeArrival(host, spot, 'day', false, {selected:true});
    assert.equal(jobs.length, 1);
    jobs.shift()();
    assert.equal(state.draws.length, 2);
    primeArrival(host, spot, 'night', false, {selected:true});
    tick();
    primeArrival(host, spot, 'night', true);
    jobs.shift()();
    assert.equal(state.draws.length, 2);
    check();
});
