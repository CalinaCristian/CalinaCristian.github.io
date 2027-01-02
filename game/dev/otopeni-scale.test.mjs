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
import { emitDn1Front, orchardRoof, marastiRoof } from '../src/otopeni-dn1-front.js';
import { marasestiRoof } from '../src/otopeni-marasesti.js';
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
        if (!row.h && !row.roofShape) {
            assert.equal(p, data.buildingRoofProfiles[b.i], id);
            continue;
        }
        if (row.h) {
            assert.equal(b.h, row.h, id);
            assert.equal(b.levels, row.levels, id);
            assert.equal(p.heightSource, row.sourceType === 'oblique'
                ? 'oblique image review estimate' : 'street-level review estimate', id);
        } else {
            const original = data.buildingRoofProfiles[b.i];
            assert.equal(p.heightSource, original.heightSource, id);
            assert.equal(b.h, original.totalM + (row.atticAboveLevels ? row.riseM : 0), id);
            assert.equal(b.levels, data.buildings[b.i][6], id);
        }
        assert.equal(p.shape, row.roofShape ?? row.roof ?? data.buildingRoofProfiles[b.i].shape, id);
        const mesh = roofMesh(b.ring, b.holes, p, triangulate);
        const heights = mesh.faces.flat().map(v => v[1]);
        assert.ok(Math.abs(Math.max(...heights) - b.h) < .001, id);
        assert.ok(Math.abs(Math.min(...heights) - p.eavesM) < .001, id);
    }
});

test('the car park roof slopes down at both short ends and keeps the OSM footprint', () => {
    const b = record('w1506836375'), ring = b.ring;
    applyBuildingReview({ key, bRecs: [b], buildingSourceTags: data.buildingSourceTags });
    assert.equal(b.ring, ring);
    assert.equal(b.levels, 1);
    assert.equal(b.h, 5);
    assert.equal(b.roofColour, '#8e7366');
    assert.equal(b.roofProfile.shape, 'hipped');
    assert.equal(b.roofProfile.eavesM, 3.2);
    assert.equal(b.roofProfile.heightSource, 'oblique image review estimate');
    const roof = roofMesh(ring, b.holes, b.roofProfile, triangulate);
    for (const [i, j] of [[0,3], [1,2]]) {
        const mid = ring[i].map((v,k) => (v + ring[j][k]) / 2);
        assert.ok(Math.abs(roof.heightAt(...mid) - b.roofProfile.eavesM) < .01);
    }
});

test('the Zborului ridges fit the three mapped envelopes and yield to new survey data', () => {
    for (const [id, height, levels, rise, colour] of [
        ['w312546977', 3, 1, .55, '#b8b9b4'],
        ['w312546945', 3, 1, .45, '#f6f6eb'], ['w545777386', 7, 2, 1.8, '#3c4245'],
    ]) {
        const b = record(id), original = b.roofProfile.originalOSM;
        applyBuildingReview({ key, bRecs: [b] });
        const p = b.roofProfile;
        assert.equal(b.h, height);
        assert.equal(b.levels, levels);
        assert.equal(p.originalOSM, original);
        assert.equal(p.heightSource, 'OSM height');
        assert.equal(p.shape, 'hipped');
        assert.equal(p.riseM, rise);
        assert.equal(p.riseSource, 'oblique image review estimate');
        assert.ok(Math.abs(p.axis[0]) > .99);
        assert.equal(b.roofColour, colour);
        for (const change of [
            r => { r.ring[0][0] += .2; },
            r => { r.roofProfile.originalOSM['roof:height'] = '1'; },
            r => { r.roofProfile.raw['roof:shape'] = 'gabled'; },
            r => { r.levels++; },
            r => { r.h++; },
            r => { r.roofProfile.originalOSM['roof:levels'] = '2'; },
        ]) {
            const r = structuredClone(record(id));
            change(r);
            const before = structuredClone(r);
            const audit = applyBuildingReview({ key, bRecs: [r] });
            assert.deepEqual(audit.osmKept, [id]);
            assert.deepEqual(r, before);
        }
        const r = record(id), profile = r.roofProfile;
        applyBuildingReview({ key, bRecs: [r], buildingSourceTags: { [id]: { 'roof:height': '1' } } });
        assert.equal(r.roofProfile, profile);
    }
});

