import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';

const html = fs.readFileSync('dist/platform/index.html','utf8');
const app = fs.readFileSync('dist/platform/app.js','utf8');
const wait = async (check) => { for (let i=0;i<100;i++) { if(check()) return; await new Promise(r=>setTimeout(r,10)); } throw new Error('timed out'); };
function setup(config, fetchFn, url='https://example.invalid/platform/') {
  const virtualConsole=new VirtualConsole(); virtualConsole.on('jsdomError', error => { throw error; });
  const dom = new JSDOM(html,{url,runScripts:'outside-only',virtualConsole});
  const w = dom.window;
  w.MISON_CONFIG=config; w.fetch=fetchFn; w.Headers=Headers; w.Request=Request; w.Response=Response; w.TextEncoder=TextEncoder; w.TextDecoder=TextDecoder;
  w.HTMLElement.prototype.scrollIntoView=function(){};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;}; w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  w.eval(app); return w;
}
function chooseLanguage(w, code) {
  const button=w.document.querySelector('#language-button'), dialog=w.document.querySelector('#language-dialog');
  button.click();
  assert.equal(dialog.hasAttribute('open'),true);
  assert.equal(button.getAttribute('aria-expanded'),'true');
  w.document.querySelector(`.language-option[data-language="${code}"]`).click();
  assert.equal(dialog.hasAttribute('open'),false);
  assert.equal(button.getAttribute('aria-expanded'),'false');
  assert.equal(w.document.activeElement,button);
  assert.equal(w.document.documentElement.lang,code);
  assert.equal(w.document.documentElement.dir,code==='ar' ? 'rtl' : 'ltr');
  assert.equal(w.localStorage.getItem('mison:language'),code);
  assert.equal(w.document.querySelector(`.language-option[data-language="${code}"]`).getAttribute('aria-pressed'),'true');
  assert.match(button.getAttribute('aria-label'), /العربية|Français|English/);
}
let w=setup({},()=>{throw new Error('unexpected request');});
assert.equal(w.document.querySelector('#connection-notice').hidden,false);
assert.equal(w.document.querySelector('#auth-form [type=submit]').disabled,true);
assert.equal(w.document.querySelector('#auth-form input[type=password]'),null);
assert.equal(w.document.querySelectorAll('#language-dialog .language-option').length,3,'language chooser offers all three languages');
for(const option of w.document.querySelectorAll('#language-dialog .language-option')) {assert.equal(option.querySelector('.language-option-code').getAttribute('aria-hidden'),'true');assert.ok(option.querySelector('.language-option-name'));assert.ok(option.querySelector('.language-selection'));}
for (const language of ['ar','fr','en']) {
  chooseLanguage(w,language);
  for (const el of w.document.querySelectorAll('[data-t]')) assert.notEqual(el.textContent,el.dataset.t,`missing ${language} translation: ${el.dataset.t}`);
}
// Clicking an empty area inside the full-screen dialog must not dismiss it.
const nativeDialog=w.document.querySelector('#language-dialog');
nativeDialog.getBoundingClientRect=()=>({left:10,right:310,top:20,bottom:620});
w.document.querySelector('#language-button').click();
nativeDialog.dispatchEvent(new w.MouseEvent('click',{bubbles:true,clientX:100,clientY:200}));
assert.equal(nativeDialog.open,true,'inside clicks keep the language dialog open');
nativeDialog.dispatchEvent(new w.MouseEvent('click',{bubbles:true,clientX:1,clientY:1}));
assert.equal(nativeDialog.open,false,'native backdrop click closes the dialog');
const ids=[...w.document.querySelectorAll('[id]')].map(el=>el.id);
assert.equal(new Set(ids).size, ids.length, 'duplicate HTML ids');
assert.ok(fs.existsSync('dist/platform/assets/red-sea-home.webp'));
assert.ok(fs.existsSync('dist/platform/redesign.css'));
assert.ok(fs.existsSync('dist/platform/coastal.css'));
assert.ok(fs.existsSync('dist/platform/assets/coastal-horizon.webp'));
assert.equal(w.document.querySelectorAll('.mobile-dock a, .mobile-dock button').length,5);
assert.ok(w.document.querySelector('.hero-visual'));
assert.equal(w.document.querySelector('nav').getAttribute('aria-label'),'Main navigation');
assert.equal(w.document.querySelector('.search-wrap').getAttribute('aria-label'), 'Let’s find your place');
assert.equal(w.document.querySelector('.service-grid').getAttribute('aria-label'), 'Home services');
assert.ok(w.document.querySelector('.hero-bottom [data-t=heroIllustrative]'), 'Illustrative image must be disclosed');
assert.match(w.document.querySelector('.hero-visual').getAttribute('aria-label'), /Illustrative image/);
chooseLanguage(w,'fr');
assert.equal(w.document.documentElement.dir,'ltr');
assert.equal(w.document.querySelector('nav').getAttribute('aria-label'),'Navigation principale');
assert.match(w.document.querySelector('#connection-notice').textContent,/base de données/);
w.close();
// Browsers without showModal use an accessible fallback sheet.
w=setup({},()=>{throw new Error('unexpected request');});
w.HTMLDialogElement.prototype.showModal=undefined;
w.document.querySelector('#language-button').click();
assert.equal(w.document.querySelector('#language-backdrop').hidden,false);
assert.equal(w.document.body.style.overflow,'hidden');
w.document.querySelector('#language-close').focus();
w.document.querySelector('#language-close').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Tab',shiftKey:true,bubbles:true,cancelable:true}));
assert.equal(w.document.activeElement.dataset.language,'en','fallback traps keyboard focus');
w.document.querySelector('.language-option[aria-pressed="true"]').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
assert.equal(w.document.querySelector('#language-dialog').hasAttribute('open'),false);
assert.equal(w.document.body.style.overflow,'');
w.close();
const requests=[];
const record={id:'5df2dff2-73c3-474e-b0cb-5ffb1533a22e',title:'<img src=x onerror=alert(1)>',description:'Detailed property description',property_type:'apartment',transaction_type:'rent',price_djf:100000,city:'Djibouti',district:'Héron',neighbourhood:null,area_sqm:80,bedrooms:2,bathrooms:1,contact_phone:'+25377123456'};
w=setup({url:'https://example.supabase.co',key:'sb_publishable_example',signupEnabled:false},async (input, init)=>{
  requests.push(String(input));
  if(String(input).includes('/rest/v1/properties')) return new Response(JSON.stringify([record]),{status:200,headers:{'content-type':'application/json'}});
  return new Response('{}',{status:200,headers:{'content-type':'application/json'}});
});
await wait(()=>w.document.querySelector('[data-detail]'));
assert.equal(w.document.querySelector('.property-body img'),null,'untrusted titles must not render as HTML');
assert.equal(w.document.querySelector('.property-body h3').textContent,record.title);
w.document.querySelector('[data-detail]').click();
assert.equal(w.document.querySelector('#detail-dialog').open,true);
assert.equal(w.document.querySelector('#detail-content img'),null);
assert.match(w.document.querySelector('.detail-specs').textContent,/80 m²/);assert.match(w.document.querySelector('.detail-specs').textContent,/غرف النوم/);assert.match(w.document.querySelector('.detail-specs').textContent,/الحمامات/);
assert.equal(w.document.querySelector('[data-report]'),null,'reports are hidden without rollout');assert.equal(w.document.querySelector('#alert-search-controls').hidden,true,'alerts are hidden without rollout');
assert.equal(w.document.querySelector('a[href^="tel:"]').getAttribute('href'),'tel:+25377123456');
let copied='';Object.defineProperty(w.navigator,'clipboard',{configurable:true,value:{writeText:async value=>{copied=value;}}});w.document.querySelector('[data-copy-link]').click();await wait(()=>copied);assert.equal(copied,`https://example.invalid/platform/?property=${record.id}`);await wait(()=>w.document.querySelector('#copy-link-message').textContent);assert.match(w.document.querySelector('#copy-link-message').textContent,/نسخ/);
Object.defineProperty(w.navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('denied');}}});w.document.querySelector('[data-copy-link]').click();await wait(()=>w.document.querySelector('#copy-link-message').textContent.includes('تعذر'));assert.ok(w.document.querySelector('#copy-link-message').textContent.includes(record.id),'copy failure exposes a manual link');

