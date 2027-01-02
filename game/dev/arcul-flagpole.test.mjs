import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group } from '../vendor/three.module.min.js';
import { ARC_SOURCE_FLAGPOLE, emitArcSourceColliders } from '../src/landmark-arcul-source.js';
import { buildFlagpoles } from '../src/spots/furniture-extra.js';
import { excludeArcRoofPole } from '../src/spots/scenes/arcul-de-triumf.js';

test('the Arc roof pole leaves the pedestrian passage clear of a second mast and collider', () => {
    const data = JSON.parse(readFileSync(new URL('../data/spots/arcul-de-triumf.json',import.meta.url)));
    const {origin,projection} = data;
    const ll = (lat,lon) => ({x:(lon-origin.lon)*projection.mLon,z:(origin.lat-lat)*projection.mLat});
    const {x,z} = ll(ARC_SOURCE_FLAGPOLE.lat,ARC_SOURCE_FLAGPOLE.lon);
    const point = data.furniture.flagpole.find(([px,pz]) => px===Math.round(x*10)/10 && pz===Math.round(z*10)/10);
    assert.ok(point);
    const original = [[[1,1],[3,1],[3,3],[1,3]]], ctx = {ll,flagpoleExclude:original};
    const build = flagpole => buildFlagpoles({furniture:{flagpole}}, {heightAt:()=>0}, new Group(), {exclude:ctx.flagpoleExclude});
    assert.equal(build([point]).colliders.length,1);
    excludeArcRoofPole(ctx);
    assert.equal(original.length,1,'leave the general backdrop exclusions intact');
    assert.deepEqual(build([point]),{group:null,colliders:[]});
    const nearby = [point[0]+.1,point[1]];
    const other = build([point,nearby,[2,2]]);
    assert.ok(other.group);
    assert.deepEqual(other.colliders.map(c=>[c.x,c.z]),[nearby]);

    const cols = [];
    emitArcSourceColliders({cols,colPolygon(){cols.push({});},col(x,z,w,d,angle,opts){cols.push(opts);}});
    assert.deepEqual(cols.filter(c=>c.sourceId===ARC_SOURCE_FLAGPOLE.id).map(c=>[c.y0,c.y1]),[[27,31]]);
});
