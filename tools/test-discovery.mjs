import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM,VirtualConsole} from 'jsdom';
const html=fs.readFileSync('dist/platform/index.html','utf8'),app=fs.readFileSync('dist/platform/app.js','utf8');
const wait=async f=>{for(let i=0;i<300;i++){if(f())return;await new Promise(r=>setTimeout(r,10));}throw new Error('discovery test timed out');};
const data=Array.from({length:30},(_,i)=>({id:`00000000-0000-4000-8000-${String(i+1).padStart(12,'0')}`,title:`Listing ${i+1}`,description:'Description for the listing',property_type:'apartment',transaction_type:'rent',price_djf:10000+i*1000,city:'Djibouti',district:'Centre',bedrooms:i%5,contact_phone:'+25377123456'}));
const vc=new VirtualConsole();vc.on('jsdomError',e=>{throw e;});
const w=new JSDOM(html,{url:'https://example.invalid/platform/',runScripts:'outside-only',virtualConsole:vc}).window;
w.MISON_CONFIG={url:'https://example.supabase.co',key:'sb_publishable_example'};Object.assign(w,{Headers,Request,Response,TextEncoder,TextDecoder});
w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};w.HTMLElement.prototype.scrollIntoView=function(){};
let requests=[],failNext=false, releaseSlow=null;
w.fetch=async(input,init={})=>{const url=String(input),u=new URL(url);requests.push(url);
 if(url.includes('/rpc/property_photo_paths'))return new Response('[]',{status:200,headers:{'content-type':'application/json'}});
 if(url.includes('/rest/v1/properties')){
  if(failNext){failNext=false;return new Response(JSON.stringify({message:'database error'}),{status:400,headers:{'content-type':'application/json'}});}
  if(u.searchParams.get('city')==='ilike.slow') await new Promise(resolve=>releaseSlow=resolve);
  let rows=[...data];
  const ids=u.searchParams.get('id');if(ids?.startsWith('in.(')) {const selected=ids.slice(4,-1).split(',');rows=rows.filter(r=>selected.includes(r.id));}
  for(const constraint of u.searchParams.getAll('price_djf')){const [op,val]=constraint.split('.');rows=rows.filter(r=>op==='gte'?r.price_djf>=Number(val):r.price_djf<=Number(val));}
  const beds=u.searchParams.get('bedrooms');if(beds) rows=rows.filter(r=>r.bedrooms>=Number(beds.split('.')[1]));
  if(u.searchParams.get('city')==='ilike.slow') rows=[data[0]];
  if(u.searchParams.get('city')==='ilike.fast') rows=[data[1]];
  const offset=Number(u.searchParams.get('offset')||0),limit=Number(u.searchParams.get('limit')||100);
  return new Response(JSON.stringify(rows.slice(offset,offset+limit)),{status:200,headers:{'content-type':'application/json'}});
 }
 return new Response('{}',{status:200,headers:{'content-type':'application/json'}});
};
w.eval(app);const $=s=>w.document.querySelector(s);
await wait(()=>w.document.querySelectorAll('.property-card').length===12);
assert.ok(w.document.querySelector('link[href="./reference-design.css"]'),'new design stylesheet is included');
assert.ok(w.document.querySelector('.hero-visual[data-aria="heroIllustrative"]'),'concept image is disclosed');
assert.ok(w.document.querySelector('#properties').compareDocumentPosition(w.document.querySelector('#categories')) & w.Node.DOCUMENT_POSITION_FOLLOWING,'listings precede discovery categories');
for(const [language,direction,headline] of [['fr','ltr','Djibouti, simplement.'],['en','ltr','Djibouti, simply.'],['ar','rtl','جيبوتي بسهولة.']]) {
  $('#language-button').click();w.document.querySelector(`[data-language="${language}"]`).click();
  assert.equal(w.document.documentElement.dir,direction);assert.equal(w.document.querySelector('[data-t="hero2"]').textContent,headline);
}