test('the two low Zborului gables and the eastern hip follow their photographed footprints', () => {
    for (const [id, h, eaves, shape, colour] of [
        ['w1322339468', 4.35, 3.1, 'gabled', '#9ca69e'],
        ['w312546971', 3.8, 3, 'gabled', '#f6f6f0'],
        ['w545777385', 4.65, 3.15, 'hipped', '#7b8b92'],
    ]) {
        const b = record(id), source = b.roofProfile.originalOSM;
        b.h = +b.h.toFixed(4); // packed runtime height
        applyBuildingReview({ key, bRecs: [b], buildingSourceTags: data.buildingSourceTags });
        const p = b.roofProfile, roof = roofMesh(b.ring, b.holes, p, triangulate);
        assert.equal(p.originalOSM, source);
        assert.equal(p.shape, shape);
        assert.equal(p.totalM, h);
        assert.equal(p.eavesM, eaves);
        assert.equal(b.roofColour, colour);
        assert.equal(b.levels, 1);
        assert.equal(b.reviewedNoShopfront, true);
        assert.ok(Math.abs(p.axis[0]) > .99);
        for (const [i,j] of [[0,1],[2,3],[1,2],[3,0]]) {
            const mid = b.ring[i].map((a,n) => (a + b.ring[j][n]) * .5);
            const target = shape === 'gabled' && !(i % 2) ? h : eaves;
            assert.ok(Math.abs(roof.heightAt(...mid) - target) < .02, id);
        }
        for (const change of [
            r => { r.ring[0][0] += .2; }, r => { r.levels = 1; },
            r => { r.heightSourceCode = 0; }, r => { r.roofProfile.raw['roof:angle'] = '12'; },
            r => { r.roofProfile.totalM += .01; },
            r => { r.holes = [[[1,2],[3,4],[4,2]]]; }, r => { r.minH = .5; },
        ]) {
            const r = structuredClone(record(id));
            change(r);
            const before = structuredClone(r);
            assert.deepEqual(applyBuildingReview({ key, bRecs: [r] }).osmKept, [id]);
            assert.deepEqual(r, before);
        }
    }
});

test('Mărășești keeps the west gable separate from the stepped roof and its collision surface', () => {
    const gable = record('w312547049'), b = record('w312547035');
    applyBuildingReview({ key, bRecs: [gable,b] });
    assert.equal(gable.roofProfile.shape, 'gabled');
    assert.ok(Math.abs(gable.roofProfile.axis[1]) > .99);
    assert.equal(gable.h, 8.4);
    assert.equal(marasestiRoof(gable), null);
    const solid = new MeshBuilder();
    const roof = marasestiRoof(b, solid);
    assert.ok(roof);
    assert.ok(solid.ic > 0);
    const mapped = new MeshBuilder();
    const preserved = marasestiRoof({ ...b, sourceRoofColour: '#555555' }, mapped);
    assert.equal(mapped.ic, 0);
    assert.ok(preserved.wallColours.every(c => c === undefined));
    const area = roof.faces.reduce((sum,f) => sum + Math.abs(signedArea(f.map(([x,,z]) => [x,z]))), 0);
    assert.ok(Math.abs(area - Math.abs(signedArea(b.ring))) < .001);
    assert.equal(roof.walls.length, roof.wallNormals.length);
    assert.equal(roof.walls.length, roof.wallColours.length);
    for (const [l,r,tr,tl] of roof.walls) {
        assert.ok(tl[1] >= l[1] && tr[1] >= r[1]);
        assert.ok(tl[1] > l[1] || tr[1] > r[1]);
    }
    for (const face of [...roof.walls, ...roof.faces]) {
        for (const [x,y,z] of face) {
            assert.ok([x,y,z].every(Number.isFinite));
            assert.ok(y >= 3.35 - .001 && y <= b.h + .001);
        }
    }
    for (const face of roof.faces) {
        const [x,y,z] = [0,1,2].map(k => face.reduce((s,p) => s + p[k],0)/3);
        assert.ok(Math.abs(roof.heightAt(x,z) - y) < .001);
    }
    assert.ok(roof.heightAt(-552,1024) < 5.1);  // west lean-to
    assert.ok(roof.heightAt(-548,1024) > 6.4);  // west wing
    assert.ok(roof.heightAt(-538,1016) > 6.4);  // north return
    assert.ok(roof.heightAt(-538,1024) < 4.5);  // lower street slope
    assert.equal(roof.heightAt(-530,1024), null);
    for (const changed of [{ assembly: true }, { minH: 2 }, { reviewedHeight: false },
        { passages: [{}] }, { ring: [...b.ring].reverse() }]) {
        assert.equal(marasestiRoof({ ...b, ...changed }), null);
    }
});

