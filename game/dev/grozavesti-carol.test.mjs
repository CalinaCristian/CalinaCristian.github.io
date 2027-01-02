import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { GROZAVESTI_REVIEW } from '../src/building-review-grozavesti.js';
import { roofMesh } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { carolCourt, carolLights } from '../src/grozavesti-carol.js';
import { emitGrozavestiWall } from '../src/grozavesti-fronts.js';
import { pavedReviewAreas } from '../src/ground-review.js';
import { carolGateCrown } from '../src/tree-reviews.js';
import { pointInPolygon } from '../src/util.js';
import { signedArea } from '../src/world-shared.js';

const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz', import.meta.url));
const key='bucharest-grozavesti',main='w80036986',pavilion='w458458371',shed='w458458373',hall='w312139189';
function record(sourceId,tags,mutation) {
    const i=data.buildingIds.indexOf(sourceId), a=data.buildings[i],p=data.buildingRoofProfiles[i];
    const b={sourceId,i,levels:a[6],flags:a[5],minH:a[2]/10,h:p.totalM,roofProfile:p,
        heightSourceCode:data.buildingInfo[i*5+4],ring:data.buildingFootprints[i],
        holes:data.buildingHoleFootprints[i]||[],...mutation};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:tags?{[sourceId]:tags}:data.buildingSourceTags});
    return b;
}

test('Carol I design total is distinct from the observed mansard and yields to source data',()=>{
    const b=record(main), p=b.roofProfile;
    assert.equal(GROZAVESTI_REVIEW[key][main].sourceType,'design');
    assert.deepEqual([b.h,b.levels,p.shape,p.totalM,p.eavesM,p.riseM],[14.95,2,'mansard',14.95,9.55,5.4]);
    assert.deepEqual([p.heightSource,p.riseSource,p.shapeSource],
        ['design sheet estimate','street-level review estimate','street-level review estimate']);
    for (const tag of ['height','roof:height','roof:shape','building:levels','min_height'])
        assert.equal(record(main,{[tag]:'3'}).reviewedHeight,undefined);
    for (const changes of [{heightSourceCode:0},{holes:[b.ring]},{passages:[{}]},{assembly:true},
        {ring:b.ring.map(([x,z],i)=>[x+(i===4?.1:0),z])}])
        assert.equal(record(main,null,changes).reviewedHeight,undefined);
    const roof=roofMesh(b.ring,[],p,triangulate),mb=new MeshBuilder(true);
    assert.ok(carolLights(b,mb,roof));
    assert.equal(mb.ic,18*6);
    for(let j=0;j<mb.vc*3;j+=3) {
        const [x,y,z]=mb.p.subarray(j,j+3),offset=y-roof.heightAt(x,z);
        assert.ok(pointInPolygon(x,z,b.ring) && offset>.038 && offset<.077 && y<b.h);
    }
    assert.equal(carolLights({...b,sourceRoofColour:'#111111'},mb,roof),false);
});

test('Individual pavilion returns and shaded infill stay on the observed faces',()=>{
    for (const [id,faces] of [[pavilion,[0,4]],[shed,[0]],[hall,[]]]) {
        const b=record(id), sign=signedArea(b.ring)>0?1:-1;
        const mb=new MeshBuilder(true),detail=new MeshBuilder();
        b.ring.forEach(([ax,az],k)=>{
            const [bx,bz]=b.ring[(k+1)%b.ring.length],L=Math.hypot(bx-ax,bz-az);
            const face={ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,y0:.18,h:b.roofProfile.eavesM};
            const draw=r=>emitGrozavestiWall(r,k,mb,detail,face,rgb('#aeaeae'));
            for(const changes of [{sourceColour:'#ddeeff'},{h:b.h+.01},{overlapCut:true},{ring:[...b.ring].reverse()}])
                assert.equal(draw({...b,...changes}),false);
            assert.equal(draw(b),faces.includes(k));
        });
        for (const m of [mb,detail]) {
            assert.ok(m.p.subarray(0,m.vc*3).every(Number.isFinite));
            for (let i=1;i<m.vc*3;i+=3) assert.ok(m.p[i]>0 && m.p[i]<=b.h);
        }
    }
});

