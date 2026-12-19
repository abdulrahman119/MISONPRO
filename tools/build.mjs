#!/usr/bin/env node
/* =========================================================
   MaisonPRO · static build (لا مكتبات، لا خطوات تثبيت)

   node tools/build.mjs

   1) ينسخ الموقع إلى dist/ (الملفات العامة فقط)
   2) يوحّد كل الروابط المطلقة (canonical / hreflang / JSON-LD /
      og:image / sitemap / robots) مع عنوان النشر الفعلي
   3) يولّد dist/assets/js/runtime.js من متغيرات البيئة
   4) في وضع العرض التجريبي يمنع فهرسة الإعلانات الوهمية

   متغيرات البيئة (كلها اختيارية):
     SITE_URL          عنوان الموقع النهائي، مثلاً https://maisonpro.dj
                       (على Netlify يُقرأ URL تلقائياً، وعلى Vercel
                        VERCEL_PROJECT_PRODUCTION_URL)
     DEMO_MODE         1 = افتراضي (شريط تنبيه + noindex) | 0 = إطلاق رسمي
     FORMS_PROVIDER    none | formspree | supabase
     FORMS_ENDPOINT    رابط استقبال طلبات «أضف عقارك»
     FORMS_API_KEY     مفتاح Supabase العام (anon) فقط — ليس مفتاحاً سرياً
   ========================================================= */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'dist');
const env = process.env;

/* ---------- 1. الإعدادات ---------- */
function normalizeUrl(u) {
  u = String(u || '').trim();
  if (!u) return 'https://maisonpro.dj';
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  return u.replace(/\/+$/, '');
}
const SITE_URL = normalizeUrl(
  env.SITE_URL ||
  env.URL ||
  env.DEPLOY_PRIME_URL ||
  (env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL : '') ||
  'https://maisonpro.dj'
);
const demoMode = !['0', 'false', 'no', 'off'].includes(String(env.DEMO_MODE ?? '1').toLowerCase());
const provider = String(env.FORMS_PROVIDER || 'none').trim();
const endpoint = String(env.FORMS_ENDPOINT || '').trim();
const apiKey = String(env.FORMS_API_KEY || '').trim();

/* ---------- 2. نسخ الملفات العامة فقط ---------- */
const FILES = ['index.html', 'privacy.html', 'terms.html', '404.html', 'robots.txt', 'sitemap.xml'];
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });
for (const f of FILES) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));

/* New platform remains separate from the existing homepage until launch review. */
const platformOut = path.join(OUT, 'platform');
fs.mkdirSync(platformOut, { recursive: true });
for (const f of ['index.html', 'style.css', 'redesign.css', 'coastal.css', 'atelier.css', 'reference-design.css', 'experience.css', 'new-home.css']) fs.copyFileSync(path.join(ROOT, 'platform', f), path.join(platformOut, f));
fs.cpSync(path.join(ROOT, 'platform', 'assets'), path.join(platformOut, 'assets'), { recursive: true });
fs.cpSync(path.join(ROOT, 'node_modules', 'leaflet', 'dist', 'leaflet.css'), path.join(platformOut, 'leaflet.css'));
fs.cpSync(path.join(ROOT, 'node_modules', 'leaflet', 'dist', 'images'), path.join(platformOut, 'images'), {recursive:true});
await build({ entryPoints: [path.join(ROOT, 'platform', 'main.js')], outfile: path.join(platformOut, 'app.js'), bundle: true, minify: true, platform: 'browser', target: ['es2020'] });
const adminOut=path.join(platformOut,'admin');
fs.mkdirSync(adminOut,{recursive:true});
for(const file of ['index.html','admin.css']) fs.copyFileSync(path.join(ROOT,'platform','admin',file),path.join(adminOut,file));
await build({entryPoints:[path.join(ROOT,'platform','admin','main.js')],outfile:path.join(adminOut,'admin.js'),bundle:true,minify:true,platform:'browser',target:['es2020']});
const dashboardOut=path.join(adminOut,'dashboard');
fs.mkdirSync(dashboardOut,{recursive:true});
for(const file of ['index.html','admin.css']) fs.copyFileSync(path.join(ROOT,'platform','admin','dashboard',file),path.join(dashboardOut,file));
await build({entryPoints:[path.join(ROOT,'platform','admin','dashboard','main.js')],outfile:path.join(dashboardOut,'admin.js'),bundle:true,minify:true,platform:'browser',target:['es2020']});
const servicesOut=path.join(platformOut,'services');
fs.mkdirSync(servicesOut,{recursive:true});
for(const file of ['index.html','services.css','services-new.css']) fs.copyFileSync(path.join(ROOT,'platform','services',file),path.join(servicesOut,file));
await build({entryPoints:[path.join(ROOT,'platform','services','main.js')],outfile:path.join(servicesOut,'services.js'),bundle:true,minify:true,platform:'browser',target:['es2020']});
const supabaseUrl = String(env.MISON_SUPABASE_URL || '').trim().replace(/\/$/, '');
const supabaseKey = String(env.MISON_SUPABASE_PUBLISHABLE_KEY || '').trim();
// Only browser-safe keys are permitted: a publishable key or a legacy JWT with role anon.
let keyIsPublic = supabaseKey.startsWith('sb_publishable_');
if (supabaseKey.startsWith('eyJ')) {
  try { keyIsPublic = JSON.parse(Buffer.from(supabaseKey.split('.')[1], 'base64url').toString()).role === 'anon'; } catch { keyIsPublic = false; }
}
if ((supabaseUrl || supabaseKey) && (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(supabaseUrl) || !keyIsPublic)) {
  throw new Error('Platform requires a valid Supabase URL and an anon or publishable key; never use a secret key.');
}
const authRedirectUrl = String(env.MISON_AUTH_REDIRECT_URL || '').trim();
if (authRedirectUrl) {
  let redirect;
  try { redirect = new URL(authRedirectUrl); } catch { throw new Error('MISON_AUTH_REDIRECT_URL must be an absolute HTTPS URL.'); }
  if (redirect.protocol !== 'https:' || redirect.username || redirect.password || redirect.search || redirect.hash || !redirect.pathname.endsWith('/platform/')) throw new Error('MISON_AUTH_REDIRECT_URL must be an HTTPS platform URL without credentials, query, or fragment.');
}
const signupEnabled = env.MISON_ALLOW_SIGNUP === 'true';
const passwordResetEnabled = env.MISON_ALLOW_PASSWORD_RESET === 'true';
const googleEnabled = env.MISON_ALLOW_GOOGLE === 'true';
const facebookEnabled = env.MISON_ALLOW_FACEBOOK === 'true';
const microsoftEnabled = env.MISON_ALLOW_MICROSOFT === 'true';
// Experimental reporting remains hidden until its SQL and security review are complete.
const reportsEnabled = env.MISON_ENABLE_REPORTS === 'true';
const alertsEnabled = env.MISON_ENABLE_ALERTS === 'true';
const engagementEnabled = env.MISON_ENABLE_ENGAGEMENT === 'true';
const servicesEnabled = env.MISON_ENABLE_SERVICES === 'true';
// Anonymous posting is intentionally opt-in until abuse protections and the provider are configured.
const guestPostingEnabled = env.MISON_ENABLE_GUEST_POSTING === 'true';
const turnstileSiteKey = String(env.MISON_TURNSTILE_SITE_KEY || '').trim();
if(turnstileSiteKey && !/^[A-Za-z0-9_-]{10,100}$/.test(turnstileSiteKey)) throw new Error('MISON_TURNSTILE_SITE_KEY must be a public Turnstile site key.');
if(guestPostingEnabled && !turnstileSiteKey) throw new Error('Guest posting requires a Turnstile site key and server-side abuse protections.');
if ((signupEnabled || passwordResetEnabled || googleEnabled || facebookEnabled || microsoftEnabled || guestPostingEnabled) && (!authRedirectUrl || !supabaseUrl || !supabaseKey)) throw new Error('Auth flows require Supabase configuration and an explicitly configured MISON_AUTH_REDIRECT_URL.');
const designPreviewOnly = env.MISON_DESIGN_PREVIEW === 'true';
// A design-only preview must not accidentally expose the connected database or allow writes.
const publicConfig = designPreviewOnly
  ? {designPreviewOnly: true, url: '', key: '', signupEnabled: false, passwordResetEnabled: false, googleEnabled: false, facebookEnabled: false, microsoftEnabled: false, reportsEnabled: false, alertsEnabled: false, engagementEnabled: false, servicesEnabled: false, guestPostingEnabled: false, turnstileSiteKey: '', authRedirectUrl: ''}
  : {designPreviewOnly: false, url: supabaseUrl, key: supabaseKey, signupEnabled, passwordResetEnabled, googleEnabled, facebookEnabled, microsoftEnabled, reportsEnabled, alertsEnabled, engagementEnabled, servicesEnabled, guestPostingEnabled, turnstileSiteKey, authRedirectUrl};