test('Otopeni Homes keeps both mapped storeys under a north–south ridge on all three middle pairs', () => {
    const pairs = ['w918040939', 'w918040940', 'w918040941'].map(record);
    applyBuildingReview({ key, bRecs: pairs });
    for (const b of pairs) {
        const p = b.roofProfile;
        assert.equal(p.originalOSM['building:levels'], '2');
        assert.equal(b.levels, 2);
        assert.equal(p.shape, 'gabled');
        assert.ok(Math.abs(p.axis[0]) > .99, b.sourceId);
        assert.equal(p.eavesM, 6.4);
        assert.equal(p.riseM, 2.6);
        assert.equal(b.h, 9);
        assert.equal(p.riseSource, 'oblique image review estimate');
    }
});

test('DN1 garden house has west and east gables inside the original total, with mapped roof colour taking priority', () => {
    const b = record('w312546989'), original = b.roofProfile;
    applyBuildingReview({ key, bRecs: [b] });
    const p = b.roofProfile;
    assert.equal(b.h, original.totalM);
    assert.equal(p.shape, 'gabled');
    assert.ok(Math.abs(p.axis[1]) > .99);
    assert.equal(p.riseM, 2.4);
    assert.equal(b.roofColour, '#b2564f');
    const roof = roofMesh(b.ring, b.holes, p, triangulate);
    for (const [i,j] of [[0,3],[1,2]]) {
        const mid = b.ring[i].map((v,k) => (v + b.ring[j][k]) / 2);
        assert.ok(Math.abs(roof.heightAt(...mid) - b.h) < .01);
    }
    const explicit = { ...record(b.sourceId), sourceRoofColour: '#654321', roofColour: '#654321' };
    applyBuildingReview({ key, bRecs: [explicit] });
    assert.equal(explicit.roofColour, '#654321');
});

test('new OSM dimensions supersede the unmeasured DN1 profiles', () => {
    const unmeasured = Object.keys(rows).filter(id => rows[id].unmeasuredRoof);
    const tags = { 'building:levels': '2', height: '7.3', 'roof:height': '2', 'roof:shape': 'flat',
        'roof:direction': '90', 'roof:orientation': 'along' };
    for (const [tag, value] of Object.entries(tags)) {
        // A floor count only supersedes a proposed building height. Roof-only rows
        // keep the mapped floors and defer to explicit roof dimensions or shape.
        const ids = unmeasured.filter(id => tag !== 'building:levels' || rows[id].h);
        assert.ok(ids.length > 0);
        const bRecs = ids.map(record), before = structuredClone(bRecs);
        const buildingSourceTags = Object.fromEntries(ids.map(id => [id, { [tag]: value }]));
        const audit = applyBuildingReview({ key, bRecs, buildingSourceTags });
        assert.deepEqual(audit.osmKept.sort(), [...ids].sort(), tag);
        assert.deepEqual(bRecs, before, tag);
    }
});

