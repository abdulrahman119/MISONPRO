import {createClient} from '@supabase/supabase-js';
const config=window.MISON_CONFIG||{};
const client=config.url&&config.key?createClient(config.url,config.key):null;
const $=s=>document.querySelector(s);
const guard=$('#guard'), dashboard=$('#dashboard'), message=$('#message');
const labels={pending:'قيد المراجعة',published:'منشور',rejected:'مرفوض',hidden:'مخفي',blocked:'محظور'};
let authorized=false,busy=false,listingOffset=0,userOffset=0,reportsOffset=0,listings=[],users=[],listingVersion=0,userVersion=0,reportsVersion=0;
function node(tag,value,className){const el=document.createElement(tag);if(value!==undefined)el.textContent=value;if(className)el.className=className;return el;}
function button(label,className,action,disabled=false){const el=node('button',label,className);el.type='button';el.disabled=disabled||busy;el.addEventListener('click',action);return el;}
function status(text){message.textContent=text||'';}
function debounce(fn,delay=300){let timer;return()=>{clearTimeout(timer);timer=setTimeout(fn,delay);};}
function setPager(kind,offset,count,limit){$(`#${kind}-prev`).disabled=offset===0||busy;$(`#${kind}-next`).disabled=count<limit||busy;$(`#${kind}-page`).textContent=`${Math.floor(offset/limit)+1}`;}
function safeSignedUrl(value){try{return new URL(value).origin===new URL(config.url).origin;}catch{return false;}}
async function checkAccess(){
 if(!client){guard.textContent='الاتصال غير مهيأ في هذه النسخة. لا يمكن فتح لوحة الإدارة.';return;}
 try{
  const {data,error}=await client.auth.getSession();
  if(error)throw error;
  if(!data.session){location.replace('../../');return;}
  // No administrative data is requested or displayed before this server-side check.
  const access=await client.rpc('admin_access');
  if(access.error)throw access.error;
  if(access.data!==true){location.replace('../../');return;}
  authorized=true;guard.hidden=true;dashboard.hidden=false;
  await Promise.all([loadOverview(),loadListings()]);
 }catch{authorized=false;dashboard.hidden=true;guard.hidden=false;guard.textContent='تعذر التحقق من الصلاحية. لم تُعرض أي بيانات. تأكد من إعداد قاعدة البيانات وحاول لاحقاً.';}
}
async function loadOverview(){if(!authorized)return;const {data,error}=await client.rpc('admin_overview');if(error||!data){status('تعذر تحميل الإحصاءات.');return;}for(const k of ['users','active','pending','suspended'])$(`#stat-${k}`).textContent=new Intl.NumberFormat('ar').format(data[k]??0);}
async function loadListings(){
 if(!authorized)return;const version=++listingVersion;$('#listing-message').textContent='جارٍ تحميل الإعلانات…';$('#list').replaceChildren();
 const filter=$('#listing-status').value,search=$('#listing-search').value.trim();
 let query=client.from('properties').select('id,owner_id,title,description,city,district,neighbourhood,contact_phone,price_djf,status,moderation_reason,photo_uploading,created_at').order('created_at',{ascending:false}).range(listingOffset,listingOffset+19);
 if(filter)query=query.eq('status',filter);
 // PostgREST filter syntax must not be constructed from untrusted punctuation.
 if(search){const term=search.replace(/[%_\\,().]/g,' ').trim();if(term)query=query.ilike('title',`%${term}%`);}
 const {data,error}=await query;if(version!==listingVersion||!authorized)return;
 if(error){$('#listing-message').textContent='تعذر تحميل الإعلانات. تحقق من صلاحيات الإدارة وتحديث قاعدة البيانات.';return;}
 listings=data||[];$('#listing-message').textContent='';$('#listing-count').textContent=`${listings.length} في هذه الصفحة`;setPager('listing',listingOffset,listings.length,20);
 if(!listings.length){$('#list').append(node('p','لا توجد إعلانات مطابقة حالياً.','empty'));return;}
 renderListings();
 try{
  const paths=await client.rpc('property_photo_paths',{property_ids:listings.map(p=>p.id)});if(paths.error||!Array.isArray(paths.data))throw new Error('paths');
  if(paths.data.length){const signed=await client.storage.from('property-photos').createSignedUrls(paths.data.map(p=>p.path),300);if(signed.error||!Array.isArray(signed.data)||signed.data.length!==paths.data.length)throw new Error('sign');
   const byPath=new Map(paths.data.map(p=>[p.path,p.property_id])),seen=new Set();
   for(const entry of signed.data){const property=listings.find(p=>p.id===byPath.get(entry.path));if(!property||seen.has(entry.path))throw new Error('path');seen.add(entry.path);if(entry.error||!entry.signedUrl||!safeSignedUrl(entry.signedUrl)){property.photosError=true;continue;}(property.photos||=[]).push(entry.signedUrl);}
  }
  if(version!==listingVersion||!authorized)return;listings.forEach(p=>p.photosLoaded=true);
 }catch{if(version!==listingVersion||!authorized)return;listings.forEach(p=>{p.photosLoaded=true;p.photosError=true;});}
 renderListings();
}
function renderListings(){
 const list=$('#list');list.replaceChildren();
 for(const p of listings){const el=node('article',undefined,'entry'),top=node('div',undefined,'entry-top'),info=node('div');info.append(node('h3',p.title),node('p',`${p.city} / ${p.district}${p.neighbourhood?' / '+p.neighbourhood:''}`));top.append(info,node('span',labels[p.status]||p.status,`tag ${p.status}`));el.append(top);
  const details=node('div',undefined,'details');details.append(node('span',`${new Intl.NumberFormat('ar').format(p.price_djf)} DJF`),node('span',p.contact_phone),node('span',new Date(p.created_at).toLocaleDateString('ar')));el.append(details,node('p',p.description));if(p.moderation_reason)el.append(node('p',`سبب القرار: ${p.moderation_reason}`));
  if(p.photo_uploading)el.append(node('p','رفع الصور غير مكتمل؛ لا يمكن نشر الإعلان.','warning'));
  if(p.photosError)el.append(node('p','تعذر تحميل صور الإعلان؛ حدّث الصفحة قبل الموافقة.','warning'));
  let loaded=0;const gallery=node('div',undefined,'gallery');
  for(const url of p.photos||[]){const img=document.createElement('img');img.alt='صورة العقار';img.addEventListener('load',()=>{loaded++;const approve=el.querySelector('.approve');if(approve&&loaded===(p.photos||[]).length&&!p.photosError&&!p.photo_uploading&&!busy)approve.disabled=false;});img.addEventListener('error',()=>{p.photosError=true;const approve=el.querySelector('.approve');if(approve)approve.disabled=true;});img.src=url;gallery.append(img);}if(p.photos?.length)el.append(gallery);
  const actions=node('div',undefined,'entry-actions');
  actions.append(button('قبول ونشر','approve',()=>changeStatus(p,'published'),p.status==='published'||p.photo_uploading||!p.photosLoaded||p.photosError||Boolean(p.photos?.length)),button('رفض','',()=>changeStatus(p,'rejected')),button('تعديل','',()=>editProperty(p)),button('تعديل الصور','',()=>openPhotoEdit(p)),button('إخفاء مؤقت','',()=>changeStatus(p,'hidden')),button('حظر الإعلان','',()=>changeStatus(p,'blocked')),button('حذف نهائي','danger',()=>deleteProperty(p)));el.append(actions);list.append(el);
 }
}
async function changeStatus(p,decision){if(busy||!authorized)return;let reason=null;if(decision==='rejected'||decision==='blocked'){reason=prompt('سبب القرار (اختياري):','');if(reason===null)return;if(reason.length>1000){status('السبب طويل جداً.');return;}}if(!confirm(`تأكيد تغيير حالة الإعلان «${p.title}»؟`))return;busy=true;renderListings();try{const {error}=await client.rpc('admin_set_property_status',{property_id:p.id,decision,reason});if(error)throw error;status('تم تحديث حالة الإعلان.');}catch{status('تعذر تغيير الحالة. تحقق من الصلاحيات وحالة رفع الصور.');}finally{busy=false;await Promise.all([loadOverview(),loadListings()]);}}
function editProperty(p){if(busy||!authorized)return;const form=$('#edit-form');for(const key of ['id','title','description','price_djf','city','district','neighbourhood','contact_phone'])form.elements[key].value=p[key]??'';$('#edit-message').textContent='';$('#edit-dialog').showModal();}
$('#edit-close').addEventListener('click',()=>$('#edit-dialog').close());$('#edit-cancel').addEventListener('click',()=>$('#edit-dialog').close());
$('#edit-form').addEventListener('submit',async e=>{e.preventDefault();if(!authorized||busy||!e.currentTarget.reportValidity())return;const f=e.currentTarget,changes={};for(const name of ['title','description','price_djf','city','district','neighbourhood','contact_phone'])changes[name]=f.elements[name].value.trim();busy=true;f.querySelector('[type=submit]').disabled=true;let saved=false;try{const {error}=await client.rpc('admin_update_property',{property_id:f.elements.id.value,changes});if(error)throw error;$('#edit-dialog').close();status('تم تعديل الإعلان.');saved=true;}catch{$('#edit-message').textContent='تعذر حفظ التعديلات. تحقق من البيانات والصلاحيات.';}finally{busy=false;f.querySelector('[type=submit]').disabled=false;}if(saved)await loadListings();});
async function deleteProperty(p){if(!authorized||busy||!confirm(`سيُحذف الإعلان «${p.title}» وصوره نهائياً. هل أنت متأكد؟`))return;busy=true;renderListings();try{const paths=Array.from({length:8},(_,i)=>`${p.id}/${i+1}`);const removed=await client.storage.from('property-photos').remove(paths);if(removed.error)throw removed.error;const {error}=await client.rpc('admin_delete_property',{property_id:p.id});if(error)throw error;status('تم حذف الإعلان.');}catch{status('تعذر الحذف. قد تكون بعض الصور حُذفت بالفعل؛ تحقق من الإعلان قبل إعادة المحاولة.');}finally{busy=false;await Promise.all([loadOverview(),loadListings()]);}}
// Gallery changes stay in a private, non-publishable editing state until finalized.
let photoProperty=null,photoPaths=[],photoBusy=false;
async function openPhotoEdit(p){
 if(!authorized||busy||photoBusy)return;
 if(!confirm('سيصبح الإعلان المنشور بانتظار المراجعة أثناء تعديل الصور. متابعة؟'))return;
 busy=true;renderListings();try{
  const {error}=await client.rpc('admin_begin_photo_edit',{property_id:p.id});if(error)throw error;if(!authorized)return;
  photoProperty=p.id;$('#photos-dialog').showModal();await loadPhotoEditor();
 }catch{status('تعذر بدء تعديل الصور. قد يكون رفع المالك أو تعديل مشرف آخر جارياً.');}
 finally{busy=false;renderListings();}
}
async function loadPhotoEditor(){
 const output=$('#photos-list'),message=$('#photos-message');output.replaceChildren();message.textContent='جارٍ تحميل الصور…';
 const result=await client.rpc('property_photo_paths',{property_ids:[photoProperty]});
 if(result.error||!Array.isArray(result.data)){message.textContent='تعذر تحميل الصور. حاول مجدداً.';return false;}
 const prefix=`${photoProperty}/`;photoPaths=result.data.map(row=>row.path).filter(path=>new RegExp(`^${photoProperty}/[1-8]$`).test(path)).sort();
 const select=$('#photos-form').elements.slot;select.replaceChildren();for(let i=1;i<=8;i++){const option=node('option',`${i}${photoPaths.includes(prefix+i)?' · مستخدم':' · فارغ'}`);option.value=String(i);select.append(option);}
 if(photoPaths.length){
  const signed=await client.storage.from('property-photos').createSignedUrls(photoPaths,300);
  if(signed.error||!Array.isArray(signed.data)||signed.data.length!==photoPaths.length){message.textContent='تعذر عرض الصور. حاول مجدداً.';return false;}
  const byPath=new Map(signed.data.map(entry=>[entry.path,entry]));
  for(const path of photoPaths){const entry=byPath.get(path);if(!entry||entry.error||!safeSignedUrl(entry.signedUrl)){message.textContent='تعذر عرض صورة على الأقل. حاول مجدداً.';return false;}}
  for(const path of photoPaths){const entry=byPath.get(path),card=node('article');const img=document.createElement('img');img.src=entry.signedUrl;img.alt=`صورة ${path.slice(-1)}`;img.addEventListener('error',()=>{message.textContent='تعذر عرض صورة. حدّث المعرض قبل الإنهاء.';});const remove=button('حذف الصورة','',()=>removeAdminPhoto(path));card.append(img,node('p',`صورة ${path.slice(-1)}`),remove);output.append(card);}
 }else output.append(node('p','لا توجد صور حالياً.'));
 message.textContent='';return true;
}
async function removeAdminPhoto(path){if(photoBusy||!photoProperty||!confirm('حذف هذه الصورة نهائياً؟'))return;photoBusy=true;try{const {error}=await client.storage.from('property-photos').remove([path]);if(error)throw error;await loadPhotoEditor();}catch{$('#photos-message').textContent='تعذر حذف الصورة؛ حاول مجدداً.';}finally{photoBusy=false;}}
async function encodeAdminPhoto(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<1||file.size>5242880)throw new Error('invalid image');
 const bitmap=await createImageBitmap(file);try{if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>40000000)throw new Error('dimensions');const ratio=Math.min(1,2560/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));const ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);const result=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.88));if(!result||result.type!=='image/jpeg'||result.size>5242880)throw new Error('encoding');return result;}finally{bitmap.close();}
}
$('#photos-form').addEventListener('submit',async e=>{
 e.preventDefault();if(!photoProperty||photoBusy||!e.currentTarget.reportValidity())return;const form=e.currentTarget,path=`${photoProperty}/${form.elements.slot.value}`,msg=$('#photos-message');
 if(!/^[0-9a-f-]{36}\/[1-8]$/.test(path))return;
 if(photoPaths.includes(path)&&!confirm('ستُحذف الصورة القديمة قبل رفع البديلة، وقد تحتاج لإعادة المحاولة عند فشل الرفع. متابعة؟'))return;
 photoBusy=true;form.querySelector('[type=submit]').disabled=true;msg.textContent='جارٍ تجهيز الصورة…';let removed=false;
 try{const blob=await encodeAdminPhoto(form.elements.file.files[0]);if(photoPaths.includes(path)){const result=await client.storage.from('property-photos').remove([path]);if(result.error)throw result.error;removed=true;}msg.textContent='جارٍ رفع الصورة…';const result=await client.storage.from('property-photos').upload(path,blob,{contentType:'image/jpeg',upsert:false});if(result.error)throw result.error;form.reset();if(await loadPhotoEditor())msg.textContent='تم حفظ الصورة. راجع المعرض ثم أنهِ التعديل.';}
 catch{await loadPhotoEditor();msg.textContent=removed?'فشل رفع البديل بعد حذف الصورة القديمة. يمكنك إعادة المحاولة؛ الإعلان يبقى غير منشور.':'تعذر تجهيز أو رفع الصورة. تحقق من النوع والحجم وحاول مجدداً.';}
 finally{photoBusy=false;form.querySelector('[type=submit]').disabled=false;}
});
$('#photos-finish').addEventListener('click',async()=>{if(!photoProperty||photoBusy||!confirm('إنهاء تعديل الصور؟ سيحتاج الإعلان إلى المراجعة قبل النشر.'))return;photoBusy=true;try{const {error}=await client.rpc('admin_finish_photo_edit',{property_id:photoProperty});if(error)throw error;photoProperty=null;$('#photos-dialog').close();status('انتهى تعديل الصور. راجع الإعلان قبل نشره.');await loadListings();}catch{$('#photos-message').textContent='تعذر إنهاء التعديل؛ حاول مجدداً.';}finally{photoBusy=false;}});
$('#photos-close').addEventListener('click',()=>{if(photoBusy||!confirm('ترك التعديل غير مكتمل؟ سيبقى الإعلان غير قابل للنشر حتى تعود وتُنهيه.'))return;photoProperty=null;$('#photos-dialog').close();loadListings();});
$('#photos-dialog').addEventListener('cancel',e=>{e.preventDefault();$('#photos-close').click();});
async function loadUsers(){if(!authorized)return;const version=++userVersion;$('#user-message').textContent='جارٍ تحميل المستخدمين…';$('#users-list').replaceChildren();const {data,error}=await client.rpc('admin_users',{search_text:$('#user-search').value.trim(),page_offset:userOffset});if(version!==userVersion||!authorized)return;if(error){$('#user-message').textContent='تعذر تحميل المستخدمين أو التحقق من الصلاحيات.';return;}users=data||[];$('#user-message').textContent='';setPager('users',userOffset,users.length,50);renderUsers();}
function renderUsers(){const list=$('#users-list');list.replaceChildren();if(!users.length){list.append(node('p','لا توجد حسابات مطابقة.','empty'));return;}for(const u of users){const card=node('article',undefined,'user-card'),info=node('div',undefined,'user-info');info.append(node('h3',u.display_name||'مستخدم'),node('p',u.email||'بدون بريد إلكتروني','user-email'));const meta=node('div',undefined,'user-meta');meta.append(node('span',`${u.listings} إعلان`,'tag'),node('span',u.is_admin?'مشرف':u.suspended?'معلّق':'نشط',`tag ${u.suspended?'blocked':''}`),node('span',new Date(u.joined_at).toLocaleDateString('ar'),'tag'));info.append(meta);const actions=node('div',undefined,'entry-actions');actions.append(button(u.suspended?'إلغاء التعليق':'تعليق الوصول',u.suspended?'user-action':'user-action danger',()=>suspendUser(u),u.is_admin));const unavailable=button('حذف الحساب (غير متاح)','user-action',()=>{},true);unavailable.title='حذف الحساب يتطلب مساراً خادمياً آمناً لم يُفعّل بعد';actions.append(unavailable);card.append(info,actions);list.append(card);}}
async function suspendUser(u){if(busy||!authorized||u.is_admin)return;let reason=null;if(!u.suspended){reason=prompt('سبب تعليق الوصول (اختياري):','');if(reason===null)return;if(reason.length>1000){status('السبب طويل جداً.');return;}}if(!confirm(u.suspended?'إلغاء تعليق هذا المستخدم؟':'تعليق وصول هذا المستخدم إلى بيانات المنصة؟'))return;busy=true;renderUsers();try{const {error}=await client.rpc('admin_set_suspension',{target_user:u.id,suspend:!u.suspended,reason});if(error)throw error;status('تم تحديث حالة الوصول للمنصة.');}catch{status('تعذر تحديث حالة المستخدم.');}finally{busy=false;await Promise.all([loadOverview(),loadUsers()]);}}
// Services remain opt-in until their database and Storage policies are reviewed.
const serviceLabels={pending:'قيد المراجعة',published:'منشورة',rejected:'مرفوضة',blocked:'محظورة',deleting:'جارٍ الحذف'};
const serviceCategories={plumbing:'السباكة',electrical:'الكهرباء',cleaning:'التنظيف',painting:'الدهان',carpentry:'النجارة',air_conditioning:'التكييف',moving:'النقل',other:'أخرى'};
let serviceOffset=0,serviceVersion=0,serviceRows=[];
if(config.servicesEnabled)document.querySelector('[data-view=services]').hidden=false;
async function loadServices(){
 if(!authorized||!config.servicesEnabled)return;const version=++serviceVersion;$('#services-list').replaceChildren();$('#services-message').textContent='جارٍ تحميل الخدمات…';
 try{const {data,error}=await client.from('home_services').select('id,owner_id,title,description,category,area,price_djf,provider_name,experience_years,contact_phone,status,moderation_reason,photo_uploading,created_at').order('created_at',{ascending:false}).range(serviceOffset,serviceOffset+19);if(version!==serviceVersion||!authorized)return;if(error)throw error;serviceRows=data||[];$('#services-message').textContent='';setPager('services',serviceOffset,serviceRows.length,20);renderServices();
 const paths=await client.rpc('home_service_photo_paths',{service_ids:serviceRows.map(s=>s.id)});if(paths.error||!Array.isArray(paths.data))throw Error('paths');if(paths.data.length){const signed=await client.storage.from('service-photos').createSignedUrls(paths.data.map(x=>x.path),300);if(signed.error||!Array.isArray(signed.data)||signed.data.length!==paths.data.length)throw Error('sign');const mapping=new Map(paths.data.map(x=>[x.path,x.service_id])),seen=new Set();for(const item of signed.data){const row=serviceRows.find(s=>s.id===mapping.get(item.path));if(!row||seen.has(item.path))throw Error('path');seen.add(item.path);if(item.error||!safeSignedUrl(item.signedUrl)){row.photoError=true;continue;}(row.photos||=[]).push(item.signedUrl);}}
 if(version!==serviceVersion||!authorized)return;serviceRows.forEach(s=>s.photosLoaded=true);renderServices();
 }catch{if(version!==serviceVersion||!authorized)return;serviceRows.forEach(s=>{s.photosLoaded=true;s.photoError=true;});$('#services-message').textContent='تعذر تحميل الخدمات أو صورها؛ لا تقبل الخدمة قبل مراجعة الصور.';renderServices();}
}
function renderServices(){const list=$('#services-list');list.replaceChildren();if(!serviceRows.length){list.append(node('p','لا توجد خدمات حالياً.','empty'));return;}
 for(const s of serviceRows){const el=node('article',undefined,'entry'),top=node('div',undefined,'entry-top'),info=node('div');info.append(node('h3',s.title),node('p',`${serviceCategories[s.category]||s.category} · ${s.area} · ${s.provider_name}`));top.append(info,node('span',serviceLabels[s.status]||s.status,`tag ${s.status}`));el.append(top,node('p',s.description));const details=node('div',undefined,'details');details.append(node('span',`${new Intl.NumberFormat('ar').format(s.price_djf)} DJF`),node('span',s.contact_phone),node('span',`${s.experience_years} سنوات خبرة`));el.append(details);if(s.moderation_reason)el.append(node('p',`سبب القرار: ${s.moderation_reason}`));if(s.photo_uploading)el.append(node('p','رفع الصور غير مكتمل؛ لا يمكن نشر الخدمة.','warning'));if(s.photoError)el.append(node('p','تعذر تحميل الصور؛ لا توافق قبل التحقق.','warning'));
 let loaded=0;const gallery=node('div',undefined,'gallery');for(const url of s.photos||[]){const img=document.createElement('img');img.alt='صورة الخدمة';img.addEventListener('load',()=>{loaded++;const approve=el.querySelector('.service-approve');if(approve&&loaded===s.photos.length&&!s.photoError&&!s.photo_uploading&&s.status!=='deleting'&&s.status!=='published'&&!busy)approve.disabled=false;});img.addEventListener('error',()=>{s.photoError=true;const approve=el.querySelector('.service-approve');if(approve)approve.disabled=true;});img.src=url;gallery.append(img);}if(s.photos?.length)el.append(gallery);
 const actions=node('div',undefined,'entry-actions');actions.append(button('قبول ونشر','service-approve',()=>moderateService(s,'published'),s.status==='published'||s.status==='deleting'||s.photo_uploading||!s.photosLoaded||s.photoError||Boolean(s.photos?.length)),button('رفض','',()=>moderateService(s,'rejected'),s.status==='deleting'),button('تعديل','',()=>editService(s),s.status==='deleting'),button('حظر الخدمة','',()=>moderateService(s,'blocked'),s.status==='deleting'),button('تعليق المزود','danger',()=>suspendProvider(s)),button('حذف نهائي','danger',()=>deleteService(s)));el.append(actions);list.append(el);}
}
async function moderateService(s,decision){if(!authorized||busy)return;let reason=null;if(decision==='rejected'||decision==='blocked'){reason=prompt('أدخل سبب القرار (مطلوب):','');if(reason===null)return;reason=reason.trim();if(!reason||reason.length>1000){status('سبب القرار مطلوب وبحد أقصى 1000 حرف.');return;}}if(!confirm(`تأكيد تغيير حالة خدمة «${s.title}»؟`))return;busy=true;renderServices();try{const {error}=await client.rpc('admin_moderate_service',{service_id:s.id,decision,reason});if(error)throw error;status('تم تحديث حالة الخدمة.');}catch{status('تعذر تغيير حالة الخدمة.');}finally{busy=false;await loadServices();}}
function editService(s){if(!authorized||busy)return;const f=$('#service-edit-form');for(const field of ['id','title','description','category','area','price_djf','provider_name','experience_years','contact_phone'])f.elements[field].value=s[field]??'';$('#service-edit-message').textContent='';$('#service-edit-dialog').showModal();}
$('#service-edit-close').addEventListener('click',()=>$('#service-edit-dialog').close());
$('#service-edit-form').addEventListener('submit',async e=>{e.preventDefault();if(!authorized||busy||!e.currentTarget.reportValidity())return;const f=e.currentTarget,changes={};for(const field of ['title','description','category','area','price_djf','provider_name','experience_years','contact_phone'])changes[field]=f.elements[field].value.trim();busy=true;f.querySelector('[type=submit]').disabled=true;let saved=false;try{const {error}=await client.rpc('admin_update_service',{service_id:f.elements.id.value,changes});if(error)throw error;$('#service-edit-dialog').close();saved=true;status('تم تعديل الخدمة.');}catch{$('#service-edit-message').textContent='تعذر حفظ التعديلات.';}finally{busy=false;f.querySelector('[type=submit]').disabled=false;}if(saved)await loadServices();});
async function suspendProvider(s){if(!authorized||busy)return;let reason=prompt('سبب تعليق وصول المزود (اختياري):','');if(reason===null)return;if(reason.length>1000){status('السبب طويل جداً.');return;}if(!confirm('تعليق وصول المزود لبيانات المنصة؟ هذا لا يمنعه من تسجيل الدخول عبر Auth.'))return;busy=true;renderServices();try{const {error}=await client.rpc('admin_set_suspension',{target_user:s.owner_id,suspend:true,reason});if(error)throw error;status('تم تعليق وصول المزود. لإلغاء التعليق استخدم قسم المستخدمين.');}catch{status('تعذر تعليق المزود؛ لا يمكن تعليق المشرفين.');}finally{busy=false;await loadServices();}}
async function deleteService(s){if(!authorized||busy||!confirm(`حذف خدمة «${s.title}» وصورها نهائياً؟ قد تُحذف بعض الصور إذا فشلت العملية.`))return;busy=true;renderServices();try{let result=await client.rpc('admin_prepare_service_delete',{service_id:s.id});if(result.error)throw result.error;result=await client.storage.from('service-photos').remove(Array.from({length:6},(_,i)=>`${s.id}/${i+1}`));if(result.error)throw result.error;result=await client.rpc('admin_delete_service',{service_id:s.id});if(result.error)throw result.error;status('تم حذف الخدمة.');}catch{status('تعذر إكمال الحذف؛ تبقى الخدمة مخفية وقد تكون بعض صورها محذوفة. تحقق وأعد محاولة الحذف.');}finally{busy=false;await loadServices();}}
$('#services-prev').addEventListener('click',()=>{serviceOffset=Math.max(0,serviceOffset-20);loadServices();});$('#services-next').addEventListener('click',()=>{serviceOffset+=20;loadServices();});
// Reporting stays hidden unless its separately reviewed database rollout is enabled.
if(config.reportsEnabled)document.querySelector('[data-view=reports]').hidden=false;
async function loadReports(){
 if(!authorized||!config.reportsEnabled)return;const version=++reportsVersion,container=$('#reports-list');container.replaceChildren();$('#reports-message').textContent='جارٍ تحميل البلاغات…';
 try{const {data,error}=await client.rpc('admin_property_reports',{page_offset:reportsOffset});if(version!==reportsVersion||!authorized)return;if(error||!Array.isArray(data))throw new Error('reports');
  $('#reports-message').textContent='';setPager('reports',reportsOffset,data.length,50);if(!data.length){container.append(node('p','لا توجد بلاغات في هذه الصفحة.','empty'));return;}
  const reasons={misleading:'معلومات مضللة',fraud:'احتيال محتمل',inappropriate:'محتوى غير مناسب',other:'سبب آخر'};
  for(const report of data){const card=node('article',undefined,'user-card'),info=node('div',undefined,'user-info');info.append(node('h3',report.title),node('p',`السبب: ${reasons[report.reason]||'غير معروف'}`),node('p',`الإعلان: ${report.property_id}`),node('p',`${new Date(report.created_at).toLocaleDateString('ar')} · ${report.resolved_at?'تمت المراجعة':'بانتظار المراجعة'}`));const actions=node('div',undefined,'entry-actions');actions.append(button('البحث عن الإعلان','',()=>{document.querySelector('[data-view=listings]').click();$('#listing-search').value=report.title;listingOffset=0;loadListings();}),button('تحديد كمراجع','',()=>resolveReport(report.id),Boolean(report.resolved_at)));card.append(info,actions);container.append(card);}
 }catch{if(version===reportsVersion&&authorized)$('#reports-message').textContent='تعذر تحميل البلاغات.';}
}
async function resolveReport(id){if(!authorized||busy||!confirm('تحديد البلاغ كمراجَع؟ لن يتغير الإعلان تلقائياً.'))return;busy=true;try{const {error}=await client.rpc('admin_resolve_property_report',{report_id:id});if(error)throw error;status('تم تحديد البلاغ كمراجع.');}catch{status('تعذر تحديث البلاغ.');}finally{busy=false;await loadReports();}}
$('#reports-prev').addEventListener('click',()=>{reportsOffset=Math.max(0,reportsOffset-50);loadReports();});
$('#reports-next').addEventListener('click',()=>{reportsOffset+=50;loadReports();});
for(const tab of document.querySelectorAll('[data-view]'))tab.addEventListener('click',()=>{const view=tab.dataset.view;document.querySelectorAll('[data-view]').forEach(el=>{const active=el===tab;el.classList.toggle('active',active);el.setAttribute('aria-selected',String(active));});$('#listings-view').hidden=view!=='listings';$('#users-view').hidden=view!=='users';$('#reports-view').hidden=view!=='reports';$('#services-view').hidden=view!=='services';status('');if(view==='users')loadUsers();else if(view==='reports')loadReports();else if(view==='services')loadServices();else loadListings();});
$('#listing-search').addEventListener('input',debounce(()=>{listingOffset=0;loadListings();}));$('#listing-status').addEventListener('change',()=>{listingOffset=0;loadListings();});$('#user-search').addEventListener('input',debounce(()=>{userOffset=0;loadUsers();}));
$('#listing-prev').addEventListener('click',()=>{listingOffset=Math.max(0,listingOffset-20);loadListings();});$('#listing-next').addEventListener('click',()=>{listingOffset+=20;loadListings();});$('#users-prev').addEventListener('click',()=>{userOffset=Math.max(0,userOffset-50);loadUsers();});$('#users-next').addEventListener('click',()=>{userOffset+=50;loadUsers();});
$('#refresh').addEventListener('click',()=>{if(!authorized)return;loadOverview();if(!$('#services-view').hidden)loadServices();else if(!$('#reports-view').hidden)loadReports();else if($('#users-view').hidden)loadListings();else loadUsers();});
if(client)client.auth.onAuthStateChange((_event,session)=>{if(!session){authorized=false;dashboard.hidden=true;listings=[];users=[];photoProperty=null;photoPaths=[];$('#photos-list').replaceChildren();$('#photos-form').reset();if($('#photos-dialog').open)$('#photos-dialog').close();if($('#edit-dialog').open)$('#edit-dialog').close();$('#list').replaceChildren();$('#users-list').replaceChildren();$('#reports-list').replaceChildren();serviceRows=[];$('#services-list').replaceChildren();if($('#service-edit-dialog').open)$('#service-edit-dialog').close();location.replace('../../');}});
checkAccess();
