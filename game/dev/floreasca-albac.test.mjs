import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { emitFloreascaSouth } from '../src/floreasca-south.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { rgb, MeshBuilder } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';

const sites = [
    ['w373440268',6,20.8,'flat','#c39783',5],
    ['w373440238',4,15,'hipped','#e5e4dd',1],
    ['w1441700094',3,11.7,'gabled','#e7e3d7',1],
    ['w472154352',4,15,'hipped','#d9d5cb',1],
];

for (const key of ['bucharest-floreasca','bucharest-romana']) {
    const data = readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    for (const [sourceId,levels,height,shape,tone,expected] of sites) {
        test(key+' Albac '+sourceId+' keeps the mapped ring and limits windows to observed walls', () => {
            const i = data.buildingIds.indexOf(sourceId);
            assert.ok(i >= 0);
            const row = data.buildings[i], ring = data.buildingFootprints[i], roofProfile = data.buildingRoofProfiles[i];
            const b = {i,sourceId,roofProfile,ring,h:roofProfile.totalM,levels:row[6],
                flags:row[5],heightSourceCode:data.buildingInfo[i*5+4]};
            const measured = {...b,heightSourceCode:0,h:18};
            const tagged = {...b};
            applyBuildingReview({key,bRecs:[measured]});
            assert.equal(measured.h,18);
            applyBuildingReview({key,bRecs:[tagged],buildingSourceTags:{[sourceId]:{'roof:height':'1.8'}}});
            assert.equal(tagged.roofProfile,roofProfile);
            applyBuildingReview({key,bRecs:[b]});
            assert.equal(b.ring,ring);
            assert.deepEqual([b.levels,b.h,b.roofProfile.shape],[levels,height,shape]);
            assert.equal(WALL_TONES[sourceId],tone);
            assert.ok(validRoofProfile(b.roofProfile,height));
            const mesh = roofMesh(ring,[],b.roofProfile,triangulate);
            assert.ok(Math.abs(Math.max(...mesh.faces.flat().map(v=>v[1]))-height)<.001);
            const sign = Math.sign(signedArea(ring)), h = b.roofProfile.eavesM, y0 = .18;
            let count = 0, triangles = 0;
            for (const [j,[ax,az]] of ring.entries()) {
                const [bx,bz] = ring[(j+1)%ring.length];
                const L = Math.hypot(bx-ax,bz-az), ux = (bx-ax)/L, uz = (bz-az)/L;
                const nx = sign*uz, nz = -sign*ux;
                const mb = new MeshBuilder(true), detail = new MeshBuilder(true);
                const emit = extra => emitFloreascaSouth(mb,detail,{...b,...extra},
                    {ax,az,bx,bz,nx,nz,L,h,y0},rgb(tone));
                for (const extra of [{ring:ring.slice(1)},{overlapCut:true},{assembly:true},
                    {sourceColour:'#abcd00'},{minH:1},{holes:[{}]},{passages:[{}]},{reviewedHeight:false}])
                    assert.equal(emit(extra),false);
                assert.equal(mb.ic+detail.ic,0);
                if (!emit({})) continue;
                count++;
                if (sourceId==='w373440238') assert.ok(nx>.65 && nz>.7);
                if (sourceId==='w1441700094') assert.ok(nx<-.7 && nz>.65);
                if (sourceId==='w472154352') assert.ok(nx>.99);
                for (const part of [mb,detail]) {
                    triangles += part.ic/3;
                    for (let v=0; v<part.vc*3; v+=3) {
                        const x=part.p[v]-ax, y=part.p[v+1], z=part.p[v+2]-az;
                        const u=x*ux+z*uz, d=x*nx+z*nz;
                        assert.ok(u>=-.001 && u<L+.001 && d>-.05 && d<.92 && y>y0-.001 && y<h+.001,
                            [sourceId,j,u,d,y]);
                    }
                }
            }
            assert.equal(count,expected);
            assert.ok(triangles < 440,triangles);
        });
    }
}