test('Mărăști paired ridges share one valley and preserve the packed OSM outline', () => {
    const id='w312546982',b=record(id),original=structuredClone(b.ring);
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:data.buildingSourceTags});
    assert.deepEqual(b.ring,original);
    assert.equal(b.roofProfile.heightSource,'oblique image review estimate');
    assert.deepEqual([b.levels,b.h,b.roofProfile.eavesM],[2,8.35,6.3]);
    const caps=new MeshBuilder(), roof=marastiRoof(b,caps,rgb('#d2c4b1')),[nw,ne,se,sw]=b.ring;
    const mix=(a,c,t)=>a.map((x,i)=>x+(c[i]-x)*t);
    const total=roof.faces.reduce((s,f)=>s+Math.abs(signedArea(f.map(([x,,z])=>[x,z]))),0);
    assert.ok(Math.abs(total-Math.abs(signedArea(b.ring)))<1e-6);
    assert.equal(roof.faces.length,10);
    assert.equal(roof.walls.length,0); // Two textured gables are already batched.
    assert.equal(caps.ic,6);
    for(let i=0;i<=12;i++){
        const t=i/12,w=mix(nw,sw,t),e=mix(ne,se,t);
        assert.ok(Math.abs(roof.heightAt(...mix(w,e,.47))-6.3)<1e-6);
        for(const end of [w,e])assert.ok(Math.abs(roof.heightAt(...end)-(8.35-2.05*Math.abs(2*t-1)))<1e-6);
    }
    assert.equal(roof.heightAt(-590,846,.1),null);
    assert.ok(caps.n[0]<-.98 && caps.n[9]>.98);
    for(const change of [{reviewedHeight:false},{assembly:{}},{minH:1},{holes:[[]]},
        {passages:[{}]},{shop:true},{overlapCut:true},{ring:[nw,ne,se,[sw[0]+.1,sw[1]]]}]){
        assert.equal(marastiRoof({...b,...change}),null);
    }
    for(const tag of ['height','building:levels','roof:shape','roof:height','roof:direction']){
        const subject=record(id),before=structuredClone(subject);
        applyBuildingReview({key,bRecs:[subject],buildingSourceTags:{[id]:{[tag]:'1'}}});
        assert.deepEqual(subject,before,tag);
    }
    const changed=record(id);
    changed.ring=changed.ring.map(([x,z])=>[x+.1,z]);
    applyBuildingReview({key,bRecs:[changed]});
    assert.equal(marastiRoof(changed),null);
    assert.ok(!changed.reviewedHeight);
});

test('Mărăști courtyard windows only replace the observed end walls', () => {
    const b=record('w312546982');
    applyBuildingReview({key,bRecs:[b]});
    for(let i=0;i<4;i++){
        const [ax,az]=b.ring[i],[bx,bz]=b.ring[(i+1)%4],L=Math.hypot(bx-ax,bz-az);
        const side={ax,az,bx,bz,L,nx:(bz-az)/L,nz:(ax-bx)/L,h:6.3,y0:.18};
        const mb=new MeshBuilder(),detail=new MeshBuilder(),bays=[];
        const emit=change=>emitDn1Front(mb,detail,{...b,...change},side,rgb('#d2c4b1'),bays);
        for(const change of [{sourceColour:'#bbbbbb'},{levels:3},{h:9},{overlapCut:true}])assert.ok(!emit(change));
        assert.equal(mb.ic+detail.ic,0);
        assert.equal(emit({}),i===1||i===3);
        if(i%2===0)assert.equal(mb.ic+detail.ic,0);
        else assert.ok(mb.ic>0 && detail.ic>0 && (mb.ic+detail.ic)/3<275);
        assert.equal(bays.length,0);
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
