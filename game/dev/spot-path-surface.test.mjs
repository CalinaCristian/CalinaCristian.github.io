import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { Painter, groundMaterial } from '../src/spots/ground.js';
import { pathIndex } from '../src/spots/path-surface.js';
import { paintOSM } from '../src/spots/osm.js';

const box = { x0: -20, z0: -20, x1: 20, z1: 20 };
function records(index, x, z) {
    const { x: x0, y: z0, z: nx } = index.grid;
    const buf = index.texture.image.data;
    const i = 4 * (Math.floor((x - x0) / 5) + nx * Math.floor((z - z0) / 5));
    const at = buf[i] * 4;
    return Array.from({ length: buf[i+1] }, (_, k) => buf.slice(at + k*12, at + k*12 + 12));
}

test('the arrival way keeps its mapped centreline and a sub-texel kerb across cell boundaries', () => {
    const d = JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json', import.meta.url)));
    const way = d.ways.find(w => w.id === 'w39305680');
    assert.equal(way.surface, 'asphalt');
    const p = new Painter([way]);
    paintOSM(p, { areas: [], ways: [way], buildings: [] });
    const originalCount = p.ops.length;
    assert.ok(originalCount);
    p.line(way.pts, 3, '#696966', 'asphalt', { path: true, border: .18 });
    const plan = pathIndex(p.ops,p.ways,{ x0: -312, z0: -304, x1: 240, z1: 224 });
    assert.equal(plan.strokes.size, originalCount + 1);
    assert.equal(plan.stats.segments, way.pts.length - 1);
    let distance = 0;
    for (let i=1; i<way.pts.length; i++) {
        const [x,z] = way.pts[i-1], [x1,z1] = way.pts[i], dx = x1-x, dz = z1-z, len = Math.hypot(dx,dz);
        for (let k=0; k<=len; k+=.2) for (const offset of [-1.68,0,1.68]) {
            const candidates = records(plan,x+(k*dx-offset*dz)/len,z+(k*dz+offset*dx)/len);
            const row = candidates.find(r => Math.hypot(r[0]-x,r[1]-z)<.001);
            assert.ok(row && row[4] === 1.5 && Math.abs(row[5]-.18)<1e-6);
            assert.ok(Math.abs(row[6]-distance)<.001);
        }
        distance += len;
    }
    assert.equal(p.ops.length,originalCount + 1);
    plan.texture.dispose();
});

test('path join keeps both arms, pad ends stay square and later plaza does not reveal underlying paths', () => {
    const p = new Painter();
    p.line([[-12,0],[0,0],[0,0],[11,0]], 3, '#696966', 'asphalt', { path:true, border:.18 });
    p.line([[0,0],[0,12]], 2.6, '#999999', 'slab', { path:true });
    p.line([[0,3],[5,3]], 3, '#aaa497','slab',{ path:true, cap:'butt' });
    p.poly([[-3,-3],[4,-3],[4,4],[-3,4]],'#bbbbbb','slab');
    const plan = pathIndex(p.ops, [], box), rows = records(plan,0,0);
    assert.equal(plan.stats.segments,4);
    assert.equal(rows.filter(r => r[4]>0).length,4);
    assert.equal(rows[3][7],1);
    assert.equal(rows.at(-1)[4],-1);
    assert.ok(rows.every(r => r.every(Number.isFinite)));
    assert.deepEqual(records(plan,16,16),[]);
    plan.texture.dispose();
});

test('a motor road, crossing or unrelated stroke stays on its original render path', () => {
    const road = { k:'primary',pts:[[-12,0],[12,0]] }, p = new Painter([road]);
    p.line(road.pts,9,'#666666','asphalt');
    p.line([[0,0],[0,2]],3,'#eeeeee','none',{ dash:[.6,.6],cap:'butt' });
    assert.equal(pathIndex(p.ops,p.ways,box),null);
});

test('only the inner path material uses the segment lookup, and releases its GPU textures', () => {
    const p = new Painter();
    p.line([[-4,3],[5,3]],2,'#666666','asphalt',{ path:true });
    const paths = pathIndex(p.ops,[],box);
    const mask = new THREE.Texture();
    const a = groundMaterial(null,mask,{ paths }), b = groundMaterial(null,new THREE.Texture());
    assert.notEqual(a.customProgramCacheKey(),b.customProgramCacheKey());
    const sh = { ...THREE.ShaderLib.standard, uniforms:{} };
    a.onBeforeCompile(sh);
    assert.equal(sh.uniforms.uPaths.value,paths.texture);
    const released = [];
    for (const t of [paths.texture,mask]) t.addEventListener('dispose', () => released.push(t));
    a.dispose(); b.dispose();
    assert.equal(new Set(released).size,2);
});
