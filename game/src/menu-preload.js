// Speculation is limited to the title screen, before any playable world
// exists. A choice on the map or menu always wins over the idle suggestion.
import { CITIES } from './cities.js';
import { sharedBuildPool } from './build-pool.js';
import { primeHandSkin } from './hand-skin.js';

export function canPreloadPlace(game, device = globalThis.navigator) {
    const link = device?.connection;
    return game.state === 'menu' && !game.started && !game.world && !game.leaving && !game._transit && !game._spotBusy &&
        !game.lean && !game.touch && !game.freshPageTravel && !(device?.deviceMemory <= 4) &&
        !(device?.hardwareConcurrency <= 2) && !link?.saveData && !/^(slow-)?2g$/.test(link?.effectiveType);
}

function knownDistrict(city, id) {
    return typeof id === 'string' && Object.hasOwn(CITIES[city]?.districts || {}, id);
}

function district(chapter) {
    const id = chapter?.freeRoam?.district || chapter?.district, city = chapter?.city;
    return knownDistrict(city, id) ? { kind: 'district', id, city } : null;
}

export function bindMenuPreload(game, menu, save, { preloadDistrict, cancelDistrictPreload }) {
    // Useful for every destination, even a direct start before the idle
    // district suggestion. Leave the other workers free for the chosen pack.
    if (canPreloadPlace(game) && !globalThis.document?.hidden) primeHandSkin(sharedBuildPool());
    let intent = 0, timer = null, target = null;
    const stopTimer = () => { clearTimeout(timer); timer = null; target = null; };

    async function request(place, source = null) {
        stopTimer();
        if (!place || !canPreloadPlace(game)) return false;
        target = source;
        const token = ++intent, { kind, id } = place;
        let city = place.city;
        try {
            let ready;
            if (kind === 'spot') {
                const mod = game.spotsMod || await game.loadSpotsModule?.();
                if (token !== intent || !canPreloadPlace(game)) return false;
                const spot = mod?.SPOTS?.find(s => s.id === id);
                if (!spot || (city && city !== spot.city) || !mod.preloadSpot) return false;
                city = spot.city;
                cancelDistrictPreload();
                // The large shared Seattle surround is worth fetching on an
                // explicit map selection, never just on hover or keyboard focus.
                ready = mod.preloadSpot(id, { selected: !source });
            } else if (kind === 'district' && knownDistrict(city, id)) {
                game.spotsMod?.cancelSpotPreload?.();
                ready = preloadDistrict(CITIES[city], id);
            } else return false;
            // The renderer owns its warm-up schedule. A failed or unavailable
            // graphics warm-up cannot invalidate the worker's CPU preparation.
            try {
                game.r3d?.primeArrival?.({ kind, id, city }, game.travelConditions?.().tod, false, kind === 'spot' && !source)?.catch?.(() => {});
            } catch { /* normal first frame will handle it */ }
            return (await ready) !== false;
        } catch { return false; } // Navigation always has a cold path.
    }

    function suggest() {
        if (intent || !canPreloadPlace(game)) return;
        const go = () => {
            if (intent || timer != null || !canPreloadPlace(game) || globalThis.document?.hidden) return;
            const next = game.chapters?.find(ch => !game.progress?.done?.has(ch.id)) || game.chapters?.[0];
            request(district(save.session) || district(next));
        };
        if (globalThis.requestIdleCallback) requestIdleCallback(go, { timeout: 1500 });
        else setTimeout(go, 500);
    }

    const button = e => e.target.closest?.('#start,#continue,[data-chapter],[data-spot]');
    function choose(e) {
        const b = button(e), pressed = e.type === 'pointerdown';
        if (!b || b.disabled || b.hidden || !canPreloadPlace(game)) return;
        if (pressed && e.button !== 0) return;
        if (b === target && (!pressed || timer == null)) return;
        const place = b.id === 'continue' ? district(save.session)
            : b.dataset.spot ? { kind: 'spot', id: b.dataset.spot }
            : district(game.chapters?.[b.id === 'start' ? 0 : +b.dataset.chapter]);
        if (!place) return;
        stopTimer();
        target = b;
        // A press can shorten the dwell. The focus event it generates and
        // crossings between children of the same button do not restart it.
        if (pressed) request(place, b);
        else timer = setTimeout(() => request(place, b), 150);
    }
    function release(e) {
        if (target && button(e) === target && !target.contains(e.relatedTarget)) stopTimer();
    }
    // The chapter/spot buttons are replaced when progress changes.
    for (const type of ['pointerover','focusin','pointerdown']) menu.addEventListener(type, choose);
    for (const type of ['pointerout','focusout']) menu.addEventListener(type, release);
    return { request, suggest };
}
