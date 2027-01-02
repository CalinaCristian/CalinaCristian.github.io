import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile, roofMesh } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { districtShopfronts } from '../src/district-shopfront.js';
import { grozavestiFront, emitGrozavestiFront } from '../src/grozavesti-apaca.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea, TILE } from '../src/world-shared.js';

import { applyIdmCanopy, emitIdmPlatform } from '../src/grozavesti-idm.js';
import { canopyGeometry } from '../src/building-canopies.js';
import { pointInPolygon } from '../src/util.js';
import { pavedReviewAreas } from '../src/ground-review.js';

const key='bucharest-grozavesti';
const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
const cases={
    w539570247:[4.72,3.72,1,'hipped','#ac9e8d'],
    w1453379396:[5.1,4,1,'hipped','#dab077'],
    w539570277:[3.3,3.3,1,'flat','#3a1e1e']
};
function record(sourceId,extra={}) {
    const i=data.buildingIds.indexOf(sourceId), row=data.buildings[i], p=data.buildingRoofProfiles[i];
    const b={sourceId,i,h:p.totalM,levels:row[6],flags:row[5],minH:row[2]/10,style:data.styles[row[0]],
        ring:data.buildingFootprints[i],roofProfile:p,heightSourceCode:data.buildingInfo[5*i+4],
        holes:data.buildingHoleFootprints[i] || []};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{...data.buildingSourceTags[sourceId],...extra}}});
    return b;
}
function render(b,k,faces) {
    const [ax,az]=b.ring[k], [bx,bz]=b.ring[(k+1)%b.ring.length], L=Math.hypot(ax-bx,az-bz);
    const s=Math.sign(signedArea(b.ring))/L;
    const edge={ax,az,bx,bz,nx:(bz-az)*s,nz:(ax-bx)*s,L,k,y0:.18,h:b.roofProfile.eavesM};
    const mb=new MeshBuilder(true), detail=new MeshBuilder(true), shops=districtShopfronts();
    const labels=[];
    const drawn=emitGrozavestiFront(b,grozavestiFront(b),mb,detail,edge,faces,rgb(WALL_TONES[b.sourceId]),shops,null,TILE.shop,(name)=>labels.push(name));
    for (const m of [mb,detail]) {
        assert.ok(m.i.subarray(0,m.ic).every(i=>i<m.vc));
        for (let i=0;i<m.vc*3;i+=3) {
            const [x,y,z]=m.p.subarray(i,i+3);
            assert.ok(Number.isFinite(x+z) && y>=edge.y0-.001 && y<=b.h+.001,b.sourceId+' wall '+k+' at '+y);
        }
    }
    assert.equal(mb.ic>0,drawn);
    return {tris:(mb.ic+detail.ic)/3,bays:shops.bays,labels};
}

test('Reviewed sections use the original Grozăvești rings and three 2024 observations',()=>{
    for (const [id,attrs] of Object.entries(cases)) {
        const b=record(id), p=b.roofProfile;
        assert.equal(grozavestiFront(b),'bogdan',id);
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.deepEqual([b.h,p.eavesM,b.levels,p.shape,WALL_TONES[id]],attrs);
        assert.ok(validRoofProfile(p,b.h));
        const mesh=roofMesh(b.ring,[],p,triangulate);
        assert.ok(Math.abs(Math.max(...mesh.faces.flat().map(q=>q[1]))-b.h)<.001,id);
    }
});

test('Keep the details and number plates only on the photographed edges',()=>{
    for (const [id,k,plate] of [['w539570247',0,'12'],['w1453379396',1,'13'],['w539570277',3]]) {
        const b=record(id);
        for (let i=0;i<b.ring.length;i++) {
            const {tris,bays,labels}=render(b,i);
            assert.equal(bays.length,0);
            assert.deepEqual(labels,i===k && plate ? [plate] : []);
            assert.ok(i===k ? tris>120 && tris<1000 : tris===2,id+' edge '+i+' '+tris);
        }
    }
});

