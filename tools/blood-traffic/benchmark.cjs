// Run in an isolated page against a local checkout. No gameplay code imports this experiment.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

async function compare(bytes) {
    const { vvPen, Grid } = await import('/game/src/traffic-shared.js');
    const { instance: { exports: e } } = await WebAssembly.instantiate(Uint8Array.from(bytes));
    e.__wasm_call_ctors?.();
    const traffic = window.game.traffic, cars = traffic.vehicles.slice();
    const grid = new Grid(traffic.grid.cell);
    grid.build(cars);
    const index = new Map(cars.map((v, i) => [v, i])), pairs = [];
    // Match the first query of overlapGuard. Do not step or roll back any vehicles during the comparison.
    for (const v of cars) {
        if (v.inactive) continue;
        grid.query(v.x, v.z, v.length / 2 + 9, o => {
            if (o !== v && !o.inactive && Math.abs(o.y - v.y) <= 2) pairs.push(index.get(v), index.get(o));
        });
    }
    if (!pairs.length) throw Error('No collision candidates');
    const ids = Uint32Array.from(pairs), n = ids.length / 2;
    const carBytes = cars.length * 48, outBytes = n * 8;
    const len = carBytes + ids.byteLength + outBytes;
    const ptr = e.blood_alloc(len, 16) >>> 0;
    if (!ptr) throw Error('Allocation failed');
    try {
        const pi = ptr + carBytes, po = pi + ids.byteLength;
        const poses = new Float64Array(e.memory.buffer, ptr, cars.length * 6);
        const refs = new Uint32Array(e.memory.buffer, pi, ids.length);
        const result = new Float64Array(e.memory.buffer, po, n);
        function pack() {
            for (let i = 0; i < cars.length; ++i) {
                const v = cars[i], j = i * 6;
                poses[j] = v.x; poses[j+1] = v.z;
                poses[j+2] = -Math.sin(v.heading); poses[j+3] = -Math.cos(v.heading);
                poses[j+4] = v.length / 2; poses[j+5] = v.width / 2;
            }
            refs.set(ids);
        }
        function currentJS() {
            for (let i = 0; i < n; ++i) result[i] = vvPen(cars[ids[2*i]], cars[ids[2*i+1]]);
        }
        function packedJS() {
            pack();
            for (let i = 0; i < n; ++i) {
                const a = refs[2*i]*6, b = refs[2*i+1]*6;
                const dx = poses[b]-poses[a], dz = poses[b+1]-poses[a+1];
                const fx = poses[a+2], fz = poses[a+3], gx = poses[b+2], gz = poses[b+3];
                let best = Infinity;
                for (let k = 0; k < 4; ++k) {
                    const ux = k === 0 ? fx : k === 1 ? -fz : k === 2 ? gx : -gz;
                    const uz = k === 0 ? fz : k === 1 ? fx : k === 2 ? gz : gx;
                    const ra = Math.abs(fx*ux + fz*uz)*poses[a+4] + Math.abs(-fz*ux + fx*uz)*poses[a+5];
                    const rb = Math.abs(gx*ux + gz*uz)*poses[b+4] + Math.abs(-gz*ux + gx*uz)*poses[b+5];
                    best = Math.min(best, ra + rb - Math.abs(dx*ux + dz*uz));
                    if (best <= 0) break;
                }
                result[i] = best;
            }
        }
        function bloodWasm() {
            pack();
            if (e.contacts(ptr, poses.length, pi, refs.length, po, n) !== 1) throw Error('Invalid batch');
        }
        const variants = [currentJS, packedJS, bloodWasm];
        // Live snapshots often have no positive contacts. Exercise both sides of the rollback
        // threshold and rotated contacts through the actual Wasm ABI before timing anything.
        const original = ids.slice(0, 2), first = cars[0], second = cars[1];
        ids[0] = 0; ids[1] = 1;
        cars[0] = { x: 0, z: 0, width: 2, length: 4, heading: 0 };
        for (const x of [0, 1.949, 1.951, 2, 4]) for (const heading of [0, Math.PI / 6, Math.PI / 2]) {
            cars[1] = { ...cars[0], x, heading };
            const depth = vvPen(cars[0], cars[1]);
            for (const run of variants) {
                result[0] = NaN;
                run();
                if (!(Math.abs(result[0] - depth) <= 1e-10)) throw Error(run.name + ' contact check failed');
            }
        }
        ids.set(original); cars[0] = first; cars[1] = second;
        currentJS();
        const expected = result.slice();
        for (const run of variants) {
            for (let j = 0; j < 120; ++j) run();
            result.fill(NaN);
            run();
            for (let i = 0; i < n; ++i) {
                if (!(Math.abs(result[i] - expected[i]) <= 1e-10) || (result[i] > 0.05) !== (expected[i] > 0.05)) {
                    throw Error(run.name + ' mismatch at pair ' + i);
                }
            }
        }
        const samples = Object.fromEntries(variants.map(fn => [fn.name, []]));
        for (let round = 0; round < 30; ++round) {
            for (const run of variants) {
                const start = performance.now();
                for (let j = 0; j < 60; ++j) run();
                samples[run.name].push((performance.now() - start) / 60);
            }
            variants.push(variants.shift());
        }
        const milliseconds = {};
        for (const [id, a] of Object.entries(samples)) {
            a.sort((x, y) => x-y);
            milliseconds[id] = { median: (a[14]+a[15])/2, p95: a[28] };
        }
        return { vehicles: cars.length, pairs: n, overlaps: expected.filter(v => v > 0.05).length, milliseconds };
    } finally {
        e.blood_free(ptr, len);
    }
}

async function main() {
    const bytes = [...fs.readFileSync(process.argv[2] || path.join(__dirname, 'contacts.wasm'))];
    const root = path.resolve(__dirname, '../..');
    const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json' };
    const server = http.createServer((req, res) => {
        const url = new URL(req.url, 'http://localhost').pathname;
        if (!/^\/(game|public)\/[\w.\/-]+$/.test(url)) return res.writeHead(404).end();
        fs.readFile(path.join(root, url), (err, b) => {
            res.writeHead(err ? 404 : 200, { 'content-type': types[path.extname(url)] || 'application/octet-stream' });
            res.end(err ? '' : b);
        });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    let browser;
    try {
        browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined, args: ['--mute-audio'] });
        const base = 'http://127.0.0.1:' + server.address().port;
        for (const district of ['grozavesti', 'romana', 'bellevue']) {
            const page = await browser.newPage();
            await page.route('**/*', r => r.request().url().startsWith(base + '/') ? r.continue() : r.fulfill({ json: { error: true } }));
            await page.goto(base + '/game/index.html?notrack');
            await page.waitForFunction(() => window.game?.explore && game.save);
            await page.selectOption('#quality', 'high');
            await page.evaluate(async id => {
                await game.save.ready;
                game.audio.setMuted(true);
                await game.startFreeRoam(id, { tod: 'h8', weather: 'clear', season: 'summer' });
                if (game.state !== 'drive') throw Error('Unable to load ' + id);
            }, district);
            await page.waitForTimeout(2500);
            const result = await page.evaluate(compare, bytes);
            console.log(JSON.stringify({ district, browser: browser.version(), ...result }));
            await page.close();
        }
    } finally {
        await browser?.close();
        server.close();
    }
}
main().catch(err => { console.error(err); process.exitCode = 1; });
