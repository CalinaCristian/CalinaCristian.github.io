import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { Ground } from '../src/spots/ground.js';
import { inPoly } from '../src/spots/kit.js';
import { spotHeightData, spotWallColour } from '../src/spots/wall-review.js';
import { addReginaService } from '../src/spots/scenes/regina-service.js';
import { localAssets } from './spot-test-assets.mjs';

const id='w287227484';
const raw=JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json',import.meta.url)));
const b=raw.buildings.find(q=>q.id===id), ground=new Ground(raw.terrain);
const [v,...others]=raw.buildingGeometry.volumes.filter(q=>q.source===id);
const data=spotHeightData({...raw,buildings:[b]});

function draw(row=b,volume=v,scene=data,skip=[]) {
    const groups=[],aprons=[];
    addReginaService({data:{...scene,buildings:[row]},skipBuildings:new Set(skip),ground,
        extras:{buildings:{geometryCache:{volumes:[volume]}}},
        painter:{poly:(...args)=>aprons.push(args)},add:g=>groups.push(g)});
    return {group:groups[0],apron:aprons[0]};
}

test('The Regina Maria finish keeps the unmeasured height and leaves four faces alone',t=>{
    localAssets(t);
    assert.equal(others.length,0);
    assert.equal(data.buildings[0],b);
    assert.equal(spotWallColour(b),'#74695f');
    assert.ok(Math.abs(v.h-v.datum-8)<.001 && v.h===v.roofTop);
    const {group,apron:[lot,,finish]}=draw();
    assert.equal(group.children.length,1);
    assert.equal(group.children[0].castShadow,false);
    assert.ok(group.children[0].geometry.index.count/3<300);
    assert.equal(finish,'asphalt');
    assert.ok(inPoly(-102,615,lot) && !inPoly(-104,622,lot));
    for(const a of Object.values(group.children[0].geometry.attributes))assert.ok(a.array.every(Number.isFinite));
    const sample=(i,y,u)=>{
        const a=b.poly[(i+1)%6], p=b.poly[i];
        const side=new Vector3(p[0]-a[0],0,p[1]-a[1]);
        const n=new Vector3(-side.z,0,side.x).normalize();
        const o=new Vector3(a[0],v.datum+y,a[1]).addScaledVector(side,u==null ? .5 : u/side.length());
        return new Raycaster(o.addScaledVector(n,2),n.negate(),0,2).intersectObject(group)[0];
    };
    for(let i=0;i<6;i++)assert.equal(!!sample(i,4),i===0 || i===5);
    const wall=b.poly[0], y=ground.heightAt(wall[0]-.15-3.65*5.4/Math.hypot(5.4,14.5),
        wall[1]+3.65*14.5/Math.hypot(5.4,14.5))-v.datum;
    assert.ok(sample(5,y+2.98,3.65).distance<.85);
    assert.ok(sample(5,y+1.5,3.65).distance>1.85);
});

test('The service frontage yields to revised tags, footprints, or cache changes',t=>{
    localAssets(t);
    for(const patch of [{h:9},{lv:2},{k:'house'},{part:true},{minH:1},{c:'red'},{roof:'flat'},
        {estimatedHeight:9},{reviewedFloors:3},{poly:[[-112.4,619.3],...b.poly.slice(1)]}]){
        assert.equal(draw({...b,...patch}).group,undefined);
    }
    assert.equal(draw(b,{...v,roofTop:v.h+.2}).group,undefined);
    assert.equal(draw(b,v,{...data,id:'buc-old-town'}).group,undefined);
    assert.equal(draw(b,v,data,[id]).group,undefined);
    const {group,apron}=draw(b,v,{...data,ways:[]});
    assert.ok(group);
    assert.equal(apron,undefined);
});
