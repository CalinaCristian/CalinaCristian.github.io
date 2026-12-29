import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ringDistance } from '../src/spots/scenes/cismigiu.js';
import { polyBox } from '../src/spots/kit.js';

// Direct projection against every segment, with the original crossing rule.
// The lake edge also sets terrain elevations beneath paths and landings.
function reference(points, x, z) {
    let odd = false, best = Infinity;
    for (let k=0; k<points.length; k++) {
        const [a,b] = points[k], [c,d] = points[(k+1)%points.length];
        const u = c-a, v = d-b;
        if ((b>z)!==(b+v>z) && a+u*(z-b)/v<x) odd = !odd;
        const f = Math.min(1,Math.max(0, ((x-a)*u+(z-b)*v)/(u*u+v*v||1e-9)));
        const dx = x-a-u*f, dz = z-b-v*f;
        best = Math.min(best,dx*dx+dz*dz);
    }
    return Math.fround((odd?-1:1)*Math.sqrt(best));
}

test('lake distance handles notches, repeated points, ties and partial edge tiles',()=>{
    const poly = [[1,0],[97,0],[96,12],[96,12],[8,12],[8,13],[44,13],[44,48],[1,48],[1,0]];
    for (const ring of [poly,poly.slice().reverse()]) {
        const sample = ringDistance(ring,{pad:3,res:1,far:333});
        for(let x=-2; x<100; x++) for(let z=-3; z<51; z++) {
            const a = reference(ring,x,z), b = reference(ring,x+1,z);
            const c = reference(ring,x,z+1), d = reference(ring,x+1,z+1);
            assert.ok(sample(x,z)===a);
            assert.equal(sample(x+.5,z+.5),((a+b)*.5+(c+d)*.5)*.5);
        }
        for(const [x,z] of [[-3,2],[2,-4],[100,9],[10,51]]) assert.equal(sample(x,z),333);
    }
});

test('Cișmigiu lake preserves the sampled shoreline on the mapped outline',()=>{
    const data=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
    const ring=data.areas.find(a=>a.id==='w16292044').poly;
    const sample=ringDistance(ring), {x0,z0}=polyBox(ring);
    for(const [px,pz] of ring) {
        const i=Math.floor((px-x0+14)/.75),j=Math.floor((pz-z0+14)/.75);
        for(const dx of [-9,0,1,12]) for(const dz of [-8,0,1,13]) {
            const x=x0-14+(i+dx)*.75, z=z0-14+(j+dz)*.75;
            assert.ok(Math.abs(sample(x,z)-reference(ring,x,z)) < 1e-9);
        }
    }
});
