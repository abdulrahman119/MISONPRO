import { createClient } from '@supabase/supabase-js';
import L from 'leaflet';

// Public browser configuration only; never place a service-role/secret key here.
const config = window.MISON_CONFIG || {};
const authReturnType = new URLSearchParams(location.hash.slice(1)).get('type');
const client = config.url && config.key ? createClient(config.url, config.key) : null;
const $ = (selector) => document.querySelector(selector);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const translations = {
  navProperties:['العقارات','Biens','Properties'],navHow:['كيف تعمل المنصة','Comment ça marche','How it works'],navServices:['الخدمات المنزلية','Services maison','Home services'],signIn:['تسجيل الدخول','Connexion','Sign in'],post:['أضف عقارك ↗','Publier un bien ↗','List a property ↗'],eyebrow:['منصة العقارات في جيبوتي','L’immobilier à Djibouti','Real estate in Djibouti'],hero1:['مكان يشبهك،','Un lieu qui vous ressemble,','A place that feels like you,'],hero2:['وحياة أجمل.','une vie plus belle.','a more beautiful life.'],heroCopy:['شقق وفيلات ومكاتب للإيجار والبيع. اكتشف التفاصيل وتواصل مباشرة مع صاحب الإعلان.','Appartements, villas et bureaux à louer ou à vendre. Consultez les détails et contactez directement l’annonceur.','Apartments, villas and offices for rent or sale. Explore the details and contact the advertiser directly.'],explore:['ابدأ رحلة البحث','Commencer ma recherche','Start your search'],heroNote:['وجهتك العقارية في جيبوتي','Votre destination immobilière à Djibouti','Your property destination in Djibouti'],transaction:['نوع العملية','Transaction','Transaction'],allDeals:['الكل','Tout','All'],sale:['للبيع','Vente','For sale'],rent:['للإيجار','Location','For rent'],type:['نوع العقار','Type de bien','Property type'],allTypes:['جميع الأنواع','Tous les types','All types'],city:['المدينة','Ville','City'],cityPlaceholder:['مثلاً: جيبوتي','Ex. Djibouti','e.g. Djibouti'],maxPrice:['أعلى سعر · DJF','Prix maximum · DJF','Maximum price · DJF'],anyPrice:['أي سعر','Tous les prix','Any price'],search:['ابحث الآن ↗','Rechercher ↗','Search ↗'],discover:['اكتشف مساحتك','Découvrez votre espace','Find your space'],listingsTitle:['عقارات تستحق الاهتمام.','Des biens à découvrir.','Properties worth discovering.'],listingsCopy:['تصفح الإعلانات المنشورة واكتشف المكان المناسب لك.','Parcourez les annonces publiées et trouvez le lieu qui vous convient.','Browse published listings and find the right place for you.'],favorites:['المفضلة','Favoris','Favorites'],howKicker:['خطوات واضحة','En toute simplicité','A simple journey'],whyTitle:['العثور على المكان المناسب يجب أن يكون أبسط.','Trouver le bon endroit devrait être plus simple.','Finding the right place should be simpler.'],whyCopy:['من البحث إلى التواصل المباشر، نعمل على جعل رحلتك العقارية أكثر وضوحاً.','De la recherche au contact direct, nous simplifions votre parcours immobilier.','From searching to direct contact, we make your property journey clearer.'],step1:['ابحث بطريقتك','Cherchez à votre façon','Search your way'],step1copy:['حدد نوع العقار والمدينة والميزانية.','Choisissez le type, la ville et le budget.','Choose the type, city and budget.'],step2:['اكتشف التفاصيل','Découvrez les détails','Discover the details'],step2copy:['راجع معلومات الإعلان واختر ما يناسبك.','Consultez les informations et faites votre choix.','Review the listing and find your fit.'],step3:['تواصل مباشرة','Contactez directement','Get in touch'],step3copy:['تواصل مع صاحب الإعلان عبر الهاتف.','Contactez le propriétaire par téléphone.','Contact the listing owner by phone.'],servicesKicker:['أكثر من عقار','Plus que l’immobilier','More than property'],servicesTitle:['كل ما يحتاجه منزلك، في مكان واحد.','Tout pour votre maison, au même endroit.','Everything for your home, in one place.'],servicesCopy:['نعمل على تطوير قسم للخدمات المنزلية. طلب الخدمات وتسجيل الفنيين غير متاحين بعد.','La rubrique services est en cours de développement. Les demandes et inscriptions ne sont pas encore disponibles.','Home services are in development. Requests and provider registration are not available yet.'],coming:['قيد التطوير','En développement','In development'],footerTag:['مساحتك تبدأ من هنا.','Votre espace commence ici.','Your place starts here.'],privacy:['الخصوصية','Confidentialité','Privacy'],terms:['الشروط','Conditions','Terms'],account:['حسابك','Votre compte','Your account'],authCopy:['سجّل الدخول لحفظ العقارات وإرسال الإعلانات.','Connectez-vous pour enregistrer des favoris et envoyer une annonce.','Sign in to save properties and submit listings.'],email:['البريد الإلكتروني','Adresse e-mail','Email address'],password:['كلمة المرور','Mot de passe','Password'],signUp:['إنشاء حساب','Créer un compte','Create account'],postKicker:['إعلان جديد','Nouvelle annonce','New listing'],postTitle:['أضف عقارك.','Publiez votre bien.','List your property.'],postCopy:['سيُرسل إعلانك للمراجعة قبل نشره. رقم التواصل والموقع المعروض سيكونان متاحين للعامة بعد الموافقة.','Votre annonce sera vérifiée avant publication. Le numéro et la localisation indiqués seront publics après approbation.','Your listing will be reviewed before publication. The contact number and displayed location will be public after approval.'],title:['عنوان الإعلان','Titre de l’annonce','Listing title'],price:['السعر · DJF','Prix · DJF','Price · DJF'],district:['المنطقة','Région','District'],neighborhood:['الحي (اختياري)','Quartier (facultatif)','Neighborhood (optional)'],area:['المساحة م² (اختياري)','Surface m² (facultatif)','Area m² (optional)'],beds:['غرف النوم (اختياري)','Chambres (facultatif)','Bedrooms (optional)'],baths:['الحمامات (اختياري)','Salles de bain (facultatif)','Bathrooms (optional)'],phone:['رقم التواصل الدولي','Téléphone international','International phone number'],description:['الوصف','Description','Description'],sendReview:['إرسال للمراجعة ↗','Soumettre pour vérification ↗','Submit for review ↗'],propertyDetails:['تفاصيل العقار','Détails du bien','Property details'],apartment:['شقة','Appartement','Apartment'],house:['منزل','Maison','House'],villa:['فيلا','Villa','Villa'],land:['أرض','Terrain','Land'],building:['مبنى','Immeuble','Building'],shop:['محل','Local commercial','Shop'],office:['مكتب','Bureau','Office'],warehouse:['مستودع','Entrepôt','Warehouse'],empty:['لا توجد إعلانات منشورة تطابق بحثك حالياً.','Aucune annonce publiée ne correspond à votre recherche.','No published listings match your search right now.'],emptyFav:['لا توجد عقارات محفوظة حالياً.','Aucun favori pour le moment.','No saved properties yet.'],notConfigured:['الاتصال بقاعدة البيانات غير مهيأ لهذه النسخة. لا يمكن عرض الإعلانات أو إرسالها حالياً.','La base de données n’est pas configurée pour cette version. Les annonces ne sont pas disponibles.','The database is not configured for this version. Listings are unavailable.'],loadError:['تعذر تحميل الإعلانات. يرجى المحاولة مجدداً.','Impossible de charger les annonces. Veuillez réessayer.','Could not load listings. Please try again.'],saving:['جارٍ الحفظ…','Enregistrement…','Saving…'],authError:['تعذر إتمام العملية. تحقق من البيانات وحاول مجدداً.','Opération impossible. Vérifiez vos informations et réessayez.','Could not complete the request. Check your details and try again.'],confirmEmail:['تحقق من بريدك لتأكيد الحساب قبل تسجيل الدخول.','Vérifiez votre e-mail pour confirmer votre compte avant de vous connecter.','Check your email to confirm your account before signing in.'],sent:['تم إرسال الإعلان بنجاح وهو بانتظار المراجعة.','Annonce envoyée avec succès et en attente de vérification.','Listing submitted successfully and awaiting review.'],postError:['تعذر تأكيد إرسال الإعلان. تحقق من «حسابي» قبل المحاولة مجدداً.','Impossible de confirmer l’envoi. Vérifiez votre compte avant de réessayer.','Could not confirm submission. Check My account before trying again.'],details:['التفاصيل ↗','Détails ↗','Details ↗'],contact:['اتصل بالمالك','Appeler','Call owner'],share:['مشاركة عبر واتساب','Partager sur WhatsApp','Share on WhatsApp'],logout:['تسجيل الخروج','Déconnexion','Sign out'],signedIn:['تم تسجيل الدخول','Connecté','Signed in'],noPhoto:['صورة العقار غير متاحة','Photo non disponible','Property photo unavailable'],favError:['تعذر تحديث المفضلة. حاول مجدداً.','Impossible de modifier les favoris. Réessayez.','Could not update favorites. Try again.'],favorite:['حفظ في المفضلة','Ajouter aux favoris','Add to favorites'],unfavorite:['إزالة من المفضلة','Retirer des favoris','Remove from favorites'],legalSoon:['السياسات القانونية قيد الإعداد','Mentions légales en préparation','Legal policies in preparation'],signupDisabled:['إنشاء الحسابات غير متاح حالياً حتى اكتمال إعداد البريد وروابط التأكيد.','La création de compte sera disponible après configuration des e-mails de confirmation.','Account registration is unavailable until confirmation email and redirects are configured.']
};
Object.assign(translations, {
  whatsappOwner:['تواصل مع المعلن عبر واتساب','Contacter l’annonceur sur WhatsApp','Message the advertiser on WhatsApp'],
  servicesBrowse:['اكتشف الخدمات ↗','Découvrir les services ↗','Explore services ↗'],servicesLiveCopy:['تصفح الخدمات المنزلية وتواصل مع مقدميها مباشرة.','Découvrez les services et contactez directement les prestataires.','Browse home services and contact providers directly.'],
  mobileNavigation:['التنقل السريع','Navigation rapide','Quick navigation'],mobileHome:['الرئيسية','Accueil','Home'],mobileSearch:['بحث','Recherche','Search'],mobilePost:['أضف عقاراً','Publier','List'],mobileAccount:['حسابي','Mon compte','Account'],
  copyLink:['نسخ رابط الإعلان','Copier le lien','Copy listing link'],linkCopied:['تم نسخ الرابط.','Lien copié.','Link copied.'],copyUnavailable:['تعذر النسخ؛ يمكنك نسخ الرابط التالي:','Copie impossible ; copiez ce lien :','Could not copy; copy this link:'],

  reportTitle:['الإبلاغ عن الإعلان','Signaler cette annonce','Report this listing'],
  reportExplanation:['اختر سبب البلاغ، وستراجعه الإدارة. يمكنك الإبلاغ مرة واحدة عن الإعلان.','Choisissez un motif pour l’équipe de modération. Un seul signalement par annonce.','Choose a reason for moderation. You may report each listing once.'],
  reportReason:['سبب البلاغ','Motif','Reason'],reportChoose:['اختر السبب','Choisir un motif','Choose a reason'],
  reportMisleading:['معلومات مضللة','Informations trompeuses','Misleading information'],reportFraud:['احتيال محتمل','Fraude possible','Possible fraud'],reportInappropriate:['محتوى غير مناسب','Contenu inapproprié','Inappropriate content'],reportOther:['سبب آخر','Autre motif','Other reason'],
  saveSearch:['تنبيهي بالعقارات المطابقة','M’alerter des biens correspondants','Alert me to matching properties'],
  searchSaved:['حُفظ البحث. ستظهر المطابقات المنشورة لاحقاً في حسابك؛ حفظ بحث جديد يستبدل السابق.','Recherche enregistrée. Les nouvelles annonces apparaîtront dans votre compte ; une nouvelle recherche remplace la précédente.','Search saved. New matches appear in your account; saving another search replaces it.'],
  searchFailure:['تعذر حفظ البحث. تحقق من الفلاتر وحاول مجدداً.','Impossible d’enregistrer la recherche. Vérifiez les filtres.','Could not save the search. Check the filters and try again.'],
  alertsTitle:['تنبيهات بحثك المحفوظ','Alertes de votre recherche','Saved search alerts'],
  alertsExplanation:['تظهر أحدث العقارات المطابقة التي نُشرت بعد حفظ البحث، حتى 50 عقاراً. تُعرض داخل الموقع فقط.','Les 50 dernières annonces correspondantes publiées après l’enregistrement s’affichent ici uniquement.','Up to 50 matching listings published after saving appear here in the site only.'],
  alertsEmpty:['لا توجد مطابقات جديدة، أو لم تحفظ بحثاً بعد.','Aucune nouvelle annonce correspondante ou aucune recherche enregistrée.','No new matches, or no saved search yet.'],
  alertsFailure:['تعذر تحميل التنبيهات. حاول مجدداً.','Impossible de charger les alertes. Réessayez.','Could not load alerts. Please try again.'],
  removeSearch:['إلغاء البحث المحفوظ','Supprimer la recherche','Remove saved search'],searchRemoved:['أُلغي البحث المحفوظ.','Recherche supprimée.','Saved search removed.'],
  metricViews:['مشاهدات مسجلة','Vues de membres','Signed-in views'],metricContacts:['نقرات تواصل مسجلة','Clics de contact de membres','Signed-in contact clicks'],
  metricsNote:['آخر 30 يوماً، مرة واحدة لكل حساب وإعلان ونوع في اليوم. النقر لا يعني اتصالاً ناجحاً؛ الأعداد تقريبية ولا تشمل الزوار غير المسجلين.','Sur 30 jours : une fois par compte, annonce et type par jour. Les clics ne garantissent pas un contact ; les visiteurs non connectés sont exclus.','Last 30 days: once per account, listing and event type per day. Clicks do not guarantee contact; signed-out visitors are excluded.'],
  metricsError:['تعذر تحميل الإحصاءات.','Impossible de charger les statistiques.','Could not load statistics.'],

  reportSend:['إرسال البلاغ','Envoyer le signalement','Send report'],reportSuccess:['تم إرسال البلاغ للمراجعة.','Signalement envoyé pour examen.','Report sent for review.'],
  reportFailure:['تعذر إرسال البلاغ. قد تكون أبلغت مسبقاً أو وصلت إلى الحد اليومي.','Signalement impossible : déjà signalé ou limite quotidienne atteinte.','Could not send the report. You may have reported it already or reached the daily limit.'],


  topline:['مساحات أجمل لحياة أفضل','De plus beaux espaces pour mieux vivre','Better spaces for better living'],navDiscover:['اكتشف','Découvrir','Discover'],howLink:['تعرّف علينا','En savoir plus','Get to know us'],illustrative:['صورة تصورية مولّدة بالذكاء الاصطناعي','Image conceptuelle générée par IA','AI-generated conceptual image'],searchTitle:['لنجد المكان المناسب لك','Trouvons le lieu qui vous ressemble','Let’s find your place'],searchSub:['ابحث حسب ما يهمك','Cherchez selon vos critères','Search by what matters to you'],promiseOne:['عقارات لمختلف احتياجاتك','Des biens pour vos besoins','Properties for your needs'],promiseTwo:['تواصل مباشر','Contact direct','Direct contact'],promiseThree:['مصممة لجيبوتي','Pensé pour Djibouti','Made for Djibouti'],reset:['مسح الفلاتر','Effacer les filtres','Clear filters'],sortLabel:['ترتيب النتائج','Trier les résultats','Sort results'],newest:['الأحدث أولاً','Plus récents','Newest first'],priceLow:['السعر: الأقل أولاً','Prix croissant','Price: low to high'],priceHigh:['السعر: الأعلى أولاً','Prix décroissant','Price: high to low'],emptyTitle:['المكان المناسب في انتظارك','Votre lieu vous attend','Your place is waiting'],loading:['جارٍ تحميل العقارات…','Chargement des annonces…','Loading properties…'],results:['إعلان معروض (بحد أقصى 100)','annonces affichées (100 maximum)','listings shown (100 maximum)'],categoriesKicker:['ابدأ من هنا','Commencez ici','Start here'],categoriesTitle:['مساحة لكل طموح.','Un espace pour chaque ambition.','A space for every ambition.'],categoriesCopy:['أيّاً كان ما تبحث عنه، اجعل رحلتك تبدأ بالاختيار المناسب.','Quel que soit votre projet, commencez par le bon choix.','Whatever you are looking for, begin with the right choice.'],viewAll:['عرض كل العقارات ↗','Voir tous les biens ↗','View all properties ↗'],categoryNote:['الصور للتوضيح وليست إعلانات عقارية.','Images illustratives, pas des annonces.','Illustrative images, not property listings.'],plumbing:['السباكة','Plomberie','Plumbing'],electricity:['الكهرباء','Électricité','Electrical'],interiors:['التصميم الداخلي','Décoration intérieure','Interior design'],cleaning:['التنظيف','Nettoyage','Cleaning'],ownerKicker:['لديك عقار؟','Vous avez un bien ?','Have a property?'],ownerTitle:['المكان المناسب لشخص آخر، يبدأ بك.','Le bon endroit pour quelqu’un commence avec vous.','Someone’s right place starts with you.'],ownerCopy:['أرسل تفاصيل عقارك للمراجعة، واتخذ خطوتك الأولى معنا.','Envoyez votre annonce pour vérification et commencez avec nous.','Submit your property for review and take the first step with us.'],footerCopy:['وجهتك للبحث عن مكان يستحق أن تسميه منزلاً.','Votre destination pour trouver un lieu où vous sentir chez vous.','Your destination for finding a place to call home.'],footerExplore:['استكشف','Explorer','Explore'],backTop:['العودة للأعلى ↑','Retour en haut ↑','Back to top ↑'],accountKicker:['مساحتك الخاصة','Votre espace','Your space'],myListings:['إعلاناتي','Mes annonces','My listings'],myAccount:['حسابي','Mon compte','My account'],myEmpty:['لم ترسل أي إعلانات بعد.','Vous n’avez pas encore envoyé d’annonce.','You haven’t submitted any listings yet.'],myError:['تعذر تحميل إعلاناتك. حاول مجدداً.','Impossible de charger vos annonces. Réessayez.','Could not load your listings. Please try again.'],pending:['بانتظار المراجعة','En attente de vérification','Pending review'],published:['منشور','Publié','Published'],rejected:['مرفوض','Refusé','Rejected'],edit:['تعديل','Modifier','Edit'],delete:['حذف','Supprimer','Delete'],deleteConfirm:['هل تريد حذف هذا الإعلان نهائياً؟','Supprimer définitivement cette annonce ?','Permanently delete this listing?'],deleteError:['تعذر حذف الإعلان. حاول مجدداً.','Impossible de supprimer l’annonce. Réessayez.','Could not delete the listing. Please try again.'],editTitle:['تعديل الإعلان','Modifier l’annonce','Edit listing'],saveChanges:['حفظ التعديلات ↗','Enregistrer ↗','Save changes ↗'],saved:['تم حفظ التعديلات. الإعلان ما زال بانتظار المراجعة.','Modifications enregistrées. L’annonce reste en attente.','Changes saved. The listing remains pending review.'],editOnlyPending:['يمكن تعديل الإعلانات التي تنتظر المراجعة فقط.','Seules les annonces en attente peuvent être modifiées.','Only pending listings can be edited.']
});
Object.assign(translations, {
  mapTitle:['حدد الموقع (اختياري)','Emplacement sur la carte (facultatif)','Location on map (optional)'],
  mapPrivacy:['عند فتح الخريطة يوضع دبوس مبدئي؛ حرّكه لموقع العقار. سيظهر الموقع الدقيق للجميع بعد النشر. الخرائط من OpenStreetMap.','Un repère initial est placé à l’ouverture ; déplacez-le vers le bien. La position exacte sera publique après publication. Carte OpenStreetMap.','Opening the map places an initial pin; move it to the property. The exact location will be public after publication. Map by OpenStreetMap.'],
  openMap:['اختيار الموقع على الخريطة','Choisir sur la carte','Choose on map'],
  mapHint:['اسحب الدبوس إلى موقع العقار أو اضغط على الخريطة.','Déplacez le repère ou touchez la carte.','Drag the pin to the property or tap the map.'],
  postBasics:['تفاصيل العقار','Détails du bien','Property details'], postBasicsHint:['أخبرنا عن المكان الذي تريد عرضه','Parlez-nous de votre bien','Tell us about your property'],
  useLocation:['◎ استخدام موقعي الحالي','◎ Utiliser ma position actuelle','◎ Use my current location'],
  locating:['جارٍ تحديد موقعك…','Localisation en cours…','Finding your location…'],
  locationFound:['تم تحديد موقعك. يمكنك تحريك الدبوس لتعديله.','Position trouvée. Déplacez le repère si nécessaire.','Location found. Drag the pin to adjust it.'],
  locationDenied:['لم نتمكن من الوصول إلى موقعك. تحقق من إذن الموقع أو اختر الموقع على الخريطة.','Position inaccessible. Vérifiez les autorisations ou choisissez sur la carte.','Location unavailable. Check location permission or choose on the map.'],
  locationUnsupported:['الموقع الحالي غير متاح في هذا المتصفح. اختر الموقع على الخريطة.','Géolocalisation indisponible. Choisissez sur la carte.','Location is unavailable in this browser. Choose on the map.'],
  manualCoordinates:['إدخال الإحداثيات يدوياً','Saisir les coordonnées manuellement','Enter coordinates manually'],

  latitude:['خط العرض','Latitude','Latitude'], longitude:['خط الطول','Longitude','Longitude'], clearLocation:['إزالة الموقع','Retirer la position','Remove location'],
  locationPair:['أدخل خط العرض وخط الطول معاً أو اتركهما فارغين.','Saisissez les deux coordonnées ou laissez-les vides.','Enter both coordinates or leave both blank.'],
  viewMap:['عرض الموقع على الخريطة','Voir sur la carte','View location on map'],
  authTitle:['تسجيل الدخول بسهولة','Connectez-vous simplement','Sign in easily'],
  authIntro:['اختر الطريقة المناسبة لك لإدارة إعلاناتك ومفضّلتك.','Choisissez une méthode pour gérer vos annonces et favoris.','Choose how to manage your listings and favorites.'],
  heroImageTitle:['اكتشف عقارات جيبوتي','Découvrez les biens à Djibouti','Discover properties in Djibouti'],
  heroIllustrative:['صورة توضيحية وليست إعلاناً عقارياً','Image illustrative, pas une annonce immobilière','Illustrative image, not a property listing'],
  compareTitle:['قارن اختياراتك','Comparez vos choix','Compare your choices'],
  compareKicker:['اختيار أوضح','Un choix plus clair','A clearer choice'],
  compareDescription:['تفاصيل الإعلانات المنشورة كما يعرضها أصحابها.','Informations des annonces publiées, telles que fournies par les annonceurs.','Published listing details as provided by their advertisers.'],
  compareLocal:['اختياراتك محفوظة في هذا المتصفح فقط.','Vos choix sont enregistrés uniquement dans ce navigateur.','Your choices are saved only in this browser.'],
  compareClear:['مسح','Effacer','Clear'],
  compareOpen:['مقارنة العقارات','Comparer les biens','Compare properties'],
  compareSelect:['أضف للمقارنة','Ajouter à la comparaison','Add to compare'],
  compareRemove:['إزالة من المقارنة','Retirer de la comparaison','Remove from compare'],
  compareSelected:['عقار للمقارنة · حتى 3','bien(s) à comparer · 3 maximum','selected to compare · up to 3'],
  compareLimit:['يمكن مقارنة 3 عقارات كحد أقصى. أزل عقاراً لإضافة آخر.','Vous pouvez comparer 3 biens au maximum. Retirez-en un pour en ajouter un autre.','You can compare up to 3 properties. Remove one to add another.'],
  compareNeedTwo:['اختر عقارين على الأقل للمقارنة.','Choisissez au moins deux biens à comparer.','Choose at least two properties to compare.'],
  compareMissing:['بعض العقارات لم تعد منشورة أو متاحة.','Certains biens ne sont plus publiés ou disponibles.','Some properties are no longer published or available.'],
  compareStorage:['تعذر حفظ المقارنة في هذا المتصفح.','Impossible d’enregistrer la comparaison dans ce navigateur.','Could not save the comparison in this browser.'],
  compareError:['تعذرت المقارنة حالياً. يرجى المحاولة مجدداً.','Comparaison impossible pour le moment. Réessayez.','Could not load the comparison. Please try again.'],
  compareUnavailable:['غير محدد','Non indiqué','Not specified'],
  compareType:['نوع العقار','Type de bien','Property type'],
  compareLocation:['الموقع','Localisation','Location'],
  compareTransaction:['العملية','Transaction','Transaction'],
  comparePrice:['السعر','Prix','Price'],
  moreFilters:['خيارات بحث إضافية','Plus de critères','More search options'],
  minPrice:['أقل سعر · DJF','Prix minimum · DJF','Minimum price · DJF'],
  areaShort:['المساحة','Surface','Area'],
  bedsShort:['غرف النوم','Chambres','Bedrooms'],
  bathsShort:['الحمامات','Salles de bain','Bathrooms'],
  minBedrooms:['غرف النوم · على الأقل','Chambres · minimum','Bedrooms · minimum'],
  anyBedrooms:['أي عدد','Indifférent','Any number'],
  invalidPrice:['أدخل أسعاراً صحيحة، وتأكد أن الحد الأدنى لا يتجاوز الحد الأعلى.','Saisissez des prix valides : le minimum ne doit pas dépasser le maximum.','Enter valid prices; the minimum cannot exceed the maximum.'],
  showingResults:['عقار معروض','biens affichés','properties shown'],
  loadMore:['عرض المزيد من العقارات','Afficher plus de biens','Show more properties'],
  loadingMore:['جارٍ تحميل المزيد…','Chargement…','Loading more…'],
  loadMoreError:['تعذر تحميل المزيد. حاول مرة أخرى.','Impossible de charger plus de biens. Réessayez.','Could not load more properties. Try again.'],
  guestFavoritesNote:['تُحفظ مفضلة الزوار في هذا المتصفح فقط.','Les favoris des visiteurs sont enregistrés uniquement sur ce navigateur.','Visitor favorites are saved only in this browser.'],
  guestPostNote:['الإعلان للمراجعة قبل النشر. احتفظ ببياناتك على هذا الجهاز؛ قد لا يمكن استعادة الإعلان عند فقدانها. للتعديل تواصل مع الإدارة.','Votre annonce sera vérifiée. Conservez les données de ce navigateur : elles peuvent être perdues. Pour modifier une annonce, contactez l’administration.','Your listing will be reviewed. Keep this browser’s data; access may be lost if it is cleared. Contact the administrator to make changes.'],
  skipListings:['انتقل إلى العقارات','Aller aux annonces','Skip to listings'],
  promiseOneHint:['اكتشف الخيارات المتاحة','Découvrez les biens disponibles','Explore available listings'],
  promiseTwoHint:['مع صاحب الإعلان','Avec l’annonceur','With the advertiser'],
  promiseThreeHint:['ابحث حسب المدينة والميزانية','Cherchez par ville et budget','Search by city and budget'],
  retryListings:['إعادة المحاولة','Réessayer','Try again'],
  captchaPrompt:['أكمل التحقق الأمني قبل المتابعة.','Terminez la vérification de sécurité avant de continuer.','Complete the security check before continuing.'],
  captchaRequired:['يرجى إكمال التحقق الأمني ثم المحاولة مجدداً.','Terminez la vérification de sécurité, puis réessayez.','Please complete the security check and try again.'],
  captchaLoadError:['تعذر تحميل التحقق الأمني. تحقق من الاتصال وأعد فتح النافذة للمحاولة مجدداً.','Vérification indisponible. Vérifiez votre connexion et rouvrez la fenêtre.','Security check could not load. Check your connection and reopen the window.'],
  designPreviewNotice:['هذه معاينة للتصميم فقط. عرض الإعلانات ونشرها والخدمات غير مفعّلة فيها.','Aperçu du design uniquement. Les annonces et services sont désactivés.','Design preview only. Listings and services are disabled.'],
  guestUnavailable:['النشر للزوار غير متاح مؤقتاً حتى تكتمل إعدادات الحماية.','La publication sans compte est temporairement indisponible pendant la configuration de sécurité.','Guest posting is temporarily unavailable while security is configured.'],
  guestStartError:['تعذر بدء جلسة الزائر. يرجى المحاولة لاحقاً.','Impossible de démarrer la session visiteur. Réessayez plus tard.','Could not start a guest session. Please try again later.'],
  guestPhotoError:['تعذر تأكيد رفع الصور. قد يكون الإعلان غير مكتمل؛ تواصل مع الإدارة قبل إعادة الإرسال.','Le transfert des photos n’a pas pu être confirmé. Contactez l’administration avant de réessayer.','Photo upload could not be confirmed. Contact the administrator before resubmitting.'],
  guestPostError:['تعذر تأكيد إرسال الإعلان. تواصل مع الإدارة قبل إعادة الإرسال لتجنب التكرار.','L’envoi n’a pas pu être confirmé. Contactez l’administration avant de réessayer pour éviter les doublons.','Submission could not be confirmed. Contact the administrator before resubmitting to avoid duplicates.'],
  googleIntro:['تابع باستخدام حساب Google أو Facebook دون كلمة سر أو رابط بريد.','Connectez-vous avec Google ou Facebook, sans mot de passe ni lien par e-mail.','Continue with Google or Facebook without a password or email link.'],
  emailAlternative:['خيار آخر: رابط البريد الإلكتروني','Autre option : lien par e-mail','Another option: email link'],
  googleSignIn:['المتابعة باستخدام Google','Continuer avec Google','Continue with Google'],
  facebookSignIn:['المتابعة باستخدام Facebook','Continuer avec Facebook','Continue with Facebook'],
  microsoftSignIn:['المتابعة باستخدام Microsoft','Continuer avec Microsoft','Continue with Microsoft'],
  providerUnavailable:['غير متاح حالياً حتى اكتمال الإعداد','Indisponible pendant la configuration','Unavailable until setup is complete'],
  socialError:['تعذر بدء تسجيل الدخول. يرجى المحاولة مجدداً.','Impossible de démarrer la connexion. Réessayez.','Could not start sign-in. Please try again.'],
  orEmail:['أو عبر البريد الإلكتروني','ou par e-mail','or use email'],
  magicCopy:['أدخل بريدك الإلكتروني وسنرسل إليك رابطاً آمناً لتسجيل الدخول أو إنشاء حساب، دون كلمة مرور.','Saisissez votre adresse e-mail pour recevoir un lien de connexion ou de création de compte, sans mot de passe.','Enter your email to receive a secure link to sign in or create an account, with no password.'],
  sendMagicLink:['إرسال رابط الدخول','Envoyer le lien de connexion','Send sign-in link'],
  magicHint:['افتح الرابط من بريدك لإكمال الدخول. تحقق من الرسائل غير المرغوب فيها وانتظر دقيقة قبل إعادة الإرسال.','Ouvrez le lien reçu par e-mail. Vérifiez les indésirables et attendez une minute avant de réessayer.','Open the link in your email to continue. Check spam and wait a minute before requesting another link.'],
  magicSending:['جارٍ إرسال الرابط…','Envoi du lien…','Sending your link…'],
  magicSent:['إذا أمكن إرسال الرابط إلى هذا البريد، ستصلك رسالة لتسجيل الدخول. تحقق من صندوق البريد والرسائل غير المرغوب فيها.','Si cet e-mail peut recevoir le lien, un message de connexion vous sera envoyé. Vérifiez votre boîte de réception et les indésirables.','If a link can be sent to this address, check your inbox and spam folder for a sign-in email.'],
  magicError:['تعذّر إرسال الرابط. يرجى المحاولة لاحقاً.','Impossible d’envoyer le lien. Réessayez plus tard.','Could not send the link. Please try again later.'],
  magicDisabled:['الدخول بالبريد غير متاح في هذه النسخة حتى اكتمال إعداد البريد وروابط العودة.','La connexion par e-mail est indisponible tant que les e-mails et les redirections ne sont pas configurés.','Email sign-in is unavailable until email and redirects are configured.'],
  languageTitle:['اللغة','Langue','Language'], chooseLanguage:['اختر لغتك','Choisissez votre langue','Choose your language'],
  languageDescription:['اختر اللغة التي تفضّل تصفح الموقع بها.','Choisissez la langue dans laquelle vous souhaitez parcourir le site.','Choose the language you prefer to browse the site in.'],
  forgotPassword:['نسيت كلمة المرور؟','Mot de passe oublié ?','Forgot password?'], resetTitle:['استعادة كلمة المرور','Réinitialiser le mot de passe','Reset password'],
  resetCopy:['أدخل بريدك وسنرسل رابط الاستعادة إن أمكن.','Saisissez votre adresse e-mail pour recevoir un lien si possible.','Enter your email to receive a reset link if possible.'], sendReset:['إرسال رابط الاستعادة','Envoyer le lien','Send reset link'],
  resetSent:['إذا كان البريد مؤهلاً، فستصلك رسالة برابط الاستعادة.','Si cette adresse est éligible, vous recevrez un lien.','If this email is eligible, a reset link will be sent.'], resetError:['تعذر إرسال الطلب. حاول لاحقاً.','Impossible de traiter la demande. Réessayez plus tard.','Could not process the request. Try again later.'],
  resetDisabled:['استعادة كلمة المرور غير متاحة حتى اكتمال إعداد البريد.','La récupération sera disponible après configuration des e-mails.','Password recovery is unavailable until email is configured.'],
  changePassword:['تغيير كلمة المرور','Modifier le mot de passe','Change password'], currentPassword:['كلمة المرور الحالية','Mot de passe actuel','Current password'], newPassword:['كلمة المرور الجديدة (8 أحرف على الأقل)','Nouveau mot de passe (8 caractères minimum)','New password (at least 8 characters)'], confirmPassword:['تأكيد كلمة المرور الجديدة','Confirmer le nouveau mot de passe','Confirm new password'], savePassword:['حفظ كلمة المرور','Enregistrer le mot de passe','Save password'],
  passwordsMismatch:['كلمتا المرور غير متطابقتين.','Les mots de passe ne correspondent pas.','Passwords do not match.'], passwordError:['تعذر تغيير كلمة المرور. تحقق من البيانات وحاول مجدداً.','Impossible de modifier le mot de passe. Vérifiez vos informations et réessayez.','Could not change the password. Check your details and try again.'],
  passwordSaved:['تم تغيير كلمة المرور.','Mot de passe modifié.','Password changed.'], recoveryTitle:['اختر كلمة مرور جديدة','Choisissez un nouveau mot de passe','Choose a new password'],
  linkError:['الرابط غير صالح أو انتهت صلاحيته. اطلب رابطاً جديداً.','Ce lien est invalide ou expiré. Demandez-en un nouveau.','This link is invalid or expired. Request a new one.'],
  signOutOthers:['الخروج من الأجهزة الأخرى','Déconnecter les autres appareils','Sign out other devices'], othersDone:['تم تسجيل الخروج من الأجهزة الأخرى.','Les autres appareils ont été déconnectés.','Other devices have been signed out.'],
  hidden:['مخفي مؤقتاً','Masqué temporairement','Temporarily hidden'], blocked:['محظور','Bloqué','Blocked'],
  postHeroCopy:['خطوات بسيطة لتصل إلى الباحثين عن مكانهم القادم في جيبوتي.','Quelques étapes pour rencontrer ceux qui cherchent leur futur lieu à Djibouti.','A few simple steps to reach people looking for their next place in Djibouti.'],
  postCompletion:['اكتمال البيانات المطلوبة','Champs obligatoires remplis','Required fields completed'],
  postIntro:['كل عقار له حكاية. لنبدأ بالتفاصيل.','Chaque bien a une histoire. Commençons.','Every property has a story. Let’s start.'],
  requiredHint:['الحقول المطلوبة مميزة بنجمة *','Les champs obligatoires sont marqués d’un *','Required fields are marked with *'],
  postSections:['أقسام الإعلان','Sections de l’annonce','Listing sections'],
  postLocation:['الموقع','Localisation','Location'], postLocationHint:['ساعد المهتمين على اكتشاف موقع العقار','Aidez les visiteurs à situer votre bien','Help visitors discover where your property is'],
  postPhotos:['الصور','Photos','Photos'], postContact:['الوصف والتواصل','Description et contact','Description and contact'], postContactHint:['أخبر المهتمين بالمزيد عن عقارك','Donnez plus de détails sur votre bien','Tell interested visitors more about your property'],
  postPhotoLead:['الصور الواضحة تساعد إعلانك على التميز','De belles photos mettent votre annonce en valeur','Clear photos help your listing stand out'], choosePhotos:['أضف صوراً لعقارك','Ajoutez des photos de votre bien','Add photos of your property'], photoFormats:['JPEG، PNG، WebP · حتى 8 صور','JPEG, PNG, WebP · 8 photos maximum','JPEG, PNG, WebP · up to 8 photos'],
  uploadingPhotos:['جارٍ رفع الصور','Transfert des photos','Uploading photos'],
  photoCount:['صور محددة','photos sélectionnées','photos selected'], removePhoto:['إزالة الصورة','Supprimer la photo','Remove photo'], coverPhoto:['الغلاف','Couverture','Cover'],
  titleExample:['مثلاً: شقة مشرقة بالقرب من البحر','Ex. : Appartement lumineux près de la mer','e.g. Bright apartment near the sea'], neighborhoodExample:['اكتب اسم الحي يدوياً','Saisissez le nom du quartier','Enter the neighborhood name'], descriptionExample:['صف المساحة والمميزات وما يجعل هذا العقار مميزاً...','Décrivez l’espace, les équipements et les atouts du bien...','Describe the space, amenities and what makes it special...'],
  characters:['حرفاً','caractères','characters'], postReviewNote:['سيُراجع إعلانك قبل ظهوره للزوار','Votre annonce sera vérifiée avant publication','Your listing will be reviewed before it appears'],
  photosLabel:['صور العقار (اختياري)','Photos du bien (facultatif)','Property photos (optional)'],
  photosHint:['اختر حتى 8 صور، بحد 5 ميغابايت لكل صورة. ستُعاد معالجة الصور لإزالة بياناتها الوصفية؛ لا تضع فيها معلومات لا ترغب بنشرها.','Jusqu’à 8 photos de 5 Mo. Les images sont réencodées pour supprimer les métadonnées ; évitez les informations privées.','Choose up to 8 photos, 5 MB each. Photos are re-encoded to remove metadata; avoid including private information.'],
  photoInvalid:['اختر حتى 8 صور JPEG أو PNG أو WebP، بحجم لا يتجاوز 5 ميغابايت لكل صورة.','Choisissez au maximum 8 photos JPEG, PNG ou WebP de 5 Mo chacune.','Choose up to 8 JPEG, PNG or WebP photos, at most 5 MB each.'],
  photoPrepareError:['تعذرت معالجة إحدى الصور. لم يُنشأ الإعلان. حاول بصور أخرى أو متصفح آخر.','Impossible de traiter une photo. L’annonce n’a pas été créée. Essayez d’autres photos ou un autre navigateur.','A photo could not be processed. No listing was created. Try other photos or another browser.'],
  photoUploadError:['تعذر تأكيد رفع الصور. تحقق من الإعلان في «حسابي»؛ إن كان الرفع غير مكتمل احذفه وحاول مجدداً.','Impossible de confirmer le transfert. Vérifiez votre annonce dans votre compte ; si le transfert est incomplet, supprimez-la et recommencez.','Could not confirm the photo upload. Check the listing in My account; if incomplete, delete it and try again.'],
  photoIncomplete:['رفع الصور غير مكتمل؛ احذف الإعلان وأرسله من جديد.','Transfert incomplet ; supprimez l’annonce et recommencez.','Photo upload incomplete; delete this listing and submit it again.'],
  photoRemoveError:['تعذر حذف الصور أو الإعلان. ربما حُذفت بعض الصور؛ يرجى المحاولة مجدداً.','Suppression impossible. Certaines photos ont peut-être été supprimées ; réessayez.','Could not delete photos or listing. Some photos may have been deleted; please retry.'],
  closeLanguage:['إغلاق','Fermer','Close'], navigation:['التنقل الرئيسي','Navigation principale','Main navigation']
});
let lang = 'ar';
try { lang = localStorage.getItem('mison:language') || 'ar'; } catch { /* Storage may be blocked in private browsing. */ }
if (!['ar','fr','en'].includes(lang)) lang = 'ar';
const t = key => translations[key]?.[['ar','fr','en'].indexOf(lang)] || key;
const types = ['apartment','house','villa','land','building','shop','office','warehouse'];
let recoveryMode = false, sendingMagicLink = false, socialBusy = false;
let session = null, properties = [], favoriteIds = new Set(), onlyFavorites = false, myProperties = [], editingId = null, listState = 'loading', loadVersion = 0;
const PAGE_SIZE=12; let nextOffset=0, hasMore=false, loadingMore=false, loadedQuery='';
const pendingFavorites = new Set();
const UUID_PATTERN=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let compareIds=[];
try {const saved=JSON.parse(localStorage.getItem('mison:compare')||'[]'); if(Array.isArray(saved))compareIds=[...new Set(saved.filter(id=>typeof id==='string' && UUID_PATTERN.test(id)))].slice(0,3);} catch { /* private browsing */ }
let compareVersion=0;
let selectedPhotos = [], photoSelectionError = false, myEngagement = null;
function options(select, includeAll) {
  const old = select.value;
  select.innerHTML = (includeAll ? `<option value="">${escapeHtml(t('allTypes'))}</option>` : '') + types.map(type => `<option value="${type}">${escapeHtml(t(type))}</option>`).join('');
  select.value = types.includes(old) || (includeAll && !old) ? old : types[0];
}
function translate() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('#language-label').textContent = { ar:'العربية', fr:'Français', en:'English' }[lang];
  $('#language-button').setAttribute('aria-label', `${t('languageTitle')} · ${{ ar:'العربية', fr:'Français', en:'English' }[lang]}`);
  $('#language-close').setAttribute('aria-label', t('closeLanguage'));
  document.querySelectorAll('.language-option').forEach(option => option.setAttribute('aria-pressed', String(option.dataset.language === lang)));
  try {localStorage.setItem('mison:language',lang);} catch { /* Language still works for this page. */ }
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  document.querySelectorAll('[data-placeholder]').forEach(el => { el.placeholder = t(el.dataset.placeholder); });
  if(config.servicesEnabled) $('#services-copy').textContent=t('servicesLiveCopy');
  document.querySelectorAll('[data-service-coming]').forEach(el=>{el.hidden=Boolean(config.servicesEnabled);});
  document.querySelectorAll('[data-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.aria)); });
  options($('#search-type'), true); options($('#post-type'), false);
  $('#account-button').textContent = session ? t('myAccount') : t('signIn');
  $('#post-form [type=submit]').textContent = t(editingId ? 'saveChanges' : 'sendReview');
  $('#post-dialog h2').textContent = t(editingId ? 'editTitle' : 'postTitle');
  $('#photo-section').hidden=Boolean(editingId);
  $('[data-post-jump=photo-section]').hidden=Boolean(editingId);
  updatePostIndicators(); renderPhotoPreviews();
  if (session && $('#account-dialog').open) renderMyListings();
  const emailAvailable = Boolean(client && config.signupEnabled && config.authRedirectUrl);
  $('#auth-form [type=submit]').disabled = !emailAvailable || sendingMagicLink;
  for (const [name, enabled] of [['google',config.googleEnabled],['facebook',config.facebookEnabled],['microsoft',config.microsoftEnabled]]) {
    const available=Boolean(client && config.authRedirectUrl && enabled);
    $(`#${name}-signin`).disabled=!available || socialBusy;
    $(`#${name}-status`).hidden=available;
  }
  if (!emailAvailable && (!$('#auth-message').textContent || translations.magicDisabled.includes($('#auth-message').textContent))) $('#auth-message').textContent = t('magicDisabled');
  $('#password-title').textContent = t(recoveryMode ? 'recoveryTitle' : 'changePassword');
  if (!client) { $('#connection-notice').hidden = false; $('#connection-notice').textContent = t(config.designPreviewOnly ? 'designPreviewNotice' : 'notConfigured'); }
  render();
}
// CAPTCHA protects Supabase Auth, not the property API. Server-side policies and quotas remain necessary.
let captchaScriptPromise=null;
const captchaWidgets={};
function loadCaptchaScript() {
  if(window.turnstile?.render) return Promise.resolve();
  if(captchaScriptPromise) return captchaScriptPromise;
  captchaScriptPromise=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.defer=true;
    script.onload=()=>window.turnstile?.render?resolve():reject(new Error('captcha unavailable'));
    script.onerror=()=>{script.remove();reject(new Error('captcha unavailable'));};
    document.head.append(script);
  }).catch(error=>{captchaScriptPromise=null;throw error;});
  return captchaScriptPromise;
}
async function initCaptcha(kind) {
  if(!config.turnstileSiteKey || captchaWidgets[kind]) return;
  const wrap=$(`#${kind}-captcha-wrap`), target=$(`#${kind}-captcha`); wrap.hidden=false;
  try {
    await loadCaptchaScript();
    if(captchaWidgets[kind]) return;
    const state={id:null,token:''};captchaWidgets[kind]=state;
    state.id=window.turnstile.render(target,{sitekey:config.turnstileSiteKey,callback:token=>{state.token=token;},'expired-callback':()=>{state.token='';},'error-callback':()=>{state.token='';$(`#${kind}-message`).textContent=t('captchaLoadError');}});
  } catch {delete captchaWidgets[kind];$(`#${kind}-message`).textContent=t('captchaLoadError');}
}
function resetCaptcha(kind) {
  const state=captchaWidgets[kind]; if(!state) return; state.token='';
  try {window.turnstile.reset(state.id);} catch { /* Reopen the form if the widget cannot reset. */ }
}
function captchaToken(kind) {return captchaWidgets[kind]?.token || '';}
function show(id) {
  const dialog=$(id); if(!dialog.open) dialog.showModal();
  const kind=id==='#post-dialog'?'post':id==='#auth-dialog'?'auth':id==='#password-dialog'?'password':null;
  if(kind && config.turnstileSiteKey && (kind!=='post' || !session) && (kind!=='auth' || $('.email-alternative').open) && (kind!=='password' || !recoveryMode)) void initCaptcha(kind);
}
function notice(message) { const el = $('#connection-notice'); el.hidden = !message; el.textContent = message || ''; $('#retry-load').hidden=true; }
function authNotice(message) { const el = $('#auth-status'); el.hidden = !message; el.textContent = message || ''; }
function formatPrice(price) { return new Intl.NumberFormat(lang === 'ar' ? 'ar-DJ' : lang === 'fr' ? 'fr-DJ' : 'en-US').format(price) + ' DJF'; }
function render() {
  const active=document.activeElement;
  const focused=active && $('#listings').contains(active) ? {fav:active.dataset.fav,detail:active.dataset.detail,compare:active.dataset.compare} : null;
  const list = properties;
  $('#empty').hidden = !client || listState !== 'ready' || list.length > 0;
  $('#empty-message').textContent = t(onlyFavorites ? 'emptyFav' : 'empty');
  $('#results-summary').textContent = listState === 'loading' && client ? t('loading') : listState === 'ready' ? `${new Intl.NumberFormat(lang).format(list.length)} ${t('showingResults')}` : '';
  $('#empty-reset').hidden = onlyFavorites;
  $('#compare-bar').hidden=compareIds.length===0; $('#compare-count').textContent=`${compareIds.length} ${t('compareSelected')}`;
  const more=$('#load-more'); $('#more-results').hidden=!hasMore; more.hidden=!hasMore; more.disabled=loadingMore; more.textContent=t(loadingMore ? 'loadingMore' : 'loadMore');
  $('#listings').innerHTML = list.map(p => `<article class="property-card"><div class="card-art"><div><span class="card-status">${escapeHtml(t(p.transaction_type))}</span>${p.photos?.length ? `<img class="card-photo" src="${escapeHtml(p.photos[0])}" alt="" loading="eager">` : `<div class="monogram" aria-label="${escapeHtml(t('noPhoto'))}">M.</div>`}</div><button class="fav" data-fav="${escapeHtml(p.id)}" aria-label="${escapeHtml(t(favoriteIds.has(p.id) ? 'unfavorite' : 'favorite'))}: ${escapeHtml(p.title)}" aria-pressed="${favoriteIds.has(p.id)}">${favoriteIds.has(p.id) ? '♥' : '♡'}</button></div><div class="property-body"><p>${escapeHtml(t(p.property_type))} · ${escapeHtml(p.city)} / ${escapeHtml(p.district)}</p><h3>${escapeHtml(p.title)}</h3><div class="property-meta"><span>${p.area_sqm ? `${escapeHtml(p.area_sqm)} m²` : ''}</span><span>${p.bedrooms != null ? `${escapeHtml(p.bedrooms)} ${escapeHtml(t('beds').split(' (')[0])}` : ''}</span></div><div class="property-bottom"><span class="property-price"><bdi dir="ltr">${escapeHtml(formatPrice(p.price_djf))}</bdi></span><button class="text-button" data-detail="${escapeHtml(p.id)}" aria-label="${escapeHtml(t('details'))}: ${escapeHtml(p.title)}">${escapeHtml(t('details'))}</button></div><button type="button" class="compare-toggle" data-compare="${escapeHtml(p.id)}" aria-pressed="${compareIds.includes(p.id)}" aria-label="${escapeHtml(t(compareIds.includes(p.id)?'compareRemove':'compareSelect'))}: ${escapeHtml(p.title)}"><span aria-hidden="true">${compareIds.includes(p.id)?'✓':'＋'}</span> ${escapeHtml(t(compareIds.includes(p.id)?'compareRemove':'compareSelect'))}</button></div></article>`).join('');
  if(focused){const candidate=[...$('#listings').querySelectorAll('[data-fav],[data-detail],[data-compare]')].find(el=>focused.fav ? el.dataset.fav===focused.fav : focused.detail ? el.dataset.detail===focused.detail : focused.compare && el.dataset.compare===focused.compare);candidate?.focus({preventScroll:true});}
}
async function load(append=false) {
  append=append===true;
  if (!client) { translate(); return; }
  if(append && loadingMore) return;
  const deal=$('#search-transaction').value, type=$('#search-type').value, city=$('#search-city').value.trim();
  const min=$('#search-min').value, max=$('#search-max').value, beds=$('#search-beds').value, sort=$('#sort').value;
  const validAmount=value=>value==='' || (Number.isSafeInteger(Number(value)) && Number(value)>0 && Number(value)<=9000000000000000);
  if(!validAmount(min) || !validAmount(max) || (min && max && Number(min)>Number(max))) {
    ++loadVersion; loadingMore=false; hasMore=false; listState=properties.length?'ready':'error'; render(); notice(t('invalidPrice')); return;
  }
  const queryKey=JSON.stringify([deal,type,city,min,max,beds,sort,onlyFavorites,onlyFavorites?[...favoriteIds].sort():[]]);
  if(append && queryKey!==loadedQuery) return load();
  if(append && !hasMore) return;
  const version=++loadVersion, offset=append?nextOffset:0;
  if(!append){properties=[];nextOffset=0;hasMore=false;loadingMore=false;listState='loading';loadedQuery=queryKey;}
  else loadingMore=true;
  notice(''); render();
  if (onlyFavorites && favoriteIds.size === 0) { properties=[];listState='ready';loadingMore=false;render();return; }
  const sortColumn=sort==='newest'?'created_at':'price_djf';
  let q=client.from('properties').select('id,title,description,property_type,transaction_type,price_djf,city,district,neighbourhood,area_sqm,bedrooms,bathrooms,latitude,longitude,contact_phone,created_at')
    .eq('status','published').order(sortColumn,{ascending:sort==='priceLow'}).order('id',{ascending:true}).range(offset,offset+PAGE_SIZE);
  if(onlyFavorites) q=q.in('id',[...favoriteIds]);
  if(deal) q=q.eq('transaction_type',deal);
  if(type) q=q.eq('property_type',type);
  if(city) q=q.ilike('city',city.replace(/[%_\\]/g,'\\$&'));
  if(min) q=q.gte('price_djf',Number(min));
  if(max) q=q.lte('price_djf',Number(max));
  if(beds) q=q.gte('bedrooms',Number(beds));
  let data,error;
  try {({data,error}=await q);} catch {error=true;}
  if(version!==loadVersion) return;
  loadingMore=false;
  if(error || !Array.isArray(data)) {if(!append){properties=[];listState='error';hasMore=false;}notice(t(append?'loadMoreError':'loadError'));$('#retry-load').hidden=append;render();return;}
  const page=data.slice(0,PAGE_SIZE), existing=new Set(properties.map(p=>p.id));
  hasMore=data.length>PAGE_SIZE;nextOffset=offset+page.length;
  properties=append ? [...properties,...page.filter(p=>!existing.has(p.id))] : page;
  listState='ready'; render();
  await attachPhotos(page); if(version===loadVersion) {render(); schedulePhotoRefresh();}
}

