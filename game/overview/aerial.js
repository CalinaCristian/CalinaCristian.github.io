// Live official aerial imagery for a north-up ground square, cached in the visitor's browser only.
export function aerialURL(item, aerial = {}) {
  const radians = item.lat * Math.PI / 180, radius = 6378137;
  const x = radius * item.lon * Math.PI / 180;
  const y = radius * Math.log(Math.tan(Math.PI / 4 + radians / 2));
  const half = item.size / (2 * Math.cos(radians));
  const params = new URLSearchParams({bbox:[x-half,y-half,x+half,y+half].map(n=>n.toFixed(5)).join(','),bboxSR:'3857',imageSR:'3857',size:'640,640',format:'jpg',f:'image'});
  return `${aerial.endpoint || 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export'}?${params}`;
}

// Official imagery stays on the visitor's device: persistent 15-minute records,
// plus a bounded memory front. Reloads keep the original timestamp, not a new TTL.
export function createAerialCache({ttl = 15 * 60 * 1000, limit = 96} = {}) {
  const entries = new Map(), cacheName='dmcv-comparison-aerial-v1', timestampHeader='x-cv-fetched-at';
  let closed=false, storagePromise;
  const validTimestamp=response=>{
    const value=Number(response?.headers.get(timestampHeader));
    return Number.isFinite(value)&&value>0&&value<=Date.now()&&Date.now()-value<ttl ? value : null;
  };
  const safeURL=url=>{
    const value=new URL(url);
    return value.protocol==='https:'&&value.hostname==='server.arcgisonline.com'&&value.pathname==='/ArcGIS/rest/services/World_Imagery/MapServer/export'&&!value.username&&!value.password&&[...value.searchParams.keys()].every(key=>['bbox','bboxSR','imageSR','size','format','f'].includes(key));
  };
  async function pruneExpired(cache) {
    const requests=await cache.keys();
    await Promise.all(requests.map(async request=>{const response=await cache.match(request);if(!validTimestamp(response))await cache.delete(request);}));
  }
  async function storage() {
    if(!storagePromise)storagePromise=(async()=>{
      try {if(!globalThis.caches)return null;const cache=await caches.open(cacheName);await pruneExpired(cache);return cache;}catch{return null;}
    })();
    return storagePromise;
  }
  function release(key,entry) {
    entries.delete(key);entry.controller.abort();
    if(entry.objectURL)URL.revokeObjectURL(entry.objectURL);
  }
  return {
    get(url) {
      if(closed)return Promise.reject(new Error('Aerial cache disposed'));
      let entry=entries.get(url);
      if(entry&&(entry.pending||entry.expiresAt>Date.now())) {entries.delete(url);entries.set(url,entry);return entry.promise;}
      if(entry)release(url,entry);
      entry={controller:new AbortController(),pending:true,objectURL:null,expiresAt:0};entries.set(url,entry);
      entry.promise=(async()=>{
        try {
          const cache=safeURL(url)?await storage():null;
          let blob,fetchedAt;
          if(cache)try {
            const saved=await cache.match(url);fetchedAt=validTimestamp(saved);
            if(saved&&fetchedAt)blob=await saved.blob();
            else if(saved)await cache.delete(url);
          }catch{/* Storage restrictions must not stop live imagery. */}
          if(!blob) {
            const response=await fetch(url,{mode:'cors',credentials:'omit',cache:'no-store',signal:entry.controller.signal});
            if(!response.ok||!/^image\//i.test(response.headers.get('content-type')||''))throw new Error('Live aerial request failed');
            blob=await response.blob();if(!blob.size)throw new Error('Live aerial response was empty');fetchedAt=Date.now();
            if(cache) {
              const record=()=>new Response(blob,{status:200,headers:{'content-type':blob.type||'image/jpeg',[timestampHeader]:String(fetchedAt)}});
              try {await cache.put(url,record());}catch{
                try {await pruneExpired(cache);await cache.put(url,record());}catch{/* Quota or denied storage: retain the memory result. */}
              }
            }
          }
          if(closed||entry.controller.signal.aborted)throw new Error('Live aerial request ended');
          entry.objectURL=URL.createObjectURL(blob);entry.pending=false;entry.expiresAt=fetchedAt+ttl;
          return entry.objectURL;
        }catch(error){if(entries.get(url)===entry)release(url,entry);throw error;}
      })();
      while(entries.size>limit){const[key,oldest]=entries.entries().next().value;release(key,oldest);}
      return entry.promise;
    },
    dispose(){closed=true;for(const[key,entry]of entries)release(key,entry);}
  };
}

