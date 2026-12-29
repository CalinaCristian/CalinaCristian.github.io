import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { MeshBuilder } from '../src/geobuild.js';
import { signedArea, TILE } from '../src/world-shared.js';
import { fitRouteFront, emitRouteFront, vianuReturn } from '../src/route-fronts.js';
import { districtTenants, tenantDisplayId } from '../src/district-shopfront.js';
import { REFORMER } from '../src/shop-furniture.js';

const sources = [
    ['floreasca','w203630332',0,1],
    ['pipera','w1203914865',-1,0], ['pipera','w41336917',-1,0],
    ['floreasca','w245414383',1,0], ['floreasca','w245414406',1,0],
    ['floreasca','w245407580',1,0], ['floreasca','w245414399',1,0], ['floreasca','w1100942503',1,0],
    ['floreasca','w1068718932',.305,.952], ['floreasca','w1068718933',-.053,-.999],
    ['romana','w1449310958',1,0], ['romana','w1449310927',0,1],
    ['unirii','w230288962',0,-1],
];
const packs = new Map();
function building(district, sourceId) {
    const key='bucharest-'+district;
    if (!packs.has(key)) packs.set(key,readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url)));
    const d=packs.get(key), i=d.buildingIds.indexOf(sourceId), row=d.buildings[i], p=d.buildingRoofProfiles[i];
    const b={i, sourceId,flags:row[5],minH:row[2]/10,levels:row[6],h:p.totalM,
        heightSourceCode:d.buildingInfo[i*5+4],roofProfile:p,ring:d.buildingFootprints[i],holes:d.buildingHoleFootprints[i]};
    applyBuildingReview({key,bRecs:[b]});
    return b;
}

test('a reviewed ground floor fits only its surveyed side, including the two sub-six-metre eaves',()=>{
    for(const [district,id,dx,dz] of sources) {
        const row=building(district,id);
        for(const ring of [row.ring,row.ring.slice().reverse()]) {
            const b={...row,ring},ccw=signedArea(ring)>0,h=b.roofProfile.eavesM;
            const k=fitRouteFront(b,ccw,h);
            assert.ok(k>=0,id);
            const [x,z]=ring[k], [u,v]=ring[(k+1)%ring.length];
            assert.ok((ccw?1:-1)*((v-z)*dx-(u-x)*dz)>.97*Math.hypot(u-x,v-z),id);
            if (id==='w1068718932' || id==='w1068718933' || id==='w245407580') {
                assert.equal(b.reviewedNoShopfront,true,id);
                assert.ok(!(b.flags&1) && !b.shopFaces);
                assert.equal(fitRouteFront({...b,reviewedNoShopfront:false},ccw,h),-1,id);
            } else if(b.levels>1) {
                assert.equal(b.shopFaces.filter(Boolean).length,1,id);
                assert.ok(b.shopFaces[k] && b.gfh>=2.4 && h-.18-b.gfh>=1.7,id);
            }
            for(const patch of [{reviewedHeight:false},{minH:3},{assembly:true},{passages:[{}]},
                {ring:ring.map(([x,z])=>[x*1.3,z*1.3])}]) {
                assert.equal(fitRouteFront({...row,...patch},ccw,h),-1,id);
            }
        }
    }
});

test('the three-dimensional fronts leave the floor, eaves and shop sign clear',()=>{
    for (const [district,id] of sources) {
        const b=building(district,id), ring=b.ring, ccw=signedArea(ring)>0,h=b.roofProfile.eavesM;
        const k=fitRouteFront(b,ccw,h),[ax,az]=ring[k],[bx,bz]=ring[(k+1)%ring.length];
        const L=Math.hypot(bx-ax,bz-az), nx=(ccw?1:-1)*(bz-az)/L, nz=(ccw?1:-1)*(ax-bx)/L;
        const mb=new MeshBuilder(true),detail=new MeshBuilder(),y0=.18+(b.gfh||0);
        const face={ax,az,bx,bz,L,nx,nz,y0,h,base:.18};
        const shops=[];
        const built=emitRouteFront(mb,detail,id,face,[198,180,163],(lo,hi,top,trade)=>{
            assert.ok(lo>0 && hi<L && hi-lo>=1.25 && top<=h && top-face.base>=2.4);
            assert.ok(shops.every(([a,b])=>a>=hi||b<=lo),id);
            if(id==='w1449310958') assert.ok(hi-lo===4 && trade==='cafe');
            else assert.ok(top<=y0 && !trade);
            shops.push([lo,hi]);
            return TILE.shop;
        });
        assert.equal(shops.length,({w1449310958:1,w245414399:2,w1100942503:1})[id]||0,id);
        if (!built) {
            assert.ok(['w245414383','w1449310927','w230288962','w203630332'].includes(id),id);
            assert.ok(mb.empty && detail.empty);
            continue;
        }
        for (const mesh of [mb,detail]) {
            assert.ok(mesh.ic>0 && mesh.ic%3===0,id);
            for (let v=0;v<mesh.vc;v++) {
                const x=mesh.p[3*v],y=mesh.p[3*v+1],z=mesh.p[3*v+2];
                const depth=(x-ax)*nx+(z-az)*nz;
                assert.ok(y>=(shops.length?face.base:y0)-.07 && y<=h+.002 && depth>=-.05 && depth<=1.1,id+' '+y+' '+depth);
            }
        }
    }
});

test('the balcony return at Tudor Vianu 41 meets the east end of its own frontage',()=>{
    const row=building('floreasca','w1068718932');
    for (const ring of [row.ring,row.ring.slice().reverse()]) {
        const b={...row,ring},ccw=signedArea(ring)>0,h=b.roofProfile.eavesM;
        const front=fitRouteFront(b,ccw,h);
        let fitted=0;
        for (const [k,[ax,az]] of ring.entries()) {
            const [bx,bz]=ring[(k+1)%ring.length],L=Math.hypot(bx-ax,bz-az);
            const nx=(ccw?1:-1)*(bz-az)/L,nz=(ccw?1:-1)*(ax-bx)/L;
            if (!vianuReturn(b,front,k,ccw,nx,nz,L)) continue;
            assert.ok(nx>.94 && nz<-.28);
            assert.equal(vianuReturn(b,-1,k,ccw,nx,nz,L),false);
            assert.equal(vianuReturn(b,front,k,ccw,nx,nz,L+.4),false);
            const mb=new MeshBuilder(true),detail=new MeshBuilder();
            assert.equal(emitRouteFront(mb,detail,b.sourceId,{ax,az,bx,bz,L,nx,nz,y0:.18,base:.18,h},
                [170,120,80],()=>assert.fail('unexpected shop on return')),true);
            assert.ok(detail.ic>0 && detail.ic<4200);
            fitted++;
        }
        assert.equal(fitted,1);
    }
});

test('the studio is attached to the surveyed fitness tenant, without changing other gyms',()=>{
    const b=building('floreasca','w203630332');
    const d=packs.get('bucharest-floreasca');
    assert.deepEqual(districtTenants(d,i=>d.strings[i]).get(b.i).map(t=>t.id),[REFORMER+1]);
    assert.equal(tenantDisplayId({},[],()=> 'fitness_centre','shop','Gym'),0);
    assert.equal(tenantDisplayId({},[],()=> 'office','shop','Shaya Pilates'),0);
    for(const key of ['romana','floreasca']) {
        assert.equal(building(key,'w1449310921').reviewedNoShopfront,true);
    }
});
