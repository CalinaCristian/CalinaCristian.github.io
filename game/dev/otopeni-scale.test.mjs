import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { OTP_REVIEW } from '../src/building-review-otopeni.js';
import { DN1_REVIEW } from '../src/building-review-otopeni-dn1.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { emitOtopeniChecks, emitOtopeniFrame } from '../src/otopeni-frame.js';
import { dn1YardRoof, emitDn1Screen } from '../src/otopeni-yard.js';
import { emitDn1Front, orchardRoof } from '../src/otopeni-dn1-front.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';

const key = 'bucharest-otopeni';
const data = readDistrictData(new URL('../data/bucharest-otopeni.bin.gz', import.meta.url));
const rows = { ...OTP_REVIEW[key], ...DN1_REVIEW[key] };
function record(sourceId) {
    const i = data.buildingIds.indexOf(sourceId);
    assert.ok(i >= 0, sourceId);
    const b = data.buildings[i], roofProfile = data.buildingRoofProfiles[i];
    return { i, sourceId, ring: data.buildingFootprints[i], holes: data.buildingHoleFootprints[i] || [],
        h: roofProfile.totalM, roofProfile, heightSourceCode: data.buildingInfo[i * 5 + 4],
        levels: b[6], flags: b[5], style: data.styles[b[0]] };
}

test('DN1 open frame has no wall or invisible roof across the raised decks', () => {
    const b = record('w413830324');
    applyBuildingReview({key, bRecs:[b]});
    b.c = [0,1].map(i=>b.ring.reduce((s,p)=>s+p[i]/b.ring.length,0));
    const solid = new MeshBuilder(), detail = new MeshBuilder(), colliders = [];
    const poly = box => {
        const c=Math.cos(box.angle),s=Math.sin(box.angle);
        return [[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,d])=>[box.x+a*box.hw*c+d*box.hd*s,box.z+d*box.hd*c-a*box.hw*s]);
    };
    assert.ok(emitOtopeniFrame(b,solid,colliders,poly,detail));
    assert.equal(colliders.length,37);
    assert.equal(solid.ic/3,12*colliders.length);
    assert.ok(detail.ic>0 && detail.ic/3<=530);
    assert.deepEqual(colliders.filter(c=>c.hd>3 && c.hw>10).map(c=>c.y1),[1,4.15,7.3]);
    assert.equal(colliders.filter(c=>c.y1===9).length,2);
    assert.equal(colliders.filter(c=>c.hd>3 && c.hw<1).length,14);
    assert.equal(colliders.filter(c=>c.y1===8.18).length,2);
    for(const c of colliders) for (const [x,z] of c.poly) {
        assert.ok(x>=-590.84 && x<=-557.05 && z>=983.78 && z<=994.22);
    }
    for (const change of [{reviewedHeight:false},{h:12},{minH:1},{assembly:{}},{passages:[{}]}]) {
        assert.equal(emitOtopeniFrame({...b,...change},solid,colliders,poly),false);
    }
    assert.equal(colliders.length,37);
});

