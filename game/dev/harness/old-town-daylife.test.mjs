// Old Town karaoke (kept in the scene, not offered): opening hours across midnight, the tune, and its retired registry entry.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ACHIEVEMENTS } from '../../src/data.js';
import { activityAvailable } from '../../src/spot-availability.js';

const source = fs.readFileSync(new URL('../../src/spots/scenes/old-town-daylife.js', import.meta.url), 'utf8');
// the pure helpers, lifted from the module (the module itself needs a browser: three.js scene, DOM panels)
const pick = (name) => { const m = new RegExp(`export (const ${name} = .*|function ${name}\\(.*)`).exec(source); assert(m, name); return m[1]; };
const lifted = ['DAYLIFE_HOURS', 'openAt', 'KARAOKE_BEAT', 'KARAOKE_TUNE', 'karaokeNote'].map(pick).join('\n');
const { DAYLIFE_HOURS, openAt, KARAOKE_BEAT, KARAOKE_TUNE, karaokeNote } = await import('data:text/javascript;base64,' + Buffer.from(`${lifted}\nexport { DAYLIFE_HOURS, openAt, KARAOKE_BEAT, KARAOKE_TUNE, karaokeNote };`).toString('base64'));

// hours: a range that runs past midnight
assert(openAt(21, DAYLIFE_HOURS.karaoke) && openAt(0, DAYLIFE_HOURS.karaoke) && openAt(2, DAYLIFE_HOURS.karaoke) && !openAt(3, DAYLIFE_HOURS.karaoke) && !openAt(20, DAYLIFE_HOURS.karaoke) && !openAt(13, DAYLIFE_HOURS.karaoke));
assert.deepEqual(Object.keys(DAYLIFE_HOURS), ['karaoke']);

// the tune: eight bars of four, every note inside the lane, breaths between phrases
const beats = KARAOKE_TUNE.reduce((n, [, b]) => n + b, 0);
assert.equal(beats, 32); assert(KARAOKE_BEAT > .5 && KARAOKE_BEAT < .8);
assert(KARAOKE_TUNE.every(([n]) => n === null || (n >= -2 && n <= 14)));
assert.equal(karaokeNote(-1), undefined); assert.equal(karaokeNote(0), 0); assert.equal(karaokeNote(7.5), null); assert.equal(karaokeNote(20.5), 12); assert.equal(karaokeNote(32), undefined);

// karaoke stays in the scene but is not offered: not listed for the spot, and its achievement does not count
const emitted = [...source.matchAll(/bucActivity\(s2?, SPOT, '([a-z-]+)'/g)].map((m) => m[1]);
assert.deepEqual([...new Set(emitted)], ['mojo-karaoke']);
assert(/offer: false/.test(source), 'the karaoke stage is not an offered activity');
const registry = fs.readFileSync(new URL('../../src/spots/index.js', import.meta.url), 'utf8');
assert(!registry.includes("'mojo-karaoke'") && !registry.includes("'lipscani-photo-walk'") && !source.includes("'lipscani-photo-walk'"));
for (const id of ['mojo-karaoke', 'lipscani-photo-walk']) assert(!activityAvailable(ACHIEVEMENTS.find((x) => x.activity === `old-town-lipscani:${id}`)), id);
console.log('Old Town karaoke: hours across midnight, the 32-beat tune, kept in the scene and not offered or counted.');
