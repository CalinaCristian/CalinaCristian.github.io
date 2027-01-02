import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { chileFront } from '../src/chile-front.js';

const sourceId='w472154313', wall=rgb('#e6dcd6');
const draw=(mb,b,k=5,h=7.05)=>chileFront(mb,b,k,wall,.18,h);
for (const district of ['floreasca','romana']) {
    test(district+' Chile 10 replaces only its intact north edge with closed recessed openings',()=>{
        const data=readDistrictData(new URL('../data/bucharest-'+district+'.bin.gz',import.meta.url));
        const ring=data.buildingFootprints[data.buildingIds.indexOf(sourceId)];
        const b={sourceId,ring}, mb=new MeshBuilder();
        const drift=ring.map(([x,z],i)=>[i===0?x+.25:x,z]);
        for (const change of [{sourceId:'w472154312'},{passages:[{}]},{overlapCut:true},{ring:drift}])
            assert.equal(draw(mb,{...b,...change}),false);
        assert.equal(draw(mb,b,5,11.6),false);
        for (let i=0;i<5;i++) assert.equal(draw(mb,b,i),false);
        assert.equal(mb.ic,0);
        assert.equal(draw(mb,b),true);
        assert.ok(mb.ic/3<3500);
        const [x,z]=ring[5],dx=ring[0][0]-x,dz=ring[0][1]-z,L=Math.hypot(dx,dz);
        const ux=dx/L,uz=dz/L;
        for (let i=0;i<mb.vc*3;i+=3) {
            const rx=mb.p[i]-x,y=mb.p[i+1],rz=mb.p[i+2]-z;
            const u=rx*ux+rz*uz,depth=rz*ux-rx*uz;
            assert.ok(u>-.001 && u<L+.001 && y>.179 && y<7.051 && depth>-.26 && depth<.85);
            assert.ok(Math.abs(Math.hypot(...mb.n.subarray(i,i+3))-1)<1e-4);
        }
        const front=new Mesh(mb.build(),new MeshBasicMaterial());
        const hit=(u,y)=>{
            const pos=new Vector3(x+ux*u-uz*2,y,z+uz*u+ux*2);
            const ray=new Raycaster(pos,new Vector3(uz,0,-ux));
            const hits=ray.intersectObject(front,false);
            assert.ok(hits.length,'uncovered at '+u+', '+y);
            return 2-hits[0].distance;
        };
        // Sightlines through the panes and arch arrive behind the mapped wall.
        for (const [u,y] of [[2.34,2],[9.2,2],[2.54,5],[6.18,5],[10.15,5],[6.48,1.92],[6.65,3.11]])
            assert.ok(hit(u,y)<-.1);
        assert.ok(Math.abs(hit(6.035,3.11))<.001,'masonry outside the segmental arch');
        assert.ok(hit(2.7,3.54)>.58,'awning');
        for (let u=.097;u<L;u+=.451) for (let y=.227;y<7.05;y+=.39) hit(u,y);
        front.geometry.dispose();
        front.material.dispose();
    });
}
