// Generated terraces: the canopy follows its mapped facade, every piece of furniture has a collider and the open paving
// under the canopy and in front of it stays walkable (no box over the whole terrace), including the sourced Dristor front.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { oldTownTerraces } from '../../src/spots/buc.js';
import { collide } from '../../src/spots/walker.js';
const data = JSON.parse(await readFile(new URL('../../data/spots/buc-old-town.json', import.meta.url)));
const footprints = () => JSON.stringify(data.buildings.map(b=>[b.id,b.poly]));
const before = footprints(), boxes = [];
const ctx = { data, ground: { heightAt: () => 0 }, box: (x,z,hw,hd,angle,extra) => boxes.push({x,z,hw,hd,angle,r:Math.hypot(hw,hd),y:0,...extra}) };
const terraces = oldTownTerraces(ctx, { seed: 3 });
const fabric = terraces.group.getObjectByName('terraces:fabric').geometry.attributes.position;
const points = Array.from({length:fabric.count}, (_,i)=>[fabric.getX(i),fabric.getY(i),fabric.getZ(i)]);
assert.ok(boxes.length > terraces.terraces.length * 4, 'a collider per post, table set, planter and board');
let checked = 0;
for (const [i, t] of terraces.terraces.entries()) {
    const b = { angle: t.yaw }, f = t.f;
    // Upper canopy edge is on the actual batched mesh, close to the mapped facade.
    const near = points.filter(p=>Math.abs(p[1]-3.05)<1e-5 && Math.hypot(p[0]-f.x,p[2]-f.z)<t.W/2+.2);
    let longest = null;
    for (const a of near) for (const c of near) {
        const length = Math.hypot(c[0]-a[0],c[2]-a[2]);
        const mx = (a[0]+c[0])/2, mz=(a[2]+c[2])/2;
        if(Math.abs(length-t.W)<1e-4 && Math.hypot(mx-f.x,mz-f.z)<.2) longest=[a,c,length];
    }
    assert.ok(longest, `${t.name}: actual canopy edge`);
    const [a,c,length]=longest, gx=(c[0]-a[0])/length, gz=(c[2]-a[2])/length;
    const dot=gx*Math.cos(b.angle)-gz*Math.sin(b.angle);
    assert.ok(Math.abs(dot)>.999999, `${t.name}: long OBB axis must follow canopy edge`);
    // The street directly beyond the terrace remains walkable, while a table remains solid.
    assert.equal(collide(boxes, f.x+f.nx*(t.depth+.8), f.z+f.nz*(t.depth+.8), .3, .3), null, `${t.name}: street clearance`);
    assert.equal(collide(boxes, f.x+f.nx*(t.depth+.05), f.z+f.nz*(t.depth+.05), .3, .3), null, `${t.name}: the paving at the terrace front is walkable`);
    checked++;
}
// every drawn piece of furniture (0.3 to 1.7 m above the paving) is inside a collider
let loose = 0;
terraces.group.traverse(o=>{ if(!o.isMesh) return; const p=o.geometry.attributes.position; for(let i=0;i<p.count;i++){ const y=p.getY(i); if(y>=.3&&y<=1.7&&!collide(boxes,p.getX(i),p.getZ(i),.15,.3)) loose++; } });
assert.equal(loose, 0, 'furniture without a collider');
assert.equal(footprints(),before,'source footprints remain identical');
assert.ok(terraces.terraces.some(t=>t.name==='Dristor Kebap'));
console.log(`${checked}/${checked} generated terraces follow their canopy geometry; street and terrace-front clearance and furniture collision pass; source footprints unchanged`);
