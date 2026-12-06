'use strict';
import {clearHighlights, highlightMatches} from './search-highlights.js';
import {landmarkRangeSummary} from './landmark-ranges.js';

const $ = s => document.querySelector(s);
const normal = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const repo = 'https://github.com/CalinaCristian/CalinaCristian.github.io';
let inventory;
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const table = (caption, headings, rows) => `<table><caption>${caption}</caption><thead><tr>${headings.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
const sourceURL = path => `${repo}/blob/${inventory.sourceSha}/${path}`;
const sourceLink = (path, label) => `<a href="${sourceURL(path)}">${esc(label || path)}</a>`;
const districtFor = lm => inventory.districts.filter(d=>d.landmarks.includes(lm.id));
let evidence;
async function initInventory() {
  try {
    const response = await fetch('inventory.json?v=20261206');
    if (!response.ok) throw new Error(`Inventory HTTP ${response.status}`);
    inventory = await response.json();
    for (const selector of ['#hero-sha','#source-sha']) { const e=$(selector); e.textContent=selector==='#hero-sha'?inventory.sourceSha.slice(0,7):inventory.sourceSha; e.href=`${repo}/tree/${inventory.sourceSha}`; }
    document.querySelectorAll('[data-inventory-count]').forEach(el=>{const n=inventory.counts[el.dataset.inventoryCount];if(Number.isFinite(n))el.textContent=String(n);});
    $('#repo-link').href=`${repo}/tree/${inventory.sourceSha}`;
    document.querySelectorAll('[data-sources]').forEach(el=>{ el.innerHTML=el.dataset.sources.split(',').map(p=>sourceLink(p,p.split('/').pop())).join(' '); });
    $('#district-table').innerHTML=table('District inventory · source-linked, not a fidelity grade',['District / chapters','Included landmark IDs'], inventory.districts.map(d=>`<tr><th scope="row">${esc(d.name)}<small>${esc(d.city==='bucharest'?'Bucharest, Romania':'Washington, USA')}<br>${d.chapters.map(c=>`${c.year} · ${esc(c.title)}`).join('<br>')}</small></th><td>${d.landmarks.map(id=>`<a href="#landmark-${id}">${esc(id)}</a>`).join(', ')}<small>${sourceLink(d.data,'District data')}</small></td></tr>`));
    $('#landmark-table').innerHTML=table(`${inventory.landmarks.length} catalogue entries · ${inventory.counts.landmarkBuilders} distinct builders`,['Landmark / ID','District use','Pictures / model source'],inventory.landmarks.map(lm=>{const ds=districtFor(lm);return `<tr id="landmark-${esc(lm.id)}"><th scope="row">${esc(lm.name)}<small>${esc(lm.id)}</small><span class="range-chip">${esc(landmarkRangeSummary(lm))}</span></th><td>${ds.length?ds.map(d=>`${esc(d.name)}${d.scenery.includes(lm.id)?' · scenery only':''}`).join('<br>'):'<span class="tag pending">Outside current district lists</span>'}<small>${lm.city==='bucharest'?'Bucharest':'Seattle / Bellevue'}</small></td><td><a href="?landmark=${encodeURIComponent(lm.id)}#landmark-evidence" data-landmark-evidence="${esc(lm.id)}">Inspect ↓</a><br>${sourceLink('game/src/landmarks.js',lm.builder)} · ${sourceLink('game/dev/landmarks.html','Model viewer source')}</td></tr>`;}));
    $('#spot-table').innerHTML=table(`${inventory.counts.menuAvailable} selected visits`,['Destination','Scene / sharing','Availability'],inventory.spots.filter(s=>s.menuAvailable).map(s=>`<tr><th scope="row">${esc(s.name)}<small>${esc(s.area==='bellevue'?'Bellevue':s.city==='bucharest'?'Bucharest':'Seattle')} · ${esc(s.id)}</small></th><td>${sourceLink('game/src/spots/index.js',s.scene)}<small>${inventory.spots.filter(x=>x.scene===s.scene).length} destination(s) in scene</small></td><td><span class="tag ${s.menuAvailable?'sourced':'pending'}">${s.menuAvailable?(s.menuTier==='recommended'?'Recommended':s.menuTier==='park'?'Quieter park':'In menu'):'Developer only'}</span><small><a href="?spot=${encodeURIComponent(s.id)}#landmark-evidence" data-spot-evidence="${esc(s.id)}">Inspect ↓</a></small></td></tr>`));
    $('#source-index').innerHTML=inventory.sources.map(s=>`<li>${sourceLink(s.path)}</li>`).join('');
    const {mountEvidence}=await import('./landmark-evidence.js?v=20261206');
    evidence=mountEvidence($('#landmark-evidence-viewer'),inventory);
    import('./comparison-viewer.js?v=20261206').then(({mountComparisonViewer})=>mountComparisonViewer($('#comparison-viewer'),{baseURL:new URL('./comparison-data/',import.meta.url)})).catch(error=>{$('#comparison-viewer').innerHTML='<p class="notice">The district comparison is unavailable in this copy.</p>';console.error('Comparison viewer could not load:',error.message);});
    applySearch();
  } catch (err) {
    $('#load-error').hidden=false;
    $('#hero-sha').textContent='Source inventory unavailable';
    $('#source-sha').textContent='See inventory.json';
    console.error('Overview inventory could not load:',err.message);
  }
}
const sections=[...document.querySelectorAll('section[data-search]')];
let beforeSearch=null;
const searchChanges=new MutationObserver(()=>{if($('#search').value.trim())applySearch();});
const observeSearchContent=()=>sections.forEach(section=>searchChanges.observe(section,{childList:true,subtree:true,characterData:true}));
function applySearch(){
  searchChanges.disconnect();
  clearHighlights(sections);
  const query=normal($('#search').value.trim());
  const terms=query.split(/\s+/).filter(Boolean);
  if(terms.length){beforeSearch??=new Map();for(const d of document.querySelectorAll('.content details'))if(!beforeSearch.has(d))beforeSearch.set(d,d.open);}
  let matches=0;
  for(const section of sections){
    const hit=!terms.length || terms.every(t=>normal(section.textContent).includes(t));
    section.classList.toggle('search-hidden',!hit);
    if(hit) matches++;
    if(terms.length && hit) section.querySelectorAll('details').forEach(d=>{d.open=terms.some(t=>normal(d.textContent).includes(t));});
  }
  if(!terms.length && beforeSearch){for(const[d,open]of beforeSearch)d.open=open;beforeSearch=null;}
  $('#no-results').hidden=matches!==0;
  $('#clear-search').hidden=!terms.length;
  const occurrences=terms.length?highlightMatches(sections.filter(section=>!section.classList.contains('search-hidden')),terms):0;
  $('#search-status').textContent=terms.length?`${occurrences} highlighted ${occurrences===1?'match':'matches'} in ${matches} of ${sections.length} sections. Matching detail panels are open.`:'';
  $('#toc').querySelectorAll('a').forEach(a=>{a.hidden=!!terms.length && $(`${a.hash}`)?.classList.contains('search-hidden');});
  observeSearchContent();
}
document.addEventListener('click',event=>{
  const link=event.target.closest('a[data-landmark-evidence],a[data-spot-evidence]');
  if(!link||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  if(!evidence)return;
  const section=$('#landmark-evidence');
  event.preventDefault();$('#search').value='';applySearch();
  if(link.dataset.spotEvidence)evidence.show(link.dataset.spotEvidence,'spot');else evidence.show(link.dataset.landmarkEvidence);
  section.scrollIntoView({block:'start'});section.focus({preventScroll:true});
});
$('#search').addEventListener('input',applySearch);
$('#clear-search').addEventListener('click',()=>{$('#search').value='';applySearch();$('#search').focus();});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&!e.metaKey&&!e.ctrlKey){e.preventDefault();$('#search').focus();}if(e.key==='Escape'&&document.activeElement===$('#search')){$('#search').value='';applySearch();$('#search').blur();}});
// Inventory targets live inside collapsed panels: reveal ancestors for both direct and clicked anchors.
function revealHash(){let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}const target=document.getElementById(id);if(!target)return;let p=target.parentElement;while(p){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement;}if(target.closest('.search-hidden')){$('#search').value='';applySearch();}if(id.startsWith('landmark-'))requestAnimationFrame(()=>target.scrollIntoView({block:'center'}));}
window.addEventListener('hashchange',revealHash);
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#landmark-"]');if(a)setTimeout(revealHash,0);});
const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){document.querySelectorAll('#toc a').forEach(a=>a.classList.toggle('active',a.hash===`#${entry.target.id}`));}},{rootMargin:'-8% 0px -65% 0px'});
sections.forEach(s=>observer.observe(s));
observeSearchContent();
initInventory().then(()=>{applySearch();revealHash();});
