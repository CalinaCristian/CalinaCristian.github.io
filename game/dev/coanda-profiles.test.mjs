import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile, roofMesh } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';

const shared = {
    w1449310916:[1,5.4], w1449310918:[1,5.7], w1449310953:[2,9.6],
    w245083640:[1,6.6], w1449310895:[3,10.6],
};
const expected = {
    romana: { ...shared, w245083618:[1,6.2], w245083690:[1,6.5], w245083660:[1,6.3], w1449310949:[1,8.2] },
    floreasca: shared,
    unirii: { w1111622063:[1,6.9] },
};
for (const [area,rows] of Object.entries(expected)) {
    test(area + ' keeps the photographed profiles on their own mapped rings', () => {
        const key = 'bucharest-' + area;
        const data = readDistrictData(new URL('../data/'+key+'.bin.gz', import.meta.url));
        const bRecs = Object.keys(rows).map(sourceId => {
            const i = data.buildingIds.indexOf(sourceId);
            assert.ok(i >= 0,sourceId);
            return { sourceId, i, ring:data.buildingFootprints[i], roofProfile:data.buildingRoofProfiles[i],
                h:data.buildingRoofProfiles[i].totalM, heightSourceCode:data.buildingInfo[i*5+4],
                levels:data.buildings[i][6], flags:data.buildings[i][5] };
        });
        const audit = applyBuildingReview({key,bRecs});
        assert.deepEqual(audit.applied.sort(),Object.keys(rows).sort());
        for (const {sourceId:id, i, ring, h, levels, roofProfile:p, flags} of bRecs) {
            assert.equal(ring, data.buildingFootprints[i]);
            assert.deepEqual([levels,h],rows[id],id);
            assert.equal(flags & 1,0);
            assert.ok(validRoofProfile(p,h),id);
            const roof = roofMesh(ring, data.buildingHoleFootprints[i] || [], p, triangulate);
            const top = Math.max(...roof.faces.flat().map(v => v[1]));
            assert.ok(Math.abs(top-h)<.001,id);
        }
    });
}
