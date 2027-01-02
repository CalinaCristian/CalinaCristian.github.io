import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MONUMENT_SOURCES } from '../src/monument-sources.js';
import { emitMonuments } from '../src/monuments.js';
import { avenuePlaza } from '../src/bellevue-avenue-plaza.js';
import { MeshBuilder, rgb, shadeRgb } from '../src/geobuild.js';

const data=readDistrictData(new URL('../data/seattle-bellevue.bin.gz',import.meta.url));
const id='n12103606930', source=MONUMENT_SOURCES.find(s=>s.id===id);
const project=(lat,lon)=>({x:(lon-data.proj.lon0)*data.proj.mPerLon,z:(data.proj.lat0-lat)*data.proj.mPerLat});
const target={...source,...project(source.lat,source.lon)};
function site() {
    const m=new MeshBuilder(), fixtures=[];
    const env={ project, pois:[], landmarkDiscs:[], rgb, shadeRgb,
        cellOf:()=>({solid:m}), blocked:()=>false, keep:(x,z)=>Math.hypot(x-target.x,z-target.z)<1,
        baseY:()=>.05, faceAngle:()=>0,
        addCollider:(x,z,r,h,rec)=>fixtures.push({x,z,r,h,id:rec.id}) };
    return {env,m,fixtures};
}

test('Avenue plaza requires the exact unchanged artwork and a clear court',()=>{
    const {env,m,fixtures}=site();
    for(const patch of [{id:'n1'},{x:target.x+.1},{form:'statue'},{name:'New'},{heightM:6},{material:'wood'}])
        assert.equal(avenuePlaza(env,{...target,...patch},source),false);
    assert.equal(avenuePlaza({...env,blocked:(x,z)=>z>-420},target,source),false);
    assert.equal(fixtures.length,0);
    assert.equal(m.vc,0);
});

test('The mapped fountain stays low, the loop rises over a separate bed, and the hotel path is clear',()=>{
    const {env,m,fixtures}=site();
    const {placed}=emitMonuments(env);
    assert.equal(placed.length,1);
    assert.equal(placed[0].model,'avenue-plaza');
    assert.ok(fixtures.every(o=>o.id===id));
    assert.ok(fixtures.some(o=>o.x===target.x && o.z===target.z && o.h<.6));
    assert.ok(m.ic/3>2000 && m.ic/3<4400);
    assert.ok(m.p.slice(0,m.vc*3).every(Number.isFinite));
    let ringTop=0, seatTop=0;
    for(let i=0;i<m.vc;i++) {
        const [x,y,z]=m.p.subarray(i*3,i*3+3);
        if(Math.hypot(x+593.72,z+417.14)<2.3) ringTop=Math.max(ringTop,y);
        if(Math.hypot(x-target.x,z-target.z)<.32) seatTop=Math.max(seatTop,y);
    }
    assert.ok(ringTop>4.25 && ringTop<4.46);
    assert.ok(seatTop>.45 && seatTop<.53);
    // OSM 1297218160, 1222672054 and 1222672055. Sample the footway and
    // both approaches to the covered road, including the curved portions.
    const path=[[-596.453,-405.287],[-593.504,-410.177],[-589.812,-415.067],
        [-587.328,-418.945],[-584.979,-422.635],[-578.338,-429.058],[-574.781,-432.881],[-566.969,-440.261]];
    const street=[[-601.473,-412.022],[-602.329,-417.045],[-603.177,-421.468],[-604.017,-427.903],
        [-602.502,-434.282],[-599.86,-438.727],[-594.69,-443.083],[-593.549,-443.995],[-586.307,-445.528],
        [-578.645,-445.273],[-571.059,-442.472],[-566.969,-440.261]];
    for (const [route,width] of [[path,.89],[street,5.8]]) {
        for(let j=1;j<route.length;j++) for(let k=0;k<=50;k++) {
            const [x,z]=route[j-1].map((v,i)=>v+(route[j][i]-v)*k/50);
            assert.ok(fixtures.every(f=>Math.hypot(f.x-x,f.z-z)>width+f.r));
        }
    }
});
