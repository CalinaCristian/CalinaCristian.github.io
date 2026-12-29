import test from 'node:test';
import assert from 'node:assert/strict';
import { parkingRuns } from '../src/parking-layout.js';
import { sourceSidewalkSides } from '../src/sidewalk-source.js';

test('a limited fill reaches across large lots without changing any candidate parking bay', () => {
    for (const radius of [33.15, 72.1, 184.6]) {
        const candidates = spread => {
            const list = [];
            for (const {row,v,start,count} of parkingRuns(radius,null,spread))
                for (let j=0,u=start; j<count && u<radius; j++,u+=2.6)
                    list.push([row,v.toFixed(5),u.toFixed(5)].join('/'));
            return list;
        };
        const wide=candidates(true), old=candidates(false);
        assert.ok(new Set(wide.slice(0,40).map(id=>id.split('/')[0])).size >= 5);
        assert.deepEqual(wide.sort(),old.sort());
        assert.equal(wide.length,new Set(wide).size);
    }
    const measured = {rowBearingDeg:40,stallBearingDeg:105,alternateStallBearingDeg:155};
    assert.deepEqual([...parkingRuns(130,measured,true)],[...parkingRuns(130,measured,false)]);
});

test('parking aisles stay open at stall edges without losing source walkways or access streets', () => {
    const aisle = {highway:'service',service:'parking_aisle'};
    const a={x:0,z:0}, b={x:0,z:12};
    function widths(tags, changes={}) {
        const r=sourceSidewalkSides({roadSourceGeometry:[{sourceId:'w737770101',projected:[[0,0],[0,12]],tags}]},
            {road:0,a,b,sidewalk:1.1,...changes});
        return [r.leftM,r.rightM];
    }
    assert.deepEqual(widths(aisle),[0,0]);
    assert.deepEqual(widths({...aisle,sidewalk:'left'}),[1.1,0]);
    for (const overrides of [{bridge:true},{roadWidthSource:true},{deckWalk:true}])
        assert.deepEqual(widths(aisle,overrides),[1.1,1.1]);
    assert.deepEqual(widths({highway:'service'}),[1.1,1.1]);
});
