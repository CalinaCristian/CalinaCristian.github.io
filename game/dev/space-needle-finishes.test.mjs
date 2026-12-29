import test from 'node:test';
import assert from 'node:assert/strict';
import { Color } from '../vendor/three.module.min.js';
import { bSpaceNeedle } from '../src/landmarks/seattle.js';
import { spaceNeedleModel } from '../src/spots/space-needle.js';
import { SPOT_WALLS } from '../src/spots/survey-tones.js';
import { localAssets } from './spot-test-assets.mjs';

test('Space Needle supports, SkyLine windows and Loupe sill match the same evidence in both models', t => {
    localAssets(t);
    const drive = [];
    bSpaceNeedle(new Proxy({}, {get: (_,kind) => (...args) => drive.push([kind,...args])}));
    const legs = ['w394956342','w394956343','w394956344'].map(id => SPOT_WALLS[id].colour);
    const windows = SPOT_WALLS.w394254487.colour, sill = SPOT_WALLS.w394254337.colour;
    assert.deepEqual(drive.filter(a=>a[0]==='tube').map(a=>a[3]), legs.flatMap(c=>[c,c]));
    assert.deepEqual(drive.filter(a=>a[0]==='prism' && a[2]===33.9).map(a=>a[4]), Array(4).fill(windows));
    assert.equal(drive.find(a=>a[0]==='cyl' && a[2]===152.15)[7],sill);
    for (const detail of [.5,1]) {
        const model = spaceNeedleModel({detail,cabs:false});
        const colours = (key,lo,hi) => {
            const {position:p,color:c} = model.getObjectByName('needle-structure:'+key).geometry.attributes;
            const out = new Set(), sample = new Color();
            for(let i=0;i<p.count;i++) if(p.getY(i)>=lo && p.getY(i)<=hi)
                out.add('#'+sample.fromBufferAttribute(c,i).getHexString());
            return out;
        };
        const base = colours('struct',0,6);
        for(const leg of legs) assert.ok(base.has(leg));
        assert.deepEqual([...colours('sky',33,37)],[windows]);
        assert.ok(colours('struct',152.1,152.5).has(sill));
        model.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    }
});
