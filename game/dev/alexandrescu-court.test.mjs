import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { emitAlexandrescu } from '../src/alexandrescu-court.js';
import { roofMesh } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { MeshBuilder } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { WALL_TONES } from '../src/building-wall-tones.js';

const key = 'bucharest-romana';
const data = readDistrictData(new URL('../data/bucharest-romana.bin.gz', import.meta.url));
function record(sourceId) {
    const i = data.buildingIds.indexOf(sourceId);
    assert.ok(i >= 0,sourceId);
    const b = data.buildings[i], roofProfile = data.buildingRoofProfiles[i];
    return { i, sourceId, ring:data.buildingFootprints[i], h:roofProfile.totalM, roofProfile,
        heightSourceCode:data.buildingInfo[i*5+4], levels:b[6], flags:b[5], style:data.styles[b[0]] };
}
const pavilion='w559463175', lab='w305136042';

test('Alexandrescu retains mapped footprints and storeys, reserving the arch for the north gable',()=>{
    const bRecs=[pavilion,lab,'w125500103','w387467646','w225605975','w372247951'].map(record);
    applyBuildingReview({key,bRecs});
    for(const b of bRecs) {
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.ok(WALL_TONES[b.sourceId]);
    }
    for(const b of bRecs.slice(0,2)) {
        assert.equal(b.h,data.buildingRoofProfiles[b.i].totalM);
        assert.equal(b.levels,1);
        assert.equal(b.roofProfile.eavesM,3.2);
    }
    const [a,b]=bRecs;
    assert.equal(a.roofProfile.shape,'gabled');
    assert.equal(b.roofProfile.shape,'hipped');
    const [[x,z],[u,v]]=a.ring, mesh=roofMesh(a.ring,[],a.roofProfile,triangulate);
    assert.ok(Math.abs(mesh.heightAt((x+u)/2,(z+v)/2,.03)-a.h)<.01);
    assert.equal(bRecs[2].roofColour,'#ae6452');
    const tagged=record(pavilion);
    const audit=applyBuildingReview({key,bRecs:[tagged],buildingSourceTags:{[pavilion]:{'roof:direction':'110'}}});
    assert.ok(audit.osmKept.includes(pavilion));
    assert.equal(tagged.roofProfile,data.buildingRoofProfiles[tagged.i]);
});

test('Iancu de Hunedoara keeps a continuous low hip in both districts unless roof details are mapped',()=>{
    const id='w387467646';
    for(const key of ['bucharest-romana','bucharest-floreasca']) {
        const pack=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
        const i=pack.buildingIds.indexOf(id);
        assert.ok(i>=0);
        const roofProfile=pack.buildingRoofProfiles[i];
        const b={sourceId:id,ring:pack.buildingFootprints[i],roofProfile,h:roofProfile.totalM,heightSourceCode:pack.buildingInfo[5*i+4]};
        const tagged={...b};
        applyBuildingReview({key,bRecs:[b]});
        assert.deepEqual([b.h,b.roofProfile.eavesM,b.levels,b.roofColour],[9.36,7.2,2,'#813d40']);
        const roof=roofMesh(b.ring,[],b.roofProfile,triangulate);
        assert.ok(Math.abs(Math.max(...roof.faces.flat().map(p=>p[1]))-b.h)<.01);
        applyBuildingReview({key,bRecs:[tagged],buildingSourceTags:{[id]:{'building:levels':'3'}}});
        assert.equal(tagged.roofProfile,roofProfile);
    }
});

