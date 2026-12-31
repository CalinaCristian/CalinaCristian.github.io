import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { emitPlazaEast } from '../src/plaza-east.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { TILE } from '../src/world-shared.js';

const data=readDistrictData(new URL('../data/seattle-bellevue.bin.gz',import.meta.url));
const id='w33725872', i=data.buildingIds.indexOf(id), row=data.buildings[i];
const ring=data.buildingFootprints[i], colour=rgb(WALL_TONES[id]);
const source={sourceId:id,ring,h:row[1]/10,levels:row[6],flags:row[5],roofProfile:{shape:'flat',eavesM:row[1]/10}};

function render(changes={},blocked=false) {
    const wall=new MeshBuilder(true), detail=new MeshBuilder(),ground=new MeshBuilder();
    const signs=[],checks=[];
    const count=emitPlazaEast({...source,...changes},wall,detail,colour,{
        ground,lettering:(...args)=>signs.push(args),
        polyOnRibbon:poly=>{ checks.push(poly); return blocked; },
    });
    assert.equal(count,wall.ic/3);
    return {wall,detail,ground,signs,checks};
}

test('Plaza East rejects a changed shell or occupied frontage before fitting',()=>{
    for (const change of [{h:33},{sourceId:'w33725899'},{levels:8},{minH:1},{sourceColour:'#badbee'},
        {roofProfile:{shape:'gabled',eavesM:32.4}},{flags:row[5]|1},{holes:[[]]},{passages:[{}]},
        {overlapCut:true},{ring:ring.toReversed()},{ring:ring.map(([x,z],i)=>[x+(i===7 ? .3 : 0),z])}]) {
        const {wall,detail,ground,signs,checks}=render(change);
        assert.equal(wall.ic+detail.ic+ground.ic+signs.length+checks.length,0);
    }
});

test('The blue strips and stone cap follow every Plaza East facet, including both short bevels',t=>{
    const {wall,detail,signs}=render();
    assert.equal(source.h,32.4);
    assert.equal(source.levels,9);
    const strips=ring.map(()=>new Set()), caps=ring.map(()=>false);
    for (const mesh of [wall,detail]) {
        assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
        for (let j=0;j<mesh.vc;j++) {
            const x=mesh.p[j*3], y=mesh.p[j*3+1], z=mesh.p[j*3+2];
            assert.ok(y>=.1799 && y<=source.h+.001);
            if(mesh!==wall || y<12.689) continue;
            const glass=mesh.t[j]===TILE.glass+14*16;
            if (!glass && Math.abs(y-source.h)>.001) continue;
            const k=ring.findIndex(([a,b],k)=>{
                const [u,v]=ring[(k+1)%ring.length],len=Math.hypot(u-a,v-b);
                const nx=(v-b)/len,nz=(a-u)/len;
                return Math.abs((x-a)*nx+(z-b)*nz)<.001 &&
                    Math.hypot(nx-mesh.n[j*3],nz-mesh.n[j*3+2])<.0001;
            });
            assert.notEqual(k,-1,'glass and coping remain on the source line');
            if(glass) strips[k].add(y);
            else if(colour.every((c,n)=>mesh.c[3*j+n]===c)) caps[k]=true;
        }
    }
    for(const courses of strips) assert.equal(courses.size,18,'nine cladding courses, two edges each');
    assert.ok(caps.every(Boolean));
    assert.deepEqual(signs.map(x=>x[0]),['APPTIO','Charles Schwab']);
    for (const [,x,z,angle,w,y] of signs) {
        assert.ok(x>284.94 && z>-336.35 && angle>.77 && angle<.80);
        assert.ok(w<4.7 && y>8 && y<12.69);
    }
    const tris=(wall.ic+detail.ic)/3;
    t.diagnostic(`${tris} triangles across the existing wall and detail meshes`);
    assert.ok(tris<5200);
});

test('Plaza East omits the approach and west stair when a traffic ribbon intersects',()=>{
    for(const blocked of [true,false]) {
        const {ground,wall,checks}=render({},blocked);
        assert.equal(checks.length,blocked?14:6);
        assert.equal(ground.ic,blocked?0:30);
        let outsideSteps=false;
        for(let j=0;j<wall.vc;j++) if(wall.p[j*3]<232 && wall.p[j*3+1]<1.24) outsideSteps=true;
        assert.equal(outsideSteps,!blocked);
    }
});
