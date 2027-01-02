import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { assignCatargiuShops, catargiuRemainder, emitRomanaRoofs } from '../src/romana-rooflines.js';
import { districtShopfronts, districtTenants } from '../src/district-shopfront.js';
import { pointInPolygon } from '../src/util.js';
import { MeshBuilder } from '../src/geobuild.js';
import { footprintCells } from '../src/building-parts.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { bastilieiPlans } from '../src/bastiliei-houses.js';
import { emitMendeleevWall } from '../src/romana-returns.js';
import { stefanVilla } from '../src/stefan-villa.js';
import { signedArea } from '../src/world-shared.js';
import { projector } from '../src/cities.js';

function source(d,sourceId) {
    const i = d.buildingIds.indexOf(sourceId);
    const r = d.buildings[i], roofProfile = d.buildingRoofProfiles[i];
    return { i,sourceId,roofProfile,ring:d.buildingFootprints[i],holes:d.buildingHoleFootprints[i] || [],
        minH:r[2]/10,flags:r[5],levels:r[6],heightSourceCode:d.buildingInfo[i*5+4],h:roofProfile.totalM };
}

function coverage(ring,mesh) {
    const triangles = mesh.faces.map(f=>f.map(([x,,z])=>[x,z]));
    const cells = footprintCells(ring,triangles);
    assert.ok(cells.length && cells.every(c=>c.covered.length===1));
    for (const face of mesh.faces) {
        const [x,y,z] = [0,1,2].map(i=>(face[0][i]+face[1][i]+face[2][i])/3);
        assert.ok(Math.abs(mesh.heightAt(x,z)-y)<.001,'roof sample agrees with collision height');
    }
}


const key='bucharest-romana', d=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
test('two houses at Sfântul Ștefan 13 and 13B share one solid with separate roof heights',()=>{
    const key='bucharest-unirii';
    const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    const b=source(data,'w418249649'), outline=structuredClone(b.ring);
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
    const mb=new MeshBuilder(),draw=rec=>stefanVilla(rec,mb,[164,145,96],.18);
    assert.equal(b.flags&1,0);
    for(const bad of [{ring:b.ring.slice().reverse()},{h:8},{minH:1},{holes:[b.ring]},{sourceRoofColour:true},{sourceColour:true}])
        assert.equal(draw({...b,...bad}),undefined);
    assert.equal(mb.ic,0);
    const roof=draw(b);
    coverage(outline,roof);
    assert.deepEqual(b.ring,outline);
    assert.equal(roof.faces.length,roof.colours.length);
    const sector=(a,z)=>Math.max(...roof.faces.flat().filter(([x,y,v])=>v>=a&&v<=z).map(([,y])=>y));
    assert.equal(sector(-538,-524),8);
    assert.equal(sector(-521,-505),10);
    assert.equal(roof.heightAt(572,-542),null);
    assert.ok(mb.ic/3<4100);
    assert.ok(mb.p.subarray(0,mb.vc*3).every(Number.isFinite));
});

const returns=[
    ['w437256700',25,8,[18.6,25]],
    ['w241942889',18.4,6,[13.25,16.28,18.4]],
    ['w860294476',19,6,[16.45,19]],
    ['w245083649',7,2],
    ['w1449310960',10,3],
    ['w522204518',22,7],
];
for (const [id,h,levels,steps] of returns) test('Romană street return and roof contact on '+id,()=>{
    const b=source(d,id), outline=structuredClone(b.ring);
    applyBuildingReview({key,bRecs:[b]});
    assert.deepEqual([b.h,b.levels],[h,levels]);
    assert.ok(validRoofProfile(b.roofProfile,b.h));
    const walls=new MeshBuilder(), details=new MeshBuilder(), draw=(rec,shop=0)=>emitRomanaRoofs(rec,walls,details,[132,117,95],shop);
    const roof=draw(b);
    assert.ok(roof);
    assert.deepEqual(b.ring,outline);
    coverage(b.ring,roof);
    const area=roof.faces.reduce((n,t)=>n+Math.abs(signedArea(t.map(([x,,z])=>[x,z]))),0);
    assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.001);
    assert.equal(roof.heightAt(0,0),null);
    if(steps) assert.deepEqual([...new Set(roof.faces.map(t=>t[0][1]))],steps);
    if(id==='w860294476') {
        const sign=b.monetarieiPlaque;
        assert.ok(sign.singleLine && sign.nx>.5 && sign.nz>.8 && sign.centreY<3.8);
    }
    for(const batch of [walls,details]){
        assert.ok(batch.vc>0 && batch.p.subarray(0,batch.vc*3).every(Number.isFinite));
        assert.ok(batch.ic/3<2600,batch.ic/3+' triangles');
    }
    const before=walls.ic+details.ic;
    assert.equal(draw({...b,sourceColour:true}),null);
    assert.equal(draw({...b,ring:b.ring.slice().reverse()}),null);
    assert.equal(draw({...b,h:h+1}),null);
    assert.equal(draw(b,3.6),null);
    assert.equal(before,walls.ic+details.ic);
    for(const tag of ['building:levels','height','roof:shape','min_height']) {
        const changed=source(d,id),original=changed.h;
        applyBuildingReview({key,bRecs:[changed],buildingSourceTags:{[id]:{[tag]:tag==='roof:shape'?'hipped':4}}});
        assert.equal(changed.h,original);
        assert.equal(draw(changed),null);
    }
});