assert.match(w.document.querySelector('a[href^="https://wa.me/25377123456?"]').href,/wa\.me\/25377123456/,'direct WhatsApp uses the advertiser number');
assert.ok(w.document.querySelector('a[href^="https://wa.me/?text="]'),'sharing remains distinct from direct contact');
w.document.querySelector('[data-close="detail-dialog"]').click();
w.document.querySelector('[data-fav]').click();
assert.equal(w.document.querySelector('#auth-dialog').open,false,'favorites do not open a public sign-in');
let noticeVisible=false;w.document.querySelector('#connection-notice').scrollIntoView=()=>{noticeVisible=true;};
w.document.querySelector('#mobile-post').click();assert.equal(w.document.querySelector('#auth-dialog').open,false,'mobile post does not open sign-in');assert.equal(noticeVisible,true,'unavailable posting notice is brought into view');
assert.match(w.document.querySelector('#connection-notice').textContent,/النشر للزوار غير متاح/);
assert.equal(w.document.querySelector('#account-button').hidden,true);
assert.equal(w.document.querySelector('#mobile-account').hidden,true);
assert.equal(w.document.querySelector('#favorites-button').hidden,false);
assert.deepEqual(JSON.parse(w.localStorage.getItem('mison:guestFavorites')),[record.id]);

