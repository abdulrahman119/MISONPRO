import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM,VirtualConsole} from 'jsdom';
const html=fs.readFileSync('dist/platform/index.html','utf8'), app=fs.readFileSync('dist/platform/app.js','utf8');
const wait=async f=>{for(let i=0;i<300;i++){if(f())return;await new Promise(r=>setTimeout(r,10));}throw new Error('photo test timed out');};
const id='3026d4d5-ad98-411e-a144-0c4bd109729f',user={id,email:'owner@example.invalid',aud:'authenticated',role:'authenticated'};
const jwt=Buffer.from(JSON.stringify({sub:id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url');
let calls=[],failUpload=false;
const virtualConsole=new VirtualConsole();virtualConsole.on('jsdomError',err=>{throw err;});
const dom=new JSDOM(html,{url:`https://example.invalid/platform/#access_token=eyJhbGciOiJIUzI1NiJ9.${jwt}.signature&refresh_token=refresh&expires_in=3600&token_type=bearer&type=magiclink`,runScripts:'outside-only',virtualConsole});const w=dom.window;
w.MISON_CONFIG={url:'https://example.supabase.co',key:'sb_publishable_example'};w.Headers=Headers;w.Request=Request;w.Response=Response;w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};w.HTMLElement.prototype.scrollIntoView=function(){};
w.createImageBitmap=async()=>({width:100,height:100,close(){}});w.HTMLCanvasElement.prototype.getContext=()=>({fillRect(){},drawImage(){}});w.HTMLCanvasElement.prototype.toBlob=fn=>fn(new w.Blob(['pixels'],{type:'image/jpeg'}));
w.fetch=async(input,init={})=>{let url=String(input),method=init.method||'GET',result={},status=200;calls.push({url,method,body:init.body});
 if(url.includes('/auth/v1/user'))result=user;
 else if(url.includes('/rest/v1/rpc/property_photo_paths'))result=[];
 else if(url.includes('/rest/v1/rpc/finish_property_photos'))result=null;
 else if(url.includes('/rest/v1/properties')&&method==='POST')result={id};
 else if(url.includes('/rest/v1/properties'))result=[];
 else if(url.includes('/rest/v1/property_favorites'))result=[];
 else if(url.includes('/storage/v1/object/property-photos/')&&method==='POST'){if(failUpload){status=500;result={message:'upload failed'};}else result={Key:'property-photos/test'};}
 return new Response(JSON.stringify(result),{status,headers:{'content-type':'application/json'}});
};
w.eval(app);await wait(()=>w.document.querySelector('#account-button').textContent.includes('حسابي'));
function begin(){w.document.querySelector('#owner-post').click();const form=w.document.querySelector('#post-form');for(const [k,v] of Object.entries({title:'A beautiful property',description:'A property with enough description for testing.',price_djf:'10000',city:'Djibouti',district:'Centre',contact_phone:'+25377123456'}))form.elements[k].value=v;return form;}
const select=(files)=>{Object.defineProperty(w.document.querySelector('#photo-input'),'files',{value:files,configurable:true});w.document.querySelector('#photo-input').dispatchEvent(new w.Event('change'));};
let form=begin();select(Array.from({length:9},()=>new w.File(['x'],'a.jpg',{type:'image/jpeg'})));form.dispatchEvent(new w.Event('submit',{cancelable:true}));assert.match(w.document.querySelector('#post-message').textContent,/8/);assert.equal(calls.some(c=>c.method==='POST'&&c.url.includes('/rest/v1/properties')),false);
select([new w.File(['abc'],'one.png',{type:'image/png'}),new w.File(['def'],'two.webp',{type:'image/webp'})]);
assert.equal(w.document.querySelectorAll('.photo-item').length,2);assert.match(w.document.querySelector('#photo-count').textContent,/2 \/ 8/);
select([new w.File(['ghi'],'three.jpg',{type:'image/jpeg'})]);assert.equal(w.document.querySelectorAll('.photo-item').length,3,'additional selections are accumulated');
w.document.querySelectorAll('.photo-remove')[1].click();assert.equal(w.document.querySelectorAll('.photo-item').length,2,'individual photos can be removed');assert.ok(w.document.querySelector('.photo-item:first-child .photo-order'),'first photo is the cover');
form.elements.description.dispatchEvent(new w.Event('input',{bubbles:true}));assert.match(w.document.querySelector('#description-count').textContent,/10000/);assert.notEqual(w.document.querySelector('#post-progress-bar').style.width,'0%');
form.dispatchEvent(new w.Event('submit',{cancelable:true}));
await wait(()=>w.document.querySelector('#post-message').textContent.includes('بنجاح'));
const inserted=calls.find(c=>c.url.includes('/rest/v1/properties')&&c.method==='POST');assert.equal(JSON.parse(inserted.body).photo_uploading,true);assert.equal('photos' in JSON.parse(inserted.body),false);
assert.equal(calls.filter(c=>c.url.includes('/storage/v1/object/property-photos/')&&c.method==='POST').length,2);
assert.ok(calls.find(c=>c.url.includes('/rpc/finish_property_photos')),'completion happens after uploads');
w.document.querySelector('[data-close="post-dialog"]').click();failUpload=true;calls=[];form=begin();select([new w.File(['abc'],'one.jpg',{type:'image/jpeg'})]);form.dispatchEvent(new w.Event('submit',{cancelable:true}));
await wait(()=>w.document.querySelector('#post-message').textContent.includes('تعذر تأكيد رفع الصور'));
assert.equal(calls.some(c=>c.url.includes('/rpc/finish_property_photos')),false,'failed upload must not finalize');assert.equal(form.querySelector('[type=submit]').disabled,true,'failed submission cannot be duplicated accidentally');
w.close();console.log('Photo submission tests passed (mocked network and image processing).');
// Published covers and galleries use short-lived signed URLs, not public bucket URLs.
const pub=new JSDOM(html,{url:'https://example.invalid/platform/',runScripts:'outside-only',virtualConsole:new VirtualConsole()});const v=pub.window;
v.MISON_CONFIG={url:'https://example.supabase.co',key:'sb_publishable_example'};v.Headers=Headers;v.Request=Request;v.Response=Response;v.TextEncoder=TextEncoder;v.TextDecoder=TextDecoder;
v.HTMLDialogElement.prototype.showModal=function(){this.open=true;};v.HTMLDialogElement.prototype.close=function(){this.open=false;};v.HTMLElement.prototype.scrollIntoView=function(){};
let publicCalls=[], signCount=0;
v.fetch=async(input,init={})=>{const url=String(input);publicCalls.push(url);let data={};
 if(url.includes('/rest/v1/properties'))data=[{id,title:'Test listing',description:'Description of property',property_type:'apartment',transaction_type:'rent',price_djf:10000,city:'Djibouti',district:'Centre',contact_phone:'+25377123456'}];
 else if(url.includes('/rest/v1/rpc/property_photo_paths'))data=[{property_id:id,path:id+'/1'},{property_id:id,path:id+'/2'}];
 else if(url.includes('/storage/v1/object/sign/property-photos')){signCount++;data=[1,2].map(n=>({path:id+'/'+n,error:null,signedURL:'/object/sign/property-photos/'+id+'/'+n+'?token=test'+signCount}));}
 return new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
};
v.eval(app);await wait(()=>v.document.querySelector('.card-photo'));assert.match(v.document.querySelector('.card-photo').src,/token=test/);v.document.querySelector('[data-detail]').click();await wait(()=>v.document.querySelectorAll('.detail-gallery img').length===2);assert.ok(publicCalls.some(url=>url.includes('/object/sign/property-photos')));
// Returning to a long-open tab refreshes expiring cover links without losing focused controls.
v.document.querySelector('[data-close=detail-dialog]').click();v.document.querySelector('[data-fav]').focus();
const previousSigns=publicCalls.filter(url=>url.includes('/object/sign/property-photos')).length;
const now=v.Date.now();v.Date.now=()=>now+241000;Object.defineProperty(v.document,'hidden',{configurable:true,value:false});v.document.dispatchEvent(new v.Event('visibilitychange'));
await wait(()=>publicCalls.filter(url=>url.includes('/object/sign/property-photos')).length>previousSigns);await wait(()=>v.document.querySelector('.card-photo')?.src.includes('token=test2'));assert.equal(v.document.activeElement.dataset.fav,id,'focused favorite survives refresh');v.close();
console.log('Published photo gallery tests passed (mocked network).');
