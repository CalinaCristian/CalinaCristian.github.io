# Blood traffic and crowd experiments

The game still runs as static ES modules. Two small experiments isolate different costs.

- Open `/game/?blood=1` to use the compiled crowd visibility pass for groups of 32 or more people.
  The default URL stays on JavaScript. After loading a driving district, inspect
  `game.traffic.peds.crowd.cullBackend` in the development console. It returns `blood` or `js`.
  The module is compiled once. Each eligible group writes poses directly into its own Wasm memory.
  Blood tests distance and frustum planes and returns two ordered lists for the near and far meshes.
  Loading and execution failures fall back to JS. Three.js, simulation, controls and UI remain in JavaScript.
- The offline benchmark replays vehicle contacts from the game in a local browser.
  No vehicle collision decisions depend on the benchmark.

## Run locally

Install the project’s Playwright dependency and Chromium, [Blood](https://blood-lang.org/), Clang and wasm-ld.
Tested with the Blood 0.0.25 Windows compiler and WASI SDK 35. Set `BLOOD_CC` and
`BLOOD_WASM_LD` to the appropriate executables if the compiler cannot locate them.
From this directory run

```sh
blood test --engine vm
blood check
blood lint
blood build probe --target wasm32-unknown-unknown --emit cdylib -o ../../game/assets/crowd.wasm
node --test ../../game/dev/crowd-cull.test.mjs
node benchmark.cjs ../../game/assets/crowd.wasm
```

The optional `BROWSER_CHANNEL=chrome` environment setting uses an installed Chrome.
The static game includes `game/assets/crowd.wasm`. Rebuild that file after changing `lib.blood`.
The runner binds to loopback on a free port, mutes audio,
blocks non-local page requests, disables tracking and uses fresh browser contexts.

## Contact benchmark scope

The page loads Grozăvești, Romană and Bellevue at 08:00, samples live poses and queries
the vehicle grid for candidate pairs. Before timing, it checks 15 controlled contacts
and verifies every live result within 1e-10 metres of `vvPen`, including agreement at the
5 cm threshold. Dense snapshots often contain no positive overlaps.

Three variants run in rotating order for 30 rounds of 60 replays after warm-up.
The runner prints median and p95 milliseconds per batch. Both packed variants include
packing car poses and copying candidate indices into the same preallocated Wasm memory.
The packed JavaScript control separates the effect of caching directions from changing languages.

The measurement excludes broad-phase search, rendering, module startup and sequential rollback.
The actual overlap guard can move vehicles between comparisons. Replacing its decisions with a
single stale snapshot could change collisions. Any production change would need to reproduce
the update order, pass replay tests and improve frame times on target hardware.
See Blood's [WebAssembly guide](https://github.com/anomalyco/blood/blob/dev/docs/guide/ffi.md#webassembly).