async function loadFavorites() {
  if (!session || session.user.is_anonymous) { try {const ids=JSON.parse(localStorage.getItem('mison:guestFavorites') || '[]'); favoriteIds=new Set(Array.isArray(ids) ? ids.filter(id=>typeof id==='string' && /^[0-9a-f-]{36}$/i.test(id)).slice(0,100) : []);} catch {favoriteIds=new Set();} render(); return true; }
  if (!client) { favoriteIds = new Set(); render(); return true; }
  const userId = session.user.id;
  const { data, error } = await client.from('property_favorites').select('property_id');
  if (!session || session.user.id !== userId) return false;
  if (error) { notice(t('favError')); return false; }
  favoriteIds = new Set((data || []).map(row => row.property_id)); render(); return true;
}
async function toggleFavorite(id) {
  if (!client) { notice(t(config.designPreviewOnly ? 'designPreviewNotice' : 'notConfigured')); return; }
  if (!session || session.user.is_anonymous) {
    const next=new Set(favoriteIds); next.has(id) ? next.delete(id) : next.add(id);
    if(next.size>100){notice(t('favError'));return;}
    try {localStorage.setItem('mison:guestFavorites',JSON.stringify([...next]));} catch {notice(t('favError'));return;}
    favoriteIds=next; if(onlyFavorites) await load(); else render(); return;
  }
  if (pendingFavorites.has(id)) return;
  pendingFavorites.add(id);
  const wasFavorite = favoriteIds.has(id), userId=session.user.id;
  try {
    const {error} = wasFavorite ? await client.from('property_favorites').delete().eq('property_id',id) : await client.from('property_favorites').insert({property_id:id});
    if (!session || session.user.id !== userId) return;
    if (error) { notice(t('favError')); return; }
    wasFavorite ? favoriteIds.delete(id) : favoriteIds.add(id); if (onlyFavorites) await load(); else render();
  } finally { pendingFavorites.delete(id); }
}
function toggleCompare(id) {
  if(!UUID_PATTERN.test(id)) return;
  const next=compareIds.includes(id)?compareIds.filter(item=>item!==id):[...compareIds,id];
  if(next.length>3){notice(t('compareLimit'));return;}
  try {localStorage.setItem('mison:compare',JSON.stringify(next));} catch {notice(t('compareStorage'));return;}
  compareIds=next;notice('');render();
}
$('#compare-clear').addEventListener('click',()=>{
  try {localStorage.removeItem('mison:compare');} catch {notice(t('compareStorage'));return;}
  compareIds=[];compareVersion++;notice('');render();$('#favorites-button').focus({preventScroll:true});
});
$('#compare-open').addEventListener('click',async()=>{
  if(!client){notice(t(config.designPreviewOnly ? 'designPreviewNotice' : 'notConfigured'));return;}
  if(compareIds.length<2){notice(t('compareNeedTwo'));return;}
  const version=++compareVersion, ids=[...compareIds];
  $('#compare-content').replaceChildren();$('#compare-message').textContent=t('loading');show('#compare-dialog');
  try {
    const {data,error}=await client.from('properties').select('id,title,property_type,transaction_type,price_djf,city,district,area_sqm,bedrooms,bathrooms').eq('status','published').in('id',ids);
    if(version!==compareVersion)return;
    if(error || !Array.isArray(data)) throw new Error('comparison');
    const byId=new Map(data.filter(item=>ids.includes(item.id)).map(item=>[item.id,item]));
    const items=ids.map(id=>byId.get(id)).filter(Boolean);
    $('#compare-message').textContent=items.length<ids.length?t('compareMissing'):'';
    if(!items.length) return;
    const value=(p,key)=>key==='type'?t(p.property_type):key==='transaction'?t(p.transaction_type):key==='price'?formatPrice(p.price_djf):key==='location'?`${p.city} / ${p.district}`:key==='area'?p.area_sqm!=null?`${p.area_sqm} m²`:t('compareUnavailable'):p[key]!=null?p[key]:t('compareUnavailable');
    const rows=[['comparePrice','price'],['compareType','type'],['compareTransaction','transaction'],['compareLocation','location'],['areaShort','area'],['bedsShort','bedrooms'],['bathsShort','bathrooms']];
    $('#compare-content').innerHTML=`<table><thead><tr><th scope="col">${escapeHtml(t('propertyDetails'))}</th>${items.map(item=>`<th scope="col">${escapeHtml(item.title)}</th>`).join('')}</tr></thead><tbody>${rows.map(([label,key])=>`<tr><th scope="row">${escapeHtml(t(label))}</th>${items.map(item=>`<td>${escapeHtml(value(item,key))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  } catch {if(version===compareVersion)$('#compare-message').textContent=t('compareError');}
});
$('#compare-dialog').addEventListener('close',()=>{compareVersion++;$('#compare-content').replaceChildren();$('#compare-message').textContent='';});
let detailVersion=0;
async function detail(id, property) {
  const p=property || properties.find(item => item.id===id); if(!p) return;
  const request=++detailVersion;
  if(p.photosFetchedAt && Date.now()-p.photosFetchedAt>240000) await attachPhotos([p]);
  if(request!==detailVersion) return;
  currentDetailId=p.id;
  const phone = String(p.contact_phone || '');
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${p.title} — ${location.origin}${location.pathname}?property=${p.id}`)}`;
  const validPhone = /^\+?[0-9]{8,15}$/.test(phone);
  // A bare eight-digit number is local to Djibouti; longer numbers must be international.
  const whatsappNumber = /^\d{8}$/.test(phone) ? `253${phone}` : /^\+[1-9]\d{7,14}$/.test(phone) ? phone.slice(1) : /^253\d{8}$/.test(phone) ? phone : '';
  const whatsappOwner = whatsappNumber ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`${p.title} — ${location.origin}${location.pathname}?property=${p.id}`)}` : '';
  const lat=Number(p.latitude), lng=Number(p.longitude);
  const hasLocation=p.latitude != null && p.longitude != null && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat)<=90 && Math.abs(lng)<=180;
  const details=[p.area_sqm!=null ? [t('areaShort'),`${p.area_sqm} m²`] : null,p.bedrooms!=null ? [t('bedsShort'),p.bedrooms] : null,p.bathrooms!=null ? [t('bathsShort'),p.bathrooms] : null].filter(Boolean);
  const mapLink=hasLocation ? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}` : '';
  $('#detail-content').innerHTML = `${p.photos?.length ? `<div class="detail-gallery">${p.photos.map(url=>`<img src="${escapeHtml(url)}" alt="" loading="lazy">`).join('')}</div>` : ''}<h2>${escapeHtml(p.title)}</h2><p>${escapeHtml(t(p.property_type))} · ${escapeHtml(t(p.transaction_type))} · ${escapeHtml(p.city)} / ${escapeHtml(p.district)}${p.neighbourhood ? ' / '+escapeHtml(p.neighbourhood) : ''}</p><div class="detail-price"><bdi dir="ltr">${escapeHtml(formatPrice(p.price_djf))}</bdi></div>${details.length ? `<dl class="detail-specs">${details.map(([label,value])=>`<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>` : ''}<p class="detail-description">${escapeHtml(p.description)}</p><div class="detail-actions">${hasLocation ? `<a class="outline-button" href="${escapeHtml(mapLink)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('viewMap'))} ↗</a>` : ''}${validPhone ? `<a class="button button-dark" data-engagement="contact" href="tel:${escapeHtml(phone)}">${escapeHtml(t('contact'))} · ${escapeHtml(phone)}</a>` : ''}${whatsappOwner ? `<a class="outline-button" data-engagement="contact" href="${escapeHtml(whatsappOwner)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('whatsappOwner'))}</a>` : ''}<a class="outline-button" href="${escapeHtml(whatsapp)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('share'))}</a><button type="button" class="outline-button" data-copy-link>${escapeHtml(t('copyLink'))}</button>${config.reportsEnabled ? `<button type="button" class="outline-button" data-report="${escapeHtml(p.id)}">${escapeHtml(t('reportTitle'))}</button>` : ''}</div><p id="copy-link-message" role="status" aria-live="polite"></p>`;
  show('#detail-dialog');
  trackEngagement(p.id,'view');
}
function trackEngagement(id,eventType){
 if(!config.engagementEnabled||!client||!session)return;
 // Best effort only; never block a call or external navigation on analytics.
 client.rpc('record_property_engagement',{property_id:id,event_type:eventType}).then(()=>{},()=>{});
}
$('#detail-content').addEventListener('click',e=>{const a=e.target.closest('[data-engagement]');if(a&&currentDetailId)trackEngagement(currentDetailId,'contact');});
let currentDetailId=null;
$('#detail-dialog').addEventListener('close',()=>{detailVersion++;currentDetailId=null;});
$('#detail-content').addEventListener('click',async e=>{
 const button=e.target.closest('[data-copy-link]');if(!button||!currentDetailId)return;
 const propertyId=currentDetailId,message=$('#copy-link-message');const url=new URL(location.pathname,location.origin);url.searchParams.set('property',propertyId);
 try{if(!navigator.clipboard?.writeText)throw new Error('clipboard unavailable');await navigator.clipboard.writeText(url.href);if(message.isConnected&&currentDetailId===propertyId)message.textContent=t('linkCopied');}
 catch{if(message.isConnected&&currentDetailId===propertyId)message.textContent=`${t('copyUnavailable')} ${url.href}`;}
});
let reportingProperty=null, reportingBusy=false;
$('#detail-content').addEventListener('click',e=>{
 const button=e.target.closest('[data-report]');if(!button||!config.reportsEnabled)return;
 $('#detail-dialog').close();if(!client||!session){notice(t('guestUnavailable'));return;}
 reportingProperty=button.dataset.report;$('#report-form').reset();$('#report-message').textContent='';show('#report-dialog');
});
$('#report-form').addEventListener('submit',async e=>{
 e.preventDefault();if(reportingBusy||!client||!session||!reportingProperty||!e.currentTarget.reportValidity())return;
 const userId=session.user.id,button=e.currentTarget.querySelector('[type=submit]');reportingBusy=true;button.disabled=true;
 try{const {error}=await client.rpc('report_property',{property_id:reportingProperty,reason:$('#report-reason').value});if(!session||session.user.id!==userId)return;$('#report-message').textContent=error?t('reportFailure'):t('reportSuccess');if(!error)reportingProperty=null;}
 catch{if(session&&session.user.id===userId)$('#report-message').textContent=t('reportFailure');}
 finally{reportingBusy=false;button.disabled=false;}
});
const languageButton = $('#language-button'), languageDialog = $('#language-dialog'), languageBackdrop = $('#language-backdrop');
let languageFallback = false, overflowBeforeLanguage = '';
function finishLanguageClose() {
  document.body.style.overflow = overflowBeforeLanguage;
  languageButton.setAttribute('aria-expanded','false');
  languageDialog.classList.remove('is-fallback'); languageBackdrop.hidden=true;
  languageFallback=false; languageButton.focus();
}
function closeLanguage() {
  if (!languageDialog.hasAttribute('open')) return;
  if (languageFallback) { languageDialog.removeAttribute('open'); finishLanguageClose(); }
  else languageDialog.close();
}
languageButton.addEventListener('click',()=>{
  if (languageDialog.hasAttribute('open')) return;
  overflowBeforeLanguage=document.body.style.overflow;
  languageFallback=typeof languageDialog.showModal !== 'function';
  if (languageFallback) { languageDialog.classList.add('is-fallback'); languageBackdrop.hidden=false; languageDialog.setAttribute('open',''); }
  else languageDialog.showModal();
  document.body.style.overflow='hidden'; languageButton.setAttribute('aria-expanded','true');
  languageDialog.querySelector('.language-option[aria-pressed="true"]').focus();
});
$('#language-close').addEventListener('click',closeLanguage);
languageBackdrop.addEventListener('click',closeLanguage);
languageDialog.addEventListener('click',e=>{
  if (e.target!==languageDialog || languageFallback) return;
  const rect=languageDialog.getBoundingClientRect();
  if (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) closeLanguage();
});
languageDialog.addEventListener('close',finishLanguageClose);
languageDialog.addEventListener('keydown',e=>{
  if (e.key==='Escape' && languageFallback) {e.preventDefault();closeLanguage();return;}
  if (e.key!=='Tab' || !languageFallback) return;
  const controls=[$('#language-close'),...languageDialog.querySelectorAll('.language-option')];
  const current=controls.indexOf(document.activeElement);
  if ((e.shiftKey && current<=0) || (!e.shiftKey && current===controls.length-1)) {e.preventDefault();controls[e.shiftKey ? controls.length-1 : 0].focus();}
});
document.querySelectorAll('.language-option').forEach(option=>option.addEventListener('click',()=>{lang=option.dataset.language;translate();closeLanguage();}));
function syncQuickDeal(){document.querySelectorAll('[data-quick-deal]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.quickDeal===$('#search-transaction').value)));}
document.querySelectorAll('[data-quick-deal]').forEach(button=>button.addEventListener('click',()=>{$('#search-transaction').value=button.dataset.quickDeal;syncQuickDeal();load();}));
$('#search-transaction').addEventListener('change',syncQuickDeal);
$('#retry-load').addEventListener('click',()=>load());
$('#mobile-favorites').addEventListener('click',()=>$('#favorites-button').click());
$('#mobile-post').addEventListener('click',()=>$('#post-button').click());
$('#mobile-account').addEventListener('click',()=>$('#account-button').click());
$('#search-form').addEventListener('submit', e=>{ e.preventDefault(); load(); document.getElementById('properties').scrollIntoView({behavior:'smooth'}); });
$('#sort').addEventListener('change',()=>load());
$('#load-more').addEventListener('click',()=>load(true));
function resetSearch() { $('#search-form').reset(); syncQuickDeal(); $('#sort').value='newest'; onlyFavorites=false; $('#favorites-button').setAttribute('aria-pressed','false'); load(); }
$('#reset-search').addEventListener('click',resetSearch);
$('#view-all').addEventListener('click',resetSearch);
$('#empty-reset').addEventListener('click',resetSearch);
document.querySelectorAll('[data-category]').forEach(button=>button.addEventListener('click',()=>{ $('#search-form').reset(); syncQuickDeal(); $('#sort').value='newest'; onlyFavorites=false; $('#favorites-button').setAttribute('aria-pressed','false'); $('#search-type').value=button.dataset.category; load(); document.getElementById('properties').scrollIntoView({behavior:'smooth'}); }));
$('#favorites-button').addEventListener('click',async()=>{ if(!client){notice(t(config.designPreviewOnly ? 'designPreviewNotice' : 'notConfigured'));return;} const button=$('#favorites-button'); button.disabled=true; try { if(!onlyFavorites && !await loadFavorites()) return; onlyFavorites=!onlyFavorites; button.setAttribute('aria-pressed',String(onlyFavorites)); await load(); } finally { button.disabled=false; } });
$('#listings').addEventListener('click',e=>{const fav=e.target.closest('[data-fav]'), item=e.target.closest('[data-detail]'), compare=e.target.closest('[data-compare]'); if(fav) toggleFavorite(fav.dataset.fav); if(item) detail(item.dataset.detail); if(compare) toggleCompare(compare.dataset.compare);});
document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>document.getElementById(button.dataset.close).close()));
if(config.alertsEnabled){$('#alert-search-controls').hidden=false;$('#account-alerts').hidden=false;}
let alertsVersion=0,searchBusy=false;
$('#save-search').addEventListener('click',async()=>{
 if(!client){notice(t(config.designPreviewOnly ? 'designPreviewNotice' : 'notConfigured'));return;}if(!session){notice(t('guestUnavailable'));return;}if(searchBusy)return;
 const price=$('#search-max').value,amount=price?Number(price):null,userId=session.user.id;
 if(amount!==null&&(!Number.isSafeInteger(amount)||amount<1||amount>9000000000000000)){$('#save-search-message').textContent=t('searchFailure');return;}
 searchBusy=true;$('#save-search').disabled=true;
 try{const {error}=await client.rpc('save_property_search',{deal:$('#search-transaction').value,kind:$('#search-type').value,city_name:$('#search-city').value.trim(),price_limit:amount});if(!session||session.user.id!==userId)return;$('#save-search-message').textContent=error?t('searchFailure'):t('searchSaved');}
 catch{if(session&&session.user.id===userId)$('#save-search-message').textContent=t('searchFailure');}finally{searchBusy=false;$('#save-search').disabled=false;}
});
async function loadSearchAlerts(){
 if(!client||!session||!config.alertsEnabled)return;const userId=session.user.id,version=++alertsVersion,list=$('#alerts-list');list.replaceChildren();$('#alerts-message').textContent=t('loading');
 try{const {data,error}=await client.rpc('saved_property_alerts');if(!session||session.user.id!==userId||version!==alertsVersion)return;if(error||!Array.isArray(data))throw new Error('alerts');
  $('#alerts-message').textContent=data.length?'':t('alertsEmpty');for(const item of data){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.id))continue;const card=document.createElement('article');card.className='my-listing';const title=document.createElement('h3');title.textContent=item.title;const meta=document.createElement('p');meta.textContent=`${item.city} / ${item.district} · ${formatPrice(item.price_djf)}`;const link=document.createElement('a');link.href=`?property=${encodeURIComponent(item.id)}`;link.textContent=t('details');card.append(title,meta,link);list.append(card);}
 }catch{if(session&&session.user.id===userId&&version===alertsVersion)$('#alerts-message').textContent=t('alertsFailure');}
}
$('#remove-search').addEventListener('click',async()=>{if(!client||!session||searchBusy)return;const userId=session.user.id;searchBusy=true;$('#remove-search').disabled=true;try{const {error}=await client.rpc('remove_property_search');if(!session||session.user.id!==userId)return;if(error)throw error;alertsVersion++;$('#alerts-list').replaceChildren();$('#alerts-message').textContent=t('searchRemoved');}catch{if(session&&session.user.id===userId)$('#alerts-message').textContent=t('alertsFailure');}finally{searchBusy=false;$('#remove-search').disabled=false;}});
$('#account-button').addEventListener('click',()=>{if(!client){notice(t(config.designPreviewOnly ? 'designPreviewNotice' : 'notConfigured'));return;} if(session){show('#account-dialog'); loadMyListings();if(config.alertsEnabled)loadSearchAlerts();} else show('#auth-dialog');});
$('#sign-out').addEventListener('click',async()=>{ const {error}=await client.auth.signOut(); if(error) $('#account-message').textContent=t('authError'); else $('#account-dialog').close(); });
function openNewPost() { $('#post-captcha-wrap').hidden=Boolean(session) || !config.turnstileSiteKey; if(!client || (!session && !config.guestPostingEnabled)){notice(t(client?'guestUnavailable':config.designPreviewOnly?'designPreviewNotice':'notConfigured')); $('#connection-notice').scrollIntoView({behavior:'smooth',block:'center'});return;} editingId=null; $('#post-form').reset(); resetPhotoSelection(); $('#post-form [type=submit]').disabled=false; $('#post-dialog').scrollTop=0; options($('#post-type'),false); $('#post-message').textContent=''; translate(); show('#post-dialog'); }
$('#post-button').addEventListener('click',openNewPost);
$('#owner-post').addEventListener('click',openNewPost);
$('#account-add').addEventListener('click',()=>{ $('#account-dialog').close(); openNewPost(); });
async function loadMyListings() {
  if (!session) return;
  const userId=session.user.id;
  $('#account-email').textContent=session.user.email || '';
  $('#account-message').textContent=t('loading');
  const {data,error}=await client.from('properties').select('id,title,description,property_type,transaction_type,price_djf,city,district,neighbourhood,area_sqm,bedrooms,bathrooms,latitude,longitude,contact_phone,status,photo_uploading,created_at').eq('owner_id',userId).order('created_at',{ascending:false}).limit(100);
  if(!session || session.user.id !== userId) return;
  if(error){ $('#account-message').textContent=t('myError'); return; }
  myProperties=data || [];myEngagement=null; $('#account-message').textContent=''; renderMyListings();
  if(config.engagementEnabled){try{const result=await client.rpc('my_property_engagement');if(!session||session.user.id!==userId)return;if(result.error||!Array.isArray(result.data))throw new Error('metrics');myEngagement=new Map(result.data.map(row=>[row.property_id,row]));renderMyListings();}catch{if(session&&session.user.id===userId)$('#account-message').textContent=t('metricsError');}}
}
function renderMyListings() {
  $('#metrics-note').hidden=!config.engagementEnabled;
  $('#my-listings').innerHTML=myProperties.length ? myProperties.map(p=>`<article class="my-listing"><h3>${escapeHtml(p.title)}</h3><p>${escapeHtml(t(p.status))} · ${escapeHtml(formatPrice(p.price_djf))}</p>${p.photo_uploading ? `<p>${escapeHtml(t('photoIncomplete'))}</p>` : ''}${myEngagement?.has(p.id) ? `<p>${escapeHtml(t('metricViews'))}: ${escapeHtml(myEngagement.get(p.id).views)} · ${escapeHtml(t('metricContacts'))}: ${escapeHtml(myEngagement.get(p.id).contacts)}</p>` : ''}<div class="my-listing-actions">${p.status === 'pending' ? `<button type="button" class="outline-button" data-edit="${escapeHtml(p.id)}">${escapeHtml(t('edit'))}</button>` : ''}<button type="button" class="outline-button" data-delete="${escapeHtml(p.id)}">${escapeHtml(t('delete'))}</button></div></article>`).join('') : `<p>${escapeHtml(t('myEmpty'))}</p>`;
}
$('#my-listings').addEventListener('click',async e=>{
  const edit=e.target.closest('[data-edit]'), del=e.target.closest('[data-delete]');
  if(edit){ const p=myProperties.find(row=>row.id===edit.dataset.edit); if(!p || p.status!=='pending') return; editingId=p.id; const form=$('#post-form'); form.reset(); resetPhotoSelection(); $('#post-dialog').scrollTop=0; form.querySelector('[type=submit]').disabled=false; for(const name of ['title','description','property_type','transaction_type','price_djf','city','district','neighbourhood','area_sqm','bedrooms','bathrooms','latitude','longitude','contact_phone']) form.elements[name].value=p[name] ?? ''; $('#post-message').textContent=''; $('#account-dialog').close(); translate(); show('#post-dialog'); }
  if(del && window.confirm(t('deleteConfirm'))){
    del.disabled=true;
    try {
      const paths=Array.from({length:8},(_,i)=>`${del.dataset.delete}/${i+1}`);
      const removed=await client.storage.from('property-photos').remove(paths); if(removed.error) throw removed.error;
      const {data,error}=await client.from('properties').delete().eq('id',del.dataset.delete).eq('owner_id',session.user.id).select('id').maybeSingle();
      if(error || !data) throw error || new Error('not deleted');
      await loadMyListings(); await load();
    } catch { $('#account-message').textContent=t('photoRemoveError'); del.disabled=false; }
  }
});
async function sendMagicLink() {
  if (!client || !config.signupEnabled || !config.authRedirectUrl || sendingMagicLink) return;
  const form=$('#auth-form'), button=form.querySelector('[type=submit]'), msg=$('#auth-message');
  if(!form.reportValidity()) return;
  if(config.turnstileSiteKey && !captchaToken('auth')) {msg.textContent=t('captchaRequired');void initCaptcha('auth');return;}
  sendingMagicLink=true; button.disabled=true; msg.textContent=t('magicSending');
  try {
    const {error}=await client.auth.signInWithOtp({email:form.elements.email.value.trim(),options:{emailRedirectTo:config.authRedirectUrl,shouldCreateUser:true,...(config.turnstileSiteKey?{captchaToken:captchaToken('auth')}:{})}});
    if(error) throw error;
    msg.textContent=t('magicSent');
  } catch {msg.textContent=t('magicError');}
  finally {if(config.turnstileSiteKey)resetCaptcha('auth');sendingMagicLink=false; button.disabled=!client || !config.signupEnabled || !config.authRedirectUrl;}
}
$('.email-alternative').addEventListener('toggle',e=>{if(e.currentTarget.open && config.turnstileSiteKey) void initCaptcha('auth');});
$('#auth-form').addEventListener('submit',e=>{e.preventDefault();sendMagicLink();});
async function socialSignIn(provider) {
  const enabled=provider === 'google' ? config.googleEnabled : provider === 'facebook' ? config.facebookEnabled : provider === 'azure' ? config.microsoftEnabled : false;
  if (!client || !config.authRedirectUrl || !enabled || socialBusy) return;
  socialBusy=true; $('#social-message').textContent=''; translate();
  try {
    const options={redirectTo:config.authRedirectUrl};
    if(provider === 'google') options.queryParams={prompt:'select_account'};
    if(provider === 'azure') options.scopes='email';
    const {error}=await client.auth.signInWithOAuth({provider,options});
    if(error) throw error;
  } catch {$('#social-message').textContent=t('socialError');}
  finally {socialBusy=false; translate();}
}
$('#google-signin').addEventListener('click',()=>socialSignIn('google'));
$('#facebook-signin').addEventListener('click',()=>socialSignIn('facebook'));
$('#microsoft-signin').addEventListener('click',()=>socialSignIn('azure'));
function openPassword(recovery) {
  recoveryMode=recovery;
  const form=$('#password-form'); form.reset(); form.elements.current_password.required=!recovery;
  $('#current-password-label').hidden=recovery; $('#password-message').textContent='';
  $('#password-title').textContent=t(recovery ? 'recoveryTitle' : 'changePassword');
  if ($('#auth-dialog').open) $('#auth-dialog').close(); if ($('#account-dialog').open) $('#account-dialog').close();
  show('#password-dialog');
}
$('#change-password').addEventListener('click',()=>{if(session) openPassword(false);});
$('#password-dialog').addEventListener('close',()=>$('#password-form').reset());
$('#password-form').addEventListener('submit',async e=>{
  e.preventDefault(); if(!client || !session) return;
  const form=e.currentTarget, button=form.querySelector('[type=submit]'), msg=$('#password-message');
  if (!form.reportValidity()) return;
  if(form.elements.new_password.value!==form.elements.confirm_password.value) {msg.textContent=t('passwordsMismatch');return;}
  if(!recoveryMode && config.turnstileSiteKey && !captchaToken('password')) {msg.textContent=t('captchaRequired');void initCaptcha('password');return;}
  button.disabled=true; msg.textContent=t('saving');
  try {
    if (!recoveryMode) {
      const userId=session.user.id, email=session.user.email;
      const {data,error}=await client.auth.signInWithPassword({email,password:form.elements.current_password.value,...(config.turnstileSiteKey?{options:{captchaToken:captchaToken('password')}}:{})});
      if (error || !data.session || data.session.user.id !== userId) throw error || new Error('Verification failed');
    }
    const {error}=await client.auth.updateUser({password:form.elements.new_password.value}); if(error) throw error;
    form.reset(); recoveryMode=false; try {sessionStorage.removeItem('mison:passwordRecovery');} catch {}
    $('#password-dialog').close(); authNotice(t('passwordSaved'));
  } catch { msg.textContent=t('passwordError'); } finally {if(config.turnstileSiteKey && !recoveryMode)resetCaptcha('password');button.disabled=false;}
});
$('#sign-out-others').addEventListener('click',async e=>{
  if(!client || !session) return; const button=e.currentTarget; button.disabled=true;
  try {const {error}=await client.auth.signOut({scope:'others'}); if(error) throw error; $('#account-security-message').textContent=t('othersDone');}
  catch {$('#account-security-message').textContent=t('authError');} finally {button.disabled=false;}
});

