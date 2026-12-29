import * as THREE from '../../vendor/three.module.min.js';
import {decodeSourceContext,sourceTerrainField,unknownContextVerticalParts} from './source-context-data.js';
import {decodeContextContainer,validateContextBatches} from './context-array-codec.js';
import {sourceRecord,sourcePlanSignature,sourceHeroMembers} from './source-buildings.js';
import {facadeMaterial,buildingStyle,polyCollider,onGround} from './osm.js';
import {mat} from './kit.js';
import {simpleFootprint} from '../building-parts.js';
import {paintSourceContext,buildSourceContextGround} from './source-context-surface.js';
import {prepareContextWater,addSourceContextWater,addSourceContextTrees} from './source-context-landscape.js';
import {batchSourceContext} from './frame-budget.js';
import {contextWallBatches} from './context-wall-review.js';
import {assetBytes,prepareReader,sha} from './context-bytes.js';
const CACHE_POLICY='native-source-context-v1';
const SOURCE='seattle-context.json.gz', RENDER='seattle-context-render.bin.gz';
let packetPromise, primed;
async function download(name,signal){
    const response=await fetch(new URL(`../../data/spots/${name}`,import.meta.url),signal?{signal,priority:'low'}:undefined);
    if(!response.ok)throw Error(`Source context HTTP${response.status}`);
    return response.blob();
}
// Explicit map selection only. Let the browser decompress and hash the small
// source in advance, but keep the 24 MB render download as a Blob. Expanding
// that to 105 MB, parsing either file and validating geometry wait for entry.
function discardPrime(event){
    if(primed?.signal===event.target)primed=null;
}
export function primeSourceContext(signal){
    if(signal.aborted||packetPromise)return;
    if(primed)return primed.ready;
    const source=download(SOURCE,signal).then(assetBytes).catch(()=>null);
    const render=download(RENDER,signal).catch(()=>null);
    const ready=Promise.all([source,render]).then(([a,b])=>!!(a&&b));
    primed={signal,source,render,ready,read:prepareReader(signal)};
    signal.addEventListener('abort',discardPrime,{once:true});
    return ready;
}
// The smaller source file usually arrives first. Reconstruct its profiles
// while the renderer cache is still downloading, then compare both signatures.
async function sourcePacket(pending){
    const {bytes,digest}=(pending&&await pending)||await download(SOURCE).then(assetBytes);
    const source=JSON.parse(new TextDecoder().decode(bytes));
    const data=decodeSourceContext(source,source.frame),field=sourceTerrainField(source.terrain,source.frame.origin,source.frame.projection);
    const ground={heightAt:(x,z)=>{const y=field.heightAt(x,z);if(y==null)throw Error('Source context terrain unknown');return y;}};
    const unknownIds=new Set(unknownContextVerticalParts(data).map(b=>b.id));
    const records=data.buildings.map((r,i)=>unknownIds.has(r.id)?null:sourceRecord(r,i,ground,{house:buildingStyle(r,true)==='house'})).filter(Boolean);
    const signature=await sha(new TextEncoder().encode(sourcePlanSignature(records)));
    return {source,data,field,digest,unknownIds,signature};
}
async function renderPacket(pending,read=assetBytes){
    const blob=(pending&&await pending)||await download(RENDER);
    const {bytes,digest}=await read(blob),cache=decodeContextContainer(bytes);
    if(cache.schemaVersion!==1||cache.renderPolicy!==CACHE_POLICY)throw Error('Source context cache/input mismatch');
    await Promise.all(Object.entries(cache.sourceConsumerHashes).map(async([path,expected])=>{
        if(!/^game\/src\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.js$/.test(path))throw Error('Invalid context consumer path');
        const response=await fetch(new URL(path,new URL('../../../',import.meta.url)));if(!response.ok||await sha(await response.arrayBuffer())!==expected)throw Error('Source context native geometry consumer changed: '+path);
    }));
    return {cache,digest,bytes};
}
export function preloadSourceContext(){
    if(!packetPromise)packetPromise=(async()=>{
        const warm=primed;
        primed=null;
        warm?.signal.removeEventListener('abort',discardPrime);
        // Queue the warm Blob first so its worker gets started before a ready
        // source resumes and spends the next task rebuilding the profiles.
        // A quick start can bypass the map prefetch altogether. Begin both
        // downloads immediately, but let the worker expand the render Blob
        // while the page reconstructs the source profiles. A rejected
        // download must not strand an idle worker.
        const early=warm && renderPacket(warm.render,warm.read);
        const profiles=sourcePacket(warm?.source);
        const cold=warm ? null : new AbortController();
        const render=early || renderPacket(null,prepareReader(cold.signal)).finally(()=>cold.abort());
        const [a,b]=await Promise.all([profiles,render]),{source,data,field,unknownIds,signature}=a,{cache}=b;
        if(cache.sourceDataSHA256!==a.digest)throw Error('Source context cache/input mismatch');
        const sourceIds=new Set(data.buildings.map(b=>b.id));
        validateContextBatches(cache.batches,sourceIds);
        if(JSON.stringify([...unknownIds].sort())!==JSON.stringify([...cache.unresolvedVerticalSourceIds].sort()))throw Error('Source context vertical scope mismatch');
        if(signature!==cache.profileSignatureSHA256)throw Error('Source context profile/terrain cache mismatch');
        const batches=contextWallBatches(cache.batches,data.buildings,b.bytes);delete cache.batches;
        return{source,cache,data,field,batches,sourceIds,sourceSHA256:a.digest,renderSHA256:b.digest};
    })().catch(e=>{packetPromise=null;throw e;});
    return packetPromise;
}
export async function prepareSourceContext(ctx,{heroSourceIds=[],replaceNativeSourceIds=[]}={}){
    const p=await preloadSourceContext(),f=p.source.frame,sameFrame=f.origin.lat===ctx.data.origin.lat&&f.origin.lon===ctx.data.origin.lon&&f.origin.elev===ctx.data.origin.elev&&f.projection.mLat===ctx.data.projection.mLat&&f.projection.mLon===ctx.data.projection.mLon;
    const field=sameFrame?p.field:sourceTerrainField(p.source.terrain,ctx.data.origin,ctx.data.projection);
    ctx.ground.sourceTerrain={heightAt:field.heightAt,sourceSHA256:p.source.terrain.sourceSHA256,basis:field.basis,transitionM:ctx.data.terrain.d};
    const nativeIds=new Set(ctx.data.buildings.map(b=>b.id));
    const nativeSourceCorrections=[];
    for(const id of replaceNativeSourceIds){const old=ctx.data.buildings.find(b=>b.id===id),components=p.source.buildings.filter(b=>b.sourceId===id);
        if(!old||components.length<2||simpleFootprint(old.poly))throw Error('Native source component correction no longer matches its evidence: '+id);
        ctx.skipBuildings.add(id);nativeIds.delete(id);nativeSourceCorrections.push({sourceId:id,oldRecordRetained:true,reason:'Separate source outer rings were concatenated into one invalid native polygon',componentIds:components.map(b=>b.id)});
    }
    const unresolvedVertical=unknownContextVerticalParts(p.data).map(b=>({id:b.id,rawTags:b.rawTags,reason:'elevated-source-part-minimum-unknown',nativeSceneRetained:nativeIds.has(b.id)}));
    const modelOmitIds=new Set([...nativeIds,...unresolvedVertical.map(b=>b.id)]);
    const heroReplacementSourceIds=heroSourceIds.length?[...sourceHeroMembers(p.data.buildings,new Set(heroSourceIds))]:[],visualOmitIds=new Set([...modelOmitIds,...heroReplacementSourceIds]);
    ctx.extras.sourceContext={packet:p,nativeIds,modelOmitIds,visualOmitIds,heroReplacementSourceIds,nativeSourceCorrections,unresolvedVertical,sourceDataSHA256:p.sourceSHA256,renderSHA256:p.renderSHA256,
        sourceRecords:p.data.buildings.length,unknownDimensionEstimates:p.cache.sourceGeometry.typeHeightEstimates,
        literalHeights:p.cache.sourceGeometry.literalHeights,sourceLevelEstimates:p.cache.sourceGeometry.levelHeightEstimates,
        unresolvedSourceClosure:p.source.unresolvedSourceClosure,renderedSourceIds:[],reusedNativeSourceIds:[...nativeIds].filter(id=>p.sourceIds.has(id)),
        scope:'Literal bounded OSM context and USGS terrain; unknown dimensions/materials remain estimates. Not a source survey or photographic-parity certificate.'};
    const state=ctx.extras.sourceContext;state.localData=sameFrame?p.data:decodeSourceContext(p.source,ctx.data);
    state.unmodeledWayGrades=state.localData.ways.filter(w=>!onGround(w)).map(w=>({id:w.id,layer:w.layer,level:w.level,bridge:w.bridge,tunnel:w.tunnel,reason:'Elevated/underground source path has no modeled context grade; layer is not metres'}));
    state.unmodeledDeckAreas=state.localData.areas.filter(a=>['pier','bridge','quay'].includes(a.rawTags.man_made)).map(a=>({id:a.id,reason:'Literal source footprint retained; structural deck height/volume is not modeled by terrain painting'}));
    state.water=prepareContextWater(ctx,state.localData,{x0:-4000,z0:-3600,x1:4000,z1:3600});
    ctx.ground.sourceTerrain.waterAt=state.water.waterAt;
    paintSourceContext(ctx,state.localData);
    return state;
}
export function addSourceContext(ctx){
    buildSourceContextGround(ctx);ctx.extras.sourceContext.cityBatch=addSourceContextBuildings(ctx);addSourceContextWater(ctx);addSourceContextTrees(ctx,ctx.extras.sourceContext.localData);
    return ctx.extras.sourceContext;
}
/** Whole-source chunks: only native scene duplicates are reused. Every other
 * original triangle remains available; actual indexed bounds drive frustum culling. */
