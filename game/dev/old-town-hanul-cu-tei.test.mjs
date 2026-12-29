import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { polyArea } from '../src/spots/kit.js';
import { collideBuildings } from '../src/world-collide.js';
import { prepareTei } from '../src/spots/scenes/old-town-hanul-cu-tei.js';
import { localAssets } from './spot-test-assets.mjs';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json', import.meta.url)));
const inn = data => data.buildings.find(b => b.id === 'r19931391');
const links = ['w658009188','w658009189','w658009190'];

test('the custom inn requires the reviewed geometry and both mapped tunnels', () => {
    const data = read(), b = inn(data);
    const ctx = { data, skipBuildings:new Set(), exclude:[] };
    for (const edit of [{holes:[]},{lv:2},{minH:1},{poly:b.poly.slice(1)}]) {
        assert.equal(prepareTei(ctx,{...b,...edit}),undefined);
    }
    for (const link of links) {
        ctx.data = {...data,ways:data.ways.filter(w=>w.id!==link)};
        assert.equal(prepareTei(ctx,b),undefined);
    }
    assert.equal(ctx.skipBuildings.size,0);
    assert.equal(ctx.exclude.length,0);
});

test('Lipscani to Blănari is open through Hanul cu Tei in cached and fresh scenes', async t => {
    localAssets(t);
    for (const warm of [true,false]) {
        const data = read(), b = inn(data);
        if (!warm) delete data.buildingGeometry;
        const visit = await loadSpot('old-town-lipscani',null,{data});
        try {
            const {ctx,ground,colliders,scene} = visit;
            assert.equal(ctx.extras.buildings.sourceGeometry.cacheHit,warm);
            const parts = colliders.filter(c=>c.source===b.id);
            assert.equal(parts.length,4);
            assert.equal(parts.filter(c=>c.passageCeiling).length,2);
            const area = ring => Math.abs(polyArea(ring));
            const built = parts.reduce((sum,c)=>sum+area(c.poly),0);
            assert.ok(Math.abs(built-area(b.poly)+area(b.holes[0]))<.001);
            const group = scene.getObjectByName('hanul-cu-tei');
            assert.ok(group && group.children.length<=10);
            group.updateWorldMatrix(true,true);
            const hit = (x,z) => collideBuildings(colliders,x,z,.34,ground.walkTop(x,z));
            for (const id of links) {
                const [a,b]=data.ways.find(w=>w.id===id).pts;
                const dir=new Vector3(b[0]-a[0],0,b[1]-a[1]),dist=dir.length();
                for (const offset of [-.33,0,.33]) {
                    for(let i=0;i<=Math.ceil(5*dist);i++) {
                        const t=i/Math.ceil(5*dist);
                        const x=a[0]+offset+dir.x*t,z=a[1]+dir.z*t;
                        assert.ok(!hit(x,z),id+' '+[x,z]);
                    }
                }
                const origin=new Vector3(a[0],ground.walkTop(...a)+1.63,a[1]);
                const ray=new Raycaster(origin,dir.normalize(),0,dist);
                assert.equal(ray.intersectObject(group,true).length,0,id);
            }
            for(const x of [207,214])assert.ok(hit(x,-90));
            const boards=ctx.extras.outerVenueSigns.signs;
            for (const id of ['n1814904274','n10775260926','n10775260927','n10775438987',
                'n10775962189','n10775962190','n10775962192','n10775962193']) {
                assert.equal(boards.filter(q=>q.source===id).length,1,id);
                assert.ok(!ctx.extras.sourceFrontages.signs.some(q=>q.source===id));
            }
        } finally {visit.dispose();}
    }
});
