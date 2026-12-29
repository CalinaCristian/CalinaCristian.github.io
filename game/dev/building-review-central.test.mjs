import test from 'node:test';
import assert from 'node:assert/strict';
import { applyBuildingReview, BUILDING_REVIEW } from '../src/building-review.js';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { officeFrame } from '../src/reviewed-office-frame.js';
import { hangarFront } from '../src/seatac-hangar.js';

test('the same reviewed way in overlapping Bucharest packs keeps the same building details', () => {
    const seen = new Map();
    for (const [key,rows] of Object.entries(BUILDING_REVIEW)) {
        if (!key.startsWith('bucharest-')) continue;
        for (const id of readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url)).buildingIds) {
            if (seen.has(id)) assert.deepEqual(rows[id],seen.get(id),id);
            seen.set(id,rows[id]);
        }
    }
});

test('Casa Eliad has a raised main floor below a separate roof and retains any later survey', () => {
    const profile = {totalM:28.8,shape:'flat',riseM:0,eavesM:28.8,heightSource:'style estimate'};
    const b = {sourceId:'w82978172',roofProfile:profile,h:28.8,flags:1};
    applyBuildingReview({key:'bucharest-unirii',bRecs:[b]});
    assert.equal(b.h,9);
    assert.equal(b.levels,1);
    assert.equal(b.roofProfile.eavesM,6.4);
    assert.equal(b.roofProfile.shape,'hipped');
    assert.equal(b.flags&1,0);
    const newer = {sourceId:b.sourceId, h:10, levels:2, sourceColour:'#EEEEEE', colour:'#EEEEEE',
        heightSourceCode:0, roofProfile:{...profile,totalM:10,originalOSM:{'roof:shape':'flat'}}};
    applyBuildingReview({key:'bucharest-unirii',bRecs:[newer]});
    assert.deepEqual([newer.h,newer.levels,newer.roofProfile.shape,newer.colour],[10,2,'flat','#EEEEEE']);
});

test('reviewed office cladding follows the edge and stops at the eaves', () => {
    for (const kind of ['day','stone','bridge']) {
        const boxes = [];
        officeFrame({box:(...args)=>boxes.push(args)},kind,0,0,0,24,1,0,.2,32.4,9,10);
        assert.ok(boxes.length>9);
        for (const [x,y,z,w,h,d,angle] of boxes) {
            assert.ok(x>0 && x<d && y>2.9 && y+h<=32.401);
            assert.ok(z-w*.5>0 && z+w*.5<24);
            assert.equal(angle,-Math.PI/2);
        }
    }
});

test('SeaTac aircraft doors only cover the long apron edge and keep LiDAR attribution', () => {
    const b = {sourceId:'w53199586', roofProfile:{totalM:9,shape:'flat'}, heightSourceCode:2};
    applyBuildingReview({key:'seattle-seatac',bRecs:[b]});
    assert.equal(b.h,30.5);
    assert.equal(b.roofProfile.heightSource,'LiDAR estimate');
    const boxes = [], mesh = {box:(...args)=>boxes.push(args)};
    hangarFront(mesh,0,0,0,142,1,0,0,b.h,[255,255,255]);
    hangarFront(mesh,0,0,0,42,-1,0,0,b.h,[255,255,255]);
    assert.equal(boxes.length,0);
    hangarFront(mesh,0,0,0,142,-1,0,0,b.h,[255,255,255]);
    assert.ok(boxes.length>16);
    for (const [x,y,z,w,h] of boxes) assert.ok(x<0 && z-w/2>=0 && z+w/2<=142 && y+h<=b.h);
});