test('the photographed DN1 screens reject blocked sites, stay outside the trunk and clear only inferred trees', () => {
    for(const id of ['w545777374','w1506649801','w1097438890','w545777384']){
        const b=record(id);
        applyBuildingReview({key,bRecs:[b]});
        const mb=new MeshBuilder(),detail=new MeshBuilder(),propColl=[],treeClear=[];
        const obbPoly=({x,z,hw,hd,angle})=>{
            const c=Math.cos(angle),s=Math.sin(angle);
            return [[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>[x+i*hw*c+j*hd*s,z-i*hw*s+j*hd*c]);
        };
        let neighbour=b;
        const ctx={treeClear,propColl,obbPoly,polyOnRibbon:()=>false,
            bGrid:{each(x0,z0,x1,z1,visit){visit(neighbour);}}};
        const run=(patch={},extra={})=>emitDn1Screen({...b,...patch},mb,detail,{...ctx,...extra});
        assert.equal(run({}, {polyOnRibbon:()=>true}),false);
        for(const patch of [{h:7},{assembly:{}},{passages:[{}]},{shop:true},{reviewedHeight:false},
            {ring:b.ring.map(([x,z])=>[x-.1,z])}])assert.equal(run(patch),false);
        assert.equal(mb.ic+detail.ic+propColl.length+treeClear.length,0);
        assert.ok(run());
        assert.equal(propColl.length,1);
        const [screen]=propColl;
        assert.equal(screen.kind,'fence');
        assert.equal(screen.sourceId,id);
        assert.ok(treeClear.length>1 && treeClear.every(q=>q.inferredOnly));
        assert.ok(mb.ic>0 && (mb.ic+detail.ic)/3<2310);
        for(const mesh of [mb,detail])assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
        for(const [x,z]of screen.poly){
            // Perpendicular distance to the actual DN1 centre segments,
            // including the two first and last cap positions.
            const p=data.roadNodePositions;
            for(const row of data.roads.filter(r=>r[1]===2 || ((id==='w1097438890' || id==='w545777384') && r[1]===10)))for(let i=11;i<row.length;i++){
                const m=2*row[i-1],n=2*row[i],dx=p[n]-p[m],dz=p[n+1]-p[m+1];
                if(dx*dx+dz*dz<.001)continue;
                const t=Math.min(1,Math.max(0,((x-p[m])*dx+(z-p[m+1])*dz)/(dx*dx+dz*dz)));
                assert.ok(Math.hypot(x-p[m]-dx*t,z-p[m+1]-dz*t)>(row[1]===2?8.5:4.75),id);
            }
        }
        const before=mb.ic+detail.ic;
        neighbour={ring:screen.poly};
        assert.equal(run(),false);
        assert.equal(mb.ic+detail.ic,before);
    }
});

test('the low roofs behind the gates have one model tier with no wall colour extrapolation',()=>{
    for(const [id,shape,top] of [['w1097438890','gabled',3.85],['w413830269','hipped',4.65]]){
        const b=record(id);
        assert.ok(b.h>7);
        applyBuildingReview({key,bRecs:[b]});
        assert.equal(b.levels,1);
        assert.equal(b.roofProfile.shape,shape);
        assert.equal(b.h,top);
        assert.ok(b.roofColour);
        assert.equal(b.reviewedColour,undefined);
        const tagged={...record(id),sourceRoofColour:'#112233',roofColour:'#112233'};
        applyBuildingReview({key,bRecs:[tagged]});
        assert.equal(tagged.roofColour,'#112233');
    }
});

test('the east shed has a split roof finish, one contact surface and no wall colour assignment',()=>{
    const b=record('w1506649801');
    applyBuildingReview({key,bRecs:[b]});
    const roof=dn1YardRoof(b);
    const area=roof.faces.reduce((s,f)=>s+Math.abs(signedArea(f.map(([x,,z])=>[x,z]))),0);
    assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.0001);
    assert.equal(roof.faces.length,4);
    assert.equal(roof.walls.length,0);
    assert.deepEqual(roof.colours,[rgb('#849c90'),rgb('#849c90'),rgb('#604c39'),rgb('#604c39')]);
    assert.ok(Math.abs(roof.heightAt(-635,268)-3.1)<.0001);
    assert.equal(b.reviewedColour,undefined);
    assert.equal(dn1YardRoof({...b,sourceRoofColour:'#abc'}),null);
    assert.equal(dn1YardRoof({...b,sourceId:'w1506649802'}),null);
});

