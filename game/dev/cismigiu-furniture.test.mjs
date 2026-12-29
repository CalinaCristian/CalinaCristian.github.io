import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GeoBatch, alongPolyline, distPolyline, inPoly, polylineLength } from '../src/spots/kit.js';
import { Ground } from '../src/spots/ground.js';
import { OnFootController } from '../src/onfoot.js';
import { collide } from '../src/spots/walker.js';
import { planGuideRoute } from '../src/spots/guide-route.js';
import { drawChessTables } from '../src/spots/scenes/cismigiu.js';
import { collideBuildings, collideOne } from '../src/world-collide.js';
import { drawParkSeats, parkFurniture, parkPathLook } from '../src/spots/scenes/cismigiu-furniture.js';

const data = JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const park = data.areas.find(a=>a.id==='w16291869').poly;
const source = JSON.stringify([data.furniture,data.ways]);
const f = parkFurniture(data,park);
const magnolia = data.ways.find(w=>w.id==='w80943966');

test('Cișmigiu keeps the original nodes, paths, seat counts and two metal bins', () => {
    assert.equal(JSON.stringify([data.furniture,data.ways]),source);
    assert.equal(f.backdrop.ways,data.ways);
    assert.equal(f.backdrop.furniture.waste_basket,data.furniture.waste_basket);
    assert.deepEqual(f.summary,{mapped:44,unresolved:[],bins:2});
    const parkNodes = data.furniture.bench.filter(p=>inPoly(...p,park));
    assert.deepEqual(new Set(f.seats.map(b=>b.source)),new Set(parkNodes));
    assert.deepEqual(f.backdrop.furniture.bench,data.furniture.bench.filter(p=>!inPoly(...p,park)));
    assert.deepEqual(f.bins.map(({x,z})=>[x,z]),[[-35.7,-3.1],[-37.8,-33.7]]);
    const singles = f.seats.filter(b=>b.node>=11193041094 && b.node<=11193041099);
    assert.equal(singles.length,6);
    assert.ok(singles.every(b=>b.hw===.34 && b.way==='w267943917' && b.back));
    assert.equal(f.seats.filter(b=>!b.back).length,3);
    for (const [[x,z],bearing] of [[[-66.3,33.7],65],[[-65,33.2],245]]) {
        const seat = f.seats.find(b=>b.x===x && b.z===z);
        assert.ok(Math.abs(180-seat.angle*180/Math.PI-bearing)<1e-5);
    }
});

test('Aleea Magnoliei faces the first three seats east and keeps them at their mapped stations', () => {
    const first = f.seats.filter(b=>b.node>=11193041121 && b.node<=11193041123);
    assert.equal(first.length,3);
    for (const b of first) {
        const p = distPolyline(...b.source,magnolia.pts), q = distPolyline(b.x,b.z,magnolia.pts);
        assert.ok(p.d<.85); // The old full-size props obstructed this straight.
        assert.ok(Math.hypot(q.cx-p.cx,q.cz-p.cz)<1e-6);
        assert.ok(q.d>=1.5+.18+b.hd && q.d<2.2);
        assert.ok(b.s>.99);
        assert.ok(Math.abs(b.s*(q.cx-b.x)+b.c*(q.cz-b.z)-q.d)<1e-6);
    }
});

test('every bench footprint fits its collider and the full paved corridor stays clear', () => {
    const colliders = [], ctx = {
        streetGround:{heightAt:()=>1},
        box(x,z,hw,hd,angle,opts) { colliders.push({x,z,hw,hd,angle,r:Math.hypot(hw,hd),...opts}); },
    };
    for (const b of f.seats) {
        const batch = new GeoBatch();
        drawParkSeats(ctx,batch,[b]);
        const collider = colliders.at(-1);
        assert.ok(collideOne(collider,b.x,b.z,.28));
        for (const {pos} of batch.parts.values()) for (let i=0; i<pos.length; i+=3) {
            const dx = pos[i]-collider.x, dz = pos[i+2]-collider.z;
            assert.ok(Math.abs(dx*b.c-dz*b.s)<=collider.hw+1e-6);
            assert.ok(Math.abs(dx*b.s+dz*b.c)<=collider.hd+1e-6);
            assert.ok(pos[i+1]>=1-1e-6 && pos[i+1]<=1+collider.h+1e-6);
        }
    }
    assert.equal(colliders.length,44);
    for (const {x,z} of f.bins) colliders.push({x,z,hw:.3,r:.3,prop:true});
    checkPathClearance(colliders);
});

