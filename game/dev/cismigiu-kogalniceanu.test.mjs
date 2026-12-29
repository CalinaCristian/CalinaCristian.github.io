import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { carriagewayTest } from '../src/spots/osm.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { addKogalniceanu, kogalniceanuBackdrop } from '../src/spots/scenes/cismigiu-kogalniceanu.js';
import { localAssets } from './spot-test-assets.mjs';

const id='w170814767';
const raw=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const data=spotHeightData(raw);
const b=data.buildings.find(b=>b.id===id);
const v=data.buildingGeometry.volumes.find(v=>v.source===id);

function draw(scene,skipBuildings=new Set(),geometryCache=data.buildingGeometry) {
    const tables=[];
    let group;
    const ctx={data:scene,skipBuildings,extras:{buildings:{geometryCache}},
        ground:{heightAt:()=>.58},onRoad:carriagewayTest(data),
        box(...args){ tables.push(args); },add(g){ group=g; }};
    addKogalniceanu(ctx);
    return {group,tables,bays:ctx.extras.shopBays};
}

test('Kogălniceanu uses the surveyed corner without replacing the source footprint or roof', t=>{
    localAssets(t);
    const source=structuredClone(b), volume=structuredClone(v);
    const backdrop=kogalniceanuBackdrop(data);
    assert.equal(b.inventoryPin,2551);
    assert.equal(v.roofTop-v.datum,16);
    assert.equal(backdrop.buildingGeometry,data.buildingGeometry);
    data.buildings.forEach((item,i)=>{
        if (item===b) assert.deepEqual(backdrop.buildings[i],{...item,k:'residential'});
        else assert.equal(backdrop.buildings[i],item);
    });
    const {group,tables,bays}=draw(data);
    assert.deepEqual(b,source);
    assert.deepEqual(v,volume);
    assert.equal(group.userData.sourceId,id);
    assert.equal(group.children.length,2);
    let tris=0;
    for (const m of group.children) {
        assert.equal(m.castShadow,false);
        assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
        assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite));
        tris+=m.geometry.index.count/3;
    }
    assert.ok(tris<=3500);
    assert.deepEqual(bays.map(bay=>bay.slot),[0,0,1,0]);
    assert.ok(bays.every(bay=>bay.fixedLayout && bay.framed && bay.width>0));
    assert.equal(tables.length,2);

    // Test every mapped face around the bend from the pavement side. The
    // projecting details must be continuous and stay outside the host volume.
    for (let i=9;i<=20;i++) {
        const [x,z]=b.poly[i], [X,Z]=b.poly[i+1];
        const n=new Vector3(z-Z,0,X-x).normalize();
        // At the concave eastern joint the mitre trims the last facet
        // short of its centreline at canopy depth. Sample its inner third.
        const t=i===20 ? .28 : .5;
        function projection(y) {
            const eye=new Vector3(x+t*(X-x),v.datum+y,z+t*(Z-z)).addScaledVector(n,2);
            const hit=new Raycaster(eye,n.clone().negate(),0,2).intersectObject(group)[0];
            assert.ok(hit,'missing surface at edge '+i+' height '+y);
            return 2-hit.distance;
        }
        assert.ok(Math.abs(projection(7.86)-1.016)<.001);
        assert.ok(Math.abs(projection(3.35)-.402)<.001);
        assert.ok(projection(4.65)<.18);
        assert.ok(Math.abs(projection(2.11)-1.225)<.02);
    }
});

test('Kogălniceanu keeps the generic frontage on unrelated or superseded records',()=>{
    for (const patch of [{inventoryPin:2550},{estimatedHeight:15},{estimatedRoof:'flat'},{reviewedFloors:4},
        {part:true},{h:14},{lv:5},{roofH:3},{shop:'bakery'},{c:'#eeeeee'},{mat:'brick'},
        {poly:b.poly.slice().reverse()}]) {
        const scene={...data,buildings:[{...b,...patch}]};
        assert.equal(kogalniceanuBackdrop(scene),scene);
        assert.equal(draw(scene).group,undefined);
    }
    const elsewhere={...data,id:'buc-parliament'};
    assert.equal(kogalniceanuBackdrop(elsewhere),elsewhere);
    assert.equal(draw(elsewhere).group,undefined);
    assert.equal(draw(data,new Set([id])).group,undefined);
    assert.equal(draw(data,new Set(),{volumes:[{...v,roofTop:v.roofTop+.5}]}).group,undefined);
});
