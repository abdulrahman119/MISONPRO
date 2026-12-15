import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync('dist/platform/index.html','utf8');
const app = fs.readFileSync('dist/platform/app.js','utf8');
const wait = async (check) => { for (let i=0;i<100;i++) { if(check()) return; await new Promise(r=>setTimeout(r,10)); } throw new Error('timed out'); };
function setup(config, fetchFn) {
  const dom = new JSDOM(html,{url:'https://example.invalid/platform/',runScripts:'outside-only'});
  const w = dom.window;
  w.MISON_CONFIG=config; w.fetch=fetchFn; w.Headers=Headers; w.Request=Request; w.Response=Response; w.TextEncoder=TextEncoder; w.TextDecoder=TextDecoder;
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;}; w.HTMLDialogElement.prototype.close=function(){this.open=false;};
  w.eval(app); return w;
}
let w=setup({},()=>{throw new Error('unexpected request');});
assert.equal(w.document.querySelector('#connection-notice').hidden,false);
assert.equal(w.document.querySelector('#signup').disabled,true);
w.document.querySelector('#language').value='fr'; w.document.querySelector('#language').dispatchEvent(new w.Event('change'));
assert.equal(w.document.documentElement.dir,'ltr');
assert.match(w.document.querySelector('#connection-notice').textContent,/base de données/);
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
assert.equal(w.document.querySelector('a[href^="tel:"]').getAttribute('href'),'tel:+25377123456');
w.document.querySelector('[data-close="detail-dialog"]').click();
w.document.querySelector('[data-fav]').click();
assert.equal(w.document.querySelector('#auth-dialog').open,true,'favorites require authentication');
w.document.querySelector('#search-city').value='Djibouti';
w.document.querySelector('#search-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
await wait(()=>requests.length>=2);
assert.match(requests.at(-1),/city=ilike/);
w.document.querySelector('#language').value='en';w.document.querySelector('#language').dispatchEvent(new w.Event('change'));
assert.equal(w.document.documentElement.dir,'ltr');
assert.match(w.document.querySelector('#auth-message').textContent,/unavailable/);
w.close();
console.log('Platform smoke tests passed (mocked network, not end-to-end).');
