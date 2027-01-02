import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { pointInPolygon } from '../src/util.js';
import { BoxGrid, undelta } from '../src/world-shared.js';
import { prepareWaterRing, prepareWaterQuery } from '../src/water-query.js';

test('Prepared water polygons preserve shorelines, holes, shared vertices and grid boundaries',()=>{
    const grid=new BoxGrid(200);
    const outer=[[-400,200],[0,200],[0,400],[400,400],[400,-200],[-400,-200]];
    const holes=[[[-50,50],[50,50],[50,-50],[-50,-50]]];
    const a={kind:'water',x0:-400,z0:-200,x1:400,z1:400,outer,holes};
    const b={kind:'water',x0:-20,z0:-20,x1:20,z1:20,outer:[[-20,20],[20,20],[20,-20],[-20,-20]],holes:[]};
    const list=[a,b];
    for(const area of list)grid.insert(area.x0,area.z0,area.x1,area.z1,area);
    const probe=prepareWaterQuery(list,grid);
    const coords=[-401,-400,-201,-200,-50,-20,-1,0,19,20,49,50,150,200,400,401];
    for(const x of coords)for(const z of coords)assert.equal(probe(x,z),
        list.some(p=>pointInPolygon(x,z,p.outer)&&!p.holes.some(h=>pointInPolygon(x,z,h))));
    assert.equal(probe(35,0),false);
    assert.equal(probe(0,0),true);
    assert.equal(prepareWaterQuery([],new BoxGrid(200))(0,0),false);
});

test('Indexed edges agree with the original predicate across every district water ring',()=>{
    let rings=0,points=0,max=0;
    const root=new URL('../data/',import.meta.url);
    for (const name of readdirSync(root).filter(f=>f.endsWith('.bin.gz'))) {
        const d=readDistrictData(new URL(name,root));
        for (const a of d.areas) if (d.areaKinds[a[0]]==='water') {
            for(const raw of a.slice(2)) {
                const r=undelta(raw,0),indexed=prepareWaterRing(r);
                rings++;max=Math.max(max,r.length);
                const check=(x,z)=>{
                    points++;
                    assert.equal(indexed(x,z),pointInPolygon(x,z,r),name+' at '+x+', '+z);
                };
                for(let i=0;i<r.length;i++){
                    const [x,z]=r[i],[u,v]=r[(i+1)%r.length];
                    check(x,z);
                    check(x+1e-7,z-1e-7);
                    check(x-1e-7,z+1e-7);
                    check((x+u)*.5,(z+v)*.5);
                    check(u,z);
                }
            }
        }
    }
    assert.ok(rings>100 && max>1000 && points>20000);
});

test('Flat or repeatedly folding boundaries use the same odd/even rule',()=>{
    const stripe=Array.from({length:321},(_,i)=>[i*.5,(i%2)*200]);
    for(const p of [stripe,stripe.map(([x])=>[x,0])]){
        const indexed=prepareWaterRing(p);
        for(let x=-1;x<=162;x+=.5)for(const z of [-.1,0,.1,50,100,199,200])
            assert.equal(indexed(x,z),pointInPolygon(x,z,p));
    }
});
