import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { emitGrozavestiWall } from '../src/grozavesti-fronts.js';
import { signedArea } from '../src/world-shared.js';
import { buildLandmarkGrounds } from '../src/world-landmark-grounds.js';
import { Group } from '../vendor/three.module.min.js';

const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
function reviewed(sourceId,measured=false) {
    const i=data.buildingIds.indexOf(sourceId),a=data.buildings[i],p=data.buildingRoofProfiles[i];
    const b={sourceId,i,levels:a[6],flags:a[5],minH:a[2]/10,h:p.totalM,roofProfile:p,
        heightSourceCode:data.buildingInfo[i*5+4],ring:data.buildingFootprints[i],holes:data.buildingHoleFootprints[i]||[]};
    const tags=measured ? {[sourceId]:{height:'17.5'}} : data.buildingSourceTags;
    const before=JSON.stringify([b.ring,b.holes,b.minH]);
    applyBuildingReview({key:'bucharest-grozavesti',bRecs:[b],buildingSourceTags:tags});
    assert.equal(JSON.stringify([b.ring,b.holes,b.minH]),before);
    assert.ok(validRoofProfile(b.roofProfile,b.h),sourceId);
    return b;
}

test('Belvedere yard and Grădinița 168 retain OSM heights and courtyard',()=>{
    for (const [id,shape,total] of [['w247015090','hipped',10],['w247015128','gabled',6],
        ['r18257359','hipped',7],['w247015076','hipped',15]]) {
        const b=reviewed(id);
        assert.equal(b.h,total);
        assert.equal(b.roofProfile.shape,shape);
        assert.equal(b.roofProfile.heightSource,'OSM height');
        assert.equal(b.holes.length,id==='r18257359'?1:0);
    }
    for (const id of ['w188107476','w188107504']) assert.equal(reviewed(id).h,8);
    for (const id of ['w188107476','w188107504','w553089031','w247015076']) assert.ok(WALL_TONES[id],id);
});

test('Ministry inventory and school profiles replace inherited heights until measured',()=>{
    const shed=reviewed('w1558940801'), [ux,uz]=shed.roofProfile.axis;
    const [[x,z],[u,v]]=shed.ring;
    assert.equal(shed.roofProfile.shape,'gabled');
    assert.ok(Math.abs((u-x)*ux+(v-z)*uz)/Math.hypot(u-x,v-z)>.999);
    for (const [id,levels,top] of [['w156816288',12,34.8],['w80036986',2,14.95],['w312139189',1,7.55],
        ['w458458371',1,6.75],['w458458373',1,5.35],['w170952560',2,8.2],['w170952566',1,7],['w170952568',1,7]]) {
        const b=reviewed(id);
        assert.equal(b.levels,levels,id);
        assert.equal(b.h,top,id);
        assert.equal(reviewed(id,true).reviewedHeight,undefined);
    }
});
test('the supported corridor crosses the yard without the floating-volume fallback filling it in',()=>{
    const link={...reviewed('w1331434735'),type:'corridor'};
    const result=buildLandmarkGrounds({LANDMARKS:[],landmarks:[],group:new Group(),data,
        bRecs:[link],onRibbon:()=>false,isWater:()=>false});
    assert.equal(link.minH,12);
    assert.equal(result.floatingSupport.columns,0);
});
test('Ghercu, Carol I, Calea Giulești and tower frames are finite and stay above the source base',()=>{
    let tris=0;
    for(const [id,walls] of [['w80036986',[6,7]],['w256807103',[0]],['w553088730',[0,1,2,3,4,5,6]],
        ['w553088724',[1]],['w553088722',[5]],['w1331434735',[0,1,2,3]],['w1558940801',[0,1,2,3]],
        ['w170952560',[0]],['w170952566',[2]],['w170952568',[2]]]) {
        const b=reviewed(id),mb=new MeshBuilder(true),detail=new MeshBuilder();
        const sign=signedArea(b.ring)>0?1:-1;
        assert.equal(b.minH,id==='w1331434735'?12:0);
        b.ring.forEach(([ax,az],k)=>{
            const [bx,bz]=b.ring[(k+1)%b.ring.length],L=Math.hypot(bx-ax,bz-az);
            const face={ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,y0:b.minH||.18,h:b.roofProfile.eavesM};
            const emit=v=>emitGrozavestiWall(v,k,mb,detail,face,rgb(WALL_TONES[id]));
            const prev=mb.ic+detail.ic;
            for (const mutation of [{assembly:true},{overlapCut:true},{reviewedHeight:false},{sourceColour:'#caeca0'},
                {sourceRoofColour:'#ef8000'},{passages:[{}]},{holes:[b.ring]},{ring:b.ring.slice().reverse()}])
                assert.equal(emit({...b,...mutation}),false);
            assert.equal(mb.ic+detail.ic,prev);
            assert.equal(emit(b),walls.includes(k),id+' wall '+k);
        });
        for (const mesh of [mb,detail]) {
            assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
            for(let i=1;i<mesh.vc*3;i+=3) assert.ok(mesh.p[i]>=b.minH-.001 && mesh.p[i]<=b.h+.001,id);
            tris+=mesh.ic/3;
        }
    }
    assert.ok(tris<3500,'street frontage budget '+tris);
});