w.document.querySelector('[data-quick-deal=rent]').click();assert.equal(w.document.querySelector('#search-transaction').value,'rent');assert.equal(w.document.querySelector('[data-quick-deal=rent]').getAttribute('aria-pressed'),'true');await wait(()=>requests.some(url=>url.includes('transaction_type=eq.rent')));
w.document.querySelector('#search-transaction').value='sale';w.document.querySelector('#search-transaction').dispatchEvent(new w.Event('change'));assert.equal(w.document.querySelector('[data-quick-deal=sale]').getAttribute('aria-pressed'),'true');
w.document.querySelector('#search-city').value='Djibouti';
w.document.querySelector('#search-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
await wait(()=>requests.some(url=>url.includes('city=ilike')));
w.document.querySelector('#sort').value='priceLow'; w.document.querySelector('#sort').dispatchEvent(new w.Event('change'));
await wait(()=>requests.some(url=>url.includes('price_djf.asc')));
w.document.querySelector('[data-category="villa"]').click();
await wait(()=>requests.some(url=>url.includes('property_type=eq.villa')));
assert.equal(w.document.querySelector('#search-city').value,'');
w.document.querySelector('#reset-search').click(); await wait(()=>requests.filter(url=>url.includes('/rest/v1/properties')).length>=5);
assert.equal(w.document.querySelector('[data-quick-deal=""]').getAttribute('aria-pressed'),'true');
chooseLanguage(w,'en');
assert.equal(w.document.documentElement.dir,'ltr');
assert.match(w.document.querySelector('#auth-message').textContent,/unavailable/);
await new Promise(resolve=>setTimeout(resolve,50)); // allow simulated filter requests to settle
w.close();
// Exercise authenticated owner actions against a simulated API, including failure-safe deletion.
const user={id:'3026d4d5-ad98-411e-a144-0c4bd109729f',email:'owner@example.invalid',aud:'authenticated',role:'authenticated'};
const jwtPart=Buffer.from(JSON.stringify({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url');
const sessionResponse={access_token:`eyJhbGciOiJIUzI1NiJ9.${jwtPart}.signature`,token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,refresh_token:'refresh',user};
let ownerRecord={...record,title:'My actual listing',status:'pending',owner_id:user.id};
let failDelete=true; const calls=[];
w=setup({url:'https://example.supabase.co',key:'sb_publishable_example',signupEnabled:false,reportsEnabled:true,alertsEnabled:true,engagementEnabled:true},async (input,init={})=>{
 const url=String(input), method=init.method || 'GET'; calls.push({url,method,body:init.body});
 let result={}; let status=200;
 if(url.includes('/rpc/report_property')||url.includes('/rpc/save_property_search')||url.includes('/rpc/remove_property_search')||url.includes('/rpc/record_property_engagement')) result=null;
 else if(url.includes('/rpc/my_property_engagement')) result=[{property_id:record.id,views:2,contacts:1}];
 else if(url.includes('/rpc/saved_property_alerts')) result=[{...record,title:'<script>bad</script>'}];
 else if(url.includes('/auth/v1/token')) result=sessionResponse;
 else if(url.includes('/auth/v1/user')) result=user;
 else if(url.includes('/rest/v1/property_favorites')) result=[{property_id:record.id}];
 else if(url.includes('/rest/v1/properties')) {
   if(method==='PATCH') {ownerRecord={...ownerRecord,...JSON.parse(init.body)}; result={id:ownerRecord.id};}
   else if(method==='DELETE') {if(failDelete){status=403;result={message:'denied'};} else {ownerRecord=null; result={id:record.id};}}
   else if(url.includes('owner_id=')) result=ownerRecord?[ownerRecord]:[];
   else if(url.includes('id=in.')) result=[record];
   else result=[];
 }
 return new Response(JSON.stringify(result),{status,headers:{'content-type':'application/json'}});
}, `https://example.invalid/platform/#access_token=${sessionResponse.access_token}&refresh_token=refresh&expires_in=3600&token_type=bearer&type=magiclink`);
await wait(()=>w.document.querySelector('#account-button').textContent.includes('حسابي'));
w.document.querySelector('#search-city').value='Djibouti';w.document.querySelector('#save-search').click();await wait(()=>calls.some(call=>call.url.includes('/rpc/save_property_search')));await wait(()=>w.document.querySelector('#save-search-message').textContent.includes('حُفظ'));assert.equal(JSON.parse(calls.find(call=>call.url.includes('/rpc/save_property_search')).body).city_name,'Djibouti');

w.document.querySelector('#favorites-button').click();
await wait(()=>w.document.querySelector('#favorites-button').getAttribute('aria-pressed')==='true');
await wait(()=>w.document.querySelector('[data-detail]'));
assert.ok(calls.some(call=>call.url.includes('id=in.')), 'favorites use a database query');
w.document.querySelector('[data-detail]').click();await wait(()=>calls.some(call=>call.url.includes('/rpc/record_property_engagement')&&JSON.parse(call.body).event_type==='view'));const direct=w.document.querySelector('#detail-content [data-engagement=contact]');direct.addEventListener('click',event=>event.preventDefault());direct.click();await wait(()=>calls.some(call=>call.url.includes('/rpc/record_property_engagement')&&JSON.parse(call.body).event_type==='contact'));w.document.querySelector('[data-report]').click();assert.equal(w.document.querySelector('#report-dialog').open,true);w.document.querySelector('#report-reason').value='fraud';w.document.querySelector('#report-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await wait(()=>calls.some(call=>call.url.includes('/rpc/report_property')));await wait(()=>w.document.querySelector('#report-message').textContent.includes('تم إرسال'));assert.equal(JSON.parse(calls.find(call=>call.url.includes('/rpc/report_property')).body).reason,'fraud');w.document.querySelector('[data-close=report-dialog]').click();

w.document.querySelector('#account-button').click();
await wait(()=>w.document.querySelector('[data-edit]'));
await wait(()=>w.document.querySelector('#my-listings').textContent.includes('مشاهدات مسجلة'));assert.match(w.document.querySelector('#my-listings').textContent,/نقرات تواصل مسجلة/);
await wait(()=>w.document.querySelector('#alerts-list .my-listing'));assert.equal(w.document.querySelector('#alerts-list script'),null);assert.match(w.document.querySelector('#alerts-list a').getAttribute('href'),new RegExp(record.id));w.document.querySelector('#remove-search').click();await wait(()=>calls.some(call=>call.url.includes('/rpc/remove_property_search')));await wait(()=>w.document.querySelector('#alerts-message').textContent.includes('أُلغي'));

assert.match(w.document.querySelector('#my-listings').textContent,/My actual listing/);
w.document.querySelector('[data-edit]').click();
assert.equal(w.document.querySelector('#post-dialog').open,true);
assert.equal(w.document.querySelector('#post-form [name=title]').value,'My actual listing');
const postForm=w.document.querySelector('#post-form');
assert.equal(postForm.elements.neighbourhood.tagName,'INPUT','neighbourhood is entered manually');
w.document.querySelector('#open-map').click();
assert.equal(w.document.querySelector('#property-map').hidden,false);
assert.ok(w.document.querySelector('.leaflet-container'),'map initializes only after user requests it');
assert.ok(w.document.querySelector('.leaflet-control-attribution'),'map provider attribution is present');
assert.ok(w.document.querySelector('.leaflet-marker-draggable'),'selected pin is draggable');
w.document.querySelector('#clear-location').click();
assert.equal(postForm.elements.latitude.value,'');assert.equal(postForm.elements.longitude.value,'');
let geoRequest;
Object.defineProperty(w.navigator,'geolocation',{value:{getCurrentPosition:(ok,fail,options)=>{geoRequest={ok,fail,options};}},configurable:true});
w.document.querySelector('#use-location').click();
assert.equal(w.document.querySelector('#use-location').disabled,true);
assert.equal(geoRequest.options.timeout,15000);
geoRequest.ok({coords:{latitude:11.589123,longitude:43.147321}});
assert.equal(postForm.elements.latitude.value,'11.589123');assert.equal(postForm.elements.longitude.value,'43.147321');
assert.ok(w.document.querySelector('.leaflet-marker-draggable'));
w.document.querySelector('#use-location').click();geoRequest.fail({code:1});
assert.match(w.document.querySelector('#map-message').textContent,/إذن الموقع/);
assert.equal(postForm.elements.latitude.value,'11.589123','denial keeps previous location');
w.document.querySelector('#clear-location').click();
postForm.elements.latitude.value='11.572100';
postForm.dispatchEvent(new w.Event('submit',{cancelable:true}));
assert.match(w.document.querySelector('#post-message').textContent,/معاً/);
assert.equal(calls.some(call=>call.method==='PATCH'),false,'partial coordinates must not be saved');
postForm.elements.longitude.value='43.145600';

w.document.querySelector('#post-form [name=title]').value='Updated real title';
w.document.querySelector('#post-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
await wait(()=>calls.some(call=>call.method==='PATCH'));
await wait(()=>w.document.querySelector('#post-message').textContent.includes('حفظ'));
assert.equal(ownerRecord.title,'Updated real title');
assert.equal(ownerRecord.latitude,11.5721);assert.equal(ownerRecord.longitude,43.1456);
w.document.querySelector('[data-close="post-dialog"]').click();
w.document.querySelector('#account-button').click(); await wait(()=>w.document.querySelector('[data-delete]'));
w.confirm=()=>true; w.document.querySelector('[data-delete]').click();
await wait(()=>w.document.querySelector('#account-message').textContent.includes('تعذر'));
assert.ok(ownerRecord,'failed delete must not remove listing');
failDelete=false; w.document.querySelector('[data-delete]').click();
await wait(()=>w.document.querySelector('#my-listings').textContent.includes('لم ترسل'));
assert.equal(ownerRecord,null);
w.close();
console.log('Platform smoke tests passed (mocked network, not end-to-end).');
