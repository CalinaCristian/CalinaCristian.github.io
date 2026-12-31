import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea, TILE } from '../src/world-shared.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { emitKeyBank } from '../src/keybank.js';

const data = readDistrictData(new URL('../data/seattle-bellevue.bin.gz',import.meta.url));
const id = 'w360094864', index = data.buildingIds.indexOf(id);
const ring = data.buildingFootprints[index], sign = Math.sign(signedArea(ring));
const colour = rgb(WALL_TONES[id]);
const edges = ring.map(([ax,az],i)=>{
    const [bx,bz] = ring[(i+1)%ring.length], L = Math.hypot(bx-ax,bz-az);
    return {ax,az,bx,bz,L,nx:(bz-az)*sign/L,nz:(ax-bx)*sign/L,y0:.18,h:data.buildings[index][1]/10};
});

test('KeyBank rejects changed wall vertices, exposure and height before emitting a surface',()=>{
    const mb = new MeshBuilder(true), trim = new MeshBuilder(), e = edges[1];
    for (const change of [{h:32},{y0:1},{ax:e.ax+.2},{bz:e.bz+.4},{nx:-e.nx},{L:e.L+1}]) {
        assert.equal(emitKeyBank(mb,trim,{...e,...change},colour),false);
    }
    assert.equal(mb.ic+trim.ic,0);
});

test('the entrance apron stops short of mapped traffic',()=>{
    for (const blocked of [true,false]) {
        const site={ground:new MeshBuilder(true),polyOnRibbon:()=>blocked};
        for(const edge of edges) emitKeyBank(new MeshBuilder(true),new MeshBuilder(),edge,colour,null,site);
        assert.equal(site.ground.ic,blocked ? 0:12);
    }
});

test('KeyBank keeps nine storeys, mitred returns and the flush party wall at 10655 NE 4th',t=>{
    const neighbour = data.buildingIds.indexOf('w360094863');
    const party = data.buildingFootprints[neighbour];
    const sharedTop = data.buildings[neighbour][1]/10;
    assert.equal(data.buildings[index][6],9);
    assert.equal(sharedTop,28.8);
    assert.equal(edges.length,9);
    const corners = [], labels=[];
    let triangles = 0, sharedCount = 0;
    for (const [i,e] of edges.entries()) {
        const shared = party.some(([x,z],k)=>{
            const [u,v] = party[(k+1)%party.length];
            return (x===e.ax && z===e.az && u===e.bx && v===e.bz) ||
                (x===e.bx && z===e.bz && u===e.ax && v===e.az);
        });
        if (shared) sharedCount++;
        const mb = new MeshBuilder(true), trim = new MeshBuilder();
        assert.equal(emitKeyBank(mb,trim,e,colour,label=>labels.push([i,label])),true);
        for (const mesh of [mb,trim]) {
            triangles+=mesh.ic/3;
            assert.ok(mesh.p.subarray(0,3*mesh.vc).every(Number.isFinite));
            for (let j=0; j<mesh.vc; j++) {
                const x=mesh.p[3*j], y=mesh.p[3*j+1], z=mesh.p[3*j+2];
                const depth=(x-e.ax)*e.nx+(z-e.az)*e.nz;
                assert.ok(y>=e.y0-.001 && y<=e.h+.001);
                const steps = i===3 && y<=.821 && Math.abs((x-e.ax)*e.nz-(z-e.az)*e.nx-e.L/2)<2.91;
                assert.ok(depth>=-.001 && depth<=(steps ? 1.439 : .41));
                if (shared && y<sharedTop-.001) assert.ok(Math.abs(depth)<.001);
            }
        }
        const rows = new Set(), ends = [];
        for (let j=0; j<mb.vc; j++) {
            const x=mb.p[3*j], y=mb.p[3*j+1], z=mb.p[3*j+2];
            if (mb.t[j]===TILE.glass) {
                const row = (y-4.2)/3.525;
                if (row>=-.001 && Math.abs(row-Math.round(row))<.001) rows.add(y);
                assert.ok(Math.abs((x-e.ax)*e.nx+(z-e.az)*e.nz)<.001);
            }
            if (Math.abs(y-e.h)<.001 && (x-e.ax)*e.nx+(z-e.az)*e.nz>.17) ends.push([x,z]);
        }
        assert.equal(rows.size,shared?1:8,`upper glazing on edge ${i}`);
        assert.ok(ends.length>=2);
        corners.push(ends);
    }
    assert.deepEqual(labels,[[3,'10655'],[3,'KeyBank Building']]);
    assert.equal(sharedCount,4);
    for (const [i,ends] of corners.entries()) {
        const next=corners[(i+1)%corners.length];
        assert.ok(ends.some(([x,z])=>next.some(([u,v])=>Math.hypot(x-u,z-v)<.001)));
    }
    assert.ok(triangles<3000);
    t.diagnostic(`KeyBank uses ${triangles} triangles in the existing wall and detail meshes`);
});