function checkPathClearance(colliders) {
    // Independently sweep the production collision function with a disk as
    // wide as the whole painted path including the stone kerb.
    for (const w of f.ways) {
        const {W,border} = parkPathLook(w), length = polylineLength(w.pts);
        const nearby = colliders.filter(c=>distPolyline(c.x,c.z,w.pts).d < W/2+border+c.r+.1);
        if (!nearby.length) continue;
        const n = Math.ceil(length/.05);
        for (let i=0; i<=n; i++) {
            const {x,z} = alongPolyline(w.pts,length*i/n);
            assert.equal(collideBuildings(nearby,x,z,W/2+border),null,w.id);
        }
    }
}

test('La Șahiști blocks all twelve stools, leaves the alleys clear and both games within reach', () => {
    const ch = data.pois.find(p=>p.id==='n473428599'), ground = new Ground(data.terrain);
    const h = ground.heightAt(0,0);
    ground.mod((x,z,y)=>h+(y-h)*.5);
    const colliders = [], stools = [];
    const tables = drawChessTables({
        ground,
        box(x,z,hw,hd,angle,opts) { colliders.push({x,z,hw,hd,angle,r:Math.hypot(hw,hd),...opts}); },
    }, {
        cyl() {},
        box(x,y,z,w,t,d,colour,material) {
            if (material==='concrete' && t===.45) stools.push({x,y,z,w,t,d});
        },
    }, ch);
    assert.equal(tables.length,6);
    assert.equal(stools.length,12);
    for (const {x,y,z,w,t,d} of stools) {
        const feet = ground.heightAt(x,z);
        const seat = collide(colliders,x,z,.28,feet+.25,true)?.hit;
        assert.ok(seat,'crowd must avoid the stool');
        assert.deepEqual([seat.x,seat.y,seat.z,seat.hw,seat.h,seat.hd],[x,y,z,w/2,t,d/2]);
        const player = {x,z:z+.35,y:feet,jumpY:0,colliders};
        OnFootController.prototype.collide.call(player);
        assert.ok(player.z >= z+d/2+.3,'walking into the stool stops at its edge');
        assert.equal(collide(colliders,x,z,.3,y+t),null,'a jump can clear the stool');
    }
    checkPathClearance(colliders);
    // Include Doru and his onlooker, placed by backgammon-game.js.
    const board = tables[2];
    for (const [dx,dz,r] of [[-.95,0,.28],[-1.3,1,.26]]) colliders.push({x:board.x+dx,z:board.z+dz,hw:r,r,prop:true});
    for (const id of ['w39517731','w39517732']) for (const i of [2,4]) {
        const {cx,cz} = distPolyline(ch.x,ch.z,f.ways.find(w=>w.id===id).pts);
        const goal = {x:tables[i].x+.95,z:tables[i].z,radius:1.8};
        const route = planGuideRoute(ground,colliders,{x:cx,z:cz},goal);
        route.run(Infinity);
        assert.ok(route.path,route.reason);
        const [x,z] = route.path.at(-1);
        assert.ok(Math.hypot(x-goal.x,z-goal.z)<goal.radius);
        const length = polylineLength(route.path), n = Math.ceil(length/.05);
        for (let j=0; j<=n; j++) {
            const p = alongPolyline(route.path,length*j/n);
            assert.equal(collide(colliders,p.x,p.z,.3,ground.heightAt(p.x,p.z)+.2),null);
        }
    }
});

