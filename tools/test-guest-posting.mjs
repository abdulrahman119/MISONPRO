import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM, VirtualConsole} from 'jsdom';
const html=fs.readFileSync('dist/platform/index.html','utf8'), app=fs.readFileSync('dist/platform/app.js','utf8');
const wait=async f=>{for(let i=0;i<200;i++){if(f())return;await new Promise(r=>setTimeout(r,10));}throw new Error('guest test timed out');};
const id='3026d4d5-ad98-411e-a144-0c4bd109729f';
const jwt=Buffer.from(JSON.stringify({sub:id,role:'authenticated',is_anonymous:true,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url');
const user={id,aud:'authenticated',role:'authenticated',is_anonymous:true};
const session={access_token:`eyJhbGciOiJIUzI1NiJ9.${jwt}.signature`,refresh_token:'refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
async function run(fail=false){
 const vc=new VirtualConsole();vc.on('jsdomError',e=>{throw e;});
 const w=new JSDOM(html,{url:'https://example.invalid/platform/',runScripts:'outside-only',virtualConsole:vc}).window;
 w.MISON_CONFIG={url:'https://example.supabase.co',key:'sb_publishable_example',guestPostingEnabled:true,turnstileSiteKey:'site_key_example'};
 const widgets={};w.turnstile={render(el,opts){widgets[el.id]=opts;return el.id;},reset(id){widgets[id]?.['expired-callback']();}};
 Object.assign(w,{Headers,Request,Response,TextEncoder,TextDecoder});
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};w.HTMLElement.prototype.scrollIntoView=function(){};
 w.createImageBitmap=async()=>({width:100,height:100,close(){}});w.HTMLCanvasElement.prototype.getContext=()=>({fillRect(){},drawImage(){}});w.HTMLCanvasElement.prototype.toBlob=fn=>fn(new w.Blob(['image'],{type:'image/jpeg'}));
 const calls=[];w.fetch=async(input,init={})=>{const url=String(input),method=init.method||'GET';calls.push({url,method,body:init.body});let status=200,result={};
  if(url.includes('/auth/v1/signup')) {if(fail){status=400;result={message:'disabled'};} else result=session;}
  else if(url.includes('/auth/v1/user'))result=user;
  else if(url.includes('/rest/v1/rpc/finish_property_photos'))result=null;
  else if(url.includes('/rest/v1/rpc/property_photo_paths'))result=[];
  else if(url.includes('/rest/v1/properties')&&method==='POST')result={id};
  else if(url.includes('/rest/v1/properties'))result=[];
  else if(url.includes('/storage/v1/object/property-photos/'))result={Key:'property-photos/test'};
  return new Response(JSON.stringify(result),{status,headers:{'content-type':'application/json'}});
 };
 w.eval(app);w.document.querySelector('#post-button').click();assert.equal(w.document.querySelector('#post-dialog').open,true);assert.equal(w.document.querySelector('#auth-dialog').open,false);
 assert.equal(calls.some(c=>c.url.includes('/auth/v1/signup')),false,'opening form does not create a session');
 const form=w.document.querySelector('#post-form');for(const [k,v] of Object.entries({title:'Property test title',description:'A detailed property description for testing.',price_djf:'10000',city:'Djibouti',district:'Centre',contact_phone:'+25377123456'}))form.elements[k].value=v;
 Object.defineProperty(w.document.querySelector('#photo-input'),'files',{value:[new w.File(['x'],'a.jpg',{type:'image/jpeg'})],configurable:true});w.document.querySelector('#photo-input').dispatchEvent(new w.Event('change'));
 await wait(()=>widgets['post-captcha']);
 form.dispatchEvent(new w.Event('submit',{cancelable:true}));await wait(()=>w.document.querySelector('#post-message').textContent.includes('التحقق الأمني'));assert.equal(calls.some(c=>c.url.includes('/auth/v1/signup')),false,'no anonymous login without a CAPTCHA token');
 widgets['post-captcha'].callback('captcha-token');
 form.dispatchEvent(new w.Event('submit',{cancelable:true}));form.dispatchEvent(new w.Event('submit',{cancelable:true}));
 if(fail){await wait(()=>w.document.querySelector('#post-message').textContent.includes('تعذر بدء'));assert.equal(calls.some(c=>c.url.includes('/rest/v1/properties')&&c.method==='POST'),false);}
 else {await wait(()=>w.document.querySelector('#post-message').textContent.includes('بنجاح'));assert.equal(calls.filter(c=>c.url.includes('/auth/v1/signup')).length,1);assert.equal(JSON.parse(calls.find(c=>c.url.includes('/auth/v1/signup')).body).gotrue_meta_security.captcha_token,'captcha-token');const insert=calls.find(c=>c.url.includes('/rest/v1/properties')&&c.method==='POST');assert.equal(JSON.parse(insert.body).photo_uploading,true);assert.ok(calls.some(c=>c.url.includes('/storage/v1/object/property-photos/')));assert.ok(calls.some(c=>c.url.includes('/rpc/finish_property_photos')));}
 w.close();
}
await run();await run(true);console.log('Guest posting tests passed (simulated Supabase, not end-to-end).');
