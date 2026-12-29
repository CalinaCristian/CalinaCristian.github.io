import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { emitFloreascaOffice, emitGarageFront, emitFloreascaBalconies, emitVianuFront, emitFloreasca45, emitAghires } from '../src/floreasca-offices.js';
import { districtShopfronts } from '../src/district-shopfront.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { signedArea } from '../src/world-shared.js';

const key = 'bucharest-floreasca';
const data = readDistrictData(new URL('../data/bucharest-floreasca.bin.gz', import.meta.url));
const tower = 'w245345975', office = 'w183889434', garage = 'w245414403';
function record(sourceId) {
    const i = data.buildingIds.indexOf(sourceId);
    assert.ok(i >= 0,sourceId);
    const b = data.buildings[i], roofProfile = data.buildingRoofProfiles[i];
    return { i, sourceId, ring:data.buildingFootprints[i], h:roofProfile.totalM, roofProfile,
        heightSourceCode:data.buildingInfo[i*5+4], levels:b[6], flags:b[5], style:data.styles[b[0]] };
}

test('Garibaldi, Chopin and Bizet use the P+2 buildings on sheet 07 and retain each roof rise', () => {
    const counted = ['w39348377','w39348382','w39348390','w39348392'].map(record);
    const raised = ['w39348383','w39348374','w39348384','w39348391'].map(record);
    const bRecs = [...counted, ...raised];
    assert.equal(applyBuildingReview({ key, bRecs }).applied.length, counted.length + raised.length);
    for (const b of bRecs) {
        const before = data.buildingRoofProfiles[b.i];
        assert.equal(b.levels, 3, b.sourceId);
        assert.equal(b.ring, data.buildingFootprints[b.i]);
        if (b.sourceId === 'w39348374' || b.sourceId === 'w39348390') {
            assert.equal(b.roofProfile.shape, 'hipped');
            assert.equal(b.roofProfile.shapeSource, 'aerial image review estimate');
        } else if (b.sourceId === 'w39348382' || b.sourceId === 'w39348383') {
            assert.equal(b.roofProfile.shape, 'gabled');
            assert.equal(b.roofProfile.shapeSource, 'street-level review estimate');
        } else assert.equal(b.roofProfile.shape, before.shape);
        assert.ok(Math.abs(b.roofProfile.riseM - before.riseM) < .005);
        assert.ok(validRoofProfile(b.roofProfile, b.h));
        if (raised.includes(b)) {
            assert.equal(b.roofProfile.heightSource, 'municipal plan floor count estimate');
            assert.equal(b.roofProfile.eavesM, 9.6);
            assert.ok(Math.abs(b.h - before.totalM - 3.2) < .005);
        } else if (b.sourceId === 'w39348390' || b.sourceId === 'w39348382') {
            assert.equal(b.h,before.totalM);
            assert.equal(b.roofProfile.riseM,before.riseM);
            assert.equal(b.roofProfile.originalOSM,before.originalOSM);
        } else assert.equal(b.roofProfile, before);
    }
});

test('Bizet 6 has two full rows and Chopin 19 and 21 keep three mapped levels below the attic',()=>{
    const [six,...pair] = ['w39348399','w39348386','w39348385'].map(record);
    const eaves=pair.map(b=>b.roofProfile.eavesM);
    applyBuildingReview({key,bRecs:[six,...pair]});
    assert.deepEqual([six.levels,six.h,six.roofProfile.riseM],[2,9.36,2.06]);
    for(const [i,b] of pair.entries()) {
        assert.deepEqual([b.levels,b.roofProfile.eavesM,b.roofProfile.shape,b.h],[3,eaves[i],'gabled',10.7]);
        assert.equal(b.roofProfile.originalOSM['building:levels'],'3');
        assert.ok(validRoofProfile(b.roofProfile,b.h));
        assert.equal(b.reviewedColour,undefined);
        applyBuildingReview({key,bRecs:[b]});
        assert.equal(b.h,10.7);
    }
    for (const tag of ['roof:shape','roof:height','height','roof:levels']) {
        const b=record('w39348385');
        b.roofProfile={...b.roofProfile,raw:{...b.roofProfile.raw,[tag]:tag==='roof:shape'?'flat':'1'}};
        const before=b.roofProfile;
        applyBuildingReview({key,bRecs:[b]});
        assert.equal(b.roofProfile,before);
    }
});