test('DN1 height estimates preserve footprints and produce closed roof profiles at the reviewed heights', () => {
    const records = Object.keys(rows).map(record);
    const audit = applyBuildingReview({ key, bRecs: records, buildingSourceTags: data.buildingSourceTags });
    assert.equal(audit.applied.length, records.length);
    for (const b of records) {
        const id = b.sourceId, row = rows[id], p = b.roofProfile;
        assert.equal(b.ring, data.buildingFootprints[b.i], id);
        assert.equal(b.style, row.style, id);
        assert.ok(validRoofProfile(p, b.h), id);
        if (!row.h) {
            assert.equal(p, data.buildingRoofProfiles[b.i], id);
            continue;
        }
        assert.equal(b.h, row.h, id);
        assert.equal(b.levels, row.levels, id);
        assert.equal(p.heightSource, row.sourceType === 'oblique'
            ? 'oblique image review estimate' : 'street-level review estimate', id);
        assert.equal(p.shape, row.roofShape ?? row.roof ?? data.buildingRoofProfiles[b.i].shape, id);
        const mesh = roofMesh(b.ring, b.holes, p, triangulate);
        const heights = mesh.faces.flat().map(v => v[1]);
        assert.ok(Math.abs(Math.max(...heights) - b.h) < .001, id);
        assert.ok(Math.abs(Math.min(...heights) - p.eavesM) < .001, id);
    }
});

test('new OSM dimensions supersede the unmeasured DN1 profiles', () => {
    const ids = Object.keys(rows).filter(id => rows[id].unmeasuredRoof);
    assert.ok(ids.length > 0);
    for (const tag of ['building:levels', 'height', 'roof:height', 'roof:shape']) {
        const bRecs = ids.map(record), before = structuredClone(bRecs);
        const buildingSourceTags = Object.fromEntries(ids.map(id => [id, { [tag]: tag === 'roof:shape' ? 'flat' : '2' }]));
        const audit = applyBuildingReview({ key, bRecs, buildingSourceTags });
        assert.deepEqual(audit.osmKept.sort(), [...ids].sort(), tag);
        assert.deepEqual(bRecs, before, tag);
    }
});

test('the orchard roof closes both wings and follows the notch in collision queries', () => {
    const b=record('w1097438888');
    applyBuildingReview({key,bRecs:[b]});
    const [,ne,se,sw,joint]=b.ring, roof=orchardRoof(b);
    const area=roof.faces.reduce((s,f)=>s+Math.abs(signedArea(f.map(([x,,z])=>[x,z]))),0);
    assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.00001);
    for(let k=0;k<=10;k++){
        const t=k/10, y=roof.heightAt(...ne.map((v,i)=>v+(joint[i]-v)*t));
        assert.ok(Math.abs(y-(b.h-1.8*Math.abs(2*t-1)))<.001);
    }
    assert.ok(Math.abs(roof.heightAt(...se.map((v,i)=>(v+sw[i])/2))-b.h)<.003);
    assert.equal(roof.heightAt(-516,848),null);
    assert.equal(roof.heightAt(-516,848,.2),null);
    assert.equal(roof.walls.length,roof.wallNormals.length);
    assert.ok(roof.walls.every(f=>!f.every(([x,,z])=>
        Math.abs((x-ne[0])*(joint[1]-ne[1])-(z-ne[1])*(joint[0]-ne[0]))<.001)));
    for(const patch of [{reviewedHeight:false},{roofProfile:null},{assembly:{}},{holes:[[]]},
        {ring:[[0,0],...b.ring.slice(1)]},{h:6.5}]) assert.equal(orchardRoof({...b,...patch}),null);
});

