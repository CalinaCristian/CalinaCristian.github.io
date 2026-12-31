import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GeoBatch } from '../src/spots/kit.js';
import { hospitalFront, westCourtFits } from '../src/spots/scenes/coltea-west.js';

const data=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const base=data.buildings.find(b=>b.id==='r2184619');
const volume=data.buildingGeometry.volumes.find(v=>v.source===base.id);

function build(){
    const batch=new GeoBatch(), boxes=[], basins=[], circles=[];
    const ctx={
        data, ground:{heightAt:()=>0},
        poly:(...args)=>basins.push(args),
        box:(...args)=>boxes.push(args),
        circle:(...args)=>circles.push(args),
    };
    hospitalFront(ctx,batch,base,volume);
    return {batch,boxes,basins,circles};
}

test('Colțea detailing requires the surveyed shell and both inner eaves',()=>{
    assert.ok(westCourtFits(base,volume));
    assert.equal(westCourtFits(base,{...volume,source:'other'}),false);
    assert.equal(westCourtFits(base,{...volume,datum:volume.datum+1}),false);
    for (const ring of ['outer','north','south']) {
        const b=structuredClone(base);
        if(ring==='outer') b.poly[20][0]+=1;
        if(ring==='north') b.holes[3][4][0]+=1;
        if(ring==='south') b.holes[0][0][0]+=1;
        assert.equal(westCourtFits(b,volume),false);
        const B=new GeoBatch();
        hospitalFront({},B,b,volume);
        assert.equal(B.parts.size,0);
    }
});

test('Colțea west front has three distinct domes over the surveyed outline',()=>{
    const {batch}=build();
    assert.deepEqual([...batch.parts.keys()].sort(),['glass','paint']);
    assert.ok(batch.tris>0 && batch.tris<40000);
    for(const {pos,nor} of batch.parts.values()) {
        assert.ok(pos.every(Number.isFinite) && nor.every(Number.isFinite));
    }
    const pos=batch.parts.get('paint').pos;
    function peak(x,z) {
        let y=-Infinity;
        for(let i=0;i<pos.length;i+=3)if(Math.hypot(pos[i]-x,pos[i+2]-z)<1) y=Math.max(y,pos[i+1]);
        return y-volume.datum;
    }
    for(const [x,z] of [[300,-402],[321,-288]])assert.ok(Math.abs(peak(x,z)-23.91)<.02);
    assert.ok(Math.abs(peak(343,-351)-29.97)<.02);
});

test('West garden preserves both fence ways, their opening and three basin outlines',()=>{
    const {boxes,basins,circles}=build();
    assert.deepEqual(new Set(basins.map(([,o])=>o.source)),new Set(['w1180500523','w1180500524','w1180503225']));
    for(const [poly,{source}] of basins)assert.deepEqual(poly,data.areas.find(a=>a.id===source).poly);
    assert.equal(circles.filter(c=>c[3]===1.84).length,2);
    assert.equal(circles.filter(c=>c[3]===4).length,4);
    assert.equal(new Set(boxes.map(b=>b[5].source).filter(id=>id.startsWith('w14351746'))).size,8);
    const passageX=Math.min(...data.buildings.filter(b=>['w1474405994','w1474405995'].includes(b.id))
        .flatMap(b=>b.poly.map(([x])=>x)));
    assert.ok(Number.isFinite(passageX));
    assert.ok(boxes.every(([x,,w,d,yaw])=>x+w*Math.abs(Math.cos(yaw))+d*Math.abs(Math.sin(yaw))<passageX));
    assert.ok(basins.every(([poly])=>poly.every(([x])=>x<passageX)));
    assert.ok(circles.every(([x,,r])=>x+r<passageX));
    for (const id of ['w1180500516','w1180503231']){
        const [[x,z],[u,v]]=data.ways.find(w=>w.id===id).pts;
        const parts=boxes.filter(b=>b[5].source===id);
        assert.ok(parts.length>0);
        assert.ok(Math.abs(parts.reduce((s,b)=>s+2*b[2],0)-Math.hypot(u-x,v-z))<1e-7);
        assert.ok(parts.every(([X,Z,r,,,o])=>o.h===1.7 && Math.hypot(X-304.15,Z+322.75)>5+r));
    }
});