test('Aghireș 4 puts a ridge under the same height limit and leaves the wall colour unasserted', () => {
    const b = record('w39348375'), before = b.roofProfile;
    applyBuildingReview({ key, bRecs:[b] });
    assert.equal(b.h, before.totalM);
    assert.equal(b.roofProfile.shape, 'gabled');
    assert.equal(b.roofProfile.shapeSource, 'oblique image review estimate');
    assert.equal(b.roofProfile.eavesM, 9.6);
    assert.equal(b.levels, 3);
    assert.ok(validRoofProfile(b.roofProfile, b.h));
    assert.equal(b.reviewedColour, undefined);
});

test('Georges Bizet 10 includes the recessed fifth floor above four upper rows and the entrance', () => {
    const b = record('w253165221');
    applyBuildingReview({ key, bRecs:[b] });
    assert.equal(b.levels, 6);
    assert.equal(b.h, 19.5);
    assert.equal(b.roofProfile.heightSource, 'municipal plan floor count estimate');
    assert.equal(b.roofProfile.shape, data.buildingRoofProfiles[b.i].shape);
    assert.ok(validRoofProfile(b.roofProfile, b.h));
});

test('new mapped levels and a tagged roof on Garibaldi 26A take precedence over the plan estimate', () => {
    const b = record('w39348383');
    const roofProfile = { ...b.roofProfile, heightSource:'OSM height', totalM:14, eavesM:14, shape:'flat', riseM:0,
        originalOSM:{ height:'14', 'building:levels':'4', 'roof:shape':'flat' } };
    Object.assign(b,{ roofProfile, h:14, levels:4, heightSourceCode:0 });
    const audit = applyBuildingReview({ key, bRecs:[b] });
    assert.deepEqual(audit.osmKept, [b.sourceId]);
    assert.equal(b.roofProfile, roofProfile);
    assert.equal(b.h, 14);
    assert.equal(b.levels, 4);
});

test('the short Floreasca frontages keep their own roofs below the blocks behind them', () => {
    const bRecs = ['w245531549','w1068718934','w547824665','w245345964'].map(record);
    assert.equal(applyBuildingReview({key,bRecs}).applied.length,bRecs.length);
    assert.deepEqual(bRecs.map(b=>[b.levels,b.roofProfile.shape,b.roofProfile.eavesM]),
        [[1,'hipped',3.7],[2,'flat',7.7],[1,'flat',3.7],[2,'hipped',7.5]]);
    for (const b of bRecs) {
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.equal(b.flags & 1,0);
        assert.ok(validRoofProfile(b.roofProfile,b.h));
        assert.ok(WALL_TONES[b.sourceId]);
    }
});

test('Floreasca 60 and the restaurant row keep their mapped occupants and separate profiles', () => {
    const bRecs = [tower,office,garage,'w245414417','w245414397','w245414409'].map(record);
    const [komodo,blue,,restaurant] = bRecs;
    const names = b => data.pois.filter(p => p[6] === b.i).map(p => data.strings[p[3]]);
    assert.ok(names(komodo).includes('Komodo Lounge'));
    assert.ok(names(restaurant).includes('Schnitzel King'));
    assert.equal(applyBuildingReview({key,bRecs}).applied.length,bRecs.length);
    assert.deepEqual(bRecs.map(b=>[b.h,b.levels]),[[34,10],[20.5,6],[4.3,1],[4.8,1],[4.3,1],[4.4,1]]);
    assert.deepEqual(komodo.shopFaceAt,[44.4574661,26.1006769]);
    assert.equal(komodo.flags & 1,1);
    assert.equal(komodo.roofProfile.heightSource,'building listing floor count estimate');
    assert.equal(WALL_TONES[tower],'#4c5961');
    assert.equal(blue.flags & 1,0);
    for (const b of bRecs) {
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.ok(validRoofProfile(b.roofProfile,b.h));
        if (b.levels === 1 && b.sourceId !== garage) assert.equal(b.style,'shop');
    }
});

