import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { emergencyRoof, emitEmergencyWall } from '../src/floreasca-hospital.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { validRoofProfile } from '../src/building-roofs.js';

const area = ring => ring.reduce((sum, [x,z], i) => {
    const [u,v] = ring[(i+1) % ring.length];
    return sum + x*v-z*u;
}, 0) / 2;

for (const key of ['bucharest-floreasca','bucharest-romana']) {
    const data = readDistrictData(new URL('../data/'+key+'.bin.gz', import.meta.url));
    function record(sourceId) {
        const i = data.buildingIds.indexOf(sourceId), b = data.buildings[i];
        return { sourceId, i, ring: data.buildingFootprints[i], holes: data.buildingHoleFootprints[i] || [],
            roofProfile: data.buildingRoofProfiles[i], h: data.buildingDimensions?.[i]?.[0] ?? b[1] / 10,
            roof: data.roofs[b[3]], flags: b[5], levels: b[6], style: data.styles[b[0]],
            heightSourceCode: data.buildingInfo[i * 5 + 4] };
    }
    test(key+' preserves the OSM ambulance bay and ward beside the five-level wings', () => {
        for (const [id, h, levels, shape] of [['w236119091',10,2,'hipped'], ['w28246374',35,8,'flat'],
            ['w472154309',18.5,5,'hipped'], ['w472154336',18.5,5,'gabled'], ['w236118733',18.4,5,'round']]) {
            const b=record(id);
            applyBuildingReview({ key, bRecs:[b] });
            assert.deepEqual([b.h,b.levels,b.roofProfile.shape], [h,levels,shape]);
            assert.equal(b.ring, data.buildingFootprints[b.i]);
            assert.ok(validRoofProfile(b.roofProfile, h));
            if (levels!==5) assert.deepEqual(b, record(id));
            for (const tag of ['height','roof:height','roof:shape','building:levels']) {
                const locked=record(id);
                applyBuildingReview({ key, bRecs:[locked], buildingSourceTags:{ [id]:{ [tag]:'3' } } });
                assert.deepEqual(locked, record(id));
                assert.equal(emergencyRoof(locked), null);
            }
        }
        assert.equal(WALL_TONES.w236118733,'#d9d9d6');
        assert.equal(WALL_TONES.w472154309,'#cccfc9');
        assert.equal(WALL_TONES.w472154336,undefined);
    });
    test(key+' closes the hospital barrel across the original ring and keeps roof contact aligned', () => {
        const b=record('w236118733');
        applyBuildingReview({ key, bRecs:[b] });
        const m=emergencyRoof(b);
        const total=m.faces.reduce((sum,face)=>sum+Math.abs(area(face.map(([x,y,z])=>[x,z]))),0);
        assert.ok(Math.abs(total-Math.abs(area(b.ring)))<.001);
        assert.equal(m.colours.length,m.faces.length);
        assert.equal(m.wallNormals.length,m.walls.length);
        assert.ok(m.walls.length>=24);
        for (const face of m.faces) {
            const centre = i => face.reduce((s, v) => s+v[i],0) / 3;
            assert.ok(Math.abs(m.heightAt(centre(0), centre(2))-centre(1)) < .0001);
        }
        const [x,z]=b.ring[3], [u,v]=b.ring[4];
        assert.ok(Math.abs(m.heightAt(x+2,z-1)-14.8)<.001);
        assert.ok(m.heightAt((x+u)/2,(z+v)/2-1)>18.39);
        assert.equal(emergencyRoof({...b, holes:[b.ring]}), null);
        assert.equal(emergencyRoof({...b, ring:b.ring.slice().reverse()}), null);
        assert.equal(emergencyRoof({...b, sourceRoofColour:'#333333'}).colours, undefined);
    });
    test(key+' dresses only the south and west frontage of Corp E and the low bay', () => {
        for (const [id, wanted] of [['w236118733',[2,3]], ['w236119091',[4,5,6]]]) {
            const b=record(id);
            applyBuildingReview({key,bRecs:[b]});
            const wall=new MeshBuilder(true), detail=new MeshBuilder(), drawn=[];
            const col=rgb(WALL_TONES[id]), sign=Math.sign(area(b.ring));
            for (const [i,[ax,az]] of b.ring.entries()) {
                const [bx,bz]=b.ring[(i+1)%b.ring.length], L=Math.hypot(bx-ax,bz-az);
                const side={ax,az,bx,bz,L,nx:sign*(bz-az)/L,nz:sign*(ax-bx)/L,y0:.18,h:b.roofProfile.eavesM};
                if (emitEmergencyWall(wall,detail,b,side,col)) drawn.push(i);
                assert.equal(emitEmergencyWall(wall,detail,{...b,sourceColour:'#eeeedd'},side,col),false);
                assert.equal(emitEmergencyWall(wall,detail,{...b,assembly:true},side,col),false);
            }
            assert.deepEqual(drawn,wanted);
            assert.ok(wall.ic>0 && detail.ic>0 && (wall.ic+detail.ic)/3<1000);
            for (const m of [wall,detail]) for (let i=0; i<m.vc; i++) {
                const y=m.p[3*i+1];
                assert.ok(y>=.179 && y<=b.h+.001);
            }
        }
    });
}
