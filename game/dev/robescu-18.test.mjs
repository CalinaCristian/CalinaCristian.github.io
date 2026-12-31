import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { emitRobescu18 } from '../src/robescu-18.js';

const d = readDistrictData(new URL('../data/bucharest-unirii.bin.gz', import.meta.url));
const id = 'w263312825', i = d.buildingIds.indexOf(id), ring = d.buildingFootprints[i];
const colour = rgb(WALL_TONES[id]);
const b = { sourceId:id, ring, h:d.buildings[i][1]/10, roofProfile:d.buildingRoofProfiles[i],
    heightSourceCode:d.buildingInfo[i*5+4] };
applyBuildingReview({ key:'bucharest-unirii', bRecs:[b], buildingSourceTags:d.buildingSourceTags });
function edge(r,j) {
    const [ax,az] = r[j], [bx,bz] = r[(j+1)%r.length], L = Math.hypot(bx-ax,bz-az);
    const s = Math.sign(signedArea(r));
    return {ax,az,bx,bz,L,nx:s*(bz-az)/L,nz:s*(ax-bx)/L,y0:.18,h:b.h};
}

test('Robescu 18 and 16 share one surveyed envelope with only two photographed elevations', () => {
    assert.deepEqual([b.h,b.levels,b.roofProfile.shape],[5.8,1,'flat']);
    assert.equal(WALL_TONES[id],'#b89962');
    for (const r of [ring,[...ring].reverse()]) {
        const accepted = [];
        let triangles = 0;
        for (let j=0;j<r.length;j++) {
            const e = edge(r,j);
            const wall = new MeshBuilder(true), detail = new MeshBuilder();
            if (!emitRobescu18(wall,detail,id,e,colour)) {
                assert.equal(wall.ic+detail.ic,0);
                continue;
            }
            const face = r===ring ? j : (r.length-2-j+r.length)%r.length;
            accepted.push(face);
            triangles += (wall.ic+detail.ic)/3;
            for (const mb of [wall,detail]) {
                assert.ok(mb.ic>0 && mb.i.subarray(0,mb.ic).every(idx=>idx<mb.vc));
                for (let k=0;k<mb.vc*3;k+=3) {
                    const [x,y,z] = mb.p.subarray(k,k+3);
                    const depth = (x-e.ax)*e.nx + (z-e.az)*e.nz;
                    const along = (x-e.ax)*(e.bx-e.ax)/e.L + (z-e.az)*(e.bz-e.az)/e.L;
                    assert.ok(y>=e.y0-.001 && y<=b.h+.001);
                    assert.ok(depth>=-.003 && depth<=.204);
                    assert.ok(along>=-.001 && along<=e.L+.001);
                }
            }
            // The four ochre bays are east of both pale bays in either winding.
            const panels = hex => {
                const rgbValue = rgb(hex), centres = [];
                for (let k=0;k<wall.vc*3;k+=12) {
                    if (rgbValue.every((v,t)=>v===wall.c[k+t]))
                        centres.push((wall.p[k]+wall.p[k+3])/2);
                }
                return centres;
            };
            const timber = panels('#4d2c20'), pale = panels('#f6f4ed');
            assert.equal(timber.length,face===0 ? 4 : 2);
            assert.equal(pale.length,face===0 ? 2 : 0);
            assert.equal(panels('#b89962').length,1);
            assert.equal(panels('#c2c1be').length,face===0 ? 1 : 0);
            if (face===0) assert.ok(Math.min(...timber)>Math.max(...pale));
        }
        assert.deepEqual(accepted.sort(),[0,1]);
        assert.ok(triangles<2600);
    }
});

test('a changed profile, footprint, ground band or way falls back before writing geometry', () => {
    for (const j of [0,1]) {
        const e = edge(ring,j), wall = new MeshBuilder(true), detail = new MeshBuilder();
        for (const change of [{h:28.8},{y0:1},{L:e.L+.3},{ax:e.ax+1,bx:e.bx+1},{nz:-e.nz,nx:-e.nx}])
            assert.equal(emitRobescu18(wall,detail,id,{...e,...change},colour),false);
        assert.equal(emitRobescu18(wall,detail,'w187078740',e,colour),false);
        assert.equal(wall.ic+detail.ic,0);
    }
});
