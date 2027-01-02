import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { yardFront, yardFitsWalls, yardElevation } from '../src/mosilor-yard.js';
import { addMosilorYard, addBaiaCorner } from '../src/spots/scenes/mosilor-yard.js';
import { baiaFront, emitBaia } from '../src/baia-corner.js';
import { burgheleaHouse } from '../src/burghelea.js';
import { romulusHouse } from '../src/romulus.js';
import { rieberGates } from '../src/romulus-arches.js';
import { daciaWall } from '../src/dacia.js';
import { golescuFront } from '../src/golescu.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { signedArea } from '../src/world-shared.js';

const visit=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const key='bucharest-unirii';
const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
const source=(d,sourceId)=>{
    const i=d.buildingIds.indexOf(sourceId), r=d.buildings[i], roofProfile=d.buildingRoofProfiles[i];
    return {i,sourceId,roofProfile,ring:d.buildingFootprints[i],flags:r[5],levels:r[6],
        heightSourceCode:d.buildingInfo[i*5+4],h:roofProfile.totalM};
};
const heights={w1472489656:6,w1410523444:7,w1410523443:7,w863531364:8,w863531365:8,w863531366:12,w179954215:6};

function checkGeometry(geometry) {
    const pos=geometry.attributes.position, normals=geometry.attributes.normal;
    assert.ok(pos.array.every(Number.isFinite)&&normals.array.every(Number.isFinite));
    const faces=new Set();
    for(let i=0;i<geometry.index.count;i+=3){
        const indices=geometry.index.array.subarray(i,i+3);
        const points=Array.from(indices,j=>[pos.getX(j),pos.getY(j),pos.getZ(j)].join());
        const key=points.sort().join('|');
        assert.equal(new Set(points).size,3,key);
        assert.ok(!faces.has(key),'duplicate '+key);
        faces.add(key);
    }
}

test('street front bindings require unchanged exposed OSM segments and preserve the roof and outline',()=>{
    const bRecs=Object.keys(heights).map(id=>source(data,id));
    const pristine=bRecs.map(b=>structuredClone(b.ring));
    applyBuildingReview({key,bRecs});
    const mb=new MeshBuilder(true);
    let gates=0;
    for(const b of bRecs){
        const {sourceId:id,h,ring,roofProfile}=b;
        assert.equal(h,heights[id],id);
        const top=roofProfile.eavesM,site=yardFront(id,ring,h,true);
        assert.ok(site,id);
        const bands=ring.map(()=>[{t0:0,t1:1,y0:.18,y1:top}]);
        assert.ok(yardFitsWalls(site,bands,.18,top,0),id);
        bands[site.start][0].t1=.5;
        assert.equal(yardFitsWalls(site,bands,.18,top,0),false);
        assert.equal(yardFront(id,ring,h+1,true),undefined);
        const moved=structuredClone(ring);
        moved[site.start][1]+=.75;
        assert.equal(yardFront(id,moved,h,true),undefined);
        const start=mb.ic;
        for(let j=0;j<site.points.length-1;j++){
            const k=site.start+j, a=ring[k],z=ring[(k+1)%ring.length],v=mb.vc;
            const gate=yardElevation(mb,id,ring,k,.18,0,top,rgb(WALL_TONES[id]));
            const outward=signedArea(ring)>0 ? -1 : 1;
            const length=Math.hypot(z[1]-a[1],z[0]-a[0]);
            let outside=0;
            for(let t=v;t<mb.vc;t++){
                const d=((mb.p[t*3+2]-a[1])*(z[0]-a[0])-(mb.p[t*3]-a[0])*(z[1]-a[1]))*outward/length;
                if(d>.015)outside++;
            }
            assert.ok(outside>(mb.vc-v)*.5,id+' visible side of edge '+k);
            if(gate){
                assert.equal(id,'w1410523444');
                assert.ok(Math.abs(signedArea(gate))<.65 && Math.abs(signedArea(gate))>.5);
                gates++;
            }
        }
        assert.ok(mb.ic-start>150,id);
    }
    assert.equal(gates,1);
    assert.deepEqual(bRecs.map(b=>b.ring),pristine);
    assert.ok(mb.ic/3<15000,mb.ic/3);
    checkGeometry(mb.build());
});

test('visit adds a single batch and a gate, leaves original cached volume membership intact',()=>{
    const volumes=visit.buildingGeometry.volumes.filter(v=>heights[v.source]);
    const scene=()=>{
        const meshes=[],colliders=[];
        addMosilorYard({data:visit,extras:{buildings:{geometryCache:{volumes}}},skipBuildings:new Set(),
            add:m=>meshes.push(m),colliders});
        return {meshes,colliders};
    };
    const before=structuredClone(volumes),{meshes,colliders}=scene();
    assert.equal(meshes.length,1);
    assert.deepEqual(meshes[0].userData.sourceIds.sort(),['w1410523443','w1410523444','w1472489656']);
    assert.equal(colliders.length,1);
    assert.ok(Math.abs(signedArea(colliders[0].poly))<.65);
    assert.deepEqual(volumes,before);
    checkGeometry(meshes[0].geometry);
    volumes.find(v=>v.source==='w1410523444').surface.walls[12]=[];
    assert.equal(scene().colliders.length,0);
});

