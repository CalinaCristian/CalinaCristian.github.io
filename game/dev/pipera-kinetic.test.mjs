import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { clipPassageWall } from '../src/building-passages.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { Y } from '../src/world-shared.js';
import { kineticFront } from '../src/pipera-kinetic.js';

const data = readDistrictData(new URL('../data/bucharest-pipera.bin.gz', import.meta.url));
const sourceId = 'w1289605671', i = data.buildingIds.indexOf(sourceId);
const ring = data.buildingFootprints[i], roofProfile = data.buildingRoofProfiles[i];
const passages = data.buildingPassages[i].map(p => ({...p, ceilingM:Y.road+p.clearanceM}));
const record = { sourceId, ring, roofProfile, passages, h:roofProfile.totalM, levels:data.buildings[i][6],
    minH:data.buildings[i][2]/10, flags:data.buildings[i][5], holes:data.buildingHoleFootprints[i] };
const faces = clipPassageWall(ring[0],ring[1],[{t0:0,t1:1,y0:.18,y1:record.h}],passages);
const edge = { faces,bayW:3.3,gc:4,gr:2,floorH:2.91,tile:11 };
const [[ax,az],[bx,bz]]=ring, L=Math.hypot(bx-ax,bz-az), dx=(bx-ax)/L, dz=(bz-az)/L;
const project = (x,z) => [(x-ax)*dx+(z-az)*dz,(z-az)*dx-(x-ax)*dz];
function draw(patch={}, overrides={}, onRibbon=()=>false) {
    const shell = new MeshBuilder(), detail = new MeshBuilder();
    const sign = kineticFront({...record,...patch},shell,detail,{...edge,...overrides},rgb(WALL_TONES[sourceId]),onRibbon);
    return {shell,detail,sign};
}

test('Kinetic signage and centred slit sit on the panelled west wall at the original shop', () => {
    assert.equal(WALL_TONES[sourceId],'#a1a09f');
    assert.ok(data.pois.some(p=>p[6]===i && data.strings[p[3]]==='kinetic'));
    const snapshot=structuredClone(record);
    const {shell,detail,sign}=draw();
    assert.deepEqual(record,snapshot);
    assert.ok(sign && sign.nx<-.89 && sign.nz>.44);
    const [s,t]=project(sign.x,sign.z);
    assert.ok(s>8.6 && s<8.8 && t>.05 && t<.06);
    assert.ok(sign.centreY>3.45 && sign.centreY<4);
    assert.ok(shell.ic/3>170 && shell.ic/3<300 && detail.ic/3<2500);
    let slit=0, emblem=0;
    for (const mesh of [shell,detail]) {
        for(let j=0;j<mesh.vc*3;j+=3) {
            const [s,t]=project(mesh.p[j],mesh.p[j+2]), y=mesh.p[j+1];
            assert.ok(s>=-.001 && s<L+.001 && t>=-.02 && t<1.13 && y>=0 && y<=6.001);
            if (s>3 && s<4.2 && t>.025 && t<.031 && y>1) slit++;
            if (s>4.8 && s<7.2 && t>.13 && t<.14 && y>2.6) emblem++;
            if (s>faces[0].t1*L+.001) assert.ok(y>=passages[0].ceilingM-.001);
        }
    }
    assert.ok(slit>=12 && emblem>=18);
});

test('the mapped service opening retains its full width and clearance', () => {
    assert.equal(passages[0].sourceRoadId,'w1339943929');
    assert.equal(passages[0].tags.highway,'service');
    assert.equal(passages[0].tags.tunnel,'building_passage');
    const {shell}=draw();
    assert.equal(faces.length,2);
    const crosses=(s,y)=> {
        for(let j=0;j<shell.ic;j+=3) {
            const tri=Array.from(shell.i.slice(j,j+3),i=>[project(shell.p[3*i],shell.p[3*i+2])[0],shell.p[3*i+1]]);
            const side=tri.map(([x,z],k)=> {
                const [u,v]=tri[(k+1)%3];
                return (s-x)*(v-z)-(y-z)*(u-x);
            });
            if (side.every(v=>v>0)||side.every(v=>v<0)) return true;
        }
        return false;
    };
    const cut=faces[0].t1*L, ceiling=passages[0].ceilingM;
    assert.ok(crosses(cut-.03,1.3));
    for (let s=cut+.02;s<L;s+=.17) {
        assert.equal(crosses(s,ceiling-.05),false);
        assert.ok(crosses(s,ceiling+.08));
    }
});

test('new surveys, revised footprints and changed passage cuts fall back cleanly', () => {
    for(const patch of [{sourceId:'w1289605666'}, {levels:3}, {h:7}, {flags:1}, {assembly:true}, {minH:1},
        {sourceColour:'#123456'}, {passages:[]}, {ring:ring.map(([x,z],j)=>[j===5?x+.04:x,z])},
        {roofProfile:{...roofProfile,shape:'hipped'}}]) {
        const {shell,detail,sign}=draw(patch);
        assert.equal(sign,null);
        assert.equal(shell.ic+detail.ic,0);
    }
    assert.equal(draw({}, {faces:[faces[0]]}).sign,null);
    const blocked=draw({}, {}, ()=>true);
    assert.ok(blocked.sign && blocked.detail.ic<draw().detail.ic);
});
