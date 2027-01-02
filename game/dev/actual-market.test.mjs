import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder } from '../src/geobuild.js';
import { insideRing } from '../src/building-parts.js';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { actualMarketPlan, drawActualMarket } from '../src/actual-market.js';

const data=readDistrictData(new URL('../data/bucharest-unirii.bin.gz',import.meta.url));
const recs=Object.entries(data.buildingFootprints).map(([i,ring])=>({ring,sourceId:data.buildingIds[i]}));
const offRoad=()=>false;
const plan=actualMarketPlan(recs,offRoad);
const mb=new MeshBuilder(), signs=[];
const count=drawActualMarket(mb,plan,(...args)=>signs.push(args));
const mesh=new Mesh(mb.build(),new MeshBasicMaterial());
const [[x,z],[X,Z]]=plan.ring, width=Math.hypot(X-x,Z-z), u=(X-x)/width, v=(Z-z)/width;
const point=(a,y,d)=>new Vector3(x+u*a-v*d,y,z+v*a+u*d);
const ray=(a,y)=>new Raycaster(point(a,y,2),new Vector3(v,0,-u)).intersectObject(mesh,false);
const depth=(a,y)=>2-ray(a,y)[0].distance;
const near=(a,b,t=.002)=>assert.ok(Math.abs(a-b)<t,`${a} should be within ${t} of ${b}`);

test('only insert the annex into the observed gap when both anchors and street clearance match',()=>{
    const [s,n]=['w418249649','w178837511'].map(id=>recs.find(b=>b.sourceId===id));
    assert.ok(insideRing([566.8,-542.6],plan.ring));
    assert.ok(insideRing(plan.c,plan.ring));
    near(width,10.137,.005);
    assert.equal(actualMarketPlan([n],offRoad),null);
    for(const invalid of [{skip:true},{minH:3},{overlapCut:true},{holes:[s.ring]},
        {passages:[{}]},{ring:s.ring.map(([x,z],i)=>[x+(i?0:.1),z])}]) {
        assert.equal(actualMarketPlan([{...s,...invalid},n],offRoad),null);
    }
    const competing={ring:[[567,-543],[568,-543],[568,-544],[567,-544]]};
    assert.equal(actualMarketPlan([s,n,competing],offRoad),null);
    const canopy=point(width*.5,0,.94);
    assert.equal(actualMarketPlan([s,n],(x,z,r)=>Math.hypot(x-canopy.x,z-canopy.z)<r),null);
    assert.deepEqual(actualMarketPlan([s,n],offRoad),plan);
});

test('the annex, steps and canopy clear neighbouring walls and the packed street',()=>{
    const nearBuildings=recs.filter(b=>b.ring?.some(([x,z])=>Math.hypot(x-569,z+543)<23));
    assert.ok(nearBuildings.some(b=>b.sourceId==='w178837519'));
    const geo=mesh.geometry, pos=geo.attributes.position, idx=geo.index.array;
    assert.equal(count,idx.length/3);
    assert.ok(count<3400);
    near(geo.boundingBox.min.y,.18);
    near(geo.boundingBox.max.y,4.18);
    const rp=data.roadNodePositions;
    const [a,b]=data.roads[102].slice(10);
    const [ax,az]=rp.slice(2*a,2*a+2), [bx,bz]=rp.slice(2*b,2*b+2);
    near(ax,584.67,.02);
    near(bz,-529.7,.02);
    const length=Math.hypot(bx-ax,bz-az);
    const faces=new Set();
    for(let i=0;i<pos.count;i++) {
        const [x,y,z]=[pos.getX(i),pos.getY(i),pos.getZ(i)];
        assert.ok([x,y,z].every(Number.isFinite));
        assert.ok(Math.abs((x-ax)*(bz-az)-(z-az)*(bx-ax))/length>5.5);
        for (const o of nearBuildings) assert.ok(!insideRing([x,z],o.ring),o.sourceId);
    }
    for(let i=0;i<idx.length;i+=3) {
        const vertices=Array.from(idx.slice(i,i+3),k=>new Vector3().fromBufferAttribute(pos,k));
        const key=vertices.map(p=>p.toArray().join()).sort().join('|');
        assert.ok(!faces.has(key),'Duplicate '+key);
        faces.add(key);
        const [p,q,r]=vertices;
        assert.ok(q.sub(p).cross(r.sub(p)).lengthSq()>1e-12,'Degenerate '+key);
    }
});

test('both windows reveal stock and the raised entrance looks past the front displays',()=>{
    near(depth(.95,1.67),-.91);    // left rack
    near(depth(5.54,1.65),-5.262); // rear rack
    near(depth(8.66,1.21),-.865);  // cooler through low right hatch
    near(depth(1.29,.79),.043);   // left plinth
    near(depth(5.37,.24),.678);   // tiled riser
    near(depth(5.45,.43),.352);
    near(depth(4.03,1.84),.017);  // jamb
    for(let a=.063;a<width;a+=.239) for(let y=.25;y<3.48;y+=.241)
        assert.ok(ray(a,y).length,`Unclosed shop at ${a}, ${y}`);
    assert.deepEqual(signs.map(s=>s[0].replaceAll('\u00a0',' ')),
        ['ACTUAL MARKET','P-ța Sf. Ștefan nr.17','NON STOP','ACTUAL','Chio','Chio']);
    for (const [,sx,sz,yaw,w,h,y] of signs) {
        near(Math.sin(yaw),-v);
        near(Math.cos(yaw),u);
        const d=(sz-z)*u-(sx-x)*v;
        assert.ok(w>0 && h>0 && y>2.79 && y<3.76);
        assert.ok(d>depth((sx-x)*u+(sz-z)*v,y),'Sign covered by fascia');
    }
});
