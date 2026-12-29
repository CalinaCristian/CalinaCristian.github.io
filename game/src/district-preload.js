// One speculative district per page. Only the worker touches the pack until
// the browser has spare time. A click claims whatever stage is ready, including
// an in-flight decode, without waiting for the next idle callback.
import { sharedBuildPool } from './build-pool.js';
import { districtFile, restoreDistrictRings } from './district-pack.js';
import { VEHICLE_KINDS, vehicleSize } from './vehicles.js';
import { buildRoadGraphAids } from './world-road-graph.js';

export const districtURL = (city, id) => new URL(`../data/${districtFile(city.id, id)}`, import.meta.url).href;
let current = null;

export function cancelDistrictPreload() {
    const job = current;
    if (!job) return;
    current = null;
    if (job.idle != null) globalThis.cancelIdleCallback?.(job.idle);
    job.controller.abort();
}

// A district is a single object. Keep the original field order, JSON.parse
// numbers and arrays, and reconstruct the compact rings only after all fields
// are present. Release the text for each completed section immediately.
function parsePart(job) {
    const section = JSON.parse(job.parts[job.index]);
    Object.defineProperties(job.data, Object.getOwnPropertyDescriptors(section));
    job.parts[job.index++] = null;
    if (job.index === job.parts.length) {
        restoreDistrictRings(job.data);
        job.parts = null;
    }
}

function schedule(job) {
    if (current !== job || job.idle != null || !globalThis.requestIdleCallback) return;
    job.idle = requestIdleCallback(deadline => {
        if (current !== job) return;
        job.idle = null;
        const until = performance.now() + 7;
        try {
            while (deadline.timeRemaining() >= 4 && performance.now() < until) {
                if (job.parts) parsePart(job);
                else if (job.data && !job.graph) job.graph = job.buildGraph(job.data);
                else if (job.graph && !job.aids) job.aids = buildRoadGraphAids({ ...job.graph, data: job.data, distCfg: job.distCfg });
                else if (job.vehicle < VEHICLE_KINDS.length) vehicleSize(VEHICLE_KINDS[job.vehicle++], job.city);
                else return; // The worker will reschedule when its pack arrives.
            }
            schedule(job);
        } catch {
            // Never offer a partially mutated graph. Cold builds remain usable.
            cancelDistrictPreload();
        }
    });
}

export function prepareDistrict(city, id, buildGraph) {
    const distCfg = city?.districts?.[id];
    if (!distCfg) { cancelDistrictPreload(); return Promise.resolve(false); }
    const url = districtURL(city, id);
    if (current?.url === url && current.distCfg === distCfg) return current.ready;
    cancelDistrictPreload();
    const pool = sharedBuildPool();
    if (!pool || typeof AbortController === 'undefined') return Promise.resolve(false);
    const job = current = { url, distCfg, city: city.id, buildGraph, controller: new AbortController(), index: 0, vehicle: 0 };
    job.ready = pool.packParts(url, job.controller.signal).then(parts => {
        if (job.controller.signal.aborted) return false;
        job.parts = parts;
        job.data = {};
        schedule(job);
        return true;
    }).catch(() => {
        if (current === job) cancelDistrictPreload();
        return false;
    });
    schedule(job);
    return job.ready;
}

export function claimDistrict(url, distCfg) {
    const job = current;
    if (!job) return null;
    if (job.url !== url || job.distCfg !== distCfg) { cancelDistrictPreload(); return null; }
    current = null; // Mutable nodes, tapers and vehicle admission belong to exactly one build.
    if (job.idle != null) globalThis.cancelIdleCallback?.(job.idle);
    return job;
}

export async function finishDistrictPack(job) {
    if (!await job.ready) return null;
    while (job.parts) parsePart(job);
    return job.data;
}