test('extra lake and rotunda benches cannot obstruct a walk or replace mapped furniture', () => {
    const local = parkFurniture(data,park), seat = local.seats[0];
    local.extra(-40.7,-31.7,seat.angle,'lake');
    local.extra(seat.x,seat.z,seat.angle,'rotunda');
    local.extra(-37.8,-33.7,0,'lake');
    assert.equal(local.seats.length,44);
    assert.ok(local.blockedPost(-36.8,4.7));
    assert.ok(local.near(seat.x,seat.z,.1));
});

test('bench legs reach sloping lawns while the seat stays level', () => {
    const seat = f.seats[0], parts = [];
    const streetGround = {heightAt:(x,z)=>1+(z-seat.z)*.02};
    drawParkSeats({streetGround,box(){}}, {
        box(x,y,z,w,h,d,colour,material) { parts.push({x,y,z,w,h,material}); },
    }, [seat]);
    const legs = parts.filter(p=>p.w===.055);
    assert.equal(legs.length,4);
    assert.ok(legs.some(p=>p.y<1));
    for (const p of legs) {
        assert.ok(p.y<=streetGround.heightAt(p.x,p.z));
        assert.ok(Math.min(Math.abs(p.y+p.h-1.89),Math.abs(p.y+p.h-1.65))<1e-6);
    }
    assert.equal(parts.filter(p=>p.material==='wood' && p.y===1.425).length,3);
});

test('Writers’ Rotunda hoops leave the walk to each seat open without clearing the rest of the verge', () => {
    const local = parkFurniture(data,park);
    local.extra(-183.17051947,17.45117402,1.13220492,'rotunda');
    const b = local.seats.at(-1);
    assert.equal(b.kind,'rotunda');
    const walk = local.ways.find(w=>w.id==='w23811897');
    const {W,border} = parkPathLook(walk);
    const gap = distPolyline(b.x,b.z,walk.pts).d - W/2 - border - .45;
    const x = b.x+gap*b.s, z = b.z+gap*b.c;
    assert.equal(local.near(x,z,.56),false,'hoops would clear the seat but close off the approach');
    assert.ok(local.blockedHoop(x,z));
    assert.equal(local.blockedHoop(x+2*b.c,z-2*b.s),false);
    assert.ok(local.blockedPost(141.158106,76.25536),'post directly in front of a mapped garden seat');
});

test('La Șahiști stools and players rest on the settled terrain and the crowd has headroom', () => {
    const ch = data.pois.find(p=>p.id==='n473428599'), ground = new Ground(data.terrain);
    const alley = f.ways.find(w=>w.id==='w39517732');
    ground.conform({lines:[{pts:alley.pts,w:3}],bounds:{x0:ch.x-48,x1:ch.x+48,z0:ch.z-48,z1:ch.z+48}});
    ground.mod((x,z,h)=>h+.18);
    const old = ground.heightAt(ch.x,ch.z), blocks = [];
    const tables = drawChessTables({
        ground,box(x,z,hw,hd,angle,opts) { blocks.push({x,z,...opts}); },
    }, {box(){},cyl(){}}, ch);
    ground.settle(); // the subsequent shared backdrop pass
    assert.ok(ground.heightAt(ch.x,ch.z)>old+.05);
    for (const {x,z,y} of tables) {
        assert.equal(y,ground.heightAt(x,z));
        assert.equal(blocks.filter(p=>p.z===z && p.y===y).length,3);
    }
    const spectators = {x:ch.x,z:tables[4].z+2.2,r:2.5};
    const fir = {x:-133.03284,z:85.07207,kind:'con',s:1.0794};
    assert.ok(f.blockedTree(fir,spectators));
    assert.ok(f.blockedTree({...fir,x:ch.x+5},spectators),'crown reaches spectators past the trunk');
    assert.equal(f.blockedTree({...fir,x:ch.x+7},spectators),false);
});
