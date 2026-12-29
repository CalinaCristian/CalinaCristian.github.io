import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { roofSignature, validRoofProfile } from '../src/building-roofs.js';
import { applySeatacMemorial, emitMemorialWall, memorialRoof } from '../src/seatac-memorial.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';

const key = 'seattle-seatac', id = 'w439265091';
const d = readDistrictData(new URL('../data/seattle-seatac.bin.gz',import.meta.url));
function block() {
    const i = d.buildingIds.indexOf(id), row = d.buildings[i];
    const b = { i, sourceId:id, h:d.buildingDimensions?.[i]?.[0] ?? row[1]/10, minH:row[2]/10,
        flags:row[5], levels:row[6], heightSourceCode:d.buildingInfo[5*i+4], roofProfile:structuredClone(d.buildingRoofProfiles[i]),
        ring:structuredClone(d.buildingFootprints[i]), holes:d.buildingHoleFootprints?.[i] || [] };
    applyBuildingReview({ key, bRecs:[b], buildingSourceTags:d.buildingSourceTags });
    return b;
}

test('Washington Memorial Park retains the city heights and OSM ring with a closed two-tier hip', () => {
    const b = block(), old = roofSignature(b);
    assert.equal(b.roofProfile.shape,'gabled');
    applySeatacMemorial(key,[b],d.buildingSourceTags);
    assert.notEqual(old,roofSignature(b));
    assert.deepEqual(b.ring,block().ring);
    const p = b.roofProfile;
    assert.ok(validRoofProfile(p,6.9));
    assert.deepEqual([p.heightSource,p.eavesM,p.shape,b.levels],['LiDAR estimate',4.5,'hipped',2]);
    const mesh = memorialRoof(b);
    assert.equal(memorialRoof({...b, ring:structuredClone(b.ring)}),null);
    assert.equal(mesh.faces.length,20);
    assert.equal(mesh.walls.length,6);
    for (const [x,z] of b.ring) assert.ok(Math.abs(mesh.heightAt(x,z)-4.5)<1e-6);
    const edges = new Map(), edge = (a,c) => [a.join(','),c.join(',')].sort().join('/');
    for (const f of [...mesh.faces,...mesh.walls]) {
        for (let i=0;i<f.length;i++) {
            const k = edge(f[i],f[(i+1)%f.length]);
            edges.set(k,(edges.get(k) || 0)+1);
        }
    }
    const eaves = b.ring.map(([x,z]) => [x,p.eavesM,z]);
    for (const [i,v] of eaves.entries()) {
        const k = edge(v,eaves[(i+1)%6]);
        assert.equal(edges.get(k),1);
        edges.delete(k);
    }
    for (const count of edges.values()) assert.equal(count,2);
    const heights = mesh.faces.flat().map(([x,y,z]) => {
        assert.ok(mesh.heightAt(x,z) >= y-1e-6);
        return y;
    });
    assert.equal(Math.max(...heights),6.9);
    assert.equal(mesh.heightAt(-885,-574),null);
    assert.equal(mesh.heightAt(-908.8,-576,.15),4.5);
    assert.equal(mesh.heightAt(-908.8,-576,.05),null);
});

test('Memorial trim fills the wall and projects a closed fascia without residential atlas tiles', () => {
    const b = block();
    applySeatacMemorial(key,[b],d.buildingSourceTags);
    const mb = new MeshBuilder(true), roof = new MeshBuilder();
    for (const [i,[ax,az]] of b.ring.entries()) {
        const [bx,bz] = b.ring[(i+1)%6], L = Math.hypot(ax-bx,az-bz);
        emitMemorialWall(mb,roof,{ax,az,bx,bz,L,nx:(az-bz)/L,nz:(bx-ax)/L,y0:.18,h:b.roofProfile.eavesM},
            rgb('#d9c4b8'),rgb(b.roofColour),[-903.8,-576.2]);
    }
    assert.ok(mb.vc > 0 && mb.t.subarray(0,mb.vc).every(t => t===-1));
    assert.equal(roof.ic,6*6);
    assert.ok(roof.p.subarray(0,roof.vc*3).every(Number.isFinite));
    assert.ok(mb.p.subarray(0,mb.vc*3).every(Number.isFinite));
});

test('Conflicting mapped data, changed plans and unrelated buildings retain their own profiles', () => {
    for (const change of [{sourceId:'w1'},{skip:true},{levels:1},{h:7},{minH:1},{heightSourceCode:0},
        {holes:[[[1,2],[2,3],[3,4]]]},{ring:block().ring.reverse()}]) {
        const b = Object.assign(block(),change);
        applySeatacMemorial(key,[b]);
        assert.equal(b.roofProfile.shape,'gabled');
    }
    const b = block();
    applySeatacMemorial('seattle-bellevue',[b]);
    applySeatacMemorial(key,[b],{[id]:{'roof:shape':'gabled'}});
    b.roofProfile.raw.height = '7';
    applySeatacMemorial(key,[b]);
    assert.equal(b.roofProfile.shape,'gabled');
});