function court(changes={},onRibbon=()=>false) {
    const records=[],mb=new MeshBuilder(true),collision=[],props=[];
    for(const id of [main,hall,shed,pavilion]) {
        const b=record(id);
        records[b.i]={...b,...changes[id]};
    }
    function polygon({x,z,hw,hd,angle}) {
        const c=Math.cos(angle),s=Math.sin(angle);
        return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+c*u*hw+s*v*hd,z-s*u*hw+c*v*hd]);
    }
    const tris=carolCourt(records,data,()=>({solid:mb}),collision,props,polygon,onRibbon);
    assert.equal(tris,mb.ic/3);
    assert.ok(mb.p.subarray(0,mb.vc*3).every(Number.isFinite));
    return {tris,collision,props,buildings:records.filter(Boolean)};
}

test('Two overhead runs and open gates leave room for passage without filling the court',()=>{
    const {tris,collision,props,buildings}=court();
    assert.ok(tris>0 && tris<700);
    assert.deepEqual(collision.map(c=>[c.minH,c.h,c.canopy]),[[2.44,2.65,true],[2.44,2.65,true]]);
    assert.equal(props.filter(p=>p.kind==='canopy-support').length,20);
    assert.equal(props.filter(p=>p.kind==='gate-leaf').length,2);
    assert.equal(props.filter(p=>p.kind==='gate-post').length,2);
    for(const p of props) {
        assert.equal(pointInPolygon(114.3,5.2,p.poly),false);
        for (const b of buildings) for(const [x,z] of p.poly)
            assert.equal(pointInPolygon(x,z,b.ring),false,JSON.stringify([p.kind,b.sourceId,x,z]));
    }
    const [post1,post2]=props.filter(p=>p.kind==='gate-post');
    assert.ok(Math.hypot(post1.x-post2.x,post1.z-post2.z)-post1.hd-post2.hd>4);
    assert.equal(court({},()=>true).props.length,20);
    for(const id of [main,hall,pavilion,shed]) {
        for(const mutation of [{overlapCut:true},{h:6},{sourceColour:'#aaabba'},{ring:[]},{reviewedHeight:false}]) {
            const q=court({[id]:mutation});
            assert.equal(q.tris+q.collision.length+q.props.length,0);
        }
    }
});

test('Only the unlabelled crown in the photographed school drive is excluded',()=>{
    const {lat0,lon0,mPerLat,mPerLon}=data.proj;
    const project=(lat,lon)=>({x:(lon-lon0)*mPerLon,z:(lat0-lat)*mPerLat});
    const masks=id=>pavedReviewAreas(id,project).filter(a=>a.name==='Carol I · w80036986');
    assert.equal(masks('bucharest-romana').length,0);
    const [drive]=masks(key)[0].rings;
    let count=0;
    for(let i=0;i<data.trees.length;i+=3) {
        const x=data.trees[i]/10,z=data.trees[i+1]/10,t=data.trees[i+2],r=data.treeCrownRadii[i/3];
        const [taxon,circ,leaf]=data.treeInfo.slice(i,i+3);
        if (!carolGateCrown(x,z,t,r,'',circ,leaf)) continue;
        count++;
        assert.equal(taxon,-1);
        assert.ok(pointInPolygon(x,z,drive));
        for (const args of [['Acer',circ,leaf],['',1,leaf],['',circ,leaf+1]])
            assert.equal(carolGateCrown(x,z,t,r,...args),false);
        assert.equal(carolGateCrown(x,z,t,r+1,'',circ,leaf),false);
    }
    assert.equal(count,1);
});