fs.writeFileSync(path.join(platformOut, 'config.js'), 'window.MISON_CONFIG = ' + JSON.stringify(publicConfig).replace(/</g, '\\u003c') + ';\n');


const read = (f) => fs.readFileSync(path.join(OUT, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(OUT, f), s);

/* ---------- 3. توحيد عنوان الموقع ---------- */
const OLD_DOMAINS = [
  /https:\/\/abdulrahman119\.github\.io\/MaisonPRO/g,
  /https:\/\/maisonpro\.dj/g
];
const patchUrls = (s) => OLD_DOMAINS.reduce((acc, re) => acc.replace(re, SITE_URL), s);
for (const f of FILES) write(f, patchUrls(read(f)));

/* ---------- 4. وضع العرض التجريبي ---------- */
if (demoMode) {
  write('index.html', read('index.html').replace(
    /name="robots" content="[^"]*"/,
    'name="robots" content="noindex,follow"'
  ));
}

/* ---------- 5. إعدادات وقت التشغيل ---------- */
write(path.join('assets', 'js', 'runtime.js'),
  '/* generated by tools/build.mjs — do not edit */\n' +
  'window.MP_RUNTIME_CONFIG = ' +
  JSON.stringify({ demoMode, forms: { provider, endpoint, apiKey } }, null, 2) + ';\n'
);

/* ---------- 6. CNAME (لمن ينشر لاحقاً على GitHub Pages بدومين خاص) ---------- */
let host = '';
try { host = new URL(SITE_URL).hostname; } catch (e) { /* تجاهل */ }
if (host && !/(netlify\.app|vercel\.app|github\.io)$/i.test(host)) {
  write('CNAME', host + '\n');
}

/* ---------- تقرير البناء ---------- */
console.log('MaisonPRO build ✓');
console.log('  dist/            → جاهز للنشر');
console.log('  SITE_URL         → ' + SITE_URL);
console.log('  DEMO_MODE        → ' + (demoMode ? '1 (شريط تنبيه + noindex)' : '0 (إطلاق رسمي)'));
console.log('  FORMS_PROVIDER   → ' + (endpoint ? provider : 'none'));
console.log('  FORMS_ENDPOINT   → ' + (endpoint || 'غير مضبوط (حفظ محلي + واتساب)'));
if (!endpoint) console.log('  ⚠ اضبط FORMS_ENDPOINT في لوحة الاستضافة قبل الإطلاق — راجع LAUNCH.md');
