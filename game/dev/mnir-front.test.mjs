import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3, Raycaster } from '../vendor/three.module.min.js';
import { LANDMARKS, buildLandmark } from '../src/landmarks.js';
import { P } from '../src/landmarks/footprints.js';
import { pts } from '../src/landmarks/kit.js';
import { museumDatum, museumFoundation, museumRecess, museumWalk } from '../src/landmarks/mnir-front.js';
import { Ground } from '../src/spots/ground.js';

const lm=LANDMARKS.find(l=>l.id==='mnir');
const {mesh,collision,triangles}=buildLandmark(lm);
mesh.updateMatrixWorld();
const toWorld=(x,y,z)=>mesh.localToWorld(new Vector3(x,y,z));
function first(x,y,z,dx,dy,dz){
    const origin=toWorld(x,y,z);
    const direction=toWorld(x+dx,y+dy,z+dz).sub(origin).normalize();
    return new Raycaster(origin,direction).intersectObject(mesh,true)[0]?.distance;
}

test('Palatul Poștelor retains the mapped courtyard and opens the street level between ten columns',()=>{
    const [outer,hole]=P.mnir.map(pts);
    const solid=collision.find(c=>c.poly);
    assert.equal(solid.holes.length,1);
    assert.equal(solid.holes[0].length,hole.length);
    assert.equal(solid.poly.length,outer.length+2);
    assert.deepEqual(museumRecess(outer).filter(v=>outer.includes(v)),outer);
    const cols=collision.filter(c=>Math.abs(c.y0-1.62)<.001);
    assert.equal(cols.length,10);
    for(const c of cols){
        const {x,z}=mesh.worldToLocal(new Vector3(c.x,0,c.z));
        assert.ok(Math.abs(x+49.09)<.002);
        assert.ok(first(-53,5,z,1,0,0)<3.2);
    }
    // The recessed wall is visible through every bay, including the ends.
    for(let i=0;i<11;i++){
        const z=-27.87+(i+.5)*50.87/11;
        const distance=first(-53,4,z,1,0,0);
        assert.ok(distance>9 && distance<9.5,'bay '+i+' closed at '+distance);
    }
});

test('Pavement and physical floors meet the drawn treads on the sloping, rotated Calea Victoriei frontage',()=>{
    const ground=new Ground(),anchor={x:-138.7,z:-8.3};
    const pt=(u,v)=>{const p=toWorld(u,0,v);return [p.x+anchor.x,p.z+anchor.z];};
    ground.mod((x,z)=>-.4-.007*mesh.worldToLocal(new Vector3(x-anchor.x,0,z-anchor.z)).z);
    const ctx={ground,ll:()=>anchor};
    const y=museumDatum(ctx,lm);
    museumWalk(ctx,{...anchor,y,lm});
    for(const z of [-26,-1,21.9]){
        let prev=ground.terrainHeightAt(...pt(-54.7,z));
        for(let i=0;i<12;i++){
            const x=-50.92-(11.5-i)*.303;
            const at=pt(x,z);
            const actual=ground.terrainHeightAt(...at);
            const modelTop=y+3-first(x,3,z,0,-1,0);
            assert.ok(Math.abs(actual-Math.max(modelTop,ground.drawnHeightAt(...at)))<.002);
            assert.ok(actual-prev<=.181 && actual>=prev-.001);
            prev=actual;
        }
        assert.ok(Math.abs(ground.terrainHeightAt(...pt(-46,z))-y-1.62)<.001);
    }
    assert.equal(ground.floorAt(...pt(-46,24)),null);
    for(const [x,h] of [[51.38,.41],[51.91,.26]]){
        assert.ok(Math.abs(ground.terrainHeightAt(...pt(x,-55))-y-h)<.001);
        assert.ok(Math.abs(1-first(x,1,-55,0,-1,0)-h)<.002);
    }
});

test('Only the buried museum base extends to meet the low end of Calea Victoriei',()=>{
    const ground=new Ground(),ctx={ground,ll:()=>({x:0,z:0})};
    ground.mod((x,z)=>-.008*mesh.worldToLocal(new Vector3(x,0,z)).z);
    const y=museumDatum(ctx,lm),foundationY=museumFoundation(ctx,lm,y);
    assert.ok(Math.abs(foundationY+(.008*(42.5+27.87)+.061))<.005);
    const slope=buildLandmark(lm,{foundationY});
    const before=new Box3().setFromObject(mesh),after=new Box3().setFromObject(slope.mesh);
    assert.ok(Math.abs(before.min.y+.45)<1e-5);
    assert.ok(Math.abs(after.min.y-foundationY)<1e-5);
    assert.equal(after.max.y,before.max.y);
    assert.equal(slope.triangles,triangles);
    assert.deepEqual(slope.collision,collision);
});

test('Street ornament stays in the museum batch and dome finials match the mapped drums',()=>{
    assert.equal(mesh.children.length,1);
    assert.ok(triangles<33000);
    for(const [x,z] of [[-42.13,-37.28],[-42.38,33.03]])
        assert.ok(Math.abs(40-first(x,40,z,0,-1,0)-33.68)<.01);
    for(const [x,z] of [[-48.77,-31.1],[-35.76,-30.94],[-35.54,-43.88],[-48.32,-43.83],
                        [-48.57,26.47],[-48.99,39.23],[-35.99,39.4],[-35.79,26.45]])
        assert.ok(Math.abs(40-first(x,40,z,0,-1,0)-24.35)<.01);
});
