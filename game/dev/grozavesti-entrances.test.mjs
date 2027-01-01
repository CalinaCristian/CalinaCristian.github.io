import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea, TILE } from '../src/world-shared.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { grozavestiEntrance, emitGrozavestiEntrance } from '../src/grozavesti-entrances.js';

const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
const mall=data.buildingIds.indexOf('w23557062'), {parts,geometry}=data.buildingAssemblies[mall];
function record(id) {
    const i=data.buildingIds.indexOf(id), [,dm,minDm]=data.buildings[i], n=[mall,...parts].indexOf(i);
    return {sourceId:id,h:dm/10,minH:minDm/10,ring:data.buildingFootprints[i],assembly:n>=0,
        roofProfile:data.buildingRoofProfiles[i],walls:geometry.surfaces[n]?.walls};
}
function render(b,k,base=Math.max(.18,b.minH),faces=b.walls?.[k]) {
    const [ax,az]=b.ring[k], [bx,bz]=b.ring[(k+1)%b.ring.length], L=Math.hypot(ax-bx,az-bz);
    const s=Math.sign(signedArea(b.ring))/L, mb=new MeshBuilder(true), detail=new MeshBuilder(true);
    const edge={ax,az,bx,bz,nx:(bz-az)*s,nz:(ax-bx)*s,L,y0:base,h:b.h,k};
    const drawn=emitGrozavestiEntrance(b,mb,detail,edge,faces,rgb(WALL_TONES[b.sourceId]));
    for (const m of [mb,detail]) {
        assert.ok(m.i.subarray(0,m.ic).every(i=>i<m.vc));
        assert.ok(m.p.subarray(0,m.vc*3).every(Number.isFinite));
        for(let i=1;i<m.vc*3;i+=3) {
            const y=m.p[i];
            assert.ok(y>=base-.001 && y<=b.h+.001);
            if (faces) assert.ok(faces.some(f=>y>=f.y0-.001 && y<=f.y1+.001));
        }
    }
    return {mb,edge,drawn,tris:(mb.ic+detail.ic)/3};
}

test('Orhideea entrance keeps both heights and concealed assembly spans, with supports continuous at 8 m',()=>{
    const mall=record('w23557062'), red=record('w1185174945'), orange=record('w1185174946');
    assert.deepEqual([mall.h,red.minH,red.h,orange.minH,orange.h],[8,8,10,8,12]);
    assert.notEqual(WALL_TONES[red.sourceId],WALL_TONES[orange.sourceId]);
    let hidden=0,tris=0;
    for (const b of [red,orange]) {
        assert.ok(grozavestiEntrance(b));
        for(const [k,faces] of b.walls.entries()) {
            const result=render(b,k);
            assert.ok(result.drawn);
            if (!faces.length) {
                assert.equal(result.tris,0);
                hidden++;
            } else assert.ok(result.tris>0);
            tris+=result.tris;
        }
    }
    assert.equal(hidden,2);
    const seam=({mb,edge:{ax,az,nx,nz}})=>{
        const points=new Set();
        for(let i=0;i<mb.vc*3;i+=3) if(Math.abs(mb.p[i+1]-8)<.001 && (mb.p[i]-ax)*nx+(mb.p[i+2]-az)*nz>.26)
            points.add(mb.p[i].toFixed(3)+','+mb.p[i+2].toFixed(3));
        return points;
    };
    for(const [host,part,k] of [[21,orange,6],[24,orange,9],[28,red,7],[32,red,3]]) {
        const bottom=seam(render(mall,host)), top=seam(render(part,k));
        assert.equal(bottom.size,4);
        assert.deepEqual(top,bottom,part.sourceId);
    }
    assert.ok(tris>100 && tris<700,tris);
});

test('Mall entrance retains the original shop zones and leaves the long Carrefour wall alone',()=>{
    const b=record('w23557062');
    assert.ok(grozavestiEntrance(b));
    let tris=0;
    for (let k=19;k<=33;k++) {
        const result=render(b,k,k===25 || k===30 ? 4.38 : .18);
        assert.equal(result.drawn,k>=20 && k<=32);
        tris+=result.tris;
    }
    assert.ok(tris>100 && tris<1800,tris);
    assert.equal(render(b,20,.18,[]).drawn,false);
});

test('Plevnei portal and CET workshop have different glazed elevations and keep the OSM volume',()=>{
    for (const [id,glazed] of [['w285876522',[0]],['w188107495',[2,3]]]) {
        const b=record(id);
        assert.ok(grozavestiEntrance(b));
        assert.ok(WALL_TONES[id]);
        let tris=0;
        for (let k=0;k<b.ring.length;k++) {
            const result=render(b,k);
            assert.ok(result.drawn);
            assert.equal(result.mb.t.subarray(0,result.mb.vc).includes(TILE.glass),glazed.includes(k));
            tris+=result.tris;
        }
        assert.ok(tris>0 && tris<1000,tris);
    }
});

test('Changed geometry, passage cuts and explicit source colours defer to the regular wall builder',()=>{
    for (const id of ['w23557062','w1185174945','w1185174946','w285876522','w188107495']) {
        const b=record(id);
        for (const change of [{sourceId:'w1'},{sourceColour:'#eee'},{h:42},{minH:3},{ring:b.ring.slice().reverse()},
            {holes:[[]]},{passages:[{}]},{assembly:!b.assembly},{overlapCut:true},{roofProfile:{shape:'gabled'}}])
            assert.equal(grozavestiEntrance({...b,...change}),false,id);
    }
});
