import { createClient } from '@supabase/supabase-js';

// Public browser configuration only; never place a service-role/secret key here.
const config = window.MISON_CONFIG || {};
const client = config.url && config.key ? createClient(config.url, config.key) : null;
const $ = (selector) => document.querySelector(selector);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const translations = {
  navProperties:['العقارات','Biens','Properties'],navHow:['كيف تعمل المنصة','Comment ça marche','How it works'],navServices:['الخدمات المنزلية','Services maison','Home services'],signIn:['تسجيل الدخول','Connexion','Sign in'],post:['أضف عقارك ↗','Publier un bien ↗','List a property ↗'],eyebrow:['منصة العقارات في جيبوتي','L’immobilier à Djibouti','Real estate in Djibouti'],hero1:['مكانك القادم','Votre prochain lieu','Your next place'],hero2:['يبدأ من هنا.','commence ici.','starts here.'],heroCopy:['مساحات تلائم حياتك، وفرص تستحق الاكتشاف. ابحث عن عقارك القادم بكل ثقة.','Des espaces pour votre vie et des opportunités à découvrir. Trouvez votre prochain bien.','Spaces for your life and opportunities worth discovering. Find your next property.'],explore:['استكشف العقارات','Explorer les biens','Explore properties'],heroNote:['وجهتك العقارية في جيبوتي','Votre destination immobilière à Djibouti','Your property destination in Djibouti'],transaction:['نوع العملية','Transaction','Transaction'],allDeals:['الكل','Tout','All'],sale:['للبيع','Vente','For sale'],rent:['للإيجار','Location','For rent'],type:['نوع العقار','Type de bien','Property type'],allTypes:['جميع الأنواع','Tous les types','All types'],city:['المدينة','Ville','City'],cityPlaceholder:['مثلاً: جيبوتي','Ex. Djibouti','e.g. Djibouti'],maxPrice:['أعلى سعر · DJF','Prix maximum · DJF','Maximum price · DJF'],anyPrice:['أي سعر','Tous les prix','Any price'],search:['ابحث الآن ↗','Rechercher ↗','Search ↗'],discover:['اكتشف مساحتك','Découvrez votre espace','Find your space'],listingsTitle:['عقارات تستحق الاهتمام.','Des biens à découvrir.','Properties worth discovering.'],listingsCopy:['تصفح الإعلانات المنشورة واكتشف المكان المناسب لك.','Parcourez les annonces publiées et trouvez le lieu qui vous convient.','Browse published listings and find the right place for you.'],favorites:['المفضلة','Favoris','Favorites'],howKicker:['خطوات واضحة','En toute simplicité','A simple journey'],whyTitle:['العثور على المكان المناسب يجب أن يكون أبسط.','Trouver le bon endroit devrait être plus simple.','Finding the right place should be simpler.'],whyCopy:['من البحث إلى التواصل المباشر، نعمل على جعل رحلتك العقارية أكثر وضوحاً.','De la recherche au contact direct, nous simplifions votre parcours immobilier.','From searching to direct contact, we make your property journey clearer.'],step1:['ابحث بطريقتك','Cherchez à votre façon','Search your way'],step1copy:['حدد نوع العقار والمدينة والميزانية.','Choisissez le type, la ville et le budget.','Choose the type, city and budget.'],step2:['اكتشف التفاصيل','Découvrez les détails','Discover the details'],step2copy:['راجع معلومات الإعلان واختر ما يناسبك.','Consultez les informations et faites votre choix.','Review the listing and find your fit.'],step3:['تواصل مباشرة','Contactez directement','Get in touch'],step3copy:['تواصل مع صاحب الإعلان عبر الهاتف.','Contactez le propriétaire par téléphone.','Contact the listing owner by phone.'],servicesKicker:['أكثر من عقار','Plus que l’immobilier','More than property'],servicesTitle:['كل ما يحتاجه منزلك، في مكان واحد.','Tout pour votre maison, au même endroit.','Everything for your home, in one place.'],servicesCopy:['نعمل على تطوير قسم للخدمات المنزلية. طلب الخدمات وتسجيل الفنيين غير متاحين بعد.','La rubrique services est en cours de développement. Les demandes et inscriptions ne sont pas encore disponibles.','Home services are in development. Requests and provider registration are not available yet.'],coming:['قيد التطوير','En développement','In development'],footerTag:['مساحتك تبدأ من هنا.','Votre espace commence ici.','Your place starts here.'],privacy:['الخصوصية','Confidentialité','Privacy'],terms:['الشروط','Conditions','Terms'],account:['حسابك','Votre compte','Your account'],authCopy:['سجّل الدخول لحفظ العقارات وإرسال الإعلانات.','Connectez-vous pour enregistrer des favoris et envoyer une annonce.','Sign in to save properties and submit listings.'],email:['البريد الإلكتروني','Adresse e-mail','Email address'],password:['كلمة المرور','Mot de passe','Password'],signUp:['إنشاء حساب','Créer un compte','Create account'],postKicker:['إعلان جديد','Nouvelle annonce','New listing'],postTitle:['أضف عقارك.','Publiez votre bien.','List your property.'],postCopy:['سيُرسل إعلانك للمراجعة قبل نشره. رقم التواصل والموقع المعروض سيكونان متاحين للعامة بعد الموافقة.','Votre annonce sera vérifiée avant publication. Le numéro et la localisation indiqués seront publics après approbation.','Your listing will be reviewed before publication. The contact number and displayed location will be public after approval.'],title:['عنوان الإعلان','Titre de l’annonce','Listing title'],price:['السعر · DJF','Prix · DJF','Price · DJF'],district:['المنطقة','Région','District'],neighborhood:['الحي (اختياري)','Quartier (facultatif)','Neighborhood (optional)'],area:['المساحة م² (اختياري)','Surface m² (facultatif)','Area m² (optional)'],beds:['غرف النوم (اختياري)','Chambres (facultatif)','Bedrooms (optional)'],baths:['الحمامات (اختياري)','Salles de bain (facultatif)','Bathrooms (optional)'],phone:['رقم التواصل الدولي','Téléphone international','International phone number'],description:['الوصف','Description','Description'],sendReview:['إرسال للمراجعة ↗','Soumettre pour vérification ↗','Submit for review ↗'],propertyDetails:['تفاصيل العقار','Détails du bien','Property details'],apartment:['شقة','Appartement','Apartment'],house:['منزل','Maison','House'],villa:['فيلا','Villa','Villa'],land:['أرض','Terrain','Land'],building:['مبنى','Immeuble','Building'],shop:['محل','Local commercial','Shop'],office:['مكتب','Bureau','Office'],warehouse:['مستودع','Entrepôt','Warehouse'],empty:['لا توجد إعلانات منشورة تطابق بحثك حالياً.','Aucune annonce publiée ne correspond à votre recherche.','No published listings match your search right now.'],emptyFav:['لا توجد عقارات محفوظة حالياً.','Aucun favori pour le moment.','No saved properties yet.'],notConfigured:['الاتصال بقاعدة البيانات غير مهيأ لهذه النسخة. لا يمكن عرض الإعلانات أو إرسالها حالياً.','La base de données n’est pas configurée pour cette version. Les annonces ne sont pas disponibles.','The database is not configured for this version. Listings are unavailable.'],loadError:['تعذر تحميل الإعلانات. يرجى المحاولة مجدداً.','Impossible de charger les annonces. Veuillez réessayer.','Could not load listings. Please try again.'],saving:['جارٍ الحفظ…','Enregistrement…','Saving…'],authError:['تعذر إتمام العملية. تحقق من البيانات وحاول مجدداً.','Opération impossible. Vérifiez vos informations et réessayez.','Could not complete the request. Check your details and try again.'],confirmEmail:['تحقق من بريدك لتأكيد الحساب قبل تسجيل الدخول.','Vérifiez votre e-mail pour confirmer votre compte avant de vous connecter.','Check your email to confirm your account before signing in.'],sent:['تم إرسال الإعلان بنجاح وهو بانتظار المراجعة.','Annonce envoyée avec succès et en attente de vérification.','Listing submitted successfully and awaiting review.'],postError:['تعذر إرسال الإعلان. لم يتم حفظه؛ يرجى المحاولة مجدداً.','Impossible d’envoyer l’annonce. Elle n’a pas été enregistrée ; réessayez.','Could not submit the listing. It was not saved; please try again.'],details:['التفاصيل ↗','Détails ↗','Details ↗'],contact:['اتصل بالمالك','Appeler','Call owner'],share:['مشاركة عبر واتساب','Partager sur WhatsApp','Share on WhatsApp'],logout:['تسجيل الخروج','Déconnexion','Sign out'],signedIn:['تم تسجيل الدخول','Connecté','Signed in'],noPhoto:['صورة العقار غير متاحة','Photo non disponible','Property photo unavailable'],favError:['تعذر تحديث المفضلة. حاول مجدداً.','Impossible de modifier les favoris. Réessayez.','Could not update favorites. Try again.'],favorite:['حفظ في المفضلة','Ajouter aux favoris','Add to favorites'],unfavorite:['إزالة من المفضلة','Retirer des favoris','Remove from favorites'],legalSoon:['السياسات القانونية قيد الإعداد','Mentions légales en préparation','Legal policies in preparation'],signupDisabled:['إنشاء الحسابات غير متاح حالياً حتى اكتمال إعداد البريد وروابط التأكيد.','La création de compte sera disponible après configuration des e-mails de confirmation.','Account registration is unavailable until confirmation email and redirects are configured.']
};
let lang = localStorage.getItem('mison:language') || 'ar';
if (!['ar','fr','en'].includes(lang)) lang = 'ar';
const t = key => translations[key]?.[['ar','fr','en'].indexOf(lang)] || key;
const types = ['apartment','house','villa','land','building','shop','office','warehouse'];
let session = null, properties = [], favoriteIds = new Set(), onlyFavorites = false;
function options(select, includeAll) {
  const old = select.value;
  select.innerHTML = (includeAll ? `<option value="">${escapeHtml(t('allTypes'))}</option>` : '') + types.map(type => `<option value="${type}">${escapeHtml(t(type))}</option>`).join('');
  select.value = types.includes(old) || (includeAll && !old) ? old : types[0];
}
function translate() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('#language').value = lang; localStorage.setItem('mison:language',lang);
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  document.querySelectorAll('[data-placeholder]').forEach(el => { el.placeholder = t(el.dataset.placeholder); });
  options($('#search-type'), true); options($('#post-type'), false);
  $('#account-button').textContent = session ? t('logout') : t('signIn');
  if (!config.signupEnabled) { $('#signup').disabled = true; $('#auth-message').textContent = t('signupDisabled'); }
  if (!client) { $('#connection-notice').hidden = false; $('#connection-notice').textContent = t('notConfigured'); }
  render();
}
function show(id) { const dialog = $(id); if (!dialog.open) dialog.showModal(); }
function notice(message) { const el = $('#connection-notice'); el.hidden = !message; el.textContent = message || ''; }
function formatPrice(price) { return new Intl.NumberFormat(lang === 'ar' ? 'ar-DJ' : lang === 'fr' ? 'fr-DJ' : 'en-US').format(price) + ' DJF'; }
function render() {
  const list = onlyFavorites ? properties.filter(p => favoriteIds.has(p.id)) : properties;
  $('#empty').hidden = !client || list.length > 0;
  $('#empty').textContent = t(onlyFavorites ? 'emptyFav' : 'empty');
  $('#listings').innerHTML = list.map(p => `<article class="property-card"><div class="card-art"><div><span class="card-status">${escapeHtml(t(p.transaction_type))}</span><div class="monogram" aria-label="${escapeHtml(t('noPhoto'))}">M.</div></div><button class="fav" data-fav="${escapeHtml(p.id)}" aria-label="${escapeHtml(t(favoriteIds.has(p.id) ? 'unfavorite' : 'favorite'))}" aria-pressed="${favoriteIds.has(p.id)}">${favoriteIds.has(p.id) ? '♥' : '♡'}</button></div><div class="property-body"><p>${escapeHtml(t(p.property_type))} · ${escapeHtml(p.city)} / ${escapeHtml(p.district)}</p><h3>${escapeHtml(p.title)}</h3><div class="property-meta"><span>${p.area_sqm ? `${escapeHtml(p.area_sqm)} m²` : ''}</span><span>${p.bedrooms != null ? `${escapeHtml(p.bedrooms)} ${escapeHtml(t('beds').split(' (')[0])}` : ''}</span></div><div class="property-bottom"><span class="property-price">${escapeHtml(formatPrice(p.price_djf))}</span><button class="text-button" data-detail="${escapeHtml(p.id)}">${escapeHtml(t('details'))}</button></div></div></article>`).join('');
}
async function load() {
  if (!client) { translate(); return; }
  notice('');
  let q = client.from('properties').select('id,title,description,property_type,transaction_type,price_djf,city,district,neighbourhood,area_sqm,bedrooms,bathrooms,contact_phone,created_at').eq('status','published').order('created_at',{ascending:false}).limit(100);
  const deal=$('#search-transaction').value, type=$('#search-type').value, city=$('#search-city').value.trim(), max=$('#search-max').value;
  if (deal) q=q.eq('transaction_type',deal); if(type) q=q.eq('property_type',type); if(city) q=q.ilike('city',city.replace(/[%_\\]/g,'\\$&')); if(max) q=q.lte('price_djf',Number(max));
  const {data,error} = await q;
  if (error) { properties=[]; $('#empty').hidden=true; notice(t('loadError')); return; }
  properties=data || []; render();
}
async function loadFavorites() {
  favoriteIds = new Set();
  if (client && session) {
    const { data, error } = await client.from('property_favorites').select('property_id');
    if (error) notice(t('favError')); else favoriteIds = new Set((data || []).map(row => row.property_id));
  }
  render();
}
async function toggleFavorite(id) {
  if (!client) { notice(t('notConfigured')); return; }
  if (!session) { show('#auth-dialog'); return; }
  const wasFavorite = favoriteIds.has(id);
  const {error} = wasFavorite ? await client.from('property_favorites').delete().eq('property_id',id) : await client.from('property_favorites').insert({property_id:id});
  if (error) { notice(t('favError')); return; }
  wasFavorite ? favoriteIds.delete(id) : favoriteIds.add(id); render();
}
function detail(id, property) {
  const p=property || properties.find(item => item.id===id); if(!p) return;
  const phone = String(p.contact_phone || '');
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${p.title} — ${location.origin}${location.pathname}?property=${p.id}`)}`;
  const validPhone = /^\+?[0-9]{8,15}$/.test(phone);
  $('#detail-content').innerHTML = `<h2>${escapeHtml(p.title)}</h2><p>${escapeHtml(t(p.property_type))} · ${escapeHtml(t(p.transaction_type))} · ${escapeHtml(p.city)} / ${escapeHtml(p.district)}${p.neighbourhood ? ' / '+escapeHtml(p.neighbourhood) : ''}</p><div class="detail-price">${escapeHtml(formatPrice(p.price_djf))}</div><p class="detail-description">${escapeHtml(p.description)}</p><div class="detail-actions">${validPhone ? `<a class="button button-dark" href="tel:${escapeHtml(phone)}">${escapeHtml(t('contact'))} · ${escapeHtml(phone)}</a>` : ''}<a class="outline-button" href="${escapeHtml(whatsapp)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('share'))}</a></div>`;
  show('#detail-dialog');
}
$('#language').addEventListener('change',e=>{lang=e.target.value; translate();});
$('#search-form').addEventListener('submit', e=>{ e.preventDefault(); load(); });
$('#favorites-button').addEventListener('click',()=>{ if(!client){notice(t('notConfigured'));return;} if(!session){show('#auth-dialog');return;} onlyFavorites=!onlyFavorites; $('#favorites-button').setAttribute('aria-pressed',String(onlyFavorites)); render(); });
$('#listings').addEventListener('click',e=>{const fav=e.target.closest('[data-fav]'); const item=e.target.closest('[data-detail]'); if(fav) toggleFavorite(fav.dataset.fav); if(item) detail(item.dataset.detail);});
document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>document.getElementById(button.dataset.close).close()));
$('#account-button').addEventListener('click',async()=>{if(!client){notice(t('notConfigured'));return;} if(session){const {error}=await client.auth.signOut(); if(error) notice(t('authError'));} else show('#auth-dialog');});
$('#post-button').addEventListener('click',()=>{if(!client){notice(t('notConfigured'));return;} if(!session) show('#auth-dialog'); else show('#post-dialog');});
async function auth(signup) {
  const form=$('#auth-form'); if(!form.reportValidity()) return;
  const button=signup ? $('#signup') : form.querySelector('[type=submit]'); const msg=$('#auth-message'); button.disabled=true; msg.textContent=t('saving');
  const values=Object.fromEntries(new FormData(form));
  try {
    const result=signup ? await client.auth.signUp({email:values.email,password:values.password}) : await client.auth.signInWithPassword({email:values.email,password:values.password});
    if(result.error) throw result.error;
    if(signup && !result.data.session) { msg.textContent=t('confirmEmail'); form.elements.password.value=''; }
    else { msg.textContent=''; form.reset(); $('#auth-dialog').close(); }
  } catch { msg.textContent=t('authError'); } finally { button.disabled=false; }
}
$('#auth-form').addEventListener('submit',e=>{e.preventDefault();if(client) auth(false);});
$('#signup').addEventListener('click',()=>{if(client) auth(true);});
$('#post-form').addEventListener('submit',async e=>{
  e.preventDefault(); if(!client || !session) return;
  const form=e.currentTarget, button=form.querySelector('[type=submit]'), msg=$('#post-message');
  if(!form.reportValidity()) return;
  const data=Object.fromEntries(new FormData(form));
  for(const key of ['price_djf','area_sqm','bedrooms','bathrooms']) data[key]=data[key] === '' ? null : Number(data[key]);
  for(const key of ['title','description','city','district','neighbourhood','contact_phone']) data[key]=data[key].trim();
  if(!data.neighbourhood) data.neighbourhood=null;
  button.disabled=true; msg.textContent=t('saving');
  try { const {error}=await client.from('properties').insert(data); if(error) throw error; form.reset(); options($('#post-type'),false); msg.textContent=t('sent'); }
  catch { msg.textContent=t('postError'); } finally {button.disabled=false;}
});
translate();
if(client){
  client.auth.getSession().then(({data})=>{session=data.session; translate(); loadFavorites();});
  client.auth.onAuthStateChange((_event,newSession)=>{session=newSession; if(!session) {onlyFavorites=false; $('#favorites-button').setAttribute('aria-pressed','false');} translate(); setTimeout(loadFavorites,0);});
  load().then(async ()=>{
    const id=new URLSearchParams(location.search).get('property');
    if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return;
    const item=properties.find(p=>p.id===id);
    if(item) { detail(id,item); return; }
    const {data,error}=await client.from('properties').select('id,title,description,property_type,transaction_type,price_djf,city,district,neighbourhood,area_sqm,bedrooms,bathrooms,contact_phone').eq('status','published').eq('id',id).maybeSingle();
    if (!error && data) detail(id,data);
  });
}