test('Reject measured heights, changed outlines, new source finishes and clipped surfaces',()=>{
    for (const id of Object.keys(cases)) {
        const b=record(id),ring=b.ring.map(p=>[...p]);
        ring.at(-1)[1]+=.01;
        for (const tags of [{height:'8'},{'building:levels':'3'},{'roof:shape':'skillion'},{'roof:height':'1'}]) {
            const newer=record(id,tags);
            assert.equal(newer.roofProfile,data.buildingRoofProfiles[b.i]);
            assert.equal(grozavestiFront(newer),false);
        }
        for (const change of [{ring},{sourceColour:'#cdabaa'},{sourceRoofColour:'#abcccc'},{minH:1},{assembly:true},
            {overlapCut:true},{passages:[{}]},{holes:[[]]},{h:b.h+.1},{levels:b.levels+1}])
            assert.equal(grozavestiFront({...b,...change}),false);
        assert.equal(render(b,1,[{t0:.10,t1:1,y0:.18,y1:b.roofProfile.eavesM}]).tris,0);
    }
});

const shelter='w1178109597';
test('Paving stops at the street edges of Bogdan Vodă 12 and 13 and Doamna Despina 8',()=>{
    const {lat0,lon0,mPerLat,mPerLon}=data.proj;
    const masks=pavedReviewAreas(key,(lat,lon)=>({x:(lon-lon0)*mPerLon,z:(lat0-lat)*mPerLat}));
    for (const [id,k,width] of [['w539570247',0,2.6],['w1453379396',1,2.3],['w539570277',3,2.6]]) {
        const b=record(id), [ax,az]=b.ring[k], [bx,bz]=b.ring[(k+1)%b.ring.length];
        const L=Math.hypot(bx-ax,bz-az)*Math.sign(signedArea(b.ring)), [mask]=masks.find(row=>row.name?.endsWith(id)).rings;
        const covered=d=>pointInPolygon((ax+bx)/2+d*(bz-az)/L,(az+bz)/2+d*(ax-bx)/L,mask);
        assert.ok(covered(1) && covered(width-.1) && !covered(-.1) && !covered(width+.1));
    }
});

test('The 3 m OSM roof keeps a clear span above the actual platform, with estimated supports',()=>{
    const b=record(shelter), office=record('w1178109596');
    applyIdmCanopy(key,[office,b],data.buildingSourceTags);
    assert.equal(office.canopy,undefined);
    assert.equal(office.minH,0);
    assert.equal(b.ring,data.buildingFootprints[b.i]);
    assert.equal(b.roofProfile,data.buildingRoofProfiles[b.i]);
    assert.deepEqual([b.h,b.minH,b.canopy.idm,b.canopy.clearanceSource],[3,2.62,true,'estimate']);
    const g=canopyGeometry(b,triangulate);
    assert.ok(g.native && g.underside.flat().every(q=>q[1]===b.minH) && g.roofFaces.flat().every(q=>q[1]===3));
    assert.equal(b.canopy.posts.length,7);
    for (const [i,[x,z]] of b.canopy.posts.entries()) {
        assert.ok(pointInPolygon(x,z,b.ring) && !pointInPolygon(x,z,office.ring));
        if (i) assert.ok(Math.hypot(x-b.canopy.posts[i-1][0],z-b.canopy.posts[i-1][1])>3);
    }
    const labels=[], mesh=new MeshBuilder(true);
    emitIdmPlatform(b,mesh,{}, {get:text=>text},(_,x,z,angle,sd,width,rise,y,label)=>{
        assert.ok(y+rise/2<b.h && y-rise/2>b.minH);
        assert.ok(Math.cos(angle)>.8 && Math.sin(angle)>.5);
        labels.push(label);
    });
    assert.deepEqual(labels,['AUTOGARA','IDM']);
    assert.ok(mesh.ic>0 && mesh.ic<350 && mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
});

test('Leave newer tagged canopies and unrelated districts untouched',()=>{
    const base=record(shelter);
    for (const [district,fields,source] of [
        ['bucharest-unirii',{}],[key,{ring:[...base.ring].reverse()}],[key,{h:4}],
        [key,{minH:2.3}],[key,{canopy:{native:true}}],[key,{}, {building:'yes'}],
        [key,{}, {min_height:'2.12'}],[key,{}, {'building:levels':'1'}],[key,{}, {'roof:height':'0.4'}]
    ]) {
        const b={...base,...fields}, previous={...b};
        applyIdmCanopy(district,[b],{[shelter]:source});
        assert.deepEqual(b,previous);
    }
});
