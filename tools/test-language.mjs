import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM, VirtualConsole} from 'jsdom';

const html = fs.readFileSync('index.html', 'utf8');
const files = ['runtime.js', 'data.js', 'i18n.js', 'store.js', 'forms.js', 'app.js', 'admin.js'];
const code = files.map(f => fs.readFileSync(`assets/js/${f}`, 'utf8')).join('\n;\n');
const tick = () => new Promise(resolve => setTimeout(resolve, 20));
async function setup(native) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', e => errors.push(e));
  const dom = new JSDOM(html, {url:'https://example.invalid/?lang=ar', runScripts:'outside-only', pretendToBeVisual:true, virtualConsole});
  const w = dom.window;
  w.HTMLElement.prototype.scrollIntoView = function(){};
  if (native) {
    w.HTMLDialogElement.prototype.showModal = function(){ this.setAttribute('open',''); };
    w.HTMLDialogElement.prototype.close = function(){ this.removeAttribute('open'); this.dispatchEvent(new w.Event('close')); };
  } else {
    w.HTMLDialogElement.prototype.showModal = undefined;
  }
  w.eval(code); await tick();
  assert.deepEqual(errors, [], 'initialization should not raise browser errors');
  return {w, errors};
}
for (const native of [true, false]) {
  const {w, errors} = await setup(native);
  const d = w.document, button = d.querySelector('#lang-btn'), modal = d.querySelector('#lang-menu');
  assert.equal(modal.hasAttribute('open'), false);
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  button.focus(); button.click();
  assert.equal(modal.hasAttribute('open'), true);
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  assert.equal(d.body.style.overflow, 'hidden');
  assert.equal(d.activeElement.dataset.lang, 'ar');
  assert.equal(d.querySelector('#lang-backdrop').hidden, native);
  if (!native) {
    d.querySelector('#lang-close').focus();
    d.querySelector('#lang-close').dispatchEvent(new w.KeyboardEvent('keydown', {key:'Tab', shiftKey:true, bubbles:true, cancelable:true}));
    assert.equal(d.activeElement.dataset.lang, 'en', 'fallback traps keyboard focus');
  }
  d.querySelector('#lang-menu [data-lang=fr]').click();
  assert.equal(modal.hasAttribute('open'), false);
  assert.equal(d.documentElement.lang, 'fr');
  assert.equal(d.documentElement.dir, 'ltr');
  assert.equal(w.localStorage.getItem('mp:lang'), 'fr');
  assert.equal(new URL(w.location.href).searchParams.get('lang'), 'fr');
  assert.equal(d.querySelector('#lang-label').textContent, 'Français');
  assert.equal(d.querySelector('#lang-menu [data-lang=fr]').getAttribute('aria-pressed'), 'true');
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  assert.equal(d.body.style.overflow, '');
  assert.equal(d.activeElement, button, 'focus returns to opener');
  button.click();
  assert.equal(d.activeElement.dataset.lang, 'fr');
  w.document.dispatchEvent(new w.KeyboardEvent('keydown', {key:'Escape',bubbles:true}));
  assert.equal(modal.hasAttribute('open'), false);
  button.click();
  (native ? modal : d.querySelector('#lang-backdrop')).click();
  assert.equal(modal.hasAttribute('open'), false, 'backdrop closes the picker');
  button.click(); d.querySelector('#lang-menu [data-lang=en]').click();
  assert.equal(d.documentElement.lang, 'en'); assert.equal(d.documentElement.dir, 'ltr');
  button.click(); d.querySelector('#lang-menu [data-lang=ar]').click();
  assert.equal(d.documentElement.lang, 'ar'); assert.equal(d.documentElement.dir, 'rtl');
  assert.deepEqual(errors, [], 'picker interactions should not raise browser errors');
  w.close();
}
console.log('Language picker tests passed (native and fallback dialog behavior in jsdom).');