test('The Mendeleev office and apartment wings retain mapped levels and unrelated walls',()=>{
    for (const [id,where] of [['w171045127',[1,6]],['w161116568',[3]]]) {
        const b=source(d,id), ring=structuredClone(b.ring);
        applyBuildingReview({key,bRecs:[b]});
        const draw=(rec,k)=>emitMendeleevWall(rec,k,new MeshBuilder(),new MeshBuilder(),[131,128,122]);
        assert.deepEqual(ring.map((_,k)=>k).filter(k=>draw(b,k)),where);
        assert.deepEqual([b.h,b.levels,b.ring],[7*3.2,7,ring]);
        for(const k of where) {
            assert.equal(draw({...b,levels:4},k),false);
            assert.equal(draw({...b,flags:b.flags|1},k),false);
        }
    }
});
const plans={
    w1449310937:[5,7], w245083650:[5,7], w180556816:[6,8],
    w459100712:[3,9], w319776848:[7,10], w363435530:[13,14],
    w245083688:[11], w245083680:[7], w245083597:[10], w546500242:[8],
    w1463866304:[3], w678558182:[8], w546437488:[9], w1449310959:[8],
    w583614935:[10], w171045094:[6], w245083665:[4], w125500103:[4],
};
for (const [id,heights] of Object.entries(plans)) test('Romană catalogue roof and OSM precedence on '+id,()=>{
    const b=source(d,id), original=structuredClone(b.ring), tagged={...b,heightSourceCode:0};
    applyBuildingReview({key,bRecs:[b]});
    applyBuildingReview({key,bRecs:[tagged]});
    assert.equal(b.h,Math.max(...heights));
    assert.ok(validRoofProfile(b.roofProfile,b.h));
    assert.equal(tagged.h,source(d,id).h);
    assert.equal(b.roofProfile.heightSource,'ARCEN inventory estimate');
    let retail=['w319776848','w363435530','w546500242'].includes(id);
    assert.equal(!!(b.flags&1),retail);
    if (heights.length===1) {
        if (id==='w678558182' || id==='w1463866304') {
            const draw=r=>emitRomanaRoofs(r,new MeshBuilder(),new MeshBuilder(),[160,121,102],0);
            const roof=draw(b);
            assert.ok(roof);
            coverage(b.ring,roof);
            assert.deepEqual(b.ring,original);
            assert.equal(draw({...b,ring:b.ring.map(([x,z])=>[x+1,z])}),null);
            assert.equal(draw({...b,flags:b.flags|1}),null);
            assert.equal(draw(tagged),null);
        }
        return;
    }
    const solid=new MeshBuilder(),trim=new MeshBuilder();
    const draw=(building,shop=retail?3.33:0)=>emitRomanaRoofs(building,solid,trim,[185,170,160],shop);
    const northern=['w1418160968','w1418159688'].map(k=>source(d,k));
    if (id==='w363435530') {
        assert.equal(draw(b),null);
        assert.equal(catargiuRemainder(b,northern.slice(1)),null);
        assert.equal(catargiuRemainder(b,[northern[0],{...northern[1],h:16}]),null);
        const ring=catargiuRemainder(b,northern);
        b.name=d.strings[d.buildings[b.i][4]];
        assignCatargiuShops(b,northern,d,i=>d.strings[i],6442);
        const units=districtTenants(d,i=>d.strings[i],(i,x,z)=>i===b.i ? northern.find(n=>pointInPolygon(x,z,n.ring)).i : i);
        for (const n of northern) {
            assert.equal(n.flags&1,1);
            assert.equal(units.get(n.i).length,1);
        }
        assert.equal(units.has(b.i),false);
        assert.equal(b.name,'');
        assert.equal(b.flags&1,0);
        retail=false;
        assert.deepEqual(ring,original.slice(3,9));
        assert.ok(footprintCells(original,[ring,...northern.map(n=>n.ring)]).every(c=>c.covered.length===1));
        b.ring=ring;
        b.overlapCut=true;
    }
    const roof=draw(b);
    assert.ok(roof);
    assert.equal(roof.faces.length,roof.colours.length);
    coverage(b.ring,roof);
    for (const h of heights) assert.ok(roof.faces.flat().some(v=>Math.abs(v[1]-h)<.001),id+' '+h);
    assert.deepEqual(d.buildingFootprints[b.i],original);
    assert.equal(roof.heightAt(-3000,0),null);
    assert.equal(draw(tagged),null);
    assert.equal(draw({...b,sourceColour:'#eeeeee'}),null);
    assert.equal(draw({...b,ring:b.ring.slice(1)}),null);
    assert.equal(draw({...b,passages:[{}]}),null);
    assert.equal(draw(b,retail?0:4),null);
});

