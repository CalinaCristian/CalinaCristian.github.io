import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { addTraffic } from '../src/spots/cars.js';
import { alongPolyline, distPolyline, polylineLength } from '../src/spots/kit.js';
import { planSpotRoads, roadLanes } from '../src/spots/roads.js';
import { palaceTrafficLanes } from '../src/spots/scenes/palace-traffic.js';

const data = JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json',import.meta.url)));
const plan = planSpotRoads(data, {
    detail:{x0:-896,z0:-264,x1:296,z1:432},
    far:{x0:-1056,z0:-424,x1:456,z1:592},
});
const context = roads => ({
    data,roads,scene:new THREE.Scene(),extras:{},ground:{heightAt:()=>0},
    add(obj) { this.scene.add(obj); }, onUpdate(fn) { this.step=fn; },
});

test('hand-drawn lanes still snap by default and a mapped lane keeps its turn geometry', () => {
    let calls=0;
    const roads={snapLanes(lanes) { calls++; lanes[0].pts=[[0,0],[60,0]]; }};
    const lane={pts:[[0,5],[60,5]],n:1,kinds:['sedan']};
    const mapped=addTraffic(context(roads),{lanes:[lane],mappedLanes:true});
    assert.equal(mapped.cars[0].z,5);
    assert.equal(calls,0);
    const original=addTraffic(context(roads),{lanes:[lane]});
    assert.equal(calls,1);
    assert.equal(original.cars[0].z,0);
});

test('Palace traffic follows the painted lane and OSM direction on both sides of each divided street', () => {
    const lanes=palaceTrafficLanes(data);
    assert.equal(lanes.length,7);
    // Independent checkpoints on each approach. Lane index is counted
    // from the left in the way's direction. Avoid the turning tapers.
    for (const [route,id,index] of [
        [0,302796109,1],[0,666682371,1],[0,1138494723,1],
        [1,12473230,1],[1,666686367,1],[1,666686370,1],
        [2,666682371,2],[2,23491122,2],[2,4276104,2],
        [3,153967344,1],[3,666740247,2],[3,1138494723,2],
        [4,23490608,1],[5,23490613,1],[5,305923043,1],
        [6,23491122,0],[6,906676182,0],[6,666740247,0],[6,666686367,0],
    ]) {
        const w=data.ways.find(w=>w.id==='w'+id), lane=lanes[route];
        const p=alongPolyline(w.pts,polylineLength(w.pts)/2), off=roadLanes(w)[index].off;
        const q=distPolyline(p.x-p.tz*off,p.z+p.tx*off,lane.pts);
        assert.ok(q.d<.15,'lane on '+w.id+' off by '+q.d);
        const [x,z]=lane.pts[q.i], [u,v]=lane.pts[q.i+1];
        assert.ok((u-x)*p.tx+(v-z)*p.tz>.97*Math.hypot(u-x,v-z),w.id+' direction');
    }
    assert.deepEqual(lanes[6].pts.at(-1),lanes[6].pts[0]);
    const gap={...data,ways:data.ways.filter(w=>w.id!=='w906676182')};
    assert.equal(palaceTrafficLanes(gap).length,5,'broken chains must not cut across the square');
});

test('the smoothed 5.30 × 2.12 m vehicle envelope stays on carriageways around the Palace', () => {
    const ctx=context(plan), session={spot:ctx};
    const lanes=palaceTrafficLanes(data).map(l=>({...l,kinds:['sedan']}));
    const {cars}=addTraffic(ctx,{lanes,mappedLanes:true});
    assert.equal(cars.length,22);
    for (const lane of lanes) {
        const car=cars.find(c=>c.lane===lane);
        let yaw;
        for (let s=0; s<car.L; s+=.25) {
            car.s=s;
            ctx.step(0,session);
            const fx=-Math.sin(car.yaw), fz=-Math.cos(car.yaw);
            if (yaw!==undefined) assert.ok(Math.cos(car.yaw-yaw)>.996,'abrupt turn at '+s);
            yaw=car.yaw;
            for (const u of [-2.65,0,2.65]) for (const v of [-1.06,0,1.06]) {
                const x=car.x+u*fx-v*fz, z=car.z+u*fz+v*fx;
                assert.ok(plan.inCarriage(x,z),'off carriageway at '+x+', '+z);
                const surface=plan.pieceAt(x,z);
                if (surface) assert.equal(surface.cls,'C','on kerb or sidewalk at '+x+', '+z);
            }
        }
    }
});
