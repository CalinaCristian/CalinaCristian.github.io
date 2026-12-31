import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { emitVineri } from '../src/sfanta-vineri.js';
import { emitTitulescu } from '../src/titulescu.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { TILE } from '../src/world-shared.js';

const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
function packed(sourceId) {
    const i=data.buildingIds.indexOf(sourceId), row=data.buildings[i], p=data.buildingRoofProfiles[i];
    const b={sourceId,i,levels:row[6],flags:row[5],minH:row[2]/10,h:p.totalM,roofProfile:p,
        heightSourceCode:data.buildingInfo[i*5+4],ring:data.buildingFootprints[i],holes:data.buildingHoleFootprints[i] || []};
    applyBuildingReview({key:'bucharest-grozavesti',bRecs:[b]});
    return b;
}
function check(mesh,lo,hi) {
    assert.ok(mesh.p.subarray(0,3*mesh.vc).every(Number.isFinite));
    assert.ok(mesh.u.subarray(0,2*mesh.vc).every(Number.isFinite));
    for(let i=1;i<mesh.vc*3;i+=3) assert.ok(mesh.p[i]>=lo-.001 && mesh.p[i]<=hi+.001);
    for(let i=0;i<mesh.ic;i+=3) {
        const v=mesh.i[i]*3;
        const vec=j=>[0,1,2].map(k=>mesh.p[3*mesh.i[i+j]+k]-mesh.p[v+k]);
        const [x,y,z]=vec(1), [a,b,c]=vec(2);
        assert.ok(Math.hypot(y*c-z*b,z*a-x*c,x*b-y*a)>1e-7,'collapsed triangle');
    }
}

test('Sfânta Vineri Nouă has three individual crowns on a continuous roof',()=>{
    const b=packed('w77954940'), mesh=new MeshBuilder(true), trim=new MeshBuilder();
    const draw=r=>emitVineri(r,mesh,trim,rgb(WALL_TONES[b.sourceId]));
    for(const change of [{sourceId:'w1'},{h:18},{reviewedHeight:false},{holes:[[]]},
        {ring:[...b.ring].reverse()},{assembly:true},{minH:2},{sourceRoofColour:'#445566'}])
        assert.equal(draw({...b,...change}),null);
    assert.equal(mesh.ic+trim.ic,0);
    const roof=draw(b);
    assert.equal(roof.faces.length,b.ring.length);
    for(const [x,z] of b.ring) assert.ok(Math.abs(roof.heightAt(x,z)-18)<.001);
    const [[x,z],[u,v]]=b.ring, w=Math.hypot(u-x,v-z);
    const top=(s,d)=>roof.heightAt((x+u)/2+((u-x)*s-(v-z)*d)/w,(z+v)/2+((v-z)*s+(u-x)*d)/w);
    assert.deepEqual([-4.18,4.18].map(s=>top(s,3.45)),[27.75,27.75]);
    assert.equal(top(0,19.6),42);
    assert.ok(top(0,3.45)<21);
    assert.ok(top(3,19.6)>34 && top(3,19.6)<42);
    for (let d=.1;d<31;d+=.23) for(let s=-3;s<3;s+=.18)
        assert.ok(top(s,d)>=18 && top(s,d)<=42);
    check(mesh,0,42);
    check(trim,0,42);
    assert.ok(mesh.ic+trim.ic<3*3200,String((mesh.ic+trim.ic)/3));
});

test('Basarab approach elevations leave shop volumes open and retain their window shader',()=>{
    const signs=[];
    let triangles=0;
    for(const id of ['w228403580','w156815581','w156816287','w156815214','w156815216','w387598391','w625568493']){
        const b=packed(id), mesh=new MeshBuilder(true), trim=new MeshBuilder();
        const before=structuredClone(b.ring), y0=b.flags&1?4.38:.18;
        const ccw=b.ring.reduce((acc,[x,z],i)=>{const [u,v]=b.ring[(i+1)%b.ring.length];return acc+x*v-z*u;},0)>0;
        for (let i=0;i<b.ring.length;i++){
            const [ax,az]=b.ring[i],[bx,bz]=b.ring[(i+1)%b.ring.length];
            const L=Math.hypot(bx-ax,bz-az),sign=ccw?1:-1;
            const face={ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,y0,h:b.h};
            const draw=r=>emitTitulescu(r,i,mesh,trim,face,rgb(WALL_TONES[id]),name=>signs.push(name));
            const start=mesh.ic+trim.ic;
            for (const change of [{levels:2},{reviewedHeight:false},{ring:b.ring.slice(1)},
                {sourceColour:'#f3eeee'},{passages:[{}]},{overlapCut:true}]) assert.equal(draw({...b,...change}),false);
            assert.equal(mesh.ic+trim.ic,start);
            draw(b);
        }
        assert.deepEqual(b.ring,before);
        check(mesh,y0,b.h);
        check(trim,y0,b.h);
        assert.ok(mesh.t.subarray(0,mesh.vc).includes(TILE.bloc+8),id);
        triangles+=(mesh.ic+trim.ic)/3;
    }
    assert.deepEqual(signs,['BUCUREȘTI NORD']);
    assert.ok(triangles<20000,String(triangles));
});
