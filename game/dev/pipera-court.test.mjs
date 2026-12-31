import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { emitPiperaWall } from '../src/pipera-yard.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { validRoofProfile } from '../src/building-roofs.js';

const key = 'bucharest-pipera';
const data = readDistrictData(new URL('../data/bucharest-pipera.bin.gz', import.meta.url));
function record(sourceId) {
    const i = data.buildingIds.indexOf(sourceId), b = data.buildings[i];
    return { sourceId, i, ring: data.buildingFootprints[i], holes: data.buildingHoleFootprints[i] || [],
        roofProfile: data.buildingRoofProfiles[i], h: data.buildingDimensions?.[i]?.[0] ?? b[1] / 10,
        roof: data.roofs[b[3]], flags: b[5], levels: b[6], style: data.styles[b[0]],
        heightSourceCode: data.buildingInfo[i * 5 + 4] };
}
test('Dimitrie Pompeiu and the west court keep OSM outlines and defer to mapped heights and roofs', () => {
    for (const [id,h,levels,shape] of [['w324877677',10.6,2,'hipped'], ['w547396750',8.1,2,'hipped'],
        ['w547396719',4.4,1,'flat'], ['w547396740',5.65,1,'gabled'], ['w547396765',11.6,0,'hipped']]) {
        const b=record(id);
        applyBuildingReview({ key, bRecs:[b] });
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.deepEqual([b.h,b.levels,b.roofProfile.shape],[h,levels,shape]);
        assert.ok(validRoofProfile(b.roofProfile,h));
        for (const tag of ['height','roof:height','roof:shape','roof:angle']) {
            const locked=record(id);
            applyBuildingReview({ key, bRecs:[locked], buildingSourceTags:{ [id]:{ [tag]:'3' } } });
            assert.deepEqual(locked,record(id));
        }
    }
});
test('The wash and the food counter occupy different frontages', () => {
    const wash=record('w547396719'), house=record('w547396750');
    wash.flags|=1;
    house.flags|=1;
    applyBuildingReview({key,bRecs:[wash,house]});
    assert.equal(wash.reviewedNoShopfront,true);
    assert.equal(wash.flags&1,0);
    assert.equal(house.flags&1,1);
    assert.deepEqual(house.shopFaceAt,[44.479123,26.096199]);
});
test('Two recessed bays face east. The dormer faces the open yard.', () => {
    for (const [id,wanted] of [['w547396719',[0,1,2,3]],['w547396750',[4]],['w547396740',[0]]]) {
        const b=record(id);
        applyBuildingReview({key,bRecs:[b]});
        const sign=Math.sign(b.ring.reduce((s,[x,z],i,r)=>{
            const [u,v]=r[(i+1)%r.length];
            return s+x*v-z*u;
        },0));
        const solid=new MeshBuilder(true),detail=new MeshBuilder(),drawn=[];
        for(const [i,[ax,az]] of b.ring.entries()){
            const [bx,bz]=b.ring[(i+1)%b.ring.length],L=Math.hypot(bx-ax,bz-az);
            const edge={ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,y0:.18,h:b.roofProfile.eavesM};
            const col=rgb(WALL_TONES[id]);
            if (emitPiperaWall(solid,detail,id,edge,col)) drawn.push(i);
            assert.equal(emitPiperaWall(solid,detail,id,{...edge,h:12},col),false);
            if (id==='w547396719' && edge.nx>.99) {
                let recessed=0;
                for (let j=0; j<solid.vc; j++) {
                    const d=(solid.p[3*j]-ax)*edge.nx+(solid.p[3*j+2]-az)*edge.nz;
                    if (Math.abs(d+.83)<.001) recessed++;
                }
                assert.ok(recessed>=8);
            }
        }
        assert.deepEqual(drawn,wanted);
        assert.ok(solid.ic>0 && detail.ic>0 && (solid.ic+detail.ic)/3<800);
        for (const m of [solid,detail]) for (let j=0; j<m.vc; j++)
            assert.ok(m.p[j*3+1]>=0 && m.p[j*3+1]<=b.h+.001);
    }
});
