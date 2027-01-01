import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { grozavestiEntrance, emitGrozavestiEntrance } from '../src/grozavesti-entrances.js';

const d=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
function building(sourceId,measured=false) {
    const i=d.buildingIds.indexOf(sourceId),a=d.buildings[i];
    const b={sourceId,i,h:d.buildingRoofProfiles[i].totalM,ring:d.buildingFootprints[i],minH:a[2]/10,
        levels:a[6],flags:a[5],roofProfile:d.buildingRoofProfiles[i],heightSourceCode:d.buildingInfo[i*5+4]};
    applyBuildingReview({key:'bucharest-grozavesti',bRecs:[b],buildingSourceTags:measured ? {[sourceId]:{height:'13'}} : d.buildingSourceTags});
    assert.ok(validRoofProfile(b.roofProfile,b.h));
    return b;
}
test('Plevnei corner house has a photo-estimated single storey and hip only while unmeasured',()=>{
    const id='w458458364', b=building(id), newer=building(id,true);
    assert.deepEqual([b.levels,b.h,b.roofProfile.eavesM,b.roofProfile.shape],[1,6.35,4.6,'hipped']);
    assert.equal(b.roofProfile.heightSource,'street-level review estimate');
    assert.ok(!grozavestiEntrance(newer));
    assert.equal(newer.h,11.6);
    for(const [k,h] of [['w458458376',3.2],['w1558619728',2.9],['w458458363',2.9],['w458458366',14.5]]) {
        const original=building(k);
        assert.equal(original.h,h);
        assert.equal(original.roofProfile.heightSource,'OSM building:levels estimate');
    }
});

test('Grozăvești wash lettering faces the forecourt, bank windows stay above shops and the rest have no invented labels',()=>{
    for(const id of ['w458458364','w458458376','w1558619728','w458458363','w458458366']) {
        const b=building(id), mb=new MeshBuilder(true), detail=new MeshBuilder(true), signs=[];
        assert.ok(grozavestiEntrance(b));
        assert.ok(WALL_TONES[id]);
        const initial=JSON.stringify(b);
        for(const change of [{sourceColour:'#fff'},{ring:b.ring.slice().reverse()},{assembly:true},{passages:[{}]},{overlapCut:true}])
            assert.equal(grozavestiEntrance({...b,...change}),false);
        for(let k=0;k<b.ring.length;k++) {
            const [ax,az]=b.ring[k],[bx,bz]=b.ring[(k+1)%b.ring.length],L=Math.hypot(ax-bx,az-bz);
            const s=Math.sign(signedArea(b.ring))/L, nx=(bz-az)*s,nz=(ax-bx)*s;
            const y0=id==='w458458366' && k>=4 && k<=6 ? 4.38 : .18;
            const edge={ax,az,bx,bz,L,nx,nz,k,y0,h:b.roofProfile.eavesM};
            const start=mb.vc;
            assert.ok(!emitGrozavestiEntrance(b,mb,detail,edge,[],rgb(WALL_TONES[id])));
            const exposure=[{t0:0,t1:1-Number.EPSILON,y0:.18,y1:edge.h}];
            for(const change of [{t0:.25},{t1:.98},{y0:3.2},{y1:2}])
                assert.ok(!emitGrozavestiEntrance(b,mb,detail,edge,[{...exposure[0],...change}],rgb(WALL_TONES[id])));
            assert.equal(mb.vc,start);
            assert.ok(emitGrozavestiEntrance(b,mb,detail,edge,exposure,rgb(WALL_TONES[id]),(name,u,y,w,rise)=>{
                assert.ok(nx<0 && nz>0 && u>=w/2 && u<=L-w/2 && y-rise/2>=y0);
                signs.push([k,name]);
            }));
            for(let i=start*3+1;i<mb.vc*3;i+=3)
                assert.ok(mb.p[i]>=y0-.001 && mb.p[i]<=(id==='w458458376' ? 4.1 : b.h)+.001, id);
        }
        assert.equal(JSON.stringify(b),initial);
        assert.deepEqual(signs,id==='w458458376' ? [[4,'SPALATORIE'],[4,'AUTO']] : id==='w458458366' ? [[6,'CREDITCOOP']] : []);
        for(const m of [mb,detail]) {
            assert.ok(m.p.subarray(0,m.vc*3).every(Number.isFinite));
            assert.ok(m.i.subarray(0,m.ic).every(i=>i<m.vc));
        }
        assert.ok(mb.ic>0 && (mb.ic+detail.ic)/3<1200,id);
    }
});