test('the DN1 and Mărăști frontages occupy exactly their photographed edges in both windings', () => {
    const targets = {
        w545777382:[2,0], w312547001:[4,0], w546176723:[3,1], w259171753:[5,5],
        w1097438888:[2,0], w546176726:[3,0], w1097438889:[1,0], w312547004:[2,0], w312547038:[1,0],
        w259171725:[3,0], w312547041:[3,0], w545777384:[2,0],
    };
    const bRecs = Object.keys(targets).map(record);
    applyBuildingReview({ key, bRecs, buildingSourceTags:data.buildingSourceTags });
    for (const b of bRecs) for (const ring of [b.ring, [...b.ring].reverse()]) {
        const id = b.sourceId, [edge, count] = targets[id];
        const sign = Math.sign(signedArea(ring));
        for (let i=0; i<ring.length; i++) {
            const [ax,az] = ring[i], [bx,bz] = ring[(i+1)%ring.length], L = Math.hypot(bx-ax,bz-az);
            const nx=sign*(bz-az)/L, nz=sign*(ax-bx)/L, h=b.roofProfile.eavesM;
            const wall={ax,az,bx,bz,L,nx,nz,y0:.18,h};
            const solid=new MeshBuilder(true), detail=new MeshBuilder(), bays=[];
            const emit=(subject, side=wall)=>emitDn1Front(solid,detail,subject,side,rgb('#d5d2c7'),bays);
            const expected=i===(ring===b.ring ? edge : (2*ring.length-2-edge)%ring.length);
            assert.equal(emit({...b,ring}),expected,id);
            if(!expected){
                assert.equal(solid.ic+detail.ic+bays.length,0,id);
                continue;
            }
            assert.ok(solid.ic>6 && detail.ic>0 && (solid.ic+detail.ic)/3<325,id);
            for (const mesh of [solid,detail]) {
                assert.ok(mesh.i.subarray(0,mesh.ic).every(v=>v<mesh.vc));
                for (let j=0;j<mesh.vc*3;j+=3) {
                    const [x,y,z]=mesh.p.subarray(j,j+3);
                    const d=(x-ax)*nx+(z-az)*nz, t=Math.abs((x-ax)*nz-(z-az)*nx);
                    assert.ok(d>-.001 && d<1.05 && y>=.179 && y<=b.h+.001 && t<=L+.001,id);
                    if(y>h+.001){
                        if(id==='w1097438888'){
                            assert.ok(y<=orchardRoof(b).heightAt(x-d*nx,z-d*nz,.001)+.001);
                            continue;
                        }
                        const {axis,low,high,riseM}=b.roofProfile;
                        const q=(x-d*nx)*axis[0]+(z-d*nz)*axis[1];
                        assert.equal(b.roofProfile.shape,'gabled',id);
                        assert.ok(y<=b.h-riseM*Math.abs(2*q-high-low)/(high-low)+.001,id);
                    }
                }
            }
            assert.equal(bays.length,count,id);
            for(const bay of bays) {
                assert.ok(bay.framed && bay.y+bay.height<h && bay.width>0);
                assert.equal(bay.slot,id==='w546176723'?2:9);
            }
            const before=solid.ic+detail.ic+bays.length;
            for(const patch of [{sourceColour:'#fff'},{reviewedHeight:false},{minH:1},{passages:[{}]},{h:12}]){
                assert.equal(emit({...b,...patch}),false);
            }
            assert.equal(emit(b,{...wall,bz:bz+.1}),false);
            assert.equal(solid.ic+detail.ic+bays.length,before,id);
        }
    }
});

test('the timber shed and airport utility building each have one wall tier on their own footprints', () => {
    const [shed, hut] = ['w546176715','w703958634'].map(record);
    applyBuildingReview({ key, bRecs:[shed,hut] });
    for (const b of [shed,hut]) {
        assert.equal(b.ring, data.buildingFootprints[b.i]);
        assert.deepEqual([b.levels, b.style, b.flags & 1], [1,'plain',0]);
    }
    assert.deepEqual([shed.h, shed.roofProfile.shape, shed.roofProfile.eavesM], [4,'gabled',2.8]);
    assert.deepEqual([hut.h, hut.roofProfile.shape, hut.roofProfile.eavesM], [3.6,'flat',3.6]);
});

