import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { OLD_TOWN_STREET_HEIGHTS, STREET_HEIGHTS } from '../src/building-review-street-heights.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { sourceBuildingProfile } from '../src/spots/source-buildings.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { emitStreetFront } from '../src/reviewed-street-fronts.js';
import { signedArea } from '../src/world-shared.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';

const notes = readFileSync(new URL('../research/bucharest-street-heights.md', import.meta.url),'utf8');
const otherSources = {
    w1480407691:'https://commons.wikimedia.org/wiki/File:Calarasi_106_-_1.jpg',
    w1480407692:'https://commons.wikimedia.org/wiki/File:Calarasi_108.jpg',
    w452227438:'https://www.mapillary.com/app/?pKey=133786828783775&focus=photo',
    w174965587:'https://www.mapillary.com/app/?pKey=1343581999370409&focus=photo',
    w772667111:'https://www.mapillary.com/app/?pKey=1145444315883469&focus=photo',
    w295281366:'https://www.mapillary.com/app/?pKey=171562474886838&focus=photo',
    w772667104:'https://hotnews.ro/wp-content/uploads/2024/04/image-2022-03-22-25450298-0-calea-serban-voda-35-39-3.jpg',
    w1464553528:'https://commons.wikimedia.org/wiki/File:Calarasi_107.jpg',
    w1464553529:'https://commons.wikimedia.org/wiki/File:Calarasi_109.jpg',
    w245117723:'https://commons.wikimedia.org/wiki/File:Calarasi_109.jpg',
};
const profiles = new Map();
for (const [key, rows] of Object.entries(STREET_HEIGHTS)) {
    const data = readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    for (const [sourceId,row] of Object.entries(rows)) {
        if (profiles.has(sourceId)) assert.deepEqual(profiles.get(sourceId),row,sourceId);
        profiles.set(sourceId,row);
    }
    test(key+' reviewed streets retain source geometry and defer to future OSM measurements', () => {
        const buildings = Object.keys(rows).map(sourceId=>{
            const i=data.buildingIds.indexOf(sourceId);
            assert.ok(i>=0 && i===data.buildingIds.lastIndexOf(sourceId),sourceId);
            assert.ok(WALL_TONES[sourceId],sourceId);
            const entry=notes.split('\n').find(line=>line.startsWith('| ['+sourceId+']'));
            assert.ok(entry?.includes(otherSources[sourceId] || 'https://www.propertyindex.ro/uploads/'),sourceId);
            assert.ok(entry.includes('| '+rows[sourceId].levels+' | '+rows[sourceId].h+' | '),sourceId);
            const roofProfile=data.buildingRoofProfiles[i];
            return {sourceId, ring:data.buildingFootprints[i], roofProfile,
                heightSourceCode:data.buildingInfo[5*i+4], levels:data.buildings[i][6], h:roofProfile.totalM};
        });
        const bRecs=structuredClone(buildings);
        applyBuildingReview({key,bRecs,buildingSourceTags:data.buildingSourceTags});
        for (const [i,b] of bRecs.entries()) {
            const r=rows[b.sourceId], p=b.roofProfile;
            assert.deepEqual([b.h,b.levels,p.eavesM,p.shape,p.heightSource],
                [r.h,r.levels,+(r.h-(r.riseM||0)).toFixed(2),r.roofShape||'flat','street-level review estimate'],b.sourceId);
            assert.ok(validRoofProfile(p,b.h),b.sourceId);
            assert.deepEqual(b.ring,buildings[i].ring);
        }
        for (const tag of ['height','building:levels','roof:shape','roof:height','min_height']) {
            const records=structuredClone(buildings);
            const tags=Object.fromEntries(Object.keys(rows).map(id=>[id,{[tag]:'1'}]));
            applyBuildingReview({key,bRecs:records,buildingSourceTags:tags});
            assert.deepEqual(records,buildings);
        }
    });

    const indices={w183889459:5,w183889458:5,w183889447:0,w659661212:2,w1078908507:1,w1071303644:4};
    const selected=Object.entries(indices).filter(([id])=>rows[id]);
    if (!selected.length) continue;
    test(key+' photographed street edges alone receive the window and balcony geometry', () => {
        for (const [id,index] of selected) {
            const poly=data.buildingFootprints[data.buildingIds.indexOf(id)];
            const height=rows[id].h-(rows[id].riseM||0);
            for (const ring of [poly,[...poly].reverse()]) {
                let count=0;
                for (const [i,[ax,az]] of ring.entries()) {
                    const [bx,bz]=ring[(i+1)%ring.length];
                    const L=Math.hypot(bx-ax,bz-az), sign=Math.sign(signedArea(ring));
                    const edge={ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,y0:0,h:height};
                    const wall=new MeshBuilder(true), detail=new MeshBuilder(), colour=rgb(WALL_TONES[id]);
                    for (const change of [{y0:1},{h:height+2},{ax:ax+2,bx:bx+2}])
                        assert.equal(emitStreetFront(wall,detail,id,{...edge,...change},colour),false);
                    assert.equal(wall.ic+detail.ic,0);
                    if (!emitStreetFront(wall,detail,id,edge,colour)) continue;
                    count++;
                    assert.ok(ring[i]===poly[index] || ring[(i+1)%ring.length]===poly[index]);
                    assert.ok(detail.ic>240 && wall.ic+detail.ic<3000);
                    for (const mesh of [wall,detail]) {
                        assert.ok(mesh.i.subarray(0,mesh.ic).every(n=>n<mesh.vc));
                        for (let v=0;v<mesh.vc*3;v+=3) {
                            const [x,y,z]=mesh.p.subarray(v,v+3);
                            const depth=(x-ax)*edge.nx+(z-az)*edge.nz;
                            assert.ok(depth>=-.004 && depth<1 && y>=0 && y<=height+.001,id);
                        }
                    }
                }
                assert.equal(count,1,id);
            }
        }
    });
}

test('street evidence covers unique outlines and agrees with all Old Town copies',()=>{
    assert.equal(profiles.size,83);
    assert.equal(Object.keys(OLD_TOWN_STREET_HEIGHTS).length,11);
    const raw=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
    const reviewed=spotHeightData(raw);
    assert.equal(spotHeightData(reviewed),reviewed);
    for (const [id,r] of Object.entries(OLD_TOWN_STREET_HEIGHTS)) {
        const i=raw.buildings.findIndex(b=>b.id===id);
        const b=raw.buildings[i], model=reviewed.buildings[i], {profile}=sourceBuildingProfile(model);
        assert.deepEqual(profiles.get(id),r,id);
        assert.equal(b.estimatedHeight,undefined);
        assert.equal(model.poly,b.poly);
        assert.deepEqual([profile.totalM,model.reviewedFloors,profile.shape],[r.h,r.levels,r.roofShape||r.roof]);
        for (const extra of [{roofH:2},{estimatedRoof:'flat'},{roofTags:{'roof:levels':1}},{h:6},{lv:3},
            {hasParts:true},{part:true},{estimatedHeight:10},{minH:1},{estimatedLevels:3}]) {
            const data={id:raw.id,buildings:[{...b,...extra}]};
            assert.equal(spotHeightData(data),data);
        }
    }
});
