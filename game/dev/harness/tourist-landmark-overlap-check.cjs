// A hand-built landmark and the generic OSM building pass must never draw the same wall (two shells in one place flicker).
// For every visit: (1) the spot audit's coplanar pairs, grouped by the two meshes, fail when one side is the generic
// `osm-buildings` pass and the other is a scene model; (2) every source building the scene declared as replaced
// (ctx.skipBuildings) is compared with the records the generic pass still draws: one that lies inside a replaced
// outline (more than half of its footprint) is listed, and fails when its walls are also in a coplanar pair.
// PORT=8191 OUT=/tmp/landmark-overlap node game/dev/harness/tourist-landmark-overlap-check.cjs   (static server at the repo root)
// SPOTS=old-town-lipscani,cismigiu limits the visits (default: the menu visits); LOAD_MS is the per-visit load limit
// (default 900000: software GL on a busy machine is slow).
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const port=process.env.PORT||8191,out=process.env.OUT||'/tmp/landmark-overlap';fs.mkdirSync(out,{recursive:true});
const loadMs=+process.env.LOAD_MS||900000,spots=(process.env.SPOTS||'old-town-lipscani,cismigiu,arcul-de-triumf,palace-parliament,pike-place,space-needle,fremont-troll').split(',');
(async()=>{const b=await chromium.launch({headless:true,args:['--mute-audio','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});let failed=0;const report=[];
 try{const context=await b.newContext({viewport:{width:640,height:360}});await context.route(/api\.open-meteo\.com/,r=>r.fulfill({json:{error:true}}));
  for(const id of spots){const p=await context.newPage();p.setDefaultTimeout(loadMs);const errors=[];p.on('pageerror',e=>errors.push(e.message));
   try{await p.goto(`http://127.0.0.1:${port}/game/dev/spots.html?id=${id}&manual=1&audit=0&q=low&ov=day&weather=clear&ui=0`);await p.waitForFunction(()=>window.spotDev?.ready);
    const r=await p.evaluate(async()=>{const S=spotDev.session.spot,B=S.data.buildings,{footprintCoverage,ringArea}=await import('../src/building-parts.js'),{sourceHeroMembers}=await import('../src/spots/source-buildings.js');
     const a=spotDev.audit({maxSamples:1e6}),pairs={};
     for(const s of a.findings.zfight?.samples||[]){const k=[s.a,s.b].sort().join(' | ');(pairs[k]=pairs[k]||{n:0,at:[s.x,s.y,s.z]}).n++;}
     const generic=n=>/^osm-buildings:f-/.test(n),mixed=Object.entries(pairs).filter(([k])=>{const[x,y]=k.split(' | ');return generic(x)!==generic(y);}).map(([k,v])=>({pair:k,...v}));
     const declared=[...S.ctx.skipBuildings],{replacedBuildingParts}=await import('../src/spots/hero-parts.js').catch(()=>({replacedBuildingParts:(b,ids)=>ids})),members=sourceHeroMembers(B,replacedBuildingParts(B,new Set(declared))),drawn=new Set((S.ctx.extras.buildings?.sourceMembers||[]).map(m=>m.source)),inside=[];
     const box=q=>q._bb||{x0:Math.min(...q.poly.map(v=>v[0])),x1:Math.max(...q.poly.map(v=>v[0])),z0:Math.min(...q.poly.map(v=>v[1])),z1:Math.max(...q.poly.map(v=>v[1]))};
     for(const hid of declared){const h=B.find(x=>x.id===hid);if(!h||h.part||!(h.poly?.length>=3))continue;const hb=box(h);
      for(const q of B){if(q===h||members.has(q.id)||!(q.poly?.length>=3)||(drawn.size&&!drawn.has(q.id)))continue;const qb=box(q);if(qb.x1<hb.x0||qb.x0>hb.x1||qb.z1<hb.z0||qb.z0>hb.z1)continue;
       const A=Math.abs(ringArea(q.poly));if(A<.5)continue;let c;try{c=footprintCoverage(h.poly,[q.poly]);}catch{continue;}
       if(A-c.outside>A*.5)inside.push({replaced:hid,name:h.name||null,drawn:q.id,part:!!q.part,area:+A.toFixed(1),outside:+c.outside.toFixed(3),h:q.h??null,minH:q.minH??null});}}
     return{scene:S.sceneId,zfight:a.counts.zfight||0,pairs,mixed,declared:declared.length,members:members.size,hasDrawnList:drawn.size>0,inside};});
    const fail=r.mixed.length>0;failed+=fail?1:0;report.push({id,...r,errors,fail});
    console.log(`${fail?'FAIL':'ok  '} ${id} (${r.scene}): coplanar findings ${r.zfight}, generic-vs-model pairs ${r.mixed.length}, replaced sources ${r.declared} (+${r.members-r.declared} contained parts), still drawn inside a replaced outline ${r.inside.length}`);
    for(const m of r.mixed)console.log(`     ${m.pair} ×${m.n} e.g. ${m.at}`);for(const q of r.inside)console.log(`     inside ${q.replaced}${q.name?` (${q.name})`:''}: ${q.drawn}${q.part?' part':''} ${q.area} m², ${q.outside} m² outside, ${q.minH??0}–${q.h??'?'} m`);
   }catch(e){failed++;report.push({id,error:e.message,errors});console.log(`FAIL ${id}: ${e.message}`);}finally{await p.close();}
   fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,1));}
  await context.close();
 }finally{await b.close();}
 if(failed){console.error(`${failed} visit(s) draw a generic building in a landmark's place`);process.exitCode=1;}})().catch(e=>{console.error(e);process.exitCode=1;});