test('the checkerboard and doors fill the two observed walls once in the existing solid batch', () => {
    const b = record('w703958634'), red = rgb('#b23e3c'), white = rgb('#eceae1');
    applyBuildingReview({ key, bRecs:[b] });
    const mb = new MeshBuilder(true), sign = Math.sign(signedArea(b.ring)), y0 = .18;
    let doors = 0, checked = 0;
    for (let i = 0; i < b.ring.length; i++) {
        const [ax,az] = b.ring[i], [bx,bz] = b.ring[(i+1)%b.ring.length];
        const L = Math.hypot(bx-ax,bz-az), nx = sign*(bz-az)/L, nz = sign*(ax-bx)/L;
        const start = mb.vc, edge = {ax,az,bx,bz,L,nx,nz,y0,h:b.h};
        assert.ok(emitOtopeniChecks(mb,b,edge,red));
        const colour = j => Array.from(mb.c.slice(j*3,j*3+3));
        if (nx < -.99 || nz > .99) {
            checked++;
            assert.deepEqual(colour(start), nx < -.99 ? white : red);
            assert.deepEqual(colour(start+4), nx < -.99 ? red : white);
        } else assert.equal(mb.vc-start,4);
        let area = 0;
        for (let j = start; j < mb.vc; j+=4) {
            const p = j*3, width = Math.hypot(mb.p[p+3]-mb.p[p],mb.p[p+5]-mb.p[p+2]);
            const height = mb.p[p+7]-mb.p[p+1];
            assert.ok(mb.p[p+1] >= y0-1e-6 && mb.p[p+7] <= b.h+1e-6);
            assert.ok(mb.n[p]*nx+mb.n[p+2]*nz > .999);
            if (height > 2 && height < 2.2) {
                assert.ok(nz>.99 && width>.95 && width<1.1);
                doors++;
            }
            area += width*height;
        }
        assert.ok(Math.abs(area-L*(b.h-y0))<.001);
    }
    assert.deepEqual([checked,doors],[2,2]);
    assert.ok(mb.t.subarray(0,mb.vc).every(tile=>tile===-1),'no window tiles over the checks');
    const before = mb.ic;
    for (const change of [{sourceId:'w546176715'},{reviewedHeight:false},{sourceColour:'#ffffff'},{passages:[{}]},{h:5}])
        assert.equal(emitOtopeniChecks(mb,{...b,...change},{},red),false);
    assert.equal(mb.ic,before);
});

test('single-storey sheds stay low and separate from the unfinished frame and the fuel station', () => {
    const [west, tyre, yard, frame, shop, canopy] = [
        'w546176720', 'w1097438892', 'w545777375', 'w413830324', 'w918040927', 'w918040928',
    ].map(record);
    const station = structuredClone([shop, canopy]);
    applyBuildingReview({ key, bRecs: [west, tyre, yard, frame, shop, canopy] });
    for (const b of [west, tyre, yard]) {
        assert.equal(b.levels, 1);
        assert.ok(b.h < 5);
    }
    assert.deepEqual([west, tyre, yard].map(b => b.roofProfile.shape), ['gabled', 'flat', 'hipped']);
    assert.deepEqual([frame.h, frame.levels, frame.flags & 1], [9, 2, 0]);
    assert.deepEqual([shop, canopy], station);
    assert.equal(shop.h, 3);
    assert.equal(data.buildingCanopies[canopy.i].clearanceM, 3);
});

test('a future explicit height and roof shape take priority over Otopeni estimates', () => {
    const b = record('w259171725');
    const mapped = { ...b.roofProfile, heightSource: 'OSM height',
        originalOSM: { height: String(b.h), 'roof:shape': 'hipped' } };
    Object.assign(b, { roofProfile: mapped, levels: 4, heightSourceCode: 0 });
    assert.deepEqual(applyBuildingReview({ key, bRecs: [b] }).osmKept, [b.sourceId]);
    assert.equal(b.roofProfile, mapped);
    assert.equal(b.h, mapped.totalM);
    assert.equal(b.levels, 4);
});
