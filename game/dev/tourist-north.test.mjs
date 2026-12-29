import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GeoBatch, polyArea, distPolyline } from '../src/spots/kit.js';
import { Painter } from '../src/spots/ground.js';
import { podulMare } from '../src/spots/scenes/podul-mare.js';
import { arcChains } from '../src/spots/scenes/arcul-chains.js';

const load = id => JSON.parse(readFileSync(new URL(`../data/spots/${id}.json`, import.meta.url)));

test('Podul Mare preserves the clear width and carries four lanterns 11.80 m apart', () => {
    const data = load('cismigiu'), b = new GeoBatch(), ctx = { lampPoints: [] };
    const way = data.ways.find(w => w.id === 'w80943960'), outline = data.areas.find(a => a.id === 'w1447243273');
    assert.ok(podulMare.matches(way, outline));
    assert.ok(!podulMare.matches(way, null));
    assert.ok(!podulMare.matches(data.ways.find(w => w.id === 'w80943953'), outline));
    assert.equal(way.surface, 'sett');
    assert.equal(way.pts.length, 2);
    const [[x,z],[u,v]] = way.pts, length = Math.hypot(u-x,v-z), width = Math.abs(polyArea(outline.poly))/length;
    const nx = (z-v)/length, nz = (u-x)/length, n = Math.ceil(length/.6);
    const samples = Array.from({length:n+1}, (_, i) => ({
        x:x+(u-x)*i/n, z:z+(v-z)*i/n, y:1.6*Math.sin(Math.PI*i/n), nx, nz, s:length*i/n,
    }));
    for (const side of [-1,1]) {
        const rail = samples.map(p => [p.x+side*nx*2.045,p.z+side*nz*2.045]);
        podulMare.railing(b, ctx, rail, samples, side);
        const [a,c] = ctx.lampPoints.slice(-2);
        assert.ok(Math.abs(Math.hypot(a.x-c.x,a.z-c.z)-11.8) < 1e-6);
    }
    assert.equal(ctx.lampPoints.length, 4);
    assert.equal(podulMare.clearWidth, 4.09);
    for (const {pos} of b.parts.values()) for (let i=0; i<pos.length; i+=3) {
        const offset = Math.abs(nx*(pos[i]-x)+nz*(pos[i+2]-z));
        assert.ok(offset >= 2.045 && offset <= width*1.04/2);
        assert.ok(Number.isFinite(pos[i+1]));
    }
    const p = (q, side) => [q.x+side*nx*width/2,q.y,q.z+side*nz*width/2];
    for (let i=1; i<=n; i++) podulMare.pave(b,samples[i-1],samples[i],width,p);
    const {uv,nor} = b.parts.get('mare-setts');
    for (let i=1; i<nor.length; i+=3) assert.ok(nor[i]>.95);
    for (let i=8; i<uv.length; i+=8) assert.equal(uv[i],uv[i-6]);
});

test('Arc bollards have one collider each and chain barriers leave the four walks open', () => {
    const data = load('arcul-de-triumf'), b = new GeoBatch();
    const ctx = {
        data, streetGround:{heightAt:()=>1}, painter:new Painter(), colliders:[],
        circle(x,z,r,h) { this.colliders.push({x,z,r,h,prop:true,hw:r}); },
        collider(c) { this.colliders.push(c); },
    };
    ctx.circle(...data.ways.find(w=>w.id==='w1458985313').pts[0],.11,.9);
    const report = arcChains(ctx,b);
    assert.equal(report.bollards,62);
    assert.equal(report.spans,54);
    assert.equal(report.openings.length,6);
    assert.equal(ctx.colliders.filter(c=>c.prop).length,62);
    const paths = data.ways.filter(w=>['w1186890185','w1479986588','w1479986589','w1479986590'].includes(w.id));
    assert.deepEqual(new Set(report.openings.map(q=>q.walk)),new Set(paths.map(w=>w.id)));
    const walls = ctx.colliders.filter(c=>c.wall);
    assert.equal(walls.length,54);
    for (const c of walls) {
        assert.ok(Math.abs(Math.hypot(c.nx,c.nz)-1)<1e-6);
        for (let i=0; i<=50; i++) for (const path of paths)
            assert.ok(distPolyline(c.ax+(c.bx-c.ax)*i/50,c.az+(c.bz-c.az)*i/50,path.pts).d>.5);
    }
});
