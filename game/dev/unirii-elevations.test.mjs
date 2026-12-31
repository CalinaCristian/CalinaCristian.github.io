import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { INVENTORY } from '../src/bucharest-inventory.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { pointInPolygon } from '../src/util.js';
import { OnFootController } from '../src/onfoot.js';
import { emitUniriiElevation } from '../src/unirii-elevations.js';

test('Povernei and Popa Soare relief stays on the photographed faces, below the surveyed roofline', () => {
    const packs = {};
    for (const [district,id,indices] of [
        ['romana','w1476640703',[6]],
        ['unirii','w269823330',[8,9]],
        ['unirii','w269823335',[3]],
        ['unirii','w187078744',[0,1,2]],
    ]) {
        const data = packs[district] ??= readDistrictData(new URL('../data/bucharest-'+district+'.bin.gz',import.meta.url));
        const ring=data.buildingFootprints[data.buildingIds.indexOf(id)], sign=Math.sign(signedArea(ring));
        const row=INVENTORY.find(r=>r[0]===id);
        const h=row[5]-row[7], hits=[];
        for (const [i,[ax,az]] of ring.entries()) {
            const [bx,bz]=ring[(i+1)%ring.length], L=Math.hypot(bx-ax,bz-az);
            const edge={ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,y0:.18,h};
            const wall=new MeshBuilder(true), trim=new MeshBuilder(true), tone=rgb('#cbbcaf'), steps=[];
            assert.equal(emitUniriiElevation(wall,trim,id,{...edge,h:h+1},tone),false);
            if (!emitUniriiElevation(wall,trim,id,edge,tone,steps)) {
                assert.equal(wall.ic+trim.ic,0);
                continue;
            }
            hits.push(i);
            const entrance=id==='w269823330' && i===8;
            assert.equal(steps.length,entrance ? 5 : 0);
            if (entrance) {
                const ground=(x,z)=>OnFootController.prototype.groundAt.call({
                    world:{roadHeight:()=>.2,entranceSteps:steps}
                },x,z,0);
                let top=.2;
                for(const step of [...steps].reverse()) {
                    assert.ok(step.h>top && step.h-top<.18);
                    assert.equal(ground(step.x,step.z),step.h);
                    assert.equal(ground(step.x+edge.nz*2,step.z-edge.nx*2),.2);
                    top=step.h;
                }
                assert.ok(Math.abs(top-.87)<.01);
            }
            for (const mesh of [wall,trim]) {
                assert.ok(mesh.ic>12 && mesh.ic<14000);
                for (let j=0;j<mesh.vc*3;j+=3) {
                    const [x,y,z]=mesh.p.subarray(j,j+3);
                    const along=((x-ax)*(bx-ax)+(z-az)*(bz-az))/L;
                    const depth=(x-ax)*edge.nx+(z-az)*edge.nz;
                    assert.ok(y>=0 && y<row[5]+.01,id+' y '+y);
                    const maxInset=id==='w269823330' && y>=h-.001 ? 4.101 :
                        id==='w187078744' && y>=h-.02 ? 1.856 : 1.80;
                    const tread=entrance && y<=.875 && mesh===wall && steps.some(s=>
                        Math.abs((x-s.x)*edge.nx+(z-s.z)*edge.nz)<=s.hw+.001 &&
                        Math.abs((x-s.x)*edge.nz-(z-s.z)*edge.nx)<=s.hd+.001);
                    assert.ok(depth>=-maxInset && (depth<.20 || tread),id+' depth '+depth);
                    if(depth<-.02) assert.ok(pointInPolygon(x,z,ring),id+' outside footprint');
                    assert.ok(along>=-.001 && along<=L+.001,id+' span '+along);
                }
            }
        }
        assert.deepEqual(hits,indices,id);
    }
});

test('Unirii inventory elevations fit the surveyed OSM street edge and leave other walls alone', () => {
    const data = readDistrictData(new URL('../data/bucharest-unirii.bin.gz', import.meta.url));
    const colour = rgb('#deb781');
    for(const [id,pin,first,last] of [
        ['w263312819',3806,0,1],
        ['w187078779',3796,0,1],
        ['w1080925393',19639,5,6],
    ]) {
        const source = data.buildingFootprints[data.buildingIds.indexOf(id)];
        const row = INVENTORY.find(r => r[0]===id);
        assert.equal(row[1],pin);
        const h = row[5]-row[7];
        for(const ring of [source,[...source].reverse()]) {
            const sign = Math.sign(signedArea(ring));
            let count=0;
            for(const [i,[ax,az]] of ring.entries()) {
                const [bx,bz] = ring[(i+1)%ring.length];
                const L = Math.hypot(bx-ax,bz-az);
                const edge = {ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,y0:0,h};
                const wall = new MeshBuilder(true), trim = new MeshBuilder(true);
                for (const patch of [{h:h+.3},{y0:.8},{L:L-.5},{ax:ax+1,bx:bx+1},{nx:-edge.nx,nz:-edge.nz}])
                    assert.equal(emitUniriiElevation(wall,trim,id,{...edge,...patch},colour),false,id);
                assert.equal(wall.ic+trim.ic,0);
                const matched = emitUniriiElevation(wall,trim,id,edge,colour);
                if (!matched) {
                    assert.equal(wall.ic+trim.ic,0);
                    continue;
                }
                count++;
                const endpoints = [source[first],source[last]];
                assert.deepEqual([ring[i],ring[(i+1)%ring.length]],ring===source ? endpoints : endpoints.reverse());
                assert.ok(wall.ic>=42 && trim.ic>500 && wall.ic+trim.ic<6000,id+' '+wall.ic+' '+trim.ic);
                for (const mb of [wall,trim]) {
                    assert.ok(mb.i.subarray(0,mb.ic).every(n=>n<mb.vc));
                    for(let j=0;j<mb.vc*3;j+=3) {
                        const [x,y,z]=mb.p.subarray(j,j+3);
                        const depth=(x-ax)*edge.nx+(z-az)*edge.nz;
                        const along=((x-ax)*(bx-ax)+(z-az)*(bz-az))/L;
                        assert.ok(y>=0 && y<=h+.001,id+' y '+y);
                        assert.ok(depth>=-.003 && depth<.20,id+' depth '+depth);
                        assert.ok(along>=-.001 && along<=L+.001,id+' span '+along);
                    }
                }
            }
            assert.equal(count,1,id);
        }
    }
});