const homes = ['w245345978','w1100942782','w1068718915','w1068718926'];
const lowRow = ['w245414387','w245414402'];
const aghires = 'w162494250';
const bach = ['w39348369','w162494211'];

test('the two Bach end walls use three storeys with the existing hipped and flat roof profiles', () => {
    const bRecs = bach.map(record);
    applyBuildingReview({key,bRecs});
    assert.deepEqual(bRecs.map(b=>[b.levels,b.roofProfile.shape,b.roofProfile.eavesM]),
        [[3,'hipped',9.6],[3,'flat',10.2]]);
    for (const b of bRecs) {
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.ok(validRoofProfile(b.roofProfile,b.h));
        assert.ok(WALL_TONES[b.sourceId]);
    }
});

test('Aghireș 1B has four upper levels and one mapped ground-floor grocery bay, with the sign to its left', () => {
    const b = record(aghires);
    applyBuildingReview({key,bRecs:[b]});
    assert.equal(b.h,17.6);
    assert.equal(b.levels,5);
    assert.equal(b.roofProfile.heightSource,'building listing floor count estimate');
    assert.equal(WALL_TONES[aghires],'#cdbca7');
    assert.deepEqual(b.shopFaceAt,[44.4658966,26.1053111]);
    assert.ok(data.pois.some(p=>p[6]===b.i && data.strings[p[3]]==='Shop&Go'));
    const shops = districtShopfronts();
    const solid = {wall(){}}, detail = {box(){}};
    for (let k=0; k<b.ring.length; k++) {
        const [ax,az]=b.ring[k], [bx,bz]=b.ring[(k+1)%b.ring.length];
        const L=Math.hypot(bx-ax,bz-az), nx=(az-bz)/L, nz=(bx-ax)/L;
        const face={ax,az,bx,bz,L,nx,nz,h:b.h,y0:.18,yShop:4.38};
        const addUnit=(lo,hi,sign)=>{
            assert.ok(nx>.96);
            const s=((sign.x-ax)*(bx-ax)+(sign.z-az)*(bz-az))/L;
            assert.ok(s-sign.width/2>0 && s+sign.width/2<lo);
            shops.wall(b,k,nx,nz,.18,4.2,-lo,5,lo,hi,1);
            return 5;
        };
        emitAghires(solid,detail,face,[100,90,80],addUnit);
        assert.equal(emitAghires(solid,detail,{...face,h:19},[100,90,80],addUnit),false);
    }
    assert.equal(shops.bays.length,1);
    assert.ok(Math.abs(shops.bays[0].width-3.625)<.001);
});

test('Floreasca 45 keeps the blue auto shops south of the pale frontage under matching eaves', () => {
    const bRecs = lowRow.map(record);
    applyBuildingReview({key,bRecs});
    for (const b of bRecs) {
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.equal(b.levels,1);
        assert.equal(b.roofProfile.eavesM,3.6);
        assert.equal(b.roofProfile.shape,'hipped');
        assert.ok(validRoofProfile(b.roofProfile,b.h));
        assert.equal(b.flags & 1,0);
    }
    assert.deepEqual(lowRow.map(id=>WALL_TONES[id]),['#23518a','#dfd5c5']);
    const z=b=>b.ring.reduce((s,p)=>s+p[1],0)/b.ring.length;
    assert.ok(z(bRecs[0])>z(bRecs[1]));
});