// Compare selections persist locally, cap at three, and fetch only published listings.
const compare=()=>w.document.querySelectorAll('[data-compare]');
compare()[0].focus();compare()[0].click();assert.equal(w.document.activeElement.dataset.compare,data[0].id);
$('#compare-open').click();assert.match($('#connection-notice').textContent,/عقارين/);
compare()[1].click();compare()[2].click();compare()[3].click();assert.match($('#connection-notice').textContent,/3 عقارات/);
assert.deepEqual(JSON.parse(w.localStorage.getItem('mison:compare')),data.slice(0,3).map(x=>x.id));
$('#compare-open').click();await wait(()=>$('#compare-content table'));assert.equal($('#compare-dialog').open,true);
assert.match($('#compare-content').textContent,/Listing 1/);assert.match($('#compare-content').textContent,/Listing 3/);
const comparisonUrl=new URL(requests.filter(x=>x.includes('/rest/v1/properties') && x.includes('id=in.')).at(-1));assert.equal(comparisonUrl.searchParams.get('status'),'eq.published');
$('#compare-dialog [data-close]').click();assert.equal($('#compare-content').textContent,'');
$('#compare-clear').click();assert.equal($('#compare-bar').hidden,true);assert.equal(w.document.activeElement,$('#favorites-button'));assert.equal(w.localStorage.getItem('mison:compare'),null);
assert.equal($('#load-more').hidden,false);let url=new URL(requests.find(x=>x.includes('/rest/v1/properties')));
assert.equal(url.searchParams.get('limit'),'13');assert.match(url.searchParams.get('order'),/id\.asc/);
const favorite=$('[data-fav]');favorite.focus();favorite.click();assert.equal(w.document.activeElement.dataset.fav,data[0].id,'keyboard focus survives card update');assert.deepEqual(JSON.parse(w.localStorage.getItem('mison:guestFavorites')),[data[0].id]);
$('#load-more').click();$('#load-more').click();await wait(()=>w.document.querySelectorAll('.property-card').length===24);
assert.equal(requests.filter(x=>x.includes('offset=12')).length,1,'concurrent page requests are suppressed');
failNext=true;$('#load-more').click();await wait(()=>$('#connection-notice').textContent.includes('تعذر تحميل المزيد'));
assert.equal(w.document.querySelectorAll('.property-card').length,24,'failed pagination preserves current results');assert.equal($('#load-more').hidden,false);
$('#load-more').click();await wait(()=>w.document.querySelectorAll('.property-card').length===30);assert.equal($('#load-more').hidden,true);
$('#search-min').value='15000';$('#search-max').value='20000';$('#search-beds').value='2';$('#search-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
await wait(()=>requests.some(x=>x.includes('price_djf=gte.15000')));await wait(()=>w.document.querySelectorAll('.property-card').length===3);
url=new URL(requests.filter(x=>x.includes('price_djf=gte.15000')).at(-1));assert.deepEqual(url.searchParams.getAll('price_djf'),['gte.15000','lte.20000']);assert.equal(url.searchParams.get('bedrooms'),'gte.2');
const before=requests.filter(x=>x.includes('/rest/v1/properties')).length;$('#search-min').value='30000';$('#search-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
assert.match($('#connection-notice').textContent,/الحد الأدنى/);assert.equal(requests.filter(x=>x.includes('/rest/v1/properties')).length,before,'invalid range sends no query');
$('#reset-search').click();await wait(()=>w.document.querySelectorAll('.property-card').length===12);assert.equal($('#search-min').value,'');assert.equal($('#search-beds').value,'');
// Failed initial fetch exposes an accessible retry, which reissues the same query.
failNext=true;$('#search-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
await wait(()=>!$('#retry-load').hidden);assert.match($('#connection-notice').textContent,/تعذر تحميل/);
$('#retry-load').click();await wait(()=>w.document.querySelectorAll('.property-card').length===12);assert.equal($('#retry-load').hidden,true);
assert.ok($('.property-price bdi[dir=ltr]'),'prices have isolated bidirectional rendering');
assert.ok(w.document.querySelector('.why-image[data-aria="illustrative"]'),'editorial AI image has a disclosure');
// A change to unsent filters restarts pagination instead of mixing incompatible pages.
$('#search-min').value='20000';$('#load-more').click();await wait(()=>requests.some(x=>x.includes('price_djf=gte.20000')));url=new URL(requests.filter(x=>x.includes('price_djf=gte.20000')).at(-1));assert.equal(url.searchParams.get('offset'),'0');
// A slow older request must not overwrite newer search results.
$('#search-min').value='';$('#search-city').value='slow';$('#search-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await wait(()=>releaseSlow);
$('#search-city').value='fast';$('#search-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await wait(()=>$('#listings').textContent.includes('Listing 2'));releaseSlow();await new Promise(r=>setTimeout(r,30));assert.equal(w.document.querySelectorAll('.property-card').length,1);assert.match($('#listings').textContent,/Listing 2/);
w.close();
// Blocked storage must not crash page initialization or language selection.
const blocked=new JSDOM(html,{url:'https://example.invalid/platform/',runScripts:'outside-only',virtualConsole:new VirtualConsole()}).window;
Object.defineProperty(blocked,'localStorage',{get(){throw new Error('blocked');}});blocked.HTMLElement.prototype.scrollIntoView=function(){};blocked.eval(app);assert.equal(blocked.document.documentElement.lang,'ar');blocked.close();
console.log('Discovery tests passed (mocked network; pagination, filters, errors, focus and races).');
