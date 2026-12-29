import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { MeshBuilder } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { calarasiFence, calarasiYards, emitCalarasiYard, emitCalarasiEntrance, emitCalarasiWall } from '../src/calarasi-gates.js';
import { distPointSeg, pointInPolygon } from '../src/util.js';
import { emitCourtyardWall, emitCourtyardDormers } from '../src/unirii-courtyards.js';

const key='bucharest-unirii';
const data=readDistrictData(new URL('../data/bucharest-unirii.bin.gz',import.meta.url));
function read(sourceId,change={}) {
    const i=data.buildingIds.indexOf(sourceId), roofProfile=data.buildingRoofProfiles[i];
    const b={i,sourceId,ring:data.buildingFootprints[i],h:roofProfile.totalM,roofProfile,
        flags:data.buildings[i][5],levels:data.buildings[i][6],heightSourceCode:data.buildingInfo[i*5+4],...change};
    applyBuildingReview({key,bRecs:[b]});
    assert.ok(validRoofProfile(b.roofProfile,b.h));
    assert.equal(b.ring,data.buildingFootprints[i]);
    return b;
}

test('Călărașilor 99 street replacement keeps its mapped jog and joins both recessed faces',()=>{
    const id='w245117553', b=read(id);
    assert.deepEqual([b.levels,b.h,b.roofProfile.shape],[3,10.1,'flat']);
    assert.equal(b.roofProfile.originalOSM['building:levels'],'S+P');
    const tagged=read(id,{heightSourceCode:0});
    assert.equal(tagged.h,data.buildingRoofProfiles[b.i].totalM);
    for(const ring of [b.ring,[...b.ring].reverse()]) {
        const mb=new MeshBuilder(), detail=new MeshBuilder();
        const s=Math.sign(signedArea(ring)), openingCounts=[], joins=[];
        for(const [i,[ax,az]] of ring.entries()) {
            const [bx,bz]=ring[(i+1)%ring.length], L=Math.hypot(bx-ax,bz-az);
            const edge={ax,az,bx,bz,L,nx:s*(bz-az)/L,nz:s*(ax-bx)/L,y0:.18,h:b.roofProfile.eavesM};
            const draw=rec=>emitCourtyardWall(mb,detail,rec,edge,[222,218,210]);
            assert.equal(draw(tagged),false);
            assert.equal(draw({...b,sourceColour:'#ede3d7'}),false);
            const start=mb.vc;
            if (!draw(b) || L<4 || edge.nx<.99 && edge.nz<.99) continue;
            const points=mb.p.subarray(start*3,mb.vc*3);
            const corners=new Set();
            for(let j=0;j<points.length;j+=3)
                if(Math.abs(points[j+1]-6.15)<.001) corners.add(points[j]+','+points[j+2]);
            // Two outer corners and two recessed ones at each lintel.
            openingCounts.push(corners.size/4);
            if(L>8) joins.push(Array.from(points.subarray(edge.nx>.99?0:3,edge.nx>.99?3:6)));
        }
        assert.equal(joins.length,2);
        assert.deepEqual(joins[0],joins[1]);
        assert.deepEqual(openingCounts.sort(),[1,2,3,3]);
        assert.ok((mb.ic+detail.ic)/3<2800);
    }
});

