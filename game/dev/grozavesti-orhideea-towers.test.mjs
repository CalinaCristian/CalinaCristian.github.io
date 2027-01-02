import test from 'node:test';
import assert from 'node:assert/strict';
import {readDistrictData} from '../../tools/osm/district-data.mjs';
import {MeshBuilder,rgb} from '../src/geobuild.js';
import {geometrySurface} from '../src/building-parts.js';
import {pointInPolygon} from '../src/util.js';
import {WALL_TONES} from '../src/building-wall-tones.js';
import {emitOrhideea} from '../src/grozavesti-high.js';
import {fitOrhideea,orhideeaScreenWall,orhideeaDeck,orhideeaWingRoof} from '../src/grozavesti-orhideea-towers.js';
import {signedArea} from '../src/world-shared.js';

const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
const group=data.buildingAssemblies[data.buildingIds.indexOf('w1559344858')];
function site() {
    const records=[];
    const part=i=>{
        const [style,h,y,,,,levels]=data.buildings[i];
        const surface=data.buildingUnions.surfaces.find(v=>v.i===i).surface;
        return records[i]={i,sourceId:data.buildingIds[i],h:h/10,minH:y/10,levels,style:data.styles[style],
            ring:data.buildingFootprints[i].map(a=>[...a]),holes:[],roofProfile:data.buildingRoofProfiles[i],
            sourceSurface:geometrySurface(surface,data.buildingGeometryPoints)};
    };
    const assembly=group.parts.map(part);
    for(const b of assembly) b.assembly=assembly;
    const [south,north,link]=assembly;
    return {records,north,south,link,cap:part(data.buildingIds.indexOf('w1559344855'))};
}

function walls(b) {
    const r=b.ring, sign=Math.sign(signedArea(r));
    let count=0;
    for(const [k,faces] of b.sourceSurface.walls.entries()) {
        const [ax,az]=r[k],[bx,bz]=r[(k+1)%r.length],L=Math.hypot(bx-ax,bz-az);
        const mb=new MeshBuilder(true), edge={ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,y0:b.minH||.18,k};
        const emit=b.orhideeaScreen?orhideeaScreenWall:emitOrhideea;
        assert.ok(emit(b,mb,edge,faces,rgb(WALL_TONES[b.sourceId])));
        assert.equal(mb.ic===0,faces.length===0);
        for(let j=0;j<mb.vc*3;j+=3) {
            const [x,y,z]=mb.p.subarray(j,j+3),t=((x-ax)*(bx-ax)+(z-az)*(bz-az))/(L*L);
            assert.ok(faces.some(v=>t>=v.t0-.001 && t<=v.t1+.001 && y>=v.y0-.001 && y<=v.y1+.001));
        }
        count+=mb.ic/3;
    }
    return count;
}

test('Orhideea preserves all three OSM totals and joins the new screen exactly to the exposed north wing',()=>{
    const {records,north,south,link,cap}=site();
    const original=north.sourceSurface.walls[7][0], originalCap=cap.sourceSurface.walls[1][0];
    assert.equal(WALL_TONES[cap.sourceId],'#6f7880');
    assert.ok(fitOrhideea(records,data));
    assert.deepEqual([north.h,south.h,link.h,cap.minH,cap.h],[64,50,46,46,59.5]);
    assert.equal(cap.roofProfile.heightSource,'oblique image review estimate');
    assert.equal(original.y0,52.4);
    assert.equal(originalCap.y1,52.4);
    assert.equal(north.sourceSurface.walls[7][0].y0,cap.h);
    assert.equal(north.sourceSurface.walls[6][0].y0,link.h);
    assert.deepEqual(cap.sourceSurface.walls[12],[]);
    assert.equal(cap.sourceSurface.walls[1][0].y1,cap.h);
    const count=[north,south,link,cap].map(walls).reduce((a,b)=>a+b,0);
    assert.ok(count>4000 && count<8600,count);
    const area=b=>orhideeaDeck(b).faces.reduce((s,t)=>s+Math.abs(signedArea(t.map(([x,,z])=>[x,z]))),0);
    assert.ok(Math.abs(area(cap)-Math.abs(signedArea(cap.ring)))<.005);
    assert.ok(Math.abs(area(link)+area(cap)-Math.abs(signedArea(link.ring)))<.005);
    assert.equal(orhideeaDeck(cap).heightAt(54,-316),59.5);
    assert.equal(orhideeaDeck(link).heightAt(59,-316),46);
});

test('Orhideea service wells stay within the two OSM roofs and expose their supports to collision',()=>{
    const {records,north,south}=site();
    assert.ok(fitOrhideea(records,data));
    for(const [b,w,d] of [[north,24,9],[south,16,7.4]]) {
        const mb=new MeshBuilder(true);
        const roof=orhideeaWingRoof(b,mb);
        assert.ok(mb.ic>0 && mb.ic<2200);
        assert.equal(roof.heightAt(0,0),null);
        for(let j=0;j<mb.vc*3;j+=3) {
            const [x,y,z]=mb.p.subarray(j,j+3);
            assert.ok(pointInPolygon(x,z,b.ring),[x,z]);
            assert.ok(y>=b.h-1.471 && y<=b.h+.001);
            assert.ok(roof.heightAt(x,z,.001)>=y-.002,[x,y,z]);
        }
        const a=roof.faces.reduce((s,t)=>s+Math.abs(signedArea(t.map(([x,,z])=>[x,z]))),0);
        const other=b===north?19*8:21*8;
        assert.ok(Math.abs(a+w*d+other-Math.abs(signedArea(b.ring)))<.001);
        for (const face of roof.faces) for (const [x,y,z] of face) {
            assert.equal(y,b.h);
            assert.ok(Math.abs(roof.heightAt(x,z,.001)-y)<.001);
        }
    }
});

test('A new measurement, modified shared seam, new footprint or excluded part defers to the district pack',()=>{
    for(const apply of [
        s=>{s.cap.minH=47;},s=>{s.cap.h=61;},s=>{s.north.sourceColour='#eee';},
        s=>{s.cap.sourceRoofColour='#f90';},s=>{s.south.skip=true;},
        s=>{s.north.ring[7][0]+=.02;},s=>{s.cap.ring[4][0]+=.02;},
        s=>{s.cap.roofProfile={...s.cap.roofProfile,raw:{height:'61'}};},
        s=>{s.link.assembly=[];},s=>{s.cap.sourceSurface=null;},s=>{s.link.passages=[{}];},
        s=>{s.north.sourceSurface={...s.north.sourceSurface,walls:s.north.sourceSurface.walls.map((w,i)=>i===7?[]:w)};}
    ]) {
        const s=site();
        apply(s);
        assert.equal(fitOrhideea(s.records,data),false);
        for(const b of [s.cap,s.south,s.north,s.link]) assert.ok(!b.orhideeaWing && !b.orhideeaDeck && !b.orhideeaScreen);
    }
});
