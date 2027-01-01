import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { emitFloreascaSouth } from '../src/floreasca-south.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { rgb, MeshBuilder } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';

const sites = [
    ['w669019900',4,14.3,'#295781',14],
    ['w547626902',3,11.4,'#b7ac9f',1],
    ['w1100942491',2,6.2,'#dfdfe2',1],
];

for (const key of ['bucharest-floreasca','bucharest-romana']) {
    const data = readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    function record(sourceId) {
        const i = data.buildingIds.indexOf(sourceId);
        assert.ok(i >= 0,sourceId);
        const row = data.buildings[i], roofProfile = data.buildingRoofProfiles[i];
        return {i,sourceId,roofProfile,ring:data.buildingFootprints[i],h:roofProfile.totalM,
            levels:row[6],flags:row[5],heightSourceCode:data.buildingInfo[i*5+4]};
    }
    test(key+' keeps each footprint, prefers source heights and applies the three street profiles', () => {
        for (const [id,levels,h,tone] of sites) {
            const b = record(id);
            applyBuildingReview({key,bRecs:[b]});
            assert.equal(b.ring,data.buildingFootprints[b.i]);
            assert.deepEqual([b.levels,b.h,b.roofProfile.shape,b.roofProfile.eavesM],[levels,h,'flat',h]);
            assert.equal(WALL_TONES[id],tone);
            assert.equal(b.flags & 1,0);
            const tagged = record(id);
            applyBuildingReview({key,bRecs:[tagged],buildingSourceTags:{[id]:{'roof:shape':'hipped'}}});
            assert.equal(tagged.roofProfile,data.buildingRoofProfiles[b.i]);
            assert.ok(!tagged.reviewedHeight);
        }
    });

    test(key+' replaces the curved curtain wall and only the observed residential street faces', () => {
        let triangles = 0;
        for (const [id,,h,tone,expected] of sites) {
            const b = record(id);
            applyBuildingReview({key,bRecs:[b]});
            const {ring} = b, sign = Math.sign(signedArea(ring));
            let count = 0;
            for (const [j,[ax,az]] of ring.entries()) {
                const [bx,bz] = ring[(j+1)%ring.length];
                const L = Math.hypot(bx-ax,bz-az), ux = (bx-ax)/L, uz = (bz-az)/L;
                const nx = sign*uz, nz = -sign*ux, y0 = .18;
                const mb = new MeshBuilder(true), detail = new MeshBuilder(true);
                const emit = extra => emitFloreascaSouth(mb,detail,{...b,...extra},
                    {ax,az,bx,bz,nx,nz,L,h,y0},rgb(tone));
                for (const extra of [{ring:ring.slice(1)},{overlapCut:true},{assembly:true},
                    {sourceColour:'#abcd00'},{minH:1},{passages:[{}]},{reviewedHeight:false}])
                    assert.equal(emit(extra),false);
                assert.equal(mb.ic+detail.ic,0);
                if (!emit({})) continue;
                count++;
                if (id==='w547626902') assert.ok(nx<-.99);
                if (id==='w1100942491') assert.ok(nx>.99);
                let surfaceArea = 0;
                for (const mesh of [mb,detail]) {
                    triangles += mesh.ic/3;
                    for (let i=0; i<mesh.vc*3; i+=3) {
                        const x=mesh.p[i]-ax, y=mesh.p[i+1], z=mesh.p[i+2]-az;
                        const u=x*ux+z*uz, d=x*nx+z*nz;
                        assert.ok(u>=-.001 && u<L+.001 && d>-.05 && d<1.15 && y>y0-.001 && y<h+.001,
                            [id,j,u,d,y]);
                    }
                }
                if (id==='w669019900') {
                    // Adjacent strips exactly tile each arc segment from ground to roof.
                    for (let i=0;i<mb.vc*3;i+=12) surfaceArea +=
                        Math.hypot(mb.p[i+3]-mb.p[i],mb.p[i+5]-mb.p[i+2])*(mb.p[i+7]-mb.p[i+1]);
                    assert.ok(Math.abs(surfaceArea-L*(h-y0))<.025,[id,j,surfaceArea,L*(h-y0)]);
                }
            }
            assert.equal(count,expected,id);
        }
        assert.ok(triangles<2100,triangles);
    });
}
