// node game/dev/harness/spot-window-masks.cjs
// Compare the quick path with the real canvas scan using the current tiles.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

async function main() {
    const root = path.resolve(__dirname, '../..');
    const browser = await chromium.launch({ headless: true,
        executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });
    try {
        const page = await browser.newPage();
        // Serve only local modules. Keep the game loop out of this check.
        await page.route('**/*', async route => {
            const { origin, pathname } = new URL(route.request().url());
            if (origin !== 'http://127.0.0.1') return route.abort();
            if (pathname === '/') return route.fulfill({ contentType:'text/html', body:'<!doctype html>' });
            const file = path.resolve(root, '.' + pathname);
            if (!file.startsWith(root + path.sep) || !file.endsWith('.js')) return route.abort();
            await route.fulfill({ contentType:'text/javascript', body:await fs.readFile(file) });
        });
        await page.goto('http://127.0.0.1/');
        const rows = await page.evaluate(async () => {
            const { facadeMaterial } = await import('/src/spots/osm.js');
            const { patchWindowLights } = await import('/src/spots/facade-finish.js');
            const sample = m => {
                if (!patchWindowLights(m)) throw Error('Unexpected material ' + m.name);
                const sh = { uniforms:{}, vertexShader:'#include <common>', fragmentShader:'#include <common>' };
                m.onBeforeCompile(sh);
                return [...sh.uniforms.ffLitCell.value.toArray(), sh.uniforms.ffMaskAvg.value * 4096];
            };
            const results = [];
            for (const style of ['brick','parking','shop','bucshop','mall','industrial']) {
                const tile = facadeMaterial(style);
                const reference = tile.clone();
                reference.userData.shared = false;
                const ctx = tile.emissiveMap.image.getContext('2d');
                let reads = 0;
                const scan = ctx.getImageData.bind(ctx);
                ctx.getImageData = (...args) => { reads++; return scan(...args); };
                const quick = sample(tile), fastReads = reads;
                const measured = sample(reference);
                results.push({ style, quick, measured, fastReads, reads });
            }
            return results;
        });
        for (const { style, quick, measured, fastReads, reads } of rows) {
            assert.equal(fastReads, 0, style + ' fast path read pixels');
            assert.equal(reads, 1, style + ' reference must read the atlas once');
            assert.deepEqual(quick, measured, style + ' mask changed');
        }
        console.log('Verified ' + rows.length + ' facade lighting masks against browser pixels.');
    } finally {
        await browser.close();
    }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