export function addSourceContextBuildings(ctx){
    const state=ctx.extras.sourceContext;if(!state)throw Error('Source context not prepared');
    const p=state.packet,group=new THREE.Group();group.name='literal-source-city-context';group.userData.noFloor=true; // Source solids/roofs are not crowd step platforms.
    const origin=ctx.ll(p.source.frame.origin.lat,p.source.frame.origin.lon),sx=ctx.data.projection.mLon/p.source.frame.projection.mLon,sz=ctx.data.projection.mLat/p.source.frame.projection.mLat,dy=p.source.frame.origin.elev-ctx.data.origin.elev;
    group.scale.set(sx,1,sz);group.position.set(origin.x,dy,origin.z);ctx.add(group);state.group=group;
    // Both scenes share the source frame. Only the placement of the whole
    // group changes. Cache footprint centres separately from the source data.
    if(!p.sourceBounds){
        const centres=new Map();
        for(const b of p.data.buildings){
            let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
            for(const [x,z] of b.poly){if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z;}
            centres.set(b.id,{x:(x0+x1)/2,z:(z0+z1)/2});
        }
        p.sourceBounds=centres;
    }
    const materialFor=key=>{
        const material=key.startsWith('f-')?facadeMaterial(key.slice(2)):mat(key);
        material.side=THREE.DoubleSide;
        return material;
    };
    const cityBatch=batchSourceContext(ctx,{centre:p.sourceBounds,materialFor});
    if(!cityBatch)addCoarseChunks(state,materialFor);
    let colliders=0;
    for(const c of p.cache.colliders){const sources=c.sources.filter(id=>!state.modelOmitIds.has(id));if(!sources.length)continue;
        const convert=ring=>ring.map(([x,z])=>[origin.x+x*sx,origin.z+z*sz]),poly=convert(c.poly),holes=(c.holes||[]).map(convert);
        ctx.collider({...polyCollider(poly,c.y0+dy,c.y1+dy),holes,source:sources[0],sources,sourceContext:true});colliders++;
    }
    state.physicalVolumes=colliders;
    return cityBatch;
}
// Only an unsupported BatchedMesh layout needs the original 800 m chunks.
function addCoarseChunks(state,materialFor,chunkM=800){
    const {group,packet:p}=state,sourceBounds=p.sourceBounds;
    const rendered=new Set();let triangles=0,meshes=0;
    for(const batch of p.batches){
        const chunks=new Map();
        for(const r of batch.sourceRanges){if((state.visualOmitIds||state.modelOmitIds).has(r.source))continue;const b=sourceBounds.get(r.source);if(!b)throw Error('Unknown cached source owner');
            const key=`${Math.floor(b.x/chunkM)},${Math.floor(b.z/chunkM)}`,a=chunks.get(key)||[];
            for(let i=r.start;i<r.start+r.count;i++)a.push(batch.index[i]);chunks.set(key,a);rendered.add(r.source);
        }
        const material=materialFor(batch.key);
        const attributes=Object.fromEntries(Object.entries(batch.attributes).map(([k,a])=>[k,new THREE.BufferAttribute(a.array,a.itemSize)]));
        for(const[key,indices]of chunks){
            const g=new THREE.BufferGeometry();for(const[k,a]of Object.entries(attributes))g.setAttribute(k,a);
            g.setIndex(new THREE.BufferAttribute(Uint32Array.from(indices),1));
            // Position arrays are shared; default computeBoundingSphere would
            // use the whole city. Bounds must cover only this actual index set.
            const box=new THREE.Box3(),v=new THREE.Vector3(),positions=g.attributes.position;
            for(const i of indices)box.expandByPoint(v.fromBufferAttribute(positions,i));
            g.boundingBox=box;g.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
            const mesh=new THREE.Mesh(g,material);mesh.name=`source-context:${batch.key}:${key}`;mesh.castShadow=false;mesh.receiveShadow=false;
            mesh.userData.sourceContext=true;mesh.userData.sourceTriangleCount=indices.length/3;group.add(mesh);triangles+=indices.length/3;meshes++;
        }
    }
    state.renderedSourceIds=[...rendered];state.renderedTriangles=triangles;state.meshChunks=meshes;
}
