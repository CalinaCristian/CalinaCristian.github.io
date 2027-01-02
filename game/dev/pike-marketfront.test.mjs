import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSpot } from '../src/spots/index.js';
import { collide } from '../src/spots/walker.js';
import { prepareMarketFront } from '../src/spots/scenes/pike-marketfront.js';
import { localAssets } from './spot-test-assets.mjs';
const read=()=>JSON.parse(readFileSync(new URL('../data/spots/pike-place.json',import.meta.url)));
const ids=['w184870424','w495805538','w495805540','w495805541','w495805546','w495805547','w495805548'];

test('MarketFront requires the seven related rings, stair arms, orientation and tenants',()=>{
    const data=read(), get=(d,o=true)=>prepareMarketFront({data:d,skipBuildings:new Set()},o);
    const plan=get(data);
    assert.deepEqual(plan.parts.map(b=>b.id),ids);
    assert.equal(get(data,false),undefined);
    assert.equal(get({...data,id:'fremont-troll'}),undefined);
    for(const part of plan.parts) {
        const changed=[...data.buildings];
        changed[changed.indexOf(part)]={...part,h:5};
        assert.equal(get({...data,buildings:changed}),undefined);
        changed[data.buildings.indexOf(part)]={...part,poly:part.poly.toReversed()};
        assert.equal(get({...data,buildings:changed}),undefined);
    }
    for(const id of Object.keys(plan.paths)) assert.equal(get({...data,ways:data.ways.filter(w=>w.id!==id)}),undefined);
    for(const id of plan.shops) assert.equal(get({...data,pois:data.pois.filter(p=>p.id!==id)}),undefined);
});

test('MarketFront connects both stair branches to Overlook Walk and retains all three shops',async t=>{
    localAssets(t);
    const data=read(), visit=await loadSpot(data.id,null,{data});
    try {
        const {ground,colliders,extras,skipBuildings}=visit.ctx;
        const {porch,landing,fork,upper,bridge}=extras.marketFront;
        assert.deepEqual(extras.marketFront.ids,ids);
        for(const id of ids) {
            assert.ok(skipBuildings.has(id));
            assert.ok(!extras.buildings.sourceMembers.some(m=>m.source===id));
        }
        for(const name of ['Old Stove Brewing Co.','Indi Chocolate','Honest Biscuits'])
            assert.deepEqual(extras.shops.rows.filter(s=>s.name===name),[{hero:true,name}]);
        const group=visit.scene.getObjectByName('marketfront');
        let triangles=0;
        for(const mesh of group.children) {
            assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
            triangles+=mesh.geometry.index.count/3;
        }
        t.diagnostic(triangles+' triangles in '+group.children.length+' batches');
        const path=id=>data.ways.find(w=>w.id===id).pts;
        const walk=(route,y)=>{
            for(let i=1;i<route.length;i++) {
                const a=route[i-1],b=route[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.086);
                for(let j=0;j<=n;j++) {
                    const [x,z]=a.map((v,k)=>v+(b[k]-v)*j/n);
                    const next=ground.groundAt(x,z,y), hit=collide(colliders,x,z,.32,next+.19);
                    assert.ok(Math.abs(y-next)<.19,`step at ${x},${z} from ${y} to ${next}`);
                    assert.ok(!hit,`obstacle at ${x},${z}: ${JSON.stringify(hit?.hit)}`);
                    y=next;
                }
            }
            return y;
        };
        const routes=[
            [[...path('w1233097252'),...path('w1256939001').slice(1),...path('w495805537').slice(2,5).toReversed(),...path('w495805534').slice(1)],bridge,porch],
            [[...path('w495805545'),...path('w495805535').slice(1)],porch,landing],
            [path('w495805536'),landing,fork],
            [[...path('w495805543'),path('w495805542')[1],path('w495805528')[1],
                path('w495805531')[1],...path('w495805529').slice(1)],fork,upper],
            [[...path('w495805544'),...path('w495805530').slice(1,3)],fork,upper],
        ];
        for (const [route,start,end] of routes) {
            assert.ok(Math.abs(walk(route,start)-end)<.19);
            assert.ok(Math.abs(walk(route.toReversed(),end)-start)<.19);
        }
        assert.equal(extras.buildings.sourceGeometry.cacheHit,true);
    } finally {visit.dispose();}
});