test('only the surveyed wings receive the Columbelor openings and Călărașilor attic',()=>{
    for (const id of ['w1173271586','w1072534890']) {
        const b=read(id), house=id==='w1173271586';
        assert.deepEqual([b.levels,b.h,b.roofProfile.eavesM,b.roofProfile.shape],
            house ? [2,7.2,5,'hipped'] : [1,4,4,'flat']);
        assert.equal(b.flags&1,0);
        const tagged=read(id,{heightSourceCode:0});
        assert.equal(tagged.h,data.buildingRoofProfiles[b.i].totalM);
        assert.equal(tagged.reviewedHeight,undefined);
        for (const ring of [b.ring,[...b.ring].reverse()]) {
            const mb=new MeshBuilder(),detail=new MeshBuilder(),roof=new MeshBuilder();
            const s=Math.sign(signedArea(ring)),counts=[];
            for(const [i,[ax,az]] of ring.entries()) {
                const [bx,bz]=ring[(i+1)%ring.length],L=Math.hypot(bx-ax,bz-az);
                const edge={ax,az,bx,bz,L,nx:s*(bz-az)/L,nz:s*(ax-bx)/L,y0:.18,h:b.roofProfile.eavesM};
                const draw=rec=>emitCourtyardWall(mb,detail,rec,edge,[222,218,210]);
                assert.equal(draw(tagged),false);
                assert.equal(draw({...b,sourceColour:'#efefef'}),false);
                const start=mb.ic;
                if(draw(b)) counts.push((mb.ic-start)/6);
            }
            // Two wall sections on the house. On the low wing, two plain
            // runs and separate groups of two and three high windows.
            assert.deepEqual(counts.sort((a,b)=>a-b),house?[5,7]:[2,2,8,10]);
            assert.equal(emitCourtyardDormers(tagged,mb,roof,[110,90,80]),0);
            assert.equal(emitCourtyardDormers({...b,ring},mb,roof,[110,90,80]),house?2:0);
            assert.equal(roof.ic,house?72:0);
            for(const mesh of [mb,detail,roof]) {
                assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
                assert.ok(mesh.ic/3<400);
            }
        }
    }
});

test('Călărașilor 63 and 65 keep two open yards and clear the undiminished road and sidewalk',()=>{
    const ids=['w236368853','w236368845','w236368849','w236368860','w236368856'];
    const rows=ids.map(id=>read(id)), empty=()=>false;
    const plan=calarasiYards(rows,data,empty), coll=[];
    assert.equal(plan.size,3);
    const road=data.roads[163].slice(10).map(i=>data.roadNodePositions.slice(2*i,2*i+2));
    const clear=(x,z)=>Math.min(...road.slice(1).map((end,j)=>distPointSeg(x,z,...road[j],...end).d));
    for (const [b,line] of plan) {
        const mb=new MeshBuilder();
        emitCalarasiYard(b,line,mb,coll,({x,z,hw,hd,angle})=>{
            const c=Math.cos(angle),s=Math.sin(angle);
            return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*hw*c+v*hd*s,z-u*hw*s+v*hd*c]);
        });
        assert.ok(mb.ic/3<1400);
        const col=coll.at(-1);
        assert.equal(col.sourceId,b.sourceId);
        assert.equal(col.y1,b.h);
        for (const [x,z] of col.poly) assert.ok(clear(x,z)>7.45);
        let top=0;
        for(let i=0;i<mb.vc*3;i+=3) {
            const [x,y,z]=mb.p.subarray(i,i+3);
            top=Math.max(top,y);
            // The paving alone follows the old outline.
            if (y>.026) assert.ok(clear(x,z)>7.45);
        }
        assert.ok(Math.abs(top-b.h)<.001);
    }
    assert.equal(coll.length,3);
    assert.deepEqual(coll.map(b=>b.hd),[.1,1,.09]);
    for (const c of coll) for (const x of [355,370]) assert.equal(pointInPolygon(x,-380,c.poly),false);
    assert.ok(coll[1].poly.every(p=>pointInPolygon(...p,rows[1].ring)));
    assert.equal(calarasiYards(rows,data,x=>x>373),null);
    assert.equal(calarasiYards(rows,{buildingSourceTags:{w236368845:{shop:'bakery'}}},empty),null);
    for (const b of rows) assert.equal(calarasiYards(rows.filter(r=>r!==b),data,empty),null);
    for (const b of rows.slice(0,3)) for (const change of [
        {sourceColour:'#efdabc'},{assembly:true},{passages:[{}]},{flags:1},{type:'house'},
        {ring:b.ring.map(([x,z])=>[x+1,z])},{reviewedHeight:false}
    ]) assert.equal(calarasiYards(rows.map(r=>r===b?{...r,...change}:r),data,empty),null);
});