test('the balcony and bay buildings keep their separate footprints, eaves and finishes', () => {
    const bRecs = homes.map(record);
    assert.equal(applyBuildingReview({key,bRecs}).applied.length,bRecs.length);
    assert.deepEqual(bRecs.map(b=>[b.levels,b.roofProfile.eavesM]),[[3,10.35],[1,3.75],[3,10.8],[4,13.9]]);
    for (const b of bRecs) {
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.ok(validRoofProfile(b.roofProfile,b.h));
        assert.ok(WALL_TONES[b.sourceId]);
        assert.equal(b.flags & 1,0);
    }
});

test('panels exactly cover each fitted wall, including the setback and north return', () => {
    const bRecs = [tower,office,garage,...homes,...lowRow,aghires,...bach].map(record);
    applyBuildingReview({key,bRecs});
    let garages = 0, awnings = 0;
    const fitted = new Map([...homes,...lowRow,aghires,...bach].map(id=>[id,0]));
    const labels = [];
    for (const {ring,roofProfile,sourceId} of bRecs) {
        const h=roofProfile.eavesM;
        const sign = Math.sign(signedArea(ring));
        for (let k=0; k<ring.length; k++) {
            const [ax,az] = ring[k], [bx,bz] = ring[(k+1)%ring.length];
            const L = Math.hypot(bx-ax,bz-az);
            if (L < .05) continue;
            const nx=sign*(bz-az)/L, nz=sign*(ax-bx)/L;
            const y0 = sourceId === tower && nx<-.9 ? 4.38 : .18;
            const face = {ax,az,bx,bz,nx,nz,L,h,y0}, spans = [];
            const detail = {
                box(...v) { assert.ok(v.slice(0,7).every(Number.isFinite) && v.slice(3,6).every(n=>n>0)); },
                face4(a,b,c,d,colour,out) { if (out[1]>0) awnings++; },
            };
            const solid = { wall(x,z,u,v,lo,hi) {
                assert.ok(lo >= y0-1e-7 && hi <= h+1e-7 && hi>lo);
                spans.push([Math.hypot(x-ax,z-az),Math.hypot(u-ax,v-az),lo,hi]);
            }};
            const colour = [60,80,100];
            if (sourceId === garage) {
                if (!emitGarageFront(solid,detail,face,colour)) continue;
                garages++;
            } else if (sourceId===aghires) {
                if (!emitAghires(solid,detail,{...face,yShop:4.38},colour,()=>5)) continue;
                fitted.set(sourceId,fitted.get(sourceId)+1);
            } else if (fitted.has(sourceId)) {
                if (!emitFloreasca45(solid,detail,sourceId,face,colour,(name,x,z)=>labels.push([name,z])) &&
                    !emitFloreascaBalconies(solid,detail,sourceId,face,colour) &&
                    !emitVianuFront(solid,detail,sourceId,face,colour)) continue;
                fitted.set(sourceId,fitted.get(sourceId)+1);
            } else assert.ok(emitFloreascaOffice(solid,detail,sourceId,face,colour));
            const heights = [...new Set([y0,h,...spans.flatMap(s=>s.slice(2))])].sort((a,b)=>a-b);
            for (let j=1; j<heights.length; j++) {
                if (heights[j]-heights[j-1]<1e-7) continue;
                const y=(heights[j-1]+heights[j])/2;
                let end=0;
                for (const [a,b] of spans.filter(s=>y>s[2] && y<s[3]).sort((a,b)=>a[0]-b[0])) {
                    assert.ok(Math.abs(a-end)<1e-6 && b>a);
                    end=b;
                }
                assert.ok(Math.abs(end-L)<1e-6);
            }
        }
    }
    assert.equal(garages,1);
    assert.equal(awnings,3);
    assert.deepEqual([...fitted.values()],[2,1,3,1,1,1,2,1,1]);
    assert.deepEqual(labels.map(([name])=>name),['Piese auto','& accesorii','AUTOMECANICA','Calea','Floreasca']);
    assert.ok(labels[0][1]>labels[2][1] && labels[2][1]>labels[3][1]);
});
