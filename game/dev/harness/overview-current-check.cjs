// Overview delivery check: one inspector and one district comparison, latest pictures only. Serves the repo, opens /game/overview/ on desktop and
// phone, and verifies records, image files, hashes, decoding, deep links, search and layout. The official aerial
// request is intercepted; this makes no visual-parity or hardware claim.
// Usage: node game/dev/harness/overview-current-check.cjs [repo] [out]
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/overview-current-check');
const load=p=>JSON.parse(fs.readFileSync(p)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
fs.mkdirSync(out,{recursive:true});
const publicDir=path.join(root,'game/overview'),inventory=load(path.join(publicDir,'inventory.json'));
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let f;try{f=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!f.startsWith(root+path.sep))throw Error();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');}catch{res.writeHead(404).end();return;}fs.readFile(f,(e,b)=>{if(e){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});res.end(b);});});
const result={sourceInventory:inventory.sourceSha,records:0,images:0,inspected:[],errors:[]};
const HISTORY=['historicalCollections','historicalCaptures','historicalChecks','historicalPerf','historicalVisitorGalleries'];
// Static: every listed record exists, carries no history, and each picture it shows exists with its recorded hash.
const entries=[...inventory.landmarks.map(e=>({...e,kind:'landmark'})),...inventory.spots.filter(s=>s.menuAvailable).map(e=>({...e,kind:'spot'}))];
function pictures(record,kind){const g=kind==='spot'?record.visitorGallery:null;if(g)assert(!g.retainedIllustrations,'Retained illustrations published: '+record.id);return g?(g.conditionSets?g.conditionSets.flatMap(s=>s.captures):g.captures):record.captures||[];}
for(const entry of entries){
 assert(entry.evidence,'No record for '+entry.id);const record=load(path.join(publicDir,entry.evidence));result.records++;
 for(const key of HISTORY)assert(!(key in record),`${entry.evidence} publishes ${key}: the overview shows the latest pictures only`);
 const shots=pictures(record,entry.kind);assert(shots.length,'No pictures for '+entry.id);
 for(const shot of shots){const file=path.resolve(publicDir,shot.image);assert(fs.existsSync(file),'Missing picture '+shot.image);if(shot.sha256)assert.equal(sha(fs.readFileSync(file)),shot.sha256,'Hash mismatch '+shot.image);result.images++;}
}
// District comparison: every district has one tile set from one commit, with its files and no history beside it.
const compareDir=path.join(publicDir,'comparison-data'),catalog=load(path.join(compareDir,'catalog.json'));
assert.deepEqual(catalog.locations.map(l=>l.id).sort(),inventory.districts.map(d=>d.id).sort(),'Comparison districts');
result.tiles=0;
for(const place of catalog.locations){
 const dir=path.join(compareDir,place.id),manifest=load(path.join(compareDir,place.manifest));
 for(const key of HISTORY)assert(!(key in manifest),`${place.manifest} publishes ${key}`);
 assert.deepEqual(fs.readdirSync(dir).sort(),['images','manifest.json','thumbs'],`${place.id}: only the current tile set is published`);
 assert(manifest.items.length&&manifest.items.some(i=>i.id===manifest.defaultTile),`${place.id}: default tile`);
 assert.equal(fs.readdirSync(path.join(dir,'images')).length,manifest.items.length,`${place.id}: stray images`);
 for(const item of manifest.items){
  assert.equal(item.gameSourceCommit,manifest.gameSourceCommit,`${place.id}/${item.id}: tiles of a district share one commit`);
  assert.equal(sha(fs.readFileSync(path.join(dir,item.image))),item.sha256,`Hash mismatch ${place.id}/${item.image}`);
  assert(fs.existsSync(path.join(dir,item.thumbnail)),`Missing thumbnail ${place.id}/${item.thumbnail}`);result.tiles++;
 }
}
const html=fs.readFileSync(path.join(publicDir,'index.html'),'utf8');
for(const gone of ['perspective-viewer','spot-evidence-viewer','ground-fix-grid'])assert(!html.includes(gone),'Removed block is back: '+gone);
for(const m of html.matchAll(/(?:src|href)="([^"#?:]+\.[a-z0-9]+)(?:\?[^"]*)?"/g))assert(fs.existsSync(path.resolve(publicDir,m[1])),'Broken local reference '+m[1]);
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/game/overview/`;
 const browser=await chromium.launch({args:['--mute-audio']});
 try{
  for(const [name,viewport] of [['desktop',{width:1440,height:900}],['phone',{width:390,height:844}]]){
   const page=await browser.newPage({viewport});
   page.on('pageerror',e=>result.errors.push(name+': '+e.message));
   page.on('console',m=>{if(m.type()==='error')result.errors.push(name+' console: '+m.text());});
   page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))result.errors.push(name+' HTTP '+r.status()+' '+r.url());});
   await page.route(/arcgisonline\.com/,r=>r.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==','base64')}));
   const inspect=async(kind,id)=>{
    await page.waitForSelector(`#landmark-evidence-viewer article[data-evidence-id="${id}"]`);
    const article=page.locator('#landmark-evidence-viewer article');
    assert.equal(await article.locator('.lm-history,.visit-retained').count(),0,'History shown for '+id);
    const imgs=article.locator('.lm-captures img:not(.lm-aerial img), .visit-gallery img, .visit-condition-host img');
    await page.waitForFunction(()=>document.querySelectorAll('#landmark-evidence-viewer article img').length>0);
    const n=await imgs.count();assert(n>0,'No pictures rendered for '+id);
    for(let i=0;i<n;i++){const img=imgs.nth(i);await img.scrollIntoViewIfNeeded();await img.evaluate(el=>el.decode());assert(await img.evaluate(el=>el.naturalWidth>0),'Picture did not decode for '+id);}
    result.inspected.push(`${name}:${kind}:${id}:${n}`);
   };
   await page.goto(base);
   await page.waitForFunction(n=>document.querySelectorAll('#landmark-table tbody tr').length===n,inventory.landmarks.length);
   await page.waitForSelector('.evidence-picker');
   assert.equal(await page.locator('.evidence-picker').count(),1,'The page must have exactly one inspector');
   assert.equal(await page.locator('#district-table tbody tr').count(),inventory.districts.length);
   // The picker lists every landmark and every menu visit.
   await page.locator('.ep-trigger').click();
   assert.equal(await page.locator('.ep-option').count(),entries.length,'Picker entry count');
   await page.keyboard.press('Escape');
   const first=entries.find(e=>e.evidence);await inspect(first.kind,first.id);
   // Deep links and table links for a landmark and a visit.
   const lm=inventory.landmarks.find(e=>e.id==='fountains')||inventory.landmarks[0],visit=entries.find(e=>e.kind==='spot');
   await page.goto(base+'?landmark='+lm.id+'#landmark-evidence');await inspect('landmark',lm.id);
   await page.goto(base+'?spot='+visit.id+'#landmark-evidence');await inspect('spot',visit.id);
   await page.goto(base);await page.waitForSelector('#spot-table a[data-spot-evidence]');
   await page.locator('#spot-table summary, details:has(#spot-table) > summary').first().evaluate(el=>{el.closest('details').open=true;});
   await page.locator(`#spot-table a[data-spot-evidence="${visit.id}"]`).click();await inspect('spot',visit.id);
   assert.equal(new URL(page.url()).searchParams.get('spot'),visit.id);
   // District comparison: every district opens on a decoded game tile beside the aerial frame.
   await page.goto(base+'#comparisons');await page.waitForSelector('#comparison-viewer [data-cv="location"]');
   assert.equal(await page.locator('#comparison-viewer [data-cv="location"] option:not([hidden])').count(),catalog.locations.length,'Comparison district list');
   for(const place of catalog.locations){
    await page.locator('#comparison-viewer [data-cv="location"]').selectOption(place.id);
    await page.waitForFunction(id=>new URL(document.querySelector('#comparison-viewer [data-cv="game-image"]').src).pathname.includes('/comparison-data/'+id+'/'),place.id);
    const tile=page.locator('#comparison-viewer [data-cv="game-image"]');await tile.evaluate(el=>el.decode());
    assert(await tile.evaluate(el=>el.naturalWidth===640),'Game tile did not decode for '+place.id);
   }
   await page.locator('#comparisons').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,name+'-comparison.png')});
   // Search filters sections and clears.
   await page.fill('#search','tram');await page.waitForFunction(()=>document.querySelector('#search-status').textContent.includes('highlighted'));
   await page.fill('#search','');
   // No horizontal overflow.
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
   assert(overflow<=1,`${name}: page overflows horizontally by ${overflow}px`);
   await page.screenshot({path:path.join(out,name+'-inspector.png')});
   await page.close();
  }
  assert.deepEqual(result.errors,[]);
 }catch(e){result.errors.push(String(e&&e.stack||e));process.exitCode=1;}
 finally{await browser.close();server.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({records:result.records,images:result.images,tiles:result.tiles,inspected:result.inspected.length,errors:result.errors},null,1));}
})();