test('Baia de Fier elevations fit the two shop footprints, guard the roofline and use one visit mesh',()=>{
    const ids=['w658582898','w658582902'];
    const bRecs=ids.map(id=>source(data,id));
    applyBuildingReview({key,bRecs});
    const mb=new MeshBuilder(true);
    for (const b of bRecs) {
        const top=b.roofProfile.eavesM;
        const s=baiaFront(b.sourceId,b.ring,b.h,top,null,0,true);
        assert.ok(s && s.parapet<b.h && s.parapet>top);
        assert.equal(baiaFront(b.sourceId,b.ring,b.h,top+1,null,0,true),undefined);
        assert.equal(baiaFront(b.sourceId,b.ring.slice().reverse(),b.h,top,null,0,true),undefined);
        emitBaia(mb,s,b.ring,0,4.38,rgb(WALL_TONES[b.sourceId]));
    }
    const drive=mb.build(),pos=drive.attributes.position;
    checkGeometry(drive);
    assert.ok(drive.index.count/3<4000);
    for(let i=0;i<pos.count;i++)assert.ok(pos.getY(i)>4.2 && pos.getY(i)<13);
    const volumes=structuredClone(visit.buildingGeometry.volumes.filter(v=>ids.includes(v.source)));
    const before=structuredClone(volumes);
    const meshes=[];
    const ctx={data:visit,extras:{buildings:{geometryCache:{volumes}}},skipBuildings:new Set(),add:m=>meshes.push(m)};
    addBaiaCorner(ctx);
    assert.deepEqual(volumes,before);
    assert.equal(meshes.length,1);
    assert.deepEqual(meshes[0].userData.sourceIds.sort(),ids);
    checkGeometry(meshes[0].geometry);
    assert.equal(meshes[0].geometry.index.count,drive.index.count);
    volumes.find(v=>v.source===ids[1]).surface.walls[3]=[];
    ctx.skipBuildings.add(ids[0]);
    addBaiaCorner(ctx);
    assert.equal(meshes.length,1);
});

test('Burghelea and Constantinescu keep their original plans and street-specific roof heights',()=>{
    const bRecs=['w178706155','w227681188'].map(k=>source(data,k));
    const plans=bRecs.map(b=>structuredClone(b.ring));
    applyBuildingReview({key,bRecs,buildingSourceTags:data.buildingSourceTags});
    const mb=new MeshBuilder(true);
    for(const b of bRecs){
        const tone=rgb(WALL_TONES[b.sourceId]);
        assert.equal(burgheleaHouse({...b,passages:[{}]},mb,tone,.18),undefined);
        assert.equal(burgheleaHouse({...b,ring:b.ring.slice().reverse()},mb,tone,.18),undefined);
        const roof=burgheleaHouse(b,mb,tone,.18);
        assert.ok(roof && roof.faces.length);
        const high=Math.max(...roof.faces.flat().map(v=>v[1]));
        assert.ok(Math.abs(b.h-high)<.0001);
        if(b.sourceId==='w178706155'){
            assert.equal(roof.heightAt(732.377,-590.689),15.35);
            assert.ok(roof.heightAt(733,-581)<=10 && roof.heightAt(733,-581)>=8.65);
            assert.equal(roof.colours.length,roof.faces.length);
        }
    }
    assert.deepEqual(bRecs.map(b=>b.ring),plans);
    assert.ok(mb.ic/3<8500);
    checkGeometry(mb.build());
});

test('Dacia keeps the retail band at 23 and the former Boema frontage closed',()=>{
    const key='bucharest-romana',d=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    for(const [id,k,h,base,shop] of [['w206361373',3,13,4.38,true],['w378139122',1,6,.18,false]]){
        const b=source(d,id),mb=new MeshBuilder(true),tone=rgb(WALL_TONES[id]);
        applyBuildingReview({key,bRecs:[b],buildingSourceTags:d.buildingSourceTags});
        assert.equal(b.h,h);
        if(!shop)assert.ok(b.reviewedNoShopfront);
        for(const patch of [{assembly:true},{minH:2},{sourceColour:true},{h:h+.1},{ring:b.ring.slice().reverse()}])
            assert.equal(daciaWall({...b,...patch},k,mb,tone,base,shop),false);
        assert.equal(daciaWall(b,k+1,mb,tone,base,shop),false);
        assert.equal(daciaWall(b,k,mb,tone,base,!shop),false);
        assert.equal(mb.ic,0);
        assert.ok(daciaWall(b,k,mb,tone,base,shop));
        assert.ok(mb.ic/3<1200);
        const geo=mb.build();
        checkGeometry(geo);
        geo.computeBoundingBox();
        assert.ok(geo.boundingBox.min.y>=base-.001 && geo.boundingBox.max.y<=b.roofProfile.eavesM+.001);
    }
});