// Each pin must sit beneath its own measured wing even when several houses
// share a single OSM outline. The order follows the route-profiles table.
const shared={
    w546500254:[[7561,44.451928,26.094568,10],[7564,44.451989,26.094562,13]],
    w245083610:[[7849,44.450927,26.093858,5],[7853,44.450904,26.093925,6],[7858,44.45094,26.094165,7],[7859,44.45095,26.094062,3],[7868,44.450857,26.094174,10]],
    w583612399:[[8074,44.449094,26.096513,8],[8081,44.449149,26.096742,3]],
    w583612405:[[8244,44.449353,26.09652,10],[8750,44.449368,26.096666,8]],
    w583614937:[[8255,44.449736,26.096802,5],[8256,44.449703,26.096474,6]],
    w546500252:[[8326,44.450445,26.095344,8],[8327,44.45049,26.095232,8]],
    w546500234:[[8329,44.450623,26.095212,8],[8330,44.450623,26.09509,10]],
    w583614932:[[8340,44.45029,26.09646,11],[8342,44.450166,26.096686,10],[8343,44.450301,26.096575,13]],
    w171045073:[[8714,44.450541,26.096164,22],[8715,44.450643,26.096098,12]],
    w1476640706:[[8717,44.450737,26.096008,18],[8720,44.450804,26.09598,20],[8721,44.450851,26.095906,20]],
    w583614938:[[8724,44.451315,26.095693,10],[8725,44.451344,26.096029,7],[8726,44.451415,26.095625,8]],
    w546500262:[[8827,44.451106,26.095513,5],[8829,44.451202,26.095489,8]],
    w583614933:[[8832,44.451552,26.095303,8.2],[8856,44.451617,26.095269,11]],
};

for (const district of ['romana','floreasca']) test(district+' groups ARCEN roofs without gaps or displaced party walls',()=>{
    const key='bucharest-'+district;
    const pack=district==='romana' ? d : readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    const project=projector(pack.proj);
    for (const [id,pins] of Object.entries(shared)) {
        const b=source(pack,id), original=structuredClone(b.ring);
        const tags=pack.buildingSourceTags;
        applyBuildingReview({key,bRecs:[b],buildingSourceTags:tags});
        const trim=new MeshBuilder(), solid=new MeshBuilder();
        const draw=(building)=>emitRomanaRoofs(building,solid,trim,[180,150,130],0);
        const roof=draw(b);
        assert.ok(roof,id);
        assert.equal(roof.faces.length,roof.colours.length,id);
        assert.equal(b.h,Math.max(...pins.map(p=>p[3])),id);
        coverage(b.ring,roof);
        for (const [pin,lat,lon,h] of pins) {
            const {x,z}=project(lat,lon);
            const y=roof.heightAt(x,z);
            const wing=bastilieiPlans[id].wings.find(w=>w.pin===pin);
            assert.ok(y!=null && y>=h-wing.rise-.001 && y<=h+.001,id+' pin '+pin+' at '+y);
            assert.ok(roof.faces.flat().some(v=>Math.abs(v[1]-h)<.001),id+' peak '+h);
        }
        assert.deepEqual(b.ring,original);
        assert.equal(draw({...b,ring:b.ring.map(([x,z])=>[x+1,z])}),null);
        assert.equal(draw({...b,flags:b.flags|1}),null);
        const mapped=source(pack,id);
        applyBuildingReview({key,bRecs:[mapped],buildingSourceTags:{[id]:{'roof:angle':28}}});
        assert.equal(draw(mapped),null,id);
        assert.ok(solid.ic+trim.ic < 15000,id);
        for (const m of [solid,trim]) {
            assert.ok(m.p.subarray(0,3*m.vc).every(Number.isFinite));
            assert.ok(m.n.subarray(0,3*m.vc).every(Number.isFinite));
        }
    }
});

test('the 72B reception uses only the first house on the long street edge',()=>{
    const b=source(d,'w583614938');
    b.name=d.strings[d.buildings[b.i][4]] || '';
    b.flags|=1;
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:d.buildingSourceTags});
    const tenants=districtTenants(d,i=>d.strings[i]).get(b.i);
    assert.deepEqual(tenants.map(t=>t.id),[16]);
    const draw=()=>emitRomanaRoofs(b,new MeshBuilder(true),new MeshBuilder(),[180,150,130],3.33);
    assert.equal(draw(),null);
    b.shopFaces=b.ring.map((_,i)=>i===1);
    const roof=draw();
    coverage(b.ring,roof);
    const {k,point}=roof.shopEnd;
    assert.equal(k,1);
    const [x,z]=b.ring[k], dx=point[0]-x, dz=point[1]-z, L=Math.hypot(dx,dz);
    assert.ok(L>8 && L<8.4);
    const bays=t=>{
        const shops=districtShopfronts();
        shops.wall(b,k,-dz/L,dx/L,.18,3.15,0,6,0,L,t);
        return shops.bays;
    };
    assert.deepEqual(bays(tenants).map(b=>b.mappedLayout),[15,14]);
    for(const t of [0,[],[{id:7}],tenants.concat(tenants)]) {
        assert.ok(bays(t).every(b=>b.mappedLayout==null));
    }
});
