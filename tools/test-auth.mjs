import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM, VirtualConsole} from 'jsdom';
import {build} from 'esbuild';
import path from 'node:path';

const html=fs.readFileSync('dist/platform/index.html','utf8');
const app=fs.readFileSync('dist/platform/app.js','utf8');
// Keep the real SDK URL generation but suppress browser navigation in jsdom.
const bundled=await build({entryPoints:['platform/main.js'],bundle:true,write:false,platform:'browser',format:'iife',plugins:[{name:'intercept-oauth',setup(b){
 b.onResolve({filter:/^@supabase\/supabase-js$/},()=>({path:'wrapper',namespace:'test-oauth'}));
 b.onLoad({filter:/.*/,namespace:'test-oauth'},()=>({contents:`import {createClient as real} from ${JSON.stringify(path.resolve('node_modules/@supabase/supabase-js/dist/index.mjs'))};
 export function createClient(...args) { const client=real(...args); const original=client.auth.signInWithOAuth.bind(client.auth);
 client.auth.signInWithOAuth=async opts=>{window.oauthCalls.push(opts); if(window.oauthDelay) await new Promise(resolve=>setTimeout(resolve,30)); if(window.oauthFails) return {error:new Error('oauth failed')};
 const result=await original({...opts,options:{...opts.options,skipBrowserRedirect:true}}); window.oauthUrls.push(result.data.url); return result;}; return client;}`,loader:'js',resolveDir:process.cwd()}));
}}]});
const instrumentedApp=bundled.outputFiles[0].text;
const wait=async predicate=>{for(let i=0;i<200;i++){if(predicate())return;await new Promise(r=>setTimeout(r,10));}throw new Error('Timed out');};
const user={id:'3026d4d5-ad98-411e-a144-0c4bd109729f',email:'person@example.invalid',aud:'authenticated',role:'authenticated'};
const part=Buffer.from(JSON.stringify({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url');
const token=`eyJhbGciOiJIUzI1NiJ9.${part}.signature`;
const authSession={access_token:token,refresh_token:'test-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const redirect='https://preview.example.invalid/platform/';
const calls=[];
const windows=[];
let passwordUpdated=false, allowCurrentPassword=false, otpFails=false;
function setup(url='https://preview.example.invalid/platform/', enabled=true, social=false, overrides={}){
 const console=new VirtualConsole();console.on('jsdomError',error=>{throw error;});
 const dom=new JSDOM(html,{url,runScripts:'outside-only',virtualConsole:console}); const w=dom.window;
 w.MISON_CONFIG={url:'https://example.supabase.co',key:'sb_publishable_example',signupEnabled:enabled,passwordResetEnabled:enabled,authRedirectUrl:enabled?redirect:'',googleEnabled:social,facebookEnabled:social,microsoftEnabled:social,...overrides};
 w.oauthCalls=[];w.oauthUrls=[];
 if(overrides.turnstileSiteKey){w.widgets={};w.turnstile={render(el,opts){w.widgets[el.id]=opts;return el.id;},reset(id){w.widgets[id]?.['expired-callback']();}};}
 w.Headers=Headers;w.Request=Request;w.Response=Response;w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;}; w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
 w.fetch=async(input,init={})=>{const url=String(input),method=init.method||'GET';calls.push({url,method,body:init.body}); let status=200,result={};
  if(url.includes('/auth/v1/otp')) {if(otpFails){status=429;result={message:'rate limit'};}}
  else if(url.includes('/auth/v1/token')) {if(allowCurrentPassword)result=authSession;else {status=400;result={message:'invalid credentials'};}}
  else if(url.includes('/auth/v1/user') && method==='PUT'){passwordUpdated=true;result=user;}
  else if(url.includes('/auth/v1/user')) result=user;
  else if(url.includes('/rest/v1/')) result=[];
  return new Response(JSON.stringify(result),{status,headers:{'content-type':'application/json'}});
 };
 windows.push(w); w.eval(social ? instrumentedApp : app);return w;
}
function submit(w,selector){w.document.querySelector(selector).dispatchEvent(new w.Event('submit',{cancelable:true}));}
let w=setup(undefined,false);
assert.equal(w.document.querySelector('#auth-form [type=submit]').disabled,true);
assert.equal(w.document.querySelector('#auth-form input[type=password]'),null);
assert.equal(w.document.querySelector('.social-signins').hidden,false,'Google sign-in is visible');
assert.equal(w.document.querySelector('#google-status').hidden,false,'unconfigured Google shows an explanation');
assert.equal(w.document.querySelector('.email-alternative').open,false,'email is an optional fallback');
assert.equal(w.document.querySelector('#change-password').hidden,true,'password management is not shown in the simplified account');
assert.ok(w.document.querySelector('#auth-form input[type=email]'));
assert.equal(w.document.querySelector('#signup'),null);
assert.equal(w.document.querySelector('#forgot-password'),null);
assert.equal(w.document.querySelector('#google-signin').disabled,true);
assert.equal(w.document.querySelector('#facebook-signin').disabled,true);
assert.equal(w.document.querySelector('#facebook-status').hidden,false,'unconfigured Facebook shows an explanation');
assert.equal(w.document.querySelector('#microsoft-signin').disabled,true);
w.document.querySelector('#auth-form [name=email]').value=user.email;submit(w,'#auth-form');
await new Promise(r=>setTimeout(r,30));
assert.equal(calls.some(c=>c.url.includes('/auth/v1/otp')),false,'disabled email login cannot send requests');

w=setup();
w.document.querySelector('#account-button').click();
let form=w.document.querySelector('#auth-form');form.elements.email.value=user.email;
submit(w,'#auth-form'); submit(w,'#auth-form');
await wait(()=>w.document.querySelector('#auth-message').textContent.includes('إذا أمكن'));
assert.equal(calls.filter(c=>c.url.includes('/auth/v1/otp')).length,1,'duplicate requests are blocked while sending');
const otp=calls.find(c=>c.url.includes('/auth/v1/otp'));
assert.ok(otp,'magic link endpoint must be used');
assert.equal(new URL(otp.url).searchParams.get('redirect_to'),redirect);
const body=JSON.parse(otp.body);
assert.equal(body.email,user.email);assert.equal(body.create_user,true);
assert.equal(Object.hasOwn(body,'password'),false);
assert.equal(w.document.querySelector('#auth-dialog').open,true,'requesting a link does not authenticate the user');
assert.equal(calls.some(c=>c.url.includes('/auth/v1/token')),false,'no password token is sent for login');
otpFails=true;submit(w,'#auth-form');await wait(()=>w.document.querySelector('#auth-message').textContent.includes('تعذّر'));otpFails=false;

// Global Supabase CAPTCHA must not lock administrators out of the email login.
const protectedAuth=setup(undefined,true,false,{turnstileSiteKey:'site_key_example'});
protectedAuth.document.querySelector('#account-button').click();
protectedAuth.document.querySelector('.email-alternative').open=true;
await wait(()=>protectedAuth.widgets['auth-captcha']);
protectedAuth.document.querySelector('#auth-form').elements.email.value=user.email;
const beforeOtp=calls.filter(c=>c.url.includes('/auth/v1/otp')).length;
submit(protectedAuth,'#auth-form');assert.match(protectedAuth.document.querySelector('#auth-message').textContent,/التحقق الأمني/);
assert.equal(calls.filter(c=>c.url.includes('/auth/v1/otp')).length,beforeOtp);
protectedAuth.widgets['auth-captcha'].callback('admin-captcha-token');submit(protectedAuth,'#auth-form');
await wait(()=>calls.filter(c=>c.url.includes('/auth/v1/otp')).length===beforeOtp+1);
assert.equal(JSON.parse(calls.filter(c=>c.url.includes('/auth/v1/otp')).at(-1).body).gotrue_meta_security.captcha_token,'admin-captcha-token');
await wait(()=>protectedAuth.document.querySelector('#auth-message').textContent.includes('إذا أمكن'));
submit(protectedAuth,'#auth-form');assert.match(protectedAuth.document.querySelector('#auth-message').textContent,/التحقق الأمني/,'used token is cleared');

// Password reauthentication also sends the CAPTCHA token when enabled.
const protectedPassword=setup(`https://preview.example.invalid/platform/#access_token=${token}&refresh_token=test-refresh&expires_in=3600&token_type=bearer&type=magiclink`,true,false,{turnstileSiteKey:'site_key_example'});
await wait(()=>protectedPassword.document.querySelector('#account-button').textContent.includes('حسابي'));
protectedPassword.document.querySelector('#account-button').click();protectedPassword.document.querySelector('#change-password').click();
await wait(()=>protectedPassword.widgets['password-captcha']);
const secureForm=protectedPassword.document.querySelector('#password-form');secureForm.elements.current_password.value='existing';secureForm.elements.new_password.value='new-passphrase';secureForm.elements.confirm_password.value='new-passphrase';
const beforePasswordCalls=calls.filter(c=>c.url.includes('/auth/v1/token')).length;
submit(protectedPassword,'#password-form');assert.match(protectedPassword.document.querySelector('#password-message').textContent,/التحقق الأمني/);
assert.equal(calls.filter(c=>c.url.includes('/auth/v1/token')).length,beforePasswordCalls);
protectedPassword.widgets['password-captcha'].callback('password-captcha-token');allowCurrentPassword=true;submit(protectedPassword,'#password-form');
await wait(()=>calls.filter(c=>c.url.includes('/auth/v1/token')).length===beforePasswordCalls+1);
assert.equal(JSON.parse(calls.filter(c=>c.url.includes('/auth/v1/token')).at(-1).body).gotrue_meta_security.captcha_token,'password-captcha-token');
await wait(()=>!protectedPassword.document.querySelector('#password-dialog').open);allowCurrentPassword=false;passwordUpdated=false;

// Each provider is independently gated, so enabling Facebook cannot expose Google.
const facebookOnly=setup(undefined,true,true,{googleEnabled:false,facebookEnabled:true});
assert.equal(facebookOnly.document.querySelector('#google-signin').disabled,true);
assert.equal(facebookOnly.document.querySelector('#google-status').hidden,false);
assert.equal(facebookOnly.document.querySelector('#facebook-signin').disabled,false);
assert.equal(facebookOnly.document.querySelector('#facebook-status').hidden,true);

// OAuth uses the real SDK's authorize URL builder; no external login is performed.
const social=setup(undefined,true,true);
assert.equal(social.document.querySelector('#google-signin').disabled,false);
assert.equal(social.document.querySelector('.social-signins').hidden,false);
assert.equal(social.document.querySelector('#google-status').hidden,true);
assert.equal(social.document.querySelector('#facebook-signin').disabled,false);
assert.equal(social.document.querySelector('#facebook-status').hidden,true);
social.oauthDelay=true;
social.document.querySelector('#google-signin').click();social.document.querySelector('#facebook-signin').click();
await wait(()=>social.oauthUrls.length===1);
assert.equal(social.oauthCalls.length,1,'concurrent provider attempts are blocked');
social.oauthDelay=false;
let oauthUrl=new URL(social.oauthUrls[0]);
assert.equal(oauthUrl.pathname,'/auth/v1/authorize');
assert.equal(oauthUrl.searchParams.get('provider'),'google');
assert.equal(oauthUrl.searchParams.get('redirect_to'),redirect);
assert.equal(oauthUrl.searchParams.get('prompt'),'select_account');
social.document.querySelector('#facebook-signin').click();
await wait(()=>social.oauthUrls.length===2);
oauthUrl=new URL(social.oauthUrls[1]);
assert.equal(oauthUrl.searchParams.get('provider'),'facebook');
assert.equal(oauthUrl.searchParams.get('redirect_to'),redirect);
assert.equal(oauthUrl.searchParams.has('prompt'),false);
social.document.querySelector('#microsoft-signin').click();
await wait(()=>social.oauthUrls.length===3);
oauthUrl=new URL(social.oauthUrls[2]);
assert.equal(oauthUrl.searchParams.get('provider'),'azure');
assert.equal(oauthUrl.searchParams.get('scopes'),'email');
assert.equal(oauthUrl.searchParams.get('redirect_to'),redirect);
social.oauthFails=true;social.document.querySelector('#google-signin').click();
await wait(()=>social.document.querySelector('#social-message').textContent.includes('تعذر'));
assert.equal(social.document.querySelector('#google-signin').disabled,false);
const returned=setup(`https://preview.example.invalid/platform/#access_token=${token}&refresh_token=test-refresh&expires_in=3600&token_type=bearer&type=oauth`);
await wait(()=>returned.document.querySelector('#account-button').textContent.includes('حسابي'));
assert.match(returned.document.querySelector('#auth-status').textContent,/تم تسجيل الدخول/);

// The browser returns with a magic-link session; existing and new users use the same callback.
w=setup(`https://preview.example.invalid/platform/#access_token=${token}&refresh_token=test-refresh&expires_in=3600&token_type=bearer&type=magiclink`);
await wait(()=>w.document.querySelector('#account-button').textContent.includes('حسابي'));
assert.match(w.document.querySelector('#auth-status').textContent,/تم تسجيل الدخول/);
const newlyConfirmed=setup(`https://preview.example.invalid/platform/#access_token=${token}&refresh_token=test-refresh&expires_in=3600&token_type=bearer&type=signup`);
await wait(()=>newlyConfirmed.document.querySelector('#account-button').textContent.includes('حسابي'));
assert.match(newlyConfirmed.document.querySelector('#auth-status').textContent,/تم تسجيل الدخول/);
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
