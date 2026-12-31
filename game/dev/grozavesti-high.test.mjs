import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea, TILE } from '../src/world-shared.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { emitOrhideea, emitLuther } from '../src/grozavesti-high.js';

const data = readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
function record(sourceId) {
    const i=data.buildingIds.indexOf(sourceId), [style,dm,minDm,,,,levels]=data.buildings[i];
    return {sourceId,i,ring:data.buildingFootprints[i],h:dm/10,minH:minDm/10,style:data.styles[style],
        roofProfile:data.buildingRoofProfiles[i],holes:[],levels};
}
function healthy(mb,budget) {
    assert.ok(mb.ic>0 && mb.ic/3<budget, mb.ic/3);
    assert.ok(mb.p.subarray(0,mb.vc*3).every(Number.isFinite));
    assert.ok(mb.i.subarray(0,mb.ic).every(i=>i<mb.vc));
}

test('Bloc Luther retains its ground outline with six literal OSM terrace heights and stepped collisions',()=>{
    const b = {...record('w1097527674'), type:'construction'};
    const parts=Array.from({length:7},(_,i)=>({...record('w133139596'+i),skip:true}));
    const signature=JSON.stringify([b,...parts]);
    const mb=new MeshBuilder(true);
    const col=rgb(WALL_TONES[b.sourceId]);
    const result=emitLuther(b,parts,mb,col);
    healthy(mb,3200);
    assert.equal(JSON.stringify([b,...parts]),signature);
    const roofArea=result.faces.reduce((sum,face)=>sum+Math.abs(signedArea(face.map(([x,,z])=>[x,z]))),0);
    assert.ok(Math.abs(roofArea-Math.abs(signedArea(b.ring)))<.001);
    assert.equal(result.bands.length,9);
    for (const [i,p] of parts.entries()) {
        const [x,z]=p.ring.reduce(([x,z],[u,v])=>[x+u/p.ring.length,z+v/p.ring.length],[0,0]);
        assert.ok(Math.abs(result.heightAt(x,z)-(i===5 ? 34.8 : p.h))<.001,p.sourceId);
    }
    assert.equal(result.heightAt(400,-840),null);
    assert.equal(result.heightAt(544,-786),b.h);
    assert.equal(result.heightAt(544,-785),b.h);
    const rejected=new MeshBuilder(true);
    for(const wrong of [{type:'apartments'},{levels:15},{minH:4},{sourceColour:'#ffffff'},{holes:[[]]}])
        assert.equal(emitLuther({...b,...wrong},parts,rejected,col),undefined);
    parts[0].skip=false;
    assert.equal(emitLuther(b,parts,rejected,col),undefined);
    assert.equal(rejected.ic,0);
});

test('Orhideea glass stops at each exposed assembly face and leaves the concealed corridor ends empty',()=>{
    const {parts,geometry}=data.buildingAssemblies[record('w1559344858').i];
    let hidden=0, high=0, tris=0;
    for(const [n,i] of parts.entries()) {
        const b={...record(data.buildingIds[i]),assembly:true}, r=b.ring;
        const colour=rgb(WALL_TONES[b.sourceId]);
        for (const [k,faces] of geometry.surfaces[n].walls.entries()) {
            const [ax,az]=r[k], [bx,bz]=r[(k+1)%r.length], L=Math.hypot(ax-bx,az-bz);
            const s=Math.sign(signedArea(r))/L;
            const edge={ax,az,bx,bz,nx:(bz-az)*s,nz:(ax-bx)*s,L,y0:.18,k};
            const mb=new MeshBuilder(true);
            assert.equal(emitOrhideea({...b,sourceColour:'#aabbcc'},mb,edge,faces,colour),false);
            assert.equal(emitOrhideea(b,mb,edge,faces,colour),true);
            if(!faces.length) {
                assert.equal(mb.ic,0);
                hidden++;
                continue;
            }
            assert.equal(mb.t[0],TILE.glass+13*16);
            if (faces[0].y0===46) high++;
            for(let j=1;j<mb.vc*3;j+=3)
                assert.ok(faces.some(f=>mb.p[j]>=f.y0-.001 && mb.p[j]<=f.y1+.001));
            healthy(mb,2500);
            tris+=mb.ic/3;
        }
    }
    assert.ok(high>0 && hidden>0 && tris<8500,JSON.stringify({high,hidden,tris}));
});