let propertyMap=null, propertyMarker=null, locationRequest=0;
function setLocation(lat,lng,center=true) {
  const f=$('#post-form'); f.elements.latitude.value=Number(lat).toFixed(6); f.elements.longitude.value=Number(lng).toFixed(6);
  syncMapMarker(center);
}
function syncMapMarker(center=true) {
  if (!propertyMap) return;
  const f=$('#post-form'), a=f.elements.latitude.value, b=f.elements.longitude.value;
  if (a === '' || b === '' || !f.elements.latitude.validity.valid || !f.elements.longitude.validity.valid) {
    if(propertyMarker){propertyMap.removeLayer(propertyMarker);propertyMarker=null;} return;
  }
  const position=[Number(a),Number(b)];
  if(!propertyMarker){
    propertyMarker=L.marker(position,{draggable:true,autoPan:true,keyboard:true}).addTo(propertyMap);
    propertyMarker.on('dragend',()=>{const point=propertyMarker.getLatLng();setLocation(point.lat,point.lng,false);});
  } else propertyMarker.setLatLng(position);
  if(center) propertyMap.setView(position,15);
}
function openPropertyMap() {
  const el=$('#property-map'); el.hidden=false;
  if (!propertyMap) {
    propertyMap=L.map(el).setView([11.5721,43.1456],11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(propertyMap);
    propertyMap.on('click',event=>setLocation(event.latlng.lat,event.latlng.lng,false));
  }
  propertyMap.invalidateSize(); syncMapMarker();
}
$('#open-map').addEventListener('click',()=>{
  openPropertyMap();
  const f=$('#post-form'); if(f.elements.latitude.value==='' && f.elements.longitude.value==='') { const point=propertyMap.getCenter(); setLocation(point.lat,point.lng); }
});
$('#use-location').addEventListener('click',()=>{
  const msg=$('#map-message'), button=$('#use-location');
  if (!navigator.geolocation) {msg.textContent=t('locationUnsupported');return;}
  const request=++locationRequest; button.disabled=true; msg.textContent=t('locating');
  navigator.geolocation.getCurrentPosition(position=>{
    if(request!==locationRequest || !$('#post-dialog').open) return;
    button.disabled=false; openPropertyMap(); setLocation(position.coords.latitude,position.coords.longitude); msg.textContent=t('locationFound');
  },()=>{if(request!==locationRequest || !$('#post-dialog').open)return;button.disabled=false;msg.textContent=t('locationDenied');}, {enableHighAccuracy:true,timeout:15000,maximumAge:0});
});
for (const name of ['latitude','longitude']) $('#post-form').elements[name].addEventListener('change',()=>syncMapMarker());
$('#clear-location').addEventListener('click',()=>{ locationRequest++; $('#use-location').disabled=false; $('#map-message').textContent=''; const f=$('#post-form'); f.elements.latitude.value=''; f.elements.longitude.value=''; syncMapMarker(); });
$('#post-dialog').addEventListener('close',()=>{ locationRequest++; $('#use-location').disabled=false; $('#map-message').textContent=''; if(propertyMap){propertyMap.remove(); propertyMap=null; propertyMarker=null;} $('#property-map').hidden=true; });

// Signed links expire after five minutes. Paths are returned only for permitted listings.
async function attachPhotos(items) {
  if(!items.length || !client) return;
  items.forEach(p=>{p.photos=[];p.photosFetchedAt=Date.now();});
  try {
    const {data: paths,error}=await client.rpc('property_photo_paths',{property_ids:items.map(p=>p.id)});
    if(error || !Array.isArray(paths) || !paths.length) return;
    const {data: signed,error: signError}=await client.storage.from('property-photos').createSignedUrls(paths.map(p=>p.path),300);
    if(signError || !Array.isArray(signed)) return;
    const byId=new Map(items.map(p=>[p.id,p])), pathToId=new Map(paths.map(p=>[p.path,p.property_id]));
    signed.forEach(entry=>{ const p=byId.get(pathToId.get(entry?.path)); const url=entry?.signedUrl; if(!p || entry.error || !url) return; try {if(new URL(url).origin!==new URL(config.url).origin)return;} catch{return;} p.photos.push(url); });
  } catch { /* Listings remain usable even if photos cannot be loaded. */ }
}
// Refresh signed cover URLs while the page is visible; the Storage links expire after five minutes.
let photoRefreshTimer=null, refreshingPhotos=false;
function schedulePhotoRefresh() {
  clearTimeout(photoRefreshTimer); photoRefreshTimer=null;
  if(document.hidden || refreshingPhotos) return;
  const times=properties.filter(p=>p.photos?.length && p.photosFetchedAt).map(p=>p.photosFetchedAt);
  if(!times.length) return;
  const delay=Math.max(0,Math.min(...times)+240000-Date.now());
  photoRefreshTimer=setTimeout(refreshVisiblePhotos,delay);
}
async function refreshVisiblePhotos() {
  if(document.hidden || refreshingPhotos) return;
  const stale=properties.filter(p=>p.photos?.length && p.photosFetchedAt && Date.now()-p.photosFetchedAt>=240000);
  if(!stale.length){schedulePhotoRefresh();return;}
  const version=loadVersion; refreshingPhotos=true;
  try {await attachPhotos(stale);} finally {
    refreshingPhotos=false;
    if(version===loadVersion) render();
    schedulePhotoRefresh();
  }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(photoRefreshTimer);photoRefreshTimer=null;}else refreshVisiblePhotos();});
