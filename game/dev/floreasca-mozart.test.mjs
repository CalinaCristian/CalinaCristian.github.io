import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { emitMozartWall } from '../src/floreasca-mozart.js';
import { MeshBuilder } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { WALL_TONES } from '../src/building-wall-tones.js';

const key = 'bucharest-floreasca';
const data = readDistrictData(new URL('../data/bucharest-floreasca.bin.gz', import.meta.url));
function record(sourceId) {
    const i = data.buildingIds.indexOf(sourceId);
    assert.ok(i >= 0,sourceId);
    const b = data.buildings[i], roofProfile = data.buildingRoofProfiles[i];
    return { i, sourceId, ring:data.buildingFootprints[i], h:roofProfile.totalM, roofProfile,
        heightSourceCode:data.buildingInfo[i*5+4], levels:b[6], flags:b[5], style:data.styles[b[0]] };
}

test('Mozart and Georges Bizet retain mapped heights, outlines and roof tags', () => {
    const ids=['w39348911','w39348912','w39348913','w39348401','w39348915'];
    const bRecs=ids.map(record);
    applyBuildingReview({key,bRecs});
    assert.deepEqual(bRecs.slice(0,4).map(b=>[b.levels,b.h,b.roofProfile.shape,b.roofProfile.eavesM]),[
        [2,8.2,'gabled',5.8],[2,9,'gabled',6.6],[2,8,'hipped',6.4],[2,8.4,'gabled',5.8]
    ]);
    assert.equal(bRecs[4].roofProfile,data.buildingRoofProfiles[bRecs[4].i]);
    assert.equal(bRecs[4].roofColour,'#aa5d4a');
    for(const b of bRecs) {
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.ok(WALL_TONES[b.sourceId]);
    }
    for(const id of ids.slice(0,4)) {
        const b=record(id);
        const audit=applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[id]:{'roof:height':'1.3'}}});
        assert.ok(audit.osmKept.includes(id));
        assert.equal(b.roofProfile,data.buildingRoofProfiles[b.i]);
    }
});

test('street details stay on the photographed sides, inside each mapped wall and its gable', () => {
    const counts = {w39348396:3,w39348397:3,w39348398:1,w39348401:1,w39348912:1,w39348913:1,w39348914:4,
        w39348911:0,w39348915:0};
    const bRecs=Object.keys(counts).map(record);
    applyBuildingReview({key,bRecs});
    let triangles=0;
    for(const b of bRecs) {
        const {ring,sourceId}=b, h=b.roofProfile.eavesM;
        let count=0;
        for(let k=0;k<ring.length;k++) {
            const [ax,az]=ring[k],[bx,bz]=ring[(k+1)%ring.length];
            const L=Math.hypot(bx-ax,bz-az), ux=(bx-ax)/L, uz=(bz-az)/L, s=Math.sign(signedArea(ring));
            const nx=uz*s, nz=-ux*s, y0=.18;
            const mb=new MeshBuilder(true),detail=new MeshBuilder(true);
            const emit=(building,wall={})=>emitMozartWall(mb,detail,building,{ax,az,bx,bz,nx,nz,L,h,y0,...wall},[205,208,203]);
            assert.equal(emit({...b,levels:3}),false);
            assert.equal(emit({...b,overlapCut:true}),false);
            assert.equal(emit(b,{h:h+.5}),false);
            assert.equal(mb.ic+detail.ic,0);
            if (!emit(b)) continue;
            count++;
            assert.ok(mb.ic>120 && detail.ic>0);
            for(const mesh of [mb,detail]) {
                triangles+=mesh.ic/3;
                for(let i=0;i<mesh.vc*3;i+=3) {
                    const x=mesh.p[i]-ax, y=mesh.p[i+1], z=mesh.p[i+2]-az;
                    const u=x*ux+z*uz, d=x*nx+z*nz;
                    const top=(sourceId==='w39348398' || sourceId==='w39348401')
                        ? h+b.roofProfile.riseM*(1-Math.abs(2*u/L-1)) : h;
                    assert.ok(u>=-.001 && u<L+.001 && d>-.07 && d<1 && y>y0-.001 && y<top+.001,
                        [sourceId,k,u,d,y]);
                }
            }
        }
        assert.equal(count,counts[sourceId],sourceId);
    }
    assert.ok(triangles<8500,triangles);
});
