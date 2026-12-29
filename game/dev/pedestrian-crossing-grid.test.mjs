import test from 'node:test';
import assert from 'node:assert/strict';
import { Pedestrians } from '../src/traffic.js';
import { Grid } from '../src/traffic-shared.js';

test('both grid paths preserve negative boundaries and bucket order across hash collisions', () => {
    for (const fixed of [true,false]) {
        const grid = new Grid(4,1,fixed);
        const items = [-8.01,-8,-7.99,-.001,0,4,32].map((x,i) => ({x,z:0,i}));
        grid.build(items);
        const ids = [];
        grid.query(-4,0,4,v => ids.push(v.i));
        assert.deepEqual(ids,[2,1,3,4]);
        grid.build(items.slice(3));
        const seen = [];
        grid.query(0,0,0,v => seen.push(v.i));
        assert.deepEqual(seen,[4]);
    }
});

test('a clear step checks each vehicle only once, while close contact still pushes out', () => {
    const c = Object.create(Pedestrians.prototype);
    let queries = 0;
    const bus = { x:0, z:0, y:.24, heading:Math.PI/4, length:12, width:2.5 };
    c.t = { grid:{ items:[bus], query(x,z,r,visit) { queries++; visit(bus); } } };
    c._fr = 1;
    c.stats = { pushes:0 };
    const p = { x:8, z:-6, state:'stand' };
    assert.equal(c.avoidVehicles(p,7,-6,true),false);
    assert.equal(queries,1);
    assert.equal(c.avoidVehicles(p,p.x,p.z,false),false);
    assert.equal(queries,1);
    // In the nose of a long diagonal bus, moving away from its centre.
    p.x = p.z = 4;
    assert.equal(c.avoidVehicles(p,3.9,3.9,true),false);
    assert.equal(c.stats.pushes,1);
    assert.ok(Math.abs(p.x-p.z)/Math.SQRT2 >= bus.width/2 + .3);
});

function crowd(list) {
    const c = Object.create(Pedestrians.prototype);
    Object.assign(c, { grid: new Grid(8, 11), list, vehicleStepClearsPerson: () => false });
    c.buildGrid();
    return c;
}

test('crossing snapshot retains road occupants and leaves sidewalk contacts on the full grid', () => {
    const p = [
        {x:-8,z:-8,onRoad:false,state:'walk'},
        {x:-8,z:-9,onRoad:true,sleeping:true},
        {x:-8,z:-11,onRoad:true,prone:true},
        {x:-8,z:-13,onRoad:false,state:'wait'},
    ];
    const c = crowd(p);
    const grid = c.crossingGrid();
    assert.deepEqual(grid.items, [p[1], p[2]]);
    assert.deepEqual(c.near(-8, -8, .5), [p[0]]);
    for (const person of p) person.onRoad = false;
    c.buildGrid();
    assert.equal(c.crossingGrid(), grid);
    assert.equal(grid.items.length, 0);
    assert.equal(c.obstacleGap({}, 18, 1/30, false, grid), Infinity);
    assert.equal(c.near(-8, -8, 6).length, 4);
});

test('car and bus braking gaps match a full crowd search across steps and junctions', () => {
    const c = crowd(Array.from({length:560}, (_,i) => ({
        x: (i*71%173)-86, z: (i*53%181)-90, onRoad: i%3 === 0,
    })));
    let finite = 0;
    for (let step=0;step<5;step++) {
        c.buildGrid();
        const grid = c.crossingGrid();
        for (let i=0;i<160;i++) {
            const heading = i*Math.PI/16;
            const fx = -Math.sin(heading), fz = -Math.cos(heading);
            const v = { x:(i%15-7)*8, z:(i%11-5)*8, heading, fx, fz, rx:-fz, rz:fx,
                length: i%2 ? 12 : 4.5, width: i%2 ? 2.6 : 1.8 };
            for (const inBox of [true,false]) {
                const look = 14 + i%42, expected = c.obstacleGap(v, look, 1/30, inBox);
                assert.equal(c.obstacleGap(v, look, 1/30, inBox, grid), expected);
                if (Number.isFinite(expected)) finite++;
            }
        }
        for (const [i,p] of c.list.entries()) {
            p.x += .7;
            p.z -= .2;
            if ((i+step)%5 === 0) p.onRoad = !p.onRoad;
        }
    }
    assert.ok(finite > 100);
});

test('a rotated obstacle corner can project beyond its longer half extent', () => {
    const angle = Math.atan2(3, 8), c = Math.cos(angle), s = Math.sin(angle);
    const box = {x:0, z:0, box:true, hw:8, hd:3, c, s};
    const peds = crowd([]);
    const contact = peds.obsPush(box, Math.hypot(8,3)+.1, 0, .25);
    assert.ok(Math.abs(contact[2]-.15) < 1e-9);
    assert.equal(peds.obsPush(box, 30, 0, .25), null);
});