function updatePostIndicators() {
  const form=$('#post-form');
  const required=[...form.querySelectorAll('[required]')].filter(el=>!el.disabled);
  const complete=required.filter(el=>String(el.value).trim() && el.checkValidity()).length;
  $('#post-progress-text').textContent=`${complete} / ${required.length}`;
  $('#post-progress-bar').style.width=`${required.length ? Math.round(100*complete/required.length) : 0}%`;
  const description=form.elements.description.value.length;
  $('#description-count').textContent=`${description} / 10000 ${t('characters')}`;
  const value=Number(form.elements.price_djf.value);
  $('#price-preview').textContent=value>0 && Number.isFinite(value) ? formatPrice(value) : '';
}
function renderPhotoPreviews() {
  const preview=$('#photo-preview'); preview.replaceChildren();
  $('#photo-count').textContent=selectedPhotos.length ? `${selectedPhotos.length} / 8 ${t('photoCount')}` : '';
  selectedPhotos.forEach((file,index)=>{
    const item=document.createElement('div');item.className='photo-item';
    const image=document.createElement('img');image.alt='';item.append(image);
    const remove=document.createElement('button');remove.type='button';remove.className='photo-remove';remove.textContent='×';remove.setAttribute('aria-label',`${t('removePhoto')} ${index+1}`);
    remove.addEventListener('click',()=>{selectedPhotos.splice(index,1);photoSelectionError=false;$('#post-message').textContent='';renderPhotoPreviews();});item.append(remove);
    if(index===0){const badge=document.createElement('span');badge.className='photo-order';badge.textContent=t('coverPhoto');item.append(badge);}
    preview.append(item);
    const reader=new FileReader();reader.onload=()=>{if(item.isConnected) image.src=reader.result;};reader.readAsDataURL(file);
  });
}
function resetPhotoSelection(){selectedPhotos=[];photoSelectionError=false;$('#photo-input').value='';renderPhotoPreviews();}
$('#photo-input').addEventListener('change',e=>{
  const files=[...e.currentTarget.files]; e.currentTarget.value='';
  if(!files.length) return;
  if(selectedPhotos.length+files.length>8 || files.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type) || f.size>5242880 || !f.size)){
    photoSelectionError=true;$('#post-message').textContent=t('photoInvalid');return;
  }
  selectedPhotos.push(...files);photoSelectionError=false;$('#post-message').textContent='';renderPhotoPreviews();
});
$('#post-form').addEventListener('input',updatePostIndicators);
$('#post-form').addEventListener('change',updatePostIndicators);
document.querySelectorAll('[data-post-jump]').forEach(button=>button.addEventListener('click',()=>document.getElementById(button.dataset.postJump).scrollIntoView({behavior:'smooth',block:'start'})));
// Drawing pixels to a new canvas drops EXIF/GPS metadata. Output is always JPEG.
async function preparePhoto(file) {
  const bitmap=await createImageBitmap(file);
  try {
    if(!bitmap.width || !bitmap.height || bitmap.width*bitmap.height>40000000) throw new Error('invalid dimensions');
    const ratio=Math.min(1,2560/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
    const context=canvas.getContext('2d'); if(!context) throw new Error('canvas unavailable');
    context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.88));
    if(!blob || blob.type!=='image/jpeg' || blob.size>5242880) throw new Error('encoding failed');return blob;
  } finally {bitmap.close();}
}
$('#post-form').addEventListener('submit',async e=>{
  e.preventDefault(); if(!client || (!session && !config.guestPostingEnabled)) return;
  const form=e.currentTarget, button=form.querySelector('[type=submit]'), msg=$('#post-message');
  if(button.disabled || !form.reportValidity()) return;
  const files=editingId ? [] : [...selectedPhotos];
  if(!editingId && photoSelectionError){msg.textContent=t('photoInvalid');return;}
  const data=Object.fromEntries(new FormData(form)); delete data.photos;
  if ((data.latitude === '') !== (data.longitude === '')) {msg.textContent=t('locationPair'); return;}
  for(const key of ['price_djf','area_sqm','bedrooms','bathrooms','latitude','longitude']) data[key]=data[key] === '' ? null : Number(data[key]);
  for(const key of ['title','description','city','district','neighbourhood','contact_phone']) data[key]=data[key].trim();
  if(!data.neighbourhood) data.neighbourhood=null;
  button.disabled=true; msg.textContent=t('saving'); let created=false, failed=false, prepared=[];
  try {
    if(!session){const existing=await client.auth.getSession(); if(existing.error){msg.textContent=t('guestStartError');return;} session=existing.data.session; if(!session){
      if(!config.turnstileSiteKey || !captchaToken('post')) {msg.textContent=t('captchaRequired');void initCaptcha('post');return;}
      let result;try {result=await client.auth.signInAnonymously({options:{captchaToken:captchaToken('post')}});} finally {resetCaptcha('post');}
      if(result.error || !result.data.session){msg.textContent=t('guestStartError');return;} session=result.data.session;
    }}
    if(files.length){try {prepared=await Promise.all(files.map(preparePhoto));} catch {msg.textContent=t('photoPrepareError');return;}}
    if(editingId){ const result=await client.from('properties').update(data).eq('id',editingId).eq('owner_id',session.user.id).eq('status','pending').select('id').maybeSingle(); if(result.error || !result.data) throw result.error || new Error('not editable'); editingId=null; form.reset(); options($('#post-type'),false); translate(); msg.textContent=t('saved'); }
    else if(prepared.length){
      const result=await client.from('properties').insert({...data,photo_uploading:true}).select('id').single(); if(result.error || !result.data) throw result.error || new Error('not created'); created=true;
      for(let i=0;i<prepared.length;i++){msg.textContent=`${t('uploadingPhotos')} ${i+1} / ${prepared.length}…`;const uploaded=await client.storage.from('property-photos').upload(`${result.data.id}/${i+1}`,prepared[i],{contentType:'image/jpeg',upsert:false}); if(uploaded.error) throw uploaded.error;}
      const finished=await client.rpc('finish_property_photos',{property_id:result.data.id}); if(finished.error) throw finished.error;
      form.reset();resetPhotoSelection();options($('#post-type'),false);updatePostIndicators();msg.textContent=t('sent');
    } else { const {error}=await client.from('properties').insert(data); if(error) throw error; form.reset(); resetPhotoSelection(); options($('#post-type'),false); updatePostIndicators(); msg.textContent=t('sent'); }
  } catch { failed=true; msg.textContent=t(session?.user?.is_anonymous ? (created ? 'guestPhotoError' : 'guestPostError') : (created ? 'photoUploadError' : 'postError')); } finally {button.disabled=failed;}
});
translate();
if(client && new URLSearchParams(location.search).get('admin')==='signin') show('#auth-dialog');
if(client){
  client.auth.getSession().then(({data})=>{session=data.session; translate(); loadFavorites();
    try {if(session && sessionStorage.getItem('mison:passwordRecovery')===session.user.id) openPassword(true);} catch {}
  });
  client.auth.onAuthStateChange((event,newSession)=>{session=newSession; if(!session) {myEngagement=null;currentDetailId=null;reportingProperty=null;alertsVersion++;$('#my-listings').replaceChildren();$('#account-email').textContent='';$('#account-message').textContent='';$('#account-security-message').textContent='';if($('#account-dialog').open)$('#account-dialog').close();if($('#report-dialog').open)$('#report-dialog').close();$('#alerts-list').replaceChildren();$('#alerts-message').textContent='';$('#save-search-message').textContent='';const wasFavorites=onlyFavorites; onlyFavorites=false; myProperties=[]; try {sessionStorage.removeItem('mison:passwordRecovery');} catch {} $('#favorites-button').setAttribute('aria-pressed','false'); if(wasFavorites) setTimeout(load,0);} translate();
    if(event==='SIGNED_IN' && session && (['magiclink','signup','oauth'].includes(authReturnType))) authNotice(t('signedIn'));
    if(event==='PASSWORD_RECOVERY' && session) {try {sessionStorage.setItem('mison:passwordRecovery',session.user.id);} catch {} setTimeout(()=>openPassword(true),0);}
    setTimeout(loadFavorites,0);
  });
  const authFragment=new URLSearchParams(location.hash.slice(1));
  if(authFragment.has('error_code')) {history.replaceState(null,'',location.pathname+location.search); authNotice(t(authFragment.get('error_code') === 'otp_expired' ? 'linkError' : 'socialError'));}
  load().then(async ()=>{
    const id=new URLSearchParams(location.search).get('property');
    if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return;
    const item=properties.find(p=>p.id===id);
    if(item) { detail(id,item); return; }
    const {data,error}=await client.from('properties').select('id,title,description,property_type,transaction_type,price_djf,city,district,neighbourhood,area_sqm,bedrooms,bathrooms,latitude,longitude,contact_phone').eq('status','published').eq('id',id).maybeSingle();
    if (!error && data) { await attachPhotos([data]); detail(id,data); }
  });
}
