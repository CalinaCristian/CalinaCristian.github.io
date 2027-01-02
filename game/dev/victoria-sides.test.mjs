import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BufferGeometry,Float32BufferAttribute,Mesh,MeshBasicMaterial,Raycaster,Vector3} from '../vendor/three.module.min.js';
import {Builder} from '../src/landmarks/kit.js';
import {bucharestSourceMasses} from '../src/landmarks/source-data.js';
import {bVictoria} from '../src/landmarks/bucharest-centre.js';
import {victoriaStairs} from '../src/landmarks/victoria-front.js';
import {victoriaElevations} from '../src/landmarks/victoria-sides.js';

const {layers}=bucharestSourceMasses().victoria;
const sides=victoriaElevations(layers);

function palace(t){
    const b=new Builder();
    bVictoria(b);
    const meshes=Object.entries(b.bk).map(([name,{p}])=>{
        const geometry=new BufferGeometry();
        geometry.setAttribute('position',new Float32BufferAttribute(p,3));
        const mesh=new Mesh(geometry,new MeshBasicMaterial());
        mesh.name=name;
        t.after(()=>{geometry.dispose();mesh.material.dispose();});
        return mesh;
    });
    return (from,direction)=>new Raycaster(new Vector3(...from),new Vector3(...direction)).intersectObjects(meshes)[0];
}

test('Both Victoria Palace end elevations retain the measured recesses and nine aligned bays',t=>{
    const cast=palace(t);
    assert.equal(sides.length,2);
    for(const {sign,wall,slots,attic} of sides){
        const hit=(z,y)=>cast([sign*52,y,z],[-sign,0,0]);
        assert.equal(slots.length,3);
        for(const [[x,z],[X,Z]] of slots){
            const pane=hit((z+Z)/2,10.5);
            assert.equal(pane.object.name,'g');
            assert.ok(Math.abs(pane.point.x-(x+X)/2)<.08);
            assert.equal(hit((z+Z)/2,19.7).object.name,'m');
        }
        const [[,z],[,Z]]=wall;
        const pitch=(Z-z-1.82)/9;
        for(let i=0;i<9;i++){
            const mid=z+.91+(i+.5)*pitch;
            for(const y of [3.1,5.3,10.88,17.2])assert.equal(hit(mid+.31,y).object.name,'g');
            assert.equal(hit(mid,6.24).object.name,'m');
            assert.equal(hit(mid+1.38,10.88).object.name,'m');
            assert.equal(hit(attic[0][1]+(i+.5)*(attic[1][1]-attic[0][1])/9+.41,21.43).object.name,'g');
        }
    }
});

test('Five stone treads continue between the runners, inside the mapped front edge',t=>{
    const cast=palace(t);
    const down=(x,z)=>cast([x,1.81,z],[0,-1,0])?.point.y;
    for(const x of [-29.385,-18,.29,12,26.745]){
        const {deck,nose}=victoriaStairs(layers);
        const j=x<nose[1][0]?0:x<nose[2][0]?1:2;
        const [a,z]=nose[j],[b,Z]=nose[j+1];
        const front=z+(Z-z)*(x-a)/(b-a);
        const back=deck[5][1]+(deck[0][1]-deck[5][1])*(x-deck[5][0])/(deck[0][0]-deck[5][0]);
        for(let i=0;i<5;i++)assert.ok(Math.abs(down(x,front+(back-front)*(i+.5)/5)-(i+1)*.2)<.001);
        assert.equal(down(x,front+.06),undefined);
        assert.equal(down(x,back-.03),1);
    }
});

test('Victoria Palace details leave the OSM layers, collision and canopy limits intact',()=>{
    const original=structuredClone(layers);
    const b=new Builder();
    bVictoria(b);
    assert.deepEqual(layers,original);
    assert.deepEqual(b.cols.map(c=>[c.y0,c.y1,c.poly,c.holes]),
        layers.flatMap(l=>l.polygons.map(q=>[l.y0,l.height,q.ring,q.holes])));
    assert.deepEqual(Object.keys(b.bk).sort(),['g','m']);
    assert.ok(b.bk.g.p.every(Number.isFinite) && b.bk.g.p.length/9<700);
    assert.ok(b.bk.m.p.every(Number.isFinite) && b.bk.m.p.length/9<7700);
    assert.deepEqual(victoriaElevations([]),[]);
    assert.equal(victoriaStairs([]),undefined);
    assert.equal(victoriaStairs(layers.map(l=>({...l,caps:[]}))),undefined);
});