test('The clinic keeps the same three rows, single sign and balcony across both districts',()=>{
    const sourceId='w372247951';
    for(const key of ['bucharest-romana','bucharest-floreasca']) {
        const pack=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
        const i=pack.buildingIds.indexOf(sourceId);
        assert.ok(i>=0);
        const roofProfile=pack.buildingRoofProfiles[i], ring=pack.buildingFootprints[i];
        const b={sourceId,ring,roofProfile,h:roofProfile.totalM,heightSourceCode:pack.buildingInfo[5*i+4]};
        applyBuildingReview({key,bRecs:[b]});
        assert.deepEqual([b.h,b.levels,b.name],[11.6,3,'ARTeeth Dental Clinic']);
        const s=Math.sign(signedArea(ring)), signs=[];
        for(let j=0;j<ring.length;j++) {
            const [ax,az]=ring[j], [bx,bz]=ring[(j+1)%ring.length];
            const L=Math.hypot(bx-ax,bz-az), nx=s*(bz-az)/L, nz=-s*(bx-ax)/L;
            const mb=new MeshBuilder(true), detail=new MeshBuilder(true);
            const emit=building=>emitAlexandrescu(mb,detail,building,{ax,az,bx,bz,nx,nz,L,h:b.h,y0:.18},[213,192,177],
                ()=>signs.push(j));
            assert.equal(emit({...b,levels:4}),false);
            assert.equal(emit(b),true);
            assert.ok(mb.ic+detail.ic>0);
            let depth=0;
            for(let v=0;v<mb.vc*3;v+=3)depth=Math.max(depth,(mb.p[v]-ax)*nx+(mb.p[v+2]-az)*nz);
            assert.ok(j===0 ? depth>.9 && depth<1 : depth<.1);
        }
        assert.deepEqual(signs,[0]);
    }
});

test('Hospital details fit the photographed walls, below the roof and within a bounded triangle count',()=>{
    const bRecs=[pavilion,lab].map(record);
    applyBuildingReview({key,bRecs});
    let triangles=0;
    for(const b of bRecs) {
        const {ring,sourceId}=b, h=b.roofProfile.eavesM;
        const built=[], signs=[];
        for(let k=0;k<ring.length;k++) {
            const [ax,az]=ring[k],[bx,bz]=ring[(k+1)%ring.length];
            const L=Math.hypot(bx-ax,bz-az), ux=(bx-ax)/L, uz=(bz-az)/L, s=Math.sign(signedArea(ring));
            const nx=uz*s, nz=-ux*s, y0=.18;
            const mb=new MeshBuilder(true),detail=new MeshBuilder(true);
            const emit=(building,wall={})=>emitAlexandrescu(mb,detail,building,{ax,az,bx,bz,nx,nz,L,h,y0,...wall},[205,208,203],
                (x,z,y,w,r)=>signs.push([k,(x-ax)*ux+(z-az)*uz-L/2,y,w,r]));
            assert.equal(emit({...b,levels:3}),false);
            assert.equal(emit({...b,sourceColour:true}),false);
            assert.equal(emit({...b,overlapCut:true}),false);
            assert.equal(emit(b,{h:h+.5}),false);
            if (sourceId===pavilion) assert.equal(emit({...b,roofProfile:data.buildingRoofProfiles[b.i]}),false);
            assert.equal(mb.ic+detail.ic,0);
            if (!emit(b)) continue;
            built.push(k);
            assert.ok(mb.ic>12 && detail.ic>0);
            for(const mesh of [mb,detail]) {
                triangles+=mesh.ic/3;
                for(let i=0;i<mesh.vc*3;i+=3) {
                    const x=mesh.p[i]-ax, y=mesh.p[i+1], z=mesh.p[i+2]-az;
                    const u=x*ux+z*uz, d=x*nx+z*nz;
                    const top=h+(sourceId===pavilion ? (b.h-h)*(1-Math.abs(2*u/L-1)) : 0);
                    assert.ok(u>=-.001 && u<L+.001 && d>-.07 && d<1 && y>.1 && y<top+.001,[sourceId,k,u,d,y]);
                }
            }
        }
        assert.deepEqual(built,sourceId===pavilion?[0]:[0,2,4,6,8,10]);
        assert.equal(signs.length,1);
        const [[k,offset,y,w,r]]=signs;
        assert.equal(k,sourceId===pavilion ? 0 : 2);
        assert.ok(y+r/2<h-.15);
        if (sourceId===pavilion) assert.ok(offset+w/2<-.855);
    }
    assert.ok(triangles<1300,triangles);
});
