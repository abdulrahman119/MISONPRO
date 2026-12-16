import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM, VirtualConsole} from 'jsdom';

const html=fs.readFileSync('dist/platform/index.html','utf8');
const app=fs.readFileSync('dist/platform/app.js','utf8');
const wait=async predicate=>{for(let i=0;i<200;i++){if(predicate())return;await new Promise(r=>setTimeout(r,10));}throw new Error('Timed out');};
const user={id:'3026d4d5-ad98-411e-a144-0c4bd109729f',email:'person@example.invalid',aud:'authenticated',role:'authenticated'};
const part=Buffer.from(JSON.stringify({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url');
const token=`eyJhbGciOiJIUzI1NiJ9.${part}.signature`;
const authSession={access_token:token,refresh_token:'test-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const redirect='https://preview.example.invalid/platform/';
const calls=[];
const windows=[];
let passwordUpdated=false, allowCurrentPassword=false, resetFails=false;
function setup(url='https://preview.example.invalid/platform/', enabled=true){
 const console=new VirtualConsole();console.on('jsdomError',error=>{throw error;});
 const dom=new JSDOM(html,{url,runScripts:'outside-only',virtualConsole:console}); const w=dom.window;
 w.MISON_CONFIG={url:'https://example.supabase.co',key:'sb_publishable_example',signupEnabled:enabled,passwordResetEnabled:enabled,authRedirectUrl:enabled?redirect:''};
 w.Headers=Headers;w.Request=Request;w.Response=Response;w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;}; w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
 w.fetch=async(input,init={})=>{const url=String(input),method=init.method||'GET';calls.push({url,method,body:init.body}); let status=200,result={};
  if(url.includes('/auth/v1/signup')) result={user:{...user,identities:[]},session:null};
  else if(url.includes('/auth/v1/recover')) {if(resetFails){status=429;result={message:'rate limit'};}}
  else if(url.includes('/auth/v1/token')) {if(allowCurrentPassword)result=authSession;else {status=400;result={message:'invalid credentials'};}}
  else if(url.includes('/auth/v1/user') && method==='PUT'){passwordUpdated=true;result=user;}
  else if(url.includes('/auth/v1/user')) result=user;
  else if(url.includes('/rest/v1/')) result=[];
  return new Response(JSON.stringify(result),{status,headers:{'content-type':'application/json'}});
 };
 windows.push(w); w.eval(app);return w;
}
function submit(w,selector){w.document.querySelector(selector).dispatchEvent(new w.Event('submit',{cancelable:true}));}
let w=setup(undefined,false);
assert.equal(w.document.querySelector('#signup').disabled,true);
assert.equal(w.document.querySelector('#forgot-password').disabled,true);

w=setup();
w.document.querySelector('#account-button').click();
let form=w.document.querySelector('#auth-form');form.elements.email.value=user.email;form.elements.password.value='valid-passphrase';
w.document.querySelector('#signup').click();
await wait(()=>calls.some(c=>c.url.includes('/auth/v1/signup')));
await wait(()=>w.document.querySelector('#auth-message').textContent.includes('بريدك'));
assert.equal(new URL(calls.find(c=>c.url.includes('/auth/v1/signup')).url).searchParams.get('redirect_to'),redirect);
assert.equal(form.elements.password.value,'');
w.document.querySelector('#forgot-password').click();
assert.equal(w.document.querySelector('#reset-request-dialog').open,true);
submit(w,'#reset-request-form');
await wait(()=>w.document.querySelector('#reset-message').textContent.includes('إذا كان'));
assert.equal(new URL(calls.find(c=>c.url.includes('/auth/v1/recover')).url).searchParams.get('redirect_to'),redirect);
resetFails=true;submit(w,'#reset-request-form');await wait(()=>w.document.querySelector('#reset-message').textContent.includes('تعذر'));resetFails=false;
w.document.querySelector('[data-close="reset-request-dialog"]').click();
w.document.querySelector('#account-button').click();form=w.document.querySelector('#auth-form');form.elements.email.value=user.email;form.elements.password.value='valid-passphrase';allowCurrentPassword=true;submit(w,'#auth-form');
await wait(()=>w.document.querySelector('#account-button').textContent.includes('حسابي'));
w.document.querySelector('#account-button').click();w.document.querySelector('#change-password').click();
let passwordForm=w.document.querySelector('#password-form');passwordForm.elements.current_password.value='incorrect';passwordForm.elements.new_password.value='new-passphrase';passwordForm.elements.confirm_password.value='different';
submit(w,'#password-form');assert.match(w.document.querySelector('#password-message').textContent,/غير متطابقتين/);assert.equal(passwordUpdated,false);
passwordForm.elements.confirm_password.value='new-passphrase';allowCurrentPassword=false;submit(w,'#password-form');await wait(()=>w.document.querySelector('#password-message').textContent.includes('تعذر'));assert.equal(passwordUpdated,false);
allowCurrentPassword=true;submit(w,'#password-form');await wait(()=>passwordUpdated);await wait(()=>!w.document.querySelector('#password-dialog').open);
assert.equal(passwordForm.elements.new_password.value,'');
w.document.querySelector('#account-button').click();
w.document.querySelector('#sign-out-others').click();
await wait(()=>calls.some(c=>c.url.includes('/auth/v1/logout?scope=others')));
await wait(()=>w.document.querySelector('#account-security-message').textContent.includes('الأجهزة الأخرى'));

// Implicit recovery token: Supabase emits PASSWORD_RECOVERY after reading the link fragment.
passwordUpdated=false;
w=setup(`https://preview.example.invalid/platform/#access_token=${token}&refresh_token=test-refresh&expires_in=3600&token_type=bearer&type=recovery`);
await wait(()=>w.document.querySelector('#password-dialog').open);
assert.equal(w.document.querySelector('#current-password-label').hidden,true);
assert.match(fs.readFileSync('dist/platform/style.css','utf8'), /dialog form label\[hidden\]\s*\{\s*display\s*:\s*none\s*\}/);
passwordForm=w.document.querySelector('#password-form');passwordForm.elements.new_password.value='recovered-passphrase';passwordForm.elements.confirm_password.value='recovered-passphrase';
submit(w,'#password-form');await wait(()=>passwordUpdated);await wait(()=>!w.document.querySelector('#password-dialog').open);
assert.equal(w.sessionStorage.getItem('mison:passwordRecovery'),null);
assert.match(w.document.querySelector('#auth-status').textContent,/تم تغيير/);
const expired=setup('https://preview.example.invalid/platform/#error=access_denied&error_code=otp_expired');
assert.equal(expired.location.hash,'');
assert.match(expired.document.querySelector('#auth-status').textContent,/انتهت صلاحيته/);

await new Promise(r=>setTimeout(r,50)); windows.forEach(w=>w.close());
console.log('Authentication UI tests passed (mocked network, not end-to-end).');
