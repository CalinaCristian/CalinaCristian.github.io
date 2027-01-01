import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea, TILE } from '../src/world-shared.js';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { districtShopfronts, districtTenants } from '../src/district-shopfront.js';
import { GRILL } from '../src/shop-furniture.js';
import { apacaTenants, grozavestiFront, emitGrozavestiFront } from '../src/grozavesti-apaca.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';

const key='bucharest-grozavesti', data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
const survey=JSON.parse(readFileSync(new URL('../research/wall-survey-grozavesti-apaca.json',import.meta.url),'utf8'));
const retail=['w779735499','w779735500','w779735501','w779735502'], tanks=['w905217306','w188107474'];
const office='w246409113', halls=['w905217288','w905217290'];
const units={w1558619730:[5],w1453379410:[],w1158163404:[2],w1158163403:[0,1],w360811529:[],w360811534:[1]};
function record(sourceId,extra={}) {
    const i=data.buildingIds.indexOf(sourceId), p=data.buildings[i], roofProfile=data.buildingRoofProfiles[i];
    const ring=data.buildingFootprints[i], c=[0,1].map(j=>ring.reduce((a,q)=>a+q[j],0)/ring.length);
    const b={sourceId,i,ring,c,holes:data.buildingHoleFootprints[i] || [],style:data.styles[p[0]],
        flags:p[5],levels:p[6],h:roofProfile.totalM,minH:p[2]/10,roofProfile,
        roof:data.roofs[p[3]],heightSourceCode:data.buildingInfo[5*i+4]};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{...data.buildingSourceTags[sourceId],...extra}}});
    return b;
}
function render(b,k,faces) {
    const [ax,az]=b.ring[k], [bx,bz]=b.ring[(k+1)%b.ring.length], L=Math.hypot(ax-bx,az-bz);
    const s=Math.sign(signedArea(b.ring))/L, mb=new MeshBuilder(true), detail=new MeshBuilder(true);
    const edge={ax,az,bx,bz,nx:(bz-az)*s,nz:(ax-bx)*s,L,y0:.18,h:b.roofProfile.eavesM,k,perim:0};
    const shops=districtShopfronts();
    const display=districtTenants(data,i=>data.strings[i]);
    const signs=[];
    const drawn=emitGrozavestiFront(b,grozavestiFront(b),mb,detail,edge,faces,rgb(WALL_TONES[b.sourceId]),shops,apacaTenants(b,data,display.get(b.i)),TILE.shop,name=>signs.push(name));
    for (const m of [mb,detail]) {
        assert.ok(m.i.subarray(0,m.ic).every(i=>i<m.vc));
        assert.ok(m.p.subarray(0,m.vc*3).every(Number.isFinite));
        const cap=b.sourceId==='w1158163403' && k===0 && m===mb ? 1.411 : m===detail ? .041 : .001;
        for (let i=1;i<m.vc*3;i+=3) assert.ok(m.p[i]>=(faces?.[0]?.y0 || .18)-.001 && m.p[i]<=b.h+cap);
    }
    const count=(mb.ic+detail.ic)/3;
    assert.equal(count>0,drawn);
    return {count,bays:shops.bays,ribs:detail.ic>0,signs};
}
test('Seven distinct wall observations preserve the OSM rings, kindergarten courtyard and tank dimensions',()=>{
    assert.deepEqual(Object.keys(survey).sort(),['r18257359',...tanks,...halls,...retail.slice(2)].sort());
    assert.equal(new Set(Object.values(survey).map(o=>o.source)).size,7);
    for (const [id,{colour,source,note}] of Object.entries(survey)) {
        const b=record(id);
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.equal(WALL_TONES[id],colour);
        assert.ok(source.startsWith('https://www.mapillary.com/app/?pKey='));
        assert.match(note,/Mapillary contributor/);
        assert.ok(validRoofProfile(b.roofProfile,b.h));
    }
    const school=record('r18257359');
    assert.deepEqual([school.h,school.holes.length,school.roofProfile.shape],[7,1,'hipped']);
    for (const id of tanks) {
        const b=record(id);
        assert.deepEqual([b.h,b.ring.length,grozavestiFront(b)],[10,18,'tank']);
        const faces=b.ring.map((_,k)=>render(b,k));
        assert.equal(faces.filter(f=>f.ribs).length,9);
        assert.ok(faces.reduce((n,f)=>n+f.count,0)<500);
    }
});
test('The northern service hall ridge reaches the west wall, its shorter neighbour stays flat',()=>{
    const [long,short]=halls.map(id=>record(id));
    const {ring,roofProfile:p}=long;
    assert.deepEqual([p.shape,p.totalM,short.roofProfile.shape],['gabled',3.2,'flat']);
    const middle=ring[3].map((x,j)=>(x+ring[0][j])/2);
    assert.ok(roofMesh(ring,[],p,triangulate).heightAt(...middle,.001)>3.18);
    for (const b of [long,short]) {
        assert.ok(render(b,3).count>0);
        assert.equal(render(b,1).count,0);
    }
});
test('Apaca front retains actual 3D display bays along every usable public section, with separate taller office',()=>{
    for (const [j,id] of retail.entries()) {
        const b=record(id);
        assert.deepEqual([grozavestiFront(b),b.levels,b.h,b.roofProfile.shape],['shop',1,4.65,'flat']);
        const fronts=[[0],[0],[0,2,3,4,5,6],[1]][j];
        b.ring.forEach((_,k)=>{
            const {bays}=render(b,k);
            assert.equal(bays.length>0,fronts.includes(k),id+' '+k);
            for (const bay of bays) assert.ok(bay.width>=1.2 && bay.y+bay.height<3.43);
        });
        assert.equal(grozavestiFront(record(id,{height:'7'})),false);
    }
    const b=record(office);
    const row=render(record('w779735502'),1).bays;
    for (const z of [792.5,804.3]) assert.ok(row.some(bay=>Math.abs(bay.z-z)<2 && bay.mappedLayout===15));
    assert.ok(row.some(bay=>bay.z>814 && bay.slot===1));
    assert.deepEqual([b.h,b.levels,grozavestiFront(b)],[20.3,7,'office']);
    assert.ok(render(b,0,[{t0:0,t1:1-1e-12,y0:4.65,y1:b.h}]).count>100);
    assert.equal(render(b,4).count,0);
});
test('Only three new wall colours are backed by the Plevnei and Faberrom observations',()=>{
    const fresh=JSON.parse(readFileSync(new URL('../research/wall-survey-grozavesti-small-shops.json',import.meta.url),'utf8'));
    assert.deepEqual(Object.keys(fresh).sort(),['w1158163404','w1453379410','w1558619730']);
    assert.equal(new Set(Object.values(fresh).map(row=>row.source)).size,3);
    for (const [id,o] of Object.entries(fresh)) {
        assert.equal(o.colour,WALL_TONES[id]);
        assert.match(o.note,/CC BY-SA 4\.0.*Mapillary contributor/);
    }
});
test('Fit the shop rooms to the public elevations and preserve each OSM footprint and storey count',()=>{
    const labels=[];
    for (const [id,fronts] of Object.entries(units)) {
        const b=record(id);
        assert.equal(grozavestiFront(b),'unit',id);
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.equal(b.h,data.buildingRoofProfiles[b.i].totalM);
        assert.equal(grozavestiFront({...b,h:data.buildingDimensions[b.i]?.[0] ?? Math.round(b.h*1e3)/1e3}),'unit');
        assert.equal(b.levels,data.buildings[b.i][6]);
        assert.ok(validRoofProfile(b.roofProfile,b.h));
        assert.equal(grozavestiFront({...b,roofProfile:{...b.roofProfile,heightSource:'OSM height'}}),false);
        assert.equal(grozavestiFront({...b,levels:b.levels+1}),false);
        b.ring.forEach((_,k)=>{
            const {bays,signs,count}=render(b,k);
            assert.ok(count>0 && count<500,id+' '+k);
            assert.equal(bays.length>0,fronts.includes(k),id+' '+k);
            if (id==='w1158163404' && k===2) assert.deepEqual(bays.map(bay=>bay.mappedLayout),[GRILL,13]);
            if (id==='w360811534' && k===1) assert.deepEqual(bays.map(bay=>bay.mappedLayout),[16,9]);
            for (const bay of bays) assert.ok(bay.y+bay.height<b.roofProfile.eavesM);
            labels.push(...signs);
        });
    }
    assert.deepEqual(labels.sort(),['CONSUMABILE','FABERROM','La Românesc','La Românesc','OSKAR']);
    const p=record('w360811529').roofProfile;
    assert.deepEqual([p.shape,p.eavesM,p.totalM],['hipped',5.58,6.4]);
    const b=record('w360811534');
    assert.equal(grozavestiFront({...b,h:4.734}),'unit');
    assert.equal(grozavestiFront({...b,h:4.735}),false);
});
test('A changed footprint, clipped span, explicit new colour or opening cannot inherit a fitted wall',()=>{
    for (const id of [...retail,...tanks,...halls,office,...Object.keys(units)]) {
        const b=record(id),ring=b.ring.map(p=>[...p]);
        ring.at(-1)[0]+=.2;
        for (const change of [{ring},{sourceColour:'#bacaba'},{passages:[{}]},{assembly:true},{h:b.h+.1}])
            assert.equal(grozavestiFront({...b,...change}),false,id);
        assert.equal(render(b,0,[]).count,0);
        assert.equal(render(b,0,[{t0:.2,t1:1,y0:.18,y1:b.h}]).count,0);
    }
});