test('archive gates use the original two gaps and give road surfaces priority',()=>{
    const bRecs=['w162570065','w187078765','w541428915'].map(id=>source(data,id));
    applyBuildingReview({key,bRecs,buildingSourceTags:data.buildingSourceTags});
    const mb=new MeshBuilder(), colliders=[];
    const draw=road=>rieberGates(bRecs,()=>({solid:mb}),colliders,g=>[g.x,g.z],road);
    assert.equal(draw(()=>true),0);
    assert.equal(colliders.length,0);
    const cost=draw(()=>false);
    assert.ok(cost>0 && cost<1800);
    assert.deepEqual(colliders.map(c=>Math.round(2*c.hw*10)),[46,24]);
    assert.ok(colliders.every(c=>c.kind==='gate' && c.h>4 && c.h<7 && c.prop));
    checkGeometry(mb.build());
});

test('Romulus street fronts follow their original OSM edges and the Valaori lean-to falls away from the street',()=>{
    const ids=['w242107741','w863531359','w1065602536','w264418021','w256329871',
        'w162570065','w178837511','w418249643','w541428914'];
    const bRecs=ids.map(id=>source(data,id)), mb=new MeshBuilder(true);
    const before=bRecs.map(b=>structuredClone(b.ring));
    applyBuildingReview({key,bRecs,buildingSourceTags:data.buildingSourceTags});
    assert.deepEqual(bRecs.map(b=>b.h),[12,5,18,7,5,14,9,4,8]);
    assert.ok(bRecs[5].reviewedNoShopfront);
    assert.equal(bRecs[5].flags&1,0);
    assert.deepEqual(bRecs.map(b=>b.levels),[4,1,6,2,1,3,2,1,2]);
    const frontage=bRecs[1];
    assert.ok(frontage.reviewedOpenNormal[1]<-.99,'no garden fence across the Valaori door');
    const measured=source(data,frontage.sourceId);
    applyBuildingReview({key,bRecs:[measured],buildingSourceTags:{[measured.sourceId]:{'roof:direction':'270'}}});
    assert.equal(measured.reviewedHeight,undefined);
    assert.equal(measured.reviewedOpenNormal,undefined);
    for(const b of bRecs){
        assert.ok(WALL_TONES[b.sourceId]);
        const tone=rgb(WALL_TONES[b.sourceId]), initial=mb.ic;
        for(const patch of [{ring:b.ring.slice().reverse()},{minH:3},{h:b.h+1},{holes:[b.ring]},{assembly:true},{overlapCut:true}]){
            assert.equal(romulusHouse({...b,...patch},mb,tone,.18),undefined);
        }
        assert.equal(initial,mb.ic);
        if(b===bRecs[5])assert.ok(mb.ic/3<12500);
        const roof=romulusHouse(b,mb,tone,.18);
        if(bRecs.indexOf(b)>=5)assert.ok((mb.ic-initial)/3<3200);
        assert.ok(roof?.faces.length,b.sourceId);
        assert.ok(mb.ic>initial,b.sourceId);
        if(b.sourceId==='w863531359'){
            const front=roof.heightAt(504,-278.5), back=roof.heightAt(504,-270.5);
            assert.ok(front>4.9 && back<3.86);
        }
    }
    assert.deepEqual(bRecs.map(b=>b.ring),before);
    assert.ok(mb.ic/3<16000);
    checkGeometry(mb.build());
});

test('Golescu upper lights leave the shop band open and respect changed OSM measurements',()=>{
    const id='w1229725857',key='bucharest-romana';
    const d=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    const b=source(d,id),mb=new MeshBuilder(true),tone=rgb(WALL_TONES[id]);
    b.shopFaces=[true,true,false,false,false];
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:d.buildingSourceTags});
    assert.equal(golescuFront({...b,h:15},mb,.18,tone),undefined);
    assert.equal(golescuFront({...b,shopFaces:[false]},mb,.18,tone),undefined);
    assert.equal(golescuFront(b,mb,.18,tone),3.14);
    const g=mb.build();
    checkGeometry(g);
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.y>3.29 && g.boundingBox.max.y<b.h);
});

test('Albac aerial review flattens only inferred roofs and preserves height provenance in both chapters',()=>{
    for (const district of ['romana','floreasca']){
        const key='bucharest-'+district;
        const d=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
        const b=source(d,'w1189550032'), h=b.h, provenance=b.roofProfile.heightSource;
        applyBuildingReview({key,bRecs:[b]});
        assert.deepEqual([b.h,b.roofProfile.eavesM,b.roofProfile.riseM,b.roofProfile.shape],[h,h,0,'flat']);
        assert.equal(b.roofProfile.heightSource,provenance);
        assert.ok(!b.reviewedHeight);
        const original=source(d,b.sourceId),roof=structuredClone(original.roofProfile);
        applyBuildingReview({key,bRecs:[original],buildingSourceTags:{[b.sourceId]:{'roof:shape':'pyramidal'}}});
        assert.deepEqual(original.roofProfile,roof);
    }
});
