import test from 'node:test';
import assert from 'node:assert/strict';
import { GeoBatch, disposeTree } from '../src/spots/kit.js';
import { streetWall } from '../src/spots/street-wall.js';

test('reuse of the panel buffer preserves each generated vertex and material',()=>{
    const fast=new GeoBatch(), control=new GeoBatch();
    // Every direction, changes of material, vertex colouring, a sliver
    // narrower than float32 precision and a plane spanning the origin.
    for(let i=0;i<80;i++){
        const a=[319.48-i*9,62.37+i*4],b=[a[0]+10*Math.cos(i),a[1]-16*Math.sin(i)];
        const y0=-34.77+i*.28;
        const w=streetWall(fast,a,b,y0);
        const x=.713*i,y=2.73*i,width=i===3?.000001:1.28,h=1.442,d=.13*i;
        const [x1,z1]=w.point(x-width/2,d),[x2,z2]=w.point(x+width/2,d);
        const colour=i%4===1?'#fbefdc':(x,y,z,nx)=>y>50&&nx>0?'#999999':'#bbaa88';
        const key=i%3===0?'stone':'paint';
        control.quad([x1,y0+y,z1],[x2,y0+y,z2],[x2,y0+y+h,z2],[x1,y0+y+h,z1],colour,key);
        w.panel(x,y,width,h,d,colour,key);
    }
    const a=fast.build('test'),b=control.build('test');
    assert.equal(a.children.length,b.children.length);
    for(const [i,mesh] of a.children.entries()){
        const prev=b.children[i];
        assert.equal(mesh.material,prev.material);
        for(const key of ['uv','normal','color','position']){
            assert.deepEqual(mesh.geometry.attributes[key].array,prev.geometry.attributes[key].array,key);
        }
        assert.deepEqual(mesh.geometry.index.array,prev.geometry.index.array);
    }
    disposeTree(a);disposeTree(b);
});
