import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { emitOrhideeaShell, emitGrozavestiServiceRoof, campusAnnexRoof } from '../src/grozavesti-orhideea-yard.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { roofMesh } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { signedArea } from '../src/world-shared.js';

import { pavedReviewAreas } from '../src/ground-review.js';
import { orhideeaYardCrown } from '../src/tree-reviews.js';
import { pointInPolygon } from '../src/util.js';

const key='bucharest-grozavesti';
const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
function record(sourceId,tags={}) {
    const i=data.buildingIds.indexOf(sourceId), row=data.buildings[i], p=data.buildingRoofProfiles[i];
    const b={i,sourceId,roofProfile:p,h:p.totalM,minH:row[2]/10,flags:row[5],levels:row[6],
        heightSourceCode:data.buildingInfo[5*i+4],style:data.styles[row[0]],
        ring:data.buildingFootprints[i],holes:data.buildingHoleFootprints[i]||[],
        sourceSurface:data.buildingUnions.surfaces.find(s=>s.i===i)?.surface};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{...data.buildingSourceTags[sourceId],...tags}}});
    return b;
}

for (const [id,tone] of [['w1331454040','#63150f'],['w1331454039','#833625']]) {
    test(id+' keeps the 3 m OSM envelope while drawing a round shell',()=>{
        const b=record(id), m=new MeshBuilder(true);
        assert.deepEqual(b.ring,data.buildingFootprints[b.i]);
        assert.equal(WALL_TONES[id],tone);
        const roof=emitOrhideeaShell(b,m,rgb(tone));
        assert.equal(b.h,3);
        assert.equal(roof.heightAt(...b.ring[0]),3);
        assert.equal(roof.faces.length,0);
        assert.ok(m.ic>0 && m.ic<1200);
        assert.ok(m.i.subarray(0,m.ic).every(j=>j<m.vc));
        const [,a,,c]=b.ring, x=(c[0]+a[0])/2, z=(c[1]+a[1])/2;
        const directions=new Set();
        let maxHeight=0;
        for (let i=0;i<m.vc*3;i+=3) {
            const [u,y,v]=m.p.subarray(i,i+3);
            assert.ok(pointInPolygon(u,v,b.ring));
            maxHeight=Math.max(maxHeight,y);
            if (Math.abs(y-2.805)>.001) continue;
            const radius=Math.hypot(u-x,v-z);
            assert.ok(Math.abs(radius-3.285)<.01);
            assert.ok(((u-x)*m.n[i]+(v-z)*m.n[i+2])/radius>.999);
            directions.add(Math.round(Math.atan2(v-z,u-x)*100));
        }
        assert.equal(maxHeight,3);
        assert.equal(directions.size,32);
    });
}

test('The pale roof strip and the two panel banks sit on their respective roof planes',()=>{
    for(const [id,n] of [['w247015174',2],['w314810189',12]]) {
        const b=record(id), m=new MeshBuilder(true), roof=roofMesh(b.ring,[],b.roofProfile,triangulate);
        assert.equal(b.h,data.buildingRoofProfiles[b.i].totalM);
        assert.equal(emitGrozavestiServiceRoof(b,m),true);
        assert.equal(m.ic,6*n);
        for (let j=0;j<m.vc*3;j+=3) {
            const [x,y,z]=m.p.subarray(j,j+3);
            const lift=y-roof.heightAt(x,z);
            assert.ok(lift>.023 && lift<.052);
        }
    }
});

test('Campus annex removes the estimated shopfront and covers the whole OSM polygon once',()=>{
    const b=record('w191048842'), roof=campusAnnexRoof(b);
    assert.ok(b.reviewedNoShopfront && !(b.flags&1));
    assert.deepEqual([b.h,b.levels,roof.heightAt(...b.ring[2])],[4.55,1,4.55]);
    assert.equal(roof.faces.length,6);
    assert.equal(new Set(roof.colours.map(c=>c.join())).size,3);
    const area=roof.faces.reduce((sum,t)=>sum+Math.abs(signedArea(t.map(([x,,z])=>[x,z]))),0);
    assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.001);
    assert.equal(campusAnnexRoof(record(b.sourceId,{height:6})),null);
});

test('Changed geometry, openings, surveyed finishes and roof dimensions bypass the custom meshes',()=>{
    for(const id of ['w1331454040','w1331454039','w247015174','w314810189','w191048842']) {
        const b=record(id);
        for (const change of [{flags:b.flags|1},{minH:.7},{assembly:true},{holes:[{}]},
            {passages:[{}]},{overlapCut:true},{sourceSurface:{}},{sourceColour:'#889988'},
            {sourceRoofColour:'#777777'},{roofProfile:{...b.roofProfile,raw:{'roof:height':1}}},
            {ring:b.ring.map(([x,z],i)=>[x+i*.03,z])}]) {
            const q={...b,...change}, m=new MeshBuilder(true);
            assert.equal(emitOrhideeaShell(q,m,rgb('#124585')),null);
            assert.equal(emitGrozavestiServiceRoof(q,m),false);
            assert.equal(campusAnnexRoof(q),null);
            assert.equal(m.ic,0);
        }
    }
});

test('Only seven unlabelled aerial returns in the paved yard are rejected',()=>{
    const {lat0,lon0,mPerLat,mPerLon}=data.proj;
    const project=(lat,lon)=>({x:(lon-lon0)*mPerLon,z:(lat0-lat)*mPerLat});
    const masks=id=>pavedReviewAreas(id,project).filter(a=>a.name==='Orhideea · w247015174');
    assert.equal(masks('bucharest-romana').length,0);
    const [yard]=masks(key)[0].rings;
    assert.equal(pointInPolygon(133.9,-709.8,yard),false);
    assert.equal(pointInPolygon(146.7,-737.9,yard),false);
    let count=0;
    for(let i=0;i<data.trees.length;i+=3) {
        const x=data.trees[i]/10,z=data.trees[i+1]/10,t=data.trees[i+2],r=data.treeCrownRadii[i/3];
        if (!orhideeaYardCrown(x,z,t,r,'',data.treeInfo[i+2])) continue;
        count++;
        assert.equal(data.treeInfo[i],-1);
        assert.equal(data.treeInfo[i+1],0);
        assert.equal(pointInPolygon(x,z,yard),true,JSON.stringify([x,z]));
        assert.equal(orhideeaYardCrown(x,z,t,r,'Acer',37),false);
        assert.equal(orhideeaYardCrown(x,z,t,r,'',5),false);
        assert.equal(orhideeaYardCrown(x,z,t,r+1,'',37),false);
    }
    assert.equal(count,7);
});
