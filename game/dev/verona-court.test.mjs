import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { MeshBuilder,rgb } from '../src/geobuild.js';
import { veronaCourt,veronaPaving,veronaWall,veronaRoof,veronaTrees } from '../src/verona-court.js';

const key='bucharest-romana';
const data=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
function gameRecord(sourceId,tags={}) {
    const i=data.buildingIds.indexOf(sourceId), r=data.buildings[i], roofProfile=data.buildingRoofProfiles[i];
    const b={i,sourceId,ring:data.buildingFootprints[i],h:roofProfile.totalM,roofProfile,flags:r[5],
        type:data.strings[data.buildingInfo[i*5]]||'',levels:r[6],heightSourceCode:data.buildingInfo[i*5+4],style:data.styles[r[0]]};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:tags}});
    return b;
}

import { pointInPolygon } from '../src/util.js';
const ids=['w162494226','w162494263','w162494320'];
const records=()=>ids.map(id=>gameRecord(id));
const open=()=>false;
const plan=(buildings=records(),d=data,t=WALL_TONES,road=open)=>veronaCourt(buildings,d,t,road);

test('Verona court needs the three current envelopes, occupants, road clearance and tags',()=>{
    const b=records();
    assert.ok(!plan(b.slice(0,-1)));
    assert.ok(!plan(b,data,{}));
    for(const o of b){
        for(const change of [{sourceColour:'#fff'},{sourceRoofColour:'#fcf'},{sourceSurface:{}},{material:'brick'},
            {minH:1},{h:o.h+.01},{levels:4},{heightSourceCode:1},{ring:o.ring.slice().reverse()},{skip:true},
            {assembly:true},{holes:[o.ring]},{passages:[{}]},{overlapCut:true},{name:'new'},{poiSign:0},{reviewedHeight:1}]){
            assert.ok(!plan(b.map(p=>p===o?{...p,...change}:p)));
        }
        for(const k of ['building:levels','roof:shape','building:colour','roof:colour','height'])
            assert.ok(!plan(b,{...data,buildingSourceTags:{[o.sourceId]:{[k]:'new'}}}));
        assert.ok(!plan(b,{...data,pois:[[0,0,0,0,0,0,o.i]]}));
    }
    assert.ok(!plan([...b,{sourceId:'new',ring:[[710,601],[712,601],[712,603],[710,603]]}]));
    assert.ok(!plan(b,data,WALL_TONES,ring=>pointInPolygon(710,601,ring)));
    assert.deepEqual(b,records());
});

test('collision and roof use the pavilion quarter, preserving the full source polygon and house',()=>{
    const b=records(),old=structuredClone(b),site=plan(b);
    assert.deepEqual(site.members,new Set(b));
    const {pavilion:p,wing:w}=site;
    assert.deepEqual(b[2],old[2]);
    assert.equal(p.h,3.84);
    assert.equal(w.h,6.26);
    assert.equal(p.levels,1);
    assert.equal(w.levels,2);
    assert.equal(p.veronaSource.roofProfile.shape,'gabled');
    assert.equal(p.veronaSource.levels,2);
    assert.deepEqual(p.veronaSource.ring,old[0].ring);
    assert.ok(pointInPolygon(710,603,p.veronaSource.ring));
    assert.ok(!pointInPolygon(710,603,p.ring));
    assert.ok(pointInPolygon(714,576,p.ring));
    assert.ok(p.z1<582 && p.z1>581 && p.area>133 && p.area<137);
    for(const o of [p,w]){
        const m=new MeshBuilder(),roof=veronaRoof(m,o,WALL_TONES[o.sourceId],rgb('#d0b6aa'));
        assert.equal(roof.heightAt(...o.ring[0]),o.h);
        assert.ok(roof.faces.length===2);
        for(let k=0;k<4;k++){
            const side=new MeshBuilder(),tone=WALL_TONES[o.sourceId];
            assert.equal(veronaWall(side,o,k,tone,rgb('#d0b6aa')),true);
            const [r,g,b]=rgb(tone);
            let matches=0;
            for(let i=0;i<side.vc*3;i+=3)if(side.c[i]===r && side.c[i+1]===g && side.c[i+2]===b)matches++;
            assert.equal(matches>0,k===2 || o===p&&k===3);
        }
    }
    assert.deepEqual(old,records());
});

test('the villa has two bespoke elevations, no duplicate apertures and bounded solid geometry',()=>{
    const b=records(),site=plan(b),m=new MeshBuilder();
    const h=b[2],tone=WALL_TONES[h.sourceId];
    assert.equal(veronaRoof(m,h,tone),null);
    for(let k=0;k<h.ring.length;k++)assert.equal(veronaWall(m,h,k,tone),k===1||k===2);
    for(const o of [site.pavilion,site.wing])veronaRoof(m,o,WALL_TONES[o.sourceId],rgb('#d0b6aa'));
    veronaPaving(m,site,[]);
    for(let i=0;i<m.vc*3;i+=3){
        const p=m.p.subarray(i,i+3);
        assert.ok(p.every(Number.isFinite));
        assert.ok(p[1]>=0 && p[1]<=6.41);
        assert.ok(Math.abs(Math.hypot(...m.n.subarray(i,i+3))-1)<.001);
    }
    assert.ok(m.ic/3>0 && m.ic/3<5800,m.ic/3+' site triangles');
});

test('the railing and east wall avoid the gateway, and deciduous crowns stay on the photographed lawn',()=>{
    const site=plan(),m=new MeshBuilder(),props=[];
    assert.equal(veronaPaving(m,site,props),m.ic/3);
    assert.deepEqual(props.map(p=>p.kind),['verona-boundary','verona-railing','verona-pillar','verona-pillar']);
    const [a,b]=[site.a,site.b],angle=Math.atan2(a[1]-b[1],b[0]-a[0]);
    function local(x,z){
        return [(x-a[0])*Math.cos(angle)-(z-a[1])*Math.sin(angle),(x-a[0])*Math.sin(angle)+(z-a[1])*Math.cos(angle)];
    }
    for(const o of props){
        const [x,z]=local(o.x,o.z);
        assert.equal(o.angle,angle);
        assert.ok(x+o.hw<=-5 || x-o.hw>=-.5);
        assert.ok(z+o.hd<53 && z-o.hd>12);
    }
    const trees=[];
    veronaTrees((x,z,s,kind,con,dec,opt)=>{
        const [u,v]=local(x,z);
        assert.ok(u>1.3 && u<4.2 && v>19.4 && v<40.9);
        assert.equal(kind,'garden');
        assert.ok(!con && dec && opt.veronaLawn);
        assert.ok(trees.every(t=>Math.hypot(t.x-x,t.z-z)>3.5));
        assert.ok(!pointInPolygon(x,z,site.pavilion.ring));
        assert.ok(pointInPolygon(x,z,site.pavilion.veronaSource.ring));
        trees.push({x,z});
    });
    assert.equal(trees.length,5);
});