test('the standalone west entrance retains the small panel gate as a fallback',()=>{
    const b=read('w236368849'), mb=new MeshBuilder(), coll=[];
    const emit=record=>emitCalarasiEntrance(record,mb,coll,box=>[box.x,box.z]);
    assert.ok(emit(b));
    assert.equal(b.h,2.35);
    assert.equal(coll.length,1);
    assert.equal(coll[0].sourceId,b.sourceId);
    assert.equal(coll[0].h,b.h);
    assert.equal(coll[0].hd,.12);
    assert.ok(coll[0].hw>1.5 && coll[0].hw<1.55);
    assert.ok(Math.abs(coll[0].x-374.9)<.1 && Math.abs(coll[0].z+371.6)<.1);
    assert.ok(Math.abs(Math.max(...mb.p.subarray(0,mb.vc*3).filter((_,i)=>i%3===1))-b.h)<.001);
    assert.equal(b.reviewedColour,undefined);
    for (const changed of [{sourceColour:'#a49892'},{assembly:true},{passages:[{}]},{overlapCut:true},{minH:2},{flags:1}])
        assert.equal(emit({...b,...changed}),false);
    assert.equal(emit(read('w236368849',{heightSourceCode:0})),false);
    assert.equal(coll.length,1);
});

test('the iron fence sits in the distinct gap east of 65 and leaves a future through route clear',()=>{
    const west=read('w236368856'),east=read('w236368847');
    const solid=new MeshBuilder(), coll=[];
    const draw=(list,road=()=>false)=>calarasiFence(list,()=>({solid}),coll,box=>[box.x,box.z],road);
    draw([west,east]);
    assert.equal(coll.length,1);
    assert.equal(coll[0].kind,'gate');
    assert.ok(Math.abs(coll[0].x-387.34)<.1);
    assert.ok(Math.abs(coll[0].z+373.51)<.1);
    assert.ok(coll[0].hw>3 && coll[0].hw<3.2);
    const triangles=solid.ic/3;
    assert.ok(triangles>300 && triangles<850);
    draw([west,east],x=>Math.abs(x-387.34)<.2);
    draw([east]);
    draw([west,{...east,skip:true}]);
    draw([{...west,assembly:true},east]);
    assert.equal(coll.length,1);
    assert.equal(solid.ic/3,triangles);
});

test('the tall narrow end and the protected five-window street wall retain separate footprints',()=>{
    for (const id of ['w236368856','w236368847']) {
        const b=read(id), narrow=id==='w236368856';
        assert.equal(b.levels,narrow ? 2 : 1);
        if (narrow) assert.equal(b.roofProfile.eavesM,5.85);
        else assert.equal(b.roofProfile,data.buildingRoofProfiles[b.i]);
        for (const ring of [b.ring,[...b.ring].reverse()]) {
            const s=Math.sign(signedArea(ring)), counts=[];
            const mb=new MeshBuilder(), detail=new MeshBuilder();
            for(const [i,[ax,az]] of ring.entries()) {
                const [bx,bz]=ring[(i+1)%ring.length], L=Math.hypot(bx-ax,bz-az);
                const edge={ax,az,bx,bz,L,nx:s*(bz-az)/L,nz:s*(ax-bx)/L,y0:.12,h:b.roofProfile.eavesM};
                const start=mb.ic;
                if (emitCalarasiWall(mb,detail,b,edge,[211,206,201])) {
                    // Split at every opening. The white front also has two
                    // plinth bands and a six-face parapet above the wall.
                    counts.push(((mb.ic-start)/6-(narrow ? 3 : 11))/2);
                    assert.equal(emitCalarasiWall(mb,detail,{...b,sourceColour:'#edd4ad'},edge,[1,2,3]),false);
                }
            }
            assert.deepEqual(counts,narrow?[1,1]:[5]);
            assert.ok(detail.p.subarray(0,3*detail.vc).every(Number.isFinite));
            assert.ok(detail.ic/3<1450);
        }
    }
});
