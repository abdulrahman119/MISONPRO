import {createClient} from '@supabase/supabase-js';
const cfg=window.MISON_CONFIG||{},client=cfg.url&&cfg.key?createClient(cfg.url,cfg.key):null;
const $=s=>document.querySelector(s), categories={plumbing:'السباكة',electrical:'الكهرباء',cleaning:'التنظيف',painting:'الدهان',carpentry:'النجارة',air_conditioning:'التكييف',moving:'النقل',other:'خدمات أخرى'};
let session=null,listingVersion=0,myVersion=0,submitting=false,services=[],authLoading=Boolean(client&&cfg.servicesEnabled),fallbackDialog=null,previousFocus=null;
const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=String(text);if(cls)el.className=cls;return el;};
const money=n=>`${new Intl.NumberFormat('ar-DJ').format(n)} DJF`;
function safeUrl(url){try{return new URL(url).origin===new URL(cfg.url).origin;}catch{return false;}}
async function photos(items){
 if(!items.length)return;for(const s of items){s.photos=[];s.photoError=false;}
 try{const paths=await client.rpc('home_service_photo_paths',{service_ids:items.map(s=>s.id)});if(paths.error||!Array.isArray(paths.data))throw Error();if(!paths.data.length)return;
 const signed=await client.storage.from('service-photos').createSignedUrls(paths.data.map(row=>row.path),300);if(signed.error||!Array.isArray(signed.data))throw Error();const mapping=new Map(paths.data.map(row=>[row.path,row.service_id]));const byId=new Map(items.map(s=>[s.id,s]));for(const row of signed.data){const target=byId.get(mapping.get(row.path));if(!target)continue;if(!row.error&&safeUrl(row.signedUrl))target.photos.push(row.signedUrl);else target.photoError=true;}}
 catch{for(const item of items)item.photoError=true;}
}
function card(s){const el=node('article',undefined,'card');if(s.photos?.length){const img=node('img',undefined,'card-img');img.src=s.photos[0];img.alt='';img.loading='lazy';el.append(img);}else el.append(node('div','M.','placeholder'));const body=node('div',undefined,'card-body');body.append(node('span',categories[s.category]||s.category,'tag'),node('h3',s.title),node('p',`المنطقة: ${s.area} · مقدم الخدمة: ${s.provider_name}`));if(s.photoError)body.append(node('p','تعذر تحميل الصور.'));const bottom=node('div',undefined,'card-bottom'),detail=node('a','عرض التفاصيل ↗');if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s.id)){detail.href=`?service=${encodeURIComponent(s.id)}`;bottom.append(node('strong',money(s.price_djf)),detail);}else bottom.append(node('strong',money(s.price_djf)));body.append(bottom);el.append(body);return el;}
async function load(){
 const version=++listingVersion,list=$('#service-cards');list.replaceChildren();if(!client||!cfg.servicesEnabled){$('#list-message').textContent='قسم الخدمات قيد التجهيز ولم يُفعّل بعد.';return;}
 $('#list-message').textContent='جارٍ تحميل الخدمات…';const form=$('#filters'),search=form.elements.search.value.trim().replace(/[%_\\,().]/g,' '),area=form.elements.area.value.trim().replace(/[%_\\,().]/g,' ');
 let query=client.from('home_services').select('id,title,description,category,area,price_djf,provider_name,experience_years,contact_phone,created_at').eq('status','published').order('created_at',{ascending:false}).limit(48);
 if(search)query=query.ilike('title',`%${search}%`);if(area)query=query.ilike('area',`%${area}%`);if(form.elements.category.value)query=query.eq('category',form.elements.category.value);
 try{const {data,error}=await query;if(version!==listingVersion)return;if(error)throw error;services=data||[];$('#list-message').textContent=services.length?'':'لا توجد خدمات مطابقة حالياً.';services.forEach(s=>list.append(card(s)));await photos(services);if(version!==listingVersion)return;list.replaceChildren(...services.map(card));}
 catch{if(version===listingVersion)$('#list-message').textContent='تعذر تحميل الخدمات؛ حاول مجدداً لاحقاً.';}
}
function showDialog(dialog){
 if(dialog.open)return;
 if(typeof dialog.showModal==='function'){dialog.showModal();return;}
 previousFocus=document.activeElement;fallbackDialog=dialog;$('#dialog-backdrop').hidden=false;dialog.classList.add('dialog-fallback');dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('open','');dialog.querySelector('button, a, input, select, textarea')?.focus();
}
function closeDialog(dialog){
 if(!dialog.open)return;
 if(fallbackDialog===dialog){dialog.removeAttribute('open');dialog.classList.remove('dialog-fallback');dialog.removeAttribute('aria-modal');$('#dialog-backdrop').hidden=true;fallbackDialog=null;previousFocus?.focus();previousFocus=null;return;}
 if(typeof dialog.close==='function')dialog.close();
}
$('#dialog-backdrop').addEventListener('click',()=>{if(fallbackDialog&&!submitting)closeDialog(fallbackDialog);});
document.addEventListener('keydown',e=>{if(!fallbackDialog)return;if(e.key==='Escape'&&!submitting){e.preventDefault();closeDialog(fallbackDialog);return;}if(e.key!=='Tab')return;const controls=[...fallbackDialog.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')].filter(el=>el.getClientRects().length);if(!controls.length){e.preventDefault();return;}const i=controls.indexOf(document.activeElement);if((e.shiftKey&&i<=0)||(!e.shiftKey&&(i===-1||i===controls.length-1))){e.preventDefault();controls[e.shiftKey?controls.length-1:0].focus();}});
function syncFormAccess(){
 const available=Boolean(client&&cfg.servicesEnabled),ready=available&&!authLoading&&Boolean(session);
 $('#setup-hint').hidden=available;$('#auth-pending').hidden=!available||!authLoading;$('#login-hint').hidden=!available||authLoading||Boolean(session);
 $('#service-fields').disabled=!ready;$('#service-form').querySelector('[type=submit]').disabled=!ready||submitting;
}
async function showDetail(s){
 if(!s||!cfg.servicesEnabled)return;await photos([s]);const content=$('#detail-content');content.replaceChildren();const gallery=node('div',undefined,'detail-gallery');for(const url of s.photos||[]){const img=node('img');img.src=url;img.alt='صورة الخدمة';gallery.append(img);}if(gallery.childNodes.length)content.append(gallery);
 const h=node('h2',s.title,'detail-title');h.id='detail-title';content.append(h,node('span',categories[s.category]||s.category,'tag'),node('p',`المنطقة: ${s.area} · السعر الاسترشادي: ${money(s.price_djf)}`,'detail-meta'),node('p',`مقدم الخدمة: ${s.provider_name} · سنوات الخبرة: ${s.experience_years}`,'detail-meta'),node('p',s.description,'detail-description'));
 if(s.photoError)content.append(node('p','تعذر تحميل الصور.','message'));const actions=node('div',undefined,'detail-actions'),phone=String(s.contact_phone||'');if(/^\+?[0-9]{8,15}$/.test(phone)){const tel=node('a','اتصال مباشر','button');tel.href=`tel:${phone}`;actions.append(tel);const wa=/^\d{8}$/.test(phone)?`253${phone}`:/^\+[1-9]\d{7,14}$/.test(phone)?phone.slice(1):/^253\d{8}$/.test(phone)?phone:'';if(wa){const link=node('a','واتساب','outline');link.href=`https://wa.me/${wa}?text=${encodeURIComponent(`مرحباً، أرغب في الاستفسار عن خدمة ${s.title}.`)}`;link.target='_blank';link.rel='noopener noreferrer';actions.append(link);}}content.append(actions);showDialog($('#service-detail'));
}
function openForm(){$('#form-message').textContent='';syncFormAccess();showDialog($('#service-form-dialog'));}
for(const id of ['open-submit','open-submit-secondary','open-submit-third'])$(`#${id}`).addEventListener('click',openForm);
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>{if(!submitting)closeDialog(document.getElementById(b.dataset.close));}));
$('#service-form-dialog').addEventListener('cancel',e=>{if(submitting)e.preventDefault();});
$('#filters').addEventListener('submit',e=>{e.preventDefault();load();});
async function encode(file){if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<1||file.size>5242880)throw Error();const image=await createImageBitmap(file);try{if(!image.width||!image.height||image.width*image.height>40000000)throw Error();const scale=Math.min(1,2560/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));const ctx=canvas.getContext('2d');if(!ctx)throw Error();ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));if(!blob||blob.type!=='image/jpeg'||blob.size>5242880)throw Error();return blob;}finally{image.close();}}
$('#service-form').addEventListener('submit',async e=>{
 e.preventDefault();if(!client||!session||!cfg.servicesEnabled||submitting||!e.currentTarget.reportValidity())return;const form=e.currentTarget,button=form.querySelector('[type=submit]'),message=$('#form-message'),userId=session.user.id,files=[...form.elements.photos.files];
 if(files.length>6||files.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type)||!f.size||f.size>5242880)){message.textContent='اختر حتى 6 صور مدعومة، بحد 5 ميغابايت للصورة.';return;}
 submitting=true;button.disabled=true;let created=false,uncertain=false;
 try{message.textContent='جارٍ تجهيز الصور…';const images=await Promise.all(files.map(encode));if(!session||session.user.id!==userId)throw Error();const details={};for(const key of ['title','description','category','area','price_djf','provider_name','experience_years','contact_phone'])details[key]=form.elements[key].value.trim();
 const result=await client.rpc('submit_home_service',{service:details});if(result.error||!result.data)throw Error();created=true;const id=result.data;if(!/^[0-9a-f-]{36}$/i.test(id))throw Error();
 for(let i=0;i<images.length;i++){message.textContent=`جارٍ رفع الصورة ${i+1} من ${images.length}…`;const upload=await client.storage.from('service-photos').upload(`${id}/${i+1}`,images[i],{contentType:'image/jpeg',upsert:false});if(upload.error)throw upload.error;}
 const finished=await client.rpc('finish_home_service_photos',{service_id:id});if(finished.error)throw finished.error;form.reset();message.textContent='أُرسلت الخدمة بنجاح، وهي بانتظار المراجعة.';await loadMine();
 }catch{uncertain=true;message.textContent=created?'تعذر إكمال الطلب؛ تحقق من «خدماتي» وألغِ الطلب غير المكتمل قبل المحاولة مجدداً.':'تعذر تأكيد إرسال الطلب. تحقق من «خدماتي» قبل المحاولة مجدداً.';await loadMine();}
 finally{submitting=false;syncFormAccess();if(uncertain)button.disabled=true;}
});
async function loadMine(){
 const version=++myVersion,list=$('#my-service-list');list.replaceChildren();if(!client||!session||!cfg.servicesEnabled){$('#my-services').hidden=true;return;}const userId=session.user.id;$('#my-services').hidden=false;$('#my-message').textContent='جارٍ تحميل خدماتك…';
 try{const {data,error}=await client.from('home_services').select('id,title,status,photo_uploading,moderation_reason').eq('owner_id',userId).order('created_at',{ascending:false}).limit(50);if(!session||session.user.id!==userId||version!==myVersion)return;if(error)throw error;$('#my-message').textContent=data?.length?'':'لا توجد خدمات مضافة بعد.';for(const s of data||[]){const el=node('article',undefined,'my-service'),state={pending:'بانتظار المراجعة',published:'منشورة',rejected:'مرفوضة',blocked:'محظورة',deleting:'جارٍ الحذف'};el.append(node('h3',s.title),node('p',`${state[s.status]||s.status}${s.photo_uploading?' · رفع الصور غير مكتمل':''}`));if(s.moderation_reason)el.append(node('p',`السبب: ${s.moderation_reason}`));if(s.status==='pending'&&s.photo_uploading){const b=node('button','إلغاء الطلب غير المكتمل','outline');b.type='button';b.addEventListener('click',()=>discard(s.id,b));el.append(b);}list.append(el);}}
 catch{if(session&&session.user.id===userId&&version===myVersion)$('#my-message').textContent='تعذر تحميل خدماتك.';}
}
async function discard(id,button){if(!session||submitting||!confirm('سيُحذف الطلب غير المكتمل وصوره نهائياً. متابعة؟'))return;button.disabled=true;try{const paths=Array.from({length:6},(_,i)=>`${id}/${i+1}`),removed=await client.storage.from('service-photos').remove(paths);if(removed.error)throw removed.error;const result=await client.rpc('discard_home_service',{service_id:id});if(result.error)throw result.error;await loadMine();}catch{$('#my-message').textContent='تعذر إلغاء الطلب. ربما حُذفت بعض الصور؛ تحقق ثم أعد المحاولة.';button.disabled=false;}}
if(client&&cfg.servicesEnabled){client.auth.getSession().then(({data,error})=>{if(!error)session=data.session;authLoading=false;syncFormAccess();loadMine();}).catch(()=>{authLoading=false;syncFormAccess();});client.auth.onAuthStateChange((_event,s)=>{session=s;authLoading=false;syncFormAccess();if(!session){myVersion++;$('#my-service-list').replaceChildren();$('#my-services').hidden=true;}else setTimeout(loadMine,0);});}
else syncFormAccess();
load().then(async()=>{const id=new URLSearchParams(location.search).get('service');if(!client||!cfg.servicesEnabled||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id||''))return;let item=services.find(s=>s.id===id);if(!item){const {data,error}=await client.from('home_services').select('id,title,description,category,area,price_djf,provider_name,experience_years,contact_phone,created_at').eq('status','published').eq('id',id).maybeSingle();if(!error)item=data;}if(item)showDetail(item);else $('#list-message').textContent='الخدمة غير متاحة أو تعذر تحميلها.';}).catch(()=>{$('#list-message').textContent='تعذر تحميل تفاصيل الخدمة.';});
